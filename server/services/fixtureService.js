/**
 * Fixture Generation Service
 * Generates rest-aware round-robin fixtures and knockout brackets
 */

/**
 * Generate round-robin fixtures for a group of teams
 * Uses the circle/round-robin algorithm
 */
function generateRoundRobin(teams, tournamentId, groupName) {
  const matches = [];
  const n = teams.length;

  // Handle odd number of teams with a "bye" placeholder
  const teamList = [...teams];
  if (n % 2 !== 0) teamList.push(null); // bye

  const numRounds = teamList.length - 1;
  const half = teamList.length / 2;

  for (let round = 0; round < numRounds; round++) {
    for (let i = 0; i < half; i++) {
      const t1 = teamList[i];
      const t2 = teamList[teamList.length - 1 - i];
      if (t1 && t2) {
        matches.push({
          tournamentId,
          round: 'group',
          roundNumber: round + 1,
          groupName,
          team1Id: t1.id,
          team2Id: t2.id
        });
      }
    }
    // Rotate teams (keep first fixed, rotate rest)
    const last = teamList.pop();
    teamList.splice(1, 0, last);
  }

  return matches;
}

function scheduleRoundRobinGroups(groups, tournamentId) {
  const rounds = new Map();
  for (const [groupName, teams] of Object.entries(groups)) {
    for (const match of generateRoundRobin(teams, tournamentId, groupName)) {
      if (!rounds.has(match.roundNumber)) rounds.set(match.roundNumber, []);
      rounds.get(match.roundNumber).push(match);
    }
  }

  const scheduled = [];
  for (const roundNumber of [...rounds.keys()].sort((a, b) => a - b)) {
    const roundMatches = rounds.get(roundNumber);
    roundMatches.sort((a, b) => a.groupName.localeCompare(b.groupName));

    if (scheduled.length > 0) {
      const previous = scheduled[scheduled.length - 1];
      const restMatchIndex = roundMatches.findIndex(match =>
        match.team1Id !== previous.team1Id &&
        match.team1Id !== previous.team2Id &&
        match.team2Id !== previous.team1Id &&
        match.team2Id !== previous.team2Id
      );
      if (restMatchIndex > 0) {
        roundMatches.unshift(roundMatches.splice(restMatchIndex, 1)[0]);
      }
    }

    for (const match of roundMatches) {
      scheduled.push({ ...match, matchOrder: scheduled.length });
    }
  }

  return scheduled;
}

/**
 * Generate knockout bracket placeholders
 * Teams will be filled in after group stage or seeded directly
 */
function generateKnockoutBracket(tournamentId, knockoutStage, teams = []) {
  const matches = [];

  const roundMap = {
    super16: ['r16', 'quarter', 'semi', 'final'],
    quarter: ['quarter', 'semi', 'final'],
    semi: ['semi', 'final'],
    final: ['final']
  };

  const rounds = roundMap[knockoutStage];
  let teamsInRound = teams.length > 0 ? teams : getTeamCountForStage(knockoutStage);

  for (let ri = 0; ri < rounds.length; ri++) {
    const round = rounds[ri];
    const matchCount = teamsInRound / 2;

    for (let i = 0; i < matchCount; i++) {
      const t1 = ri === 0 && teams.length > 0 ? teams[i * 2] : null;
      const t2 = ri === 0 && teams.length > 0 ? teams[i * 2 + 1] : null;

      matches.push({
        tournamentId,
        round,
        roundNumber: ri + 1,
        groupName: null,
        team1Id: t1 ? t1.id : null,
        team2Id: t2 ? t2.id : null,
        matchOrder: i
      });
    }
    teamsInRound = matchCount;
  }

  return matches;
}

function getTeamCountForStage(knockoutStage) {
  const counts = { super16: 16, quarter: 8, semi: 4, final: 2 };
  return counts[knockoutStage] || 8;
}

/**
 * Assign teams to knockout slots after group stage
 * Seeds top teams alternating from groups (A1 vs B2, B1 vs A2, etc.)
 */
function seedKnockoutFromGroups(topTeams, knockoutStage) {
  // topTeams is array of teams sorted by group and rank
  // For balanced bracket: A1 vs B2, C1 vs D2 etc.
  const groups = {};
  topTeams.forEach(t => {
    if (!groups[t.group_name]) groups[t.group_name] = [];
    groups[t.group_name].push(t);
  });

  const groupNames = Object.keys(groups).sort();
  const stageSize = getTeamCountForStage(knockoutStage);
  if (groupNames.length === 1) {
    const teamsByRank = new Map(groups[groupNames[0]].map(team => [Number(team.rank), team]));
    return getBracketSeedOrder(stageSize).map(rank => teamsByRank.get(rank)).filter(Boolean);
  }

  const seeded = [];
  const half = Math.floor(groupNames.length / 2);
  for (let i = 0; i < half; i++) {
    const gA = groupNames[i];
    const gB = groupNames[groupNames.length - 1 - i];
    const ranks = getBracketSeedOrder(groups[gA].length);
    for (const rank of ranks) {
      const opposingRank = groups[gB].length + 1 - rank;
      const teamA = groups[gA].find(team => Number(team.rank) === rank);
      const teamB = groups[gB].find(team => Number(team.rank) === opposingRank);
      if (teamA && teamB) seeded.push(teamA, teamB);
    }
  }

  return seeded.length > 0 ? seeded : topTeams;
}

function getBracketSeedOrder(teamCount) {
  let order = [1, 2];
  while (order.length < teamCount) {
    const nextSize = order.length * 2;
    order = order.flatMap(seed => [seed, nextSize + 1 - seed]);
  }
  return order.slice(0, teamCount);
}

module.exports = {
  generateRoundRobin,
  scheduleRoundRobinGroups,
  generateKnockoutBracket,
  seedKnockoutFromGroups,
  getTeamCountForStage
};
