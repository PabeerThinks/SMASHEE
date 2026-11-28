const pool = require('../config/db');

const StandingsModel = {
  async initForTournament(tournamentId, teams) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const team of teams) {
        await client.query(
          `INSERT INTO group_standings 
            (tournament_id, team_id, group_name, played, won, lost, points, points_for, points_against)
           VALUES ($1, $2, $3, 0, 0, 0, 0, 0, 0)
           ON CONFLICT (tournament_id, team_id) DO NOTHING`,
          [tournamentId, team.id, team.group_name]
        );
      }
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async recordMatch(tournamentId, result) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (result.previousMatch) {
        await applyMatchResult(client, tournamentId, {
          team1Id: result.team1Id,
          team2Id: result.team2Id,
          winnerId: result.previousMatch.winner_id,
          team1Score: result.previousMatch.team1_score || 0,
          team2Score: result.previousMatch.team2_score || 0
        }, -1);
      }

      await applyMatchResult(client, tournamentId, result, 1);

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async findByTournament(tournamentId) {
    const result = await pool.query(
      `SELECT gs.*, t.name AS team_name
       FROM group_standings gs
       JOIN teams t ON gs.team_id = t.id
       WHERE gs.tournament_id = $1
       ORDER BY gs.group_name, gs.points DESC,
         (gs.points_for - gs.points_against) DESC, gs.points_for DESC`,
      [tournamentId]
    );
    return result.rows;
  },

  async getTopTeamsPerGroup(tournamentId, teamsAdvancingPerGroup) {
    const result = await pool.query(
      `WITH ranked AS (
        SELECT gs.*, t.name AS team_name,
          ROW_NUMBER() OVER (
            PARTITION BY gs.group_name
            ORDER BY gs.points DESC,
              (gs.points_for - gs.points_against) DESC, gs.points_for DESC
          ) AS rank
        FROM group_standings gs
        JOIN teams t ON gs.team_id = t.id
        WHERE gs.tournament_id = $1
      )
      SELECT * FROM ranked WHERE rank <= $2
      ORDER BY group_name, rank`,
      [tournamentId, teamsAdvancingPerGroup]
    );
    return result.rows;
  }
};

async function applyMatchResult(client, tournamentId, result, direction) {
  const teams = [
    { teamId: result.team1Id, score: result.team1Score, opponentScore: result.team2Score },
    { teamId: result.team2Id, score: result.team2Score, opponentScore: result.team1Score }
  ];

  for (const team of teams) {
    const won = team.teamId === result.winnerId;
    await client.query(
      `UPDATE group_standings SET
        played = played + $1,
        won = won + $2,
        lost = lost + $3,
        points = points + $4,
        points_for = points_for + $5,
        points_against = points_against + $6
       WHERE tournament_id = $7 AND team_id = $8`,
      [
        direction,
        won ? direction : 0,
        won ? 0 : direction,
        won ? 2 * direction : 0,
        team.score * direction,
        team.opponentScore * direction,
        tournamentId,
        team.teamId
      ]
    );
  }
}

module.exports = StandingsModel;
