import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, BriefcaseBusiness, CalendarDays, Check, GraduationCap,
  Linkedin, MapPin, Pencil, Plus, UserRound, X,
} from 'lucide-react';
import { AlumniHeader, AlumniSidebar } from './AlumniDashboard.jsx';
import './alumni-own-profile.css';

const EMPTY_MENTORSHIP = { topics: [], preferredType: '', description: '', availability: '' };
const EMPTY_LINKS = { linkedin: '', portfolio: '', github: '', other: '' };

function makeDraft(profile) {
  return {
    fullName: profile?.fullName || '',
    email: profile?.email || '',
    graduationYear: profile?.graduationYear || '',
    college: profile?.college || profile?.university || '',
    degree: profile?.degree || profile?.course || '',
    department: profile?.department || profile?.course || '',
    company: profile?.company || '',
    jobRole: profile?.jobRole || '',
    location: profile?.location || '',
    about: profile?.about || '',
    directoryVisible: profile?.directoryVisible === true,
    skills: Array.isArray(profile?.skills) ? profile.skills.filter((skill) => typeof skill === 'string') : [],
    experiences: Array.isArray(profile?.experiences)
      ? profile.experiences.filter((item) => item && typeof item === 'object').map((item) => ({ ...item }))
      : [],
    mentorship: {
      ...EMPTY_MENTORSHIP,
      ...profile?.mentorship,
      topics: Array.isArray(profile?.mentorship?.topics)
        ? profile.mentorship.topics.filter((topic) => typeof topic === 'string')
        : [],
    },
    links: { ...EMPTY_LINKS, ...profile?.links },
  };
}

function Section({ eyebrow, title, children, className = '' }) {
  return (
    <section className={`alumni-profile-section ${className}`}>
      <div className="alumni-profile-section-heading"><div><span>{eyebrow}</span><h2>{title}</h2></div></div>
      {children}
    </section>
  );
}

function DataField({ label, value, icon: Icon }) {
  if (value === '' || value === null || value === undefined) return null;
  return <div className="alumni-profile-field">{Icon && <Icon size={15} aria-hidden="true" />}<div><span>{label}</span><strong>{value}</strong></div></div>;
}

