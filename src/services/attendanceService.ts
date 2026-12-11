import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import type { AttendanceRecord, AttendanceStatus } from '../types';
import { mapFirestoreError } from './errorMapper';

const attendanceCollection = (uid: string) => collection(db, 'users', uid, 'attendance');
const attendanceDoc = (uid: string, recordId: string) =>
  doc(db, 'users', uid, 'attendance', recordId);

const VALID_STATUSES: ReadonlySet<AttendanceStatus> = new Set([
  'PRESENT',
  'ABSENT',
  'LEAVE',
  'CANCELLED',
]);

const mapAttendanceDoc = (id: string, data: DocumentData): AttendanceRecord => {
  const rawStatus = data.status as AttendanceStatus;
  return {
    id,
    subjectId: typeof data.subjectId === 'string' ? data.subjectId : '',
    date: typeof data.date === 'string' ? data.date : '',
    status: VALID_STATUSES.has(rawStatus) ? rawStatus : 'PRESENT',
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
  };
};

export const subscribeToAttendance = (
  uid: string,
  onData: (records: AttendanceRecord[]) => void,
  onError: (message: string) => void
): (() => void) => {
  return onSnapshot(
    attendanceCollection(uid),
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapAttendanceDoc(d.id, d.data()));
      items.sort((a, b) => b.date.localeCompare(a.date));
      onData(items);
    },
    (error) => {
      onError(mapFirestoreError(error, 'Failed to load your attendance records.'));
    }
  );
};

export const markAttendance = async (
  uid: string,
  subjectId: string,
  date: string,
  status: AttendanceStatus
): Promise<void> => {
  try {
    const recordId = `${subjectId}_${date}`;
    await setDoc(attendanceDoc(uid, recordId), {
      subjectId,
      date,
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    throw new Error(mapFirestoreError(error, 'Could not save attendance. Please try again.'));
  }
};

export const deleteAttendanceRecord = async (uid: string, recordId: string): Promise<void> => {
  try {
    await deleteDoc(attendanceDoc(uid, recordId));
  } catch (error) {
    throw new Error(mapFirestoreError(error, 'Could not delete attendance record.'));
  }
};
