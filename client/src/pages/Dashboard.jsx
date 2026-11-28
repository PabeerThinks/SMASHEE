import { useState, useEffect, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { getTournamentByCode, getFixtures, getStandings, getTeams, updateMatchResult } from '../services/api';
import ScoreEntryModal from '../components/ScoreEntryModal';
import GroupStandings from '../components/GroupStandings';
import FixtureList from '../components/FixtureList';
import BracketView from '../components/BracketView';
import Toast from '../components/Toast';
import SiteFooter from '../components/SiteFooter';

const STATUS_LABELS = {
  setup: { label: 'Setup', color: 'var(--accent-orange)' },
  group_stage: { label: 'Group Stage', color: 'var(--accent-blue)' },
  knockout: { label: 'Knockout Stage', color: 'var(--accent-secondary)' },
  complete: { label: 'Complete', color: 'var(--accent-green)' }
};

const ROUND_LABELS = {
  group: 'Group Stage',
  r16: 'Round of 16',
  quarter: 'Quarter Finals',
  semi: 'Semi Finals',
  final: 'Final'
};

export default function Dashboard() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [tournament, setTournament] = useState(null);
  const [matches, setMatches] = useState([]);
  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('fixtures');
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [teams, setTeams] = useState([]);
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3500);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [tRes, fRes, sRes, teamsRes] = await Promise.all([
        getTournamentByCode(code),
        getFixtures(code),
        getStandings(code),
        getTeams(code)
      ]);
      setTournament(tRes.data.tournament);
      setMatches(fRes.data.matches);
      setStandings(sRes.data.standings);
      setTeams(teamsRes.data.teams);
      if (tRes.data.tournament.status === 'complete') setActiveTab('history');
    } catch {
      navigate('/');
    } finally {
      setLoading(false);
    }
  }, [code, navigate]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleResultSubmit = async (result) => {
    try {
      await updateMatchResult(code, selectedMatch.id, result);
      setSelectedMatch(null);
      addToast('Result recorded successfully.', 'success');
      await loadData();
    } catch (err) {
      addToast(err.message, 'error');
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

  // Group matches by round
  const groupMatches = matches.filter(m => m.round === 'group');
  const knockoutMatches = matches.filter(m => m.round !== 'group');

  const completedGroupMatches = groupMatches.filter(m => m.status === 'completed').length;
  const totalCompleted = matches.filter(m => m.status === 'completed').length;
  const isComplete = tournament.status === 'complete';
  const hasStandings = tournament.format === 'group_knockout';
  const historyMatches = matches.filter(m => m.status === 'completed');
  const finalMatch = matches.find(m => m.round === 'final' && m.status === 'completed');
  const champion = finalMatch
    ? teams.find(team => String(team.id) === String(finalMatch.winner_id))
    : null;

  const statusInfo = STATUS_LABELS[tournament.status] || STATUS_LABELS.setup;

  const knockoutRounds = [...new Set(knockoutMatches.map(m => m.round))].sort((a, b) => {
    const order = ['r16', 'quarter', 'semi', 'final'];
    return order.indexOf(a) - order.indexOf(b);
  });

    return (
    <div className="app-container">
      {/* Navbar */}
      <nav className="navbar">
        <Link to="/" className="navbar-brand">
          <span className="navbar-logo">SMASHEEE</span>
        </Link>
        <div className="navbar-code-badge">
          {code}
        </div>
      </nav>

      <div className="page-container wide">
        {/* Tournament Status Bar */}
        <div className="tournament-status-bar">
          <div className="status-info">
            <div className="status-item">
              <span className="status-item-label">Tournament</span>
              <span className="status-item-value" style={{ fontSize: '1.1rem' }}>{tournament.name}</span>
            </div>
            <div className="status-item">
              <span className="status-item-label">Status</span>
              <span className="badge" style={{
                background: statusInfo.color + '20',
                color: statusInfo.color,
                border: `1px solid ${statusInfo.color}40`
              }}>
                {statusInfo.label}
              </span>
            </div>
            <div className="status-item">
              <span className="status-item-label">Teams</span>
              <span className="status-item-value">{tournament.num_teams}</span>
            </div>
            <div className="status-item">
              <span className="status-item-label">Matches Done</span>
              <span className="status-item-value">{totalCompleted}/{matches.length}</span>
            </div>
            <div className="status-item">
              <span className="status-item-label">Format</span>
              <span className="badge badge-purple">
                {tournament.knockout_stage === 'super16' ? 'Super 16' :
                 tournament.knockout_stage === 'quarter' ? 'Quarter Final' :
                 tournament.knockout_stage === 'semi' ? 'Semi Final' : 'Final'}
              </span>
            </div>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => { navigator.clipboard.writeText(code); addToast('Code copied to clipboard!', 'success'); }}
            id="copy-code-btn"
          >
            Copy Code
          </button>
        </div>

        <div className="tabs dashboard-tabs mb-3" role="tablist" aria-label="Tournament pages">
          {!isComplete && (
            <button className={`tab-btn ${activeTab === 'fixtures' ? 'active' : ''}`} onClick={() => setActiveTab('fixtures')} id="tab-fixtures" role="tab" aria-selected={activeTab === 'fixtures'}>
              Fixtures
            </button>
          )}
          {isComplete && (
            <button className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')} id="tab-history" role="tab" aria-selected={activeTab === 'history'}>
              History
            </button>
          )}
          {hasStandings && (
            <button className={`tab-btn ${activeTab === 'standings' ? 'active' : ''}`} onClick={() => setActiveTab('standings')} id="tab-standings" role="tab" aria-selected={activeTab === 'standings'}>
              Points Table
            </button>
          )}
          {!isComplete && knockoutMatches.length > 0 && (
            <button className={`tab-btn ${activeTab === 'bracket' ? 'active' : ''}`} onClick={() => setActiveTab('bracket')} id="tab-bracket" role="tab" aria-selected={activeTab === 'bracket'}>
              Bracket
            </button>
          )}
        </div>

        {/* Fixtures are replaced by a read-only history once the final is complete. */}
        {!isComplete && activeTab === 'fixtures' && (
          <div>
            {/* League or group-stage fixtures */}
            {groupMatches.length > 0 && (
              <div className="mb-3">
                <div className="section-header">
                  <div>
                    <div className="section-title">
                      {tournament.num_groups === 1 ? 'All-play-all League' : 'Group Stage Matches'}
                    </div>
                    <div className="section-subtitle">
                      {completedGroupMatches} of {groupMatches.length} played · rest-aware match order
                    </div>
                  </div>
                  <span className="badge badge-blue">
                    {completedGroupMatches}/{groupMatches.length}
                  </span>
                </div>

                <FixtureList
                  matches={groupMatches}
                  onEnterResult={setSelectedMatch}
                  canEdit={!isComplete}
                  groupStage={tournament.num_groups > 1}
                />
              </div>
            )}

            {/* Knockout Matches */}
            {knockoutRounds.map(round => {
              const rMatches = knockoutMatches.filter(m => m.round === round);
              const isCurrentRound = tournament.current_round === round;
              return (
                <div key={round} className="mb-3">
                  <div className="section-header">
                    <div>
                      <div className="section-title">
                        {ROUND_LABELS[round] || round}
                        {isCurrentRound && <span className="badge badge-green" style={{ marginLeft: '0.75rem', fontSize: '0.7rem' }}>ACTIVE</span>}
                      </div>
                      <div className="section-subtitle">
                        {rMatches.filter(m => m.status === 'completed').length}/{rMatches.length} played
                      </div>
                    </div>
                  </div>
                  <FixtureList
                    matches={rMatches}
                    onEnterResult={setSelectedMatch}
                    canEdit={!isComplete}
                    isKnockout={true}
                  />
                </div>
              );
            })}

            {matches.length === 0 && (
              <div className="empty-state">
                <h3>No fixtures yet</h3>
                <p>Add teams to generate fixtures automatically</p>
              </div>
            )}
          </div>
        )}

        {/* STANDINGS TAB */}
        {activeTab === 'standings' && hasStandings && (
          <div>
            {standings.length > 0 ? (
              <GroupStandings
                standings={standings}
                teamsAdvancingPerGroup={tournament.teams_advancing_per_group}
                knockoutStage={tournament.knockout_stage}
                isLeague={tournament.num_groups === 1}
              />
            ) : (
              <div className="empty-state">
                <h3>No standings yet</h3>
                <p>Results will appear here as matches are played</p>
              </div>
            )}
          </div>
        )}

        {/* BRACKET TAB */}
        {!isComplete && activeTab === 'bracket' && (
          <BracketView
            matches={knockoutMatches}
          />
        )}

        {isComplete && activeTab === 'history' && (
          <section className="tournament-history">
            <div className="champion-banner card">
              <div>
                <p className="champion-eyebrow">Tournament complete</p>
                <h1>Congratulations{champion ? `, ${champion.name}` : ''}!</h1>
                <p>
                  {champion?.players?.length
                    ? `Well played, ${champion.players.map(player => player.name).join(', ')} — you are the ${tournament.name} champions!`
                    : champion
                      ? `${champion.name} are the ${tournament.name} champions. Congratulations to all the players!`
                      : `Congratulations to the champions of ${tournament.name}!`}
                </p>
              </div>
            </div>
            <div className="section-header">
              <div>
                <div className="section-title">Match History</div>
                <div className="section-subtitle">Final results from the completed tournament</div>
              </div>
            </div>
            <FixtureList matches={historyMatches} canEdit={false} groupStage={tournament.num_groups > 1} />
          </section>
        )}
      </div>

      {/* Score Entry Modal */}
      {selectedMatch && !isComplete && (
        <ScoreEntryModal
          match={selectedMatch}
          onClose={() => setSelectedMatch(null)}
          onSubmit={handleResultSubmit}
        />
      )}

      {/* Toasts */}
      <Toast toasts={toasts} />
      <SiteFooter />
    </div>
  );
}
