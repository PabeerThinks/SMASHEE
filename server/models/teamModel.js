const pool = require('../config/db');

const TeamModel = {
  async createMany(tournamentId, teams) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const createdTeams = [];

      for (const team of teams) {
        const teamResult = await client.query(
          `INSERT INTO teams (tournament_id, name, group_name, seed)
           VALUES ($1, $2, $3, $4) RETURNING *`,
          [tournamentId, team.name, team.groupName, team.seed]
        );
        const createdTeam = teamResult.rows[0];

        // Insert players for this team
        if (team.players && team.players.length > 0) {
          for (const playerName of team.players) {
            await client.query(
              `INSERT INTO players (team_id, name) VALUES ($1, $2)`,
              [createdTeam.id, playerName]
            );
          }
        }
        createdTeams.push(createdTeam);
      }

      await client.query('COMMIT');
      return createdTeams;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  async findByTournament(tournamentId) {
    const result = await pool.query(
      `SELECT t.*, 
        json_agg(json_build_object('id', p.id, 'name', p.name) ORDER BY p.id) 
          FILTER (WHERE p.id IS NOT NULL) AS players
       FROM teams t
       LEFT JOIN players p ON p.team_id = t.id
       WHERE t.tournament_id = $1
       GROUP BY t.id
       ORDER BY t.group_name, t.seed`,
      [tournamentId]
    );
    return result.rows;
  },

  async findById(teamId) {
    const result = await pool.query(
      `SELECT t.*, 
        json_agg(json_build_object('id', p.id, 'name', p.name) ORDER BY p.id) 
          FILTER (WHERE p.id IS NOT NULL) AS players
       FROM teams t
       LEFT JOIN players p ON p.team_id = t.id
       WHERE t.id = $1
       GROUP BY t.id`,
      [teamId]
    );
    return result.rows[0] || null;
  }
};

module.exports = TeamModel;
