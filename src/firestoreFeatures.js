import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from './firebase.js';

const COLLECTIONS = {
  users: 'users',
  students: 'student_profiles',
  alumni: 'alumni_profiles',
  directory: 'alumni_directory',
  mentorship: 'mentorship_requests',
  opportunities: 'opportunities',
  sessions: 'guidance_sessions',
  bookings: 'session_bookings',
  notifications: 'notifications',
};

const MAX_RESULTS = 100;
const NOTIFICATION_BATCH_SIZE = 450;

function requireFirestore() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add your VITE_FIREBASE_* values and restart the app.');
  }
  return db;
}

async function requireUser(expectedRole) {
  const firestore = requireFirestore();
  const user = auth?.currentUser;
  if (!user?.uid) throw new Error('Sign in before using AlumniNet features.');

  const userSnapshot = await runFirestoreOperation(() => getDoc(doc(firestore, COLLECTIONS.users, user.uid)));
  if (!userSnapshot.exists()) {
    throw new Error('Your account profile is missing. Sign out and sign in again to initialize it.');
  }

  const role = String(userSnapshot.data().role || '').toUpperCase();
  if (expectedRole && role !== expectedRole) {
    throw new Error(`This feature requires a ${expectedRole.toLowerCase()} account.`);
  }
  return { firestore, user, role };
}

async function runFirestoreOperation(operation) {
  try {
    return await operation();
  } catch (error) {
    if (error?.code === 'permission-denied') {
      throw new Error('Firestore rules blocked this feature. Publish the updated firestore.rules rules in Firebase Console and try again.', { cause: error });
    }
    if (error?.code === 'unavailable') {
      throw new Error('Firebase is temporarily unavailable. Check your connection and try again.', { cause: error });
    }
    throw error;
  }
}

function serializeValue(value) {
  if (value && typeof value.toDate === 'function') return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(serializeValue);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, serializeValue(item)]));
  }
  return value;
}

function toRecord(snapshot) {
  return { ...serializeValue(snapshot.data()), id: snapshot.id };
}

function timestampMillis(value) {
  if (value && typeof value.toMillis === 'function') return value.toMillis();
  const parsed = Date.parse(value || '');
  return Number.isFinite(parsed) ? parsed : 0;
}

function newestFirst(records) {
  return records.sort((left, right) => (
    timestampMillis(right.createdAt || right.postedAt || right.bookedAt)
    - timestampMillis(left.createdAt || left.postedAt || left.bookedAt)
  ));
}

function normalizeText(value) {
  return String(value || '').trim();
}

function matchesFilters(record, filters, fields) {
  return Object.entries(filters || {}).every(([filterName, rawValue]) => {
    const filterValue = normalizeText(rawValue);
    if (!filterValue) return true;
    const resolveField = fields[filterName];
    if (!resolveField) return true;
    const fieldValue = resolveField(record);
    if (Array.isArray(fieldValue)) {
      return fieldValue.some((item) => normalizeText(item).toLowerCase().includes(filterValue.toLowerCase()));
    }
    return normalizeText(fieldValue).toLowerCase().includes(filterValue.toLowerCase());
  });
}

function toDirectoryRecord(snapshot) {
  const record = toRecord(snapshot);
  return { ...record, jobTitle: record.jobRole || '' };
}

function toOpportunityRecord(snapshot) {
  const record = toRecord(snapshot);
  const alumni = record.alumni || {};
  return {
    ...record,
    skills: record.skills || record.requiredSkills || [],
    postedBy: {
      id: record.postedBy,
      fullName: alumni.fullName || '',
      jobRole: alumni.jobRole || '',
      company: alumni.company || '',
    },
  };
}

function toSessionRecord(snapshot) {
  return toRecord(snapshot);
}

function toNotificationRecord(snapshot) {
  return toRecord(snapshot);
}

async function getOwnProfile(firestore, collectionName, uid) {
  const snapshot = await runFirestoreOperation(() => getDoc(doc(firestore, collectionName, uid)));
  if (!snapshot.exists()) throw new Error('Your profile could not be found. Complete your profile and try again.');
  return toRecord(snapshot);
}

