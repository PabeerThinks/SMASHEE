import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getTournamentByCode, addTeams } from '../services/api';
import SiteFooter from '../components/SiteFooter';

function buildInitialTeams(tournament) {
  return Array.from({ length: tournament.num_teams }, () => ({
    name: '',
    players: ['', '']
  }));
}

export default function TeamSetup() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [tournament, setTournament] = useState(null);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getTournamentByCode(code)
      .then(res => {
        const t = res.data.tournament;
        if (t.status !== 'setup') {
          navigate(`/tournament/${code}`);
          return;
        }
        setTournament(t);
        setTeams(buildInitialTeams(t));
      })
      .catch(() => navigate('/'))
      .finally(() => setLoading(false));
  }, [code, navigate]);

  const updateTeam = (index, field, value) => {
    setTeams(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const updatePlayer = (teamIndex, playerIndex, value) => {
    setTeams(prev => {
      const updated = [...prev];
      const players = [...updated[teamIndex].players];
      players[playerIndex] = value;
      updated[teamIndex] = { ...updated[teamIndex], players };
      return updated;
    });
  };

  const addPlayer = (teamIndex) => {
    setTeams(prev => {
      const updated = [...prev];
      updated[teamIndex] = {
        ...updated[teamIndex],
        players: [...updated[teamIndex].players, '']
      };
      return updated;
    });
  };

  const removePlayer = (teamIndex, playerIndex) => {
    setTeams(prev => {
      const updated = [...prev];
      const players = updated[teamIndex].players.filter((_, i) => i !== playerIndex);
      updated[teamIndex] = { ...updated[teamIndex], players };
      return updated;
    });
  };

  const handleSubmit = async () => {
    // Validate all team names
    const invalid = teams.find(t => !t.name.trim());
    if (invalid) {
      setError('All teams must have a name');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await addTeams(code, teams.map(t => ({
        name: t.name.trim(),
        players: t.players.filter(p => p.trim()).map(p => p.trim())
      })));
      navigate(`/tournament/${code}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="app-container">
        <div className="loading-container">
          <p>Loading tournament...</p>
        </div>
        <SiteFooter />
      </div>
    );
  }

  if (!tournament) return null;

  const completedTeams = teams.filter(t => t.name.trim()).length;

  return (
    <div className="app-container">
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          <span className="navbar-logo">SMASHEEE</span>
        </Link>
        <div className="navbar-code-badge">
          {code}
        </div>
      </nav>

      <div className="page-container">
        {/* Step indicator */}
        <div className="step-indicator mt-3 mb-3">
          {['Tournament Setup', 'Team Setup', 'Go!'].map((label, i) => (
            <div key={label} className="step-item">
              {i > 0 && <div className={`step-line ${i < 2 ? 'active' : ''}`} />}
              <div>
                <div className={`step-dot ${i === 1 ? 'active' : i < 1 ? 'completed' : 'pending'}`}>
                  {i + 1}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="page-hero" style={{ padding: '0 0 1.5rem' }}>
          <h1 style={{ fontSize: '1.8rem' }}>Add Teams & Players</h1>
          <p>{tournament.name} · {tournament.num_teams} Teams</p>
        </div>

        <div className="alert alert-info">
          {tournament.num_groups > 1
            ? `${tournament.num_groups} groups will be drawn randomly after you add all teams.`
            : 'No group selection is needed. Fixtures are generated automatically after you add all teams.'}
        </div>

        {/* Progress */}
        <div className="card mb-3">
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem', fontSize: '0.85rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Teams named</span>
            <span style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>
              {completedTeams} / {teams.length}
            </span>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${(completedTeams / teams.length) * 100}%` }} />
          </div>
        </div>

        {/* Teams Grid */}
        <div className="teams-setup-grid mb-3">
          {teams.map((team, idx) => {
            return (
              <div key={idx} className="team-setup-card">
                <div className="team-setup-header">
                  <span
                    className="badge"
                    style={{ background: 'var(--bg-glass)', color: 'var(--accent-secondary)', border: '1px solid var(--border-subtle)' }}
                  >
                    Team {String(idx + 1).padStart(2, '0')}
                  </span>
                  {team.name.trim() && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-green)' }}>Named</span>
                  )}
                </div>

                {/* Team Name */}
                <div className="form-group mb-2">
                  <label className="form-label" htmlFor={`team-name-${idx}`}>Team Name *</label>
                  <input
                    id={`team-name-${idx}`}
                    className="form-control"
                    type="text"
                    placeholder={`Team ${idx + 1}`}
                    value={team.name}
                    onChange={e => updateTeam(idx, 'name', e.target.value)}
                  />
                </div>

                {/* Players */}
                <div>
                  <label className="form-label">Players</label>
                  {team.players.map((player, pi) => (
                    <div key={pi} className="player-input-row">
                      <span className="player-num">{pi + 1}.</span>
                      <input
                        id={`player-${idx}-${pi}`}
                        className="player-input"
                        type="text"
                        placeholder={`Player ${pi + 1}`}
                        value={player}
                        onChange={e => updatePlayer(idx, pi, e.target.value)}
                      />
                      {team.players.length > 1 && (
                        <button
                          className="set-remove-btn"
                          onClick={() => removePlayer(idx, pi)}
                          title="Remove player"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  ))}
                  {team.players.length < 4 && (
                    <button
                      className="set-add-btn"
                      style={{ marginTop: '0.4rem' }}
                      onClick={() => addPlayer(idx)}
                    >
                      + Add Player
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {error && <div className="alert alert-error mb-2">{error}</div>}

        <div className="card team-setup-submit" style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Ready to generate fixtures?</div>
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              All {teams.length} teams named; random group draw, fixtures and standings generated
            </div>
          </div>
          <button
            id="generate-fixtures-btn"
            className="btn btn-success btn-lg"
            onClick={handleSubmit}
            disabled={submitting || completedTeams < teams.length}
          >
            {submitting ? 'Generating...' : 'Generate Fixtures'}
          </button>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
