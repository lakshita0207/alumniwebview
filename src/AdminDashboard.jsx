import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  CircleCheck,
  Clock3,
  Eye,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Search,
  ShieldCheck,
  UsersRound,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext.jsx';
import './admin-dashboard.css';

const ADMIN_NAVIGATION = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'Alumni Verification', to: '/admin/alumni-verification', icon: ShieldCheck },
  { label: 'User Management', to: '/admin/users', icon: UsersRound },
  { label: 'Job & Internship Moderation', to: '/admin/opportunities', icon: BriefcaseBusiness },
  { label: 'Analytics', to: '/admin/analytics', icon: GraduationCap },
  { label: 'Notifications', to: '/admin/notifications', icon: Bell },
];

const ADMIN_STATS = [
  { key: 'totalStudents', label: 'Total Students', icon: UsersRound, tone: 'green' },
  { key: 'totalAlumni', label: 'Total Alumni', icon: GraduationCap, tone: 'blue' },
  { key: 'pendingAlumniVerifications', label: 'Pending Alumni Verifications', icon: ShieldCheck, tone: 'amber', to: '/admin/alumni-verification' },
  { key: 'activeMentorships', label: 'Active Mentorships', icon: CircleCheck, tone: 'coral' },
  { key: 'activeOpportunities', label: 'Active Job / Internship Posts', icon: BriefcaseBusiness, tone: 'green', to: '/admin/opportunities' },
  { key: 'pendingOpportunityApprovals', label: 'Pending Job / Internship Approvals', icon: Clock3, tone: 'amber', to: '/admin/opportunities' },
];

function unreadCount(notifications, providedCount) {
  if (typeof providedCount === 'number') return providedCount;
  return Array.isArray(notifications)
    ? notifications.filter((notification) => notification.read === false || notification.unread === true).length
    : 0;
}

export function AdminSidebar({ activeItem, open, onClose }) {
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
      {open && <button className="dashboard-scrim admin-sidebar-scrim" type="button" aria-label="Close admin navigation" onClick={onClose} />}
      <aside className={`dashboard-sidebar admin-sidebar${open ? ' dashboard-sidebar-open' : ''}`} aria-label="Admin navigation">
        <Link to="/" className="dashboard-brand" aria-label="AlumniNet home">
          <span className="dashboard-brand-mark"><img src={`${import.meta.env.BASE_URL}alumninet-logo.svg`} alt="" /></span>
          <span>alumni<span>net</span></span>
        </Link>
        <div className="sidebar-label">ADMINISTRATION</div>
        <nav className="sidebar-nav" aria-label="Admin dashboard navigation">
          {ADMIN_NAVIGATION.map(({ label, to, icon: Icon }) => (
            <Link
              className={`sidebar-link${activeItem === label ? ' sidebar-link-active' : ''}`}
              to={to}
              key={label}
              aria-current={activeItem === label ? 'page' : undefined}
              onClick={onClose}
            >
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </Link>
          ))}
          <Link className="sidebar-link sidebar-logout" to="/login" onClick={handleLogout}>
            <ArrowRight size={18} strokeWidth={1.8} /><span>Logout</span>
          </Link>
        </nav>
        {logoutError && <div className="sidebar-logout-error" role="alert">{logoutError}</div>}
        <div className="admin-sidebar-note"><span><ShieldCheck size={15} /></span><div><strong>Admin workspace</strong><small>Manage your college community</small></div></div>
        <div className="sidebar-footer"><span className="sidebar-footer-dot" /> AlumniNet administration</div>
      </aside>
    </>
  );
}

