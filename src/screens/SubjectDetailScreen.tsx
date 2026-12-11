import React, { useLayoutEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Button,
  Dialog,
  IconButton,
  Portal,
  Snackbar,
  Surface,
  Text,
  useTheme,
} from 'react-native-paper';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { format } from 'date-fns';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../navigation/types';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSubjectSummaries } from '../hooks/useSubjectSummaries';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { deleteAttendanceRecord, markAttendance } from '../services/attendanceService';
import type { AttendanceRecord, AttendanceStatus } from '../types';
import { SUBJECT_COLORS, type AppTheme } from '../theme';
import { formatDisplayDate, formatTimeDisplay } from '../utils/dateUtils';
import { OfflineBanner } from '../components/OfflineBanner';
import { ZoneChip } from '../components/ZoneChip';
import { StatusButtons } from '../components/StatusButtons';
import { EmptyState } from '../components/EmptyState';

type Props = NativeStackScreenProps<AppStackParamList, 'SubjectDetail'>;

export const SubjectDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const theme = useTheme<AppTheme>();
  const { user } = useAuth();
  const { loading } = useData();
  const { summaryById, recordsBySubject, attendanceMap } = useSubjectSummaries();
  const { isOffline } = useNetworkStatus();

  const { subjectId } = route.params;
  const summary = summaryById.get(subjectId) ?? null;

  const history = useMemo(() => {
    const list = recordsBySubject.get(subjectId) ?? [];
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }, [recordsBySubject, subjectId]);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [activeDialogDate, setActiveDialogDate] = useState<string | null>(null);
  const [savingStatus, setSavingStatus] = useState<AttendanceStatus | null>(null);
  const [deletingRecord, setDeletingRecord] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: summary?.subject.name ?? 'Subject Detail',
      headerRight: () =>
        summary ? (
          <IconButton
            icon="pencil-outline"
            accessibilityLabel="Edit subject"
            onPress={() => navigation.navigate('SubjectEdit', { subjectId })}
          />
        ) : null,
    });
  }, [navigation, summary, subjectId]);

  if (loading && !summary) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!summary) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
        <EmptyState
          icon="book-remove-outline"
          title="Subject not found"
          description="This subject may have been deleted."
          actionLabel="Go Back"
          onAction={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  const { subject, percentage, attended, held, present, absent, leave, cancelled, zone } = summary;
  const accentColor = SUBJECT_COLORS[subject.colorIndex % SUBJECT_COLORS.length];
  const zoneColors = theme.custom.zones[zone];

  const activeDialogRecord: AttendanceRecord | null = activeDialogDate
    ? attendanceMap.get(subjectId)?.get(activeDialogDate) ?? null
    : null;

  const handleDatePickerChange = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    if (event.type === 'dismissed' || !date) return;

    const today = new Date();
    const clamped = date > today ? today : date;
    setSelectedDate(clamped);
    if (Platform.OS === 'android') {
      setActiveDialogDate(format(clamped, 'yyyy-MM-dd'));
    }
  };

  const handleMarkForDate = async (status: AttendanceStatus) => {
    if (!user?.uid || !activeDialogDate) return;
    if (isOffline) {
      setSnackbarMessage('You are offline. Reconnect to save changes.');
      return;
    }

    setSavingStatus(status);
    try {
      await markAttendance(user.uid, subjectId, activeDialogDate, status);
      setActiveDialogDate(null);
    } catch (err) {
      setSnackbarMessage(
        err instanceof Error ? err.message : 'Could not update attendance.'
      );
    } finally {
      setSavingStatus(null);
    }
  };

  const handleDeleteRecord = async () => {
    if (!user?.uid || !activeDialogRecord) return;
    if (isOffline) {
      setSnackbarMessage('You are offline. Reconnect to delete this record.');
      return;
    }

    setDeletingRecord(true);
    try {
      await deleteAttendanceRecord(user.uid, activeDialogRecord.id);
      setActiveDialogDate(null);
    } catch (err) {
      setSnackbarMessage(
        err instanceof Error ? err.message : 'Could not delete record.'
      );
    } finally {
      setDeletingRecord(false);
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <OfflineBanner />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Surface
          elevation={0}
          style={[
            styles.headerCard,
            {
              backgroundColor: theme.custom.surfaceElevated,
              borderColor: theme.custom.borderSubtle,
            },
          ]}
        >
          <View style={[styles.colorBar, { backgroundColor: accentColor }]} />
          <View style={styles.headerBody}>
            <View style={styles.headerTop}>
              <View style={styles.headerLeft}>
                <Text variant="headlineSmall" style={{ fontWeight: '800', color: theme.colors.onSurface }}>
                  {subject.name}
                </Text>
                <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginTop: 4 }}>
                  Target: {subject.requiredPercentage}% · {formatTimeDisplay(subject.reminderTime)}
                </Text>
              </View>
              <ZoneChip zone={zone} />
            </View>

            <View style={styles.bigStatsRow}>
              <Text variant="displaySmall" style={{ fontWeight: '800', color: zoneColors.accent }}>
                {held === 0 ? '—' : `${percentage.toFixed(1)}%`}
              </Text>
              <Text variant="bodyLarge" style={{ color: theme.colors.onSurfaceVariant }}>
                {attended} / {held} classes attended
              </Text>
            </View>
          </View>
        </Surface>

        <Surface
          elevation={0}
          style={[
            styles.card,
            {
              backgroundColor: theme.custom.surfaceElevated,
              borderColor: theme.custom.borderSubtle,
            },
          ]}
        >
          <Text variant="titleSmall" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Attendance Guidance
          </Text>

          <View style={styles.predictionRow}>
            <View
              style={[
                styles.predictionBox,
                { backgroundColor: theme.custom.zones.SAFE.bg },
              ]}
            >
              <Text variant="labelSmall" style={{ color: theme.custom.zones.SAFE.text, fontWeight: '700' }}>
                LEAVE ALLOWANCE
              </Text>
              <Text variant="titleMedium" style={{ color: theme.custom.zones.SAFE.text, fontWeight: '800', marginTop: 4 }}>
                Permissible absences: {summary.permissibleAbsences}
              </Text>
            </View>

            <View
              style={[
                styles.predictionBox,
                {
                  backgroundColor:
                    summary.classesRequired === 0
                      ? theme.colors.surfaceVariant
                      : theme.custom.zones.DANGER.bg,
                },
              ]}
            >
              <Text
                variant="labelSmall"
                style={{
                  color:
                    summary.classesRequired === 0
                      ? theme.colors.onSurfaceVariant
                      : theme.custom.zones.DANGER.text,
                  fontWeight: '700',
                }}
              >
                REQUIRED ATTENDANCE
              </Text>
              <Text
                variant="titleMedium"
                style={{
                  color:
                    summary.classesRequired === 0
                      ? theme.colors.onSurface
                      : theme.custom.zones.DANGER.text,
                  fontWeight: '800',
                  marginTop: 4,
                }}
              >
                {summary.classesRequired === null
                  ? 'Not possible to recover with this requirement'
                  : `Classes needed to reach ${subject.requiredPercentage}%: ${summary.classesRequired}`}
              </Text>
            </View>
          </View>
        </Surface>

        <Surface
          elevation={0}
          style={[
            styles.card,
            {
              backgroundColor: theme.custom.surfaceElevated,
              borderColor: theme.custom.borderSubtle,
            },
          ]}
        >
          <Text variant="titleSmall" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
            Breakdown
          </Text>
          <View style={styles.countsGrid}>
            <View style={[styles.countBox, { backgroundColor: theme.custom.statuses.PRESENT.bg }]}>
              <Text variant="titleLarge" style={{ fontWeight: '800', color: theme.custom.statuses.PRESENT.color }}>
                {present}
              </Text>
              <Text variant="labelSmall" style={{ color: theme.custom.statuses.PRESENT.color, fontWeight: '700' }}>
                Present
              </Text>
            </View>
            <View style={[styles.countBox, { backgroundColor: theme.custom.statuses.ABSENT.bg }]}>
              <Text variant="titleLarge" style={{ fontWeight: '800', color: theme.custom.statuses.ABSENT.color }}>
                {absent}
              </Text>
              <Text variant="labelSmall" style={{ color: theme.custom.statuses.ABSENT.color, fontWeight: '700' }}>
                Absent
              </Text>
            </View>
            <View style={[styles.countBox, { backgroundColor: theme.custom.statuses.LEAVE.bg }]}>
              <Text variant="titleLarge" style={{ fontWeight: '800', color: theme.custom.statuses.LEAVE.color }}>
                {leave}
              </Text>
              <Text variant="labelSmall" style={{ color: theme.custom.statuses.LEAVE.color, fontWeight: '700' }}>
                Leave
              </Text>
            </View>
            <View style={[styles.countBox, { backgroundColor: theme.custom.statuses.CANCELLED.bg }]}>
              <Text variant="titleLarge" style={{ fontWeight: '800', color: theme.custom.statuses.CANCELLED.color }}>
                {cancelled}
              </Text>
              <Text variant="labelSmall" style={{ color: theme.custom.statuses.CANCELLED.color, fontWeight: '700' }}>
                Cancelled
              </Text>
            </View>
          </View>
        </Surface>

        <View style={styles.historyHeader}>
          <Text variant="titleMedium" style={{ fontWeight: '800', color: theme.colors.onSurface }}>
            Attendance History
          </Text>
          <Button
            mode="contained-tonal"
            icon="calendar-plus"
            disabled={isOffline}
            onPress={() => {
              setSelectedDate(new Date());
              setShowDatePicker(true);
            }}
            contentStyle={{ minHeight: 44 }}
          >
            Add record for another date
          </Button>
        </View>

        {showDatePicker && (
          <Surface
            elevation={1}
            style={[
              styles.card,
              {
                backgroundColor: theme.custom.surfaceElevated,
                borderColor: theme.custom.borderSubtle,
                alignItems: 'center',
              },
            ]}
          >
            <DateTimePicker
              value={selectedDate}
              mode="date"
              maximumDate={new Date()}
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              onChange={handleDatePickerChange}
            />
            {Platform.OS === 'ios' && (
              <View style={styles.iosDateActions}>
                <Button mode="text" onPress={() => setShowDatePicker(false)}>
                  Cancel
                </Button>
                <Button
                  mode="contained"
                  onPress={() => {
                    setShowDatePicker(false);
                    setActiveDialogDate(format(selectedDate, 'yyyy-MM-dd'));
                  }}
                >
                  Select Date
                </Button>
              </View>
            )}
          </Surface>
        )}

        {history.length === 0 ? (
          <Surface
            elevation={0}
            style={[
              styles.card,
              {
                backgroundColor: theme.custom.surfaceElevated,
                borderColor: theme.custom.borderSubtle,
              },
            ]}
          >
            <EmptyState
              icon="history"
              title="No attendance records"
              description="Mark today's class on Home or tap 'Add record for another date' above."
            />
          </Surface>
        ) : (
          <View style={styles.historyList}>
            {history.map((record) => {
              const statusPalette = theme.custom.statuses[record.status];
              return (
                <Pressable
                  key={record.id}
                  onPress={() => setActiveDialogDate(record.date)}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatDisplayDate(record.date)}, ${statusPalette.label}. Tap to edit.`}
                  style={({ pressed }) => [
                    styles.historyRow,
                    {
                      backgroundColor: theme.custom.surfaceElevated,
                      borderColor: theme.custom.borderSubtle,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <View style={styles.historyLeft}>
                    <MaterialCommunityIcons
                      name="calendar"
                      size={18}
                      color={theme.colors.onSurfaceVariant}
                    />
                    <Text variant="bodyMedium" style={{ fontWeight: '600', color: theme.colors.onSurface }}>
                      {formatDisplayDate(record.date)}
                    </Text>
                  </View>
                  <View style={styles.historyRight}>
                    <View style={[styles.statusBadge, { backgroundColor: statusPalette.bg }]}>
                      <Text variant="labelSmall" style={{ color: statusPalette.color, fontWeight: '700' }}>
                        {statusPalette.label}
                      </Text>
                    </View>
                    <MaterialCommunityIcons
                      name="chevron-right"
                      size={18}
                      color={theme.colors.onSurfaceVariant}
                    />
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Portal>
        <Dialog
          visible={Boolean(activeDialogDate)}
          onDismiss={() => setActiveDialogDate(null)}
        >
          <Dialog.Title>
            {activeDialogDate ? formatDisplayDate(activeDialogDate) : ''}
          </Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium" style={{ marginBottom: 14, color: theme.colors.onSurfaceVariant }}>
              Choose a status for {subject.name}:
            </Text>
            <StatusButtons
              currentStatus={activeDialogRecord?.status ?? null}
              onSelect={handleMarkForDate}
              disabled={isOffline || deletingRecord}
              savingStatus={savingStatus}
              subjectName={subject.name}
            />
          </Dialog.Content>
          <Dialog.Actions>
            {activeDialogRecord && (
              <Button
                textColor={theme.colors.error}
                loading={deletingRecord}
                disabled={isOffline || deletingRecord || savingStatus !== null}
                onPress={handleDeleteRecord}
              >
                Delete Record
              </Button>
            )}
            <Button
              onPress={() => setActiveDialogDate(null)}
              disabled={deletingRecord || savingStatus !== null}
            >
              Close
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={Boolean(snackbarMessage)}
        onDismiss={() => setSnackbarMessage(null)}
        duration={3000}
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
    paddingBottom: 32,
    gap: 14,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  headerCard: {
    flexDirection: 'row',
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  colorBar: {
    width: 7,
  },
  headerBody: {
    flex: 1,
    padding: 16,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  headerLeft: {
    flex: 1,
  },
  bigStatsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 12,
    marginTop: 14,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  sectionTitle: {
    fontWeight: '700',
    marginBottom: 12,
  },
  predictionRow: {
    gap: 10,
  },
  predictionBox: {
    padding: 14,
    borderRadius: 14,
  },
  countsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  countBox: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  historyHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  iosDateActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    width: '100%',
    gap: 8,
    marginTop: 8,
  },
  historyList: {
    gap: 8,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 54,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  historyRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
});
