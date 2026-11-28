import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createTournament } from '../services/api';
import SiteFooter from '../components/SiteFooter';

const KNOCKOUT_STAGES = [
  {
    id: 'super16',
    title: 'Super 16',
    desc: 'R16, QF, SF, Final (top 16 advance)',
    teams: 16
  },
  {
    id: 'quarter',
    title: 'Quarter Final',
    desc: 'QF, SF, Final (top 8 advance)',
    teams: 8
  },
  {
    id: 'semi',
    title: 'Semi Final',
    desc: 'SF, Final (top 4 advance)',
    teams: 4
  },
  {
    id: 'final',
    title: 'Final',
    desc: 'Top 2 advance directly to the final',
    teams: 2
  }
];

const FORMATS = [
  {
    id: 'group_knockout',
    title: 'Group + Knockout',
    desc: 'Random groups, round-robin, knockout'
  },
  {
    id: 'all_play_all',
    title: 'All-play-all + Knockout',
    desc: 'Every team plays every other team'
  },
  {
    id: 'knockout',
    title: 'Knockout Only',
    desc: 'Direct bracket with no league stage'
  }
];

const getGroupOptions = (numTeams, stageTeams) =>
  Array.from({ length: Math.min(8, Math.floor(numTeams / 2)) - 1 }, (_, index) => index + 2)
    .filter(groupCount =>
      stageTeams % groupCount === 0 &&
      stageTeams / groupCount <= Math.floor(numTeams / groupCount)
    );

