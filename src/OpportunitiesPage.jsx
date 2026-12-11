import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BriefcaseBusiness,
  CalendarDays,
  ExternalLink,
  MapPin,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { Sidebar, TopHeader } from './StudentDashboard.jsx';
import './opportunities.css';

const EMPTY_OPPORTUNITIES = [];
const INITIAL_FILTERS = {
  type: '',
  title: '',
  company: '',
  role: '',
  skill: '',
  location: '',
  workMode: '',
  experienceLevel: '',
  postedDate: '',
};

function toQueryFilters(filters) {
  return Object.fromEntries(
    Object.entries(filters)
      .map(([key, value]) => [key, value.trim()])
      .filter(([, value]) => value),
  );
}

function OpportunityFilters({ filters, onChange, onSearch, onClear }) {
  function handleSubmit(event) {
    event.preventDefault();
    onSearch(toQueryFilters(filters));
  }

  return (
    <form className="opportunity-filters" role="search" onSubmit={handleSubmit}>
      <div className="opportunity-search-row">
        <label className="opportunity-search-input">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            name="title"
            value={filters.title}
            onChange={(event) => onChange('title', event.target.value)}
            placeholder="Search opportunities by title"
            aria-label="Search opportunities by title"
          />
        </label>
        <button className="dashboard-primary-button opportunity-search-button" type="submit">
          <Search size={15} />
          Search
        </button>
        <button className="opportunity-clear-button" type="button" onClick={onClear}>
          <X size={15} />
          Clear filters
        </button>
      </div>

      <div className="opportunity-filter-grid">
        <label className="opportunity-filter-field">
          <span>Opportunity type</span>
          <select value={filters.type} onChange={(event) => onChange('type', event.target.value)} name="type">
            <option value="">All types</option>
            <option value="Job">Job</option>
            <option value="Internship">Internship</option>
          </select>
        </label>
        <label className="opportunity-filter-field">
          <span>Job role</span>
          <input name="role" value={filters.role} onChange={(event) => onChange('role', event.target.value)} placeholder="Role or title" />
        </label>
        <label className="opportunity-filter-field">
          <span>Company</span>
          <input name="company" value={filters.company} onChange={(event) => onChange('company', event.target.value)} placeholder="Company name" />
        </label>
        <label className="opportunity-filter-field">
          <span>Skills</span>
          <input name="skill" value={filters.skill} onChange={(event) => onChange('skill', event.target.value)} placeholder="Skill or technology" />
        </label>
        <label className="opportunity-filter-field">
          <span>Location</span>
          <input name="location" value={filters.location} onChange={(event) => onChange('location', event.target.value)} placeholder="City or region" />
        </label>
        <label className="opportunity-filter-field">
          <span>Work mode</span>
          <select value={filters.workMode} onChange={(event) => onChange('workMode', event.target.value)} name="workMode">
            <option value="">All work modes</option>
            <option value="On-site">On-site</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Remote">Remote</option>
          </select>
        </label>
        <label className="opportunity-filter-field">
          <span>Experience level</span>
          <input name="experienceLevel" value={filters.experienceLevel} onChange={(event) => onChange('experienceLevel', event.target.value)} placeholder="Experience level" />
        </label>
        <label className="opportunity-filter-field">
          <span>Posted date</span>
          <input type="date" name="postedDate" value={filters.postedDate} onChange={(event) => onChange('postedDate', event.target.value)} />
        </label>
      </div>
    </form>
  );
}

function LoadingOrError({ loading, error, message, errorMessage = 'Unable to load opportunities. Please try again.', onRetry }) {
  if (loading) {
    return <div className="dashboard-state opportunity-state" role="status"><span className="dashboard-spinner" />{message}</div>;
  }
  if (error) {
    return <div className="dashboard-state dashboard-state-error opportunity-state" role="alert">
      <span>{typeof error === 'string' ? error : errorMessage}</span>
      {onRetry && <button type="button" className="opportunity-retry-button" onClick={onRetry}>Retry</button>}
    </div>;
  }
  return null;
}