export function AdminHeader({ admin, notifications, unreadNotificationCount, onMenuOpen }) {
  const auth = useAuth();
  const count = unreadCount(notifications, unreadNotificationCount);
  const currentAdmin = admin || auth?.user || auth?.currentUser;
  return (
    <header className="dashboard-header admin-dashboard-header">
      <button className="dashboard-icon-button dashboard-mobile-menu" type="button" onClick={onMenuOpen} aria-label="Open admin navigation"><Menu size={20} /></button>
      <label className="dashboard-search admin-header-search">
        <Search size={17} aria-hidden="true" />
        <input type="search" placeholder="Search administration" aria-label="Search administration" />
      </label>
      <div className="header-actions">
        <Link className="dashboard-icon-button admin-notification-button" to="/admin/notifications" aria-label={`Notifications, ${count} unread`}>
          <Bell size={19} />{count > 0 && <span className="notification-count">{count}</span>}
        </Link>
        <div className="admin-header-user">
          <span className="header-avatar-placeholder"><ShieldCheck size={17} /></span>
          <div><strong>{currentAdmin?.fullName || currentAdmin?.name || 'Administrator'}</strong><small>Administrator</small></div>
        </div>
      </div>
    </header>
  );
}

function AdminStatCard({ item, stats, loading }) {
  const content = (
    <>
      <span className={`stat-icon stat-icon-${item.tone}`}><item.icon size={19} strokeWidth={1.8} /></span>
      <span className="stat-label">{item.label}</span>
      <div className="stat-bottom"><strong>{loading ? <span className="dashboard-spinner" role="status" aria-label="Loading" /> : stats?.[item.key] ?? '—'}</strong></div>
    </>
  );
  return item.to
    ? <Link className="stat-card" to={item.to}>{content}</Link>
    : <article className="stat-card">{content}</article>;
}

export function DataState({ loading, error, empty, children }) {
  if (loading) return <div className="dashboard-state" role="status"><span className="dashboard-spinner" />Loading...</div>;
  if (error) return <div className="dashboard-state dashboard-state-error" role="alert">{typeof error === 'string' ? error : error.message || 'Unable to load information.'}</div>;
  if (empty) return <div className="dashboard-state">{empty}</div>;
  return children;
}

function StatusBadge({ status }) {
  if (!status) return null;
  const normalized = String(status).toLowerCase().replace(/[^a-z0-9-]/g, '-');
  return <span className={`admin-status-badge admin-status-${normalized}`}>{status}</span>;
}

function AdminRequestCard({ request, type, busy, processing, onAction, onViewDetails }) {
  const isVerification = type === 'verification';
  const name = isVerification ? request.fullName || request.alumni?.fullName : request.title;
  const company = isVerification ? request.company : request.company;
  const status = request.status || request.verificationStatus;
  const isPending = !status || String(status).toLowerCase() === 'pending';
  return (
    <article className="admin-review-card">
      <div className="admin-review-main">
        <span className={`admin-review-icon${isVerification ? ' is-verification' : ' is-opportunity'}`}>
          {isVerification ? <GraduationCap size={19} /> : <BriefcaseBusiness size={18} />}
        </span>
        <div className="admin-review-copy">
          <div className="admin-review-title-row">
            <h3>{name || (isVerification ? 'Alumni request' : 'Opportunity post')}</h3>
            <StatusBadge status={status} />
          </div>
          <div className="admin-review-details">
            {isVerification ? (
              <>
                {request.email && <span>{request.email}</span>}
                {request.graduationYear && <span>Graduated {request.graduationYear}</span>}
                {request.department && <span>{request.department}</span>}
                {company && <span>{company}</span>}
                {request.jobRole && <span>{request.jobRole}</span>}
              </>
            ) : (
              <>
                {request.type && <span>{request.type}</span>}
                {company && <span>{company}</span>}
                {(request.postedBy?.fullName || request.alumni?.fullName || request.postedByName) && (
                  <span>Posted by {request.postedBy?.fullName || request.alumni?.fullName || request.postedByName}</span>
                )}
                {request.location && <span>{request.location}</span>}
              </>
            )}
            {(request.requestDate || request.postedDate || request.createdAt) && (
              <span>{isVerification ? 'Requested' : 'Posted'} {request.requestDate || request.postedDate || request.createdAt}</span>
            )}
          </div>
        </div>
      </div>
      <div className="admin-review-actions">
        <button className="admin-action-secondary" type="button" onClick={() => onViewDetails?.(request)} disabled={!onViewDetails}>
          <Eye size={14} />View Details
        </button>
        {isPending && (
          <>
            <button className="admin-action-approve" type="button" disabled={processing || !onAction} onClick={() => onAction(request, 'approve')}>
              {busy === 'approve' ? 'Approving...' : 'Approve'}
            </button>
            <button className="admin-action-reject" type="button" disabled={processing || !onAction} onClick={() => onAction(request, 'reject')}>
              {busy === 'reject' ? 'Rejecting...' : 'Reject'}
            </button>
          </>
        )}
      </div>
    </article>
  );
}

