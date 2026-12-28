import { useState, useEffect, useCallback } from 'react';
import { toast } from 'react-toastify';
import {
  FiBell,
  FiInfo,
  FiAlertTriangle,
  FiCheckCircle,
  FiXCircle,
  FiCheck,
  FiPhone,
  FiMessageSquare,
} from 'react-icons/fi';
import AppLayout from '../components/AppLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import api from '../utils/api';
import socket, { connectSocket } from '../utils/socket';
import { useAuth } from '../context/AuthContext';
import { getDemoNotifications, markDemoNotificationsRead, isOfflineError } from '../utils/offlineStore';
import './Notifications.css';

const typeIcons = {
  info: FiInfo,
  warning: FiAlertTriangle,
  success: FiCheckCircle,
  error: FiXCircle,
};

const typeColors = {
  info: 'var(--info)',
  warning: 'var(--accent)',
  success: 'var(--success)',
  error: 'var(--danger)',
};

function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications');
      setNotifications(Array.isArray(data) ? data : data.notifications || []);
    } catch (err) {
      if (isOfflineError(err)) setNotifications(getDemoNotifications());
      else setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    connectSocket(user?.id);
    const live = () => fetchNotifications();
    socket.on('notification', live);
    const poll = setInterval(fetchNotifications, 10000);
    return () => {
      socket.off('notification', live);
      clearInterval(poll);
    };
  }, [fetchNotifications, user]);

  const markAsRead = async (id) => {
    if (String(id).startsWith('demo-')) {
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
      return;
    }
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id || n.id === id ? { ...n, read: true } : n))
      );
    } catch {
      toast.error('Failed to mark as read');
    }
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast.success('All notifications marked as read');
    } catch (err) {
      if (isOfflineError(err)) {
        markDemoNotificationsRead();
        setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      } else {
        toast.error('Failed to mark all as read');
      }
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  if (loading) return <AppLayout><LoadingSpinner fullPage /></AppLayout>;

  return (
    <AppLayout>
      <div className="notifications-header">
        <div>
          <h1>Notifications &amp; SMS</h1>
          <p>{unreadCount} unread • rescue SMS goes to <strong>{user?.phone || 'your mobile'}</strong> (simulated)</p>
        </div>
        {unreadCount > 0 && (
          <button className="btn btn-outline btn-sm" onClick={markAllRead}>
            <FiCheck /> Mark All as Read
          </button>
        )}
      </div>

      <div className="notifications-list">
        {notifications.length === 0 ? (
          <div className="empty-notifications card">
            <FiBell className="empty-icon" />
            <p>No notifications yet — submit a report or wait for a crew assignment.</p>
          </div>
        ) : (
          notifications.map((notification) => {
            const Icon = typeIcons[notification.type] || FiInfo;
            const color = typeColors[notification.type] || typeColors.info;
            const nid = notification._id || notification.id;
            return (
              <div
                key={nid}
                className={`notification-item card ${!notification.read ? 'unread' : ''}`}
                onClick={() => !notification.read && markAsRead(nid)}
                role="button"
                tabIndex={0}
              >
                <div className="notification-icon" style={{ color, background: `${color}15` }}>
                  <Icon />
                </div>
                <div className="notification-content">
                  <h4>{notification.title}</h4>
                  <p>{notification.message || ''}</p>
                  {(notification.teamName || notification.teamContact) && (
                    <p className="sms-rescue-line">
                      <FiPhone /> {notification.teamName} • {notification.teamContact}
                      {Array.isArray(notification.teamMembers) && notification.teamMembers.length > 0 &&
                        ` • Crew: ${notification.teamMembers.join(', ')}`}
                    </p>
                  )}
                  {(notification.channel === 'sms' || notification.channel === 'both' || notification.smsSid) && (
                    <p className="sms-meta">
                      <FiMessageSquare /> Simulated SMS {notification.phone ? `to ${notification.phone}` : ''} {notification.smsSid ? `• ${String(notification.smsSid).slice(0, 12)}…` : ''}
                    </p>
                  )}
                  <span className="notification-time">
                    {notification.createdAt ? new Date(notification.createdAt).toLocaleString() : ''}
                  </span>
                </div>
                {!notification.read && <span className="unread-dot" />}
              </div>
            );
          })
        )}
      </div>
    </AppLayout>
  );
}

export default Notifications;
