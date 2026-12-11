import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  Clock3,
  GraduationCap,
  Menu,
  MessageCircle,
  UserRound,
  UsersRound,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext.jsx';
import './alumni-dashboard.css';

const EMPTY_DASHBOARD = {
  alumni: null,
  stats: null,
  mentorshipRequests: [],
  opportunities: [],
  sessions: [],
  notifications: [],
};

const ALUMNI_NAVIGATION = [
  { label: 'Dashboard', to: '/alumni/dashboard', icon: GraduationCap },
  { label: 'My Profile', to: '/alumni/profile', icon: UserRound },
  { label: 'Mentorship Requests', to: '/alumni/mentorship', icon: MessageCircle },
  { label: 'Job & Internship Posts', to: '/alumni/opportunities', icon: BriefcaseBusiness },
  { label: 'Guidance Sessions', to: '/alumni/sessions', icon: CalendarDays },
  { label: 'Notifications', to: '/alumni/notifications', icon: Bell },
];

export function AlumniSidebar({ activeItem, open, onClose }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState('');

  async function handleLogout(event) {
    if (!logout) return;
    event.preventDefault();
    setLogoutError('');
    try {
      const result = await logout();
      if (result?.success === false || result?.ok === false || result?.error) {
        throw new Error(result?.message || result?.error || 'Unable to log out.');
      }
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Unable to log out. Please try again.');
    }
  }

  return (
    <>
      {open && <button className="dashboard-scrim alumni-sidebar-scrim" type="button" aria-label="Close navigation menu" onClick={onClose} />}
      <aside className={`dashboard-sidebar alumni-sidebar${open ? ' dashboard-sidebar-open' : ''}`} aria-label="Alumni navigation">
        <Link to="/" className="dashboard-brand" aria-label="AlumniNet home">
          <span className="dashboard-brand-mark"><img src={`${import.meta.env.BASE_URL}alumninet-logo.svg`} alt="" /></span>
          <span>alumni<span>net</span></span>
        </Link>
        <div className="sidebar-label">ALUMNI MENU</div>
        <nav className="sidebar-nav" aria-label="Alumni dashboard navigation">
          {ALUMNI_NAVIGATION.map(({ label, to, icon: Icon }) => (
            <Link
              className={`sidebar-link${activeItem === label ? ' sidebar-link-active' : ''}`}
              to={to}
              key={label}
              aria-current={activeItem === label ? 'page' : undefined}
              onClick={onClose}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
            </Link>
          ))}
          <Link className="sidebar-link sidebar-logout" to="/login" onClick={handleLogout}>
            <ArrowRight size={18} strokeWidth={1.8} />
            <span>Logout</span>
          </Link>
        </nav>
        {logoutError && <div className="sidebar-logout-error" role="alert">{logoutError}</div>}
        <Link className="sidebar-profile" to="/alumni/profile" onClick={onClose}>
          <div className="sidebar-profile-top">
            <span className="sidebar-profile-icon"><UserRound size={17} /></span>
            <span className="sidebar-profile-title">Your profile</span>
            <ChevronDown size={15} />
          </div>
          <span className="sidebar-profile-caption">View and update your alumni details</span>
        </Link>
        <div className="sidebar-footer"><span className="sidebar-footer-dot" /> Share experience. Open doors.</div>
      </aside>
    </>
  );
}

