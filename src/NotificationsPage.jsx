import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  MessageCircle,
  Trash2,
  UserRound,
} from 'lucide-react';
import { Sidebar, TopHeader } from './StudentDashboard.jsx';
import './notifications.css';

const EMPTY_NOTIFICATIONS = [];

const notificationIcons = {
  mentorship: MessageCircle,
  session: CalendarDays,
  opportunity: BriefcaseBusiness,
  profile: UserRound,
  system: Bell,
};

function getNotificationIcon(type) {
  const normalizedType = String(type || '').toLowerCase();
  if (normalizedType.includes('mentor')) return notificationIcons.mentorship;
  if (normalizedType.includes('session')) return notificationIcons.session;
  if (normalizedType.includes('job') || normalizedType.includes('intern') || normalizedType.includes('opportun')) return notificationIcons.opportunity;
  if (normalizedType.includes('profile')) return notificationIcons.profile;
  return notificationIcons.system;
}

function getRelatedPath(notification) {
  if (notification.actionUrl) return notification.actionUrl;
  const relatedType = String(notification.relatedType || notification.entityType || notification.type || '').toLowerCase();
  const relatedId = notification.relatedId || notification.entityId;
  if (!relatedId) return null;
  const id = encodeURIComponent(relatedId);
  if (relatedType.includes('mentor')) return '/student/mentorship';
  if (relatedType.includes('session')) return `/student/sessions/${id}`;
  if (relatedType.includes('opportun') || relatedType.includes('job') || relatedType.includes('intern')) return `/student/opportunities/${id}`;
  if (relatedType.includes('alumni') || relatedType.includes('profile')) return `/student/alumni/${id}`;
  return null;
}

export function NotificationItem({
  notification,
  onMarkAsRead,
  onDelete,
  onOpenRelated,
}) {
  const [processing, setProcessing] = useState(false);
  const [actionError, setActionError] = useState('');
  const Icon = getNotificationIcon(notification.type || notification.category);
  const isUnread = notification.read === false || notification.unread === true;
  const relatedPath = getRelatedPath(notification);
  const title = notification.title || notification.message;
  const message = notification.title ? notification.message : '';
  const createdAt = notification.createdAt || notification.createdDate || notification.time;

  async function performAction(callback) {
    if (!callback || !notification.id || processing) return;
    setProcessing(true);
    setActionError('');
    try {
      const result = await callback(notification.id);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to update this notification.');
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to update this notification.');
    } finally {
      setProcessing(false);
    }
  }

  function handleRelatedAction(event) {
    if (onOpenRelated) {
      event.preventDefault();
      onOpenRelated(notification);
    }
  }

  return (
    <article className={`notification-page-item${isUnread ? ' notification-page-item-unread' : ''}`}>
      <span className="notification-page-icon"><Icon size={18} /></span>
      <div className="notification-page-copy">
        <div className="notification-page-title-row">
          {title && <h2>{title}</h2>}
          {isUnread && <span className="notification-unread-label">Unread</span>}
        </div>
        {message && <p>{message}</p>}
        {createdAt && <time dateTime={notification.createdAt || undefined}>{createdAt}</time>}
        {relatedPath && (
          <Link className="notification-related-link" to={relatedPath} onClick={handleRelatedAction}>
            {notification.actionLabel || 'View details'}
          </Link>
        )}
      </div>
      <div className="notification-page-actions">
        {isUnread && (
          <button
            className="notification-action-button"
            type="button"
            onClick={() => performAction(onMarkAsRead)}
            disabled={!onMarkAsRead || processing}
            title={!onMarkAsRead ? 'Mark as read is not connected yet' : 'Mark as read'}
            aria-label="Mark as read"
          >
            <Check size={16} />
          </button>
        )}
        {onDelete && (
          <button className="notification-action-button notification-delete-button" type="button" disabled={processing} onClick={() => performAction(onDelete)} aria-label="Delete notification">
            <Trash2 size={16} />
          </button>
        )}
      </div>
      {actionError && <p className="notification-action-error" role="alert">{actionError}</p>}
    </article>
  );
}

function NotificationsState({ loading, error, empty, onRetry }) {
  if (loading) {
    return <div className="dashboard-state notifications-state" role="status"><span className="dashboard-spinner" />Loading notifications...</div>;
  }
  if (error) {
    return <div className="dashboard-state dashboard-state-error notifications-state" role="alert">
      <span>{typeof error === 'string' ? error : 'Unable to load notifications. Please try again.'}</span>
      {onRetry && <button type="button" className="notifications-retry-button" onClick={onRetry}>Retry</button>}
    </div>;
  }
  if (empty) {
    return (
      <div className="notifications-empty-state">
        <span><Bell size={23} /></span>
        <h2>No notifications yet.</h2>
        <p>Updates about mentorship, sessions, and opportunities will appear here.</p>
      </div>
    );
  }
  return null;
}

