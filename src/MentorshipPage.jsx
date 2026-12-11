import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  MessageCircle,
  UserRound,
  X,
} from 'lucide-react';
import { Sidebar, TopHeader } from './StudentDashboard.jsx';
import './mentorship.css';

const REQUEST_TABS = [
  { id: 'pending', label: 'Pending Requests', empty: 'No pending mentorship requests' },
  { id: 'accepted', label: 'Accepted', empty: 'No accepted mentorship requests' },
  { id: 'rejected', label: 'Rejected', empty: 'No rejected mentorship requests' },
  { id: 'completed', label: 'Completed', empty: 'No completed mentorship requests' },
];

function RequestState({ loading, error, empty, onRetry }) {
  if (loading) {
    return <div className="dashboard-state mentorship-state" role="status"><span className="dashboard-spinner" />Loading mentorship requests...</div>;
  }
  if (error) {
    return <div className="dashboard-state dashboard-state-error mentorship-state" role="alert">
      <span>{typeof error === 'string' ? error : 'Unable to load mentorship requests. Please try again.'}</span>
      {onRetry && <button type="button" className="mentorship-retry-button" onClick={onRetry}>Retry</button>}
    </div>;
  }
  if (empty) {
    return (
      <div className="mentorship-empty-state">
        <span><MessageCircle size={23} /></span>
        <h3>{empty}</h3>
        <p>Find an alumnus to learn from and send a mentorship request.</p>
        <Link to="/student/find-alumni">Find Alumni</Link>
      </div>
    );
  }
  return null;
}

export function MentorshipRequestCard({ request, onCancelRequest, onBookSession }) {
  const [canceling, setCanceling] = useState(false);
  const [actionError, setActionError] = useState('');
  const alumni = request.alumni || {};
  const status = String(request.status || '').toLowerCase();
  const alumniId = alumni.id || request.alumniId;
  const profilePath = alumniId
    ? `/student/alumni/${encodeURIComponent(alumniId)}`
    : '/student/find-alumni';
  const statusLabel = status ? `${status.charAt(0).toUpperCase()}${status.slice(1)}` : '';
  const requestMessage = request.message || request.requestMessage;
  const requestDate = request.requestDate || request.createdAt;

  async function cancelRequest() {
    if (!onCancelRequest || !request.id || canceling) return;
    setCanceling(true);
    setActionError('');
    try {
      const result = await onCancelRequest(request.id);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to cancel this request.');
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Unable to cancel this request.');
    } finally {
      setCanceling(false);
    }
  }

  return (
    <article className="mentorship-request-card">
      <div className="mentorship-request-main">
        {alumni.avatarUrl
          ? <img className="mentorship-avatar" src={alumni.avatarUrl} alt="" />
          : <span className="mentorship-avatar mentorship-avatar-placeholder" aria-hidden="true"><UserRound size={22} /></span>}
        <div className="mentorship-request-copy">
          <div className="mentorship-name-row">
            {alumni.fullName && <h3>{alumni.fullName}</h3>}
            {statusLabel && <span className={`mentorship-status mentorship-status-${status}`}>{statusLabel}</span>}
          </div>
          {(alumni.jobRole || alumni.company) && (
            <p className="mentorship-role">
              {alumni.jobRole}
              {alumni.jobRole && alumni.company && <span> at </span>}
              {alumni.company}
            </p>
          )}
          {requestDate && (
            <span className="mentorship-date"><CalendarDays size={13} />{requestDate}</span>
          )}
        </div>
      </div>
      {requestMessage && (
        <div className="mentorship-message">
          <span>Your message</span>
          <p>{requestMessage}</p>
        </div>
      )}
      <div className="mentorship-request-actions">
        <Link className="mentorship-secondary-button" to={profilePath}>View Profile</Link>
        {status === 'pending' && (
          <button
            className="mentorship-cancel-button"
            type="button"
            disabled={!onCancelRequest || canceling}
            onClick={cancelRequest}
            title={!onCancelRequest ? 'Request cancellation is not connected yet' : undefined}
          >
            <X size={14} />
            {canceling ? 'Canceling...' : 'Cancel Request'}
          </button>
        )}
        {status === 'accepted' && (
          onBookSession
            ? (
              <button className="dashboard-primary-button mentorship-book-button" type="button" onClick={() => onBookSession(request)}>
                <Clock3 size={14} />
                Book Guidance Session
              </button>
            )
            : (
              <Link className="dashboard-primary-button mentorship-book-button" to="/student/sessions">
                <Clock3 size={14} />
                Book Guidance Session
              </Link>
            )
        )}
      </div>
      {actionError && <p className="mentorship-action-error" role="alert">{actionError}</p>}
    </article>
  );
}