export function AlumniHeader({ alumni, notifications, unreadCount, onMenuOpen }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const { logout } = useAuth();
  const navigate = useNavigate();
  const items = Array.isArray(notifications) ? notifications : [];
  const count = typeof unreadCount === 'number'
    ? unreadCount
    : items.filter((item) => item.read === false || item.unread === true).length;

  async function handleLogout() {
    setLogoutError('');
    try {
      if (logout) {
        const result = await logout();
        if (result?.success === false || result?.ok === false || result?.error) {
          throw new Error(result?.message || result?.error || 'Unable to log out.');
        }
      }
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(error instanceof Error ? error.message : 'Unable to log out. Please try again.');
    }
  }

  return (
    <header className="dashboard-header">
      <button className="dashboard-icon-button dashboard-mobile-menu" type="button" onClick={onMenuOpen} aria-label="Open navigation menu"><Menu size={20} /></button>
      <div className="header-actions">
        <Link className="dashboard-icon-button alumni-notification-button" to="/alumni/notifications" aria-label={`Notifications, ${count} unread`}>
          <Bell size={19} />
          {count > 0 && <span className="notification-count">{count}</span>}
        </Link>
        <div className="header-popover-wrap">
          <button className="header-profile-trigger" type="button" aria-expanded={profileOpen} onClick={() => setProfileOpen((current) => !current)}>
            {alumni?.avatarUrl
              ? <img src={alumni.avatarUrl} alt="" />
              : <span className="header-avatar-placeholder"><UserRound size={17} /></span>}
            <span className="header-profile-name">{alumni?.fullName || 'Alumni'}</span>
            <ChevronDown size={15} />
          </button>
          {profileOpen && (
            <div className="header-popover profile-popover">
              <strong>{alumni?.fullName || 'Alumni profile'}</strong>
              {(alumni?.jobRole || alumni?.company) && <span>{alumni.jobRole}{alumni.jobRole && alumni.company ? ' at ' : ''}{alumni.company}</span>}
              <Link to="/alumni/profile" onClick={() => setProfileOpen(false)}>View my profile <ArrowRight size={14} /></Link>
              <button type="button" onClick={handleLogout}>Log out <ArrowRight size={14} /></button>
              {logoutError && <span className="alumni-header-logout-error" role="alert">{logoutError}</span>}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function AlumniSectionState({ loading, error, empty, children }) {
  if (loading) {
    return <div className="dashboard-state" role="status"><span className="dashboard-spinner" />Loading...</div>;
  }
  if (error) {
    return <div className="dashboard-state dashboard-state-error" role="alert">{typeof error === 'string' ? error : 'Unable to load this information. Please try again.'}</div>;
  }
  if (empty) {
    return <div className="dashboard-state">{empty}</div>;
  }
  return children;
}

function AlumniStatistic({ label, value, icon: Icon, tone, to }) {
  const cardContent = (
    <>
      <span className={`stat-icon stat-icon-${tone}`}><Icon size={19} strokeWidth={1.8} /></span>
      <span className="stat-label">{label}</span>
      <div className="stat-bottom"><strong>{value ?? '—'}</strong></div>
    </>
  );

  return to
    ? <Link className="stat-card" to={to}>{cardContent}</Link>
    : <article className="stat-card">{cardContent}</article>;
}

function PreviewSection({ eyebrow, title, to, linkLabel, loading, error, empty, children }) {
  return (
    <section className="dashboard-section alumni-preview-section">
      <div className="dashboard-section-title">
        <div><span>{eyebrow}</span><h2>{title}</h2></div>
        <Link to={to}>{linkLabel}<ArrowRight size={14} /></Link>
      </div>
      <AlumniSectionState loading={loading} error={error} empty={empty}>
        {children}
      </AlumniSectionState>
    </section>
  );
}

function MentorshipRequestPreview({ requests, loading, error, actionState, onRespond, onViewStudentProfile }) {
  return (
    <PreviewSection
      eyebrow="SUPPORT THE NEXT GENERATION"
      title="Recent Mentorship Requests"
      to="/alumni/mentorship"
      linkLabel="View All Requests"
      loading={loading}
      error={error}
      empty="No mentorship requests yet."
    >
      <div className="alumni-preview-list">
        {requests.map((request) => (
          <article className="alumni-preview-item alumni-mentorship-preview" key={request.id}>
            {request.student?.avatarUrl
              ? <img className="alumni-preview-avatar" src={request.student.avatarUrl} alt="" />
              : <span className="alumni-preview-avatar alumni-preview-avatar-placeholder"><UserRound size={18} /></span>}
            <div className="alumni-preview-copy">
              {request.student?.fullName && <h3>{request.student.fullName}</h3>}
              {(request.student?.course || request.student?.department) && <p>{[request.student.course, request.student.department].filter(Boolean).join(' · ')}</p>}
              {request.requestDate && <small>{request.requestDate}</small>}
              {request.message && <p className="alumni-preview-message">{request.message}</p>}
              {request.status && <span className={`alumni-data-status alumni-status-${String(request.status).toLowerCase()}`}>{request.status}</span>}
            </div>
            <div className="alumni-preview-actions">
              {request.student?.id && onViewStudentProfile
                ? <button className="alumni-outline-action" type="button" onClick={() => onViewStudentProfile(request.student.id)}>View Student Profile</button>
                : <button className="alumni-outline-action" type="button" disabled>View Student Profile</button>}
              {String(request.status || '').toLowerCase() === 'pending' && (
                <>
                  <button className="alumni-accept-action" type="button" disabled={!onRespond || Boolean(actionState)} onClick={() => onRespond?.(request.id, 'accepted')}>{actionState?.id === request.id && actionState.status === 'accepted' ? 'Accepting...' : 'Accept'}</button>
                  <button className="alumni-reject-action" type="button" disabled={!onRespond || Boolean(actionState)} onClick={() => onRespond?.(request.id, 'rejected')}>{actionState?.id === request.id && actionState.status === 'rejected' ? 'Rejecting...' : 'Reject'}</button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </PreviewSection>
  );
}

function OpportunityPreview({ opportunities, loading, error }) {
  return (
    <PreviewSection
      eyebrow="OPPORTUNITIES YOU SHARED"
      title="My Job & Internship Posts"
      to="/alumni/opportunities"
      linkLabel="View All Posts"
      loading={loading}
      error={error}
      empty="No active opportunities."
    >
      <div className="alumni-preview-list">
        {opportunities.map((item) => (
          <article className="alumni-preview-item" key={item.id}>
            <span className="alumni-preview-feature-icon"><BriefcaseBusiness size={18} /></span>
            <div className="alumni-preview-copy">
              {item.title && <h3>{item.title}</h3>}
              {item.company && <p>{item.company}</p>}
              <div className="alumni-preview-meta">
                {item.type && <span>{item.type}</span>}
                {item.location && <span>{item.location}</span>}
                {item.postedDate && <span>Posted {item.postedDate}</span>}
                {item.applicationDeadline && <span>Apply by {item.applicationDeadline}</span>}
                {item.status && <span className={`alumni-data-status alumni-status-${String(item.status).toLowerCase()}`}>{item.status}</span>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </PreviewSection>
  );
}

function SessionPreview({ sessions, loading, error }) {
  return (
    <PreviewSection
      eyebrow="MAKE TIME TO CONNECT"
      title="Upcoming Guidance Sessions"
      to="/alumni/sessions"
      linkLabel="View All Sessions"
      loading={loading}
      error={error}
      empty="No upcoming sessions."
    >
      <div className="alumni-preview-list">
        {sessions.map((session) => (
          <article className="alumni-preview-item" key={session.id}>
            {session.student?.avatarUrl
              ? <img className="alumni-preview-avatar" src={session.student.avatarUrl} alt="" />
              : <span className="alumni-preview-avatar alumni-preview-avatar-placeholder"><UserRound size={18} /></span>}
            <div className="alumni-preview-copy">
              {session.student?.fullName && <h3>{session.student.fullName}</h3>}
              {session.topic && <p>{session.topic}</p>}
              <div className="alumni-preview-meta">
                {session.date && <span><CalendarDays size={13} />{session.date}</span>}
                {session.time && <span><Clock3 size={13} />{session.time}</span>}
                {session.mode && <span>{session.mode}</span>}
                {session.bookingStatus && <span className={`alumni-data-status alumni-status-${String(session.bookingStatus).toLowerCase()}`}>{session.bookingStatus}</span>}
              </div>
            </div>
          </article>
        ))}
      </div>
    </PreviewSection>
  );
}

function NotificationsPreview({ notifications, loading, error }) {
  return (
    <PreviewSection
      eyebrow="STAY IN THE LOOP"
      title="Recent Notifications"
      to="/alumni/notifications"
      linkLabel="View All"
      loading={loading}
      error={error}
      empty="No notifications yet."
    >
      <div className="alumni-preview-list">
        {notifications.map((notification) => (
          <article className={`alumni-preview-item alumni-notification-preview${notification.read === false || notification.unread === true ? ' alumni-notification-unread' : ''}`} key={notification.id}>
            <span className="alumni-preview-feature-icon"><Bell size={17} /></span>
            <div className="alumni-preview-copy">
              {notification.title && <h3>{notification.title}</h3>}
              {notification.message && <p>{notification.message}</p>}
              {(notification.createdAt || notification.time) && <small>{notification.createdAt || notification.time}</small>}
            </div>
          </article>
        ))}
      </div>
    </PreviewSection>
  );
}

function AlumniQuickActions() {
  const actions = [
    { label: 'Manage Mentorship Requests', to: '/alumni/mentorship', icon: MessageCircle },
    { label: 'Post Job / Internship', to: '/alumni/opportunities', icon: BriefcaseBusiness },
    { label: 'Manage Guidance Sessions', to: '/alumni/sessions', icon: CalendarDays },
    { label: 'Update Profile', to: '/alumni/profile', icon: UserRound },
  ];
  return (
    <section className="alumni-quick-actions-section">
      <div className="dashboard-section-title">
        <div><span>YOUR WORKSPACE</span><h2>Quick Actions</h2></div>
      </div>
      <div className="alumni-quick-actions">
        {actions.map(({ label, to, icon: Icon }) => (
          <Link className="alumni-quick-action" to={to} key={to}>
            <span><Icon size={18} /></span>
            <strong>{label}</strong>
            <ArrowRight size={15} />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function AlumniDashboard({
  data = EMPTY_DASHBOARD,
  loading = false,
  error = null,
  onLoad,
  onRespondToMentorship,
  onViewStudentProfile,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadedData, setLoadedData] = useState(null);
  const [initialLoading, setInitialLoading] = useState(Boolean(onLoad));
  const [loadError, setLoadError] = useState(null);
  const [requestAction, setRequestAction] = useState(null);
  const [requestFeedback, setRequestFeedback] = useState(null);
  const requestActionLock = useRef(false);
  const dashboardData = { ...EMPTY_DASHBOARD, ...(loadedData || data) };
  const dashboardLoading = loading || initialLoading;

  useEffect(() => {
    document.title = 'Alumni Dashboard | AlumniNet';
    if (onLoad) {
      let cancelled = false;
      setInitialLoading(true);
      setLoadError(null);
      Promise.resolve().then(() => onLoad()).then((result) => {
        if (!cancelled) setLoadedData(result?.data || result || null);
      }).catch((failure) => {
        if (!cancelled) setLoadError(failure instanceof Error ? failure.message : 'Unable to load alumni dashboard.');
      }).finally(() => {
        if (!cancelled) setInitialLoading(false);
      });
      return () => {
        cancelled = true;
        document.title = 'AlumniNet | Your network, in motion';
      };
    }
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, [onLoad]);

  const activeError = error || loadError;
  const errorMessage = typeof activeError === 'string' ? activeError : activeError?.message;
  const sectionErrors = error && typeof error === 'object' ? {
    mentorshipRequests: error.mentorshipRequests,
    opportunities: error.opportunities,
    sessions: error.sessions,
    notifications: error.notifications,
  } : {};
  const hasSectionError = Object.values(sectionErrors).some(Boolean);
  const notifications = Array.isArray(dashboardData.notifications) ? dashboardData.notifications : [];
  const unreadCount = typeof dashboardData.unreadNotificationCount === 'number'
    ? dashboardData.unreadNotificationCount
    : notifications.filter((item) => item.read === false || item.unread === true).length;
  const stats = dashboardData.stats || {};
  const requests = Array.isArray(dashboardData.mentorshipRequests) ? dashboardData.mentorshipRequests : [];
  const opportunities = Array.isArray(dashboardData.opportunities) ? dashboardData.opportunities : [];
  const sessions = Array.isArray(dashboardData.sessions) ? dashboardData.sessions : [];

  async function respondToMentorship(requestId, status) {
    if (!onRespondToMentorship || !requestId || requestActionLock.current) return;
    requestActionLock.current = true;
    setRequestAction({ id: requestId, status });
    setRequestFeedback(null);
    try {
      const result = await onRespondToMentorship(requestId, status);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to update this mentorship request.');
      }
      setRequestFeedback({ type: 'success', message: 'Mentorship request updated.' });
      try {
        const refreshed = await onLoad?.();
        if (refreshed) setLoadedData(refreshed.data || refreshed);
      } catch (refreshError) {
        setRequestFeedback({ type: 'error', message: `The request was updated, but the dashboard could not refresh: ${refreshError instanceof Error ? refreshError.message : 'reload to see the latest data.'}` });
      }
    } catch (actionError) {
      setRequestFeedback({ type: 'error', message: actionError instanceof Error ? actionError.message : 'Unable to update this mentorship request.' });
    } finally {
      setRequestAction(null);
      requestActionLock.current = false;
    }
  }

  return (
    <div className="student-dashboard alumni-dashboard">
      <AlumniSidebar activeItem="Dashboard" open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <AlumniHeader alumni={dashboardData.alumni} notifications={notifications} unreadCount={unreadCount} onMenuOpen={() => setSidebarOpen(true)} />
        <div className="dashboard-content alumni-dashboard-content">
          <section className="alumni-welcome">
            <div>
              <span className="dashboard-date">YOUR ALUMNINET COMMUNITY</span>
              <h1>Welcome back{dashboardData.alumni?.fullName ? `, ${dashboardData.alumni.fullName}` : ''}!</h1>
              <p>Share your experience, support students, and help open doors to new opportunities.</p>
            </div>
            <span className="alumni-welcome-icon"><GraduationCap size={23} /></span>
          </section>

          {activeError && !hasSectionError && (
            <div className="dashboard-state dashboard-state-error alumni-dashboard-error" role="alert">
              {errorMessage || 'Unable to load alumni dashboard. Please try again.'}
            </div>
          )}
          {requestFeedback && <div className={`admin-action-feedback is-${requestFeedback.type}`} role={requestFeedback.type === 'error' ? 'alert' : 'status'}>{requestFeedback.message}</div>}

          <section className="dashboard-stats alumni-dashboard-stats" aria-label="Alumni activity">
            <AlumniStatistic label="Pending Mentorship Requests" value={stats.pendingMentorshipRequests} icon={MessageCircle} tone="amber" to="/alumni/mentorship" />
            <AlumniStatistic label="Accepted Mentorships" value={stats.acceptedMentorships} icon={UsersRound} tone="green" to="/alumni/mentorship" />
            <AlumniStatistic label="Active Job / Internship Posts" value={stats.activeOpportunities} icon={BriefcaseBusiness} tone="coral" to="/alumni/opportunities" />
            <AlumniStatistic label="Upcoming Guidance Sessions" value={stats.upcomingSessions} icon={CalendarDays} tone="blue" to="/alumni/sessions" />
          </section>

          <div className="alumni-dashboard-grid">
            <div className="alumni-dashboard-main-column">
              <MentorshipRequestPreview
                requests={requests}
                loading={dashboardLoading}
                error={sectionErrors.mentorshipRequests}
                actionState={requestAction}
                onRespond={onRespondToMentorship ? respondToMentorship : null}
                onViewStudentProfile={onViewStudentProfile}
              />
              <OpportunityPreview opportunities={opportunities} loading={dashboardLoading} error={sectionErrors.opportunities} />
            </div>
            <div className="alumni-dashboard-side-column">
              <SessionPreview sessions={sessions} loading={dashboardLoading} error={sectionErrors.sessions} />
              <NotificationsPreview notifications={notifications} loading={dashboardLoading} error={sectionErrors.notifications} />
            </div>
          </div>

          <AlumniQuickActions />
          <footer className="dashboard-footer"><span>© AlumniNet</span><span>Share experience. Open doors.</span></footer>
        </div>
      </main>
    </div>
  );
}

const WORKSPACE_PAGES = {
  mentorship: { active: 'Mentorship Requests', title: 'Mentorship Requests', subtitle: 'Review requests from students and support their career journeys.' },
  opportunities: { active: 'Job & Internship Posts', title: 'Job & Internship Posts', subtitle: 'Manage the opportunities you share with students.' },
  sessions: { active: 'Guidance Sessions', title: 'Guidance Sessions', subtitle: 'Manage your guidance sessions with students.' },
  notifications: { active: 'Notifications', title: 'Notifications', subtitle: 'Stay up to date with your alumni network.' },
};

const MENTORSHIP_STATUSES = ['PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED'];
const OPPORTUNITY_FIELDS = [
  ['title', 'Title', 'text', true],
  ['type', 'Type', 'select', true],
  ['company', 'Company', 'text', true],
  ['role', 'Job role', 'text', true],
  ['location', 'Location', 'text', false],
  ['workMode', 'Work mode', 'select', false],
  ['requiredSkills', 'Required skills', 'text', false],
  ['experience', 'Experience', 'text', false],
  ['applicationDeadline', 'Application deadline', 'date', false],
  ['externalApplicationUrl', 'External application URL', 'url', false],
  ['description', 'Description', 'textarea', true],
];
const SESSION_FIELDS = [
  ['topic', 'Session topic', 'text', true],
  ['date', 'Date', 'date', true],
  ['startTime', 'Start time', 'time', true],
  ['endTime', 'End time', 'time', true],
  ['mode', 'Session mode', 'select', true],
  ['duration', 'Duration', 'text', false],
  ['description', 'Description', 'textarea', false],
];
const EMPTY_MESSAGES = {
  mentorship: 'No mentorship requests yet.',
  opportunities: 'No opportunities available.',
  sessions: 'No guidance sessions available.',
  notifications: 'No notifications yet.',
};

function AlumniWorkspaceItem({ page, item, busy, canRespond, canMarkAsRead, canDelete, onAction, onOpenRelated }) {
  const student = item.student || {};
  const isUnread = item.read === false || item.unread === true;
  const date = item.requestDate || item.postedDate || item.createdAt || item.date;
  const status = String(item.status || item.bookingStatus || '').toUpperCase();
  const relatedId = item.relatedEntityId || item.relatedId;
  const notificationType = String(item.type || item.notificationType || '').toUpperCase();
  const relatedPath = notificationType.includes('MENTOR')
    ? '/alumni/mentorship'
    : notificationType.includes('SESSION')
      ? '/alumni/sessions'
      : notificationType.includes('OPPORTUNITY') || notificationType.includes('JOB') || notificationType.includes('INTERNSHIP')
        ? '/alumni/opportunities'
        : '/alumni/profile';
  const metadata = [];

  if (page === 'mentorship') {
    if (student.course || student.department) metadata.push([student.course, student.department].filter(Boolean).join(' · '));
    if (student.expectedGraduationYear || student.graduationYear) metadata.push(`Graduation ${student.expectedGraduationYear || student.graduationYear}`);
    if (date) metadata.push(`Requested ${date}`);
  } else if (page === 'opportunities') {
    [item.type, item.company, item.role, item.location, item.workMode].filter(Boolean).forEach((value) => metadata.push(value));
    if (item.applicationDeadline) metadata.push(`Deadline ${item.applicationDeadline}`);
    if (date) metadata.push(`Posted ${date}`);
  } else if (page === 'sessions') {
    [item.date, item.time, item.mode, item.duration].filter(Boolean).forEach((value) => metadata.push(value));
  } else if (date) {
    metadata.push(date);
  }

  const title = page === 'mentorship'
    ? student.fullName || item.studentName || item.topic || 'Mentorship request'
    : page === 'opportunities'
      ? item.title || 'Opportunity'
      : page === 'sessions'
        ? item.topic || item.title || 'Guidance session'
        : item.title || item.type || 'Notification';

  return (
    <article className={`alumni-workspace-item${isUnread ? ' alumni-workspace-item-unread' : ''}`}>
      <div className="alumni-workspace-item-content">
        <div className="alumni-workspace-item-heading">
          <h3>{title}</h3>
          {status && <span className={`alumni-data-status alumni-status-${status.toLowerCase()}`}>{status}</span>}
          {isUnread && <span className="alumni-data-status alumni-status-pending">Unread</span>}
        </div>
        {page === 'mentorship' && item.message && <p>{item.message}</p>}
        {page === 'opportunities' && item.description && <p>{item.description}</p>}
        {page === 'sessions' && (student.fullName || item.studentName) && <p>{student.fullName || item.studentName}</p>}
        {page === 'notifications' && item.message && <p>{item.message}</p>}
        {metadata.length > 0 && <div className="alumni-workspace-meta">{metadata.map((value, index) => <span key={`${value}-${index}`}>{value}</span>)}</div>}
        {page === 'notifications' && relatedId && <Link to={`${relatedPath}?id=${encodeURIComponent(relatedId)}`} state={{ relatedEntityId: relatedId }} onClick={(event) => { if (onOpenRelated) { event.preventDefault(); onOpenRelated(item); } }}>View related update</Link>}
      </div>
      <div className="alumni-workspace-item-actions">
        {page === 'mentorship' && status === 'PENDING' && (
          <>
            <button className="alumni-accept-action" type="button" disabled={busy || !canRespond} onClick={() => onAction(item, 'accept')}>{busy === 'accept' ? 'Accepting...' : 'Accept'}</button>
            <button className="alumni-reject-action" type="button" disabled={busy || !canRespond} onClick={() => onAction(item, 'reject')}>{busy === 'reject' ? 'Rejecting...' : 'Reject'}</button>
          </>
        )}
        {page === 'mentorship' && status === 'ACCEPTED' && <Link className="alumni-outline-action" to="/alumni/sessions">Manage session</Link>}
        {page === 'notifications' && isUnread && <button className="alumni-outline-action" type="button" disabled={busy || !canMarkAsRead} onClick={() => onAction(item, 'read')}><Check size={14} />Mark as read</button>}
        {page === 'notifications' && <button className="alumni-outline-action" type="button" disabled={busy || !canDelete} onClick={() => onAction(item, 'delete')} aria-label="Delete notification"><Trash2 size={14} />Delete</button>}
      </div>
    </article>
  );
}

function WorkspaceForm({ page, draft, setDraft, submitting, onClose, onSubmit }) {
  const fields = page === 'opportunities' ? OPPORTUNITY_FIELDS : SESSION_FIELDS;

  return (
    <form className="dashboard-section alumni-workspace-form" onSubmit={onSubmit}>
      <div className="dashboard-section-title"><div><span>YOUR ACCOUNT</span><h2>{page === 'opportunities' ? 'New opportunity' : 'New guidance session'}</h2></div></div>
      <fieldset className="alumni-workspace-form-fields" disabled={submitting}>
        <div className="alumni-workspace-form-grid">
          {fields.map(([name, label, type, required]) => (
            <label className={type === 'textarea' ? 'alumni-workspace-form-wide' : ''} key={name}>
              <span>{label}{required ? ' *' : ''}</span>
              {type === 'textarea' ? (
                <textarea rows="4" value={draft[name] || ''} onChange={(event) => setDraft((current) => ({ ...current, [name]: event.target.value }))} required={required} />
              ) : type === 'select' ? (
                <select value={draft[name] || ''} onChange={(event) => setDraft((current) => ({ ...current, [name]: event.target.value }))} required={required}>
                  <option value="">Select {label.toLowerCase()}</option>
                  {(name === 'type' ? ['JOB', 'INTERNSHIP'] : ['REMOTE', 'HYBRID', 'ONSITE']).map((option) => <option value={option} key={option}>{option}</option>)}
                </select>
              ) : (
                <input type={type} value={draft[name] || ''} onChange={(event) => setDraft((current) => ({ ...current, [name]: event.target.value }))} required={required} />
              )}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="alumni-workspace-form-actions">
        <button className="alumni-outline-action" type="button" disabled={submitting} onClick={onClose}>Cancel</button>
        <button className="dashboard-primary-button" type="submit" disabled={submitting}>{submitting ? 'Submitting...' : page === 'opportunities' ? 'Submit opportunity' : 'Create session'}</button>
      </div>
    </form>
  );
}

export function AlumniWorkspacePage({
  page,
  data = [],
  alumni = null,
  notifications = [],
  unreadNotificationCount,
  loading = false,
  error = null,
  onLoad,
  onRespondToMentorship,
  onCreateOpportunity,
  onCreateSession,
  onMarkAsRead,
  onMarkAllAsRead,
  onDeleteNotification,
  onOpenRelated,
}) {
  const pageConfig = WORKSPACE_PAGES[page] || WORKSPACE_PAGES.mentorship;
  const [loadedWorkspace, setLoadedWorkspace] = useState(null);
  const [initialLoading, setInitialLoading] = useState(Boolean(onLoad));
  const items = Array.isArray(loadedWorkspace?.data)
    ? loadedWorkspace.data
    : Array.isArray(data) ? data : [];
  const workspaceAlumni = loadedWorkspace?.alumni || alumni;
  const workspaceNotifications = Array.isArray(loadedWorkspace?.notifications)
    ? loadedWorkspace.notifications
    : notifications;
  const workspaceUnread = typeof loadedWorkspace?.unreadNotificationCount === 'number'
    ? loadedWorkspace.unreadNotificationCount
    : unreadNotificationCount;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeStatus, setActiveStatus] = useState('PENDING');
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [busyAction, setBusyAction] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const actionLock = useRef(false);
  const unread = typeof workspaceUnread === 'number'
    ? workspaceUnread
    : items.filter((item) => item.read === false || item.unread === true).length;
  const visibleItems = page === 'mentorship'
    ? items.filter((item) => String(item.status || '').toUpperCase() === activeStatus)
    : items;

  useEffect(() => {
    document.title = `${pageConfig.title} | AlumniNet`;
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, [onLoad, pageConfig.title]);

  useEffect(() => {
    if (!onLoad) return undefined;
    let cancelled = false;
    setInitialLoading(true);
    setLoadError(null);
    Promise.resolve().then(() => onLoad()).then((result) => {
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to load this information.');
      }
      if (!cancelled && result && typeof result === 'object') setLoadedWorkspace(result);
    }).catch((loadFailure) => {
      if (!cancelled) setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load this information.');
    }).finally(() => {
      if (!cancelled) setInitialLoading(false);
    });
    return () => { cancelled = true; };
  }, [onLoad]);

  async function reload() {
    if (!onLoad) return;
    setLoadError(null);
    setInitialLoading(true);
    try {
      const result = await onLoad();
      if (result?.success === false || result?.ok === false || result?.error) {
        throw new Error(result?.message || result?.error || 'Unable to load this information.');
      }
      if (result && typeof result === 'object') setLoadedWorkspace(result);
      return true;
    } catch (loadFailure) {
      setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load this information.');
      return false;
    } finally {
      setInitialLoading(false);
    }
  }

  async function runAction(item, action, callback) {
    if (!callback || !item?.id || actionLock.current) return;
    if (page === 'notifications' && action === 'delete' && !window.confirm('Delete this notification?')) return;
    actionLock.current = true;
    setBusyAction({ id: item.id, action });
    setFeedback(null);
    try {
      const result = await callback(item.id, action);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to complete this action.');
      }
      if (page === 'mentorship') {
        setLoadedWorkspace((current) => current && ({
          ...current,
          data: current.data.map((request) => (
            request.id === item.id
              ? { ...request, status: action === 'accept' ? 'accepted' : 'rejected' }
              : request
          )),
        }));
      } else if (page === 'notifications') {
        setLoadedWorkspace((current) => current && ({
          ...current,
          data: action === 'read'
            ? current.data.map((notification) => notification.id === item.id
              ? { ...notification, read: true }
              : notification)
            : current.data.filter((notification) => notification.id !== item.id),
          notifications: action === 'read'
            ? current.notifications.map((notification) => notification.id === item.id
              ? { ...notification, read: true }
              : notification)
            : current.notifications.filter((notification) => notification.id !== item.id),
        }));
      }
      setFeedback({ type: 'success', message: 'Changes saved.' });
      try {
        if (onLoad && !(await reload())) {
          setFeedback({ type: 'error', message: 'The action completed, but the list could not refresh. Try again.' });
        }
      } catch (refreshError) {
        setFeedback({ type: 'error', message: `The action completed, but the list could not refresh: ${refreshError instanceof Error ? refreshError.message : 'reload to see the latest data.'}` });
      }
    } catch (actionError) {
      setFeedback({ type: 'error', message: actionError instanceof Error ? actionError.message : 'Unable to complete this action.' });
    } finally {
      setBusyAction(null);
      actionLock.current = false;
    }
  }

  async function submitForm(event) {
    event.preventDefault();
    const callback = page === 'opportunities' ? onCreateOpportunity : onCreateSession;
    if (!callback) {
      setFeedback({ type: 'error', message: 'This action is not connected yet. No changes have been submitted.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const payload = page === 'opportunities' && typeof draft.requiredSkills === 'string'
        ? { ...draft, requiredSkills: draft.requiredSkills.split(',').map((skill) => skill.trim()).filter(Boolean) }
        : draft;
      const result = await callback(payload);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to submit this form.');
      }
      setDraft({});
      setFormOpen(false);
      setFeedback({ type: 'success', message: page === 'opportunities' ? 'Opportunity submitted.' : 'Guidance session created.' });
      try {
        if (onLoad && !(await reload())) {
          setFeedback({ type: 'error', message: 'The item was saved, but the list could not refresh. Try again.' });
        }
      } catch (refreshError) {
        setFeedback({ type: 'error', message: `The form was submitted, but the list could not refresh: ${refreshError instanceof Error ? refreshError.message : 'reload to see the latest data.'}` });
      }
    } catch (submitError) {
      setFeedback({ type: 'error', message: submitError instanceof Error ? submitError.message : 'Unable to submit this form.' });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleItemAction(item, action) {
    if (page === 'mentorship') {
      await runAction(item, action, onRespondToMentorship
        ? (id) => onRespondToMentorship(id, action === 'accept' ? 'accepted' : 'rejected')
        : null);
    } else if (page === 'notifications') {
      const callback = action === 'read' ? onMarkAsRead : onDeleteNotification;
      await runAction(item, action, callback);
    }
  }

  async function markAllAsRead() {
    if (!onMarkAllAsRead || actionLock.current) return;
    actionLock.current = true;
    setBusyAction({ id: 'all', action: 'read-all' });
    setFeedback(null);
    try {
      const result = await onMarkAllAsRead();
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to mark notifications as read.');
      }
      setLoadedWorkspace((current) => current && ({
        ...current,
        data: current.data.map((notification) => ({ ...notification, read: true })),
        notifications: current.notifications.map((notification) => ({ ...notification, read: true })),
        unreadNotificationCount: 0,
      }));
      setFeedback({ type: 'success', message: 'Notifications marked as read.' });
      try {
        if (onLoad && !(await reload())) {
          setFeedback({ type: 'error', message: 'Notifications were updated, but the list could not refresh. Try again.' });
        }
      } catch (refreshError) {
        setFeedback({ type: 'error', message: `Notifications were updated, but the list could not refresh: ${refreshError instanceof Error ? refreshError.message : 'reload to see the latest data.'}` });
      }
    } catch (actionError) {
      setFeedback({ type: 'error', message: actionError instanceof Error ? actionError.message : 'Unable to mark notifications as read.' });
    } finally {
      setBusyAction(null);
      actionLock.current = false;
    }
  }

  return (
    <div className="student-dashboard alumni-dashboard">
      <AlumniSidebar activeItem={pageConfig.active} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <AlumniHeader
          alumni={workspaceAlumni}
          notifications={workspaceNotifications}
          unreadCount={workspaceUnread}
          onMenuOpen={() => setSidebarOpen(true)}
        />
        <div className="dashboard-content alumni-dashboard-content">
          <header className="alumni-welcome">
            <div><span className="dashboard-date">ALUMNI WORKSPACE</span><h1>{pageConfig.title}</h1><p>{pageConfig.subtitle}</p></div>
            {(page === 'opportunities' || page === 'sessions') && (
              <button className="dashboard-primary-button" type="button" onClick={() => { setDraft({}); setFormOpen((current) => !current); }}>
                {page === 'opportunities' ? 'Post an opportunity' : 'Create a session'}
              </button>
            )}
          </header>
          {feedback && <div className={`admin-action-feedback is-${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>{feedback.message}</div>}
          {formOpen && (page === 'opportunities' || page === 'sessions') && <WorkspaceForm page={page} draft={draft} setDraft={setDraft} submitting={submitting} onClose={() => setFormOpen(false)} onSubmit={submitForm} />}
          {page === 'mentorship' && <div className="admin-status-tabs alumni-workspace-tabs" role="tablist" aria-label="Mentorship request status">{MENTORSHIP_STATUSES.map((status) => <button type="button" role="tab" aria-selected={activeStatus === status} className={activeStatus === status ? 'is-active' : ''} key={status} onClick={() => setActiveStatus(status)}>{status.charAt(0) + status.slice(1).toLowerCase()}</button>)}</div>}
          {page === 'notifications' && <div className="alumni-workspace-toolbar"><span>{unread} unread</span><button className="alumni-outline-action" type="button" disabled={!unread || !onMarkAllAsRead || Boolean(busyAction)} onClick={markAllAsRead}>{busyAction?.action === 'read-all' ? 'Marking...' : 'Mark all as read'}</button></div>}
          {(error || loadError) && <div className="dashboard-state dashboard-state-error" role="alert">{typeof (error || loadError) === 'string' ? error || loadError : (error || loadError).message || 'Unable to load this information.'}<button className="admin-retry-button" type="button" onClick={reload} disabled={!onLoad}>Retry</button></div>}
          <section className="dashboard-section alumni-workspace-panel">
            <div className="dashboard-section-title"><div><span>YOUR ACCOUNT</span><h2>{pageConfig.title}</h2></div><span className="admin-record-count">{loading || initialLoading ? 'Loading' : visibleItems.length}</span></div>
            {loading || initialLoading ? (
              <div className="dashboard-state" role="status"><span className="dashboard-spinner" />Loading...</div>
            ) : !(error || loadError) && visibleItems.length === 0 ? (
              <div className="dashboard-state">{page === 'mentorship' ? `No ${activeStatus.toLowerCase()} mentorship requests.` : EMPTY_MESSAGES[page]}</div>
            ) : !(error || loadError) && (
              <div className="alumni-workspace-list">
                {visibleItems.map((item) => (
                  <AlumniWorkspaceItem
                    page={page}
                    item={item}
                    key={item.id}
                    busy={busyAction?.id === item.id ? busyAction.action : false}
                    canRespond={Boolean(onRespondToMentorship)}
                    canMarkAsRead={Boolean(onMarkAsRead)}
                    canDelete={Boolean(onDeleteNotification)}
                    onAction={handleItemAction}
                    onOpenRelated={onOpenRelated}
                  />
                ))}
              </div>
            )}
          </section>
          <footer className="dashboard-footer"><span>© AlumniNet</span><span>Share experience. Open doors.</span></footer>
        </div>
      </main>
    </div>
  );
}

export default AlumniDashboard;
