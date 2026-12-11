import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  GraduationCap,
  MapPin,
  Menu,
  MessageCircle,
  Search,
  ShieldCheck,
  UserRound,
  UsersRound,
  X,
} from 'lucide-react';
import './dashboard.css';
import { useAuth } from './AuthContext.jsx';

const emptyDashboardData = {
  student: null,
  stats: null,
  alumni: [],
  sessions: [],
  opportunities: [],
  mentorshipRequests: [],
  notifications: [],
};

function SectionState({ loading, error, empty, children }) {
  if (loading) {
    return <div className="dashboard-state" role="status"><span className="dashboard-spinner" />Loading...</div>;
  }
  if (error) {
    return <div className="dashboard-state dashboard-state-error" role="alert">{error}</div>;
  }
  if (empty) {
    return <div className="dashboard-state">{empty}</div>;
  }
  return children;
}

export function Sidebar({ open, activeItem, onNavigate, onClose }) {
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

  const navigation = [
    { label: 'Dashboard', to: '/student/dashboard', icon: GraduationCap },
    { label: 'Find Alumni', to: '/student/find-alumni', icon: UsersRound },
    { label: 'Mentorship', to: '/student/mentorship', icon: MessageCircle },
    { label: 'Job & Internship Referrals', to: '/student/opportunities', icon: BriefcaseBusiness },
    { label: 'Guidance Sessions', to: '/student/sessions', icon: CalendarDays },
    { label: 'Notifications', to: '/student/notifications', icon: Bell },
    { label: 'My Profile', to: '/student/profile', icon: UserRound },
  ];

  return (
    <>
      {open && <button className="dashboard-scrim" type="button" aria-label="Close navigation menu" onClick={onClose} />}
      <aside className={`dashboard-sidebar${open ? ' dashboard-sidebar-open' : ''}`} aria-label="Student navigation">
        <Link to="/" className="dashboard-brand" aria-label="AlumniNet home">
          <span className="dashboard-brand-mark"><img src={`${import.meta.env.BASE_URL}alumninet-logo.svg`} alt="" /></span>
          <span>alumni<span>net</span></span>
        </Link>
        <div className="sidebar-label">STUDENT MENU</div>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {navigation.map((item) => {
            const { label, href, icon: Icon } = item;
            return (
              item.to ? (
              <Link
                className={`sidebar-link${activeItem === label ? ' sidebar-link-active' : ''}`}
                to={item.to}
                key={label}
                aria-current={activeItem === label ? 'page' : undefined}
                onClick={() => onNavigate(label)}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
              </Link>
            ) : (
              <a
                className={`sidebar-link${activeItem === label ? ' sidebar-link-active' : ''}`}
                href={item.href}
                key={label}
                aria-current={activeItem === label ? 'page' : undefined}
                onClick={() => onNavigate(label)}
              >
                <Icon size={18} strokeWidth={1.8} />
                <span>{label}</span>
              </a>
            )
            );
          })}
          <Link className="sidebar-link sidebar-logout" to="/login" onClick={handleLogout}>
            <ArrowRight size={18} strokeWidth={1.8} />
            <span>Logout</span>
          </Link>
        </nav>
        {logoutError && <div className="sidebar-logout-error" role="alert">{logoutError}</div>}
        <Link className="sidebar-profile" id="profile" to="/student/profile" onClick={() => onNavigate('My Profile')}>
          <div className="sidebar-profile-top">
            <span className="sidebar-profile-icon"><UserRound size={17} /></span>
            <span className="sidebar-profile-title">Your profile</span>
            <ChevronRight size={15} />
          </div>
          <span className="sidebar-profile-caption">View and update your student details</span>
        </Link>
        <div className="sidebar-footer"><span className="sidebar-footer-dot" /> Your network, in motion</div>
      </aside>
    </>
  );
}