async function loadNotificationsFor(firestore, uid) {
  const result = await runFirestoreOperation(() => getDocs(query(
    collection(firestore, COLLECTIONS.notifications),
    where('userId', '==', uid),
  )));
  return newestFirst(result.docs.map(toNotificationRecord));
}

function createNotificationReference(firestore) {
  return doc(collection(firestore, COLLECTIONS.notifications));
}

function notificationPayload({ id, recipientId, actorId, title, message, relatedType, relatedId, actionUrl, actionLabel }) {
  return {
    id,
    userId: recipientId,
    createdBy: actorId,
    title,
    message,
    type: relatedType,
    relatedType,
    relatedId,
    actionUrl,
    actionLabel,
    read: false,
    createdAt: serverTimestamp(),
  };
}

async function loadAlumniDirectory(filters = {}) {
  const { firestore } = await requireUser('STUDENT');
  const result = await runFirestoreOperation(() => getDocs(query(
    collection(firestore, COLLECTIONS.directory),
    where('directoryVisible', '==', true),
    limit(MAX_RESULTS),
  )));
  const records = result.docs.map(toDirectoryRecord);
  return records.filter((person) => matchesFilters(person, filters, {
    name: (item) => item.fullName,
    company: (item) => item.company,
    jobRole: (item) => item.jobRole,
    skill: (item) => item.skills,
    batch: (item) => item.graduationYear,
    location: (item) => item.location,
  }));
}

async function loadAlumniProfile(alumniId) {
  const { firestore } = await requireUser('STUDENT');
  if (!alumniId) throw new Error('Choose an alumni profile to view.');
  const snapshot = await runFirestoreOperation(() => getDoc(doc(firestore, COLLECTIONS.directory, alumniId)));
  if (!snapshot.exists() || snapshot.data().directoryVisible !== true) return null;
  return toDirectoryRecord(snapshot);
}

async function loadMentorshipRequests(role) {
  const { firestore, user } = await requireUser(role === 'student' ? 'STUDENT' : 'ALUMNI');
  const field = role === 'student' ? 'studentId' : 'alumniId';
  const result = await runFirestoreOperation(() => getDocs(query(
    collection(firestore, COLLECTIONS.mentorship),
    where(field, '==', user.uid),
    limit(MAX_RESULTS),
  )));
  return newestFirst(result.docs.map(toRecord));
}

