import { useNavigate } from 'react-router-dom';
import { FiMapPin, FiClock } from 'react-icons/fi';
import './ReportCard.css';

const severityColors = {
  low: '#27ae60',
  medium: '#f1c40f',
  high: '#f39c12',
  critical: '#e74c3c',
};

const statusColors = {
  pending: '#95a5a6',
  verified: '#3498db',
  assigned: '#9b59b6',
  in_progress: '#f39c12',
  resolved: '#27ae60',
};

function ReportCard({ report }) {
  const navigate = useNavigate();

  const severity = report.aiResult?.severity || report.severity || 'medium';
  const disasterType = report.aiResult?.disasterType || report.disasterType || 'Unknown';
  const status = report.status || 'pending';

  const formatDate = (date) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div
      className="report-card"
      onClick={() => navigate(`/report/${report._id || report.id}`)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/report/${report._id || report.id}`)}
    >
      <div className="report-card-header">
        <h3>{report.title}</h3>
        <span
          className="badge severity-badge"
          style={{ background: `${severityColors[severity]}22`, color: severityColors[severity] }}
        >
          {severity}
        </span>
      </div>

      <div className="report-card-meta">
        <span className="disaster-type">{disasterType}</span>
        <span
          className="badge status-badge"
          style={{ background: `${statusColors[status]}22`, color: statusColors[status] }}
        >
          {status.replace('_', ' ')}
        </span>
      </div>

      <div className="report-card-footer">
        <span className="report-location">
          <FiMapPin /> {report.address || report.location?.address || 'Location unavailable'}
        </span>
        <span className="report-date">
          <FiClock /> {formatDate(report.createdAt)}
        </span>
      </div>

      {report.aiResult?.priority && (
        <div className="report-priority">
          Priority: <strong>{report.aiResult.priority}</strong>
        </div>
      )}
    </div>
  );
}

export default ReportCard;
