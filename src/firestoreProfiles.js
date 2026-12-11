import {
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase.js';

const VALID_ROLES = new Set(['STUDENT', 'ALUMNI']);
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeRole(role) {
  const normalized = String(role || '').trim().toUpperCase();
  if (!VALID_ROLES.has(normalized)) {
    throw new Error('Choose Student or Alumni to continue.');
  }
  return normalized;
}

function getProfileCollection(role) {
  return role === 'STUDENT' ? 'student_profiles' : 'alumni_profiles';
}

function getInitialProfile(user, role) {
  const fullName = user.displayName || user.email?.split('@')[0] || '';
  const common = {
    id: user.uid,
    userId: user.uid,
    fullName,
    email: user.email || '',
    createdAt: serverTimestamp(),
  };

  if (role === 'STUDENT') {
    return {
      ...common,
      college: '',
      department: '',
      graduationYear: null,
      location: '',
      currentYear: '',
      program: '',
      skills: [],
      bio: '',
    };
  }

  return {
    ...common,
    college: '',
    degree: '',
    department: '',
    graduationYear: null,
    company: '',
    jobRole: '',
    location: '',
    skills: [],
    about: '',
    verified: false,
    directoryVisible: false,
    mentorship: {
      topics: [],
      preferredType: '',
      description: '',
      availability: '',
    },
    links: {
      linkedin: '',
      portfolio: '',
      github: '',
      other: '',
    },
    experiences: [],
  };
}

function requireFirestore() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add your VITE_FIREBASE_* values and restart the app.');
  }
  return db;
}

function requireCurrentUser() {
  requireFirestore();
  if (!auth?.currentUser) {
    throw new Error('Sign in before loading or saving your profile.');
  }
  return auth.currentUser;
}

async function runFirestoreOperation(operation) {
  try {
    return await operation();
  } catch (error) {
    if (error?.code === 'permission-denied') {
      throw new Error('Firestore rules blocked this profile operation. Publish the project firestore.rules rules and try again.', { cause: error });
    }
    if (error?.code === 'unavailable') {
      throw new Error('Firebase is temporarily unavailable. Check your connection and try again.', { cause: error });
    }
    throw error;
  }
}

export async function provisionProfileRecords(user, requestedRole) {
  const firestore = requireFirestore();
  if (!user?.uid) {
    throw new Error('A signed-in Firebase user is required to create profile records.');
  }

  return runFirestoreOperation(() => runTransaction(firestore, async (transaction) => {
    const userRef = doc(firestore, 'users', user.uid);
    const userSnapshot = await transaction.get(userRef);
    const role = normalizeRole(userSnapshot.data()?.role || requestedRole);
    const profileRef = doc(firestore, getProfileCollection(role), user.uid);
    const profileSnapshot = await transaction.get(profileRef);

    if (!userSnapshot.exists()) {
      transaction.set(userRef, {
        id: user.uid,
        fullName: user.displayName || user.email?.split('@')[0] || '',
        email: user.email || '',
        role,
        createdAt: serverTimestamp(),
      });
    }

    if (!profileSnapshot.exists()) {
      transaction.set(profileRef, getInitialProfile(user, role));
    }

    return { role };
  }));
}

