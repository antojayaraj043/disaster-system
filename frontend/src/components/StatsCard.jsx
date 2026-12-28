import './StatsCard.css';

function StatsCard({ icon, count, label, color = 'var(--primary)' }) {
  return (
    <div className="stats-card" style={{ '--accent-color': color }}>
      <div className="stats-card-icon">{icon}</div>
      <div className="stats-card-content">
        <span className="stats-card-count">{count ?? 0}</span>
        <span className="stats-card-label">{label}</span>
      </div>
    </div>
  );
}

export default StatsCard;
