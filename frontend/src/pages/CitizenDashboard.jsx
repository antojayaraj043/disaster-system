import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FiFileText, FiAlertCircle, FiCheckCircle, FiPlus, FiMap, FiPhone, FiUsers } from 'react-icons/fi';
import AppLayout from '../components/AppLayout';
import StatsCard from '../components/StatsCard';
import ReportCard from '../components/ReportCard';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusChecklist from '../components/StatusChecklist';
import { useAuth } from '../context/AuthContext';
import api, { backendFileUrl } from '../utils/api';
import socket, { connectSocket } from '../utils/socket';
import { getDemoReports, getDemoNotifications, isOfflineError } from '../utils/offlineStore';
import './CitizenDashboard.css';

function CitizenDashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    try {
      const [repRes, notRes] = await Promise.all([
        api.get('/reports/my-reports'),
        api.get('/notifications').catch(() => ({ data: { notifications: [] } })),
      ]);
      setReports(Array.isArray(repRes.data) ? repRes.data : repRes.data.reports || []);
      const nlist = Array.isArray(notRes.data) ? notRes.data : notRes.data.notifications || [];
      setNotifications(nlist);
    } catch (err) {
      if (isOfflineError(err)) {
        setReports(getDemoReports());
        setNotifications(getDemoNotifications());
      } else {
        setReports([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    connectSocket(user?.id);
    const refresh = () => fetchAll();
    socket.on('report-updated', refresh);
    socket.on('notification', refresh);
    socket.on('team-assigned', refresh);
    const poll = setInterval(fetchAll, 10000);
    return () => {
      socket.off('report-updated', refresh);
      socket.off('notification', refresh);
      socket.off('team-assigned', refresh);
      clearInterval(poll);
    };
  }, [fetchAll, user]);

  const activeCount = reports.filter((r) =>
    ['pending', 'ai_analyzing', 'verified', 'assigned', 'in_progress'].includes(r.status)
  ).length;
  const resolvedCount = reports.filter((r) => r.status === 'resolved').length;
  const rescueNotes = notifications.filter((n) => n.teamName || /rescue|assigned/i.test(n.title || '')).slice(0, 3);

  if (loading) return <AppLayout><LoadingSpinner fullPage /></AppLayout>;

  return (
    <AppLayout>
      <div className="page-header">
        <h1>Welcome, {user?.name}! 👋</h1>
        <p>End-user dashboard • SMS updates go to <strong>{user?.phone || 'your mobile'}</strong></p>
      </div>

      <div className="grid-3 dashboard-stats">
        <StatsCard icon={<FiFileText />} count={reports.length} label="My Reports" color="var(--info)" />
        <StatsCard icon={<FiAlertCircle />} count={activeCount} label="Active Emergencies" color="var(--accent)" />
        <StatsCard icon={<FiCheckCircle />} count={resolvedCount} label="Resolved" color="var(--success)" />
      </div>

      {rescueNotes.length > 0 && (
        <div className="card rescue-alert">
          <h3><FiUsers /> Rescue updates for you</h3>
          {rescueNotes.map((n) => (
            <div key={n._id || n.id} className="rescue-note">
              <strong>{n.title}</strong>
              <p>{n.message}</p>
              {(n.teamContact || n.teamName) && (
                <p className="rescue-contact">
                  <FiPhone /> {n.teamName} • {n.teamContact}
                  {Array.isArray(n.teamMembers) && n.teamMembers.length > 0 && ` • Crew: ${n.teamMembers.join(', ')}`}
                </p>
              )}
            </div>
          ))}
          <Link to="/notifications" className="btn btn-outline btn-sm">View all notifications</Link>
        </div>
      )}

      <div className="quick-actions">
        <Link to="/report/new" className="btn btn-primary">
          <FiPlus /> Report Emergency
        </Link>
        <Link to="/map" className="btn btn-outline">
          <FiMap /> View Map
        </Link>
      </div>

      <div className="recent-reports-section">
        <h2>My Recent Reports (with live rescue pipeline)</h2>
        {reports.length === 0 ? (
          <div className="empty-state card">
            <FiAlertCircle className="empty-icon" />
            <p>No reports yet. Report an emergency to get started.</p>
            <Link to="/report/new" className="btn btn-primary btn-sm">Report Now</Link>
          </div>
        ) : (
          <div className="reports-grid">
            {reports.slice(0, 6).map((report) => (
              <div key={report._id || report.id} className="citizen-report-wrap">
                <ReportCard report={report} />
                <div className="citizen-check card">
                  <StatusChecklist status={report.status} />
                  {report.images?.[0] && (
                    <img src={backendFileUrl(report.images[0])} alt="" className="citizen-thumb" loading="lazy" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

export default CitizenDashboard;
