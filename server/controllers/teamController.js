const TeamModel = require('../models/teamModel');
const TournamentModel = require('../models/tournamentModel');
const MatchModel = require('../models/matchModel');
const StandingsModel = require('../models/standingsModel');
const {
  scheduleRoundRobinGroups,
  generateKnockoutBracket,
  getTeamCountForStage
} = require('../services/fixtureService');

const TeamController = {
  // POST /api/tournaments/:code/teams — Add all teams with players and generate fixtures
  async addTeams(req, res) {
    try {
      const { code } = req.params;
      const { teams } = req.body; // Array of { name, groupName, players: [] }

      const tournament = await TournamentModel.findByCode(code);
      if (!tournament) return res.status(404).json({ error: 'Tournament not found' });

      if (tournament.status !== 'setup') {
        return res.status(400).json({ error: 'Teams can only be added during setup phase' });
      }

      if (!teams || teams.length !== tournament.num_teams) {
        return res.status(400).json({
          error: `Expected ${tournament.num_teams} teams, got ${teams?.length || 0}`
        });
      }

      if (tournament.format === 'knockout' &&
          teams.length !== getTeamCountForStage(tournament.knockout_stage)) {
        return res.status(400).json({
          error: `Knockout-only tournaments need exactly ${getTeamCountForStage(tournament.knockout_stage)} teams`
        });
      }

      // Group assignments are randomized after team entry and balanced in size.
      const assignedTeams = assignGroups(teams, tournament);
      const teamsWithSeeds = assignSeeds(assignedTeams);

      // Create all teams + players
      const createdTeams = await TeamModel.createMany(tournament.id, teamsWithSeeds);

      // Generate fixtures based on format
      let allMatches = [];

      if (tournament.format === 'group_knockout') {
        const groups = groupTeamsByGroupName(createdTeams);
        allMatches = scheduleRoundRobinGroups(groups, tournament.id);

        // Create placeholder knockout bracket
        const knockoutMatches = generateKnockoutBracket(tournament.id, tournament.knockout_stage);
        allMatches = allMatches.concat(knockoutMatches);

        // Initialize group standings
        await StandingsModel.initForTournament(tournament.id, createdTeams);

        // Update tournament status to group stage
        await TournamentModel.updateStatus(tournament.id, 'group_stage', 'group');
      } else {
        // Pure knockout — seed teams directly
        const knockoutMatches = generateKnockoutBracket(tournament.id, tournament.knockout_stage, createdTeams);
        allMatches = allMatches.concat(knockoutMatches);

        const firstRound = {
          super16: 'r16',
          quarter: 'quarter',
          semi: 'semi',
          final: 'final'
        }[tournament.knockout_stage];
        await TournamentModel.updateStatus(tournament.id, 'knockout', firstRound);
      }

      // Save all matches
      const createdMatches = await MatchModel.createMany(allMatches);

      res.status(201).json({
        success: true,
        teams: createdTeams,
        matchesGenerated: createdMatches.length,
        message: 'Teams added and fixtures generated successfully!'
      });
    } catch (err) {
      console.error('Add teams error:', err);
      res.status(500).json({ error: 'Failed to add teams: ' + err.message });
    }
  },

  // GET /api/tournaments/:code/teams — Get all teams
  async getTeams(req, res) {
    try {
      const { code } = req.params;
      const tournament = await TournamentModel.findByCode(code);
      if (!tournament) return res.status(404).json({ error: 'Tournament not found' });

      const teams = await TeamModel.findByTournament(tournament.id);
      res.json({ success: true, teams });
    } catch (err) {
      console.error('Get teams error:', err);
      res.status(500).json({ error: 'Failed to get teams' });
    }
  }
};

function assignGroups(teams, tournament) {
  const shuffled = [...teams];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const groupCount = tournament.num_groups || 1;
  const groupNames = Array.from({ length: groupCount }, (_, index) =>
    String.fromCharCode(65 + index)
  );
  const groups = groupNames.map(() => []);

  shuffled.forEach(team => {
    const smallestGroupSize = Math.min(...groups.map(group => group.length));
    const eligibleGroups = groups
      .map((group, index) => ({ group, index }))
      .filter(({ group }) => group.length === smallestGroupSize);
    const selected = eligibleGroups[Math.floor(Math.random() * eligibleGroups.length)];
    groups[selected.index].push(team);
  });

  return groups.flatMap((group, index) =>
    group.map(team => ({ ...team, groupName: groupNames[index] }))
  );
}

// Helper: assign seeds within each group
function assignSeeds(teams) {
  const groupCounts = {};
  return teams.map(team => {
    const g = team.groupName || 'A';
    if (!groupCounts[g]) groupCounts[g] = 0;
    groupCounts[g]++;
    return { ...team, seed: groupCounts[g] };
  });
}

// Helper: group teams by group_name
function groupTeamsByGroupName(teams) {
  const groups = {};
  for (const team of teams) {
    const g = team.group_name || 'A';
    if (!groups[g]) groups[g] = [];
    groups[g].push(team);
  }
  return groups;
}

module.exports = TeamController;
