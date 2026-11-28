const MatchModel = require('../models/matchModel');
const StandingsModel = require('../models/standingsModel');
const TournamentModel = require('../models/tournamentModel');
const { validateMatchResult } = require('../services/standingsService');
const { seedKnockoutFromGroups } = require('../services/fixtureService');

const MatchController = {
  // GET /api/tournaments/:code/fixtures
  async getFixtures(req, res) {
    try {
      const { code } = req.params;
      const tournament = await TournamentModel.findByCode(code);
      if (!tournament) return res.status(404).json({ error: 'Tournament not found' });

      const matches = await MatchModel.findByTournament(tournament.id);
      res.json({ success: true, matches });
    } catch (err) {
      console.error('Get fixtures error:', err);
      res.status(500).json({ error: 'Failed to get fixtures' });
    }
  },

  // GET /api/tournaments/:code/standings
  async getStandings(req, res) {
    try {
      const { code } = req.params;
      const tournament = await TournamentModel.findByCode(code);
      if (!tournament) return res.status(404).json({ error: 'Tournament not found' });

      const standings = await StandingsModel.findByTournament(tournament.id);
      res.json({ success: true, standings });
    } catch (err) {
      console.error('Get standings error:', err);
      res.status(500).json({ error: 'Failed to get standings' });
    }
  },

  // PUT /api/tournaments/:code/matches/:matchId — Enter/update match result
  async updateResult(req, res) {
    try {
      const { code, matchId } = req.params;
      const { team1Score, team2Score, winnerId } = req.body;

      // Validate tournament exists
      const tournament = await TournamentModel.findByCode(code);
      if (!tournament) return res.status(404).json({ error: 'Tournament not found' });
      if (tournament.status === 'complete') {
        return res.status(409).json({ error: 'This tournament is complete; match results are locked.' });
      }

      // Validate match exists and belongs to tournament
      const match = await MatchModel.findById(matchId);
      if (!match || match.tournament_id !== tournament.id) {
        return res.status(404).json({ error: 'Match not found' });
      }

      if (!match.team1_id || !match.team2_id) {
        return res.status(400).json({ error: 'Match teams not yet assigned' });
      }

      const parsedWinnerId = Number(winnerId);
      const validation = validateMatchResult(
        { team1Score, team2Score, winnerId: parsedWinnerId },
        match.team1_id,
        match.team2_id
      );
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      if (match.round === 'group') {
        await StandingsModel.recordMatch(tournament.id, {
          team1Id: match.team1_id,
          team2Id: match.team2_id,
          winnerId: parsedWinnerId,
          team1Score,
          team2Score,
          previousMatch: match.status === 'completed' ? match : null
        });
      }

      const updatedMatch = await MatchModel.updateResult(matchId, {
        team1Score,
        team2Score,
        winnerId: parsedWinnerId
      });

      // Check if we need to advance knockout winner to next round
      if (match.round !== 'group') {
        await advanceKnockoutWinner(tournament, match, parsedWinnerId);
      }

      // Check if all group matches are done → trigger knockout seeding
      if (match.round === 'group') {
        await checkAndAdvanceFromGroups(tournament);
      }

      // Check if all matches in a knockout round are done → mark tournament status
      await updateTournamentStatus(tournament);

      res.json({
        success: true,
        match: updatedMatch,
        message: 'Result recorded successfully!'
      });
    } catch (err) {
      console.error('Update result error:', err);
      res.status(500).json({ error: 'Failed to update result: ' + err.message });
    }
  }
};

// Advance winner to next knockout round match
async function advanceKnockoutWinner(tournament, match, winnerId) {
  const nextRoundMap = { r16: 'quarter', quarter: 'semi', semi: 'final' };
  const nextRound = nextRoundMap[match.round];
  if (!nextRound) return; // Was the final

  // Find the next match slot this winner should go to
  const nextMatchOrder = Math.floor(match.match_order / 2);
  const nextMatches = await MatchModel.findByRound(tournament.id, nextRound);
  const nextMatch = nextMatches.find(m => m.match_order === nextMatchOrder);

  if (nextMatch) {
    // Place winner in team1 or team2 slot based on current match order parity
    const isTeam1Slot = match.match_order % 2 === 0;
    const team1Id = isTeam1Slot ? winnerId : nextMatch.team1_id;
    const team2Id = isTeam1Slot ? nextMatch.team2_id : winnerId;
    await MatchModel.updateTeams(nextMatch.id, team1Id, team2Id);
  }
}

// After all group stage matches complete, seed knockout round
async function checkAndAdvanceFromGroups(tournament) {
  if (tournament.status !== 'group_stage') return;

  const groupStats = await MatchModel.countByRound(tournament.id, 'group');
  if (parseInt(groupStats.completed) < parseInt(groupStats.total)) return;

  // All group matches done — seed knockout
  const topTeams = await StandingsModel.getTopTeamsPerGroup(
    tournament.id, tournament.teams_advancing_per_group
  );

  const seededTeams = seedKnockoutFromGroups(topTeams, tournament.knockout_stage);

  // Get first knockout round matches and assign teams
  const firstKnockoutRound = {
    super16: 'r16',
    quarter: 'quarter',
    semi: 'semi',
    final: 'final'
  }[tournament.knockout_stage];
  const knockoutMatches = await MatchModel.findByRound(tournament.id, firstKnockoutRound);

  for (let i = 0; i < knockoutMatches.length; i++) {
    const t1 = seededTeams[i * 2];
    const t2 = seededTeams[i * 2 + 1];
    if (t1 && t2) {
      await MatchModel.updateTeams(knockoutMatches[i].id, t1.team_id, t2.team_id);
    }
  }

  await TournamentModel.updateStatus(tournament.id, 'knockout', firstKnockoutRound);
}

// Update tournament status based on completed rounds
async function updateTournamentStatus(tournament) {
  const finalStats = await MatchModel.countByRound(tournament.id, 'final');
  if (parseInt(finalStats.completed) >= 1) {
    await TournamentModel.updateStatus(tournament.id, 'complete', 'final');
  }
}

module.exports = MatchController;