function normalizeYear(value) {
  if (value === '' || value === null || value === undefined) return null;
  const year = Number(value);
  if (!Number.isInteger(year) || year < 1900 || year > 2200) {
    throw new Error('Enter a valid graduation year.');
  }
  return year;
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeEmail(value) {
  const email = normalizeText(value);
  if (email && !EMAIL_PATTERN.test(email)) {
    throw new Error('Enter a valid email address.');
  }
  return email;
}

function normalizeStudentProfile(profile, user) {
  const fullName = normalizeText(profile.fullName);
  if (!fullName) throw new Error('Enter your full name.');

  return {
    id: user.uid,
    userId: user.uid,
    fullName,
    email: normalizeEmail(profile.email),
    college: normalizeText(profile.college),
    department: normalizeText(profile.department),
    graduationYear: normalizeYear(profile.graduationYear),
    location: normalizeText(profile.location),
    currentYear: normalizeText(profile.currentYear),
    program: normalizeText(profile.program),
  };
}

function normalizeAlumniProfile(profile, user) {
  const fullName = normalizeText(profile.fullName);
  if (!fullName) throw new Error('Enter your full name.');

  const mentorship = profile.mentorship || {};
  const links = profile.links || {};
  const experiences = Array.isArray(profile.experiences) ? profile.experiences : [];

  return {
    id: user.uid,
    userId: user.uid,
    fullName,
    email: normalizeEmail(profile.email),
    college: normalizeText(profile.college),
    degree: normalizeText(profile.degree),
    department: normalizeText(profile.department),
    graduationYear: normalizeYear(profile.graduationYear),
    company: normalizeText(profile.company),
    jobRole: normalizeText(profile.jobRole),
    location: normalizeText(profile.location),
    about: normalizeText(profile.about),
    directoryVisible: profile.directoryVisible === true,
    skills: Array.isArray(profile.skills) ? profile.skills.map(normalizeText).filter(Boolean) : [],
    experiences: experiences.map((experience) => ({
      company: normalizeText(experience.company),
      jobRole: normalizeText(experience.jobRole),
      startDate: normalizeText(experience.startDate),
      endDate: normalizeText(experience.endDate),
      currentlyWorking: Boolean(experience.currentlyWorking),
      description: normalizeText(experience.description),
    })),
    mentorship: {
      topics: Array.isArray(mentorship.topics) ? mentorship.topics.map(normalizeText).filter(Boolean) : [],
      preferredType: normalizeText(mentorship.preferredType),
      description: normalizeText(mentorship.description),
      availability: normalizeText(mentorship.availability),
    },
    links: {
      linkedin: normalizeText(links.linkedin),
      portfolio: normalizeText(links.portfolio),
      github: normalizeText(links.github),
      other: normalizeText(links.other),
    },
  };
}

async function requireRole(user, requestedRole) {
  const { role } = await provisionProfileRecords(user, requestedRole);
  const expectedRole = normalizeRole(requestedRole);
  if (role !== expectedRole) {
    throw new Error(`This account is registered as ${role.toLowerCase()}, not ${expectedRole.toLowerCase()}.`);
  }
}

async function loadProfile(role) {
  const user = requireCurrentUser();
  await requireRole(user, role);
  const firestore = requireFirestore();
  const snapshot = await runFirestoreOperation(() => getDoc(doc(firestore, getProfileCollection(role), user.uid)));
  if (!snapshot.exists()) {
    throw new Error('Your profile could not be found. Try signing in again.');
  }
  return snapshot.data();
}

async function saveProfile(role, profile) {
  const user = requireCurrentUser();
  await requireRole(user, role);
  const firestore = requireFirestore();
  const normalized = role === 'STUDENT'
    ? normalizeStudentProfile(profile, user)
    : normalizeAlumniProfile(profile, user);
  const batch = writeBatch(firestore);

  batch.set(doc(firestore, getProfileCollection(role), user.uid), {
    ...normalized,
    updatedAt: serverTimestamp(),
  }, { merge: true });
  if (role === 'ALUMNI') {
    const directoryRef = doc(firestore, 'alumni_directory', user.uid);
    if (normalized.directoryVisible) {
      batch.set(directoryRef, {
        id: user.uid,
        fullName: normalized.fullName,
        college: normalized.college,
        degree: normalized.degree,
        department: normalized.department,
        graduationYear: normalized.graduationYear,
        company: normalized.company,
        jobRole: normalized.jobRole,
        location: normalized.location,
        skills: normalized.skills,
        about: normalized.about,
        verified: profile.verified === true,
        directoryVisible: true,
        mentorship: normalized.mentorship,
        links: normalized.links,
        experiences: normalized.experiences,
      });
    } else {
      batch.delete(directoryRef);
    }
  }
  batch.update(doc(firestore, 'users', user.uid), {
    fullName: normalized.fullName,
    updatedAt: serverTimestamp(),
  });

  await runFirestoreOperation(() => batch.commit());
  return { success: true, profile: normalized };
}

export const firebaseProfileServices = {
  studentProfile: {
    onLoad: () => loadProfile('STUDENT'),
    onSaveProfile: (profile) => saveProfile('STUDENT', profile),
  },
  alumniProfileWorkspace: {
    onLoad: () => loadProfile('ALUMNI'),
    onSaveProfile: (profile) => saveProfile('ALUMNI', profile),
  },
};
