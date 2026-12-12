/// <reference types="jest" />
import {
  buildSubjectSummary,
  classesRequired,
  countAttendanceRecords,
  percentage,
  permissibleAbsences,
  zoneOf,
} from '../attendanceCalculator';
import type { AttendanceRecord, Subject } from '../../types';

const makeSubject = (requiredPercentage = 75): Subject => ({
  id: 'sub-1',
  name: 'Algorithms',
  nameLower: 'algorithms',
  requiredPercentage,
  classDays: [1, 3, 5],
  reminderTime: null,
  colorIndex: 0,
  notificationIds: [],
  createdAt: null,
});

const makeRecords = (
  counts: { present?: number; absent?: number; leave?: number; cancelled?: number }
): Pick<AttendanceRecord, 'status'>[] => {
  const result: Pick<AttendanceRecord, 'status'>[] = [];
  for (let i = 0; i < (counts.present ?? 0); i++) result.push({ status: 'PRESENT' });
  for (let i = 0; i < (counts.absent ?? 0); i++) result.push({ status: 'ABSENT' });
  for (let i = 0; i < (counts.leave ?? 0); i++) result.push({ status: 'LEAVE' });
  for (let i = 0; i < (counts.cancelled ?? 0); i++) result.push({ status: 'CANCELLED' });
  return result;
};

describe('attendanceCalculator core arithmetic', () => {
  test.each([
    { attended: 30, held: 36, required: 75, expectedPct: 83.33, expectedPermissible: 4, expectedClasses: 0 },
    { attended: 24, held: 36, required: 75, expectedPct: 66.67, expectedPermissible: 0, expectedClasses: 12 },
    { attended: 0, held: 0, required: 75, expectedPct: 0, expectedPermissible: 0, expectedClasses: 0 },
    { attended: 10, held: 10, required: 75, expectedPct: 100, expectedPermissible: 3, expectedClasses: 0 },
    { attended: 9, held: 10, required: 100, expectedPct: 90, expectedPermissible: 0, expectedClasses: null },
    { attended: 27, held: 36, required: 75, expectedPct: 75, expectedPermissible: 0, expectedClasses: 0 },
  ])(
    'attended=$attended, held=$held, required=$required',
    ({ attended, held, required, expectedPct, expectedPermissible, expectedClasses }) => {
      expect(percentage(attended, held)).toBeCloseTo(expectedPct, 2);
      expect(permissibleAbsences(attended, held, required)).toBe(expectedPermissible);
      expect(classesRequired(attended, held, required)).toBe(expectedClasses);
    }
  );
});

describe('zoneOf', () => {
  it('returns NO_DATA when held is 0', () => {
    expect(zoneOf(0, 0, 75)).toBe('NO_DATA');
  });

  it('returns DANGER when below required percentage', () => {
    expect(zoneOf(24, 36, 75)).toBe('DANGER');
  });

  it('returns WARNING when at or above required and permissibleAbsences <= 2', () => {
    expect(zoneOf(27, 36, 75)).toBe('WARNING'); // permissible = 0
    expect(zoneOf(28, 36, 75)).toBe('WARNING'); // permissible = 1
    expect(zoneOf(29, 36, 75)).toBe('WARNING'); // permissible = 2
  });

  it('returns SAFE when permissibleAbsences > 2', () => {
    expect(zoneOf(30, 36, 75)).toBe('SAFE'); // permissible = 4
  });

  it('returns SAFE on 100% attendance with few classes when required < 100', () => {
    expect(zoneOf(1, 1, 75)).toBe('SAFE');
    expect(zoneOf(2, 2, 75)).toBe('SAFE');
    expect(zoneOf(5, 5, 75)).toBe('SAFE');
  });
});

describe('record counting rules', () => {
  it('ignores CANCELLED records completely', () => {
    const withoutCancelled = makeRecords({ present: 6, absent: 2, leave: 2 });
    const withCancelled = makeRecords({ present: 6, absent: 2, leave: 2, cancelled: 15 });

    const countsA = countAttendanceRecords(withoutCancelled, false);
    const countsB = countAttendanceRecords(withCancelled, false);

    expect(countsA.attended).toBe(6);
    expect(countsA.held).toBe(10);
    expect(countsB.attended).toBe(countsA.attended);
    expect(countsB.held).toBe(countsA.held);
    expect(countsB.cancelled).toBe(15);

    const summaryA = buildSubjectSummary(makeSubject(75), withoutCancelled, false);
    const summaryB = buildSubjectSummary(makeSubject(75), withCancelled, false);
    expect(summaryB.percentage).toBe(summaryA.percentage);
    expect(summaryB.permissibleAbsences).toBe(summaryA.permissibleAbsences);
    expect(summaryB.classesRequired).toBe(summaryA.classesRequired);
    expect(summaryB.zone).toBe(summaryA.zone);
  });

  it('changes attended count based on countLeaveAsPresent setting', () => {
    const records = makeRecords({ present: 15, absent: 5, leave: 5, cancelled: 3 });

    const leaveAsAbsent = countAttendanceRecords(records, false);
    expect(leaveAsAbsent.attended).toBe(15);
    expect(leaveAsAbsent.held).toBe(25);
    expect(percentage(leaveAsAbsent.attended, leaveAsAbsent.held)).toBe(60);

    const leaveAsPresent = countAttendanceRecords(records, true);
    expect(leaveAsPresent.attended).toBe(20);
    expect(leaveAsPresent.held).toBe(25);
    expect(percentage(leaveAsPresent.attended, leaveAsPresent.held)).toBe(80);
  });
});
