const STAGE_ADVANCE_COUNT = { super16: 16, quarter: 8, semi: 4, final: 2 };

export default function GroupStandings({ standings, teamsAdvancingPerGroup, knockoutStage, isLeague = false }) {
  if (!standings || standings.length === 0) {
    return (
      <div className="empty-state">
        <h3>No points table available yet</h3>
        <p>The table will appear after teams are added to this tournament.</p>
      </div>
    );
  }

  // Group by group_name
  const groups = {};
  for (const row of standings) {
    if (!groups[row.group_name]) groups[row.group_name] = [];
    groups[row.group_name].push(row);
  }

  // Sort each group
  for (const g of Object.keys(groups)) {
    groups[g].sort((a, b) =>
      b.points - a.points ||
      (b.points_for - b.points_against) - (a.points_for - a.points_against) ||
      b.points_for - a.points_for
    );
  }

  const advance = isLeague
    ? STAGE_ADVANCE_COUNT[knockoutStage] || 2
    : teamsAdvancingPerGroup || 2;

  return (
    <div>
      <div className="section-header mb-3">
        <div className="section-title">{isLeague ? 'League Standings' : 'Group Standings'}</div>
        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          {isLeague ? `Top ${advance} overall advance` : `Top ${advance} per group advance`} · Win = 2pts · Loss = 0pts
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: '1.25rem' }}>
        {Object.entries(groups).sort(([a], [b]) => a.localeCompare(b)).map(([groupName, rows]) => (
          <div key={groupName} className="card" style={{ padding: 0, overflow: 'hidden' }}>
            {/* Group Header */}
            <div style={{
              padding: '0.9rem 1.25rem',
              background: 'linear-gradient(135deg, rgba(200,255,0,0.12), rgba(142,188,40,0.08))',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="badge badge-purple">{isLeague ? 'League Table' : `Group ${groupName}`}</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {rows.length} teams
                </span>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--accent-green)', fontWeight: 600 }}>
                Top {advance} {isLeague ? 'overall' : 'advance'}
              </span>
            </div>

            <div className="standings-table-wrap">
              <table className="standings-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>#</th>
                  <th>Team</th>
                  <th style={{ textAlign: 'center' }}>Played</th>
                  <th style={{ textAlign: 'center' }}>Wins</th>
                  <th style={{ textAlign: 'center' }}>Losses</th>
                  <th style={{ textAlign: 'center' }}>For</th>
                  <th style={{ textAlign: 'center' }}>Against</th>
                  <th style={{ textAlign: 'center', color: 'var(--accent-primary)' }}>Net</th>
                  <th style={{ textAlign: 'center' }}>Match Pts</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  const isAdvancing = idx < advance;
                  const rank = idx + 1;
                  return (
                    <tr key={row.team_id} className={isAdvancing ? 'advancing-row' : ''}>
                      <td className="rank-cell">
                        <div className={`rank-medal rank-${rank <= 3 ? rank : 'other'}`}>
                          {rank}
                        </div>
                      </td>
                      <td className="team-name-cell">
                        {row.team_name}
                      </td>
                      <td style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>{row.played}</td>
                      <td style={{ textAlign: 'center', color: row.won > 0 ? 'var(--accent-green)' : 'var(--text-muted)' }}>{row.won}</td>
                      <td style={{ textAlign: 'center', color: row.lost > 0 ? 'var(--accent-red)' : 'var(--text-muted)' }}>{row.lost}</td>
                      <td style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>{row.points_for}</td>
                      <td style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>{row.points_against}</td>
                      <td style={{
                        textAlign: 'center',
                        fontWeight: 700,
                        color: row.points_for - row.points_against > 0
                          ? 'var(--accent-green)'
                          : row.points_for - row.points_against < 0
                            ? 'var(--accent-red)'
                            : 'var(--text-secondary)'
                      }}>
                        {row.points_for - row.points_against > 0 ? '+' : ''}
                        {row.points_for - row.points_against}
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 800, fontSize: '1rem', color: 'var(--accent-primary)' }}>
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div style={{
        marginTop: '1rem',
        display: 'flex',
        gap: '1.5rem',
        fontSize: '0.78rem',
        color: 'var(--text-muted)',
        flexWrap: 'wrap'
      }}>
        <span>P = Played</span>
        <span>W = Won</span>
        <span>L = Lost</span>
        <span>PF = Points For</span>
        <span>PA = Points Against</span>
        <span>Net = Points For − Points Against</span>
        <span>Match Pts = 2 per win</span>
        <span style={{ color: 'var(--accent-green)' }}>Highlighted teams are advancing</span>
      </div>
    </div>
  );
}