function AdminDetailsDialog({ request, type, onClose }) {
  if (!request) return null;
  const verification = type === 'verification';
  const fields = verification
    ? [
      ['Alumni name', request.fullName || request.alumni?.fullName],
      ['Email', request.email || request.alumni?.email],
      ['Graduation year', request.graduationYear],
      ['Department', request.department],
      ['Company', request.company],
      ['Current job role', request.jobRole],
      ['Verification status', request.status || request.verificationStatus],
      ['Request date', request.requestDate || request.createdAt],
    ]
    : [
      ['Post title', request.title],
      ['Type', request.type],
      ['Company', request.company],
      ['Posted by', request.postedBy?.fullName || request.alumni?.fullName || request.postedByName],
      ['Location', request.location],
      ['Posted date', request.postedDate || request.createdAt],
      ['Status', request.status],
      ['Description', request.description],
    ];
  return (
    <div className="admin-detail-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="admin-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-detail-title">
        <header className="admin-detail-header">
          <div><span>{verification ? 'ALUMNI VERIFICATION' : 'OPPORTUNITY MODERATION'}</span><h2 id="admin-detail-title">Request details</h2></div>
          <button type="button" className="admin-detail-close" onClick={onClose} aria-label="Close request details"><X size={18} /></button>
        </header>
        <dl className="admin-detail-fields">
          {fields.filter(([, value]) => value !== null && value !== undefined && value !== '').map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{String(value)}</dd></div>
          ))}
        </dl>
      </section>
    </div>
  );
}

function AdminReviewSection({ eyebrow, title, to, loading, error, items, empty, type, actionState, onAction, onViewDetails, onRetry }) {
  return (
    <section className="dashboard-section admin-review-section">
      <div className="dashboard-section-title">
        <div><span>{eyebrow}</span><h2>{title}</h2></div>
        <Link to={to}>View all <ArrowRight size={14} /></Link>
      </div>
      {error && onRetry && <button className="admin-retry-button" type="button" onClick={onRetry}>Retry</button>}
      <DataState loading={loading} error={error} empty={items.length === 0 ? empty : null}>
        <div className="admin-review-list">
          {items.map((request) => (
            <AdminRequestCard
              key={request.id}
              request={request}
              type={type}
              busy={actionState?.id === request.id ? actionState.action : false}
              processing={Boolean(actionState)}
              onAction={onAction}
              onViewDetails={onViewDetails}
            />
          ))}
        </div>
      </DataState>
    </section>
  );
}

function ActivitySection({ activity, loading, error, onRetry }) {
  return (
    <section className="dashboard-section admin-activity-section">
      <div className="dashboard-section-title"><div><span>PLATFORM UPDATES</span><h2>Recent Activity</h2></div></div>
      {error && onRetry && <button className="admin-retry-button" type="button" onClick={onRetry}>Retry</button>}
      <DataState loading={loading} error={error} empty={activity.length === 0 ? 'No recent activity.' : null}>
        <div className="admin-activity-list">
          {activity.map((item) => (
            <article className="admin-activity-item" key={item.id}>
              <span className="admin-activity-dot" />
              <div><strong>{item.title || item.type}</strong>{item.description && <p>{item.description}</p>}{item.createdAt && <small>{item.createdAt}</small>}</div>
            </article>
          ))}
        </div>
      </DataState>
    </section>
  );
}

