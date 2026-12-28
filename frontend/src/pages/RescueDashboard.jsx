import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { FiMapPin, FiCheck, FiX, FiPhone } from 'react-icons/fi';
import AppLayout from '../components/AppLayout';
import MapView from '../components/MapView';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';
import './RescueDashboard.css';

function RescueDashboard() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState({});

  const fetchAssignments = async () => {
    try {
      const { data } = await api.get('/rescue/assignments');
      setAssignments(Array.isArray(data) ? data : data.assignments || []);
    } catch {
      setAssignments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, []);

  const updateAssignment = async (id, updates) => {
    try {
      await api.put(`/rescue/assignments/${id}`, updates);
      toast.success('Assignment updated — mediator desk + citizen notified');
      fetchAssignments();
    } catch {
      toast.error('Failed to update assignment');
    }
  };

  const handleAccept = (id) => updateAssignment(id, { status: 'accepted' });
  const handleReject = (id) => updateAssignment(id, { status: 'rejected' });

  const handleStatusChange = (id, status) => {
    updateAssignment(id, { status, notes: notes[id] || '' });
  };

  const mapMarkers = assignments
    .filter((a) => {
      const r = a.reportId && typeof a.reportId === 'object' ? a.reportId : a.report;
      return Number.isFinite(Number(r?.location?.coordinates?.lat)) && Number.isFinite(Number(r?.location?.coordinates?.lng));
    })
    .map((a) => {
      const r = (a.reportId && typeof a.reportId === 'object' ? a.reportId : a.report) || {};
      return {
        lat: Number(r.location.coordinates.lat),
        lng: Number(r.location.coordinates.lng),
        type: 'report',
        popup: `${r.title || 'Report'} - ${r.location?.address || ''}`,
        id: a._id || a.id,
      };
    });

  const severityColors = {
    low: '#27ae60',
    medium: '#f1c40f',
    high: '#f39c12',
    critical: '#e74c3c',
  };

  if (loading) return <AppLayout><LoadingSpinner fullPage /></AppLayout>;

  return (
    <AppLayout>
      <div className="page-header">
        <h1>Rescue Dashboard</h1>
        <p>Manage your assigned rescue tasks — every update reflects on the mediator desk with a green tick</p>
      </div>

      <div className="rescue-layout">
        <div className="assignments-list">
          <h2>Your Assignments ({assignments.length})</h2>
          {assignments.length === 0 ? (
            <div className="card empty-state">No assignments at this time. New dispatches from mediators will appear here + in Notifications.</div>
          ) : (
            assignments.map((assignment) => {
              const report = (assignment.reportId && typeof assignment.reportId === 'object' ? assignment.reportId : assignment.report) || {};
              const team = (assignment.teamId && typeof assignment.teamId === 'object' ? assignment.teamId : assignment.team) || {};
              const severity = report.aiResult?.severity || report.severity || report.priority || 'medium';
              const aid = assignment._id || assignment.id;
              return (
                <div key={aid} className="assignment-card card">
                  <div className="assignment-header">
                    <h3>{report.title || 'Untitled Report'}</h3>
                    <span
                      className="badge"
                      style={{ background: `${severityColors[severity] || '#999'}22`, color: severityColors[severity] || '#555' }}
                    >
                      {severity}
                    </span>
                  </div>
                  <p className="assignment-location">
                    <FiMapPin /> {report.location?.address || 'Location unavailable'}
                  </p>
                  {(team.teamName || team.contactNumber) && (
                    <p className="assignment-location">
                      <FiPhone /> {team.teamName || ''} {team.contactNumber ? `• ${team.contactNumber}` : ''}
                    </p>
                  )}
                  <p className="assignment-status">Status: <strong>{assignment.status}</strong> • Report: <strong>{report.status || '—'}</strong></p>

                  {assignment.status === 'assigned' && (
                    <div className="assignment-actions">
                      <button className="btn btn-success btn-sm" onClick={() => handleAccept(aid)}>
                        <FiCheck /> Accept
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleReject(aid)}>
                        <FiX /> Reject
                      </button>
                    </div>
                  )}

                  {['accepted', 'assigned', 'in_progress'].includes(assignment.status) && (
                    <div className="assignment-update">
                      <select
                        value={assignment.status === 'accepted' ? 'accepted' : assignment.status}
                        onChange={(e) => handleStatusChange(aid, e.target.value)}
                      >
                        <option value="accepted">Accepted</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                      </select>
                      <textarea
                        placeholder="Add notes (visible to mediator)..."
                        value={notes[aid] || ''}
                        onChange={(e) => setNotes({ ...notes, [aid]: e.target.value })}
                        rows={2}
                      />
                      {notes[aid] && (
                        <button className="btn btn-outline btn-sm" onClick={() => handleStatusChange(aid, assignment.status === 'accepted' ? 'in_progress' : assignment.status)}>
                          Save notes
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="assignments-map card">
          <h2>Assignment Locations</h2>
          <MapView markers={mapMarkers} height="500px" zoom={mapMarkers.length ? 8 : 5} />
        </div>
      </div>
    </AppLayout>
  );
}

export default RescueDashboard;