async function createMentorshipRequest({ alumniId, message }) {
  const { firestore, user } = await requireUser('STUDENT');
  const requestMessage = normalizeText(message);
  if (!alumniId || !requestMessage || requestMessage.length > 2000) {
    throw new Error('Choose an alumni and enter a message of up to 2,000 characters.');
  }

  const studentProfile = await getOwnProfile(firestore, COLLECTIONS.students, user.uid);
  const directoryRef = doc(firestore, COLLECTIONS.directory, alumniId);
  const requestRef = doc(collection(firestore, COLLECTIONS.mentorship));
  const notificationRef = createNotificationReference(firestore);

  const priorRequests = await runFirestoreOperation(() => getDocs(query(
    collection(firestore, COLLECTIONS.mentorship),
    where('studentId', '==', user.uid),
    limit(MAX_RESULTS),
  )));
  const hasActiveRequest = priorRequests.docs.some((item) => (
    item.data().alumniId === alumniId
    && ['pending', 'accepted'].includes(String(item.data().status || '').toLowerCase())
  ));
  if (hasActiveRequest) throw new Error('You already have an active mentorship request with this alumni.');

  await runFirestoreOperation(() => runTransaction(firestore, async (transaction) => {
    const directorySnapshot = await transaction.get(directoryRef);
    if (!directorySnapshot.exists() || directorySnapshot.data().directoryVisible !== true) {
      throw new Error('This alumni profile is no longer available.');
    }

    const alumni = toDirectoryRecord(directorySnapshot);
    transaction.set(requestRef, {
      id: requestRef.id,
      studentId: user.uid,
      alumniId,
      student: {
        id: user.uid,
        fullName: studentProfile.fullName || '',
        department: studentProfile.department || '',
        graduationYear: studentProfile.graduationYear || null,
      },
      alumni: {
        id: alumniId,
        fullName: alumni.fullName,
        jobRole: alumni.jobRole,
        company: alumni.company,
      },
      topic: alumni.mentorship?.topics?.[0] || '',
      message: requestMessage,
      status: 'pending',
      requestDate: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
    transaction.set(notificationRef, notificationPayload({
      id: notificationRef.id,
      recipientId: alumniId,
      actorId: user.uid,
      title: 'New mentorship request',
      message: `${studentProfile.fullName || 'A student'} sent you a mentorship request.`,
      relatedType: 'mentorship',
      relatedId: requestRef.id,
      actionUrl: '/alumni/mentorship',
      actionLabel: 'Review request',
    }));
  }));

  return { success: true, id: requestRef.id };
}

async function updateMentorshipRequest(requestId, status, actorRole) {
  const expectedRole = actorRole === 'student' ? 'STUDENT' : 'ALUMNI';
  const { firestore, user } = await requireUser(expectedRole);
  if (!requestId || !['accepted', 'rejected', 'cancelled'].includes(status)) {
    throw new Error('This mentorship request action is invalid.');
  }
  if ((actorRole === 'student' && status !== 'cancelled')
    || (actorRole === 'alumni' && !['accepted', 'rejected'].includes(status))) {
    throw new Error('This account cannot perform that mentorship action.');
  }

  const requestRef = doc(firestore, COLLECTIONS.mentorship, requestId);
  const notificationRef = createNotificationReference(firestore);
  await runFirestoreOperation(() => runTransaction(firestore, async (transaction) => {
    const snapshot = await transaction.get(requestRef);
    if (!snapshot.exists()) throw new Error('This mentorship request no longer exists.');
    const request = snapshot.data();
    const isActor = actorRole === 'student'
      ? request.studentId === user.uid
      : request.alumniId === user.uid;
    if (!isActor || String(request.status || '').toLowerCase() !== 'pending') {
      throw new Error('This request is no longer pending or does not belong to your account.');
    }

    transaction.update(requestRef, { status, updatedAt: serverTimestamp() });
    if (actorRole === 'alumni') {
      transaction.set(notificationRef, notificationPayload({
        id: notificationRef.id,
        recipientId: request.studentId,
        actorId: user.uid,
        title: status === 'accepted' ? 'Mentorship request accepted' : 'Mentorship request declined',
        message: status === 'accepted'
          ? 'Your mentorship request was accepted.'
          : 'Your mentorship request was declined.',
        relatedType: 'mentorship',
        relatedId: requestId,
        actionUrl: '/student/mentorship',
        actionLabel: 'View request',
      }));
    }
  }));
  return { success: true };
}

async function loadOpportunities(filters = {}) {
  const { firestore } = await requireUser('STUDENT');
  const result = await runFirestoreOperation(() => getDocs(query(
    collection(firestore, COLLECTIONS.opportunities),
    where('status', '==', 'ACTIVE'),
    limit(MAX_RESULTS),
  )));
  const records = result.docs.map(toOpportunityRecord);
  return records.filter((item) => matchesFilters(item, filters, {
    title: (record) => record.title,
    type: (record) => record.type,
    role: (record) => record.role,
    company: (record) => record.company,
    skill: (record) => record.skills,
    location: (record) => record.location,
    workMode: (record) => record.workMode,
    experienceLevel: (record) => record.experienceLevel || record.experience,
    postedDate: (record) => record.postedDate,
  }));
}

async function loadAlumniOpportunities() {
  const { firestore, user } = await requireUser('ALUMNI');
  const result = await runFirestoreOperation(() => getDocs(query(
    collection(firestore, COLLECTIONS.opportunities),
    where('postedBy', '==', user.uid),
    limit(MAX_RESULTS),
  )));
  return newestFirst(result.docs.map(toOpportunityRecord));
}

async function loadOpportunity(opportunityId) {
  const { firestore } = await requireUser('STUDENT');
  if (!opportunityId) throw new Error('Choose an opportunity to view.');
  const snapshot = await runFirestoreOperation(() => getDoc(doc(firestore, COLLECTIONS.opportunities, opportunityId)));
  if (!snapshot.exists() || snapshot.data().status !== 'ACTIVE') return null;
  return toOpportunityRecord(snapshot);
}

async function createOpportunity(draft) {
  const { firestore, user } = await requireUser('ALUMNI');
  const profile = await getOwnProfile(firestore, COLLECTIONS.alumni, user.uid);
  const title = normalizeText(draft.title);
  const company = normalizeText(draft.company);
  const role = normalizeText(draft.role);
  const description = normalizeText(draft.description);
  if (!title || !company || !role || !description) {
    throw new Error('Complete the opportunity title, company, job role, and description.');
  }

  const skills = Array.isArray(draft.requiredSkills)
    ? draft.requiredSkills.map(normalizeText).filter(Boolean)
    : normalizeText(draft.requiredSkills).split(',').map(normalizeText).filter(Boolean);
  const opportunityRef = doc(collection(firestore, COLLECTIONS.opportunities));
  const record = {
    id: opportunityRef.id,
    title,
    company,
    type: normalizeText(draft.type),
    role,
    location: normalizeText(draft.location),
    workMode: normalizeText(draft.workMode),
    experience: normalizeText(draft.experience),
    experienceLevel: normalizeText(draft.experience),
    skills,
    requiredSkills: skills,
    description,
    alumniId: user.uid,
    alumni: {
      id: user.uid,
      fullName: profile.fullName || '',
      jobRole: profile.jobRole || '',
      company: profile.company || '',
      location: profile.location || '',
    },
    postedBy: user.uid,
    postedDate: new Date().toISOString().slice(0, 10),
    postedAt: serverTimestamp(),
    applicationDeadline: normalizeText(draft.applicationDeadline),
    externalApplicationUrl: normalizeText(draft.externalApplicationUrl),
    verifiedReferral: false,
    status: 'ACTIVE',
    createdAt: serverTimestamp(),
  };

  await runFirestoreOperation(() => setDoc(opportunityRef, record));
  return { success: true, id: opportunityRef.id };
}

async function loadAvailableSessions(filters = {}) {
  const { firestore } = await requireUser('STUDENT');
  const result = await runFirestoreOperation(() => getDocs(query(
    collection(firestore, COLLECTIONS.sessions),
    where('available', '==', true),
    limit(MAX_RESULTS),
  )));
  const records = result.docs.map(toSessionRecord);
  return records.filter((session) => matchesFilters(session, filters, {
    alumniName: (item) => item.alumni?.fullName,
    topic: (item) => item.topic,
    skill: (item) => item.skills,
    company: (item) => item.alumni?.company,
    date: (item) => item.date,
    sessionType: (item) => item.sessionType || item.mode,
  })).sort((left, right) => `${left.date || ''} ${left.startTime || ''}`.localeCompare(`${right.date || ''} ${right.startTime || ''}`));
}

async function loadAlumniSessions() {
  const { firestore, user } = await requireUser('ALUMNI');
  const [sessionSnapshot, bookingSnapshot] = await runFirestoreOperation(() => Promise.all([
    getDocs(query(collection(firestore, COLLECTIONS.sessions), where('alumniId', '==', user.uid), limit(MAX_RESULTS))),
    getDocs(query(collection(firestore, COLLECTIONS.bookings), where('alumniId', '==', user.uid), limit(MAX_RESULTS))),
  ]));
  const bookings = new Map(bookingSnapshot.docs
    .filter((snapshot) => snapshot.data().status === 'confirmed')
    .map((snapshot) => [snapshot.data().sessionId, toRecord(snapshot)]));
  return newestFirst(sessionSnapshot.docs.map((snapshot) => {
    const session = toSessionRecord(snapshot);
    const booking = bookings.get(session.id);
    return booking
      ? { ...session, student: booking.student || {}, bookingId: booking.id, bookingStatus: booking.status }
      : session;
  }));
}

async function loadSession(sessionId) {
  const { firestore } = await requireUser('STUDENT');
  if (!sessionId) throw new Error('Choose a guidance session to view.');
  const snapshot = await runFirestoreOperation(() => getDoc(doc(firestore, COLLECTIONS.sessions, sessionId)));
  return snapshot.exists() ? toSessionRecord(snapshot) : null;
}

async function loadStudentBookings() {
  const { firestore, user } = await requireUser('STUDENT');
  const result = await runFirestoreOperation(() => getDocs(query(
    collection(firestore, COLLECTIONS.bookings),
    where('studentId', '==', user.uid),
    limit(MAX_RESULTS),
  )));
  const bookingRecords = newestFirst(result.docs.map(toRecord));
  const sessions = await Promise.all(bookingRecords.map(async (booking) => {
    const sessionSnapshot = await runFirestoreOperation(() => getDoc(doc(firestore, COLLECTIONS.sessions, booking.sessionId)));
    if (!sessionSnapshot.exists()) return null;
    const session = toSessionRecord(sessionSnapshot);
    return {
      ...booking,
      session,
      canCancel: booking.status === 'confirmed'
        && (!session.date || session.date >= new Date().toISOString().slice(0, 10)),
    };
  }));
  return sessions.filter(Boolean);
}

async function createSession(draft) {
  const { firestore, user } = await requireUser('ALUMNI');
  const profile = await getOwnProfile(firestore, COLLECTIONS.alumni, user.uid);
  const topic = normalizeText(draft.topic);
  const date = normalizeText(draft.date);
  const startTime = normalizeText(draft.startTime);
  const endTime = normalizeText(draft.endTime);
  const mode = normalizeText(draft.mode);
  if (!topic || !date || !startTime || !endTime || !mode) {
    throw new Error('Complete the session topic, date, start/end time, and mode.');
  }
  if (date < new Date().toISOString().slice(0, 10) || endTime <= startTime) {
    throw new Error('Choose a future date and an end time after the start time.');
  }

  const sessionRef = doc(collection(firestore, COLLECTIONS.sessions));
  await runFirestoreOperation(() => setDoc(sessionRef, {
    id: sessionRef.id,
    alumniId: user.uid,
    alumni: {
      id: user.uid,
      fullName: profile.fullName || '',
      jobRole: profile.jobRole || '',
      company: profile.company || '',
      location: profile.location || '',
    },
    title: topic,
    topic,
    date,
    startTime,
    endTime,
    duration: normalizeText(draft.duration),
    mode,
    sessionType: 'Career guidance',
    description: normalizeText(draft.description),
    available: true,
    status: 'available',
    createdAt: serverTimestamp(),
  }));
  return { success: true, id: sessionRef.id };
}

async function confirmBooking(sessionId) {
  const { firestore, user } = await requireUser('STUDENT');
  if (!sessionId) throw new Error('Choose an available session to book.');
  const sessionRef = doc(firestore, COLLECTIONS.sessions, sessionId);
  const bookingRef = doc(firestore, COLLECTIONS.bookings, sessionId);
  const notificationRef = createNotificationReference(firestore);
  const student = await getOwnProfile(firestore, COLLECTIONS.students, user.uid);

  await runFirestoreOperation(() => runTransaction(firestore, async (transaction) => {
    const sessionSnapshot = await transaction.get(sessionRef);
    const bookingSnapshot = await transaction.get(bookingRef);
    if (!sessionSnapshot.exists()) throw new Error('This guidance session is no longer available.');
    const session = sessionSnapshot.data();
    if (!session.available || (bookingSnapshot.exists() && bookingSnapshot.data().status !== 'cancelled')) {
      throw new Error('This guidance session has already been booked.');
    }

    transaction.update(sessionRef, { available: false, status: 'booked', updatedAt: serverTimestamp() });
    transaction.set(bookingRef, {
      id: sessionId,
      bookingId: sessionId,
      sessionId,
      studentId: user.uid,
      student: {
        id: user.uid,
        fullName: student.fullName || '',
        department: student.department || '',
        graduationYear: student.graduationYear || null,
      },
      alumniId: session.alumniId,
      status: 'confirmed',
      bookedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
    transaction.set(notificationRef, notificationPayload({
      id: notificationRef.id,
      recipientId: session.alumniId,
      actorId: user.uid,
      title: 'A student booked your guidance session',
      message: `${student.fullName || 'A student'} booked ${session.title || session.topic}.`,
      relatedType: 'session',
      relatedId: sessionId,
      actionUrl: '/alumni/sessions',
      actionLabel: 'View booking',
    }));
  }));
  return { success: true, bookingId: sessionId };
}

async function cancelBooking(bookingId) {
  const { firestore, user } = await requireUser('STUDENT');
  if (!bookingId) throw new Error('Choose a booking to cancel.');
  const bookingRef = doc(firestore, COLLECTIONS.bookings, bookingId);
  const sessionRef = doc(firestore, COLLECTIONS.sessions, bookingId);
  const notificationRef = createNotificationReference(firestore);

  await runFirestoreOperation(() => runTransaction(firestore, async (transaction) => {
    const bookingSnapshot = await transaction.get(bookingRef);
    const sessionSnapshot = await transaction.get(sessionRef);
    if (!bookingSnapshot.exists() || !sessionSnapshot.exists()) throw new Error('This booking no longer exists.');
    const booking = bookingSnapshot.data();
    const session = sessionSnapshot.data();
    if (booking.studentId !== user.uid || booking.status !== 'confirmed') {
      throw new Error('This booking cannot be canceled from your account.');
    }
    if (session.date && session.date < new Date().toISOString().slice(0, 10)) {
      throw new Error('Past sessions cannot be canceled.');
    }

    transaction.update(bookingRef, { status: 'cancelled', updatedAt: serverTimestamp() });
    transaction.update(sessionRef, { available: true, status: 'available', updatedAt: serverTimestamp() });
    transaction.set(notificationRef, notificationPayload({
      id: notificationRef.id,
      recipientId: booking.alumniId,
      actorId: user.uid,
      title: 'A guidance session booking was canceled',
      message: `The booking for ${session.title || session.topic} was canceled.`,
      relatedType: 'session',
      relatedId: bookingId,
      actionUrl: '/alumni/sessions',
      actionLabel: 'View session',
    }));
  }));
  return { success: true };
}

async function markNotificationAsRead(notificationId) {
  const { firestore } = await requireUser();
  if (!notificationId) throw new Error('Choose a notification to update.');
  await runFirestoreOperation(() => updateDoc(doc(firestore, COLLECTIONS.notifications, notificationId), {
    read: true,
    updatedAt: serverTimestamp(),
  }));
  return { success: true };
}

async function markAllNotificationsAsRead() {
  const { firestore, user } = await requireUser();
  const items = await loadNotificationsFor(firestore, user.uid);
  const unread = items.filter((item) => item.read === false || item.unread === true);
  for (let offset = 0; offset < unread.length; offset += NOTIFICATION_BATCH_SIZE) {
    const batch = writeBatch(firestore);
    unread.slice(offset, offset + NOTIFICATION_BATCH_SIZE).forEach((item) => {
      batch.update(doc(firestore, COLLECTIONS.notifications, item.id), {
        read: true,
        updatedAt: serverTimestamp(),
      });
    });
    await runFirestoreOperation(() => batch.commit());
  }
  return { success: true, updated: unread.length };
}

async function deleteNotification(notificationId) {
  const { firestore } = await requireUser();
  if (!notificationId) throw new Error('Choose a notification to delete.');
  await runFirestoreOperation(() => deleteDoc(doc(firestore, COLLECTIONS.notifications, notificationId)));
  return { success: true };
}

async function loadStudentDashboard() {
  const { firestore, user } = await requireUser('STUDENT');
  const [student, alumni, requests, opportunities, bookings, notifications] = await Promise.all([
    getOwnProfile(firestore, COLLECTIONS.students, user.uid),
    loadAlumniDirectory(),
    loadMentorshipRequests('student'),
    loadOpportunities(),
    loadStudentBookings(),
    loadNotificationsFor(firestore, user.uid),
  ]);
  const upcomingSessions = bookings
    .filter((booking) => booking.status === 'confirmed' && booking.session?.date >= new Date().toISOString().slice(0, 10))
    .map((booking) => ({
      ...booking.session,
      status: 'Confirmed',
      time: `${booking.session.startTime || ''}${booking.session.endTime ? ` – ${booking.session.endTime}` : ''}`.trim(),
    }));
  return {
    student: {
      ...student,
      firstName: normalizeText(student.fullName).split(/\s+/)[0] || '',
    },
    stats: {
      alumniConnections: alumni.length,
      pendingRequests: requests.filter((request) => request.status === 'pending').length,
      upcomingSessions: upcomingSessions.length,
    },
    alumni,
    sessions: upcomingSessions,
    opportunities,
    mentorshipRequests: requests,
    notifications,
  };
}

async function loadAlumniDashboard() {
  const { firestore, user } = await requireUser('ALUMNI');
  const [alumni, mentorshipRequests, opportunities, sessions, notifications] = await Promise.all([
    getOwnProfile(firestore, COLLECTIONS.alumni, user.uid),
    loadMentorshipRequests('alumni'),
    loadAlumniOpportunities(),
    loadAlumniSessions(),
    loadNotificationsFor(firestore, user.uid),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  return {
    alumni,
    mentorshipRequests,
    opportunities,
    sessions,
    notifications,
    unreadNotificationCount: notifications.filter((item) => item.read === false).length,
    stats: {
      pendingMentorshipRequests: mentorshipRequests.filter((item) => item.status === 'pending').length,
      acceptedMentorships: mentorshipRequests.filter((item) => item.status === 'accepted').length,
      activeOpportunities: opportunities.filter((item) => item.status === 'ACTIVE').length,
      upcomingSessions: sessions.filter((item) => item.date >= today && item.available === false).length,
    },
  };
}

async function loadAlumniWorkspace(page) {
  const { firestore, user } = await requireUser('ALUMNI');
  const [alumni, notifications, data] = await Promise.all([
    getOwnProfile(firestore, COLLECTIONS.alumni, user.uid),
    loadNotificationsFor(firestore, user.uid),
    page === 'mentorship' ? loadMentorshipRequests('alumni')
      : page === 'opportunities' ? loadAlumniOpportunities()
        : page === 'sessions' ? loadAlumniSessions() : null,
  ]);
  return {
    data: data || notifications,
    alumni,
    notifications,
    unreadNotificationCount: notifications.filter((item) => item.read === false).length,
  };
}

export const firebaseFeatureServices = {
  dashboard: { onLoad: loadStudentDashboard },
  alumniDirectory: {
    onLoad: () => loadAlumniDirectory(),
    onSearch: loadAlumniDirectory,
  },
  alumniProfile: {
    onLoad: loadAlumniProfile,
    onRequestMentorship: createMentorshipRequest,
  },
  mentorship: {
    onLoad: () => loadMentorshipRequests('student'),
    onCancelRequest: (requestId) => updateMentorshipRequest(requestId, 'cancelled', 'student'),
  },
  opportunities: {
    onLoad: () => loadOpportunities(),
    onSearch: loadOpportunities,
  },
  opportunityDetail: { onLoad: loadOpportunity },
  sessions: {
    onSearch: loadAvailableSessions,
    onLoadBookings: loadStudentBookings,
    onConfirmBooking: confirmBooking,
    onCancelBooking: cancelBooking,
  },
  sessionDetail: {
    onLoad: loadSession,
    onConfirmBooking: confirmBooking,
  },
  notifications: {
    onLoad: async () => {
      const { firestore, user } = await requireUser();
      return loadNotificationsFor(firestore, user.uid);
    },
    onMarkAsRead: markNotificationAsRead,
    onMarkAllAsRead: markAllNotificationsAsRead,
    onDelete: deleteNotification,
  },
  alumniDashboard: {
    onLoad: loadAlumniDashboard,
    onRespondToMentorship: (requestId, status) => updateMentorshipRequest(requestId, status, 'alumni'),
  },
  alumniMentorship: {
    onLoad: () => loadAlumniWorkspace('mentorship'),
    onRespondToMentorship: (requestId, status) => updateMentorshipRequest(requestId, status, 'alumni'),
  },
  alumniOpportunities: {
    onLoad: () => loadAlumniWorkspace('opportunities'),
    onCreateOpportunity: createOpportunity,
  },
  alumniSessions: {
    onLoad: () => loadAlumniWorkspace('sessions'),
    onCreateSession: createSession,
  },
  alumniNotifications: {
    onLoad: () => loadAlumniWorkspace('notifications'),
    onMarkAsRead: markNotificationAsRead,
    onMarkAllAsRead: markAllNotificationsAsRead,
    onDeleteNotification: deleteNotification,
  },
};
