const pool = require('../config/db');

const MatchModel = {
  async createMany(matches) {
    if (matches.length === 0) return [];
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const created = [];
      for (const m of matches) {
        const result = await client.query(
          `INSERT INTO matches 
            (tournament_id, round, round_number, group_name, team1_id, team2_id, match_order, team1_score, team2_score, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, 0, 0, 'scheduled')
           RETURNING *`,
          [m.tournamentId, m.round, m.roundNumber, m.groupName, m.team1Id, m.team2Id, m.matchOrder]
        );
        created.push(result.rows[0]);
      }
      await client.query('COMMIT');
      return created;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async findByTournament(tournamentId) {
    const result = await pool.query(
      `SELECT m.*,
        t1.name AS team1_name, t2.name AS team2_name, w.name AS winner_name
       FROM matches m
       LEFT JOIN teams t1 ON m.team1_id = t1.id
       LEFT JOIN teams t2 ON m.team2_id = t2.id
       LEFT JOIN teams w ON m.winner_id = w.id
       WHERE m.tournament_id = $1
       ORDER BY 
         CASE m.round
           WHEN 'group' THEN 1
           WHEN 'r16' THEN 2
           WHEN 'quarter' THEN 3
           WHEN 'semi' THEN 4
           WHEN 'final' THEN 5
         END, m.match_order`,
      [tournamentId]
    );
    return result.rows;
  },

  async findByRound(tournamentId, round) {
    const result = await pool.query(
      `SELECT m.*,
        t1.name AS team1_name, t2.name AS team2_name, w.name AS winner_name
       FROM matches m
       LEFT JOIN teams t1 ON m.team1_id = t1.id
       LEFT JOIN teams t2 ON m.team2_id = t2.id
       LEFT JOIN teams w ON m.winner_id = w.id
       WHERE m.tournament_id = $1 AND m.round = $2
       ORDER BY m.match_order`,
      [tournamentId, round]
    );
    return result.rows;
  },

  async findById(matchId) {
    const result = await pool.query(
      `SELECT m.*,
        t1.name AS team1_name, t2.name AS team2_name
       FROM matches m
       LEFT JOIN teams t1 ON m.team1_id = t1.id
       LEFT JOIN teams t2 ON m.team2_id = t2.id
       WHERE m.id = $1`,
      [matchId]
    );
    return result.rows[0] || null;
  },

  async updateResult(matchId, { team1Score, team2Score, winnerId }) {
    const result = await pool.query(
      `UPDATE matches SET
        team1_score = $1,
        team2_score = $2,
        winner_id = $3,
        status = 'completed'
       WHERE id = $4
       RETURNING *`,
      [team1Score, team2Score, winnerId, matchId]
    );
    return result.rows[0];
  },

  async updateTeams(matchId, team1Id, team2Id) {
    const result = await pool.query(
      `UPDATE matches SET team1_id = $1, team2_id = $2 WHERE id = $3 RETURNING *`,
      [team1Id, team2Id, matchId]
    );
    return result.rows[0];
  },

  async countByRound(tournamentId, round) {
    const result = await pool.query(
      `SELECT 
        COUNT(*) FILTER (WHERE status = 'completed') AS completed,
        COUNT(*) AS total
       FROM matches WHERE tournament_id = $1 AND round = $2`,
      [tournamentId, round]
    );
    return result.rows[0];
  }
};

module.exports = MatchModel;
