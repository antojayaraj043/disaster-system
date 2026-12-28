import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FiCheckCircle, FiMinusCircle, FiRefreshCw, FiUsers, FiSend } from 'react-icons/fi';
import AppLayout from '../components/AppLayout';
import StatsCard from '../components/StatsCard';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusChecklist from '../components/StatusChecklist';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import socket, { connectSocket } from '../utils/socket';
import { getDemoReports } from '../utils/offlineStore';
import './MediatorDashboard.css';

const STAGES = ['reported', 'verified', 'assigned', 'progress', 'resolved'];

function stageOf(report) {
  switch (report.status) {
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

function Tick({ on }) {
  return on
    ? <FiCheckCircle className="tick on" title="Done" />
    : <FiMinusCircle className="tick off" title="Pending" />;
}

function MediatorDashboard() {
  const { user } = useAuth();
  const [reports, setReports] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [assigning, setAssigning] = useState({});
  const [teamPick, setTeamPick] = useState({});
  const [lastUpdate, setLastUpdate] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      const [repRes, teamRes] = await Promise.all([
        api.get('/reports'),
        api.get('/rescue/teams').catch(() => ({ data: { teams: [] } })),
      ]);
      const list = Array.isArray(repRes.data) ? repRes.data : repRes.data.reports || [];
      setReports(list);
      const tlist = Array.isArray(teamRes.data) ? teamRes.data : teamRes.data.teams || [];
      setTeams(tlist);
      setLastUpdate(new Date());
    } catch {
      // Offline demo fallback — dashboard still updates from local reports
      setReports(getDemoReports());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    connectSocket(user?.id);
    const onNew = () => { fetchAll(); toast.info('New emergency report received'); };
    const onUpd = () => fetchAll();
    socket.on('new-report', onNew);
    socket.on('report-updated', onUpd);
    socket.on('team-assigned', onUpd);
    const poll = setInterval(fetchAll, 8000);
    return () => {
      socket.off('new-report', onNew);
      socket.off('report-updated', onUpd);
      socket.off('team-assigned', onUpd);
      clearInterval(poll);
    };
  }, [fetchAll, user]);

  const handleAssign = async (reportId) => {
    const teamId = teamPick[reportId];
    if (!teamId) {
      toast.warn('Select a rescue team first');
      return;
    }
    setAssigning((p) => ({ ...p, [reportId]: true }));
    try {
      await api.post('/rescue/assign', { reportId, teamId });
      toast.success('Team assigned — citizen notified by SMS + in-app');
      fetchAll();
    } catch {
      toast.error('Assignment failed — is the backend running?');
    } finally {
      setAssigning((p) => ({ ...p, [reportId]: false }));
    }
  };

  const counts = {
    total: reports.length,
    active: reports.filter((r) => ['pending', 'ai_analyzing', 'verified', 'assigned', 'in_progress'].includes(r.status)).length,
    assigned: reports.filter((r) => ['assigned', 'in_progress', 'resolved'].includes(r.status)).length,
    resolved: reports.filter((r) => r.status === 'resolved').length,
  };

  if (loading) return <AppLayout><LoadingSpinner fullPage /></AppLayout>;

  return (
    <AppLayout>
      <div className="page-header mediator-head">
        <div>
          <h1>Mediator Desk 🛟</h1>
          <p>Welcome, {user?.name} ({user?.phone || 'no phone'}) — triage reports, assign crews, watch every stage turn green.</p>
        </div>
        <button className="btn btn-outline btn-sm" onClick={fetchAll}><FiRefreshCw /> Refresh</button>
      </div>
      {lastUpdate && <p className="last-update">Live — last synced {lastUpdate.toLocaleTimeString()} • auto-refresh every 8s</p>}

      <div className="grid-4 dashboard-stats">
        <StatsCard icon={<FiUsers />} count={counts.total} label="Total Reports" color="var(--info)" />
        <StatsCard icon={<FiUsers />} count={counts.active} label="Needs Action" color="var(--primary)" />
        <StatsCard icon={<FiUsers />} count={counts.assigned} label="Crew Assigned" color="var(--accent)" />
        <StatsCard icon={<FiCheckCircle />} count={counts.resolved} label="Resolved" color="var(--success)" />
      </div>

      <div className="card queue-card">
        <h3>Live Response Pipeline — every column ticks green as the report moves</h3>
        <div className="table-wrapper">
          <table className="data-table mediator-table">
            <thead>
              <tr>
                <th>Report (reporter ☎)</th>
                <th>Reported</th>
                <th>AI Verified</th>
                <th>Assigned</th>
                <th>In Progress</th>
                <th>Resolved</th>
                <th>Assign crew</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((r) => {
                const s = stageOf(r);
                const id = r._id || r.id;
                const reporter = r.userId && typeof r.userId === 'object' ? r.userId : null;
                return (
                  <tr key={id}>
                    <td>
                      <Link to={`/report/${id}`}><strong>{r.title}</strong></Link>
                      <div className="rep-sub">{reporter ? `${reporter.name || ''} • ${reporter.phone || r.reporterPhone || 'no phone'}` : (r.reporterPhone || r.location?.address || '')}</div>
                      <StatusChecklist status={r.status} />
                    </td>
                    {STAGES.map((_, i) => (
                      <td key={i} className="tick-cell"><Tick on={i <= s} /></td>
                    ))}
                    <td>
                      {s >= 4 ? (
                        <span className="badge done-badge">Closed</span>
                      ) : (
                        <div className="assign-inline">
                          <select value={teamPick[id] || ''} onChange={(e) => setTeamPick({ ...teamPick, [id]: e.target.value })}>
                            <option value="">Pick crew…</option>
                            {teams.map((t) => (
                              <option key={t._id || t.id} value={t._id || t.id}>
                                {t.teamName} ({t.status})
                              </option>
                            ))}
                          </select>
                          <button className="btn btn-primary btn-sm" disabled={!!assigning[id]} onClick={() => handleAssign(id)}>
                            <FiSend /> {assigning[id] ? '…' : 'Assign'}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
              {reports.length === 0 && (
                <tr><td colSpan={7} className="no-data">No reports yet — submit one as an End User to see this desk light up.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}

export default MediatorDashboard;
