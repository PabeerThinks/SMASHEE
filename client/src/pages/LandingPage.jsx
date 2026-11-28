import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getTournamentByCode } from '../services/api';
import SiteFooter from '../components/SiteFooter';

export default function LandingPage() {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleJoin = async (e) => {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (!trimmed || trimmed.length < 4) {
      setError('Please enter a valid tournament code');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await getTournamentByCode(trimmed);
      const t = res.data.tournament;
      if (t.status === 'setup') {
        navigate(`/setup/${trimmed}`);
      } else {
        navigate(`/tournament/${trimmed}`);
      }
    } catch (err) {
      setError(err.message || 'Tournament not found. Double-check your code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="landing-container">
      {/* Background orbs */}
      <div className="landing-bg-orbs">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      <div className="landing-content">
        <Link to="/" className="landing-title">SMASHEEE</Link>

        {/* Code Entry Card */}
        <div className="landing-card">
          <h2 style={{ fontWeight: 700, marginBottom: '0.5rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '0.8rem' }}>
            Enter Tournament Code
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
            Get the 6-character code from your tournament organizer
          </p>

          <form onSubmit={handleJoin}>
            <div className="code-input-wrapper">
              <input
                id="tournament-code-input"
                className="code-input"
                type="text"
                placeholder="ABC123"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                  setError('');
                }}
                maxLength={6}
                autoFocus
                autoComplete="off"
              />
            </div>

            {error && (
              <div className="alert alert-error" style={{ marginBottom: '1rem' }}>
                {error}
              </div>
            )}

            <button
              id="join-tournament-btn"
              type="submit"
              className="btn btn-primary btn-full btn-lg"
              disabled={loading || code.length < 4}
            >
              {loading ? 'Joining...' : 'Enter Tournament'}
            </button>
          </form>

          <div className="landing-divider">or</div>

          <button
            id="create-tournament-btn"
            className="btn btn-secondary btn-full"
            onClick={() => navigate('/create')}
          >
            Create New Tournament
          </button>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