function EditProfileDialog({ profile, onClose, onSave, saving, setSaving, setFeedback }) {
  const [draft, setDraft] = useState(() => makeDraft(profile));
  const [skillInput, setSkillInput] = useState('');
  const [validationError, setValidationError] = useState('');

  function dismiss(didSave = false, payload) {
    if (saving && !didSave) return;
    onClose(didSave, payload);
  }

  function setField(field, value) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function setNested(group, field, value) {
    setDraft((current) => ({ ...current, [group]: { ...current[group], [field]: value } }));
  }

  function setExperience(index, field, value) {
    setDraft((current) => ({
      ...current,
      experiences: current.experiences.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item),
    }));
  }

  function addSkill(event) {
    event.preventDefault();
    const skill = skillInput.trim();
    if (skill && !draft.skills.some((item) => item.toLowerCase() === skill.toLowerCase())) {
      setDraft((current) => ({ ...current, skills: [...current.skills, skill] }));
    }
    setSkillInput('');
  }

  async function submit(event) {
    event.preventDefault();
    setValidationError('');
    setFeedback(null);
    if (!draft.fullName.trim()) {
      setValidationError('Enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      setValidationError('Enter a valid email address.');
      return;
    }
    if (draft.experiences.some((item) => (
      (item.company || item.jobRole || item.startDate || item.endDate || item.description)
      && (!item.company?.trim() || !item.jobRole?.trim() || !item.startDate
        || (item.endDate && item.startDate > item.endDate))
    ))) {
      setValidationError('Check that every experience has a company, job role, valid start date, and end date after its start date.');
      return;
    }
    if (!onSave) {
      setFeedback({ type: 'error', message: 'Profile updates are not connected yet.' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...draft,
        fullName: draft.fullName.trim(),
        email: draft.email.trim(),
        skills: draft.skills.map((skill) => skill.trim()).filter(Boolean),
        mentorship: {
          ...draft.mentorship,
          topics: draft.mentorship.topics.map((topic) => topic.trim()).filter(Boolean),
        },
        experiences: draft.experiences.filter((item) => (
          item.company || item.jobRole || item.startDate || item.endDate || item.description
        )),
      };
      const result = await onSave(payload);
      if (result?.success === false || result?.ok === false || result?.error) {
        throw new Error(result?.message || result?.error || 'Unable to save profile changes.');
      }
      setFeedback({ type: 'success', message: 'Profile changes saved.' });
      dismiss(true, result?.profile || result?.data || payload);
    } catch (error) {
      setFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Unable to save profile changes. Please try again.' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="alumni-profile-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && dismiss(false)}>
      <section className="alumni-profile-dialog" role="dialog" aria-modal="true" aria-labelledby="alumni-profile-edit-title">
        <header className="alumni-profile-dialog-header">
          <div><span>YOUR INFORMATION</span><h2 id="alumni-profile-edit-title">Edit Profile</h2></div>
          <button type="button" className="alumni-profile-icon-button" disabled={saving} onClick={() => dismiss(false)} aria-label="Close edit profile form"><X size={19} /></button>
        </header>
        <form onSubmit={submit}>
          <div className="alumni-profile-form-content">
            {validationError && <div className="alumni-profile-feedback is-error" role="alert">{validationError}</div>}
            <fieldset className="alumni-profile-form-section">
              <legend>Personal and professional details</legend>
              <div className="alumni-profile-form-grid">
                <label>Full name<input value={draft.fullName} onChange={(event) => setField('fullName', event.target.value)} autoComplete="name" /></label>
                <label>Email<input type="email" value={draft.email} onChange={(event) => setField('email', event.target.value)} autoComplete="email" /></label>
                <label>Current company<input value={draft.company} onChange={(event) => setField('company', event.target.value)} /></label>
                <label>Current job role<input value={draft.jobRole} onChange={(event) => setField('jobRole', event.target.value)} /></label>
                <label>Location<input value={draft.location} onChange={(event) => setField('location', event.target.value)} /></label>
              </div>
              <label className="alumni-profile-wide-field">About Me<textarea rows="4" value={draft.about} onChange={(event) => setField('about', event.target.value)} /></label>
            </fieldset>
            <fieldset className="alumni-profile-form-section">
              <legend>Education</legend>
              <div className="alumni-profile-form-grid">
                <label>College / University<input value={draft.college} onChange={(event) => setField('college', event.target.value)} /></label>
                <label>Degree / Course<input value={draft.degree} onChange={(event) => setField('degree', event.target.value)} /></label>
                <label>Department<input value={draft.department} onChange={(event) => setField('department', event.target.value)} /></label>
                <label>Graduation year<input type="number" min="1900" max="2200" value={draft.graduationYear} onChange={(event) => setField('graduationYear', event.target.value)} /></label>
              </div>
            </fieldset>
            <fieldset className="alumni-profile-form-section">
              <legend>Skills</legend>
              <div className="alumni-profile-skill-editor">
                {draft.skills.map((skill, index) => (
                  <span className="alumni-profile-chip" key={`${skill}-${index}`}>
                    {skill}<button type="button" aria-label={`Remove ${skill}`} onClick={() => setField('skills', draft.skills.filter((_, itemIndex) => itemIndex !== index))}><X size={13} /></button>
                  </span>
                ))}
              </div>
              <div className="alumni-profile-inline-entry">
                <input aria-label="Add a skill" value={skillInput} onChange={(event) => setSkillInput(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && addSkill(event)} placeholder="Type a skill" />
                <button type="button" className="alumni-profile-secondary-button" onClick={addSkill}><Plus size={15} />Add skill</button>
              </div>
            </fieldset>
            <fieldset className="alumni-profile-form-section">
              <legend>Professional experience</legend>
              {draft.experiences.map((item, index) => (
                <div className="alumni-experience-editor" key={item.id || index}>
                  <button type="button" className="alumni-profile-remove-button" onClick={() => setField('experiences', draft.experiences.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
                  <div className="alumni-profile-form-grid">
                    <label>Company<input value={item.company || ''} onChange={(event) => setExperience(index, 'company', event.target.value)} /></label>
                    <label>Job role<input value={item.jobRole || ''} onChange={(event) => setExperience(index, 'jobRole', event.target.value)} /></label>
                    <label>Start date<input type="month" value={item.startDate || ''} onChange={(event) => setExperience(index, 'startDate', event.target.value)} /></label>
                    <label>End date<input type="month" disabled={Boolean(item.currentlyWorking)} value={item.endDate || ''} onChange={(event) => setExperience(index, 'endDate', event.target.value)} /></label>
                    <label className="alumni-profile-checkbox"><input type="checkbox" checked={Boolean(item.currentlyWorking)} onChange={(event) => setExperience(index, 'currentlyWorking', event.target.checked)} />Currently working here</label>
                  </div>
                  <label className="alumni-profile-wide-field">Description<textarea rows="3" value={item.description || ''} onChange={(event) => setExperience(index, 'description', event.target.value)} /></label>
                </div>
              ))}
              <button type="button" className="alumni-profile-secondary-button" onClick={() => setField('experiences', [
                ...draft.experiences,
                { company: '', jobRole: '', startDate: '', endDate: '', currentlyWorking: false, description: '' },
              ])}><Plus size={15} />Add experience</button>
            </fieldset>
            <fieldset className="alumni-profile-form-section">
              <legend>Mentorship</legend>
              <label className="alumni-profile-checkbox">
                <input
                  type="checkbox"
                  checked={draft.directoryVisible}
                  onChange={(event) => setField('directoryVisible', event.target.checked)}
                />
                Show my profile in the student alumni directory
              </label>
              <label className="alumni-profile-wide-field">Areas or topics you can mentor in<input value={draft.mentorship.topics.join(', ')} onChange={(event) => setNested('mentorship', 'topics', event.target.value.split(',').map((topic) => topic.trimStart()))} /></label>
              <div className="alumni-profile-form-grid">
                <label>Preferred mentorship type<input value={draft.mentorship.preferredType} onChange={(event) => setNested('mentorship', 'preferredType', event.target.value)} /></label>
                <label>Availability status<input value={draft.mentorship.availability} onChange={(event) => setNested('mentorship', 'availability', event.target.value)} /></label>
              </div>
              <label className="alumni-profile-wide-field">Mentorship description<textarea rows="3" value={draft.mentorship.description} onChange={(event) => setNested('mentorship', 'description', event.target.value)} /></label>
            </fieldset>
            <fieldset className="alumni-profile-form-section">
              <legend>Professional links</legend>
              <div className="alumni-profile-form-grid">
                <label>LinkedIn<input type="url" value={draft.links.linkedin} onChange={(event) => setNested('links', 'linkedin', event.target.value)} placeholder="https://" /></label>
                <label>Portfolio<input type="url" value={draft.links.portfolio} onChange={(event) => setNested('links', 'portfolio', event.target.value)} placeholder="https://" /></label>
                <label>GitHub<input type="url" value={draft.links.github} onChange={(event) => setNested('links', 'github', event.target.value)} placeholder="https://" /></label>
                <label>Other professional link<input type="url" value={draft.links.other} onChange={(event) => setNested('links', 'other', event.target.value)} placeholder="https://" /></label>
              </div>
            </fieldset>
          </div>
          <footer className="alumni-profile-dialog-footer">
            <button type="button" className="alumni-profile-secondary-button" disabled={saving} onClick={() => dismiss(false)}>Cancel</button>
            <button type="submit" className="alumni-profile-primary-button" disabled={saving}>{saving ? 'Saving...' : <><Check size={16} />Save Changes</>}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}

export default function AlumniOwnProfilePage({
  profile = null, notifications = [], unreadNotificationCount, loading = false, error = null,
  profileNotFound = false, onLoad, onSaveProfile, onUploadPhoto,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [savedProfile, setSavedProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const navigate = useNavigate();
  const currentProfile = savedProfile || profile || {};
  const details = currentProfile;
  const skills = Array.isArray(details.skills) ? details.skills.filter((skill) => typeof skill === 'string') : [];
  const experiences = Array.isArray(details.experiences)
    ? details.experiences.filter((item) => item && typeof item === 'object')
    : [];
  const mentorship = details.mentorship && typeof details.mentorship === 'object'
    ? {
      ...details.mentorship,
      topics: Array.isArray(details.mentorship.topics)
        ? details.mentorship.topics.filter((topic) => typeof topic === 'string')
        : [],
    }
    : {};
  const links = details.links || {};
  const activeError = loadError || error;
  const errorMessage = typeof activeError === 'string' ? activeError : activeError?.message;
  const notFound = profileNotFound || activeError?.status === 404;

  useEffect(() => {
    document.title = 'My Profile | AlumniNet';
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, []);

  useEffect(() => {
    if (!onLoad) return undefined;
    let cancelled = false;
    setProfileLoading(true);
    setLoadError(null);
    Promise.resolve().then(() => onLoad()).then((result) => {
      if (cancelled) return;
      const loadedProfile = result?.profile || result?.data || result;
      if (loadedProfile && typeof loadedProfile === 'object') setSavedProfile(loadedProfile);
    }).catch((loadFailure) => {
      if (!cancelled) setLoadError(loadFailure);
    }).finally(() => {
      if (!cancelled) setProfileLoading(false);
    });
    return () => { cancelled = true; };
  }, [onLoad]);

  async function uploadPhoto(event) {
    const [file] = event.target.files || [];
    event.target.value = '';
    setFeedback(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', message: 'Choose an image file for your profile photo.' });
      return;
    }
    if (!onUploadPhoto) {
      setFeedback({ type: 'error', message: 'Profile photo uploads are not connected yet.' });
      return;
    }
    setUploadingPhoto(true);
    try {
      const result = await onUploadPhoto(file);
      if (result?.success === false || result?.ok === false || result?.error) {
        throw new Error(result?.message || result?.error || 'Unable to update profile photo.');
      }
      if (result?.profile || result?.data) setSavedProfile(result.profile || result.data);
      setFeedback({ type: 'success', message: 'Profile photo updated.' });
    } catch (uploadError) {
      setFeedback({ type: 'error', message: uploadError instanceof Error ? uploadError.message : 'Unable to update profile photo. Please try again.' });
    } finally {
      setUploadingPhoto(false);
    }
  }

  function closeDialog(didSave, payload) {
    if (didSave && payload) setSavedProfile(payload);
    setDialogOpen(false);
  }

  return (
    <div className="student-dashboard alumni-dashboard alumni-profile-page">
      <AlumniSidebar activeItem="My Profile" open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <AlumniHeader alumni={currentProfile} notifications={notifications} unreadCount={unreadNotificationCount} onMenuOpen={() => setSidebarOpen(true)} />
        <div className="dashboard-content alumni-dashboard-content">
          <header className="alumni-welcome alumni-profile-page-heading">
            <div><span className="dashboard-date">YOUR ALUMNI PROFILE</span><h1>My Profile</h1><p>Share your experience, expertise, and interests with the AlumniNet community.</p></div>
            {currentProfile && <button type="button" className="alumni-profile-primary-button" onClick={() => { setFeedback(null); setDialogOpen(true); }}><Pencil size={15} />Edit Profile</button>}
          </header>
          {feedback && <div className={`alumni-profile-feedback is-${feedback.type}`} role={feedback.type === 'error' ? 'alert' : 'status'}>{feedback.message}</div>}
          {loading || profileLoading ? (
            <div className="dashboard-state alumni-profile-page-state" role="status"><span className="dashboard-spinner" />Loading profile...</div>
          ) : notFound ? (
            <section className="dashboard-section alumni-profile-not-found">
              <span className="alumni-profile-large-icon"><UserRound size={24} /></span>
              <h2>Profile not found</h2>
              <p>Your alumni profile could not be found. Return to your dashboard or try loading it again.</p>
              <button type="button" className="alumni-profile-secondary-button" onClick={async () => {
                if (!onLoad) return;
                setProfileLoading(true);
                setLoadError(null);
                try {
                  const result = await onLoad();
                  const loadedProfile = result?.profile || result?.data || result;
                  if (loadedProfile && typeof loadedProfile === 'object') setSavedProfile(loadedProfile);
                } catch (loadFailure) {
                  setLoadError(loadFailure);
                } finally {
                  setProfileLoading(false);
                }
              }} disabled={!onLoad}>Try again</button>
            </section>
          ) : activeError ? (
            <div className="dashboard-state dashboard-state-error alumni-profile-page-state" role="alert">{errorMessage || 'Unable to load your profile. Please try again.'}</div>
          ) : (
            <>
              <section className="alumni-profile-hero">
                <div className="alumni-profile-avatar-wrap">
                  {details.avatarUrl
                    ? <img src={details.avatarUrl} alt="" className="alumni-profile-avatar" />
                    : <span className="alumni-profile-avatar alumni-profile-avatar-placeholder"><UserRound size={34} /></span>}
                  <label className="alumni-profile-photo-edit" title="Update profile photo"><Pencil size={14} /><input type="file" accept="image/*" onChange={uploadPhoto} disabled={uploadingPhoto} aria-label="Upload profile photo" /></label>
                </div>
                <div className="alumni-profile-identity">
                  <div className="alumni-profile-name-row"><h2>{details.fullName || 'Name not provided'}</h2>                  {details.verified === true && <span className="alumni-profile-verified">Verified Alumni</span>}</div>
                  {(details.jobRole || details.company) && <p className="alumni-profile-role">{[details.jobRole, details.company].filter(Boolean).join(' · ')}</p>}
                  <div className="alumni-profile-header-meta">
                    <DataField label="Email" value={details.email} />
                    <DataField label="Graduation year" value={details.graduationYear} icon={GraduationCap} />
                    <DataField label="College / University" value={details.college || details.university} icon={GraduationCap} />
                    <DataField label="Department / Course" value={details.department || details.course} />
                    <DataField label="Location" value={details.location} icon={MapPin} />
                  </div>
                </div>
                {uploadingPhoto && <span className="alumni-profile-uploading" role="status">Uploading photo...</span>}
              </section>
              <div className="alumni-profile-layout">
                <div className="alumni-profile-main-column">
                  <Section title="About Me" eyebrow="INTRODUCTION">{details.about ? <p className="alumni-profile-about">{details.about}</p> : <p className="alumni-profile-muted">No professional introduction has been added.</p>}</Section>
                  <Section title="Professional Experience" eyebrow="CAREER">
                    {experiences.length ? <div className="alumni-experience-list">{experiences.map((item, index) => (
                      <article className="alumni-experience-item" key={item.id || `${item.company}-${item.jobRole}-${index}`}>
                        <span className="alumni-profile-item-icon"><BriefcaseBusiness size={17} /></span>
                        <div>{(item.jobRole || item.company) && <h3>{[item.jobRole, item.company].filter(Boolean).join(' · ')}</h3>}
                          {(item.startDate || item.endDate || item.currentlyWorking) && <p className="alumni-experience-dates">{[item.startDate, item.currentlyWorking ? 'Present' : item.endDate].filter(Boolean).join(' — ')}</p>}
                          {item.description && <p>{item.description}</p>}</div>
                      </article>
                    ))}</div> : <p className="alumni-profile-muted">No professional experience has been added.</p>}
                  </Section>
                  <Section title="Education" eyebrow="ACADEMIC BACKGROUND">
                    {(details.college || details.university || details.degree || details.course || details.department || details.graduationYear) ? (
                      <article className="alumni-education-item"><span className="alumni-profile-item-icon"><GraduationCap size={18} /></span><div>
                        {(details.degree || details.course) && <h3>{details.degree || details.course}</h3>}
                        {(details.college || details.university) && <p>{details.college || details.university}</p>}
                        {details.department && <p>{details.department}</p>}
                        {details.graduationYear && <p className="alumni-experience-dates"><CalendarDays size={13} />{details.graduationYear}</p>}
                      </div></article>
                    ) : <p className="alumni-profile-muted">No education details have been added.</p>}
                  </Section>
                </div>
                <div className="alumni-profile-side-column">
                  <Section title="Skills" eyebrow="EXPERTISE" className="alumni-profile-skills-section">
                    {skills.length ? <div className="alumni-profile-skill-list">{skills.map((skill, index) => <span className="alumni-profile-chip" key={`${skill}-${index}`}>{skill}</span>)}</div> : <p className="alumni-profile-muted">No skills have been added.</p>}
                  </Section>
                  <Section title="Mentorship" eyebrow="GIVE BACK">
                    {mentorship.topics?.length > 0 && <div className="alumni-profile-skill-list">{mentorship.topics.map((topic, index) => <span className="alumni-profile-chip" key={`${topic}-${index}`}>{topic}</span>)}</div>}
                    {mentorship.preferredType && <p className="alumni-profile-info-row"><strong>Preferred type</strong><span>{mentorship.preferredType}</span></p>}
                    {mentorship.availability && <p className="alumni-profile-info-row"><strong>Availability</strong><span>{mentorship.availability}</span></p>}
                    {mentorship.description && <p className="alumni-profile-about">{mentorship.description}</p>}
                    {!mentorship.topics?.length && !mentorship.preferredType && !mentorship.availability && !mentorship.description && <p className="alumni-profile-muted">Mentorship information has not been added.</p>}
                  </Section>
                  <Section title="Professional Links" eyebrow="FIND ME ONLINE">
                    <div className="alumni-profile-links">
                      {links.linkedin && <a href={links.linkedin} target="_blank" rel="noreferrer"><Linkedin size={16} />LinkedIn<ArrowRight size={14} /></a>}
                      {links.portfolio && <a href={links.portfolio} target="_blank" rel="noreferrer"><BriefcaseBusiness size={16} />Portfolio<ArrowRight size={14} /></a>}
                      {links.github && <a href={links.github} target="_blank" rel="noreferrer"><span className="alumni-profile-link-mark">GH</span>GitHub<ArrowRight size={14} /></a>}
                      {links.other && <a href={links.other} target="_blank" rel="noreferrer"><ArrowRight size={16} />Other link<ArrowRight size={14} /></a>}
                      {!links.linkedin && !links.portfolio && !links.github && !links.other && <p className="alumni-profile-muted">No professional links have been added.</p>}
                    </div>
                  </Section>
                </div>
              </div>
            </>
          )}
          <footer className="dashboard-footer"><span>© AlumniNet</span><button type="button" className="alumni-profile-back-link" onClick={() => navigate('/alumni/dashboard')}>Back to dashboard<ArrowRight size={14} /></button></footer>
        </div>
      </main>
      {dialogOpen && currentProfile && <EditProfileDialog profile={currentProfile} onClose={closeDialog} onSave={onSaveProfile} saving={saving} setSaving={setSaving} setFeedback={setFeedback} />}
    </div>
  );
}