function AdminQuickActions() {
  const actions = [
    { label: 'Verify Alumni', to: '/admin/alumni-verification', icon: ShieldCheck },
    { label: 'Manage Users', to: '/admin/users', icon: UsersRound },
    { label: 'Review Job Posts', to: '/admin/opportunities', icon: BriefcaseBusiness },
    { label: 'View Analytics', to: '/admin/analytics', icon: GraduationCap },
  ];
  return (
    <section className="admin-quick-actions-section">
      <div className="dashboard-section-title"><div><span>ADMIN TOOLS</span><h2>Quick Actions</h2></div></div>
      <div className="admin-quick-actions">
        {actions.map(({ label, to, icon: Icon }) => (
          <Link className="admin-quick-action" to={to} key={to}><span><Icon size={18} /></span><strong>{label}</strong><ArrowRight size={15} /></Link>
        ))}
      </div>
    </section>
  );
}

function confirmationMessage(type, action) {
  const subject = type === 'verification' ? 'alumni verification request' : 'job or internship post';
  return `Are you sure you want to ${action} this ${subject}?`;
}

function completedAction(action) {
  return action === 'approve' ? 'approved' : 'rejected';
}

async function runAdminAction({ request, action, type, onAction, actionLock, setActionState, setFeedback, onLoad }) {
  if (!onAction || !request?.id || actionLock.current) return;
  actionLock.current = true;
  if (!window.confirm(confirmationMessage(type, action))) {
    actionLock.current = false;
    return;
  }
  setActionState({ id: request.id, action });
  setFeedback(null);
  try {
    const result = await onAction(request.id);
    if (result == null || result?.success === false || result?.ok === false || result?.error
      || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
      throw new Error(result?.message || result?.error || `Unable to ${action} this item.`);
    }
    setFeedback({ type: 'success', message: `The ${type === 'verification' ? 'alumni verification request' : 'opportunity post'} was ${completedAction(action)}.` });
    try {
      await onLoad?.();
    } catch (refreshError) {
      setFeedback({
        type: 'error',
        message: `The item was ${completedAction(action)}, but the list could not be refreshed: ${refreshError instanceof Error ? refreshError.message : 'please reload the dashboard to see the latest status.'}`,
      });
    }
  } catch (error) {
    setFeedback({ type: 'error', message: error instanceof Error ? error.message : `Unable to ${action} this item.` });
  } finally {
    setActionState(null);
    actionLock.current = false;
  }
}

