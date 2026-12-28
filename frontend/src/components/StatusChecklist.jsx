import { FiCheckCircle, FiCircle } from 'react-icons/fi';
import './StatusChecklist.css';

// Green-tick pipeline shown on BOTH dashboards:
// Reported -> AI Verified -> Team Assigned -> In Progress -> Resolved
export const PIPELINE = [
  { key: 'reported', label: 'Reported', match: ['pending', 'ai_analyzing', 'verified', 'assigned', 'in_progress', 'resolved'] },
  { key: 'verified', label: 'AI Verified', match: ['verified', 'assigned', 'in_progress', 'resolved'] },
  { key: 'assigned', label: 'Team Assigned', match: ['assigned', 'in_progress', 'resolved'] },
  { key: 'progress', label: 'In Progress', match: ['in_progress', 'resolved'] },
  { key: 'resolved', label: 'Resolved', match: ['resolved'] },
];

export function stageIndex(status) {
  switch (status) {
    case 'pending':
    case 'ai_analyzing':
      return 0;
    case 'verified':
      return 1;
    case 'assigned':
      return 2;
    case 'in_progress':
      return 3;
    case 'resolved':
      return 4;
    default:
      return 0;
  }
}

function StatusChecklist({ status }) {
  const idx = stageIndex(status);
  return (
    <div className="status-checklist">
      {PIPELINE.map((step, i) => {
        const done = i <= idx && status !== 'rejected';
        return (
          <div key={step.key} className={`check-item ${done ? 'done' : 'todo'}`}>
            {done ? <FiCheckCircle className="check-icon done-icon" /> : <FiCircle className="check-icon" />}
            <span>{step.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export default StatusChecklist;
