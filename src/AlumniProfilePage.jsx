import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BriefcaseBusiness,
  Check,
  ExternalLink,
  GraduationCap,
  Linkedin,
  MapPin,
  MessageCircle,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { Sidebar, TopHeader } from './StudentDashboard.jsx';
import './alumni-profile.css';

function MentorshipRequestDialog({ alumni, alumniId, onClose, onSubmitRequest }) {
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const requestMessage = message.trim();
    if (!requestMessage) {
      setSubmitError('Please enter a message before sending your request.');
      return;
    }
    if (!onSubmitRequest) {
      setSubmitError('Mentorship requests are not connected yet.');
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await onSubmitRequest({ alumniId, message: requestMessage });
      const confirmed = result?.success === true
        || result?.ok === true
        || (typeof result?.status === 'number' && result.status >= 200 && result.status < 300);
      if (!confirmed || result?.error) {
        throw new Error(result?.message || result?.error || 'The request service did not confirm submission.');
      }
      setSubmitted(true);
      setSubmitSuccess(typeof result?.message === 'string' ? result.message : 'Your mentorship request was sent.');
    } catch (requestError) {
      setSubmitError(requestError instanceof Error ? requestError.message : 'Unable to send the mentorship request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="alumni-mentorship-dialog-backdrop">
      <section className="alumni-mentorship-dialog" role="dialog" aria-modal="true" aria-labelledby="mentorship-dialog-title">
        <button className="alumni-mentorship-dialog-close" type="button" onClick={onClose} aria-label="Close request dialog" disabled={submitting}>
          <X size={18} />
        </button>
        {submitted ? (
          <div className="alumni-mentorship-feedback" role="status">
            <span className="alumni-mentorship-feedback-icon"><Check size={20} /></span>
            <h2 id="mentorship-dialog-title">Request submitted</h2>
            <p>{submitSuccess}</p>
            <div className="alumni-mentorship-success-actions">
              <Link className="alumni-mentorship-cancel" to="/student/mentorship" onClick={onClose}>View Mentorship Requests</Link>
              <button className="dashboard-primary-button" type="button" onClick={onClose}>Done</button>
            </div>
          </div>
        ) : (
          <>
            <span className="alumni-mentorship-dialog-icon"><MessageCircle size={19} /></span>
            <h2 id="mentorship-dialog-title">Request mentorship</h2>
            <p className="alumni-mentorship-dialog-intro">Introduce yourself and share the guidance you are looking for.</p>
            <div className="alumni-mentorship-recipient">
              {alumni.avatarUrl
                ? <img src={alumni.avatarUrl} alt="" />
                : <span aria-hidden="true"><UserRound size={19} /></span>}
              <div>
                <strong>{alumni.fullName}</strong>
                {(alumni.jobRole || alumni.company) && (
                  <small>{alumni.jobRole}{alumni.jobRole && alumni.company ? ' at ' : ''}{alumni.company}</small>
                )}
              </div>
            </div>
            <form onSubmit={handleSubmit}>
              <label htmlFor="mentorship-request-message">Your message</label>
              <textarea
                id="mentorship-request-message"
                value={message}
                onChange={(event) => { setMessage(event.target.value); setSubmitError(''); }}
                placeholder="Tell the alumni what you would like guidance with..."
                rows={5}
                aria-required="true"
                maxLength={2000}
                aria-describedby={submitError ? 'mentorship-request-error' : undefined}
              />
              {submitError && <p className="alumni-mentorship-form-error" id="mentorship-request-error" role="alert">{submitError}</p>}
              <div className="alumni-mentorship-dialog-actions">
                <button className="alumni-mentorship-cancel" type="button" onClick={onClose} disabled={submitting}>Cancel</button>
                <button className="dashboard-primary-button" type="submit" disabled={submitting}>
                  {submitting ? <><span className="alumni-mentorship-button-spinner" />Sending...</> : 'Send Request'}
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

function ProfileState({ loading, error, notFound, onRetry }) {
  if (loading) {
    return (
      <div className="dashboard-section alumni-profile-state" role="status">
        <span className="dashboard-spinner" />
        Loading alumni profile...
      </div>
    );
  }
  if (error) {
    return (
      <div className="dashboard-section alumni-profile-state alumni-profile-error" role="alert">
        <span>{typeof error === 'string' ? error : 'Unable to load this alumni profile. Please try again.'}</span>
        {onRetry && <button type="button" className="alumni-profile-retry" onClick={onRetry}>Retry</button>}
      </div>
    );
  }
  if (notFound) {
    return (
      <div className="dashboard-section alumni-profile-state alumni-profile-not-found" role="status">
        <span className="alumni-profile-empty-icon"><UserRound size={23} /></span>
        <h1>Alumni profile not found</h1>
        <p>This profile may no longer be available.</p>
        <Link className="dashboard-primary-button" to="/student/find-alumni">
          <ArrowLeft size={15} />
          Back to Find Alumni
        </Link>
      </div>
    );
  }
  return null;
}

function ProfileSection({ title, icon: Icon, children, className = '' }) {
  return (
    <section className={`dashboard-section alumni-profile-section ${className}`} aria-label={title}>
      <div className="alumni-profile-section-heading">
        <span><Icon size={17} /></span>
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

function ProfessionalLinks({ linkedin, portfolio, links }) {
  const professionalLinks = [
    linkedin && { label: 'LinkedIn', href: linkedin, icon: Linkedin },
    portfolio && { label: 'Portfolio', href: portfolio, icon: ExternalLink },
    ...(Array.isArray(links) ? links.filter((item) => item?.url && item?.label) : [])
      .map((item) => ({ label: item.label, href: item.url, icon: ExternalLink })),
  ].filter(Boolean);

  if (!professionalLinks.length) return null;

  return (
    <ProfileSection title="Professional links" icon={ExternalLink}>
      <div className="alumni-profile-links">
        {professionalLinks.map(({ label, href, icon: Icon }) => (
          <a href={href} key={`${label}-${href}`} target="_blank" rel="noreferrer">
            <Icon size={16} />
            {label}
            <ExternalLink size={13} />
          </a>
        ))}
      </div>
    </ProfileSection>
  );
}

export function AlumniProfilePage({
  alumni = null,
  loading = false,
  error = null,
  onLoad,
  onRequestMentorship,
}) {
  const { id } = useParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadedAlumni, setLoadedAlumni] = useState(null);
  const [profileLoading, setProfileLoading] = useState(Boolean(onLoad));
  const [mentorshipDialogOpen, setMentorshipDialogOpen] = useState(false);
  const [profileLoadError, setProfileLoadError] = useState(null);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    document.title = 'Alumni Profile | AlumniNet';
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, []);

  useEffect(() => {
    if (!onLoad) return undefined;
    let cancelled = false;
    setProfileLoading(true);
    setProfileLoadError(null);
    Promise.resolve().then(() => onLoad(id)).then((result) => {
      if (!cancelled) setLoadedAlumni(result?.alumni || result?.profile || result?.data || result || null);
    }).catch((loadFailure) => {
      if (!cancelled) setProfileLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load this alumni profile.');
    }).finally(() => {
      if (!cancelled) setProfileLoading(false);
    });
    return () => { cancelled = true; };
  }, [id, onLoad]);

  const suppliedProfile = alumni && String(alumni.id) === id ? alumni : null;
  const loadedProfile = loadedAlumni && String(loadedAlumni.id) === id ? loadedAlumni : null;
  const profile = loadedProfile || suppliedProfile;
  const resolvedError = error || profileLoadError;

  async function retryProfile() {
    if (!onLoad || retrying) return;
    setRetrying(true);
    setProfileLoadError(null);
    try {
      const result = await onLoad(id);
      setLoadedAlumni(result?.alumni || result?.profile || result?.data || result || null);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to load this alumni profile.');
      }
    } catch (loadFailure) {
      setProfileLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load this alumni profile.');
    } finally {
      setRetrying(false);
    }
  }

  return (
    <div className="student-dashboard alumni-profile-page">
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
          search=""
          onSearchChange={() => {}}
          onMenuOpen={() => setSidebarOpen(true)}
        />
        <div className="dashboard-content">
          <Link className="alumni-profile-back" to="/student/find-alumni">
            <ArrowLeft size={16} />
            Back to Find Alumni
          </Link>

          {!profile ? (
            <ProfileState loading={loading || profileLoading || retrying} error={resolvedError} notFound={!loading && !profileLoading && !retrying && !resolvedError} onRetry={onLoad ? retryProfile : null} />
          ) : (
            <>
              <header className="alumni-profile-header">
                <div className="alumni-profile-avatar-wrap">
                  {profile.avatarUrl
                    ? <img className="alumni-profile-avatar" src={profile.avatarUrl} alt="" />
                    : <span className="alumni-profile-avatar alumni-profile-avatar-placeholder" aria-hidden="true"><UserRound size={34} /></span>}
                </div>
                <div className="alumni-profile-identity">
                  <div className="alumni-profile-name-line">
                    <h1>{profile.fullName}</h1>
                    {profile.verified === true && (
                      <span className="alumni-profile-verified"><ShieldCheck size={15} /> Verified Alumni</span>
                    )}
                  </div>
                  {(profile.jobRole || profile.company) && (
                    <p className="alumni-profile-role">
                      {profile.jobRole}
                      {profile.jobRole && profile.company && <span> at </span>}
                      {profile.company}
                    </p>
                  )}
                  <div className="alumni-profile-facts">
                    {profile.location && <span><MapPin size={15} />{profile.location}</span>}
                    {profile.graduationYear && <span><GraduationCap size={15} />Class of {profile.graduationYear}</span>}
                    {(profile.college || profile.department) && (
                      <span>
                        <GraduationCap size={15} />
                        {[profile.college, profile.department].filter(Boolean).join(' · ')}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  className="dashboard-primary-button alumni-profile-mentorship"
                  type="button"
                  onClick={() => setMentorshipDialogOpen(true)}
                >
                  Request Mentorship
                </button>
              </header>

              <div className="alumni-profile-grid">
                <div className="alumni-profile-main-column">
                  <ProfileSection title="About" icon={UserRound}>
                    {profile.about
                      ? <p className="alumni-profile-about">{profile.about}</p>
                      : <p className="alumni-profile-unavailable">About information has not been provided.</p>}
                  </ProfileSection>

                  <ProfileSection title="Professional experience" icon={BriefcaseBusiness}>
                    {Array.isArray(profile.experience) && profile.experience.length > 0 ? (
                      <div className="alumni-profile-timeline">
                        {profile.experience.map((experience, index) => (
                          <article className="alumni-profile-timeline-item" key={experience.id || `${experience.company}-${index}`}>
                            <span className="alumni-profile-timeline-mark" />
                            <div>
                              {(experience.jobRole || experience.company) && (
                                <h3>
                                  {experience.jobRole}
                                  {experience.jobRole && experience.company && <span> at </span>}
                                  {experience.company}
                                </h3>
                              )}
                              {experience.duration && <p className="alumni-profile-duration">{experience.duration}</p>}
                              {experience.description && <p className="alumni-profile-description">{experience.description}</p>}
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="alumni-profile-unavailable">Professional experience has not been provided.</p>
                    )}
                  </ProfileSection>

                  <ProfileSection title="Education" icon={GraduationCap}>
                    {Array.isArray(profile.education) && profile.education.length > 0 ? (
                      <div className="alumni-profile-education-list">
                        {profile.education.map((education, index) => (
                          <article key={education.id || `${education.college}-${index}`}>
                            <h3>{education.college}</h3>
                            {education.degree && <p>{education.degree}</p>}
                            {education.graduationYear && <span>Graduated {education.graduationYear}</span>}
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="alumni-profile-unavailable">Education information has not been provided.</p>
                    )}
                  </ProfileSection>
                </div>

                <aside className="alumni-profile-side-column">
                  <ProfileSection title="Skills" icon={BriefcaseBusiness}>
                    {Array.isArray(profile.skills) && profile.skills.length > 0 ? (
                      <div className="alumni-profile-skills">
                        {profile.skills.map((skill) => <span key={skill}>{skill}</span>)}
                      </div>
                    ) : (
                      <p className="alumni-profile-unavailable">Skills have not been provided.</p>
                    )}
                  </ProfileSection>

                  <section className="alumni-mentorship-card">
                    <span className="alumni-mentorship-icon"><GraduationCap size={19} /></span>
                    <h2>Learn from their experience</h2>
                    <p>Request guidance from this alumni and get support with your next career step.</p>
                    <button
                      className="dashboard-primary-button"
                      type="button"
                      onClick={() => setMentorshipDialogOpen(true)}
                    >
                      Request Mentorship
                    </button>
                  </section>

                  <ProfessionalLinks
                    linkedin={profile.linkedin}
                    portfolio={profile.portfolio}
                    links={profile.professionalLinks}
                  />
                </aside>
              </div>
            </>
          )}
          {profile && mentorshipDialogOpen && (
            <MentorshipRequestDialog
              alumni={profile}
              alumniId={id}
              onClose={() => setMentorshipDialogOpen(false)}
              onSubmitRequest={onRequestMentorship}
            />
          )}
          <footer className="dashboard-footer">
            <span>© AlumniNet</span>
            <span>Good people. Shared roots. A world of possibilities.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default AlumniProfilePage;
