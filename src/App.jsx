import React, { useState } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage, RegisterPage } from './AuthPages.jsx';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  CirclePlay,
  Compass,
  GraduationCap,
  Linkedin,
  Menu,
  MessageCircle,
  Network,
  ShieldCheck,
  Sparkles,
  UsersRound,
  X,
} from 'lucide-react';

const benefits = [
  {
    icon: Compass,
    number: '01',
    title: 'Find the right mentor',
    text: 'Meet people who have been where you are, and can help you figure out what comes next.',
    tone: 'mint',
  },
  {
    icon: MessageCircle,
    number: '02',
    title: 'Get career clarity',
    text: 'Get honest, practical advice from professionals working in the fields you care about.',
    tone: 'peach',
  },
  {
    icon: BriefcaseBusiness,
    number: '03',
    title: 'Find your next opening',
    text: 'Discover internships, roles and referrals shared by people in your college community.',
    tone: 'lilac',
  },
  {
    icon: Network,
    number: '04',
    title: 'Build real connections',
    text: 'Turn a shared college experience into a lasting, useful professional relationship.',
    tone: 'yellow',
  },
];

const steps = [
  ['01', 'Create your profile', 'Tell us what you are studying, where you want to go and what you need.'],
  ['02', 'Meet your people', 'Find verified alumni by industry, role, company or the advice they can offer.'],
  ['03', 'Make things happen', 'Start a conversation, book a session and move forward with your next step.'],
];

const studentFeatures = [
  'Search verified alumni by industry and role',
  'Ask for mentorship and career guidance',
  'Discover internships and job referrals',
  'Book one-to-one guidance sessions',
];

const alumniFeatures = [
  'Share the lessons you learned along the way',
  'Mentor students at your own pace',
  'Post opportunities and referrals',
  'Give back to the college community',
];

function Brand({ light = false }) {
  return (
    <a className={`brand${light ? ' brand-light' : ''}`} href="#home" aria-label="AlumniNet home">
      <span className="brand-mark"><Network size={19} strokeWidth={2.3} /></span>
      <span>alumni<span className="brand-accent">net</span></span>
    </a>
  );
}

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const links = [
    ['Find Alumni', '#benefits'],
    ['Mentorship', '#how-it-works'],
    ['Opportunities', '#for-students'],
    ['About', '#trust'],
  ];

  return (
    <header className="site-header">
      <nav className="nav shell" aria-label="Main navigation">
        <Brand />
        <div className={`nav-links${menuOpen ? ' nav-links-open' : ''}`} id="primary-navigation">
          <a className="nav-home" href="#home" onClick={() => setMenuOpen(false)}>Home</a>
          {links.map(([label, href]) => (
            <a href={href} key={label} onClick={() => setMenuOpen(false)}>{label}</a>
          ))}
          <div className="mobile-nav-actions">
            <Link className="button button-quiet" to="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
            <Link className="button button-primary" to="/register" onClick={() => setMenuOpen(false)}>Get started <ArrowRight size={16} /></Link>
          </div>
        </div>
        <div className="nav-actions">
          <Link className="login-link" to="/login">Log in</Link>
          <Link className="button button-primary nav-cta" to="/register">Get started <ArrowRight size={15} /></Link>
        </div>
        <button
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero shell" id="home">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> YOUR COLLEGE NETWORK, REIMAGINED</div>
        <h1>Connect. Learn.<br /><span>Grow.</span> With Your<br className="hero-desktop-break" /> Alumni Network.</h1>
        <p className="hero-description">The people who can help you move forward are closer than you think. Meet verified alumni for mentorship, honest career advice and opportunities that open doors.</p>
        <div className="hero-actions">
          <a href="#benefits" className="button button-primary button-large">Explore alumni <ArrowRight size={18} /></a>
          <Link to="/register" className="button button-outline button-large"><CirclePlay size={18} /> Join AlumniNet</Link>
        </div>
        <div className="hero-proof">
          <div className="avatar-stack" aria-hidden="true">
            <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=72&h=72&q=80" alt="" />
            <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=72&h=72&q=80" alt="" />
            <img src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=72&h=72&q=80" alt="" />
            <span className="avatar-more">+</span>
          </div>
          <div className="proof-copy"><strong>A network that shows up.</strong><span>Built around your college community.</span></div>
        </div>
      </div>
      <div className="hero-visual">
        <div className="hero-photo-wrap">
          <img className="hero-photo" src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=1200&q=85" alt="Students and professionals talking together around a table" />
          <div className="photo-caption"><span className="caption-pulse" /> GOOD THINGS HAPPEN WHEN WE CONNECT</div>
        </div>
        <div className="floating-card mentor-card">
          <div className="mentor-avatar"><GraduationCap size={20} /></div>
          <div><span className="mini-label">YOUR NEXT CONVERSATION</span><strong>Meet your next mentor</strong><span className="mentor-role">Product · Class of 2018</span></div>
          <span className="card-arrow"><ArrowUpRight size={17} /></span>
        </div>
        <div className="floating-card opportunity-card"><span className="opportunity-icon"><Sparkles size={17} /></span><span><strong>Opportunity, unlocked.</strong><small>From someone who gets it.</small></span></div>
        <div className="hero-index">01 <span /> A COMMUNITY THAT MOVES YOU</div>
      </div>
    </section>
  );
}

