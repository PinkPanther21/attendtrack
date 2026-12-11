import { collection, doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { format, getISODay, subDays } from 'date-fns';
import { db } from '../firebase/config';
import type { AttendanceStatus, Subject } from '../types';
import { mapFirestoreError } from './errorMapper';

interface SampleSpec {
  name: string;
  requiredPercentage: number;
  classDays: number[];
  colorIndex: number;
  pattern: AttendanceStatus[];
}

const SAMPLE_SUBJECTS: SampleSpec[] = [
  {
    name: 'Data Structures',
    requiredPercentage: 75,
    classDays: [1, 3, 5],
    colorIndex: 0,
    // Mostly safe (~85%)
    pattern: ['PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'ABSENT', 'PRESENT', 'CANCELLED', 'PRESENT'],
  },
  {
    name: 'Operating Systems',
    requiredPercentage: 75,
    classDays: [2, 4, 6],
    colorIndex: 1,
    // Danger zone (~62%)
    pattern: ['PRESENT', 'ABSENT', 'PRESENT', 'ABSENT', 'PRESENT', 'LEAVE', 'PRESENT', 'PRESENT'],
  },
  {
    name: 'Linear Algebra',
    requiredPercentage: 80,
    classDays: [1, 2, 4, 5],
    colorIndex: 2,
    // Warning zone (~80%)
    pattern: ['PRESENT', 'PRESENT', 'PRESENT', 'PRESENT', 'ABSENT', 'PRESENT', 'PRESENT', 'CANCELLED'],
  },
];

export const seedSampleData = async (
  uid: string,
  existingSubjects: Subject[]
): Promise<{ createdSubjects: number; createdRecords: number }> => {
  if (!__DEV__) {
    throw new Error('Sample seed data is only available in development builds.');
  }

  try {
    const existingByLower = new Map(existingSubjects.map((s) => [s.nameLower, s]));
    const subjectsCol = collection(db, 'users', uid, 'subjects');
    const batch = writeBatch(db);
    const targetSubjects: { subjectId: string; spec: SampleSpec }[] = [];
    let createdSubjects = 0;

    for (const spec of SAMPLE_SUBJECTS) {
      const existing = existingByLower.get(spec.name.toLowerCase());
      if (existing) {
        targetSubjects.push({ subjectId: existing.id, spec });
      } else {
        const subjectRef = doc(subjectsCol);
        batch.set(subjectRef, {
          name: spec.name,
          nameLower: spec.name.toLowerCase(),
          requiredPercentage: spec.requiredPercentage,
          classDays: [...spec.classDays].sort((a, b) => a - b),
          reminderTime: null,
          colorIndex: spec.colorIndex,
          notificationIds: [],
          createdAt: serverTimestamp(),
        });
        createdSubjects += 1;
        targetSubjects.push({ subjectId: subjectRef.id, spec });
      }
    }

    const today = new Date();
    let createdRecords = 0;

    // Seed ~30 days up to today (total writes stay well below Firestore's 500-op batch limit)
    for (let offset = 30; offset >= 0; offset--) {
      const day = subDays(today, offset);
      const isoDay = getISODay(day);
      const dateStr = format(day, 'yyyy-MM-dd');

      for (const { subjectId, spec } of targetSubjects) {
        if (!spec.classDays.includes(isoDay)) continue;
        const status = spec.pattern[(30 - offset) % spec.pattern.length];
        const recordId = `${subjectId}_${dateStr}`;
        const ref = doc(db, 'users', uid, 'attendance', recordId);
        batch.set(ref, {
          subjectId,
          date: dateStr,
          status,
          updatedAt: serverTimestamp(),
        });
        createdRecords += 1;
      }
    }

    await batch.commit();
    return { createdSubjects, createdRecords };
  } catch (error) {
    console.warn('[seedSampleData] Firestore error:', error);
    throw new Error(mapFirestoreError(error, 'Failed to seed sample data.'));
  }
};