function getApplicationUrl(opportunity) {
  const rawUrl = opportunity.applicationUrl || opportunity.externalApplicationUrl;
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

export function OpportunityCard({ opportunity, onApply }) {
  const applicationUrl = getApplicationUrl(opportunity);
  const skills = Array.isArray(opportunity.skills) ? opportunity.skills : [];
  const type = opportunity.type || opportunity.opportunityType || opportunity.employmentType;
  const postedDate = opportunity.postedDate || opportunity.postedAt;
  const referrer = opportunity.alumni || opportunity.postedBy;

  return (
    <article className="opportunity-card">
      <div className="opportunity-card-header">
        {opportunity.companyLogoUrl
          ? <img className="opportunity-company-logo" src={opportunity.companyLogoUrl} alt="" />
          : <span className="opportunity-company-logo opportunity-company-logo-placeholder" aria-hidden="true"><BriefcaseBusiness size={21} /></span>}
        <div className="opportunity-title-block">
          {opportunity.title && <h2>{opportunity.title}</h2>}
          {opportunity.company && <p>{opportunity.company}</p>}
        </div>
        {opportunity.verifiedReferral === true && <span className="opportunity-verified-badge">Verified Referral</span>}
      </div>
      <div className="opportunity-card-tags">
        {type && <span className="opportunity-tag">{type}</span>}
        {opportunity.workMode && <span className="opportunity-tag">{opportunity.workMode}</span>}
        {opportunity.experienceLevel && <span className="opportunity-tag">{opportunity.experienceLevel}</span>}
      </div>
      <div className="opportunity-card-meta">
        {opportunity.location && <span><MapPin size={14} />{opportunity.location}</span>}
        {postedDate && <span><CalendarDays size={14} />Posted {postedDate}</span>}
        {opportunity.applicationDeadline && <span><CalendarDays size={14} />Apply by {opportunity.applicationDeadline}</span>}
      </div>
      {skills.length > 0 && (
        <div className="opportunity-skills" aria-label="Required skills">
          {skills.map((skill) => <span key={skill}>{skill}</span>)}
        </div>
      )}
      {opportunity.description && <p className="opportunity-description">{opportunity.description}</p>}
      {referrer?.fullName && (
        <p className="opportunity-referrer">
          Shared by <Link to={referrer.id ? `/student/alumni/${encodeURIComponent(referrer.id)}` : '/student/find-alumni'}>{referrer.fullName}</Link>
        </p>
      )}
      <div className="opportunity-card-actions">
        <Link className="opportunity-detail-button" to={`/student/opportunities/${encodeURIComponent(opportunity.id)}`}>View Details</Link>
        {applicationUrl ? (
          <a
            className="dashboard-primary-button opportunity-apply-button"
            href={applicationUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => onApply?.(opportunity)}
          >
            Apply Now
            <ExternalLink size={14} />
          </a>
        ) : (
          <button className="dashboard-primary-button opportunity-apply-button" type="button" disabled title="Application link is not available">
            Apply Now
            <ExternalLink size={14} />
          </button>
        )}
      </div>
    </article>
  );
}

function OpportunityResults({ opportunities, loading, error, searched, onApply, onRetry }) {
  if (loading || error) {
    return <LoadingOrError loading={loading} error={error} message="Loading opportunities..." onRetry={onRetry} />;
  }

  if (!opportunities.length) {
    return (
      <div className="opportunity-empty-state">
        <span><BriefcaseBusiness size={23} /></span>
        <h2>{searched ? 'No opportunities match your filters.' : 'No opportunities available'}</h2>
        {searched && <p>Try adjusting your search filters or clearing them to see available opportunities.</p>}
      </div>
    );
  }

  return (
    <div className="opportunity-card-grid">
      {opportunities.map((opportunity) => (
        <OpportunityCard key={opportunity.id} opportunity={opportunity} onApply={onApply} />
      ))}
    </div>
  );
}

export function OpportunitiesPage({
  opportunities = EMPTY_OPPORTUNITIES,
  loading = false,
  error = null,
  onLoad,
  onSearch,
  onApply,
}) {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [loadedOpportunities, setLoadedOpportunities] = useState(null);
  const [initialLoading, setInitialLoading] = useState(Boolean(onLoad));
  const [loadError, setLoadError] = useState(null);
  const [searched, setSearched] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  useEffect(() => {
    document.title = 'Job & Internship Referrals | AlumniNet';
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, []);

  useEffect(() => {
    if (!onLoad) return undefined;
    let cancelled = false;
    setInitialLoading(true);
    setLoadError(null);
    Promise.resolve().then(() => onLoad()).then((result) => {
      if (!cancelled && Array.isArray(result)) setLoadedOpportunities(result);
    }).catch((loadFailure) => {
      if (!cancelled) setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load opportunities.');
    }).finally(() => {
      if (!cancelled) setInitialLoading(false);
    });
    return () => { cancelled = true; };
  }, [onLoad]);

  function updateFilter(name, value) {
    setFilters((current) => ({ ...current, [name]: value }));
  }

  async function searchOpportunities(query) {
    setSearched(Object.keys(query).length > 0);
    if (!onSearch) return;
    setSearchError(null);
    setSearching(true);
    try {
      const result = await onSearch(query);
      if (Array.isArray(result)) setLoadedOpportunities(result);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to search opportunities.');
      }
    } catch (searchFailure) {
      setSearchError(searchFailure instanceof Error ? searchFailure.message : 'Unable to search opportunities.');
    } finally {
      setSearching(false);
    }
  }

  function clearFilters() {
    setFilters(INITIAL_FILTERS);
    setSearched(false);
    searchOpportunities({});
  }

  async function retryResults() {
    setSearchError(null);
    setSearching(true);
    try {
      const result = onLoad ? await onLoad() : await onSearch?.(toQueryFilters(filters));
      if (Array.isArray(result)) setLoadedOpportunities(result);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to load opportunities.');
      }
    } catch (loadFailure) {
      setSearchError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load opportunities.');
    } finally {
      setSearching(false);
    }
  }

  const resolvedError = error || loadError || searchError;
  const isLoading = loading || initialLoading || searching;
  const displayedOpportunities = loadedOpportunities || opportunities;

  return (
    <div className="student-dashboard opportunities-page">
      <Sidebar open={sidebarOpen} activeItem="Job & Internship Referrals" onNavigate={() => setSidebarOpen(false)} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <TopHeader student={null} notifications={[]} unreadCount={null} search="" onSearchChange={() => {}} onMenuOpen={() => setSidebarOpen(true)} />
        <div className="dashboard-content">
          <header className="opportunities-heading">
            <div>
              <span className="dashboard-date">OPEN DOORS</span>
              <h1>Job &amp; Internship Referrals</h1>
              <p>Discover verified opportunities shared by alumni and build your career.</p>
            </div>
            <span className="opportunities-heading-icon" aria-hidden="true"><BriefcaseBusiness size={22} /></span>
          </header>
          <OpportunityFilters filters={filters} onChange={updateFilter} onSearch={searchOpportunities} onClear={clearFilters} />
          <section className="dashboard-section opportunities-results" aria-label="Opportunity results" aria-live="polite">
            <div className="dashboard-section-title">
              <div><span>ALUMNI-SHARED OPPORTUNITIES</span><h2>Available opportunities</h2></div>
              {!isLoading && !resolvedError && Array.isArray(displayedOpportunities) && displayedOpportunities.length > 0 && (
                <span className="opportunities-count">{displayedOpportunities.length} results</span>
              )}
            </div>
            <OpportunityResults
              opportunities={Array.isArray(displayedOpportunities) ? displayedOpportunities : EMPTY_OPPORTUNITIES}
              loading={isLoading}
              error={resolvedError}
              searched={searched}
              onApply={onApply}
              onRetry={onLoad || onSearch ? retryResults : null}
            />
          </section>
          <footer className="dashboard-footer"><span>© AlumniNet</span><span>Good people. Shared roots. A world of possibilities.</span></footer>
        </div>
      </main>
    </div>
  );
}

