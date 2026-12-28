import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  FiHome,
  FiAlertTriangle,
  FiMap,
  FiBell,
  FiUsers,
  FiClipboard,
  FiBarChart2,
  FiMenu,
  FiX,
  FiShield,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

const roleLinks = {
  citizen: [
    { to: '/dashboard', label: 'My Dashboard', icon: FiHome },
    { to: '/report/new', label: 'New Report', icon: FiAlertTriangle },
    { to: '/reports', label: 'My Reports', icon: FiClipboard },
    { to: '/map', label: 'Map', icon: FiMap },
    { to: '/notifications', label: 'Notifications', icon: FiBell },
  ],
  // Mediator = operations desk: triage reports, assign crews, watch green-tick pipeline
  mediator: [
    { to: '/dashboard', label: 'Mediator Desk', icon: FiShield },
    { to: '/mediator', label: 'Live Queue', icon: FiClipboard },
    { to: '/reports', label: 'All Reports', icon: FiAlertTriangle },
    { to: '/admin/teams', label: 'Rescue Teams', icon: FiUsers },
    { to: '/admin/users', label: 'Users', icon: FiUsers },
    { to: '/map', label: 'Map', icon: FiMap },
    { to: '/notifications', label: 'Notifications', icon: FiBell },
  ],
  rescue: [
    { to: '/dashboard', label: 'Dashboard', icon: FiHome },
    { to: '/reports', label: 'Assignments', icon: FiClipboard },
    { to: '/map', label: 'Map', icon: FiMap },
    { to: '/notifications', label: 'Notifications', icon: FiBell },
  ],
  admin: [
    { to: '/dashboard', label: 'Mediator Desk', icon: FiShield },
    { to: '/mediator', label: 'Live Queue', icon: FiClipboard },
    { to: '/reports', label: 'All Reports', icon: FiClipboard },
    { to: '/admin/teams', label: 'Teams', icon: FiShield },
    { to: '/admin/users', label: 'Users', icon: FiUsers },
    { to: '/map', label: 'Map', icon: FiMap },
    { to: '/notifications', label: 'Notifications', icon: FiBell },
  ],
  government: [
    { to: '/dashboard', label: 'Dashboard', icon: FiHome },
    { to: '/reports', label: 'Reports', icon: FiClipboard },
    { to: '/map', label: 'Map', icon: FiMap },
    { to: '/notifications', label: 'Notifications', icon: FiBell },
  ],
};

function Sidebar() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  // admin is the legacy mediator — both see the Mediator Desk
  const roleKey = user?.role === 'admin' ? 'mediator' : user?.role;
  const links = roleLinks[roleKey] || roleLinks.citizen;

  return (
    <>
      <button
        className="sidebar-toggle"
        onClick={() => setMobileOpen(!mobileOpen)}
        aria-label="Toggle menu"
      >
        {mobileOpen ? <FiX /> : <FiMenu />}
      </button>

      {mobileOpen && (
        <div className="sidebar-overlay" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <FiBarChart2 className="sidebar-logo-icon" />
          <span>Navigation</span>
        </div>
        <nav className="sidebar-nav">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              onClick={() => setMobileOpen(false)}
            >
              <Icon className="sidebar-link-icon" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="sidebar-role">{user?.role || 'citizen'}</span>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