export default function CreateTournament() {
  const navigate = useNavigate();

  const step = 1;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    format: 'group_knockout',
    knockoutStage: 'quarter',
    numTeams: 8,
    numGroups: 2
  });

  const stageTeams = KNOCKOUT_STAGES.find(stage => stage.id === form.knockoutStage).teams;
  const validGroups = getGroupOptions(form.numTeams, stageTeams);
  const advancingPerGroup = form.numGroups > 1 ? stageTeams / form.numGroups : stageTeams;
  const advancingOk = form.format === 'all_play_all'
    ? form.numTeams >= stageTeams
    : form.format === 'knockout'
      ? form.numTeams === stageTeams
      : validGroups.includes(form.numGroups);

  const handleChange = (field, value) => {
    setForm(prev => {
      const next = { ...prev, [field]: value };

      if (field === 'numTeams') {
        if (value % 2 !== 0) next.format = 'all_play_all';
        const selectedStage = KNOCKOUT_STAGES.find(stage => stage.id === next.knockoutStage);
        if (selectedStage.teams > value) {
          next.knockoutStage = KNOCKOUT_STAGES.find(stage => stage.teams <= value).id;
        }
      }

      if (field === 'knockoutStage' && next.format === 'knockout') {
        const selectedStage = KNOCKOUT_STAGES.find(stage => stage.id === value);
        if (next.numTeams !== selectedStage.teams) next.format = 'all_play_all';
      }

      if (next.format === 'group_knockout') {
        const selectedStage = KNOCKOUT_STAGES.find(stage => stage.id === next.knockoutStage);
        const options = getGroupOptions(next.numTeams, selectedStage.teams);
        if (!options.includes(next.numGroups)) next.numGroups = options[0] || 2;
      }

      return next;
    });
    setError('');
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError('Tournament name is required'); return; }
    if (!advancingOk) {
      setError(form.format === 'knockout'
        ? `Knockout-only tournaments need exactly ${stageTeams} teams`
        : 'Choose a group count that can advance the selected number of teams');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await createTournament({
        name: form.name.trim(),
        format: form.format === 'knockout' ? 'knockout' : 'group_knockout',
        knockoutStage: form.knockoutStage,
        numTeams: form.numTeams,
        numGroups: form.format === 'group_knockout' ? form.numGroups :
          form.format === 'all_play_all' ? 1 : null,
        teamsPerGroup: form.format === 'group_knockout' ? Math.ceil(form.numTeams / form.numGroups) :
          form.format === 'all_play_all' ? form.numTeams : null,
        teamsAdvancingPerGroup: form.format === 'group_knockout' ? advancingPerGroup :
          form.format === 'all_play_all' ? stageTeams : null
      });
      const code = res.data.tournament.code;
      navigate(`/setup/${code}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      {/* Minimal Navbar */}
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          <span className="navbar-logo">SMASHEEE</span>
        </Link>
        <button className="btn btn-secondary btn-sm" onClick={() => navigate('/')}>
          Back
        </button>
      </nav>

      <div className="page-container" style={{ maxWidth: 700 }}>
        {/* Step indicator */}
        <div className="step-indicator mt-3 mb-3">
          {['Tournament Setup', 'Team Setup', 'Go!'].map((label, i) => (
            <div key={label} className="step-item">
              {i > 0 && <div className={`step-line ${step > i ? 'active' : ''}`} />}
              <div>
                <div className={`step-dot ${step === i + 1 ? 'active' : step > i + 1 ? 'completed' : 'pending'}`}>
                  {i + 1}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="page-hero" style={{ padding: '0 0 2rem' }}>
          <h1 style={{ fontSize: '2rem' }}>Create Tournament</h1>
          <p>Set up your badminton tournament in minutes</p>
        </div>

        <div className="card">
          {/* Tournament Name */}
          <div className="form-group">
            <label className="form-label" htmlFor="tournament-name">Tournament Name</label>
            <input
              id="tournament-name"
              className="form-control"
              type="text"
              placeholder="e.g. City Badminton Open 2025"
              value={form.name}
              onChange={e => handleChange('name', e.target.value)}
            />
          </div>

          {/* Number of Teams */}
          <div className="form-group">
            <label className="form-label" htmlFor="num-teams">Number of Teams</label>
            <select
              id="num-teams"
              className="form-control"
              value={form.numTeams}
              onChange={e => handleChange('numTeams', parseInt(e.target.value))}
            >
              {Array.from({ length: 29 }, (_, index) => index + 4).map(n => (
                <option key={n} value={n}>{n} Teams</option>
              ))}
            </select>
          </div>

          <hr className="divider" />

          {/* Tournament Format */}
          <div className="form-group">
            <label className="form-label">Tournament Format</label>
            <div className="option-cards">
              {FORMATS.map(f => {
                const unavailable = (form.numTeams % 2 !== 0 && f.id !== 'all_play_all') ||
                  (f.id === 'knockout' && form.numTeams !== stageTeams);
                return (
                  <div
                    key={f.id}
                    id={`format-${f.id}`}
                    className={`option-card ${form.format === f.id ? 'selected' : ''} ${unavailable ? 'disabled' : ''}`}
                    aria-disabled={unavailable}
                    onClick={() => { if (!unavailable) handleChange('format', f.id); }}
                  >
                    <div className="option-title">{f.title}</div>
                    <div className="option-desc">{f.desc}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Group Config — only if group_knockout */}
          {form.format === 'group_knockout' && (
            <div className="card" style={{ background: 'var(--bg-secondary)', marginBottom: '1rem' }}>
              <div style={{ fontWeight: 700, marginBottom: '1rem', color: 'var(--text-secondary)', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Random Group Configuration
              </div>
              <div className="grid-2">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="num-groups">Number of Groups</label>
                  <select
                    id="num-groups"
                    className="form-control"
                    value={form.numGroups}
                    onChange={e => handleChange('numGroups', parseInt(e.target.value))}
                  >
                    {validGroups.map(n => (
                      <option key={n} value={n}>{n} Groups</option>
                    ))}
                  </select>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Qualifiers</label>
                  <div className="form-control" style={{ display: 'flex', alignItems: 'center' }}>
                    Top {advancingPerGroup} per group · {stageTeams} total
                  </div>
                </div>
              </div>

              {/* Summary */}
              <div style={{
                marginTop: '1rem',
                padding: '0.75rem 1rem',
                background: 'var(--bg-primary)',
                borderRadius: 'var(--radius-sm)',
                fontSize: '0.85rem',
                display: 'flex',
                gap: '1.5rem',
                flexWrap: 'wrap'
              }}>
                <span>Teams are randomly assigned after names are entered</span>
                <span><strong>{Math.floor(form.numTeams / form.numGroups)}–{Math.ceil(form.numTeams / form.numGroups)}</strong> teams/group</span>
              </div>
            </div>
          )}

          {form.format === 'all_play_all' && (
            <div className="alert alert-info">
              Every team will play every other team in one league. The top {stageTeams} teams advance.
            </div>
          )}

          <hr className="divider" />

          {/* Knockout Stage */}
          <div className="form-group">
            <label className="form-label">Knockout Stage</label>
            <div className="option-cards">
              {KNOCKOUT_STAGES.map(s => (
                <div
                  key={s.id}
                  id={`knockout-${s.id}`}
                  className={`option-card ${form.knockoutStage === s.id ? 'selected' : ''} ${form.numTeams < s.teams ? 'disabled' : ''}`}
                  aria-disabled={form.numTeams < s.teams}
                  onClick={() => { if (form.numTeams >= s.teams) handleChange('knockoutStage', s.id); }}
                >
                  <div className="option-title">{s.title}</div>
                  <div className="option-desc">{s.desc}</div>
                </div>
              ))}
            </div>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <button
            id="create-tournament-submit"
            className="btn btn-primary btn-full btn-lg"
            onClick={handleSubmit}
            disabled={loading || !form.name.trim() || !advancingOk}
          >
            {loading ? 'Creating...' : 'Create Tournament & Set Up Teams'}
          </button>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
