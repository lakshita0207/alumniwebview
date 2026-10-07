import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, Bell, BriefcaseBusiness, Check, CircleCheck, Clock3, Eye,
  GraduationCap, Search, ShieldCheck, Trash2, UsersRound, X,
} from 'lucide-react';
import { AdminHeader, AdminSidebar, DataState } from './AdminDashboard.jsx';
import './admin-dashboard.css';
import './admin-management.css';

const CONFIG = {
  verification: { active: 'Alumni Verification', title: 'Alumni Verification', subtitle: 'Review alumni account requests and verify their alumni status.' },
  users: { active: 'User Management', title: 'User Management', subtitle: 'Review user accounts and manage access across the college community.' },
  opportunities: { active: 'Job & Internship Moderation', title: 'Job & Internship Moderation', subtitle: 'Review opportunities shared with the student community.' },
  analytics: { active: 'Analytics', title: 'Analytics', subtitle: 'Explore platform activity from data supplied by the administration service.' },
  notifications: { active: 'Notifications', title: 'Notifications', subtitle: 'Review platform alerts and keep important updates organized.' },
};
const STATUSES = ['PENDING', 'APPROVED', 'REJECTED'];
const ROLES = ['STUDENT', 'ALUMNI', 'ADMIN'];
const ACCOUNT_STATUSES = ['ACTIVE', 'INACTIVE', 'PENDING'];
const NOTIFICATION_TYPES = ['ALUMNI_VERIFICATION', 'OPPORTUNITY_SUBMITTED', 'USER_REGISTRATION', 'MENTORSHIP_ACTIVITY', 'SYSTEM'];

const list = (value) => Array.isArray(value) ? value : [];
const recordStatus = (item) => String(item.status || item.verificationStatus || item.accountStatus || '').toUpperCase();
const displayDate = (value) => {
  if (!value) return '';
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString();
};

function AdminPageFrame({ page, admin, notifications, unreadNotificationCount, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const config = CONFIG[page];
  useEffect(() => {
    document.title = `${config.title} | AlumniNet`;
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, [config.title]);
  return (
    <div className="student-dashboard admin-dashboard admin-management-page">
      <AdminSidebar activeItem={config.active} open={menuOpen} onClose={() => setMenuOpen(false)} />
      <main className="dashboard-main">
        <AdminHeader admin={admin} notifications={notifications} unreadNotificationCount={unreadNotificationCount} onMenuOpen={() => setMenuOpen(true)} />
        <div className="dashboard-content admin-dashboard-content">
          <section className="admin-welcome"><div><span className="dashboard-date">ADMINISTRATION</span><h1>{config.title}</h1><p>{config.subtitle}</p></div><span className="admin-welcome-icon"><ShieldCheck size={23} /></span></section>
          {children}
          <footer className="dashboard-footer"><span>© AlumniNet</span><span>College community administration</span></footer>
        </div>
      </main>
    </div>
  );
}

function Status({ value }) {
  if (!value) return null;
  return <span className={`admin-status-badge admin-status-${String(value).toLowerCase().replace(/[^a-z0-9-]/g, '-')}`}>{String(value).replaceAll('_', ' ')}</span>;
}

function FilterField({ label, children }) {
  return <label className="admin-filter-field"><span>{label}</span>{children}</label>;
}

function DetailsDialog({ record, title, fields, onClose }) {
  if (!record) return null;
  const entries = fields.map(([label, getter]) => [label, typeof getter === 'function' ? getter(record) : record[getter]])
    .filter(([, value]) => value !== undefined && value !== null && value !== '');
  return (
    <div className="admin-detail-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="admin-detail-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-details-title">
        <header className="admin-detail-header"><div><span>ADMIN REVIEW</span><h2 id="admin-details-title">{title}</h2></div><button type="button" className="admin-detail-close" onClick={onClose} aria-label="Close details"><X size={18} /></button></header>
        <dl className="admin-detail-fields">
          {entries.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{Array.isArray(value) ? value.join(', ') : String(value)}</dd></div>
          ))}
        </dl>
      </section>
    </div>
  );
}