function OpportunityDetailState({ loading, error, notFound, onRetry }) {
  if (loading || error) {
    return (
      <LoadingOrError
        loading={loading}
        error={error}
        message="Loading opportunity details..."
        errorMessage="Unable to load opportunity details. Please try again."
        onRetry={onRetry}
      />
    );
  }
  if (!notFound) return null;
  return (
    <div className="dashboard-section opportunity-detail-empty" role="status">
      <span><BriefcaseBusiness size={23} /></span>
      <h1>Opportunity not found</h1>
      <Link to="/student/opportunities"><ArrowLeft size={15} />Back to opportunities</Link>
    </div>
  );
}

function OpportunityDetails({ opportunity, onApply }) {
  const referrer = opportunity.alumni || opportunity.postedBy;
  const applicationUrl = getApplicationUrl(opportunity);
  const skills = Array.isArray(opportunity.skills) ? opportunity.skills : [];

  return (
    <>
      <header className="opportunity-detail-header">
        {opportunity.companyLogoUrl
          ? <img className="opportunity-company-logo opportunity-detail-logo" src={opportunity.companyLogoUrl} alt="" />
          : <span className="opportunity-company-logo opportunity-company-logo-placeholder opportunity-detail-logo" aria-hidden="true"><BriefcaseBusiness size={24} /></span>}
        <div className="opportunity-detail-heading">
          {opportunity.title && <h1>{opportunity.title}</h1>}
          {opportunity.company && <p>{opportunity.company}</p>}
          {opportunity.verifiedReferral === true && <span className="opportunity-verified-badge">Verified Referral</span>}
        </div>
        {applicationUrl && (
          <a className="dashboard-primary-button opportunity-detail-apply" href={applicationUrl} target="_blank" rel="noreferrer" onClick={() => onApply?.(opportunity)}>
            Apply Now <ExternalLink size={14} />
          </a>
        )}
      </header>
      <div className="opportunity-detail-layout">
        <div className="opportunity-detail-main">
          {opportunity.description && (
            <section className="dashboard-section opportunity-detail-section">
              <h2>About this opportunity</h2>
              <p className="opportunity-full-description">{opportunity.description}</p>
            </section>
          )}
          {Array.isArray(opportunity.responsibilities) && opportunity.responsibilities.length > 0 && (
            <section className="dashboard-section opportunity-detail-section">
              <h2>Responsibilities</h2>
              <ul>{opportunity.responsibilities.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
          )}
          {Array.isArray(opportunity.eligibility) && opportunity.eligibility.length > 0 && (
            <section className="dashboard-section opportunity-detail-section">
              <h2>Eligibility</h2>
              <ul>{opportunity.eligibility.map((item) => <li key={item}>{item}</li>)}</ul>
            </section>
          )}
          {skills.length > 0 && (
            <section className="dashboard-section opportunity-detail-section">
              <h2>Required skills</h2>
              <div className="opportunity-skills">{skills.map((skill) => <span key={skill}>{skill}</span>)}</div>
            </section>
          )}
        </div>
        <aside className="opportunity-detail-aside">
          <section className="dashboard-section opportunity-detail-section">
            <h2>Opportunity details</h2>
            <dl className="opportunity-facts">
              {opportunity.role && <div><dt>Role</dt><dd>{opportunity.role}</dd></div>}
              {(opportunity.type || opportunity.opportunityType || opportunity.employmentType) && <div><dt>Type</dt><dd>{opportunity.type || opportunity.opportunityType || opportunity.employmentType}</dd></div>}
              {opportunity.location && <div><dt>Location</dt><dd>{opportunity.location}</dd></div>}
              {opportunity.workMode && <div><dt>Work mode</dt><dd>{opportunity.workMode}</dd></div>}
              {opportunity.experienceLevel && <div><dt>Experience</dt><dd>{opportunity.experienceLevel}</dd></div>}
              {opportunity.applicationDeadline && <div><dt>Application deadline</dt><dd>{opportunity.applicationDeadline}</dd></div>}
            </dl>
          </section>
          {referrer && (
            <section className="dashboard-section opportunity-detail-section">
              <h2>Alumni / referrer</h2>
              <div className="opportunity-detail-referrer">
                {referrer.avatarUrl
                  ? <img src={referrer.avatarUrl} alt="" />
                  : <span><UserRound size={19} /></span>}
                <div>
                  {referrer.fullName && <strong>{referrer.fullName}</strong>}
                  {(referrer.jobRole || referrer.company) && <small>{referrer.jobRole}{referrer.jobRole && referrer.company ? ' at ' : ''}{referrer.company}</small>}
                </div>
              </div>
              {referrer.id && <Link to={`/student/alumni/${encodeURIComponent(referrer.id)}`} className="opportunity-referrer-link">View alumni profile</Link>}
            </section>
          )}
        </aside>
      </div>
      {applicationUrl && (
        <a className="dashboard-primary-button opportunity-detail-mobile-apply" href={applicationUrl} target="_blank" rel="noreferrer" onClick={() => onApply?.(opportunity)}>
          Apply Now <ExternalLink size={14} />
        </a>
      )}
    </>
  );
}

export function OpportunityDetailPage({ opportunity = null, loading = false, error = null, onLoad, onApply }) {
  const { id } = useParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadedOpportunity, setLoadedOpportunity] = useState(null);
  const [detailLoading, setDetailLoading] = useState(Boolean(onLoad));
  const [detailLoadError, setDetailLoadError] = useState(null);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    document.title = 'Opportunity Details | AlumniNet';
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, []);

  useEffect(() => {
    if (!onLoad) return undefined;
    let cancelled = false;
    setDetailLoading(true);
    setDetailLoadError(null);
    Promise.resolve().then(() => onLoad(id)).then((result) => {
      if (!cancelled) setLoadedOpportunity(result?.opportunity || result?.data || result || null);
    }).catch((loadFailure) => {
      if (!cancelled) setDetailLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load opportunity details.');
    }).finally(() => {
      if (!cancelled) setDetailLoading(false);
    });
    return () => { cancelled = true; };
  }, [id, onLoad]);

  const suppliedOpportunity = opportunity && String(opportunity.id) === id ? opportunity : null;
  const detail = loadedOpportunity && String(loadedOpportunity.id) === id ? loadedOpportunity : suppliedOpportunity;
  const resolvedError = error || detailLoadError;

  async function retryDetail() {
    if (!onLoad || retrying) return;
    setRetrying(true);
    setDetailLoadError(null);
    try {
      const result = await onLoad(id);
      setLoadedOpportunity(result?.opportunity || result?.data || result || null);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to load opportunity details.');
      }
    } catch (loadFailure) {
      setDetailLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load opportunity details.');
    } finally {
      setRetrying(false);
    }
  }

  return (
    <div className="student-dashboard opportunities-page">
      <Sidebar open={sidebarOpen} activeItem="Job & Internship Referrals" onNavigate={() => setSidebarOpen(false)} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <TopHeader student={null} notifications={[]} unreadCount={null} search="" onSearchChange={() => {}} onMenuOpen={() => setSidebarOpen(true)} />
        <div className="dashboard-content">
          <Link className="opportunity-back-link" to="/student/opportunities"><ArrowLeft size={15} />Back to opportunities</Link>
          {!detail ? (
            <OpportunityDetailState loading={loading || detailLoading || retrying} error={resolvedError} notFound={!loading && !detailLoading && !retrying && !resolvedError} onRetry={onLoad ? retryDetail : null} />
          ) : (
            <OpportunityDetails opportunity={detail} onApply={onApply} />
          )}
          <footer className="dashboard-footer"><span>© AlumniNet</span><span>Good people. Shared roots. A world of possibilities.</span></footer>
        </div>
      </main>
    </div>
  );
}

export default OpportunitiesPage;
