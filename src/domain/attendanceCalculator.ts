import type { AttendanceRecord, Subject, SubjectCounts, SubjectSummary } from '../types';

export type Zone = 'NO_DATA' | 'SAFE' | 'WARNING' | 'DANGER';

export const percentage = (attended: number, held: number): number =>
  held === 0 ? 0 : (attended * 100) / held;

/** How many more classes can be missed while staying at or above `required`%. Never negative. */
export const permissibleAbsences = (attended: number, held: number, required: number): number => {
  if (required <= 0) return 0;
  const numerator = attended * 100 - required * held;
  return numerator < 0 ? 0 : Math.floor(numerator / required);
};

/**
 * Consecutive classes to attend to reach `required`%.
 * 0 if already at or above the requirement; null if impossible (required = 100 and attended < held).
 */
export const classesRequired = (attended: number, held: number, required: number): number | null => {
  const deficit = required * held - attended * 100;
  if (deficit <= 0) return 0;
  if (required >= 100) return null;
  return Math.ceil(deficit / (100 - required));
};

export const zoneOf = (attended: number, held: number, required: number): Zone => {
  if (held === 0) return 'NO_DATA';
  if (percentage(attended, held) < required) return 'DANGER';
  if (attended >= held && required < 100) return 'SAFE';
  return permissibleAbsences(attended, held, required) <= 2 ? 'WARNING' : 'SAFE';
};

export const countAttendanceRecords = (
  records: Pick<AttendanceRecord, 'status'>[],
  countLeaveAsPresent: boolean
): SubjectCounts => {
  let present = 0;
  let absent = 0;
  let leave = 0;
  let cancelled = 0;

  for (const record of records) {
    switch (record.status) {
      case 'PRESENT':
        present += 1;
        break;
      case 'ABSENT':
        absent += 1;
        break;
      case 'LEAVE':
        leave += 1;
        break;
      case 'CANCELLED':
        cancelled += 1;
        break;
    }
  }

  // CANCELLED records are ignored completely in both attended and held.
  const attended = present + (countLeaveAsPresent ? leave : 0);
  const held = present + absent + leave;

  return {
    present,
    absent,
    leave,
    cancelled,
    attended,
    held,
  };
};

export const buildSubjectSummary = (
  subject: Subject,
  records: Pick<AttendanceRecord, 'status'>[],
  countLeaveAsPresent: boolean
): SubjectSummary => {
  const counts = countAttendanceRecords(records, countLeaveAsPresent);
  const pct = percentage(counts.attended, counts.held);
  const allowance = permissibleAbsences(counts.attended, counts.held, subject.requiredPercentage);
  const needed = classesRequired(counts.attended, counts.held, subject.requiredPercentage);
  const zone = zoneOf(counts.attended, counts.held, subject.requiredPercentage);

  return {
    subject,
    ...counts,
    percentage: pct,
    permissibleAbsences: allowance,
    classesRequired: needed,
    zone,
  };
};

export const formatZoneStatusMessage = (summary: Pick<
  SubjectSummary,
  'held' | 'attended' | 'zone' | 'permissibleAbsences' | 'classesRequired'
>, requiredPercentage: number): string => {
  if (summary.held === 0 || summary.zone === 'NO_DATA') {
    return 'No classes recorded yet';
  }
  if (summary.zone === 'DANGER') {
    if (summary.classesRequired === null) {
      return 'Not possible to recover with this requirement';
    }
    const n = summary.classesRequired;
    return `Attend the next ${n} ${n === 1 ? 'class' : 'classes'} to reach ${requiredPercentage}%`;
  }
  const n = summary.permissibleAbsences;
  if (n === 0) {
    if (summary.attended >= summary.held && requiredPercentage < 100) {
      return 'At 100% — attend next class to build buffer';
    }
    return `Right on ${requiredPercentage}% — don't miss the next class`;
  }
  return `You can miss ${n} more ${n === 1 ? 'class' : 'classes'}`;
};
