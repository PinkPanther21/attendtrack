import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { format } from 'date-fns';
import type { AttendanceRecord, Subject } from '../types';

const escapeCsvField = (value: string): string => {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
};

export const buildAttendanceCsv = (
  subjects: Subject[],
  records: AttendanceRecord[]
): string => {
  const subjectNameById = new Map<string, string>();
  for (const subject of subjects) {
    subjectNameById.set(subject.id, subject.name);
  }

  const sorted = [...records].sort((a, b) => {
    const dateCmp = a.date.localeCompare(b.date);
    if (dateCmp !== 0) return dateCmp;
    const nameA = subjectNameById.get(a.subjectId) ?? a.subjectId;
    const nameB = subjectNameById.get(b.subjectId) ?? b.subjectId;
    return nameA.localeCompare(nameB);
  });

  const lines = ['subject,date,status'];
  for (const record of sorted) {
    const subjectName = subjectNameById.get(record.subjectId) ?? 'Unknown Subject';
    lines.push(
      [
        escapeCsvField(subjectName),
        escapeCsvField(record.date),
        escapeCsvField(record.status),
      ].join(',')
    );
  }

  return lines.join('\n');
};

export const exportAttendanceCsv = async (
  subjects: Subject[],
  records: AttendanceRecord[]
): Promise<void> => {
  if (records.length === 0) {
    throw new Error('There are no attendance records to export yet.');
  }

  const csv = buildAttendanceCsv(subjects, records);
  const stamp = format(new Date(), 'yyyy-MM-dd');
  const file = new File(Paths.cache, `attendtrack-${stamp}.csv`);
  file.create({ overwrite: true });
  await file.write(csv);

  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error('Sharing is not available on this device.');
  }

  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Export Attendance CSV',
    UTI: 'public.comma-separated-values-text',
  });
};
