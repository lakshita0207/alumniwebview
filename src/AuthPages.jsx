import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  Network,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import './auth.css';

const alumniPhoto = 'https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=85';

function AuthBrand({ light = false }) {
  return (
    <Link className={`brand${light ? ' brand-light' : ''}`} to="/" aria-label="AlumniNet home">
      <span className="brand-mark"><img src={`${import.meta.env.BASE_URL}alumninet-logo.svg`} alt="" /></span>
      <span>alumni<span className="brand-accent">net</span></span>
    </Link>
  );
}

export function AuthLayout({ children, mode }) {
  useEffect(() => {
    document.title = mode === 'login' ? 'Log in | AlumniNet' : 'Create an account | AlumniNet';
    return () => { document.title = 'AlumniNet | Your network, in motion'; };
  }, [mode]);

  return (
    <main className={`auth-page auth-page-${mode}`}>
      <aside className="auth-aside">
        <AuthBrand light />
        <div className="auth-aside-content">
          <span className="auth-eyebrow"><span /> YOUR COLLEGE COMMUNITY</span>
          <h1>Connect with the people who can help shape your journey.</h1>
          <p>One shared beginning. A thousand ways to move forward.</p>
          <div className="auth-photo-wrap">
            <img src={alumniPhoto} alt="Students and alumni sharing ideas around a table" />
            <div className="auth-photo-caption"><span><UsersRound size={16} /></span><span>Good things happen when we connect.</span></div>
          </div>
          <div className="auth-trust-note"><ShieldCheck size={17} /><span>A trusted space for your college community</span></div>
        </div>
        <div className="auth-aside-bottom"><span>ALUMNINET</span><span>YOUR NETWORK, IN MOTION</span></div>
      </aside>
      <section className="auth-main">
        <div className="auth-topbar">
          <Link to="/" className="auth-back"><ArrowLeft size={16} /> Back to home</Link>
          <span className="auth-secure"><ShieldCheck size={15} /> College community</span>
        </div>
        <div className="auth-content">{children}</div>
        <footer className="auth-footer"><span>© 2025 AlumniNet</span><div><Link to="/">About</Link><a href="mailto:hello@alumninet.example">Contact</a><span>Privacy · Terms</span></div></footer>
      </section>
    </main>
  );
}

export function FormInput({ id, label, type = 'text', value, onChange, error, required = true, autoComplete, placeholder, trailingAction, inputMode, min, max, children }) {
  const inputId = id || label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const describedBy = error ? `${inputId}-error` : undefined;
  const control = children ? (
    <select id={inputId} name={inputId} value={value} onChange={onChange} required={required} aria-invalid={Boolean(error)} aria-describedby={describedBy}>
      {children}
    </select>
  ) : (
    <input id={inputId} name={inputId} type={type} value={value} onChange={onChange} required={required} autoComplete={autoComplete} placeholder={placeholder} aria-invalid={Boolean(error)} aria-describedby={describedBy} inputMode={inputMode} min={min} max={max} />
  );

  return (
    <div className={`auth-field${error ? ' auth-field-invalid' : ''}`}>
      <label htmlFor={inputId}>{label}{required && <span className="required-mark" aria-hidden="true">*</span>}</label>
      <div className={`auth-control${trailingAction ? ' auth-control-with-action' : ''}`}>
        {control}
        {trailingAction}
      </div>
      {error && <span className="auth-field-error" id={describedBy}>{error}</span>}
    </div>
  );
}

export function PasswordInput({ label = 'Password', value, onChange, error, autoComplete = 'current-password', name }) {
  const [visible, setVisible] = useState(false);
  const inputId = name || label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return (
    <FormInput
      id={inputId}
      label={label}
      type={visible ? 'text' : 'password'}
      value={value}
      onChange={onChange}
      error={error}
      autoComplete={autoComplete}
      placeholder={label === 'Password' ? 'Enter your password' : `Enter ${label.toLowerCase()}`}
      trailingAction={(
        <button className="password-toggle" type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      )}
    />
  );
}

