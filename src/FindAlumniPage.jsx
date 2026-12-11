import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search, ShieldCheck, UserRound, UsersRound, X } from 'lucide-react';
import { Sidebar, TopHeader } from './StudentDashboard.jsx';
import './find-alumni.css';

const EMPTY_ALUMNI = [];
const INITIAL_FILTERS = {
  name: '',
  company: '',
  jobRole: '',
  skill: '',
  batch: '',
  location: '',
};

function toQueryFilters(filters) {
  return Object.fromEntries(
    Object.entries(filters)
      .map(([key, value]) => [key, value.trim()])
      .filter(([, value]) => value),
  );
}

function AlumniSearchFilters({ filters, onChange, onSearch, onClear, busy }) {
  const fields = [
    { name: 'name', label: 'Search by name', placeholder: 'Enter an alumni name' },
    { name: 'company', label: 'Company', placeholder: 'Company name' },
    { name: 'jobRole', label: 'Job role', placeholder: 'Role or title' },
    { name: 'skill', label: 'Skills', placeholder: 'Skill or technology' },
    { name: 'batch', label: 'Graduation batch / year', placeholder: 'Batch or year' },
    { name: 'location', label: 'Location', placeholder: 'City or region' },
  ];

  function handleSubmit(event) {
    event.preventDefault();
    onSearch(toQueryFilters(filters));
  }

  return (
    <form className="alumni-filters" role="search" onSubmit={handleSubmit}>
      <div className="alumni-filters-heading">
        <div>
          <span>REFINE YOUR SEARCH</span>
          <h2>Find the right connection</h2>
        </div>
        <button className="alumni-clear-button" type="button" onClick={onClear} disabled={busy}>
          <X size={15} />
          Clear filters
        </button>
      </div>
      <div className="alumni-filter-grid">
        {fields.map(({ name, label, placeholder }) => (
          <label className="alumni-filter-field" htmlFor={`alumni-filter-${name}`} key={name}>
            <span>{label}</span>
            <input
              id={`alumni-filter-${name}`}
              name={name}
              type="search"
              value={filters[name]}
              onChange={(event) => onChange(name, event.target.value)}
              placeholder={placeholder}
            />
          </label>
        ))}
      </div>
      <div className="alumni-filter-actions">
        <p>Search alumni by their experience, skills, graduation year, or location.</p>
        <button className="dashboard-primary-button alumni-search-button" type="submit" disabled={busy}>
          <Search size={16} />
          Search alumni
        </button>
      </div>
    </form>
  );
}

export function AlumniCard({ alumni, onRequestMentorship, onViewProfile }) {
  const profilePath = `/student/alumni/${encodeURIComponent(alumni.id)}`;
  const skills = Array.isArray(alumni.skills) ? alumni.skills : [];

  return (
    <article className="directory-alumni-card">
      <div className="directory-card-top">
        {alumni.avatarUrl
          ? <img className="directory-alumni-avatar" src={alumni.avatarUrl} alt="" />
          : <span className="directory-alumni-avatar directory-avatar-placeholder" aria-hidden="true"><UserRound size={24} /></span>}
        {alumni.verified === true && (
          <span className="directory-verification directory-verified">
            <ShieldCheck size={14} />
            Verified
          </span>
        )}
      </div>
      {alumni.fullName && <h3>{alumni.fullName}</h3>}
      {(alumni.jobRole || alumni.company) && (
        <p className="directory-alumni-role">
          {alumni.jobRole}
          {alumni.jobRole && alumni.company && <span> at </span>}
          {alumni.company}
        </p>
      )}
      <div className="directory-alumni-meta">
        {alumni.graduationYear && (
          <span><span className="directory-meta-label">Class</span>{alumni.graduationYear}</span>
        )}
        {alumni.location && <span><MapPin size={14} />{alumni.location}</span>}
      </div>
      {skills.length > 0 && (
        <div className="directory-skill-list">
          {skills.map((skill) => <span key={skill}>{skill}</span>)}
        </div>
      )}
      <div className="directory-card-actions">
        {onViewProfile
          ? <button className="profile-button" type="button" onClick={() => onViewProfile(alumni)}>View Profile</button>
          : <Link className="profile-button" to={profilePath}>View Profile</Link>}
        {onRequestMentorship
          ? <button className="connect-button" type="button" onClick={() => onRequestMentorship(alumni.id)}>Request Mentorship</button>
          : <Link className="connect-button" to={profilePath}>Request Mentorship</Link>}
      </div>
    </article>
  );
}

