import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  Clock3,
  GraduationCap,
  MapPin,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { Sidebar, TopHeader } from './StudentDashboard.jsx';
import './sessions.css';

const EMPTY_SESSIONS = [];
const INITIAL_FILTERS = {
  alumniName: '',
  topic: '',
  skill: '',
  company: '',
  date: '',
  sessionType: '',
  availableOnly: false,
};

function toQueryFilters(filters) {
  const query = Object.fromEntries(
    Object.entries(filters)
      .filter(([key, value]) => key !== 'availableOnly' && typeof value === 'string')
      .map(([key, value]) => [key, value.trim()])
      .filter(([, value]) => value),
  );
  if (filters.availableOnly) query.availableOnly = 'true';
  return query;
}

function formatTimeRange(session) {
  const startTime = session.startTime;
  const endTime = session.endTime;
  if (startTime && endTime) return `${startTime} – ${endTime}`;
  return startTime || endTime || '';
}

function sessionIsAvailable(session) {
  return session.available === true
    || String(session.availabilityStatus || session.status || '').toLowerCase() === 'available';
}

function getBookingMode(session) {
  return session.mode || session.sessionMode || session.sessionType;
}

function SessionFilters({ filters, onChange, onSearch, onClear }) {
  function handleSubmit(event) {
    event.preventDefault();
    onSearch(toQueryFilters(filters));
  }

  return (
    <form className="sessions-filters" role="search" onSubmit={handleSubmit}>
      <div className="sessions-filter-heading">
        <div><span>FIND YOUR NEXT CONVERSATION</span><h2>Search guidance sessions</h2></div>
        <button className="sessions-clear-button" type="button" onClick={onClear}><X size={15} />Clear filters</button>
      </div>
      <div className="sessions-filter-grid">
        <label className="sessions-filter-field">
          <span>Alumni name</span>
          <input value={filters.alumniName} onChange={(event) => onChange('alumniName', event.target.value)} placeholder="Search by alumni name" />
        </label>
        <label className="sessions-filter-field">
          <span>Topic / area of guidance</span>
          <input value={filters.topic} onChange={(event) => onChange('topic', event.target.value)} placeholder="Career topic or area" />
        </label>
        <label className="sessions-filter-field">
          <span>Skills</span>
          <input value={filters.skill} onChange={(event) => onChange('skill', event.target.value)} placeholder="Skill or technology" />
        </label>
        <label className="sessions-filter-field">
          <span>Company</span>
          <input value={filters.company} onChange={(event) => onChange('company', event.target.value)} placeholder="Company name" />
        </label>
        <label className="sessions-filter-field">
          <span>Date</span>
          <input type="date" value={filters.date} onChange={(event) => onChange('date', event.target.value)} />
        </label>
        <label className="sessions-filter-field">
          <span>Session type</span>
          <input value={filters.sessionType} onChange={(event) => onChange('sessionType', event.target.value)} placeholder="Session type" />
        </label>
        <label className="sessions-available-filter">
          <input type="checkbox" checked={filters.availableOnly} onChange={(event) => onChange('availableOnly', event.target.checked)} />
          <span>Available sessions only</span>
        </label>
      </div>
      <div className="sessions-filter-actions">
        <p>Choose a session that matches your goals and availability.</p>
        <button className="dashboard-primary-button sessions-search-button" type="submit"><Search size={15} />Search sessions</button>
      </div>
    </form>
  );
}

