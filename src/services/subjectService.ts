import {
  addDoc,
  collection,
  doc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import type { Subject, SubjectInput } from '../types';
import { mapFirestoreError } from './errorMapper';

const BATCH_LIMIT = 400;

const subjectsCollection = (uid: string) => collection(db, 'users', uid, 'subjects');
const subjectDoc = (uid: string, subjectId: string) => doc(db, 'users', uid, 'subjects', subjectId);
const attendanceCollection = (uid: string) => collection(db, 'users', uid, 'attendance');

const parseTimestamp = (value: unknown): Date | null => {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  return null;
};

const mapSubjectDoc = (id: string, data: DocumentData): Subject => ({
  id,
  name: typeof data.name === 'string' ? data.name : 'Untitled Subject',
  nameLower: typeof data.nameLower === 'string' ? data.nameLower : '',
  requiredPercentage: typeof data.requiredPercentage === 'number' ? data.requiredPercentage : 75,
  classDays: Array.isArray(data.classDays)
    ? data.classDays.filter((d): d is number => typeof d === 'number')
    : [],
  reminderTime: typeof data.reminderTime === 'string' ? data.reminderTime : null,
  colorIndex: typeof data.colorIndex === 'number' ? data.colorIndex : 0,
  notificationIds: Array.isArray(data.notificationIds)
    ? data.notificationIds.filter((n): n is string => typeof n === 'string')
    : [],
  createdAt: parseTimestamp(data.createdAt),
});

export const subscribeToSubjects = (
  uid: string,
  onData: (subjects: Subject[]) => void,
  onError: (message: string) => void
): (() => void) => {
  return onSnapshot(
    subjectsCollection(uid),
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapSubjectDoc(d.id, d.data()));
      items.sort((a, b) => {
        const ta = a.createdAt ? a.createdAt.getTime() : Number.MAX_SAFE_INTEGER;
        const tb = b.createdAt ? b.createdAt.getTime() : Number.MAX_SAFE_INTEGER;
        if (ta !== tb) return ta - tb;
        return a.name.localeCompare(b.name);
      });
      onData(items);
    },
    (error) => {
      onError(mapFirestoreError(error, 'Failed to load your subjects.'));
    }
  );
};

export const createSubject = async (uid: string, input: SubjectInput): Promise<Subject> => {
  try {
    const trimmedName = input.name.trim();
    const payload = {
      name: trimmedName,
      nameLower: trimmedName.toLowerCase(),
      requiredPercentage: input.requiredPercentage,
      classDays: [...input.classDays].sort((a, b) => a - b),
      reminderTime: input.reminderTime,
      colorIndex: input.colorIndex,
      notificationIds: [] as string[],
      createdAt: serverTimestamp(),
    };

    const ref = await addDoc(subjectsCollection(uid), payload);
    return {
      id: ref.id,
      name: payload.name,
      nameLower: payload.nameLower,
      requiredPercentage: payload.requiredPercentage,
      classDays: payload.classDays,
      reminderTime: payload.reminderTime,
      colorIndex: payload.colorIndex,
      notificationIds: [],
      createdAt: new Date(),
    };
  } catch (error) {
    throw new Error(mapFirestoreError(error, 'Could not create subject. Please try again.'));
  }
};

export const updateSubject = async (
  uid: string,
  subjectId: string,
  input: SubjectInput
): Promise<void> => {
  try {
    const trimmedName = input.name.trim();
    await updateDoc(subjectDoc(uid, subjectId), {
      name: trimmedName,
      nameLower: trimmedName.toLowerCase(),
      requiredPercentage: input.requiredPercentage,
      classDays: [...input.classDays].sort((a, b) => a - b),
      reminderTime: input.reminderTime,
      colorIndex: input.colorIndex,
    });
  } catch (error) {
    throw new Error(mapFirestoreError(error, 'Could not update subject. Please try again.'));
  }
};

export const updateSubjectNotificationIds = async (
  uid: string,
  subjectId: string,
  notificationIds: string[]
): Promise<void> => {
  try {
    await updateDoc(subjectDoc(uid, subjectId), {
      notificationIds,
    });
  } catch (error) {
    throw new Error(mapFirestoreError(error, 'Could not save reminder settings.'));
  }
};

export const deleteSubjectWithRecords = async (uid: string, subjectId: string): Promise<void> => {
  try {
    const q = query(attendanceCollection(uid), where('subjectId', '==', subjectId));
    const snapshot = await getDocs(q);

    const refs = snapshot.docs.map((d) => d.ref);
    // Chunk attendance deletes into batches of up to 400 documents.
    if (refs.length === 0) {
      const batch = writeBatch(db);
      batch.delete(subjectDoc(uid, subjectId));
      await batch.commit();
      return;
    }

    for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
      const chunk = refs.slice(i, i + BATCH_LIMIT);
      const batch = writeBatch(db);
      for (const ref of chunk) {
        batch.delete(ref);
      }
      const isLastChunk = i + BATCH_LIMIT >= refs.length;
      if (isLastChunk && chunk.length < BATCH_LIMIT) {
        batch.delete(subjectDoc(uid, subjectId));
      }
      await batch.commit();
      if (isLastChunk && chunk.length >= BATCH_LIMIT) {
        const finalBatch = writeBatch(db);
        finalBatch.delete(subjectDoc(uid, subjectId));
        await finalBatch.commit();
      }
    }
  } catch (error) {
    throw new Error(mapFirestoreError(error, 'Could not delete subject. Please try again.'));
  }
};