function AlumniResults({ alumni, loading, error, onRequestMentorship, onViewProfile, onRetry }) {
  return (
    <section className="dashboard-section directory-results" aria-labelledby="alumni-results-title">
      <div className="dashboard-section-title">
        <div>
          <span>YOUR ALUMNI NETWORK</span>
          <h2 id="alumni-results-title">Alumni results</h2>
        </div>
        {!loading && !error && alumni.length > 0 && (
          <span className="directory-result-count">{alumni.length} results</span>
        )}
      </div>
      {loading ? (
        <div className="dashboard-state" role="status">
          <span className="dashboard-spinner" />
          Loading alumni...
        </div>
      ) : error ? (
        <div className="dashboard-state dashboard-state-error" role="alert">
          <span>{typeof error === 'string' ? error : 'Unable to load alumni. Please try again.'}</span>
          {onRetry && <button type="button" className="alumni-retry-button" onClick={onRetry}>Retry</button>}
        </div>
      ) : alumni.length === 0 ? (
        <div className="directory-empty-state">
          <span><UsersRound size={23} /></span>
          <h3>No alumni found</h3>
          <p>Try changing your search filters or clearing them to see results.</p>
        </div>
      ) : (
        <div className="directory-alumni-grid">
          {alumni.map((person) => (
            <AlumniCard
              alumni={person}
              key={person.id}
              onRequestMentorship={onRequestMentorship}
              onViewProfile={onViewProfile}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export function FindAlumniPage({
  alumni = EMPTY_ALUMNI,
  loading = false,
  error = null,
  onLoad,
  onSearch,
  onRequestMentorship,
  onViewProfile,
}) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loadedAlumni, setLoadedAlumni] = useState(null);
  const [initialLoading, setInitialLoading] = useState(Boolean(onLoad));
  const [loadError, setLoadError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  useEffect(() => {
    document.title = 'Find Alumni | AlumniNet';
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, []);

  useEffect(() => {
    if (!onLoad) return undefined;
    let cancelled = false;
    setInitialLoading(true);
    setLoadError(null);
    Promise.resolve().then(() => onLoad()).then((result) => {
      if (!cancelled && Array.isArray(result)) setLoadedAlumni(result);
    }).catch((loadFailure) => {
      if (!cancelled) setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load alumni.');
    }).finally(() => {
      if (!cancelled) setInitialLoading(false);
    });
    return () => { cancelled = true; };
  }, [onLoad]);

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
    if (name === 'name') setHeaderSearch(value);
  }

  function clearFilters() {
    setFilters(INITIAL_FILTERS);
    setHeaderSearch('');
    runSearch({});
  }

  async function runSearch(query) {
    if (!onSearch || searching) return;
    setSearching(true);
    setSearchError(null);
    try {
      const result = await onSearch(query);
      if (Array.isArray(result)) setLoadedAlumni(result);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to search alumni.');
      }
    } catch (searchFailure) {
      setSearchError(searchFailure instanceof Error ? searchFailure.message : 'Unable to search alumni.');
    } finally {
      setSearching(false);
    }
  }

  function submitSearch(query) {
    setHeaderSearch(filters.name);
    runSearch(query);
  }

  async function retryResults() {
    if (onLoad) {
      setSearching(true);
      setSearchError(null);
      try {
        const result = await onLoad();
        if (Array.isArray(result)) setLoadedAlumni(result);
        if (result?.success === false || result?.ok === false || result?.error
          || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
          throw new Error(result?.message || result?.error || 'Unable to load alumni.');
        }
      } catch (loadFailure) {
        setSearchError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load alumni.');
      } finally {
        setSearching(false);
      }
    } else {
      await runSearch(toQueryFilters(filters));
    }
  }

  const alumniResults = Array.isArray(alumni) ? alumni : EMPTY_ALUMNI;
  const displayedAlumni = loadedAlumni || alumniResults;
  const resolvedError = error || loadError || searchError;
  const isLoading = loading || initialLoading || searching;

  return (
    <div className="student-dashboard find-alumni-page">
      <Sidebar
        open={sidebarOpen}
        activeItem="Find Alumni"
        onNavigate={() => setSidebarOpen(false)}
        onClose={() => setSidebarOpen(false)}
      />
      <main className="dashboard-main">
        <TopHeader
          student={null}
          notifications={[]}
          unreadCount={null}
          search={headerSearch}
          onSearchChange={(value) => updateFilter('name', value)}
          onMenuOpen={() => setSidebarOpen(true)}
        />
        <div className="dashboard-content">
          <header className="find-alumni-heading">
            <div>
              <span className="dashboard-date">GROW YOUR NETWORK</span>
              <h1>Find Alumni</h1>
              <p>Connect with alumni who choose to share their profiles and experience.</p>
            </div>
            <span className="find-alumni-heading-icon" aria-hidden="true"><UsersRound size={22} /></span>
          </header>
          <AlumniSearchFilters
            filters={filters}
            onChange={updateFilter}
            onSearch={submitSearch}
            onClear={clearFilters}
            busy={isLoading}
          />
          <AlumniResults
            alumni={displayedAlumni}
            loading={isLoading}
            error={resolvedError}
            onRequestMentorship={onRequestMentorship}
            onViewProfile={onViewProfile}
            onRetry={onLoad || onSearch ? retryResults : null}
          />
          <footer className="dashboard-footer">
            <span>© AlumniNet</span>
            <span>Good people. Shared roots. A world of possibilities.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default FindAlumniPage;
