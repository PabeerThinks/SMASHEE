const pool = require('../config/db');

// Generate a random 6-character alphanumeric code
const generateCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

const TournamentModel = {
  async create(data) {
    const {
      name, format, knockoutStage, numTeams,
      numGroups, teamsPerGroup, teamsAdvancingPerGroup
    } = data;

    let code;
    let unique = false;
    while (!unique) {
      code = generateCode();
      const exists = await pool.query('SELECT id FROM tournaments WHERE code = $1', [code]);
      if (exists.rows.length === 0) unique = true;
    }

    const result = await pool.query(
      `INSERT INTO tournaments 
        (code, name, format, knockout_stage, num_teams, num_groups, teams_per_group, teams_advancing_per_group, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'setup')
       RETURNING *`,
      [code, name, format, knockoutStage, numTeams, numGroups, teamsPerGroup, teamsAdvancingPerGroup]
    );
    return result.rows[0];
  },

  async findByCode(code) {
    const result = await pool.query(
      'SELECT * FROM tournaments WHERE code = $1',
      [code.toUpperCase()]
    );
    return result.rows[0] || null;
  },

  async updateStatus(id, status, currentRound = null) {
    const result = await pool.query(
      `UPDATE tournaments SET status = $1, current_round = $2 WHERE id = $3 RETURNING *`,
      [status, currentRound, id]
    );
    return result.rows[0];
  },

  async findById(id) {
    const result = await pool.query('SELECT * FROM tournaments WHERE id = $1', [id]);
    return result.rows[0] || null;
  }
};

module.exports = TournamentModel;
