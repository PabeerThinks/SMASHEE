const TournamentModel = require('../models/tournamentModel');
const TeamModel = require('../models/teamModel');
const MatchModel = require('../models/matchModel');
const { getTeamCountForStage } = require('../services/fixtureService');

const TournamentController = {
  // POST /api/tournaments — Create a new tournament
  async create(req, res) {
    try {
      const {
        name, format, knockoutStage,
        numTeams, numGroups, teamsPerGroup, teamsAdvancingPerGroup
      } = req.body;

      if (!name || !format || !knockoutStage || !Number.isInteger(numTeams)) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      if (numTeams < 4 || numTeams > 32) {
        return res.status(400).json({ error: 'Team count must be between 4 and 32' });
      }

      // Validate knockout stage
      const validStages = ['super16', 'quarter', 'semi', 'final'];
      if (!validStages.includes(knockoutStage)) {
        return res.status(400).json({ error: 'Invalid knockout stage' });
      }

      const teamsForKnockout = getTeamCountForStage(knockoutStage);

      // Validate group or all-play-all configuration.
      if (format === 'group_knockout') {
        if (!Number.isInteger(numGroups) || !Number.isInteger(teamsAdvancingPerGroup)) {
          return res.status(400).json({ error: 'Group configuration is required' });
        }

        if (numGroups === 1) {
          if (teamsAdvancingPerGroup !== teamsForKnockout || teamsPerGroup !== numTeams) {
            return res.status(400).json({
              error: `All-play-all tournaments must advance the top ${teamsForKnockout} teams`
            });
          }
        } else {
          if (numGroups < 2 || numGroups > 8 || numGroups > Math.floor(numTeams / 2)) {
            return res.status(400).json({ error: 'Choose between 2 and 8 groups with at least 2 teams each' });
          }

          const totalAdvancing = numGroups * teamsAdvancingPerGroup;
          if (totalAdvancing !== teamsForKnockout ||
              teamsAdvancingPerGroup > Math.floor(numTeams / numGroups)) {
            return res.status(400).json({
              error: `Choose groups that advance exactly ${teamsForKnockout} teams in total`
            });
          }
        }
      } else if (format === 'knockout') {
        if (numTeams !== teamsForKnockout) {
          return res.status(400).json({
            error: `Knockout-only tournaments need exactly ${teamsForKnockout} teams`
          });
        }
      } else {
        return res.status(400).json({ error: 'Invalid tournament format' });
      }

      const tournament = await TournamentModel.create({
        name, format, knockoutStage, numTeams,
        numGroups: numGroups || null,
        teamsPerGroup: teamsPerGroup || null,
        teamsAdvancingPerGroup: teamsAdvancingPerGroup || null
      });

      res.status(201).json({ success: true, tournament });
    } catch (err) {
      console.error('Create tournament error:', err);
      res.status(500).json({ error: 'Failed to create tournament' });
    }
  },

  // GET /api/tournaments/:code — Get tournament by code
  async getByCode(req, res) {
    try {
      const { code } = req.params;
      const tournament = await TournamentModel.findByCode(code);

      if (!tournament) {
        return res.status(404).json({ error: 'Tournament not found. Check your code and try again.' });
      }

      res.json({ success: true, tournament });
    } catch (err) {
      console.error('Get tournament error:', err);
      res.status(500).json({ error: 'Failed to get tournament' });
    }
  },

  // GET /api/tournaments/:code/overview — Full tournament data
  async getOverview(req, res) {
    try {
      const { code } = req.params;
      const tournament = await TournamentModel.findByCode(code);

      if (!tournament) {
        return res.status(404).json({ error: 'Tournament not found' });
      }

      const teams = await TeamModel.findByTournament(tournament.id);
      const matches = await MatchModel.findByTournament(tournament.id);

      res.json({ success: true, tournament, teams, matches });
    } catch (err) {
      console.error('Get overview error:', err);
      res.status(500).json({ error: 'Failed to get tournament overview' });
    }
  }
};

module.exports = TournamentController;