export function AdminDashboard({
  data = {},
  admin = null,
  loading = false,
  error = null,
  verificationRequests,
  opportunityRequests,
  recentActivity,
  notifications,
  unreadNotificationCount,
  verificationLoading = loading,
  opportunityLoading = loading,
  activityLoading = loading,
  verificationError = null,
  opportunityError = null,
  activityError = null,
  onLoad,
  onLoadVerifications,
  onLoadOpportunities,
  onLoadActivity,
  onVerifyAlumni,
  onModerateOpportunity,
  onViewVerification,
  onViewOpportunity,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [actionState, setActionState] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [detail, setDetail] = useState(null);
  const actionLock = useRef(false);
  const navigate = useNavigate();
  const dashboardData = data || {};
  const stats = dashboardData.stats || {};
  const requests = Array.isArray(verificationRequests)
    ? verificationRequests
    : Array.isArray(dashboardData.verificationRequests) ? dashboardData.verificationRequests : [];
  const opportunities = Array.isArray(opportunityRequests)
    ? opportunityRequests
    : Array.isArray(dashboardData.opportunityRequests) ? dashboardData.opportunityRequests : [];
  const activity = Array.isArray(recentActivity)
    ? recentActivity
    : Array.isArray(dashboardData.recentActivity) ? dashboardData.recentActivity : [];
  const dashboardNotifications = Array.isArray(notifications)
    ? notifications
    : Array.isArray(dashboardData.notifications) ? dashboardData.notifications : [];
  const globalError = typeof error === 'string' ? error : error?.message;
  const sectionError = (specific, field) => specific ?? (
    error
      ? typeof error === 'object' ? error[field] || globalError || error : error
      : null
  );
  const resolvedVerificationError = sectionError(verificationError, 'verificationRequests');
  const resolvedOpportunityError = sectionError(opportunityError, 'opportunityRequests');
  const resolvedActivityError = sectionError(activityError, 'recentActivity');

  useEffect(() => {
    document.title = 'Admin Dashboard | AlumniNet';
    onLoad?.();
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, [onLoad]);

  function retryAll() {
    onLoad?.();
    onLoadVerifications?.();
    onLoadOpportunities?.();
    onLoadActivity?.();
  }

  async function handleAction(request, action, type) {
    const handler = type === 'verification' ? onVerifyAlumni : onModerateOpportunity;
    await runAdminAction({
      request,
      action,
      type,
      onAction: handler ? (id) => handler(id, action) : null,
      actionLock,
      setActionState,
      setFeedback,
      onLoad: type === 'verification' ? onLoadVerifications || onLoad : onLoadOpportunities || onLoad,
    });
  }

  return (
    <div className="student-dashboard admin-dashboard">
      <AdminSidebar activeItem="Dashboard" open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <AdminHeader admin={admin || dashboardData.admin} notifications={dashboardNotifications} unreadNotificationCount={unreadNotificationCount ?? dashboardData.unreadNotificationCount} onMenuOpen={() => setSidebarOpen(true)} />
        <div className="dashboard-content admin-dashboard-content">
          <section className="admin-welcome">
            <div><span className="dashboard-date">COLLEGE ADMINISTRATION</span><h1>Admin Dashboard</h1><p>Welcome back{(admin?.fullName || dashboardData.admin?.fullName) ? `, ${admin?.fullName || dashboardData.admin.fullName}` : ''}. Review activity and manage your college community.</p></div>
            <span className="admin-welcome-icon"><ShieldCheck size={24} /></span>
          </section>

          {error && <div className="dashboard-state dashboard-state-error admin-global-error" role="alert">
            <span>{globalError || 'Unable to load dashboard information.'}</span>
            <button type="button" className="admin-retry-button" onClick={retryAll}>Retry</button>
          </div>}
          {feedback && <div className={`admin-action-feedback is-${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>{feedback.message}</div>}

          <section className="dashboard-stats admin-dashboard-stats" aria-label="College platform statistics">
            {ADMIN_STATS.map((item) => <AdminStatCard key={item.key} item={item} stats={stats} loading={loading} />)}
          </section>

          <div className="admin-dashboard-grid">
            <div className="admin-dashboard-primary">
              <AdminReviewSection
                eyebrow="REVIEW AND VERIFY"
                title="Recent Alumni Verification Requests"
                to="/admin/alumni-verification"
                loading={verificationLoading}
                error={resolvedVerificationError}
                items={requests}
                empty="No pending alumni verification requests."
                type="verification"
                actionState={actionState}
                onAction={(request, action) => handleAction(request, action, 'verification')}
                onViewDetails={(request) => onViewVerification ? onViewVerification(request) : setDetail({ request, type: 'verification' })}
                onRetry={onLoadVerifications || onLoad}
              />
              <AdminReviewSection
                eyebrow="CONTENT MODERATION"
                title="Recent Job / Internship Posts"
                to="/admin/opportunities"
                loading={opportunityLoading}
                error={resolvedOpportunityError}
                items={opportunities}
                empty="No pending job or internship posts."
                type="opportunity"
                actionState={actionState}
                onAction={(request, action) => handleAction(request, action, 'opportunity')}
                onViewDetails={(request) => onViewOpportunity ? onViewOpportunity(request) : setDetail({ request, type: 'opportunity' })}
                onRetry={onLoadOpportunities || onLoad}
              />
            </div>
            <ActivitySection activity={activity} loading={activityLoading} error={resolvedActivityError} onRetry={onLoadActivity || onLoad} />
          </div>

          <AdminQuickActions />
          <footer className="dashboard-footer"><span>© AlumniNet</span><span>College community administration</span></footer>
        </div>
      </main>
      {detail && <AdminDetailsDialog request={detail.request} type={detail.type} onClose={() => setDetail(null)} />}
    </div>
  );
}