export function MentorshipPage({
  requests = [],
  loading = false,
  error = null,
  onLoad,
  onCancelRequest,
  onBookSession,
}) {
  const [activeTab, setActiveTab] = useState('pending');
  const [loadedRequests, setLoadedRequests] = useState(null);
  const [requestLoading, setRequestLoading] = useState(Boolean(onLoad));
  const [loadError, setLoadError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    document.title = 'Mentorship | AlumniNet';
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, []);

  useEffect(() => {
    if (!onLoad) return undefined;
    let cancelled = false;
    setRequestLoading(true);
    setLoadError(null);
    Promise.resolve().then(() => onLoad()).then((result) => {
      if (!cancelled && Array.isArray(result)) setLoadedRequests(result);
    }).catch((failure) => {
      if (!cancelled) setLoadError(failure instanceof Error ? failure.message : 'Unable to load mentorship requests.');
    }).finally(() => {
      if (!cancelled) setRequestLoading(false);
    });
    return () => { cancelled = true; };
  }, [onLoad]);

  const tab = REQUEST_TABS.find((item) => item.id === activeTab) || REQUEST_TABS[0];
  const visibleData = Array.isArray(loadedRequests) ? loadedRequests : requests;
  const isLoading = loading || requestLoading;
  const resolvedError = error || loadError;
  const visibleRequests = useMemo(
    () => (Array.isArray(visibleData) ? visibleData : []).filter(
      (request) => String(request.status || '').toLowerCase() === activeTab,
    ),
    [visibleData, activeTab],
  );

  async function reloadRequests() {
    if (!onLoad) return;
    setRequestLoading(true);
    setLoadError(null);
    try {
      const result = await onLoad();
      if (Array.isArray(result)) setLoadedRequests(result);
    } catch (failure) {
      setLoadError(failure instanceof Error ? failure.message : 'Unable to load mentorship requests.');
    } finally {
      setRequestLoading(false);
    }
  }

  async function cancelRequest(requestId) {
    if (!onCancelRequest) return null;
    const result = await onCancelRequest(requestId);
    setLoadedRequests((current) => Array.isArray(current)
      ? current.map((request) => request.id === requestId ? { ...request, status: 'cancelled' } : request)
      : current);
    await reloadRequests();
    return result;
  }

  return (
    <div className="student-dashboard mentorship-page">
      <Sidebar
        open={sidebarOpen}
        activeItem="Mentorship"
        onNavigate={() => setSidebarOpen(false)}
        onClose={() => setSidebarOpen(false)}
      />
      <main className="dashboard-main">
        <TopHeader
          student={null}
          notifications={[]}
          unreadCount={null}
          search=""
          onSearchChange={() => {}}
          onMenuOpen={() => setSidebarOpen(true)}
        />
        <div className="dashboard-content">
          <header className="mentorship-heading">
            <div>
              <span className="dashboard-date">YOUR GROWTH, SUPPORTED</span>
              <h1>Mentorship</h1>
              <p>Connect with alumni and get guidance for your career journey.</p>
            </div>
            <span className="mentorship-heading-icon" aria-hidden="true"><BriefcaseBusiness size={21} /></span>
          </header>

          <section className="dashboard-section mentorship-requests-section" aria-label="Mentorship requests">
            <div className="mentorship-tabs" role="tablist" aria-label="Mentorship request status">
              {REQUEST_TABS.map((item) => (
                <button
                  className={`mentorship-tab${activeTab === item.id ? ' mentorship-tab-active' : ''}`}
                  id={`mentorship-tab-${item.id}`}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === item.id}
                  aria-controls="mentorship-tab-panel"
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="mentorship-list-heading">
              <div>
                <span>YOUR CONVERSATIONS</span>
                <h2>{tab.label}</h2>
              </div>
              {!isLoading && !resolvedError && visibleRequests.length > 0 && (
                <span className="mentorship-count">{visibleRequests.length} {visibleRequests.length === 1 ? 'request' : 'requests'}</span>
              )}
            </div>
            <div id="mentorship-tab-panel" role="tabpanel" aria-labelledby={`mentorship-tab-${activeTab}`}>
              {isLoading || resolvedError || visibleRequests.length === 0 ? (
                <RequestState loading={isLoading} error={resolvedError} empty={visibleRequests.length === 0 ? tab.empty : null} onRetry={onLoad ? reloadRequests : null} />
              ) : (
                <div className="mentorship-request-list">
                  {visibleRequests.map((request) => (
                    <MentorshipRequestCard
                      request={request}
                      key={request.id}
                      onCancelRequest={cancelRequest}
                      onBookSession={onBookSession}
                    />
                  ))}
                </div>
              )}
            </div>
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

export default MentorshipPage;