export function NotificationsPage({
  notifications = EMPTY_NOTIFICATIONS,
  unreadCount,
  loading = false,
  error = null,
  onLoad,
  onMarkAsRead,
  onMarkAllAsRead,
  onDelete,
  onOpenRelated,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadedNotifications, setLoadedNotifications] = useState(null);
  const [initialLoading, setInitialLoading] = useState(Boolean(onLoad));
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState('');
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    document.title = 'Notifications | AlumniNet';
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, []);

  useEffect(() => {
    if (!onLoad) return undefined;
    let cancelled = false;
    setInitialLoading(true);
    setLoadError(null);
    Promise.resolve().then(() => onLoad()).then((result) => {
      if (!cancelled && Array.isArray(result)) setLoadedNotifications(result);
    }).catch((loadFailure) => {
      if (!cancelled) setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load notifications.');
    }).finally(() => {
      if (!cancelled) setInitialLoading(false);
    });
    return () => { cancelled = true; };
  }, [onLoad]);

  const items = Array.isArray(loadedNotifications)
    ? loadedNotifications
    : Array.isArray(notifications) ? notifications : EMPTY_NOTIFICATIONS;
  const isLoading = loading || initialLoading;
  const hasUnread = loadedNotifications !== null
    ? items.some((notification) => notification.read === false || notification.unread === true)
    : typeof unreadCount === 'number'
      ? unreadCount > 0
      : items.some((notification) => notification.read === false || notification.unread === true);

  async function markAllAsRead() {
    if (!onMarkAllAsRead || markingAll) return;
    setMarkingAll(true);
    setActionError('');
    try {
      const result = await onMarkAllAsRead();
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to mark notifications as read.');
      }
      setLoadedNotifications((current) => (Array.isArray(current) ? current : items)
        .map((notification) => ({ ...notification, read: true, unread: false })));
      setLoadError(null);
    } catch (failure) {
      setActionError(failure instanceof Error ? failure.message : 'Unable to mark notifications as read.');
    } finally {
      setMarkingAll(false);
    }
  }

  async function markAsRead(notificationId) {
    if (!onMarkAsRead) return null;
    const result = await onMarkAsRead(notificationId);
    setLoadedNotifications((current) => (Array.isArray(current) ? current : items).map((notification) => (
      notification.id === notificationId ? { ...notification, read: true, unread: false } : notification
    )));
    return result;
  }

  async function deleteNotification(notificationId) {
    if (!onDelete) return null;
    const result = await onDelete(notificationId);
    setLoadedNotifications((current) => (Array.isArray(current) ? current : items)
      .filter((notification) => notification.id !== notificationId));
    return result;
  }

  return (
    <div className="student-dashboard notifications-page">
      <Sidebar open={sidebarOpen} activeItem="Notifications" onNavigate={() => setSidebarOpen(false)} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <TopHeader
          student={null}
          notifications={items}
          unreadCount={typeof unreadCount === 'number' && loadedNotifications === null ? unreadCount : items.filter((item) => item.read === false || item.unread === true).length}
          search=""
          onSearchChange={() => {}}
          onMenuOpen={() => setSidebarOpen(true)}
        />
        <div className="dashboard-content">
          <header className="notifications-heading">
            <div>
              <span className="dashboard-date">STAY IN THE LOOP</span>
              <h1>Notifications</h1>
              <p>Stay updated about your mentorship requests, sessions, and opportunities.</p>
            </div>
            <span className="notifications-heading-icon" aria-hidden="true"><Bell size={21} /></span>
          </header>

          <section className="dashboard-section notifications-section" aria-label="Notifications">
            <div className="notifications-section-heading">
              <div><span>YOUR UPDATES</span><h2>All notifications</h2></div>
              {!isLoading && !error && items.length > 0 && <span className="notifications-count">{items.length} notifications</span>}
              <button
                className="notifications-mark-all"
                type="button"
                onClick={markAllAsRead}
                disabled={!hasUnread || !onMarkAllAsRead || isLoading || markingAll}
              >
                <Check size={14} />
                {markingAll ? 'Marking...' : 'Mark all as read'}
              </button>
            </div>
            {actionError && <p className="notifications-action-error" role="alert">{actionError}</p>}
            {isLoading || error || loadError || items.length === 0 ? (
              <NotificationsState loading={isLoading} error={error || loadError} empty={items.length === 0} onRetry={onLoad ? async () => { setLoadError(null); setInitialLoading(true); try { const result = await onLoad(); if (Array.isArray(result)) setLoadedNotifications(result); } catch (failure) { setLoadError(failure instanceof Error ? failure.message : 'Unable to load notifications.'); } finally { setInitialLoading(false); } } : null} />
            ) : (
              <div className="notification-page-list">
                {items.map((notification) => (
                  <NotificationItem
                    notification={notification}
                    key={notification.id}
                    onMarkAsRead={markAsRead}
                    onDelete={deleteNotification}
                    onOpenRelated={onOpenRelated}
                  />
                ))}
              </div>
            )}
          </section>
          <footer className="dashboard-footer">
            <span>© AlumniNet</span>
            <span>Good people. Shared roots. A world of possibilities.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default NotificationsPage;