export function SessionCard({ session, onBook, booking = false, onCancelBooking, onRefresh }) {
  const [canceling, setCanceling] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const alumni = session.alumni || {};
  const bookingStatus = session.bookingStatus || (booking ? session.status : '');
  const isAvailable = !booking && sessionIsAvailable(session);
  const timeRange = formatTimeRange(session);
  const date = session.date || session.sessionDate;
  const title = session.title || session.sessionTitle || session.topic;
  const sessionId = session.sessionId || session.id;
  const canCancel = booking && (session.canCancel === true || session.cancellationAllowed === true);

  async function cancelBooking() {
    const bookingId = session.bookingId || session.id;
    if (!onCancelBooking || !bookingId || canceling) return;
    setCanceling(true);
    setCancelError('');
    try {
      const result = await onCancelBooking(bookingId);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to cancel this booking.');
      }
      try {
        await onRefresh?.();
      } catch (refreshError) {
        setCancelError(`Booking canceled, but the list could not refresh: ${refreshError instanceof Error ? refreshError.message : 'reload to see the latest data.'}`);
      }
    } catch (error) {
      setCancelError(error instanceof Error ? error.message : 'Unable to cancel this booking.');
    } finally {
      setCanceling(false);
    }
  }

  return (
    <article className="guidance-session-card">
      <div className="guidance-session-top">
        {alumni.avatarUrl
          ? <img className="guidance-session-avatar" src={alumni.avatarUrl} alt="" />
          : <span className="guidance-session-avatar guidance-session-avatar-placeholder" aria-hidden="true"><UserRound size={21} /></span>}
        <div className="guidance-session-alumni">
          {alumni.fullName && <h3>{alumni.fullName}</h3>}
          {(alumni.jobRole || alumni.company) && (
            <p>{alumni.jobRole}{alumni.jobRole && alumni.company ? ' at ' : ''}{alumni.company}</p>
          )}
        </div>
        {bookingStatus && <span className={`guidance-session-status guidance-status-${String(bookingStatus).toLowerCase()}`}>{bookingStatus}</span>}
        {!booking && isAvailable && <span className="guidance-session-status guidance-status-available">Available</span>}
        {!booking && !isAvailable && (session.available === false || session.availabilityStatus || session.status) && (
          <span className="guidance-session-status guidance-status-booked">{session.availabilityStatus || session.status || 'Booked'}</span>
        )}
      </div>

      <div className="guidance-session-content">
        {title && <h2>{title}</h2>}
        {session.description && <p className="guidance-session-description">{session.description}</p>}
        <div className="guidance-session-meta">
          {date && <span><CalendarDays size={14} />{date}</span>}
          {timeRange && <span><Clock3 size={14} />{timeRange}</span>}
          {session.duration && <span><Clock3 size={14} />{session.duration}</span>}
          {getBookingMode(session) && <span><BriefcaseBusiness size={14} />{getBookingMode(session)}</span>}
          {alumni.company && <span><GraduationCap size={14} />{alumni.company}</span>}
          {alumni.location && <span><MapPin size={14} />{alumni.location}</span>}
        </div>
      </div>

      <div className="guidance-session-actions">
        {sessionId
          ? <Link className="guidance-session-secondary" to={`/student/sessions/${encodeURIComponent(sessionId)}`}>View Details</Link>
          : <button className="guidance-session-secondary" type="button" disabled>View Details</button>}
        {!booking && isAvailable && (
          <button className="dashboard-primary-button guidance-session-book" type="button" onClick={() => onBook?.(session)}>
            Book Session
          </button>
        )}
        {canCancel && (
          <button className="guidance-session-cancel" type="button" disabled={!onCancelBooking || canceling} onClick={cancelBooking}>
            {canceling ? 'Canceling...' : 'Cancel Booking'}
          </button>
        )}
      </div>
      {cancelError && <p className="session-cancel-error" role="alert">{cancelError}</p>}
    </article>
  );
}

