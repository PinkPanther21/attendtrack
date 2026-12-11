import { useMemo } from 'react';
import {
  buildSubjectSummary,
  percentage,
  zoneOf,
} from '../domain/attendanceCalculator';
import { useData } from '../context/DataContext';
import { useSettings } from '../context/SettingsContext';
import type { AttendanceRecord, OverallSummary, SubjectSummary } from '../types';

export interface SubjectSummariesResult {
  summaries: SubjectSummary[];
  summaryById: Map<string, SubjectSummary>;
  recordsBySubject: Map<string, AttendanceRecord[]>;
  attendanceMap: Map<string, Map<string, AttendanceRecord>>;
  overall: OverallSummary;
}

export const useSubjectSummaries = (): SubjectSummariesResult => {
  const { subjects, attendance } = useData();
  const { settings } = useSettings();

  return useMemo(() => {
    const recordsBySubject = new Map<string, AttendanceRecord[]>();
    const attendanceMap = new Map<string, Map<string, AttendanceRecord>>();

    for (const subject of subjects) {
      recordsBySubject.set(subject.id, []);
      attendanceMap.set(subject.id, new Map());
    }

    for (const record of attendance) {
      const list = recordsBySubject.get(record.subjectId);
      if (list) {
        list.push(record);
      }
      const dateMap = attendanceMap.get(record.subjectId);
      if (dateMap) {
        dateMap.set(record.date, record);
      }
    }

    const summaries: SubjectSummary[] = [];
    const summaryById = new Map<string, SubjectSummary>();

    let totalAttended = 0;
    let totalHeld = 0;
    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLeave = 0;
    let totalCancelled = 0;

    for (const subject of subjects) {
      const records = recordsBySubject.get(subject.id) ?? [];
      const summary = buildSubjectSummary(subject, records, settings.countLeaveAsPresent);
      summaries.push(summary);
      summaryById.set(subject.id, summary);

      totalAttended += summary.attended;
      totalHeld += summary.held;
      totalPresent += summary.present;
      totalAbsent += summary.absent;
      totalLeave += summary.leave;
      totalCancelled += summary.cancelled;
    }

    const overallPct = percentage(totalAttended, totalHeld);
    const overallZone = zoneOf(
      totalAttended,
      totalHeld,
      settings.defaultRequiredPercentage
    );

    const overall: OverallSummary = {
      totalAttended,
      totalHeld,
      totalPresent,
      totalAbsent,
      totalLeave,
      totalCancelled,
      percentage: overallPct,
      zone: overallZone,
    };

    return {
      summaries,
      summaryById,
      recordsBySubject,
      attendanceMap,
      overall,
    };
  }, [subjects, attendance, settings.countLeaveAsPresent, settings.defaultRequiredPercentage]);
};
