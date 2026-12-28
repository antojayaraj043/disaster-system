import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Pie, Bar, Line } from 'react-chartjs-2';
import {
  FiFileText,
  FiAlertCircle,
  FiCheckCircle,
  FiClock,
} from 'react-icons/fi';
import AppLayout from '../components/AppLayout';
import StatsCard from '../components/StatsCard';
import MapView from '../components/MapView';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';
import './GovernmentDashboard.css';

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const chartColors = ['#e74c3c', '#f39c12', '#3498db', '#27ae60', '#9b59b6'];

function GovernmentDashboard() {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [dashRes, analyticsRes, reportsRes] = await Promise.all([
          api.get('/admin/dashboard'),
          api.get('/admin/analytics'),
          api.get('/reports'),
        ]);
        setStats(dashRes.data);
        setAnalytics(analyticsRes.data);
        const allReports = Array.isArray(reportsRes.data) ? reportsRes.data : reportsRes.data.reports || [];
        setReports(allReports.filter((r) => ['pending', 'verified', 'assigned', 'in_progress'].includes(r.status)));
      } catch {
        /* graceful */
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <AppLayout><LoadingSpinner fullPage /></AppLayout>;

  const disasterTypes = analytics?.disasterTypes || {};
  const severityDist = analytics?.severityDistribution || {};
  const monthlyTrends = analytics?.monthlyTrends || [];

  const mapMarkers = reports
    .filter((r) => r.location?.coordinates?.lat && r.location?.coordinates?.lng)
    .map((r) => ({
      lat: r.location.coordinates.lat,
      lng: r.location.coordinates.lng,
      type: 'report',
      popup: `${r.title} - ${r.status}`,
      id: r._id || r.id,
    }));

  const pieData = {
    labels: Object.keys(disasterTypes),
    datasets: [{ data: Object.values(disasterTypes), backgroundColor: chartColors, borderWidth: 2, borderColor: '#fff' }],
  };

  const barData = {
    labels: Object.keys(severityDist),
    datasets: [{
      label: 'Severity',
      data: Object.values(severityDist),
      backgroundColor: ['#27ae60', '#f1c40f', '#f39c12', '#e74c3c'],
      borderRadius: 6,
    }],
  };

  const lineData = {
    labels: monthlyTrends.map((m) => m.month || m.label),
    datasets: [{
      label: 'Reports',
      data: monthlyTrends.map((m) => m.count || m.value),
      borderColor: '#e74c3c',
      backgroundColor: 'rgba(231, 76, 60, 0.1)',
      fill: true,
      tension: 0.4,
    }],
  };

  const chartOptions = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } };

  return (
    <AppLayout>
      <div className="page-header">
        <h1>Government Monitoring Dashboard</h1>
        <p>National disaster response overview</p>
      </div>

      <div className="grid-4 dashboard-stats">
        <StatsCard icon={<FiFileText />} count={stats?.totalReports} label="Total Reports" color="var(--info)" />
        <StatsCard icon={<FiAlertCircle />} count={stats?.activeEmergencies} label="Active Emergencies" color="var(--primary)" />
        <StatsCard icon={<FiClock />} count={stats?.pendingReports} label="Pending" color="var(--accent)" />
        <StatsCard icon={<FiCheckCircle />} count={stats?.resolvedEmergencies} label="Resolved" color="var(--success)" />
      </div>

      <div className="gov-layout">
        <div className="gov-charts">
          <div className="charts-grid">
            <div className="card chart-card">
              <h3>Disaster Types</h3>
              <div className="chart-container">
                {Object.keys(disasterTypes).length > 0 ? (
                  <Pie data={pieData} options={chartOptions} />
                ) : (
                  <p className="no-data">No data</p>
                )}
              </div>
            </div>
            <div className="card chart-card">
              <h3>Severity Distribution</h3>
              <div className="chart-container">
                {Object.keys(severityDist).length > 0 ? (
                  <Bar data={barData} options={{ ...chartOptions, plugins: { legend: { display: false } } }} />
                ) : (
                  <p className="no-data">No data</p>
                )}
              </div>
            </div>
            <div className="card chart-card chart-wide">
              <h3>Monthly Trends</h3>
              <div className="chart-container">
                {monthlyTrends.length > 0 ? (
                  <Line data={lineData} options={{ ...chartOptions, plugins: { legend: { display: false } } }} />
                ) : (
                  <p className="no-data">No data</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="gov-map card">
          <h3>Active Emergencies Map</h3>
          <MapView markers={mapMarkers} height="400px" zoom={mapMarkers.length ? 6 : 5} />
          <Link to="/reports" className="btn btn-outline btn-sm" style={{ marginTop: 12 }}>
            View All Reports
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}

export default GovernmentDashboard;
