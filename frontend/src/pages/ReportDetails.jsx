import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  FiDownload,
  FiShield,
  FiMapPin,
  FiClock,
  FiUsers,
  FiCheck,
  FiPhone,
} from 'react-icons/fi';
import AppLayout from '../components/AppLayout';
import MapView from '../components/MapView';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusChecklist from '../components/StatusChecklist';
import { useAuth } from '../context/AuthContext';
import api, { backendFileUrl } from '../utils/api';
import socket from '../utils/socket';
import './ReportDetails.css';

const STATUS_STEPS = ['pending', 'verified', 'assigned', 'in_progress', 'resolved'];
const STATUS_LABELS = {
  pending: 'Reported',
  verified: 'AI Verified',
  assigned: 'Team Assigned',
  in_progress: 'In Progress',
  resolved: 'Resolved',
};

function ReportDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [teams, setTeams] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState('');
  const [newStatus, setNewStatus] = useState('');
  const [activeImage, setActiveImage] = useState(0);

  const fetchReport = useCallback(async () => {
    try {
      const { data: res } = await api.get(`/reports/${id}`);
      setData(res);
      setNewStatus((prev) => prev || res.report?.status || '');
      setActiveImage(0);
    } catch {
      toast.error('Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  // Live refresh when mediator assigns / status changes elsewhere
  useEffect(() => {
    const refresh = () => fetchReport();
    socket.on('report-updated', refresh);
    socket.on('team-assigned', refresh);
    return () => {
      socket.off('report-updated', refresh);
      socket.off('team-assigned', refresh);
    };
  }, [fetchReport]);

  useEffect(() => {
    if (user?.role === 'admin' || user?.role === 'mediator') {
      api.get('/rescue/teams').then(({ data }) => {
        setTeams(Array.isArray(data) ? data : data.teams || []);
      }).catch(() => {});
    }
  }, [user]);

  const report = data?.report || data;
  const aiResult = data?.aiResult || report?.aiResult;
  const assignment = data?.assignment;
  const blockchainRecord = data?.blockchainRecord;

  const handleDownloadPdf = async () => {
    try {
      const response = await api.get(`/reports/${id}/pdf`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report-${id}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download PDF');
    }
  };

  const handleStatusUpdate = async () => {
    if (!newStatus) return;
    try {
      await api.put(`/reports/${id}/status`, { status: newStatus });
      toast.success('Status updated — dashboards + citizen notified');
      setData((prev) => ({
        ...prev,
        report: { ...prev.report, status: newStatus },
      }));
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleAssignTeam = async () => {
    if (!selectedTeam) {
      toast.warn('Select a team first');
      return;
    }
    try {
      await api.post('/rescue/assign', { reportId: id, teamId: selectedTeam });
      toast.success('Team assigned — citizen gets SMS + notification with crew details');
      fetchReport();
    } catch {
      toast.error('Failed to assign team');
    }
  };

  if (loading) return <AppLayout><LoadingSpinner fullPage /></AppLayout>;
  if (!report) return <AppLayout><div className="card">Report not found</div></AppLayout>;

  const normalizedStatus = report.status === 'ai_analyzing' ? 'pending' : report.status;
  const currentStep = Math.max(0, STATUS_STEPS.indexOf(normalizedStatus));
  const images = (report.images || []).map(backendFileUrl);
  const lat = report.location?.coordinates?.lat ?? report.latitude;
  const lng = report.location?.coordinates?.lng ?? report.longitude;
  const reporter = report.userId && typeof report.userId === 'object' ? report.userId : null;
  // Backend populates teamId (object) — older UI expected `team`; support both.
  const team = assignment?.teamId && typeof assignment.teamId === 'object'
    ? assignment.teamId
    : assignment?.team || null;

  return (
    <AppLayout>
      <div className="report-details-header">
        <div>
          <h1>{report.title}</h1>
          <div className="report-meta-row">
            <span><FiClock /> {report.createdAt ? new Date(report.createdAt).toLocaleString() : 'N/A'}</span>
            <span><FiMapPin /> {report.location?.address || report.address || 'Location unavailable'}</span>
            {reporter && <span><FiUsers /> {reporter.name} • {reporter.phone || 'no phone'}</span>}
          </div>
          <StatusChecklist status={report.status} />
        </div>
        <button className="btn btn-outline" onClick={handleDownloadPdf}>
          <FiDownload /> Download PDF
        </button>
      </div>

      <div className="status-timeline card">
        <h3>Response Progress (green = done)</h3>
        <div className="timeline-track">
          {STATUS_STEPS.map((step, index) => (
            <div key={step} className={`timeline-step ${index <= currentStep ? 'completed' : ''} ${index === currentStep ? 'active' : ''}`}>
              <div className="timeline-dot">
                {index <= currentStep && <FiCheck />}
              </div>
              <span className="timeline-label">{STATUS_LABELS[step]}</span>
            </div>
          ))}
        </div>
        <div className="timeline-bar">
          <div className="timeline-progress" style={{ width: `${(currentStep / (STATUS_STEPS.length - 1)) * 100}%` }} />
        </div>
      </div>

      <div className="report-details-grid">
        <div className="report-details-main">
          <div className="card">
            <h3>Description</h3>
            <p className="report-description">{report.description}</p>
          </div>

          {images.length > 0 && (
            <div className="card">
              <h3>Images</h3>
              <div className="image-gallery">
                <img src={images[Math.min(activeImage, images.length - 1)]} alt={`Report ${activeImage + 1}`} className="gallery-main" />
                <div className="gallery-thumbs">
                  {images.map((img, i) => (
                    <img
                      key={i}
                      src={img}
                      alt={`Thumb ${i + 1}`}
                      className={i === activeImage ? 'active' : ''}
                      onClick={() => setActiveImage(i)}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {aiResult && (
            <div className="card ai-section">
              <h3>AI Analysis (simulated)</h3>
              <div className="ai-details-grid">
                <div className="ai-detail">
                  <span className="label">Disaster Type</span>
                  <span className="value">{aiResult.disasterType}</span>
                </div>
                <div className="ai-detail">
                  <span className="label">Severity</span>
                  <span className={`value severity-${aiResult.severity}`}>{aiResult.severity}</span>
                </div>
                <div className="ai-detail">
                  <span className="label">Confidence</span>
                  <div className="confidence-meter">
                    <div className="confidence-fill" style={{ width: `${aiResult.confidence || 0}%` }} />
                  </div>
                  <span>{Math.round(aiResult.confidence || 0)}%</span>
                </div>
              </div>
              {aiResult.recommendations && (
                <div className="recommendations">
                  <h4>Recommendations</h4>
                  <ul>
                    {aiResult.recommendations.map((rec, i) => <li key={i}>{rec}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}

          {blockchainRecord && (
            <div className="card blockchain-section">
              <h3><FiShield /> Blockchain Verification</h3>
              <div className="blockchain-info">
                <div className="blockchain-status verified">
                  <FiShield /> Verified on Blockchain
                </div>
                <div className="blockchain-hash">
                  <span className="label">Transaction Hash</span>
                  <code>{blockchainRecord.hash || blockchainRecord.txHash || 'N/A'}</code>
                </div>
                {blockchainRecord.blockNumber !== undefined && (
                  <div className="blockchain-block">
                    <span className="label">Block Number</span>
                    <span>{blockchainRecord.blockNumber}</span>
                  </div>
                )}
                {blockchainRecord.index !== undefined && (
                  <div className="blockchain-block">
                    <span className="label">Block Index</span>
                    <span>{blockchainRecord.index}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="report-details-side">
          {Number.isFinite(Number(lat)) && Number.isFinite(Number(lng)) && (
            <div className="card">
              <h3>Location</h3>
              <MapView
                center={[parseFloat(lat), parseFloat(lng)]}
                zoom={14}
                height="250px"
                markers={[{ lat: parseFloat(lat), lng: parseFloat(lng), type: 'report', popup: report.title }]}
              />
            </div>
          )}

          {assignment && (
            <div className="card assignment-card">
              <h3><FiUsers /> Assigned Rescue Crew</h3>
              <p><strong>{team?.teamName || assignment.teamName || 'Team assigned'}</strong></p>
              <p>{team?.specialization || ''}</p>
              {(team?.contactNumber || assignment.teamContact) && (
                <p><FiPhone /> {team?.contactNumber || assignment.teamContact}</p>
              )}
              {Array.isArray(team?.members) && team.members.length > 0 && (
                <p>Crew: {team.members.join(', ')}</p>
              )}
              <p>Status: <span className="badge">{assignment.status}</span></p>
            </div>
          )}

          {(user?.role === 'admin' || user?.role === 'mediator') && (
            <div className="card admin-actions">
              <h3>Mediator Actions</h3>
              <div className="form-group">
                <label>Update Status</label>
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                  <option value="">Select…</option>
                  {STATUS_STEPS.map((s) => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
              </div>
              <button className="btn btn-primary btn-sm" onClick={handleStatusUpdate}>Update Status</button>

              <div className="form-group" style={{ marginTop: 16 }}>
                <label>Assign Rescue Team (citizen gets SMS)</label>
                <select value={selectedTeam} onChange={(e) => setSelectedTeam(e.target.value)}>
                  <option value="">Select team...</option>
                  {teams.map((t) => (
                    <option key={t._id || t.id} value={t._id || t.id}>
                      {t.teamName} — {t.contactNumber} ({t.status})
                    </option>
                  ))}
                </select>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={handleAssignTeam}>Assign Team</button>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

export default ReportDetails;