function useAction() {
  const [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const lock = useRef(false);

  async function run({ record, action, callback, confirmMessage, afterSuccess }) {
    if (!record?.id || !callback || lock.current) return;
    lock.current = true;
    if (!window.confirm(confirmMessage)) {
      lock.current = false;
      return;
    }
    setBusy({ id: record.id, action });
    setFeedback(null);
    try {
      const result = await callback(record.id);
      if (result == null || result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || `Unable to ${action} this record.`);
      }
      const past = { approve: 'approved', reject: 'rejected', activate: 'activated', deactivate: 'deactivated' }[action] || action;
      setFeedback({ type: 'success', message: `Record ${past} successfully.` });
      try {
        await afterSuccess?.();
      } catch (refreshError) {
        setFeedback({ type: 'error', message: `Action completed, but the list could not refresh: ${refreshError instanceof Error ? refreshError.message : 'reload to see the latest data.'}` });
      }
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof Error ? error.message : `Unable to ${action} this record.` });
    } finally {
      setBusy(null);
      lock.current = false;
    }
  }
  return { busy, feedback, setFeedback, run };
}

function FilteredRecordsPage({
  page, records, loading = false, error = null, admin, notifications, unreadNotificationCount,
  onLoad, onSearch, onApprove, onReject, onActivate, onDeactivate, onLoadDetail, onViewDetails,
}) {
  const config = CONFIG[page];
  const isUsers = page === 'users';
  const isVerification = page === 'verification';
  const source = list(records);
  const [filters, setFilters] = useState({ search: '', status: isUsers ? '' : 'PENDING', role: '', sort: 'newest' });
  const [applied, setApplied] = useState(filters);
  const [tab, setTab] = useState('PENDING');
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const action = useAction();

  useEffect(() => { onLoad?.(); }, [onLoad]);
  const visible = useMemo(() => {
    const query = applied.search.trim().toLowerCase();
    return [...source].filter((item) => {
      const queryText = isUsers
        ? `${item.fullName || item.name || ''} ${item.email || ''}`
        : isVerification
          ? `${item.fullName || item.alumni?.fullName || ''} ${item.email || ''} ${item.company || ''} ${item.graduationYear || ''}`
          : `${item.title || ''} ${item.company || ''} ${item.role || ''} ${item.location || ''}`;
      const statusMatches = !applied.status || recordStatus(item) === applied.status;
      const roleMatches = !applied.role || String(item.role || '').toUpperCase() === applied.role;
      return (!query || queryText.toLowerCase().includes(query)) && statusMatches && roleMatches;
    }).sort((a, b) => {
      const left = new Date(a.registrationDate || a.requestDate || a.createdAt || 0).getTime();
      const right = new Date(b.registrationDate || b.requestDate || b.createdAt || 0).getTime();
      return applied.sort === 'oldest' ? left - right : right - left;
    });
  }, [source, applied, isUsers, isVerification]);

  function applyFilters(next = filters) {
    setFilters(next);
    setApplied(next);
    onSearch?.({ ...next, search: next.search.trim() });
  }
  function clearFilters() {
    const next = { search: '', status: isUsers ? '' : 'PENDING', role: '', sort: 'newest' };
    setFilters(next);
    setApplied(next);
    setTab('PENDING');
    onSearch?.(next);
  }
  function pickStatus(status) {
    setTab(status);
    const next = { ...filters, status };
    applyFilters(next);
  }

  async function viewDetails(item) {
    if (onViewDetails) {
      onViewDetails(item);
      return;
    }
    if (!onLoadDetail) {
      setDetail(item);
      return;
    }
    setDetailLoading(true);
    action.setFeedback(null);
    try {
      const result = await onLoadDetail(item.id);
      if (result == null || result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to load record details.');
      }
      setDetail(result?.data || result?.record || result);
    } catch (loadError) {
      action.setFeedback({ type: 'error', message: loadError instanceof Error ? loadError.message : 'Unable to load record details.' });
    } finally {
      setDetailLoading(false);
    }
  }

  const fields = isVerification ? [
    ['Name', (item) => item.fullName || item.alumni?.fullName], ['Email', 'email'],
    ['Graduation year', 'graduationYear'], ['Department', 'department'], ['Company', 'company'],
    ['Current job role', 'jobRole'], ['Location', 'location'],
    ['Verification status', (item) => item.status || item.verificationStatus],
    ['Request date', (item) => displayDate(item.requestDate || item.createdAt)],
  ] : isUsers ? [
    ['Full name', (item) => item.fullName || item.name], ['Email', 'email'], ['Role', 'role'],
    ['Registration date', (item) => displayDate(item.registrationDate || item.createdAt)],
    ['Account status', (item) => item.accountStatus || item.status], ['Verification status', 'verificationStatus'],
  ] : [
    ['Title', 'title'], ['Type', 'type'], ['Company', 'company'], ['Role', 'role'],
    ['Location', 'location'], ['Work mode', 'workMode'], ['Required skills', 'requiredSkills'],
    ['Experience', 'experience'], ['Description', 'description'], ['Application deadline', 'applicationDeadline'],
    ['External application URL', 'externalApplicationUrl'],
    ['Posted by alumni', (item) => item.postedBy?.fullName || item.alumni?.fullName || item.postedByName],
    ['Posted date', (item) => displayDate(item.postedDate || item.createdAt)], ['Status', 'status'],
  ];
  const empty = isUsers ? 'No users match the selected filters.' : `No ${applied.status.toLowerCase()} ${isVerification ? 'alumni verification requests' : 'opportunities'}.`;

  async function perform(item, verb) {
    const callback = isUsers
      ? verb === 'activate' ? onActivate : onDeactivate
      : verb === 'approve' ? onApprove : onReject;
    const subject = isUsers ? 'this user account' : isVerification ? 'this alumni verification request' : 'this opportunity post';
    await action.run({
      record: item,
      action: verb,
      callback,
      confirmMessage: `Are you sure you want to ${verb} ${subject}?`,
      afterSuccess: onLoad,
    });
  }

  return (
    <AdminPageFrame page={page} admin={admin} notifications={notifications} unreadNotificationCount={unreadNotificationCount}>
      {action.feedback && <div className={`admin-action-feedback is-${action.feedback.type}`} role={action.feedback.type === 'error' ? 'alert' : 'status'}>{action.feedback.message}</div>}
      <form className="admin-filters" onSubmit={(event) => { event.preventDefault(); applyFilters(); }}>
        <FilterField label={isUsers ? 'Search name or email' : isVerification ? 'Search name, email, company or year' : 'Search title, company or role'}>
          <span className="admin-search-input"><Search size={15} /><input value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} placeholder="Search records" /></span>
        </FilterField>
        {isUsers ? <>
          <FilterField label="Role"><select value={filters.role} onChange={(event) => setFilters((current) => ({ ...current, role: event.target.value }))}><option value="">All roles</option>{ROLES.map((role) => <option key={role} value={role}>{role}</option>)}</select></FilterField>
          <FilterField label="Account status"><select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}><option value="">All statuses</option>{ACCOUNT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}</select></FilterField>
        </> : <FilterField label="Verification status"><select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>{STATUSES.map((status) => <option key={status} value={status}>{status.charAt(0) + status.slice(1).toLowerCase()}</option>)}</select></FilterField>}
        <FilterField label="Sort by"><select value={filters.sort} onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value }))}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></FilterField>
        <div className="admin-filter-actions"><button className="admin-filter-submit" type="submit"><Search size={14} />Search</button><button className="admin-filter-reset" type="button" onClick={clearFilters}>Clear filters</button></div>
      </form>
      {!isUsers && <div className="admin-status-tabs" role="tablist" aria-label={`${config.title} status`}>{STATUSES.map((status) => <button type="button" role="tab" aria-selected={tab === status} className={tab === status ? 'is-active' : ''} key={status} onClick={() => pickStatus(status)}>{status.charAt(0) + status.slice(1).toLowerCase()}</button>)}</div>}
      <section className="dashboard-section admin-management-list">
        <div className="dashboard-section-title"><div><span>RECORDS</span><h2>{config.title}</h2></div><span className="admin-record-count">{loading ? 'Loading' : visible.length}</span></div>
        {error && onLoad && <button className="admin-retry-button admin-page-retry" type="button" onClick={() => onLoad()}>Retry</button>}
        <DataState loading={loading || detailLoading} error={error} empty={visible.length === 0 ? empty : null}>
          <div className="admin-management-records">
            {visible.map((item) => {
              const status = recordStatus(item);
              const processing = action.busy?.id === item.id ? action.busy.action : '';
              const pending = !status || status === 'PENDING';
              const name = isUsers ? item.fullName || item.name : isVerification ? item.fullName || item.alumni?.fullName : item.title;
              return (
                <article className="admin-management-card" key={item.id}>
                  <div className="admin-management-card-main">
                    <span className="admin-management-record-icon">{isUsers ? <UsersRound size={18} /> : isVerification ? <GraduationCap size={18} /> : <BriefcaseBusiness size={18} />}</span>
                    <div className="admin-management-copy">
                      <div className="admin-management-name-row"><h3>{name || (isUsers ? 'User account' : isVerification ? 'Alumni request' : 'Opportunity post')}</h3><Status value={status} /></div>
                      <div className="admin-management-meta">
                        {isUsers ? <>
                          {item.email && <span>{item.email}</span>}{item.role && <span>{item.role}</span>}
                          {(item.registrationDate || item.createdAt) && <span>Registered {displayDate(item.registrationDate || item.createdAt)}</span>}
                          {item.verificationStatus && <span>Verification: {item.verificationStatus}</span>}
                        </> : isVerification ? <>
                          {item.email && <span>{item.email}</span>}{item.graduationYear && <span>Graduation {item.graduationYear}</span>}
                          {item.department && <span>{item.department}</span>}{item.company && <span>{item.company}</span>}
                          {item.jobRole && <span>{item.jobRole}</span>}{item.location && <span>{item.location}</span>}
                          {(item.requestDate || item.createdAt) && <span>Requested {displayDate(item.requestDate || item.createdAt)}</span>}
                        </> : <>
                          {item.type && <span>{item.type}</span>}{item.company && <span>{item.company}</span>}
                          {item.role && <span>{item.role}</span>}{item.location && <span>{item.location}</span>}
                          {item.workMode && <span>{item.workMode}</span>}
                          {item.requiredSkills && <span>Skills: {Array.isArray(item.requiredSkills) ? item.requiredSkills.join(', ') : item.requiredSkills}</span>}
                          {item.experience && <span>Experience: {item.experience}</span>}
                          {item.applicationDeadline && <span>Deadline: {displayDate(item.applicationDeadline)}</span>}
                          {(item.postedBy?.fullName || item.alumni?.fullName || item.postedByName) && <span>Posted by {item.postedBy?.fullName || item.alumni?.fullName || item.postedByName}</span>}
                          {(item.postedDate || item.createdAt) && <span>Posted {displayDate(item.postedDate || item.createdAt)}</span>}
                        </>}
                      </div>
                    </div>
                  </div>
                  <div className="admin-management-card-actions">
                    <button type="button" className="admin-action-secondary" disabled={detailLoading} onClick={() => viewDetails(item)}><Eye size={14} />View Details</button>
                    {pending && !isUsers && <>
                      <button type="button" className="admin-action-approve" disabled={Boolean(action.busy) || !onApprove} onClick={() => perform(item, 'approve')}>{processing === 'approve' ? 'Approving...' : 'Approve'}</button>
                      <button type="button" className="admin-action-reject" disabled={Boolean(action.busy) || !onReject} onClick={() => perform(item, 'reject')}>{processing === 'reject' ? 'Rejecting...' : 'Reject'}</button>
                    </>}
                    {isUsers && status !== 'ACTIVE' && <button type="button" className="admin-action-approve" disabled={Boolean(action.busy) || !onActivate} onClick={() => perform(item, 'activate')}>{processing === 'activate' ? 'Activating...' : 'Activate'}</button>}
                    {isUsers && status === 'ACTIVE' && <button type="button" className="admin-action-reject" disabled={Boolean(action.busy) || !onDeactivate} onClick={() => perform(item, 'deactivate')}>{processing === 'deactivate' ? 'Deactivating...' : 'Deactivate'}</button>}
                  </div>
                </article>
              );
            })}
          </div>
        </DataState>
      </section>
      {detail && <DetailsDialog record={detail} title={config.title} fields={fields} onClose={() => setDetail(null)} />}
    </AdminPageFrame>
  );
}

