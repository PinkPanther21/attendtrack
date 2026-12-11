import type { Zone } from '../domain/attendanceCalculator';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LEAVE' | 'CANCELLED';

export interface Subject {
  id: string;
  name: string;
  nameLower: string;
  requiredPercentage: number;
  /** ISO weekdays: 1 = Monday to 7 = Sunday */
  classDays: number[];
  /** "HH:mm" or null */
  reminderTime: string | null;
  /** Index 0..7 into SUBJECT_COLORS */
  colorIndex: number;
  notificationIds: string[];
  createdAt: Date | null;
}

export interface SubjectInput {
  name: string;
  requiredPercentage: number;
  classDays: number[];
  reminderTime: string | null;
  colorIndex: number;
}

export interface AttendanceRecord {
  id: string;
  subjectId: string;
  /** "yyyy-MM-dd" */
  date: string;
  status: AttendanceStatus;
  updatedAt: Date | null;
}

export type ThemeMode = 'system' | 'light' | 'dark';

export interface AppSettings {
  themeMode: ThemeMode;
  countLeaveAsPresent: boolean;
  remindersEnabled: boolean;
  defaultRequiredPercentage: number;
}

export interface SubjectCounts {
  present: number;
  absent: number;
  leave: number;
  cancelled: number;
  attended: number;
  held: number;
}

export interface SubjectSummary extends SubjectCounts {
  subject: Subject;
  percentage: number;
  permissibleAbsences: number;
  classesRequired: number | null;
  zone: Zone;
}

export interface OverallSummary {
  totalAttended: number;
  totalHeld: number;
  totalPresent: number;
  totalAbsent: number;
  totalLeave: number;
  totalCancelled: number;
  percentage: number;
  zone: Zone;
}
