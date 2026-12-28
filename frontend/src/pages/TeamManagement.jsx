import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { FiPlus, FiEdit2, FiTrash2, FiX, FiUsers, FiCrosshair } from 'react-icons/fi';
import AppLayout from '../components/AppLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';
import { geocodeAddress, reverseGeocode } from '../utils/geocode';
import { validateTeam } from '../utils/validation';
import './TeamManagement.css';

const emptyForm = {
  teamName: '',
  specialization: '',
  members: '',
  contactNumber: '',
  location: { lat: '', lng: '', address: '' },
};

function TeamManagement() {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const fetchTeams = async () => {
    try {
      const { data } = await api.get('/rescue/teams');
      setTeams(Array.isArray(data) ? data : data.teams || []);
    } catch {
      toast.error('Failed to load teams');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeams();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (team) => {
    setEditingId(team._id || team.id);
    setForm({
      teamName: team.teamName || '',
      specialization: team.specialization || '',
      members: Array.isArray(team.members) ? team.members.join(', ') : team.members || '',
      contactNumber: team.contactNumber || '',
      location: {
        lat: team.location?.lat || '',
        lng: team.location?.lng || '',
        address: team.location?.address || '',
      },
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const terr = validateTeam(form);
    if (terr) {
      toast.error(terr);
      return;
    }
    // Auto-fill lat/lng from address when empty (offline)
    let loc = { ...form.location };
    if ((!loc.lat || !loc.lng) && loc.address?.trim().length >= 3) {
      const geo = geocodeAddress(loc.address);
      if (geo) {
        loc = { ...loc, lat: String(geo.lat), lng: String(geo.lng) };
        toast.info('Lat/Lng auto-filled from address (offline)');
      }
    }
    const payload = {
      teamName: form.teamName.trim(),
      specialization: form.specialization,
      members: form.members.split(',').map((m) => m.trim()).filter(Boolean),
      contactNumber: form.contactNumber.trim(),
      location: {
        lat: loc.lat === '' ? undefined : parseFloat(loc.lat),
        lng: loc.lng === '' ? undefined : parseFloat(loc.lng),
        address: loc.address,
      },
    };

    try {
      if (editingId) {
        await api.put(`/rescue/teams/${editingId}`, payload);
        toast.success('Team updated');
      } else {
        await api.post('/rescue/teams', payload);
        toast.success('Team created');
      }
      setShowModal(false);
      fetchTeams();
    } catch {
      toast.error(editingId ? 'Failed to update team' : 'Failed to create team');
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete team "${name}"?`)) return;
    try {
      await api.delete(`/rescue/teams/${id}`);
      toast.success('Team deleted');
      fetchTeams();
    } catch {
      toast.error('Failed to delete team');
    }
  };

  if (loading) return <AppLayout><LoadingSpinner fullPage /></AppLayout>;

  return (
    <AppLayout>
      <div className="teams-header">
        <div>
          <h1>Rescue Team Management</h1>
          <p>Manage rescue teams and their availability</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <FiPlus /> Add Team
        </button>
      </div>

      <div className="teams-grid">
        {teams.map((team) => (
          <div key={team._id || team.id} className="team-card card">
            <div className="team-card-header">
              <h3>{team.teamName}</h3>
              <span className={`team-status ${team.status || 'available'}`}>
                {team.status || 'available'}
              </span>
            </div>
            <p className="team-specialization">{team.specialization}</p>
            <div className="team-members">
              <FiUsers />
              <span>
                {Array.isArray(team.members) ? team.members.join(', ') : team.members || 'No members'}
              </span>
            </div>
            <p className="team-contact">{team.contactNumber}</p>
            {team.location?.address && (
              <p className="team-location">{team.location.address}</p>
            )}
            <div className="team-actions">
              <button className="btn btn-outline btn-sm" onClick={() => openEdit(team)}>
                <FiEdit2 /> Edit
              </button>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => handleDelete(team._id || team.id, team.teamName)}
              >
                <FiTrash2 /> Delete
              </button>
            </div>
          </div>
        ))}
        {teams.length === 0 && (
          <div className="empty-teams card">
            <FiUsers className="empty-icon" />
            <p>No rescue teams yet. Add your first team.</p>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingId ? 'Edit Team' : 'Add New Team'}</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <FiX />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Team Name</label>
                <input value={form.teamName} onChange={(e) => setForm({ ...form, teamName: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Specialization</label>
                <input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Members (comma separated)</label>
                <input value={form.members} onChange={(e) => setForm({ ...form, members: e.target.value })} />
              </div>
              <div className="form-group">
                <label>Contact Number</label>
                <input value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Address (auto-fills lat/lng)</label>
                <input
                  value={form.location.address}
                  onChange={(e) => {
                    const addr = e.target.value;
                    let patch = { address: addr };
                    if ((!form.location.lat || !form.location.lng) && addr.trim().length >= 3) {
                      const geo = geocodeAddress(addr);
                      if (geo) patch = { ...patch, lat: String(geo.lat), lng: String(geo.lng) };
                    }
                    setForm({ ...form, location: { ...form.location, ...patch } });
                  }}
                />
              </div>
                <div className="form-row">
                <div className="form-group">
                  <label>Latitude</label>
                  <input
                    type="number"
                    step="any"
                    value={form.location.lat}
                    onChange={(e) => setForm({ ...form, location: { ...form.location, lat: e.target.value } })}
                  />
                </div>
                <div className="form-group">
                  <label>Longitude</label>
                  <input
                    type="number"
                    step="any"
                    value={form.location.lng}
                    onChange={(e) => setForm({ ...form, location: { ...form.location, lng: e.target.value } })}
                  />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

export default TeamManagement;
