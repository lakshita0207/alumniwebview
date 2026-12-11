import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged as subscribeToAuthState,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured } from './firebase.js';
import { provisionProfileRecords } from './firestoreProfiles.js';

const ROLE_STORAGE_PREFIX = 'alumninet:role:';
const VALID_ROLES = new Set(['STUDENT', 'ALUMNI']);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

function getStoredRole(uid) {
  const role = localStorage.getItem(`${ROLE_STORAGE_PREFIX}${uid}`);
  return VALID_ROLES.has(role) ? role : '';
}

function saveRole(uid, role) {
  const normalizedRole = String(role || '').toUpperCase();
  if (!VALID_ROLES.has(normalizedRole)) {
    throw new Error('Choose Student or Alumni to continue.');
  }
  localStorage.setItem(`${ROLE_STORAGE_PREFIX}${uid}`, normalizedRole);
  return normalizedRole;
}

function toSession(firebaseUser, role = getStoredRole(firebaseUser.uid)) {
  const displayName = firebaseUser.displayName || firebaseUser.email?.split('@')[0] || '';
  const [firstName = '', ...lastNameParts] = displayName.trim().split(/\s+/);
  const user = {
    uid: firebaseUser.uid,
    email: firebaseUser.email,
    displayName,
    firstName,
    lastName: lastNameParts.join(' '),
    photoURL: firebaseUser.photoURL,
    role,
  };

  return {
    user,
    currentUser: user,
    isAuthenticated: true,
    role,
    roles: role ? [role] : [],
  };
}

function requireAuth() {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('Firebase is not configured. Add your VITE_FIREBASE_* values and restart the app.');
  }
  return auth;
}

function authErrorMessage(error) {
  const messages = {
    'auth/email-already-in-use': 'An account already exists for this email. Try logging in.',
    'auth/invalid-credential': 'Email or password is incorrect.',
    'auth/invalid-email': 'Enter a valid email address.',
    'auth/operation-not-allowed': 'This sign-in method is disabled in Firebase Console.',
    'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Allow popups and try again.',
    'auth/popup-closed-by-user': 'Google sign-in was closed before it finished.',
    'auth/unauthorized-domain': 'This domain is not authorized for Firebase sign-in.',
    'auth/weak-password': 'Choose a password with at least 6 characters.',
    'permission-denied': 'Firestore rules blocked profile setup. Publish the project firestore.rules rules and try again.',
    'unavailable': 'Firebase is temporarily unavailable. Check your connection and try again.',
  };
  return messages[error?.code] || error?.message || 'Authentication failed. Please try again.';
}

async function runAuthOperation(operation) {
  try {
    return await operation();
  } catch (error) {
    throw new Error(authErrorMessage(error), { cause: error });
  }
}

async function setUserRole(firebaseUser, selectedRole) {
  const requestedRole = getStoredRole(firebaseUser.uid) || selectedRole;
  const { role: storedRole } = await provisionProfileRecords(firebaseUser, requestedRole);
  const role = saveRole(firebaseUser.uid, storedRole);
  return toSession(firebaseUser, role);
}

export const firebaseAuth = {
  onAuthStateChanged(callback) {
    if (!isFirebaseConfigured || !auth) {
      callback(null);
      return () => {};
    }

    return subscribeToAuthState(auth, (firebaseUser) => {
      callback(firebaseUser ? toSession(firebaseUser) : null);
    });
  },

  async login({ email, password, role, remember }) {
    return runAuthOperation(async () => {
      const currentAuth = requireAuth();
      await setPersistence(currentAuth, remember ? browserLocalPersistence : browserSessionPersistence);
      const credential = await signInWithEmailAndPassword(currentAuth, email.trim(), password);
      return { success: true, ...(await setUserRole(credential.user, role)) };
    });
  },

  async register({ email, password, fullName, role }) {
    return runAuthOperation(async () => {
      const currentAuth = requireAuth();
      await setPersistence(currentAuth, browserLocalPersistence);
      const credential = await createUserWithEmailAndPassword(currentAuth, email.trim(), password);
      const displayName = fullName.trim();
      if (displayName) await updateProfile(credential.user, { displayName });
      return { success: true, ...(await setUserRole(credential.user, role)) };
    });
  },

  async googleSignIn({ role, remember }) {
    return runAuthOperation(async () => {
      const currentAuth = requireAuth();
      await setPersistence(currentAuth, remember === false ? browserSessionPersistence : browserLocalPersistence);
      const credential = await signInWithPopup(currentAuth, googleProvider);
      return { success: true, ...(await setUserRole(credential.user, role)) };
    });
  },

  async logout() {
    return runAuthOperation(async () => {
      await signOut(requireAuth());
      return { success: true };
    });
  },
};