function SectionHeading({ kicker, title, description, centered = false }) {
  return (
    <div className={`section-heading${centered ? ' section-heading-centered' : ''}`}>
      <span className="section-kicker">{kicker}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

function Benefits() {
  return (
    <section className="benefits section-pad" id="benefits">
      <div className="shell">
        <div className="benefits-heading-row">
          <SectionHeading kicker="MORE THAN A CONTACT LIST" title={<>A little help can<br />change everything.</>} description="Your alumni network is full of people ready to share what they know. Here's where a conversation can take you." />
          <a className="text-link desktop-link" href="#how-it-works">See how it works <ArrowDownRight size={17} /></a>
        </div>
        <div className="benefit-grid">
          {benefits.map(({ icon: Icon, number, title, text, tone }) => (
            <article className="benefit-card" key={number}>
              <div className="benefit-top"><span className={`benefit-icon ${tone}`}><Icon size={21} strokeWidth={1.8} /></span><span className="benefit-number">{number}</span></div>
              <h3>{title}</h3>
              <p>{text}</p>
              <a href="#join" className="card-link" aria-label={`Learn more: ${title}`}><ArrowUpRight size={18} /></a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section className="how section-pad" id="how-it-works">
      <div className="shell how-layout">
        <div className="how-intro">
          <SectionHeading kicker="A SIMPLE WAY FORWARD" title={<>From hello<br />to next step.</>} description="No awkward cold outreach. Just a thoughtful way to meet people who want to see you succeed." />
          <a className="button button-dark" href="#join">Find your people <ArrowRight size={17} /></a>
        </div>
        <div className="steps-list">
          {steps.map(([number, title, description]) => (
            <article className="step" key={number}>
              <span className="step-number">{number}</span>
              <div className="step-copy"><h3>{title}</h3><p>{description}</p></div>
              <ChevronRight className="step-chevron" size={19} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function AudienceSection({ id, label, title, description, features, image, imageAlt, inverse = false, stat }) {
  return (
    <section className={`audience section-pad${inverse ? ' audience-inverse' : ''}`} id={id}>
      <div className="shell audience-layout">
        <div className={`audience-image${inverse ? ' audience-image-right' : ''}`}>
          <img src={image} alt={imageAlt} loading="lazy" />
          <div className="image-note"><span className="note-mark"><UsersRound size={18} /></span><span>{stat}</span></div>
          <span className="image-index">{inverse ? '03' : '02'} / THE COMMUNITY</span>
        </div>
        <div className="audience-copy">
          <span className="section-kicker">{label}</span>
          <h2>{title}</h2>
          <p className="audience-description">{description}</p>
          <ul className="feature-list">
            {features.map((feature) => <li key={feature}><span><Check size={14} strokeWidth={2.5} /></span>{feature}</li>)}
          </ul>
          <a className="text-link" href="#join">{inverse ? 'Give back, your way' : 'Start exploring'} <ArrowRight size={17} /></a>
        </div>
      </div>
    </section>
  );
}

function StudentSection() {
  return <AudienceSection id="for-students" label="FOR STUDENTS" title={<>Your next step<br />starts with a person.</>} description="You don't have to figure it all out alone. Get a head start with people who've already made the leap." features={studentFeatures} image="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=1000&q=85" imageAlt="University students collaborating around a table" stat="A whole network in your corner" />;
}

function AlumniSection() {
  return <AudienceSection id="for-alumni" label="FOR ALUMNI" title={<>What you know<br />can take them further.</>} description="A single conversation can make a real difference. Share your experience in a way that works for you." features={alumniFeatures} image="https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1000&q=85" imageAlt="Colleagues catching up over lunch" stat="Make your experience matter" inverse />;
}

function TrustSection() {
  const trustItems = [
    [ShieldCheck, 'Verified alumni', 'Real people, confirmed through your college community.'],
    [GraduationCap, 'College authorized', 'A trusted space connected to your institution.'],
    [UsersRound, 'Profiles with purpose', 'Share what matters. Your details stay in your control.'],
    [BriefcaseBusiness, 'Opportunities that count', 'Connections rooted in a shared college experience.'],
  ];
  return (
    <section className="trust section-pad" id="trust">
      <div className="shell">
        <SectionHeading kicker="BUILT ON TRUST" title={<>A network worth<br />showing up for.</>} description="Good connections start with knowing who's on the other side. We've got the important things covered." />
        <div className="trust-grid">
          {trustItems.map(([Icon, title, description]) => <article className="trust-item" key={title}><span className="trust-icon"><Icon size={20} strokeWidth={1.8} /></span><h3>{title}</h3><p>{description}</p></article>)}
        </div>
      </div>
    </section>
  );
}

function CTASection() {
  return (
    <section className="cta-wrap" id="join">
      <div className="shell">
        <div className="cta-panel">
          <div className="cta-orbit cta-orbit-one" /><div className="cta-orbit cta-orbit-two" />
          <div className="cta-content">
            <span className="section-kicker cta-kicker">IT STARTS WITH A HELLO</span>
            <h2>Your next opportunity<br />could start with one <span>conversation.</span></h2>
            <p>Join the network that brings your college community closer.</p>
            <div className="cta-actions"><Link to="/register?role=student" className="button button-white">Join as a student <ArrowRight size={17} /></Link><Link to="/register?role=alumni" className="button button-cta-outline">Join as an alumni <ArrowRight size={17} /></Link></div>
          </div>
          <div className="cta-side-note"><span>YOUR PEOPLE<br />ARE CLOSER<br />THAN YOU THINK.</span><ArrowUpRight size={18} /></div>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="footer">
      <div className="shell">
        <div className="footer-main">
          <div className="footer-brand"><Brand light /><p>Good people. Shared roots.<br />A world of possibilities.</p></div>
          <div className="footer-links"><div><span className="footer-label">EXPLORE</span><a href="#trust">About AlumniNet</a><a href="#for-students">For students</a><a href="#for-alumni">For alumni</a></div><div><span className="footer-label">SAY HELLO</span><a href="mailto:hello@alumninet.example">Contact us</a><a href="#join">Privacy policy</a><a href="#join">Terms of service</a></div></div>
          <div className="footer-social"><span className="footer-label">STAY CONNECTED</span><div><a href="https://www.linkedin.com/" aria-label="LinkedIn"><Linkedin size={17} /></a><a href="mailto:hello@alumninet.example" aria-label="Email AlumniNet"><MessageCircle size={17} /></a></div></div>
        </div>
        <div className="footer-bottom"><span>© 2025 AlumniNet. Made for the people who got you here.</span><span className="footer-bottom-note"><span /> A community that moves you forward</span></div>
      </div>
    </footer>
  );
}

function LandingPage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Benefits />
        <HowItWorks />
        <StudentSection />
        <AlumniSection />
        <TrustSection />
        <CTASection />
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
