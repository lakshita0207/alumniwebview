import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, GraduationCap, MapPin, Pencil, UserRound, X } from 'lucide-react';
import { Sidebar, TopHeader } from './StudentDashboard.jsx';
import './student-profile.css';

const PROFILE_FIELDS = [
  { name: 'fullName', label: 'Full name' },
  { name: 'email', label: 'Email address', type: 'email' },
  { name: 'college', label: 'College / university' },
  { name: 'department', label: 'Department' },
  { name: 'graduationYear', label: 'Graduation year' },
  { name: 'location', label: 'Location' },
  { name: 'currentYear', label: 'Current year of study' },
  { name: 'program', label: 'Program' },
];

export function StudentProfilePage({
  profile = null,
  notifications = [],
  unreadCount,
  loading = false,
  profileError = null,
  onLoad,
  onSaveProfile,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [profileState, setProfileState] = useState(profile || {});
  const [draft, setDraft] = useState(profile || {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loadError, setLoadError] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    setProfileState(profile || {});
    setDraft(profile || {});
  }, [profile]);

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
      if (loadedProfile && typeof loadedProfile === 'object') {
        setProfileState(loadedProfile);
        setDraft(loadedProfile);
      }
    }).catch((loadFailure) => {
      if (!cancelled) setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load profile information.');
    }).finally(() => {
      if (!cancelled) setProfileLoading(false);
    });
    return () => { cancelled = true; };
  }, [onLoad]);

  function startEditing() {
    setDraft(profileState);
    setError('');
    setNotice('');
    setEditing(true);
  }

  function cancelEditing() {
    setDraft(profileState);
    setError('');
    setEditing(false);
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (!onSaveProfile) {
      setError('Profile updates are not connected yet. Your changes have not been saved.');
      setNotice('');
      return;
    }
    if (!String(draft.fullName || '').trim()) {
      setError('Enter your full name.');
      return;
    }
    if (draft.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(draft.email).trim())) {
      setError('Enter a valid email address.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const result = await onSaveProfile(draft);
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to save profile changes.');
      }
      const savedProfile = result?.profile || result?.data || draft;
      setProfileState(savedProfile);
      setDraft(savedProfile);
      setEditing(false);
      setNotice('Profile updated.');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="student-dashboard student-profile-page">
      <Sidebar open={sidebarOpen} activeItem="My Profile" onNavigate={() => setSidebarOpen(false)} onClose={() => setSidebarOpen(false)} />
      <main className="dashboard-main">
        <TopHeader student={profileState} notifications={notifications} unreadCount={unreadCount} search="" onSearchChange={() => {}} onMenuOpen={() => setSidebarOpen(true)} />
        <div className="dashboard-content">
          <header className="student-profile-heading">
            <div>
              <span className="dashboard-date">YOUR ACCOUNT</span>
              <h1>My Profile</h1>
              <p>View and update your student details.</p>
            </div>
            {!editing && (
              <button className="dashboard-primary-button" type="button" onClick={startEditing}>
                <Pencil size={15} />Edit Profile
              </button>
            )}
          </header>

          {notice && <div className="student-profile-notice" role="status">{notice}</div>}
          {(error || loadError || profileError) && <div className="dashboard-state dashboard-state-error student-profile-error" role="alert">
            <span>{error || loadError || (typeof profileError === 'string' ? profileError : profileError?.message) || 'Unable to load profile information.'}</span>
            {onLoad && <button type="button" className="dashboard-primary-button student-profile-retry" onClick={async () => {
              setLoadError(null);
              setProfileLoading(true);
              try {
                const result = await onLoad();
                const loadedProfile = result?.profile || result?.data || result;
                if (loadedProfile && typeof loadedProfile === 'object') {
                  setProfileState(loadedProfile);
                  setDraft(loadedProfile);
                }
              } catch (loadFailure) {
                setLoadError(loadFailure instanceof Error ? loadFailure.message : 'Unable to load profile information.');
              } finally {
                setProfileLoading(false);
              }
            }}>Retry</button>}
          </div>}

          {loading || profileLoading ? (
            <div className="dashboard-section dashboard-state" role="status"><span className="dashboard-spinner" />Loading profile...</div>
          ) : editing ? (
            <form className="dashboard-section student-profile-editor" onSubmit={saveProfile}>
              <div className="student-profile-section-title"><span><Pencil size={17} /></span><h2>Edit profile</h2></div>
              <div className="student-profile-fields">
                {PROFILE_FIELDS.map(({ name, label, type = 'text' }) => (
                  <label className="student-profile-field" htmlFor={`student-profile-${name}`} key={name}>
                    <span>{label}</span>
                    <input
                      id={`student-profile-${name}`}
                      name={name}
                      type={type}
                      value={draft[name] || ''}
                      onChange={(event) => setDraft((current) => ({ ...current, [name]: event.target.value }))}
                    />
                  </label>
                ))}
              </div>
              <div className="student-profile-form-actions">
                <button className="student-profile-cancel" type="button" onClick={cancelEditing} disabled={saving}><X size={14} />Cancel</button>
                <button className="dashboard-primary-button" type="submit" disabled={saving}>
                  {saving ? 'Saving...' : <><Check size={14} />Save Changes</>}
                </button>
              </div>
            </form>
          ) : Object.keys(profileState).length > 0 ? (
            <section className="dashboard-section student-profile-overview">
              <div className="student-profile-summary">
                {profileState.avatarUrl
                  ? <img src={profileState.avatarUrl} alt="" />
                  : <span><UserRound size={24} /></span>}
                <div>
                  <h2>{profileState.fullName}</h2>
                  {profileState.program && <p>{profileState.program}</p>}
                  {(profileState.college || profileState.department) && <small>{[profileState.college, profileState.department].filter(Boolean).join(' · ')}</small>}
                </div>
              </div>
              <div className="student-profile-details">
                {profileState.email && <div><span>Email</span><strong>{profileState.email}</strong></div>}
                {profileState.graduationYear && <div><span>Graduation year</span><strong>{profileState.graduationYear}</strong></div>}
                {profileState.currentYear && <div><span>Current year</span><strong>{profileState.currentYear}</strong></div>}
                {profileState.location && <div><span>Location</span><strong><MapPin size={14} />{profileState.location}</strong></div>}
                {(profileState.college || profileState.department) && <div><span>College / department</span><strong><GraduationCap size={14} />{[profileState.college, profileState.department].filter(Boolean).join(' · ')}</strong></div>}
              </div>
              <Link className="student-profile-find-link" to="/student/find-alumni">Grow your alumni network <ArrowRight size={14} /></Link>
            </section>
          ) : (
            <section className="dashboard-section student-profile-empty">
              <span><UserRound size={23} /></span>
              <h2>Profile information is not available.</h2>
              <p>Profile details will appear here when they are provided by the account service.</p>
              <button className="dashboard-primary-button" type="button" onClick={startEditing}><Pencil size={14} />Edit Profile</button>
            </section>
          )}

          <footer className="dashboard-footer"><span>© AlumniNet</span><span>Good people. Shared roots. A world of possibilities.</span></footer>
        </div>
      </main>
    </div>
  );
}

export default StudentProfilePage;
