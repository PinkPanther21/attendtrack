import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Chip,
  Snackbar,
  Surface,
  Text,
  useTheme,
} from 'react-native-paper';
import { Calendar, type DateData } from 'react-native-calendars';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSubjectSummaries } from '../hooks/useSubjectSummaries';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { deleteAttendanceRecord, markAttendance } from '../services/attendanceService';
import type { AttendanceStatus } from '../types';
import type { AppTheme } from '../theme';
import { getTodayDateString } from '../utils/dateUtils';
import { OfflineBanner } from '../components/OfflineBanner';
import { ErrorBanner } from '../components/ErrorBanner';
import { EmptyState } from '../components/EmptyState';
import { DayBottomSheet } from '../components/DayBottomSheet';

interface MultiDotEntry {
  key: string;
  color: string;
}

export const CalendarScreen: React.FC = () => {
  const theme = useTheme<AppTheme>();
  const { user } = useAuth();
  const { subjects, attendance, loading, error, clearError, retrySync } = useData();
  const { attendanceMap } = useSubjectSummaries();
  const { isOffline } = useNetworkStatus();

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('ALL');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  const todayStr = getTodayDateString();

  const filteredSubjects = useMemo(() => {
    if (selectedSubjectId === 'ALL') return subjects;
    return subjects.filter((s) => s.id === selectedSubjectId);
  }, [subjects, selectedSubjectId]);

  const markedDates = useMemo(() => {
    const marks: Record<
      string,
      {
        dots: MultiDotEntry[];
        selected?: boolean;
        selectedColor?: string;
      }
    > = {};

    const validSubjectIds = new Set(subjects.map((s) => s.id));

    for (const record of attendance) {
      if (!validSubjectIds.has(record.subjectId)) continue;
      if (selectedSubjectId !== 'ALL' && record.subjectId !== selectedSubjectId) continue;

      if (!marks[record.date]) {
        marks[record.date] = { dots: [] };
      }

      const dotColor = theme.custom.statuses[record.status].color;
      // Avoid overwhelming a single date cell if many subjects share a day
      if (marks[record.date].dots.length < 4) {
        marks[record.date].dots.push({
          key: record.id,
          color: dotColor,
        });
      }
    }

    if (selectedDate) {
      marks[selectedDate] = {
        ...(marks[selectedDate] ?? { dots: [] }),
        selected: true,
        selectedColor: theme.colors.primaryContainer,
      };
    }

    return marks;
  }, [attendance, subjects, selectedSubjectId, selectedDate, theme]);

  const handleDayPress = (day: DateData) => {
    if (day.dateString > todayStr) {
      setSnackbarMessage('Future dates cannot be marked.');
      return;
    }
    setSelectedDate(day.dateString);
  };

  const handleMark = async (subjectId: string, date: string, status: AttendanceStatus) => {
    if (!user?.uid) return;
    if (isOffline) {
      setSnackbarMessage('You are offline. Reconnect to save attendance.');
      return;
    }

    const key = `${subjectId}_${date}`;
    setSavingKey(key);
    try {
      await markAttendance(user.uid, subjectId, date, status);
    } catch (err) {
      setSnackbarMessage(
        err instanceof Error ? err.message : 'Could not update attendance.'
      );
    } finally {
      setSavingKey(null);
    }
  };

  const handleDelete = async (recordId: string, key: string) => {
    if (!user?.uid) return;
    if (isOffline) {
      setSnackbarMessage('You are offline. Reconnect to clear this record.');
      return;
    }

    setSavingKey(key);
    try {
      await deleteAttendanceRecord(user.uid, recordId);
    } catch (err) {
      setSnackbarMessage(
        err instanceof Error ? err.message : 'Could not clear record.'
      );
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <OfflineBanner />
      <ErrorBanner message={error} onRetry={retrySync} onDismiss={clearError} />

      {loading && subjects.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : subjects.length === 0 ? (
        <EmptyState
          icon="calendar-month-outline"
          title="No subjects to display"
          description="Add a subject on the Home tab first, then view and correct daily attendance here."
        />
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <Text variant="headlineSmall" style={[styles.pageTitle, { color: theme.colors.onSurface }]}>
            Calendar
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
            Tap any date up to today to review or correct attendance
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            <Chip
              selected={selectedSubjectId === 'ALL'}
              onPress={() => setSelectedSubjectId('ALL')}
              style={styles.filterChip}
            >
              All subjects
            </Chip>
            {subjects.map((subject) => (
              <Chip
                key={subject.id}
                selected={selectedSubjectId === subject.id}
                onPress={() => setSelectedSubjectId(subject.id)}
                style={styles.filterChip}
              >
                {subject.name}
              </Chip>
            ))}
          </ScrollView>

          <Surface
            elevation={0}
            style={[
              styles.calendarCard,
              {
                backgroundColor: theme.custom.surfaceElevated,
                borderColor: theme.custom.borderSubtle,
              },
            ]}
          >
            <Calendar
              key={theme.dark ? 'cal-dark' : 'cal-light'}
              markingType="multi-dot"
              markedDates={markedDates}
              maxDate={todayStr}
              onDayPress={handleDayPress}
              enableSwipeMonths
              theme={{
                backgroundColor: theme.custom.surfaceElevated,
                calendarBackground: theme.custom.surfaceElevated,
                textSectionTitleColor: theme.colors.onSurfaceVariant,
                selectedDayBackgroundColor: theme.colors.primaryContainer,
                selectedDayTextColor: theme.colors.onPrimaryContainer,
                todayTextColor: theme.colors.primary,
                dayTextColor: theme.colors.onSurface,
                textDisabledColor: theme.colors.outline,
                arrowColor: theme.colors.primary,
                monthTextColor: theme.colors.onSurface,
                textMonthFontWeight: '700',
                textDayFontWeight: '500',
              }}
            />
          </Surface>

          <Surface
            elevation={0}
            style={[
              styles.legendCard,
              {
                backgroundColor: theme.custom.surfaceElevated,
                borderColor: theme.custom.borderSubtle,
              },
            ]}
          >
            {(['PRESENT', 'ABSENT', 'LEAVE', 'CANCELLED'] as AttendanceStatus[]).map((status) => {
              const meta = theme.custom.statuses[status];
              return (
                <View key={status} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: meta.color }]} />
                  <Text variant="labelMedium" style={{ color: theme.colors.onSurface }}>
                    {meta.label}
                  </Text>
                </View>
              );
            })}
          </Surface>
        </ScrollView>
      )}

      <DayBottomSheet
        visible={Boolean(selectedDate)}
        date={selectedDate}
        subjects={filteredSubjects}
        attendanceMap={attendanceMap}
        isOffline={isOffline}
        savingKey={savingKey}
        onMark={handleMark}
        onDelete={handleDelete}
        onClose={() => setSelectedDate(null)}
      />

      <Snackbar
        visible={Boolean(snackbarMessage)}
        onDismiss={() => setSnackbarMessage(null)}
        duration={2800}
      >
        {snackbarMessage}
      </Snackbar>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scrollContent: {
    padding: 16,
    paddingBottom: 28,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  pageTitle: {
    fontWeight: '800',
  },
  filterRow: {
    gap: 8,
    paddingBottom: 12,
  },
  filterChip: {
    minHeight: 40,
    justifyContent: 'center',
  },
  calendarCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 8,
    overflow: 'hidden',
  },
  legendCard: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginTop: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
