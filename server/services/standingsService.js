const MAX_MATCH_SCORE = 2147483647;

function validateMatchResult({ team1Score, team2Score, winnerId }, team1Id, team2Id) {
  if (
    !Number.isInteger(team1Score) ||
    !Number.isInteger(team2Score) ||
    team1Score < 0 ||
    team2Score < 0 ||
    team1Score > MAX_MATCH_SCORE ||
    team2Score > MAX_MATCH_SCORE
  ) {
    return { valid: false, error: 'Scores must be whole numbers between 0 and 2147483647' };
  }

  if (winnerId !== team1Id && winnerId !== team2Id) {
    return { valid: false, error: 'Select one of the teams as the match winner' };
  }

  return { valid: true };
}

module.exports = { validateMatchResult };