export function AdminAlumniVerificationPage({ requests, verifications, data, ...props }) {
  return <FilteredRecordsPage page="verification" records={requests ?? verifications ?? data} {...props} />;
}
export function AdminUsersPage({ users, data, ...props }) {
  return <FilteredRecordsPage page="users" records={users ?? data} {...props} />;
}
export function AdminOpportunitiesPage({ opportunities, posts, data, ...props }) {
  return <FilteredRecordsPage page="opportunities" records={opportunities ?? posts ?? data} {...props} />;
}

function ChartPanel({ title, points }) {
  const entries = list(points).filter((point) => Number.isFinite(Number(point?.value)) && Number(point.value) >= 0);
  if (!entries.length) return <section className="dashboard-section admin-chart-panel"><div className="dashboard-section-title"><div><span>ANALYTICS</span><h2>{title}</h2></div></div><div className="dashboard-state">No chart data available.</div></section>;
  const width = Math.max(entries.length * 48, 280);
  const plotHeight = 112;
  const maxValue = Math.max(1, ...entries.map((point) => Number(point.value)));
  const barWidth = Math.min(24, 30 - Math.min(entries.length, 6));
  return (
    <section className="dashboard-section admin-chart-panel">
      <div className="dashboard-section-title"><div><span>ANALYTICS</span><h2>{title}</h2></div></div>
      <div className="admin-chart-scroll">
        <svg className="admin-bar-chart" role="img" aria-label={title} viewBox={`0 0 ${width} 164`}>
          {[0, 1, 2, 3].map((line) => <line key={line} x1="24" x2={width - 4} y1={11 + (plotHeight / 3) * line} y2={11 + (plotHeight / 3) * line} className="admin-chart-gridline" />)}
          {entries.map((point, index) => {
            const value = Number(point.value);
            const height = value / maxValue * plotHeight;
            const x = 34 + index * width / entries.length;
            return <g key={`${point.label || index}-${index}`}><rect className="admin-chart-bar" x={x} y={11 + plotHeight - height} width={barWidth} height={height} rx="4" /><text className="admin-chart-value" x={x + barWidth / 2} y={6 + plotHeight - height} textAnchor="middle">{value}</text><text className="admin-chart-label" x={x + barWidth / 2} y="151" textAnchor="middle">{point.label || ''}</text></g>;
          })}
        </svg>
      </div>
    </section>
  );
}

