export default function FixtureList({ matches, onEnterResult, canEdit = true, isKnockout = false, groupStage = false }) {
  if (!matches || matches.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>
        {isKnockout ? 'Teams advancing from group stage will appear here.' : 'No matches'}
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
      {matches.map(match => {
        const isCompleted = match.status === 'completed';
        const isFinal = match.round === 'final';
        const tbd = !match.team1_id || !match.team2_id;

        return (
          <div
            key={match.id}
            className={`match-card ${isCompleted ? 'completed' : ''} ${isFinal ? 'final-match' : ''}`}
          >
            <div className="match-teams">
              {/* Team 1 */}
              <div className="match-team">
                <div className={`team-name ${isCompleted && match.winner_id === match.team1_id ? 'winner' : ''}`}>
                  {match.team1_name || (tbd ? <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontWeight: 400, fontSize: '0.85rem' }}>TBD</span> : '?')}
                </div>
              </div>

              {/* Score Center */}
              <div className="match-score-display">
                {isCompleted ? (
                  <div className="match-points-display">
                    <span className={match.winner_id === match.team1_id ? 'winner' : ''}>
                      {match.team1_score ?? 0}
                    </span>
                    <span className="match-points-separator">–</span>
                    <span className={match.winner_id === match.team2_id ? 'winner' : ''}>
                      {match.team2_score ?? 0}
                    </span>
                  </div>
                ) : (
                  <span className="match-vs">VS</span>
                )}
              </div>

              {/* Team 2 */}
              <div className="match-team right">
                <div className={`team-name ${isCompleted && match.winner_id === match.team2_id ? 'winner' : ''}`}>
                  {match.team2_name || (tbd ? <span style={{ color: 'var(--text-muted)', fontStyle: 'italic', fontWeight: 400, fontSize: '0.85rem' }}>TBD</span> : '?')}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="match-meta">
              <span className="match-number">
                {groupStage && (
                  <span className="badge badge-purple" style={{ marginRight: '0.5rem' }}>
                    {match.group_name ? `Group ${match.group_name} · ` : ''}Round ${match.round_number}
                  </span>
                )}
                {isFinal ? 'FINAL' : `Match ${match.match_order + 1}`}
              </span>
              {isCompleted ? (
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  <span className="badge badge-green">Completed</span>
                  {canEdit && !tbd && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => onEnterResult(match)}
                      id={`edit-result-${match.id}`}
                    >
                      Edit
                    </button>
                  )}
                </div>
              ) : (
                canEdit && !tbd ? (
                  <button
                    className="btn btn-primary btn-sm"
                    onClick={() => onEnterResult(match)}
                    id={`enter-result-${match.id}`}
                  >
                    Enter Result
                  </button>
                ) : tbd ? (
                  <span className="badge badge-gray">Awaiting teams</span>
                ) : null
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
