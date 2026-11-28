import { useState } from 'react';

export default function ScoreEntryModal({ match, onClose, onSubmit }) {
  const [team1Score, setTeam1Score] = useState(
    match.status === 'completed' ? String(match.team1_score ?? 0) : ''
  );
  const [team2Score, setTeam2Score] = useState(
    match.status === 'completed' ? String(match.team2_score ?? 0) : ''
  );
  const [winnerId, setWinnerId] = useState(
    match.winner_id ? String(match.winner_id) : ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    const score1 = Number(team1Score);
    const score2 = Number(team2Score);
    const selectedWinner = Number(winnerId);

    if (
      team1Score === '' ||
      team2Score === '' ||
      !Number.isSafeInteger(score1) ||
      !Number.isSafeInteger(score2) ||
      score1 < 0 ||
      score2 < 0
    ) {
      setError('Enter a valid non-negative point total for both teams');
      return;
    }

    if (selectedWinner !== match.team1_id && selectedWinner !== match.team2_id) {
      setError('Select the winning team');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        team1Score: score1,
        team2Score: score2,
        winnerId: selectedWinner
      });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const team1Won = String(match.team1_id) === winnerId;
  const team2Won = String(match.team2_id) === winnerId;

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <div>
            <div className="modal-title">Enter Match Result</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              {match.round !== 'group' ? (
                <span className="badge badge-orange" style={{ fontSize: '0.65rem' }}>
                  {match.round.toUpperCase()}
                </span>
              ) : (
                <span className="badge badge-blue" style={{ fontSize: '0.65rem' }}>
                  {match.group_name ? `GROUP ${match.group_name}` : 'LEAGUE'}
                </span>
              )}
            </div>
          </div>
          <button className="modal-close" onClick={onClose} id="modal-close-btn">×</button>
        </div>

        <div className="score-entry-grid">
          <div className={`score-entry-team ${team1Won ? 'selected' : ''}`}>
            <label className="score-entry-name" htmlFor="team1-score">{match.team1_name || 'Team 1'}</label>
            <input
              id="team1-score"
              type="number"
              className="set-score-input"
              aria-label={`${match.team1_name || 'Team 1'} points`}
              value={team1Score}
              min="0"
              max="2147483647"
              step="1"
              inputMode="numeric"
              placeholder="0"
              onChange={e => setTeam1Score(e.target.value)}
            />
            <label className="score-entry-winner" htmlFor="winner-team1">
              <input
                id="winner-team1"
                type="radio"
                name="match-winner"
                value={match.team1_id}
                checked={team1Won}
                onChange={() => setWinnerId(String(match.team1_id))}
              />
              Winner
            </label>
          </div>

          <div className="score-entry-vs">VS</div>

          <div className={`score-entry-team ${team2Won ? 'selected' : ''}`}>
            <label className="score-entry-name" htmlFor="team2-score">{match.team2_name || 'Team 2'}</label>
            <input
              id="team2-score"
              type="number"
              className="set-score-input"
              aria-label={`${match.team2_name || 'Team 2'} points`}
              value={team2Score}
              min="0"
              max="2147483647"
              step="1"
              inputMode="numeric"
              placeholder="0"
              onChange={e => setTeam2Score(e.target.value)}
            />
            <label className="score-entry-winner" htmlFor="winner-team2">
              <input
                id="winner-team2"
                type="radio"
                name="match-winner"
                value={match.team2_id}
                checked={team2Won}
                onChange={() => setWinnerId(String(match.team2_id))}
              />
              Winner
            </label>
          </div>
        </div>

        <p className="score-entry-help">
          Enter the final points for each team and select the winner. The point difference updates the group table.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
          <button className="btn btn-secondary" onClick={onClose} style={{ flex: 1 }}>
            Cancel
          </button>
          <button
            id="submit-result-btn"
            className="btn btn-success"
            onClick={handleSubmit}
            disabled={submitting || !winnerId || team1Score === '' || team2Score === ''}
            style={{ flex: 2 }}
          >
            {submitting ? 'Saving...' : 'Save Result'}
          </button>
        </div>
      </div>
    </div>
  );
}
