import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiAlertTriangle, FiBell, FiLogOut } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import socket, { connectSocket } from '../utils/socket';
import './Navbar.css';

const ROLE_LABEL = { citizen: 'End User', mediator: 'Mediator', admin: 'Mediator', rescue: 'Rescue', government: 'Govt' };

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    const fetchUnread = async () => {
      try {
        const { data } = await api.get('/notifications/unread-count');
        if (mounted) setUnreadCount(data.count ?? data.unreadCount ?? 0);
      } catch {
        if (mounted) setUnreadCount(0);
      }
    };
    fetchUnread();
    connectSocket(user?.id);
    const bump = () => fetchUnread();
    socket.on('notification', bump);
    const interval = setInterval(fetchUnread, 30000);
    return () => {
      mounted = false;
      socket.off('notification', bump);
      clearInterval(interval);
    };
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-left">
        <Link to="/dashboard" className="navbar-brand">
          <FiAlertTriangle className="brand-icon" />
          <span>DisasterNet</span>
          <span className="navbar-role">{ROLE_LABEL[user?.role] || 'End User'}</span>
        </Link>
      </div>

      <div className="navbar-right">
        <Link to="/notifications" className="navbar-notifications">
          <FiBell />
          {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
        </Link>
        <span className="navbar-user" title={user?.phone || ''}>{user?.name || 'User'}</span>
        <button className="navbar-logout" onClick={handleLogout} title="Logout">
          <FiLogOut />
        </button>
      </div>
    </nav>
  );
}

export default Navbar;
