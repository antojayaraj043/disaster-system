import { useState, useEffect } from 'react';
import AppLayout from '../components/AppLayout';
import ReportCard from '../components/ReportCard';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import './ReportsList.css';

function ReportsList() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const fetchReports = async () => {
      try {
        // Citizens see only theirs; rescue members see their assignments as reports;
        // mediators/admins/government see everything.
        if (user?.role === 'rescue') {
          const { data } = await api.get('/rescue/assignments');
          const list = Array.isArray(data) ? data : data.assignments || [];
          const asReports = list
            .map((a) => (a.reportId && typeof a.reportId === 'object' ? { ...a.reportId, _assignment: a } : null))
            .filter(Boolean);
          setReports(asReports);
        } else {
          const endpoint = user?.role === 'citizen' ? '/reports/my-reports' : '/reports';
          const { data } = await api.get(endpoint);
          setReports(Array.isArray(data) ? data : data.reports || []);
        }
      } catch {
        setReports([]);
      } finally {
        setLoading(false);
      }
    };
    fetchReports();
  }, [user]);

  const filtered = reports.filter((r) => {
    if (filter === 'all') return true;
    return r.status === filter;
  });

  const title = user?.role === 'citizen'
    ? 'My Reports'
    : user?.role === 'rescue'
      ? 'My Assigned Reports'
      : 'All Reports';

  if (loading) return <AppLayout><LoadingSpinner fullPage /></AppLayout>;

  return (
    <AppLayout>
      <div className="reports-list-header">
        <div>
          <h1>{title}</h1>
          <p>{filtered.length} report{filtered.length !== 1 ? 's' : ''}</p>
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="status-filter">
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="ai_analyzing">AI Analyzing</option>
          <option value="verified">Verified</option>
          <option value="assigned">Assigned</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="card empty-reports">
          <p>No reports found.</p>
        </div>
      ) : (
        <div className="reports-grid">
          {filtered.map((report) => (
            <ReportCard key={report._id || report.id} report={report} />
          ))}
        </div>
      )}
    </AppLayout>
  );
}

export default ReportsList;
