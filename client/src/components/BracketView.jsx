const ROUND_LABELS = {
  r16: 'Round of 16',
  quarter: 'Quarter Finals',
  semi: 'Semi Finals',
  final: 'Final'
};

const ROUND_ORDER = ['r16', 'quarter', 'semi', 'final'];

export default function BracketView({ matches }) {
  const rounds = ROUND_ORDER.filter(r => matches.some(m => m.round === r));

  if (matches.length === 0 || rounds.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h3 style={{ color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>Bracket Not Ready</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Complete the league or group stage to populate the knockout bracket
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="section-header mb-3">
        <div className="section-title">Knockout Bracket</div>
      </div>
      <div className="bracket-container">
        <div className="bracket">
          {rounds.map((round) => {
            const roundMatches = matches
              .filter(m => m.round === round)
              .sort((a, b) => a.match_order - b.match_order);

            return (
              <div key={round} className="bracket-round">
                <div className={`bracket-round-label ${round === 'final' ? '' : ''}`}
                  style={round === 'final' ? { color: 'var(--accent-orange)', borderBottomColor: 'var(--accent-orange)' } : {}}>
                  {ROUND_LABELS[round] || round}
                </div>

                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-around',
                  gap: '1rem',
                  flex: 1
                }}>
                  {roundMatches.map((match) => {
                    const t1Won = match.winner_id === match.team1_id && match.winner_id;
                    const t2Won = match.winner_id === match.team2_id && match.winner_id;
                    const isFinal = round === 'final';

                    return (
                      <div
                        key={match.id}
                        className="bracket-match"
                        style={isFinal ? {
                          border: '1px solid rgba(245,158,11,0.4)',
                          boxShadow: '0 0 20px rgba(245,158,11,0.15)'
                        } : {}}
                      >
                        {/* Team 1 */}
                        <div className={`bracket-team ${t1Won ? 'winner' : ''} ${!match.team1_name ? 'tbd' : ''}`}>
                          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {match.team1_name || 'TBD'}
                          </span>
                          {match.status === 'completed' && (
                            <span className="bracket-team-score">{match.team1_score ?? 0}</span>
                          )}
                        </div>

                        {/* Team 2 */}
                        <div className={`bracket-team ${t2Won ? 'winner' : ''} ${!match.team2_name ? 'tbd' : ''}`}>
                          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {match.team2_name || 'TBD'}
                          </span>
                          {match.status === 'completed' && (
                            <span className="bracket-team-score">{match.team2_score ?? 0}</span>
                          )}
                        </div>

                        {/* Final winner announcement */}
                        {isFinal && match.winner_name && (
                          <div style={{
                            padding: '0.5rem 0.9rem',
                            background: 'linear-gradient(135deg, rgba(245,158,11,0.15), rgba(239,68,68,0.1))',
                            textAlign: 'center',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            color: 'var(--accent-orange)'
                          }}>
                            Champion
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Champion Display */}
      {matches.some(m => m.round === 'final' && m.winner_name) && (
        <div style={{
          marginTop: '2rem',
          background: 'linear-gradient(135deg, rgba(245,158,11,0.15), rgba(239,68,68,0.1))',
          border: '1px solid rgba(245,158,11,0.3)',
          borderRadius: 'var(--radius-xl)',
          padding: '2rem',
          textAlign: 'center',
          boxShadow: '0 0 40px rgba(245,158,11,0.15)'
        }}>
          <div style={{ fontSize: '1rem', color: 'var(--accent-orange)', fontWeight: 700, marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
            Tournament Champion
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text-primary)' }}>
            {matches.find(m => m.round === 'final')?.winner_name}
          </div>
        </div>
      )}
    </div>
  );
}