const ANALYTICS_STATS = [
  ['totalStudents', 'Total Students', UsersRound],
  ['totalAlumni', 'Total Alumni', GraduationCap],
  ['verifiedAlumni', 'Verified Alumni', ShieldCheck],
  ['pendingAlumniVerifications', 'Pending Alumni Verification', Clock3],
  ['totalMentorshipRequests', 'Total Mentorship Requests', UsersRound],
  ['acceptedMentorships', 'Accepted Mentorships', CircleCheck],
  ['totalOpportunities', 'Total Job / Internship Posts', BriefcaseBusiness],
  ['approvedOpportunities', 'Approved Opportunities', Check],
  ['totalGuidanceSessions', 'Total Guidance Sessions', Clock3],
];

export function AdminAnalyticsPage({
  summary = null, usersChart = [], mentorshipChart = [], opportunityChart = [],
  mentorshipStatusChart = [], verificationStatusChart = [], activityChart = [],
  admin, notifications = [], unreadNotificationCount, loading = false, error = null,
  onLoad, onFilter,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [filters, setFilters] = useState({ dateRange: '', month: '', year: '' });
  const navigate = useNavigate();
  const data = summary || {};
  const charts = data.charts || {};
  const chartSets = [
    ['Student vs Alumni Users', usersChart.length ? usersChart : charts.users],
    ['Mentorship Request Trends', mentorshipChart.length ? mentorshipChart : charts.mentorship],
    ['Job vs Internship Posts', opportunityChart.length ? opportunityChart : charts.opportunities],
    ['Mentorship Request Status', mentorshipStatusChart.length ? mentorshipStatusChart : charts.mentorshipStatus],
    ['Alumni Verification Status', verificationStatusChart.length ? verificationStatusChart : charts.verificationStatus],
    ['Monthly Platform Activity', activityChart.length ? activityChart : charts.activity],
  ];
  useEffect(() => {
    document.title = 'Analytics | AlumniNet';
    onLoad?.(filters);
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, [onLoad]);
  async function submit(event) {
    event.preventDefault();
    await onFilter?.(filters);
  }
  function clear() {
    const next = { dateRange: '', month: '', year: '' };
    setFilters(next);
    onFilter?.(next);
  }
  const errorMessage = typeof error === 'string' ? error : error?.message;

  return (
    <div className="student-dashboard admin-dashboard admin-management-page">
      <AdminSidebar activeItem="Analytics" open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <AdminHeader admin={admin} notifications={notifications} unreadNotificationCount={unreadNotificationCount} onMenuOpen={() => setSidebarOpen(true)} />
        <div className="dashboard-content admin-dashboard-content">
          <section className="admin-welcome"><div><span className="dashboard-date">PLATFORM INSIGHTS</span><h1>Analytics</h1><p>Explore platform activity and trends based on your reporting data.</p></div><span className="admin-welcome-icon"><GraduationCap size={23} /></span></section>
          {error && <div className="dashboard-state dashboard-state-error admin-global-error" role="alert"><span>{errorMessage || 'Unable to load analytics.'}</span><button type="button" className="admin-retry-button" onClick={() => onLoad?.(filters)} disabled={!onLoad}>Retry</button></div>}
          <form className="admin-filters admin-analytics-filters" onSubmit={submit}>
            <FilterField label="Date range"><select value={filters.dateRange} onChange={(event) => setFilters((current) => ({ ...current, dateRange: event.target.value }))}><option value="">All available data</option><option value="30d">Last 30 days</option><option value="90d">Last 90 days</option><option value="12m">Last 12 months</option></select></FilterField>
            <FilterField label="Month"><select value={filters.month} onChange={(event) => setFilters((current) => ({ ...current, month: event.target.value }))}><option value="">All months</option>{Array.from({ length: 12 }, (_, index) => <option value={String(index + 1).padStart(2, '0')} key={index}>{new Date(2000, index, 1).toLocaleString(undefined, { month: 'long' })}</option>)}</select></FilterField>
            <FilterField label="Year"><input type="number" min="1900" max="2200" value={filters.year} onChange={(event) => setFilters((current) => ({ ...current, year: event.target.value }))} placeholder="Year" /></FilterField>
            <div className="admin-filter-actions"><button className="admin-filter-submit" type="submit"><Search size={14} />Apply</button><button className="admin-filter-reset" type="button" onClick={clear}>Clear filters</button></div>
          </form>
          {loading ? <div className="dashboard-state admin-analytics-loading" role="status"><span className="dashboard-spinner" />Loading analytics...</div> : (
            <>
              <section className="dashboard-stats admin-analytics-stats" aria-label="Platform statistics">{ANALYTICS_STATS.map(([key, label, Icon]) => <article className="stat-card" key={key}><span className="stat-icon stat-icon-green"><Icon size={18} /></span><span className="stat-label">{label}</span><div className="stat-bottom"><strong>{data[key] ?? '—'}</strong></div></article>)}</section>
              <div className="admin-charts-grid">{chartSets.map(([title, points]) => <ChartPanel key={title} title={title} points={points} />)}</div>
            </>
          )}
          <footer className="dashboard-footer"><span>© AlumniNet</span><button type="button" className="alumni-profile-back-link" onClick={() => navigate('/admin/dashboard')}>Back to dashboard<ArrowRight size={14} /></button></footer>
        </div>
      </main>
    </div>
  );
}

function notificationRoute(notification) {
  const type = String(notification.type || notification.notificationType || '').toUpperCase();
  if (type.includes('VERIFICATION')) return '/admin/alumni-verification';
  if (type.includes('OPPORTUNITY') || type.includes('JOB') || type.includes('INTERNSHIP')) return '/admin/opportunities';
  if (type.includes('USER') || type.includes('REGISTRATION')) return '/admin/users';
  return '/admin/notifications';
}

export function AdminNotificationsPage({
  notifications = [], unreadCount, admin, loading = false, error = null,
  onLoad, onMarkAsRead, onMarkAllAsRead, onDelete, onOpenRelated,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('all');
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState({ type: '', search: '' });
  const [busy, setBusy] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const lock = useRef(false);
  const navigate = useNavigate();
  const entries = list(notifications);
  const unread = typeof unreadCount === 'number' ? unreadCount : entries.filter((item) => item.read === false || item.unread === true).length;
  const filtered = useMemo(() => entries.filter((item) => {
    const isUnread = item.read === false || item.unread === true;
    const type = String(item.type || item.notificationType || '').toUpperCase();
    const query = applied.search.trim().toLowerCase();
    return (activeTab !== 'unread' || isUnread) && (!applied.type || type === applied.type)
      && (!query || `${item.title || ''} ${item.message || ''} ${type}`.toLowerCase().includes(query));
  }), [entries, activeTab, applied]);
  useEffect(() => { document.title = 'Admin Notifications | AlumniNet'; onLoad?.(); return () => { document.title = 'AlumniNet | Your network, in motion'; }; }, [onLoad]);

  async function perform(id, action, callback) {
    if (!callback || !id || lock.current) return;
    lock.current = true;
    setBusy({ id, action });
    setFeedback(null);
    try {
      const result = await callback(id);
      if (result == null || result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Notification action failed.');
      }
      try { await onLoad?.(); } catch (refreshError) {
        setFeedback({ type: 'error', message: `Action completed, but notifications could not refresh: ${refreshError instanceof Error ? refreshError.message : 'reload the page to see the latest data.'}` });
      }
    } catch (actionError) {
      setFeedback({ type: 'error', message: actionError instanceof Error ? actionError.message : 'Notification action failed.' });
    } finally {
      setBusy(null);
      lock.current = false;
    }
  }
  function openRelated(notification) {
    if (onOpenRelated) onOpenRelated(notification);
    else {
      const relatedEntityId = notification.relatedEntityId || notification.relatedId;
      const destination = notificationRoute(notification);
      navigate(relatedEntityId
        ? `${destination}?id=${encodeURIComponent(relatedEntityId)}`
        : destination, { state: { relatedEntityId } });
    }
  }

  return (
    <div className="student-dashboard admin-dashboard admin-management-page">
      <AdminSidebar activeItem="Notifications" open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main"><AdminHeader admin={admin} notifications={entries} unreadNotificationCount={unread} onMenuOpen={() => setSidebarOpen(true)} />
        <div className="dashboard-content admin-dashboard-content">
          <section className="admin-welcome"><div><span className="dashboard-date">PLATFORM UPDATES</span><h1>Notifications</h1><p>Review important activity from across the AlumniNet community.</p></div><span className="admin-welcome-icon"><Bell size={22} /></span></section>
          {feedback && <div className={`admin-action-feedback is-${feedback.type}`} role="alert">{feedback.message}</div>}
          <div className="admin-notification-toolbar">
            <div className="admin-status-tabs" role="tablist" aria-label="Notification status">
              <button type="button" role="tab" aria-selected={activeTab === 'all'} className={activeTab === 'all' ? 'is-active' : ''} onClick={() => setActiveTab('all')}>All notifications</button>
              <button type="button" role="tab" aria-selected={activeTab === 'unread'} className={activeTab === 'unread' ? 'is-active' : ''} onClick={() => setActiveTab('unread')}>Unread{unread > 0 ? ` (${unread})` : ''}</button>
            </div>
            <button type="button" className="admin-action-secondary" disabled={!onMarkAllAsRead || unread === 0 || Boolean(busy)} onClick={() => perform('all', 'read-all', () => onMarkAllAsRead())}>Mark all as read</button>
          </div>
          <form className="admin-filters admin-notification-filters" onSubmit={(event) => { event.preventDefault(); setApplied({ type: typeFilter, search }); }}>
            <FilterField label="Search notifications"><span className="admin-search-input"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title or message" /></span></FilterField>
            <FilterField label="Notification type"><select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}><option value="">All types</option>{NOTIFICATION_TYPES.map((type) => <option key={type} value={type}>{type.replaceAll('_', ' ')}</option>)}</select></FilterField>
            <div className="admin-filter-actions"><button type="submit" className="admin-filter-submit"><Search size={14} />Search</button><button type="button" className="admin-filter-reset" onClick={() => { setSearch(''); setTypeFilter(''); setApplied({ type: '', search: '' }); }}>Clear filters</button></div>
          </form>
          <section className="dashboard-section admin-notifications-list">
            <div className="dashboard-section-title"><div><span>ADMIN INBOX</span><h2>{activeTab === 'unread' ? 'Unread Notifications' : 'All Notifications'}</h2></div><span className="admin-record-count">{loading ? 'Loading' : filtered.length}</span></div>
            {error && onLoad && <button type="button" className="admin-retry-button admin-page-retry" onClick={() => onLoad()}>Retry</button>}
            <DataState loading={loading} error={error} empty={!filtered.length ? 'No notifications yet.' : null}>
              <div className="admin-notification-list">{filtered.map((item) => {
                const isUnread = item.read === false || item.unread === true;
                const type = String(item.type || item.notificationType || '').toUpperCase();
                return (
                  <article className={`admin-notification-item${isUnread ? ' is-unread' : ''}`} key={item.id}>
                    <button type="button" className="admin-notification-open" onClick={() => openRelated(item)}>
                      <span className="admin-notification-icon"><Bell size={17} /></span>
                      <span className="admin-notification-content">
                        <span className="admin-notification-title">{item.title || type.replaceAll('_', ' ')}</span>
                        {item.message && <span className="admin-notification-message">{item.message}</span>}
                        <span className="admin-notification-meta">{type && <Status value={type} />}{item.relatedEntityId && <span>Reference: {item.relatedEntityId}</span>}{(item.createdAt || item.createdDate) && <time dateTime={item.createdAt || item.createdDate}>{displayDate(item.createdAt || item.createdDate)}</time>}</span>
                      </span>
                    </button>
                    <div className="admin-notification-actions">
                      {isUnread && <button type="button" className="admin-notification-action" disabled={!onMarkAsRead || Boolean(busy)} onClick={() => perform(item.id, 'read', onMarkAsRead)}>{busy?.id === item.id && busy.action === 'read' ? 'Marking...' : 'Mark as read'}</button>}
                      {onDelete && <button type="button" className="admin-notification-delete" disabled={Boolean(busy)} aria-label="Delete notification" onClick={() => { if (window.confirm('Delete this notification?')) perform(item.id, 'delete', onDelete); }}><Trash2 size={15} /></button>}
                    </div>
                  </article>
                );
              })}</div>
            </DataState>
          </section>
          <footer className="dashboard-footer"><span>© AlumniNet</span><span>College community administration</span></footer>
        </div>
      </main>
    </div>
  );
}
