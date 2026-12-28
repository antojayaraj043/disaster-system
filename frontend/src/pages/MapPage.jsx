import { useState, useEffect } from 'react';
import { FiFilter } from 'react-icons/fi';
import AppLayout from '../components/AppLayout';
import MapView from '../components/MapView';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';
import './MapPage.css';

const INDIA_CENTER = [20.5937, 78.9629];

function MapPage() {
  const [reports, setReports] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [reportsRes, teamsRes] = await Promise.all([
          api.get('/reports'),
          api.get('/rescue/teams').catch(() => ({ data: { teams: [] } })),
        ]);
        setReports(Array.isArray(reportsRes.data) ? reportsRes.data : reportsRes.data.reports || []);
        setTeams(Array.isArray(teamsRes.data) ? teamsRes.data : teamsRes.data.teams || []);
      } catch {
        setReports([]);
        setTeams([]);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredReports = reports.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'active') return ['pending', 'ai_analyzing', 'verified', 'assigned', 'in_progress'].includes(r.status);
    if (filter === 'resolved') return r.status === 'resolved';
    return r.aiResult?.severity === filter || r.severity === filter || r.priority === filter;
  });

  const reportMarkers = filteredReports
    .filter((r) => Number.isFinite(Number(r.location?.coordinates?.lat)) && Number.isFinite(Number(r.location?.coordinates?.lng)))
    .map((r) => ({
      lat: Number(r.location.coordinates.lat),
      lng: Number(r.location.coordinates.lng),
      type: 'report',
      popup: `${r.title || 'Report'} - ${r.status || ''}`,
      id: r._id || r.id,
    }));

  const teamMarkers = teams
    .filter((t) => Number.isFinite(Number(t.location?.lat)) && Number.isFinite(Number(t.location?.lng)))
    .map((t) => ({
      lat: Number(t.location.lat),
      lng: Number(t.location.lng),
      type: 'rescue',
      popup: `${t.teamName || 'Team'} - ${t.specialization || ''}`,
      id: t._id || t.id,
    }));

  const allMarkers = [...reportMarkers, ...teamMarkers];
  const fallbackCenter = allMarkers.length ? [allMarkers[0].lat, allMarkers[0].lng] : INDIA_CENTER;

  if (loading) return <AppLayout><LoadingSpinner fullPage /></AppLayout>;

  return (
    <AppLayout>
      <div className="page-header">
        <h1>Emergency Map</h1>
        <p>Real-time view of disaster reports and rescue teams (works offline — cached tiles + local pins)</p>
      </div>

      <div className="map-page-layout">
        <div className="map-sidebar card">
          <div className="map-filters">
            <FiFilter />
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="all">All Reports</option>
              <option value="active">Active Only</option>
              <option value="resolved">Resolved</option>
              <option value="critical">Critical Severity</option>
              <option value="high">High Severity</option>
            </select>
          </div>

          <div className="map-legend">
            <span><span className="legend-dot report" /> Emergency Reports</span>
            <span><span className="legend-dot rescue" /> Rescue Teams</span>
          </div>

          <div className="map-report-list">
            {filteredReports.map((report) => (
              <div
                key={report._id || report.id}
                className={`map-report-item ${selectedId === (report._id || report.id) ? 'selected' : ''}`}
                onClick={() => setSelectedId(report._id || report.id)}
              >
                <h4>{report.title}</h4>
                <p>{report.location?.address || 'No address'}</p>
                <span className="badge">{report.status}</span>
              </div>
            ))}
            {filteredReports.length === 0 && (
              <p className="no-reports">No reports match this filter</p>
            )}
          </div>
        </div>

        <div className="map-main">
          <MapView
            markers={allMarkers}
            height="calc(100vh - 140px)"
            zoom={allMarkers.length ? 6 : 5}
            center={fallbackCenter}
          />
        </div>
      </div>
    </AppLayout>
  );
}

export default MapPage;