export function TopHeader({ student, notifications, unreadCount, search, onSearchChange, onMenuOpen }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState('');
  const notificationItems = Array.isArray(notifications) ? notifications : [];
  const displayedUnreadCount = typeof unreadCount === 'number'
    ? unreadCount
    : notificationItems.filter((notification) => notification.read === false || notification.unread === true).length;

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
    <header className="dashboard-header">
      <button className="dashboard-icon-button dashboard-mobile-menu" type="button" onClick={onMenuOpen} aria-label="Open navigation menu">
        <Menu size={20} />
      </button>
      <label className="dashboard-search">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search alumni or opportunities"
          aria-label="Search alumni or opportunities"
        />
      </label>
      <div className="header-actions">
        <div className="header-popover-wrap">
          <button
            className="dashboard-icon-button notification-trigger"
            type="button"
            aria-label={`Notifications, ${displayedUnreadCount} unread`}
            aria-expanded={notificationsOpen}
            onClick={() => { setNotificationsOpen(!notificationsOpen); setProfileOpen(false); }}
          >
            <Bell size={19} />
            {displayedUnreadCount > 0 && <span className="notification-count">{displayedUnreadCount}</span>}
          </button>
          {notificationsOpen && (
            <div className="header-popover header-notification-popover">
              <div className="popover-heading"><strong>Notifications</strong>{displayedUnreadCount > 0 && <span>{displayedUnreadCount} unread</span>}</div>
              {notificationItems.length === 0
                ? <p className="popover-empty">No notifications</p>
                : notificationItems.slice(0, 3).map((notification) => (
                  <Link to="/student/notifications" className="popover-notification" key={notification.id} onClick={() => setNotificationsOpen(false)}>
                    <span className="popover-notification-icon"><Bell size={16} /></span>
                    <span><strong>{notification.title || notification.message}</strong>{(notification.createdAt || notification.time) && <small>{notification.createdAt || notification.time}</small>}</span>
                    {(notification.read === false || notification.unread === true) && <span className="unread-dot" aria-label="Unread" />}
                  </Link>
                ))}
              <Link className="popover-footer-link" to="/student/notifications" onClick={() => setNotificationsOpen(false)}>View all notifications <ArrowRight size={14} /></Link>
            </div>
          )}
        </div>
        <div className="header-popover-wrap">
          <button
            className="header-profile-trigger"
            type="button"
            aria-expanded={profileOpen}
            onClick={() => { setProfileOpen(!profileOpen); setNotificationsOpen(false); }}
          >
            {student?.avatarUrl ? <img src={student.avatarUrl} alt="" /> : <span className="header-avatar-placeholder"><UserRound size={17} /></span>}
            <span className="header-profile-name">{student?.fullName || 'Student'}</span>
            <ChevronDown size={15} />
          </button>
          {profileOpen && (
            <div className="header-popover profile-popover">
              <strong>{student?.fullName || 'Student profile'}</strong>
              {student?.program && <span>{student.program}{student.graduationYear ? ` · ${student.graduationYear}` : ''}</span>}
              <Link to="/student/profile" onClick={() => setProfileOpen(false)}>View my profile <ArrowRight size={14} /></Link>
              <Link to="/login" onClick={handleLogout}>Log out <ArrowRight size={14} /></Link>
              {logoutError && <span className="profile-logout-error" role="alert">{logoutError}</span>}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function WelcomeCard() {
  return (
    <section className="welcome-card" aria-labelledby="welcome-title">
      <div className="welcome-copy">
        <span className="welcome-eyebrow"><span /> YOUR ALUMNINET COMMUNITY</span>
        <h2 id="welcome-title">Build connections.<br />Learn from experience.<br /><span>Grow your career.</span></h2>
        <p>Connect with alumni who choose to share their profiles for mentorship, career guidance and opportunities.</p>
        <Link className="dashboard-primary-button" to="/student/find-alumni">Find Alumni <ArrowRight size={16} /></Link>
      </div>
      <div className="welcome-aside" aria-hidden="true">
        <div className="welcome-orbit welcome-orbit-one" />
        <div className="welcome-orbit welcome-orbit-two" />
        <div className="welcome-connection-card">
          <span className="welcome-connection-icon"><UsersRound size={19} /></span>
          <span><strong>Good people.</strong><small>Shared roots. A world of possibilities.</small></span>
        </div>
      </div>
    </section>
  );
}

function StatsCards({ stats, loading }) {
  const metrics = [
    { key: 'alumniConnections', label: 'Alumni Connections', icon: UsersRound, tone: 'green', to: '/student/find-alumni' },
    { key: 'pendingRequests', label: 'Pending Requests', icon: Clock3, tone: 'amber', to: '/student/mentorship' },
    { key: 'upcomingSessions', label: 'Upcoming Sessions', icon: CalendarDays, tone: 'blue', to: '/student/sessions' },
    { key: 'savedOpportunities', label: 'Saved Opportunities', icon: BriefcaseBusiness, tone: 'coral', to: '/student/opportunities' },
  ];

  return (
    <section className="dashboard-stats" aria-label="Your activity at a glance">
      {metrics.map(({ key, label, icon: Icon, tone, to }) => (
        <Link className="stat-card" key={key} to={to}>
          <span className={`stat-icon stat-icon-${tone}`}><Icon size={19} strokeWidth={1.8} /></span>
          <span className="stat-label">{label}</span>
          <div className="stat-bottom"><strong>{loading ? <span className="dashboard-spinner" role="status" aria-label="Loading" /> : stats?.[key] ?? '—'}</strong></div>
        </Link>
      ))}
    </section>
  );
}

function SectionTitle({ eyebrow, title, link, href, to }) {
  return (
    <div className="dashboard-section-title">
      <div><span>{eyebrow}</span><h2>{title}</h2></div>
      {link && (to
        ? <Link to={to}>{link} <ArrowRight size={14} /></Link>
        : <a href={href}>{link} <ArrowRight size={14} /></a>)}
    </div>
  );
}

function RecommendedAlumni({ alumni, loading, error, search, onViewProfile }) {
  const filtered = alumni.filter((person) => `${person.fullName || ''} ${person.jobTitle || ''} ${person.company || ''} ${(person.skills || []).join(' ')} ${person.location || ''}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <section className="dashboard-section recommended-section" id="recommended">
      <SectionTitle eyebrow="PEOPLE TO KNOW" title="Recommended alumni" link="Explore directory" to="/student/find-alumni" />
      <SectionState loading={loading} error={error} empty={filtered.length ? null : search ? 'No alumni found' : 'No alumni found'}>
        <div className="alumni-grid">
          {filtered.map((person) => (
            <article className="alumni-card" key={person.id}>
              <div className="alumni-card-top">
                {person.avatarUrl ? <img className="alumni-avatar" src={person.avatarUrl} alt="" /> : <span className="alumni-avatar alumni-avatar-placeholder"><UserRound size={21} /></span>}
                {person.verified && <span className="verified-badge"><ShieldCheck size={14} /> Verified</span>}
              </div>
              <h3>{person.fullName}</h3>
              <p className="alumni-role">{person.jobTitle}{person.company && <> <span>at</span> {person.company}</>}</p>
              {person.location && <div className="alumni-location"><MapPin size={14} /> {person.location}</div>}
              <div className="skill-list">{(person.skills || []).map((skill) => <span key={skill}>{skill}</span>)}</div>
              <div className="alumni-card-actions">
                <Link className="profile-button" to={`/student/alumni/${encodeURIComponent(person.id)}`}>View Profile</Link>
                <Link className="connect-button" to={`/student/alumni/${encodeURIComponent(person.id)}`}>Request Mentorship</Link>
              </div>
            </article>
          ))}
        </div>
      </SectionState>
    </section>
  );
}

function UpcomingSessions({ sessions, loading, error }) {
  return (
    <section className="dashboard-section" id="sessions">
      <SectionTitle eyebrow="MAKE TIME TO CONNECT" title="Upcoming sessions" link="View calendar" to="/student/sessions" />
      <SectionState loading={loading} error={error} empty="No upcoming sessions">
        <div className="session-list">
          {sessions.map((session) => (
            <article className="session-item" key={session.id}>
              {session.alumni?.avatarUrl ? <img src={session.alumni.avatarUrl} alt="" /> : <span className="session-avatar-placeholder"><UserRound size={16} /></span>}
              <div className="session-copy">
                <div className="session-heading"><h3>{session.topic}</h3>{session.status && <span className={`status-pill status-${session.status.toLowerCase()}`}><span />{session.status}</span>}</div>
                <p>{session.alumni?.fullName && <>with <strong>{session.alumni.fullName}</strong></>}</p>
                <div className="session-meta">
                  {session.date && <span><CalendarDays size={14} />{session.date}</span>}
                  {session.time && <span><Clock3 size={14} />{session.time}</span>}
                </div>
              </div>
              {session.id
                ? <Link className="session-details" to={`/student/sessions/${encodeURIComponent(session.id)}`}>View Details <ChevronRight size={14} /></Link>
                : <button className="session-details" type="button" disabled>View Details <ChevronRight size={14} /></button>}
            </article>
          ))}
        </div>
      </SectionState>
    </section>
  );
}

function LatestOpportunities({ opportunities, loading, error, search, onViewOpportunity }) {
  const filtered = opportunities.filter((item) => `${item.title || ''} ${item.company || ''} ${item.location || ''} ${item.employmentType || ''} ${item.postedBy?.fullName || ''}`.toLowerCase().includes(search.toLowerCase()));
  return (
    <section className="dashboard-section" id="opportunities">
      <SectionTitle eyebrow="OPEN DOORS" title="Latest opportunities" link="Browse all" to="/student/opportunities" />
      <SectionState loading={loading} error={error} empty={filtered.length ? null : 'No opportunities available'}>
        <div className="opportunity-list">
          {filtered.map((opportunity) => (
            <article className="opportunity-item" key={opportunity.id}>
              <span className="opportunity-company-icon"><BriefcaseBusiness size={19} /></span>
              <div className="opportunity-copy">
                <div className="opportunity-title-row"><h3>{opportunity.title}</h3>{opportunity.employmentType && <span>{opportunity.employmentType}</span>}</div>
                <p>{opportunity.company}{opportunity.location && <> <span>·</span> {opportunity.location}</>}</p>
                <div className="opportunity-byline">{opportunity.postedBy?.fullName && <>Posted by <strong>{opportunity.postedBy.fullName}</strong></>}{opportunity.postedAt && <><span>·</span>{opportunity.postedAt}</>}</div>
              </div>
              {opportunity.id
                ? <Link className="opportunity-view-button" to={`/student/opportunities/${encodeURIComponent(opportunity.id)}`}>View Opportunity <ArrowRight size={14} /></Link>
                : <button className="opportunity-view-button" type="button" disabled>View Opportunity <ArrowRight size={14} /></button>}
            </article>
          ))}
        </div>
      </SectionState>
    </section>
  );
}

function MentorshipRequests({ requests, loading, error }) {
  return (
    <section className="dashboard-section" id="requests">
      <SectionTitle eyebrow="YOUR CONVERSATIONS" title="Mentorship requests" link="See all requests" to="/student/mentorship" />
      <SectionState loading={loading} error={error} empty="No mentorship requests">
        <div className="request-list">
          {requests.map((request) => (
            <article className="request-item" key={request.id}>
              {request.alumni?.avatarUrl ? <img src={request.alumni.avatarUrl} alt="" /> : <span className="request-avatar-placeholder"><UserRound size={16} /></span>}
              <div className="request-copy"><h3>{request.alumni?.fullName}</h3><p>{request.topic}</p>{request.date && <span>{request.date}</span>}</div>
              {request.status && <span className={`status-pill status-${request.status.toLowerCase()}`}><span />{request.status}</span>}
            </article>
          ))}
        </div>
      </SectionState>
    </section>
  );
}

function NotificationPreview({ notifications, loading, error }) {
  return (
    <section className="dashboard-section" id="notifications">
      <SectionTitle eyebrow="STAY IN THE LOOP" title="Recent notifications" />
      <SectionState loading={loading} error={error} empty="No notifications">
        <div className="notification-list">
          {notifications.map((notification) => (
            <article className={`notification-item${notification.unread ? ' notification-unread' : ''}`} key={notification.id}>
              <span className="notification-item-icon"><Bell size={17} /></span>
              <div><p>{notification.message}</p>{notification.time && <span>{notification.time}</span>}</div>
              {(notification.read === false || notification.unread === true) && <span className="unread-dot" aria-label="Unread" />}
            </article>
          ))}
        </div>
      </SectionState>
      <Link className="notifications-all-link" to="/student/notifications">View all notifications <ArrowRight size={14} /></Link>
    </section>
  );
}

function DetailDialog({ item, type, onClose }) {
  useEffect(() => {
    if (!item) return undefined;
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) return null;
  const isAlumni = type === 'alumni';
  const isSession = type === 'session';
  return (
    <div className="detail-dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="detail-dialog" role="dialog" aria-modal="true" aria-labelledby="detail-dialog-title">
        <button className="dialog-close dashboard-icon-button" type="button" aria-label="Close details" onClick={onClose}><X size={18} /></button>
        {isAlumni ? (
          <>
            {item.avatarUrl && <img className="dialog-avatar" src={item.avatarUrl} alt="" />}
            {item.verified && <span className="verified-badge"><ShieldCheck size={14} /> Verified alumni</span>}
            <h2 id="detail-dialog-title">{item.fullName}</h2>
            <p className="dialog-subtitle">{item.jobTitle}{item.company && ` at ${item.company}`}{item.location && ` · ${item.location}`}</p>
            {item.about && <p className="dialog-description">{item.about}</p>}
          </>
        ) : isSession ? (
          <>
            <span className="dialog-opportunity-icon"><CalendarDays size={22} /></span>
            <span className="opportunity-type-label">{item.status}</span>
            <h2 id="detail-dialog-title">{item.topic}</h2>
            {item.alumni?.fullName && <p className="dialog-subtitle">with {item.alumni.fullName}</p>}
            {(item.date || item.time) && <p className="dialog-description">{[item.date, item.time].filter(Boolean).join(' · ')}</p>}
          </>
        ) : (
          <>
            <span className="dialog-opportunity-icon"><BriefcaseBusiness size={22} /></span>
            <span className="opportunity-type-label">{item.employmentType}</span>
            <h2 id="detail-dialog-title">{item.title}</h2>
            <p className="dialog-subtitle">{[item.company, item.location].filter(Boolean).join(' · ')}</p>
            {item.description && <p className="dialog-description">{item.description}</p>}
          </>
        )}
        {isAlumni ? (
          <Link className="dashboard-primary-button dialog-action" to={`/student/alumni/${encodeURIComponent(item.id)}`} onClick={onClose}>
            View Profile &amp; Request Mentorship <ArrowRight size={15} />
          </Link>
        ) : (
          <button className="dashboard-primary-button dialog-action" type="button" onClick={onClose}>Close details <Check size={15} /></button>
        )}
      </section>
    </div>
  );
}

export function StudentDashboard({ data = emptyDashboardData, loading = false, error = null, onLoad }) {
  const [search, setSearch] = useState('');
  const [loadedData, setLoadedData] = useState(null);
  const [initialLoading, setInitialLoading] = useState(Boolean(onLoad));
  const [activeItem, setActiveItem] = useState('Dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [retrying, setRetrying] = useState(false);
  const dashboardData = { ...emptyDashboardData, ...(loadedData || data) };
  const dashboardLoading = loading || initialLoading || retrying;
  const errorMessage = typeof error === 'string' ? error : error?.message;
  const sectionErrors = error || loadError ? {
    alumni: error?.alumni || errorMessage || loadError || 'Unable to load alumni. Please try again.',
    sessions: error?.sessions || errorMessage || loadError || 'Unable to load upcoming sessions. Please try again.',
    opportunities: error?.opportunities || errorMessage || loadError || 'Unable to load opportunities. Please try again.',
    mentorshipRequests: error?.mentorshipRequests || errorMessage || loadError || 'Unable to load mentorship requests. Please try again.',
    notifications: error?.notifications || errorMessage || loadError || 'Unable to load notifications. Please try again.',
  } : {};
  const unreadCount = dashboardData.notifications?.filter(
    (notification) => notification.read === false || notification.unread === true,
  ).length ?? null;

  useEffect(() => {
    document.title = 'Student Dashboard | AlumniNet';
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, []);

  useEffect(() => {
    if (!onLoad) return undefined;
    let cancelled = false;
    setInitialLoading(true);
    setLoadError(null);
    Promise.resolve().then(() => onLoad()).then((result) => {
      if (!cancelled) setLoadedData(result?.data || result || null);
    }).catch((loadFailure) => {
      if (!cancelled) setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load dashboard information.');
    }).finally(() => {
      if (!cancelled) setInitialLoading(false);
    });
    return () => { cancelled = true; };
  }, [onLoad]);

  async function retryDashboard() {
    if (!onLoad || retrying) return;
    setRetrying(true);
    setLoadError(null);
    try {
      const result = await onLoad();
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to load dashboard information.');
      }
      setLoadedData(result?.data || result || null);
    } catch (loadFailure) {
      setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load dashboard information.');
    } finally {
      setRetrying(false);
    }
  }

  function navigateTo(label) {
    setActiveItem(label);
    setSidebarOpen(false);
  }

  return (
    <div className="student-dashboard" id="dashboard">
      <Sidebar open={sidebarOpen} activeItem={activeItem} onNavigate={navigateTo} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <TopHeader student={dashboardData.student} notifications={dashboardData.notifications || []} unreadCount={unreadCount} search={search} onSearchChange={setSearch} onMenuOpen={() => setSidebarOpen(true)} />
        <div className="dashboard-content">
          <section className="dashboard-greeting">
            <div><span className="dashboard-date">YOUR STUDENT DASHBOARD</span><h1>Hi{dashboardData.student?.firstName ? `, ${dashboardData.student.firstName}` : ''} <span aria-hidden="true">👋</span></h1><p>Welcome back! Continue building your professional network.</p></div>
            <Link to="/student/find-alumni" className="greeting-network"><span className="greeting-network-icon"><UsersRound size={17} /></span><span><strong>Your network</strong><small>{dashboardData.stats?.alumniConnections ?? '—'} connections</small></span><ChevronRight size={16} /></Link>
          </section>
          <WelcomeCard />
          {(error || loadError) && <div className="dashboard-state dashboard-state-error student-dashboard-load-error" role="alert">
            <span>{errorMessage || loadError || 'Unable to load dashboard information.'}</span>
            {onLoad && <button className="student-dashboard-retry" type="button" onClick={retryDashboard} disabled={retrying}>Retry</button>}
          </div>}
          <StatsCards stats={dashboardData.stats} loading={dashboardLoading} />
          <div className="dashboard-primary-grid">
            <RecommendedAlumni
              alumni={dashboardData.alumni || []}
              loading={dashboardLoading}
              error={sectionErrors.alumni}
              search={search}
              onViewProfile={(person) => setDialog({ type: 'alumni', item: person })}
            />
            <UpcomingSessions
              sessions={dashboardData.sessions || []}
              loading={dashboardLoading}
              error={sectionErrors.sessions}
            />
          </div>
          <div className="dashboard-secondary-grid">
            <div className="dashboard-secondary-main">
              <LatestOpportunities opportunities={dashboardData.opportunities || []} loading={dashboardLoading} error={sectionErrors.opportunities} search={search} onViewOpportunity={(opportunity) => setDialog({ type: 'opportunity', item: opportunity })} />
              <MentorshipRequests requests={dashboardData.mentorshipRequests || []} loading={dashboardLoading} error={sectionErrors.mentorshipRequests} />
            </div>
            <NotificationPreview notifications={dashboardData.notifications || []} loading={dashboardLoading} error={sectionErrors.notifications} />
          </div>
          <footer className="dashboard-footer"><span>© AlumniNet</span><span>Good people. Shared roots. A world of possibilities.</span></footer>
        </div>
      </main>
      <DetailDialog item={dialog?.item} type={dialog?.type} onClose={() => setDialog(null)} />
    </div>
  );
}

export default StudentDashboard;
