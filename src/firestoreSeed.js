import { collection, doc, getDoc, writeBatch } from 'firebase/firestore';
import sampleData from '../firestore-sample-data.json';
import { auth, db, isFirebaseConfigured } from './firebase.js';

const COLLECTION_NAMES = [
  'users',
  'student_profiles',
  'alumni_profiles',
  'alumni_verifications',
  'opportunities',
  'mentorship_requests',
  'guidance_sessions',
  'session_bookings',
  'notifications',
];

export async function seedFirestoreSampleData() {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) {
    throw new Error('Sign in to Firebase before seeding sample records.');
  }

  for (const collectionName of COLLECTION_NAMES) {
    if (Object.keys(sampleData[collectionName]).length > 2) {
      throw new Error(`Sample seeding stopped: ${collectionName} contains more than two records.`);
    }
  }

  const entries = COLLECTION_NAMES.flatMap((collectionName) => (
    Object.entries(sampleData[collectionName]).map(([id, data]) => ({
      collectionName,
      id,
      data,
    }))
  ));

  for (const { collectionName, id } of entries) {
    const existing = await getDoc(doc(collection(db, collectionName), id));
    if (existing.exists()) {
      throw new Error(`Sample seeding stopped: ${collectionName}/${id} already exists. No records were written.`);
    }
  }

  const batch = writeBatch(db);
  entries.forEach(({ collectionName, id, data }) => {
    batch.set(doc(collection(db, collectionName), id), data);
  });
  await batch.commit();

  return Object.fromEntries(
    COLLECTION_NAMES.map((collectionName) => [collectionName, Object.keys(sampleData[collectionName]).length]),
  );
}