function AuthHeading({ eyebrow, title, description }) {
  return (
    <div className="auth-heading">
      <AuthBrand />
      <span className="auth-heading-eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function FormFeedback({ status }) {
  if (!status.message) return null;
  return <div className={`auth-feedback auth-feedback-${status.type}`} role={status.type === 'error' ? 'alert' : 'status'} aria-live="polite">{status.message}</div>;
}

function FormFooter({ children }) {
  return <p className="auth-form-footer">{children}</p>;
}

function dashboardPath(role) {
  const destinations = {
    student: '/student/dashboard',
    alumni: '/alumni/dashboard',
  };
  return destinations[String(role || '').toLowerCase()];
}

function navigateToDashboard(navigate, result, fallbackRole) {
  const role = result?.user?.role || result?.role || fallbackRole;
  const destination = dashboardPath(role);
  if (!destination) {
    throw new Error('Choose Student or Alumni to continue.');
  }
  navigate(destination, { replace: true });
}

export function LoginForm({ onLogin, onGoogleSignIn }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('STUDENT');
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);

  function updateLoginField(field, setter, value) {
    setter(value);
    setErrors((current) => ({ ...current, [field]: '' }));
    setStatus((current) => current.message ? { type: '', message: '' } : current);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!email.trim()) nextErrors.email = 'Enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (!password) nextErrors.password = 'Enter your password.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      setStatus({ type: 'error', message: 'Please review the highlighted fields.' });
      return;
    }

    if (!onLogin) {
      setStatus({ type: 'error', message: 'Firebase sign-in is not available. Check your Firebase configuration.' });
      return;
    }

    setStatus({ type: '', message: '' });
    setLoading(true);
    try {
      const result = await onLogin({ email: email.trim(), password, remember, role });
      if (result?.success === false || result?.ok === false || result?.error
        || (typeof result?.status === 'number' && (result.status < 200 || result.status >= 300))) {
        throw new Error(result?.message || result?.error || 'Unable to sign in. Please try again.');
      }
      navigateToDashboard(navigate, result, role);
    } catch (error) {
      setStatus({ type: 'error', message: error instanceof Error ? error.message : 'Unable to sign in. Please try again.' });
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleSignIn() {
    if (!onGoogleSignIn) {
      setStatus({ type: 'error', message: 'Google sign-in is unavailable. Check your Firebase configuration.' });
      return;
    }

    setStatus({ type: '', message: '' });
    setLoading(true);
    try {
      const result = await onGoogleSignIn({ role, remember });
      if (result?.success === false || result?.ok === false || result?.error) {
        throw new Error(result?.message || result?.error || 'Unable to sign in with Google.');
      }
      navigateToDashboard(navigate, result, role);
    } catch (error) {
      setStatus({ type: 'error', message: error instanceof Error ? error.message : 'Unable to sign in with Google.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <AuthHeading eyebrow="WELCOME BACK TO YOUR NETWORK" title="Welcome Back" description="Sign in to continue to your AlumniNet account." />
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <FormFeedback status={status} />
        <FormInput id="login-email" label="Email Address" type="email" value={email} onChange={(event) => updateLoginField('email', setEmail, event.target.value)} error={errors.email} autoComplete="email" placeholder="you@college.edu" />
        <PasswordInput name="login-password" value={password} onChange={(event) => updateLoginField('password', setPassword, event.target.value)} error={errors.password} />
        <FormInput id="login-role" label="Account type" value={role} onChange={(event) => { setRole(event.target.value); setStatus({ type: '', message: '' }); }} required>
          <option value="STUDENT">Student</option>
          <option value="ALUMNI">Alumni</option>
        </FormInput>
        <div className="login-options">
          <label className="auth-checkbox"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /><span className="checkbox-visual" /><span>Remember me</span></label>
          <button className="auth-text-button" type="button" onClick={() => setStatus({ type: 'info', message: 'Password reset is not connected yet.' })}>Forgot password?</button>
        </div>
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? <><span className="auth-spinner" /> Signing in...</> : <>Login <ArrowRight size={17} /></>}</button>
        <div className="auth-divider"><span>or</span></div>
        <button className="auth-google-button" type="button" onClick={handleGoogleSignIn} disabled={loading}>
          {loading ? <span className="auth-spinner auth-spinner-dark" /> : <span className="auth-google-mark" aria-hidden="true">G</span>}
          Continue with Google
        </button>
        <FormFooter>Don't have an account? <Link to="/register">Create Account</Link></FormFooter>
      </form>
    </>
  );
}

export function RoleSelector({ value, onChange }) {
  const roles = [
    { value: 'student', title: 'Student / Junior', description: 'Connect with alumni for mentorship, career guidance, internships and referrals.', icon: GraduationCap },
    { value: 'alumni', title: 'Alumni', description: 'Share your experience, mentor students and contribute opportunities.', icon: UsersRound },
  ];
  return (
    <fieldset className="role-selector">
      <legend>Choose your account type<span className="required-mark" aria-hidden="true">*</span></legend>
      <div className="role-options">
        {roles.map(({ value: role, title, description, icon: Icon }) => (
          <label className={`role-option${value === role ? ' role-option-selected' : ''}`} key={role}>
            <input type="radio" name="account-type" value={role} checked={value === role} onChange={() => onChange(role)} />
            <span className="role-radio" />
            <span className="role-option-content"><span className="role-option-title"><Icon size={17} />{title}</span><span className="role-option-description">{description}</span></span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const registrationDefaults = { fullName: '', email: '', password: '', confirmPassword: '' };

export function RegisterForm({ onRegister, onGoogleSignIn }) {
  const navigate = useNavigate();
  const location = useLocation();
  const initialRole = new URLSearchParams(location.search).get('role') === 'alumni' ? 'alumni' : 'student';
  const [role, setRole] = useState(initialRole);
  const [values, setValues] = useState(registrationDefaults);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const requestedRole = new URLSearchParams(location.search).get('role');
    if (requestedRole === 'student' || requestedRole === 'alumni') {
      setRole(requestedRole);
      setErrors({});
      setStatus({ type: '', message: '' });
    }
  }, [location.search]);

  function updateField(event) {
    const value = event.target.value;
    const name = event.target.id.replace(/^register-/, '').replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: '' }));
    setStatus((current) => current.message ? { type: '', message: '' } : current);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    const requiredFields = ['fullName', 'email', 'password', 'confirmPassword'];
    requiredFields.forEach((field) => {
      if (!values[field].trim()) nextErrors[field] = 'This field is required.';
    });
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) nextErrors.email = 'Enter a valid email address.';
    if (values.password && values.password.length < 8) nextErrors.password = 'Use at least 8 characters.';
    if (values.confirmPassword && values.password !== values.confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.';
    if (!termsAccepted) nextErrors.terms = 'Please accept the terms to continue.';
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      setStatus({ type: 'error', message: 'Please review the highlighted fields.' });
      return;
    }

    if (!onRegister) {
      setStatus({ type: 'error', message: 'Firebase registration is not available. Check your Firebase configuration.' });
      return;
    }

    setStatus({ type: '', message: '' });
    setLoading(true);
    try {
      const result = await onRegister({ ...values, role });
      const confirmed = result?.success === true
        || result?.ok === true
        || (typeof result?.status === 'number' && result.status >= 200 && result.status < 300);
      if (!confirmed || result?.success === false || result?.ok === false || result?.error) {
        throw new Error(result?.message || result?.error || 'Unable to create your account. Please try again.');
      }
      navigateToDashboard(navigate, result, role);
    } catch (error) {
      setStatus({ type: 'error', message: error instanceof Error ? error.message : 'Unable to create your account. Please try again.' });
    } finally {
      setLoading(false);
    }
  }

  const [termsAccepted, setTermsAccepted] = useState(false);

  async function handleGoogleSignIn() {
    if (!termsAccepted) {
      setErrors((current) => ({ ...current, terms: 'Please accept the terms to continue.' }));
      setStatus({ type: 'error', message: 'Please accept the terms to continue.' });
      return;
    }

    if (!onGoogleSignIn) {
      setStatus({ type: 'error', message: 'Google sign-in is unavailable. Check your Firebase configuration.' });
      return;
    }

    setStatus({ type: '', message: '' });
    setLoading(true);
    try {
      const result = await onGoogleSignIn({ role });
      if (result?.success === false || result?.ok === false || result?.error) {
        throw new Error(result?.message || result?.error || 'Unable to sign in with Google.');
      }
      navigateToDashboard(navigate, result, role);
    } catch (error) {
      setStatus({ type: 'error', message: error instanceof Error ? error.message : 'Unable to sign in with Google.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <AuthHeading eyebrow="FIND YOUR PEOPLE" title="Create Your AlumniNet Account" description="Join your college community and build meaningful professional connections." />
      <form className="auth-form register-form" onSubmit={handleSubmit} noValidate>
        <FormFeedback status={status} />
        <RoleSelector value={role} onChange={(nextRole) => { setRole(nextRole); setErrors({}); setStatus({ type: '', message: '' }); }} />
        <FormInput id="register-full-name" label="Full Name" value={values.fullName} onChange={updateField} error={errors.fullName} autoComplete="name" placeholder="Your full name" />
        <FormInput id="register-email" label="Email Address" type="email" value={values.email} onChange={updateField} error={errors.email} autoComplete="email" placeholder="name@gmail.com" />
        <PasswordInput name="register-password" label="Password" value={values.password} onChange={updateField} error={errors.password} autoComplete="new-password" />
        <PasswordInput name="register-confirm-password" label="Confirm Password" value={values.confirmPassword} onChange={updateField} error={errors.confirmPassword} autoComplete="new-password" />
        <p className="auth-feedback auth-feedback-info" role="note">Your account and starter profile are saved to Firebase. You can add more profile details after signing in.</p>
        <div className="terms-row">
          <label className="auth-checkbox"><input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} aria-invalid={Boolean(errors.terms)} aria-describedby={errors.terms ? 'register-terms-error' : undefined} /><span className="checkbox-visual" /><span>I agree to the <a href="#terms" onClick={(event) => event.preventDefault()}>Terms and Conditions</a></span></label>
          {errors.terms && <span className="auth-field-error" id="register-terms-error">{errors.terms}</span>}
        </div>
        <button className="auth-submit" type="submit" disabled={loading}>{loading ? <><span className="auth-spinner" /> Creating account...</> : <>Create Account <ArrowRight size={17} /></>}</button>
        <div className="auth-divider"><span>or</span></div>
        <button className="auth-google-button" type="button" onClick={handleGoogleSignIn} disabled={loading}>
          {loading ? <span className="auth-spinner auth-spinner-dark" /> : <span className="auth-google-mark" aria-hidden="true">G</span>}
          Continue with Google
        </button>
        <FormFooter>Already have an account? <Link to="/login">Log in</Link></FormFooter>
      </form>
    </>
  );
}

export function LoginPage({ onLogin, onGoogleSignIn }) {
  return <AuthLayout mode="login"><LoginForm onLogin={onLogin} onGoogleSignIn={onGoogleSignIn} /></AuthLayout>;
}

export function RegisterPage({ onRegister, onGoogleSignIn }) {
  return <AuthLayout mode="register"><RegisterForm onRegister={onRegister} onGoogleSignIn={onGoogleSignIn} /></AuthLayout>;
}