function BookingDialog({ session, onClose, onConfirmBooking }) {
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const alumni = session.alumni || {};
  const title = session.title || session.sessionTitle || session.topic;
  const date = session.date || session.sessionDate;
  const time = formatTimeRange(session);
  const mode = getBookingMode(session);

  async function handleConfirm() {
    if (!onConfirmBooking) {
      setFeedback({ type: 'error', message: 'Booking is not connected yet.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const result = await onConfirmBooking(session.id || session.sessionId);
      const hasHttpStatus = typeof result?.status === 'number';
      const failedStatus = hasHttpStatus && (result.status < 200 || result.status >= 300);
      const confirmed = result?.success === true
        || result?.ok === true
        || (hasHttpStatus && !failedStatus);
      if (!confirmed || result?.error) {
        setFeedback({
          type: 'error',
          message: result?.message || result?.error || result?.code || 'Booking service did not confirm the request.',
          code: result?.code,
        });
      } else {
        setFeedback({
          type: 'success',
          message: result?.message || 'Booking confirmed.',
        });
      }
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : error?.code || 'Booking could not be completed.',
        code: error?.code,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="session-dialog-backdrop">
      <section className="session-booking-dialog" role="dialog" aria-modal="true" aria-labelledby="session-booking-title">
        <button className="session-dialog-close" type="button" aria-label="Close booking confirmation" onClick={onClose} disabled={submitting}><X size={18} /></button>
        {feedback?.type === 'success' ? (
          <div className="session-booking-feedback" role="status">
            <span className="session-feedback-success"><CalendarDays size={20} /></span>
            <h2 id="session-booking-title">Booking response</h2>
            <p>{feedback.message}</p>
            <div className="session-dialog-actions">
              <Link className="sessions-upcoming-link" to="/student/sessions" onClick={onClose}>View My Upcoming Sessions</Link>
              <button className="dashboard-primary-button" type="button" onClick={onClose}>Done</button>
            </div>
          </div>
        ) : (
          <>
            <span className="session-dialog-icon"><CalendarDays size={19} /></span>
            <h2 id="session-booking-title">Confirm session booking</h2>
            <p className="session-dialog-intro">Review the session details before confirming your booking.</p>
            <div className="session-confirmation-details">
              {alumni.fullName && <div><span>Alumni</span><strong>{alumni.fullName}</strong></div>}
              {title && <div><span>Session</span><strong>{title}</strong></div>}
              {date && <div><span>Date</span><strong>{date}</strong></div>}
              {time && <div><span>Time</span><strong>{time}</strong></div>}
              {mode && <div><span>Mode</span><strong>{mode}</strong></div>}
            </div>
            {feedback?.type === 'error' && (
              <p className="session-booking-error" role="alert" data-error-code={feedback.code || undefined}>{feedback.message}</p>
            )}
            <div className="session-dialog-actions">
              <button className="session-dialog-cancel" type="button" onClick={onClose} disabled={submitting}>Cancel</button>
              <button className="dashboard-primary-button" type="button" onClick={handleConfirm} disabled={submitting}>
                {submitting ? <><span className="session-button-spinner" />Booking...</> : 'Confirm Booking'}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function SessionsEmpty({ bookings, searched }) {
  const message = bookings
    ? 'You have no upcoming sessions.'
    : searched ? 'No guidance sessions match your filters.' : 'No guidance sessions available.';
  return (
    <div className="sessions-empty-state">
      <span><CalendarDays size={23} /></span>
      <h2>{message}</h2>
      {!bookings && <p>Try changing your search filters or clear them to view available sessions.</p>}
    </div>
  );
}

export function SessionsPage({
  sessions = EMPTY_SESSIONS,
  bookings = EMPTY_SESSIONS,
  loading = false,
  bookingsLoading = false,
  error = null,
  bookingsError = null,
  onSearch,
  onLoadBookings,
  onConfirmBooking,
  onCancelBooking,
}) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loadedSessions, setLoadedSessions] = useState(null);
  const [loadedBookings, setLoadedBookings] = useState(null);
  const [initialLoading, setInitialLoading] = useState(Boolean(onSearch));
  const [initialBookingsLoading, setInitialBookingsLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [activeTab, setActiveTab] = useState('available');
  const [selectedSession, setSelectedSession] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bookingLoadError, setBookingLoadError] = useState(null);
  const [searchLoadError, setSearchLoadError] = useState(null);
  const [searching, setSearching] = useState(false);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    document.title = 'Guidance Sessions | AlumniNet';
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, []);

  useEffect(() => {
    if (!onSearch) return undefined;
    let cancelled = false;
    setInitialLoading(true);
    setSearchLoadError(null);
    Promise.resolve().then(() => onSearch({})).then((result) => {
      if (!cancelled && Array.isArray(result)) setLoadedSessions(result);
    }).catch((failure) => {
      if (!cancelled) setSearchLoadError(failure instanceof Error ? failure.message : 'Unable to load guidance sessions.');
    }).finally(() => {
      if (!cancelled) setInitialLoading(false);
    });
    return () => { cancelled = true; };
  }, [onSearch]);

  useEffect(() => {
    if (activeTab !== 'upcoming' || !onLoadBookings) return undefined;
    let cancelled = false;
    setInitialBookingsLoading(true);
    setBookingLoadError(null);
    Promise.resolve().then(() => onLoadBookings()).then((result) => {
      if (!cancelled && Array.isArray(result)) setLoadedBookings(result);
    }).catch((loadFailure) => {
      if (!cancelled) setBookingLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load upcoming sessions.');
    }).finally(() => {
      if (!cancelled) setInitialBookingsLoading(false);
    });
    return () => { cancelled = true; };
  }, [activeTab, onLoadBookings]);

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
  }

  async function searchSessions(query) {
    setSearched(Object.keys(query).length > 0);
    if (!onSearch) return;
    setSearchLoadError(null);
    setSearching(true);
    try {
      const result = await onSearch(query);
      if (Array.isArray(result)) setLoadedSessions(result);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to search guidance sessions.');
      }
    } catch (searchFailure) {
      setSearchLoadError(searchFailure instanceof Error ? searchFailure.message : 'Unable to search guidance sessions.');
    } finally {
      setSearching(false);
    }
  }

  function clearFilters() {
    setFilters(INITIAL_FILTERS);
    setSearched(false);
    searchSessions({});
  }

  async function retryActiveList() {
    const callback = activeTab === 'available' ? onSearch : onLoadBookings;
    if (!callback || retrying) return;
    setRetrying(true);
    if (activeTab === 'available') setSearchLoadError(null);
    else setBookingLoadError(null);
    try {
      const result = activeTab === 'available'
        ? await onSearch(toQueryFilters(filters))
        : await onLoadBookings();
      if (Array.isArray(result)) {
        if (activeTab === 'available') setLoadedSessions(result);
        else setLoadedBookings(result);
      }
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to load sessions.');
      }
    } catch (loadFailure) {
      const message = loadFailure instanceof Error ? loadFailure.message : 'Unable to load sessions.';
      if (activeTab === 'available') setSearchLoadError(message);
      else setBookingLoadError(message);
    } finally {
      setRetrying(false);
    }
  }

  async function reloadBookings() {
    if (!onLoadBookings) return [];
    setBookingLoadError(null);
    const result = await onLoadBookings();
    if (Array.isArray(result)) setLoadedBookings(result);
    return result;
  }

  async function confirmBooking(sessionId) {
    if (!onConfirmBooking) return null;
    const result = await onConfirmBooking(sessionId);
    setLoadedSessions((current) => Array.isArray(current)
      ? current.filter((session) => session.id !== sessionId)
      : current);
    return result;
  }

  async function cancelBooking(bookingId) {
    if (!onCancelBooking) return null;
    return onCancelBooking(bookingId);
  }

  const activeError = activeTab === 'available' ? error || searchLoadError : bookingsError || bookingLoadError;
  const activeLoading = retrying || searching || (activeTab === 'available'
    ? loading || initialLoading
    : bookingsLoading || initialBookingsLoading);
  const activeItems = activeTab === 'available'
    ? loadedSessions || sessions
    : loadedBookings || bookings;
  const safeItems = Array.isArray(activeItems) ? activeItems : EMPTY_SESSIONS;

  return (
    <div className="student-dashboard sessions-page">
      <Sidebar open={sidebarOpen} activeItem="Guidance Sessions" onNavigate={() => setSidebarOpen(false)} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <TopHeader student={null} notifications={[]} unreadCount={null} search="" onSearchChange={() => {}} onMenuOpen={() => setSidebarOpen(true)} />
        <div className="dashboard-content">
          <header className="sessions-heading">
            <div>
              <span className="dashboard-date">MAKE TIME TO CONNECT</span>
              <h1>Guidance Sessions</h1>
              <p>Book one-to-one guidance sessions with experienced alumni.</p>
            </div>
            <span className="sessions-heading-icon" aria-hidden="true"><CalendarDays size={22} /></span>
          </header>

          <section className="dashboard-section sessions-list-section">
            <div className="sessions-tabs" role="tablist" aria-label="Session lists">
              <button className={`sessions-tab${activeTab === 'available' ? ' sessions-tab-active' : ''}`} type="button" role="tab" aria-selected={activeTab === 'available'} aria-controls="sessions-panel" onClick={() => setActiveTab('available')}>Available Sessions</button>
              <button className={`sessions-tab${activeTab === 'upcoming' ? ' sessions-tab-active' : ''}`} type="button" role="tab" aria-selected={activeTab === 'upcoming'} aria-controls="sessions-panel" onClick={() => setActiveTab('upcoming')}>My Upcoming Sessions</button>
            </div>
            {activeTab === 'available' && (
              <SessionFilters filters={filters} onChange={updateFilter} onSearch={searchSessions} onClear={clearFilters} />
            )}
            <div className="sessions-list-heading">
              <div><span>{activeTab === 'available' ? 'LEARN FROM ALUMNI' : 'YOUR BOOKINGS'}</span><h2>{activeTab === 'available' ? 'Available sessions' : 'My Upcoming Sessions'}</h2></div>
              {!activeLoading && !activeError && safeItems.length > 0 && <span>{safeItems.length} sessions</span>}
            </div>
            <div id="sessions-panel" role="tabpanel">
              {activeLoading ? (
                <div className="dashboard-state sessions-state" role="status"><span className="dashboard-spinner" />Loading {activeTab === 'available' ? 'guidance sessions' : 'upcoming sessions'}...</div>
              ) : activeError ? (
                <div className="dashboard-state dashboard-state-error sessions-state" role="alert">
                  <span>{typeof activeError === 'string' ? activeError : `Unable to load ${activeTab === 'available' ? 'guidance sessions' : 'upcoming sessions'}. Please try again.`}</span>
                  {(activeTab === 'available' ? onSearch : onLoadBookings) && <button type="button" className="sessions-retry-button" onClick={retryActiveList}>Retry</button>}
                </div>
              ) : safeItems.length === 0 ? (
                <SessionsEmpty bookings={activeTab === 'upcoming'} searched={searched} />
              ) : (
                <div className="guidance-session-list">
                  {safeItems.map((item) => (
                    <SessionCard
                      key={item.id || item.bookingId}
                      session={activeTab === 'upcoming' && item.session ? { ...item.session, bookingId: item.bookingId || item.id, bookingStatus: item.status, canCancel: item.canCancel, cancellationAllowed: item.cancellationAllowed } : item}
                      booking={activeTab === 'upcoming'}
                      onBook={setSelectedSession}
                      onCancelBooking={cancelBooking}
                      onRefresh={reloadBookings}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>
          {selectedSession && (
            <BookingDialog session={selectedSession} onClose={() => setSelectedSession(null)} onConfirmBooking={confirmBooking} />
          )}
          <footer className="dashboard-footer"><span>© AlumniNet</span><span>Good people. Shared roots. A world of possibilities.</span></footer>
        </div>
      </main>
    </div>
  );
}

function SessionDetailState({ loading, error, onRetry }) {
  if (loading) return <div className="dashboard-section session-detail-state" role="status"><span className="dashboard-spinner" />Loading session details...</div>;
  if (error) return <div className="dashboard-section dashboard-state-error session-detail-state" role="alert">
    <span>{typeof error === 'string' ? error : 'Unable to load this session. Please try again.'}</span>
    {onRetry && <button type="button" className="sessions-retry-button" onClick={onRetry}>Retry</button>}
  </div>;
  return (
    <div className="dashboard-section session-detail-state">
      <span className="sessions-empty-icon"><CalendarDays size={22} /></span>
      <h1>Session not found</h1>
      <Link to="/student/sessions"><ArrowLeft size={15} />Back to Guidance Sessions</Link>
    </div>
  );
}

function SessionDetails({ session, onBook }) {
  const alumni = session.alumni || {};
  const title = session.title || session.sessionTitle || session.topic;
  const time = formatTimeRange(session);
  const isAvailable = sessionIsAvailable(session);
  const details = [
    ['Date', session.date || session.sessionDate],
    ['Time', time],
    ['Duration', session.duration],
    ['Session mode', getBookingMode(session)],
    ['Booking status', session.bookingStatus || session.status || (isAvailable ? 'Available' : '')],
  ].filter(([, value]) => value);

  return (
    <>
      <header className="session-detail-header">
        {alumni.avatarUrl
          ? <img className="session-detail-avatar" src={alumni.avatarUrl} alt="" />
          : <span className="session-detail-avatar session-detail-avatar-placeholder" aria-hidden="true"><UserRound size={25} /></span>}
        <div className="session-detail-identity">
          {title && <h1>{title}</h1>}
          {alumni.fullName && <p>{alumni.fullName}{alumni.jobRole ? ` · ${alumni.jobRole}` : ''}{alumni.company ? ` at ${alumni.company}` : ''}</p>}
        </div>
        {isAvailable && <button className="dashboard-primary-button session-detail-book" type="button" onClick={() => onBook(session)}>Book Session</button>}
      </header>
      <div className="session-detail-layout">
        <div className="session-detail-main">
          {session.description && <section className="dashboard-section session-detail-section"><h2>About this session</h2><p>{session.description}</p></section>}
          {session.topic && session.topic !== title && <section className="dashboard-section session-detail-section"><h2>Topic</h2><p>{session.topic}</p></section>}
          {session.eligibility && <section className="dashboard-section session-detail-section"><h2>Eligibility / details</h2><p>{session.eligibility}</p></section>}
          {session.details && <section className="dashboard-section session-detail-section"><h2>Additional details</h2><p>{session.details}</p></section>}
        </div>
        <aside className="session-detail-aside">
          <section className="dashboard-section session-detail-section">
            <h2>Session information</h2>
            <dl className="session-detail-facts">{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          </section>
          {alumni.fullName && (
            <section className="dashboard-section session-detail-section">
              <h2>Guidance from</h2>
              <div className="session-detail-alumni">
                {alumni.avatarUrl ? <img src={alumni.avatarUrl} alt="" /> : <span><UserRound size={18} /></span>}
                <div><strong>{alumni.fullName}</strong>{(alumni.jobRole || alumni.company) && <small>{alumni.jobRole}{alumni.jobRole && alumni.company ? ' at ' : ''}{alumni.company}</small>}</div>
              </div>
              {alumni.id && <Link className="session-detail-profile-link" to={`/student/alumni/${encodeURIComponent(alumni.id)}`}>View alumni profile</Link>}
            </section>
          )}
        </aside>
      </div>
      {isAvailable && <button className="dashboard-primary-button session-detail-mobile-book" type="button" onClick={() => onBook(session)}>Book Session</button>}
    </>
  );
}

export function SessionDetailPage({ session = null, loading = false, error = null, onLoad, onConfirmBooking }) {
  const { id } = useParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);
  const [loadedSession, setLoadedSession] = useState(null);
  const [detailLoading, setDetailLoading] = useState(Boolean(onLoad));
  const [detailLoadError, setDetailLoadError] = useState(null);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    document.title = 'Session Details | AlumniNet';
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, []);

  useEffect(() => {
    if (!onLoad) return undefined;
    let cancelled = false;
    setDetailLoading(true);
    setDetailLoadError(null);
    Promise.resolve().then(() => onLoad(id)).then((result) => {
      if (!cancelled) setLoadedSession(result?.session || result?.data || result || null);
    }).catch((loadFailure) => {
      if (!cancelled) setDetailLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load this session.');
    }).finally(() => {
      if (!cancelled) setDetailLoading(false);
    });
    return () => { cancelled = true; };
  }, [id, onLoad]);

  const suppliedSession = session && String(session.id) === id ? session : null;
  const detail = loadedSession && String(loadedSession.id) === id ? loadedSession : suppliedSession;
  const resolvedError = error || detailLoadError;

  async function retryDetail() {
    if (!onLoad || retrying) return;
    setRetrying(true);
    setDetailLoadError(null);
    try {
      const result = await onLoad(id);
      setLoadedSession(result?.session || result?.data || result || null);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to load this session.');
      }
    } catch (loadFailure) {
      setDetailLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load this session.');
    } finally {
      setRetrying(false);
    }
  }

  async function confirmSessionBooking(sessionId) {
    if (!onConfirmBooking) return null;
    const result = await onConfirmBooking(sessionId);
    setLoadedSession((current) => current && current.id === sessionId
      ? { ...current, available: false, status: 'booked' }
      : current);
    return result;
  }

  return (
    <div className="student-dashboard sessions-page">
      <Sidebar open={sidebarOpen} activeItem="Guidance Sessions" onNavigate={() => setSidebarOpen(false)} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <TopHeader student={null} notifications={[]} unreadCount={null} search="" onSearchChange={() => {}} onMenuOpen={() => setSidebarOpen(true)} />
        <div className="dashboard-content">
          <Link className="session-back-link" to="/student/sessions"><ArrowLeft size={15} />Back to Guidance Sessions</Link>
          {!detail ? <SessionDetailState loading={loading || detailLoading || retrying} error={resolvedError} onRetry={onLoad ? retryDetail : null} /> : <SessionDetails session={detail} onBook={setSelectedSession} />}
          {selectedSession && <BookingDialog session={selectedSession} onClose={() => setSelectedSession(null)} onConfirmBooking={confirmSessionBooking} />}
          <footer className="dashboard-footer"><span>© AlumniNet</span><span>Good people. Shared roots. A world of possibilities.</span></footer>
        </div>
      </main>
    </div>
  );
}

export default SessionsPage;
