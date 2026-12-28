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
  FiUsers,
  FiFileText,
  FiAlertCircle,
  FiShield,
  FiClock,
  FiCheckCircle,
} from 'react-icons/fi';
import AppLayout from '../components/AppLayout';
import StatsCard from '../components/StatsCard';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';
import './AdminDashboard.css';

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

const chartColors = ['#e74c3c', '#f39c12', '#3498db', '#27ae60', '#9b59b6', '#1abc9c'];

function AdminDashboard() {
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
        setReports(Array.isArray(reportsRes.data) ? reportsRes.data : reportsRes.data.reports || []);
      } catch {
        setStats({ totalUsers: 0, totalReports: reports.length, totalTeams: 0, activeEmergencies: 0, pendingReports: 0, resolvedEmergencies: 0 });
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const poll = setInterval(fetchData, 15000);
    return () => clearInterval(poll);
  }, []);

  if (loading) return <AppLayout><LoadingSpinner fullPage /></AppLayout>;

  const disasterTypes = analytics?.disasterTypes || {};
  const severityDist = analytics?.severityDistribution || {};
  const monthlyTrends = analytics?.monthlyTrends || [];

  const pieData = {
    labels: Object.keys(disasterTypes),
    datasets: [{
      data: Object.values(disasterTypes),
      backgroundColor: chartColors,
      borderWidth: 2,
      borderColor: '#fff',
    }],
  };

  const barData = {
    labels: Object.keys(severityDist),
    datasets: [{
      label: 'Reports by Severity',
      data: Object.values(severityDist),
      backgroundColor: ['#27ae60', '#f1c40f', '#f39c12', '#e74c3c'],
      borderRadius: 6,
    }],
  };

  const lineData = {
    labels: monthlyTrends.map((m) => m.month || m.label),
    datasets: [{
      label: 'Monthly Reports',
      data: monthlyTrends.map((m) => m.count || m.value),
      borderColor: '#3498db',
      backgroundColor: 'rgba(52, 152, 219, 0.1)',
      fill: true,
      tension: 0.4,
    }],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } },
  };

  return (
    <AppLayout>
      <div className="page-header">
        <h1>Admin Dashboard</h1>
        <p>System overview and analytics</p>
      </div>

      <div className="grid-4 dashboard-stats">
        <StatsCard icon={<FiUsers />} count={stats?.totalUsers ?? 0} label="Total Users" color="var(--info)" />
        <StatsCard icon={<FiFileText />} count={stats?.totalReports ?? reports.length} label="Total Reports" color="var(--secondary)" />
        <StatsCard icon={<FiAlertCircle />} count={stats?.activeEmergencies ?? 0} label="Active Emergencies" color="var(--primary)" />
        <StatsCard icon={<FiShield />} count={stats?.totalTeams ?? 0} label="Rescue Teams" color="var(--accent)" />
      </div>

      <div className="grid-2 dashboard-stats">
        <StatsCard icon={<FiClock />} count={stats?.pendingReports ?? 0} label="Pending Reports" color="#95a5a6" />
        <StatsCard icon={<FiCheckCircle />} count={stats?.resolvedEmergencies ?? 0} label="Resolved" color="var(--success)" />
      </div>

      <div className="charts-grid">
        <div className="card chart-card">
          <h3>Reports by Disaster Type</h3>
          <div className="chart-container">
            {Object.keys(disasterTypes).length > 0 ? (
              <Pie data={pieData} options={chartOptions} />
            ) : (
              <p className="no-data">No data available</p>
            )}
          </div>
        </div>
        <div className="card chart-card">
          <h3>Reports by Severity</h3>
          <div className="chart-container">
            {Object.keys(severityDist).length > 0 ? (
              <Bar data={barData} options={{ ...chartOptions, plugins: { legend: { display: false } } }} />
            ) : (
              <p className="no-data">No data available</p>
            )}
          </div>
        </div>
        <div className="card chart-card chart-wide">
          <h3>Monthly Report Trends</h3>
          <div className="chart-container">
            {monthlyTrends.length > 0 ? (
              <Line data={lineData} options={{ ...chartOptions, plugins: { legend: { display: false } } }} />
            ) : (
              <p className="no-data">No data available</p>
            )}
          </div>
        </div>
      </div>

      <div className="quick-actions">
        <Link to="/admin/users" className="btn btn-primary">Manage Users</Link>
        <Link to="/admin/teams" className="btn btn-secondary">Manage Teams</Link>
        <Link to="/map" className="btn btn-outline">View Map</Link>
      </div>

      <div className="recent-table-section card">
        <h3>Recent Reports</h3>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Type</th>
                <th>Severity</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {reports.slice(0, 10).map((report) => (
                <tr key={report._id || report.id}>
                  <td>
                    <Link to={`/report/${report._id || report.id}`}>{report.title}</Link>
                  </td>
                  <td>{report.aiResult?.disasterType || 'N/A'}</td>
                  <td><span className="badge">{report.aiResult?.severity || report.severity || 'N/A'}</span></td>
                  <td><span className="badge">{report.status}</span></td>
                  <td>{new Date(report.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr><td colSpan={5} className="no-data">No reports found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}

export default AdminDashboard;
