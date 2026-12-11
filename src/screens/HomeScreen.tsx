import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  FAB,
  Snackbar,
  Surface,
  Text,
  useTheme,
} from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { format } from 'date-fns';
import type { AppStackParamList } from '../navigation/types';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSubjectSummaries } from '../hooks/useSubjectSummaries';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { markAttendance } from '../services/attendanceService';
import type { AttendanceStatus } from '../types';
import { SUBJECT_COLORS, type AppTheme } from '../theme';
import { getTodayDateString, getTodayIsoWeekday } from '../utils/dateUtils';
import { OfflineBanner } from '../components/OfflineBanner';
import { ErrorBanner } from '../components/ErrorBanner';
import { ZoneChip } from '../components/ZoneChip';
import { StatusButtons } from '../components/StatusButtons';
import { SubjectCard } from '../components/SubjectCard';
import { EmptyState } from '../components/EmptyState';

type NavProp = NativeStackNavigationProp<AppStackParamList>;

export const HomeScreen: React.FC = () => {
  const theme = useTheme<AppTheme>();
  const navigation = useNavigation<NavProp>();
  const { user } = useAuth();
  const { loading, error, clearError, retrySync } = useData();
  const { summaries, attendanceMap, overall } = useSubjectSummaries();
  const { isOffline } = useNetworkStatus();

  const [savingSubjectId, setSavingSubjectId] = useState<string | null>(null);
  const [savingStatus, setSavingStatus] = useState<AttendanceStatus | null>(null);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  const todayStr = getTodayDateString();
  const todayWeekday = getTodayIsoWeekday();
  const todayLabel = format(new Date(), 'EEEE, MMM d');

  const todaysSummaries = useMemo(
    () => summaries.filter((s) => s.subject.classDays.includes(todayWeekday)),
    [summaries, todayWeekday]
  );

  const handleMarkToday = async (subjectId: string, status: AttendanceStatus) => {
    if (!user?.uid) return;
    if (isOffline) {
      setSnackbarMessage('You are offline. Reconnect to save attendance.');
      return;
    }

    setSavingSubjectId(subjectId);
    setSavingStatus(status);
    try {
      await markAttendance(user.uid, subjectId, todayStr, status);
    } catch (err) {
      setSnackbarMessage(
        err instanceof Error ? err.message : 'Failed to update attendance.'
      );
    } finally {
      setSavingSubjectId(null);
      setSavingStatus(null);
    }
  };

  const handleOpenAddSubject = () => {
    if (isOffline) {
      setSnackbarMessage('You are offline. Reconnect to add a subject.');
      return;
    }
    navigation.navigate('SubjectEdit');
  };

  const firstName = user?.displayName?.trim().split(' ')[0] || 'Student';

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <OfflineBanner />
      <ErrorBanner message={error} onRetry={retrySync} onDismiss={clearError} />

      {loading && summaries.length === 0 ? (
        <View style={styles.loadingCenter}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, marginTop: 12 }}>
            Syncing your classes...
          </Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerRow}>
            <View>
              <Text variant="labelLarge" style={{ color: theme.colors.primary, fontWeight: '700' }}>
                {todayLabel}
              </Text>
              <Text variant="headlineSmall" style={[styles.greeting, { color: theme.colors.onSurface }]}>
                Hi, {firstName}
              </Text>
            </View>
          </View>

          <LinearGradient
            colors={theme.custom.heroGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroTopRow}>
              <View>
                <Text variant="labelMedium" style={styles.heroOverline}>
                  OVERALL ATTENDANCE
                </Text>
                <Text variant="displaySmall" style={styles.heroPercent}>
                  {overall.totalHeld === 0 ? '—' : `${overall.percentage.toFixed(1)}%`}
                </Text>
                <Text variant="bodyMedium" style={styles.heroSub}>
                  {overall.totalAttended} of {overall.totalHeld} classes attended
                </Text>
              </View>
              <ZoneChip zone={overall.zone} />
            </View>

            <View style={styles.heroStatsBar}>
              <View style={styles.heroStatItem}>
                <Text variant="titleMedium" style={styles.heroStatValue}>
                  {overall.totalPresent}
                </Text>
                <Text variant="labelSmall" style={styles.heroStatLabel}>
                  Present
                </Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroStatItem}>
                <Text variant="titleMedium" style={styles.heroStatValue}>
                  {overall.totalAbsent}
                </Text>
                <Text variant="labelSmall" style={styles.heroStatLabel}>
                  Absent
                </Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroStatItem}>
                <Text variant="titleMedium" style={styles.heroStatValue}>
                  {overall.totalLeave}
                </Text>
                <Text variant="labelSmall" style={styles.heroStatLabel}>
                  Leave
                </Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroStatItem}>
                <Text variant="titleMedium" style={styles.heroStatValue}>
                  {overall.totalCancelled}
                </Text>
                <Text variant="labelSmall" style={styles.heroStatLabel}>
                  Cancelled
                </Text>
              </View>
            </View>
          </LinearGradient>

          {summaries.length === 0 ? (
            <Surface
              elevation={0}
              style={[
                styles.emptyCard,
                {
                  backgroundColor: theme.custom.surfaceElevated,
                  borderColor: theme.custom.borderSubtle,
                },
              ]}
            >
              <EmptyState
                icon="book-open-variant"
                title="No subjects yet"
                description="Add your semester subjects to track daily attendance, leave allowance, and recovery targets."
                actionLabel="Add your first subject"
                onAction={handleOpenAddSubject}
                actionDisabled={isOffline}
              />
            </Surface>
          ) : (
            <>
              <View style={styles.sectionHeader}>
                <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                  Today's classes
                </Text>
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {todaysSummaries.length} scheduled
                </Text>
              </View>

              {todaysSummaries.length === 0 ? (
                <Surface
                  elevation={0}
                  style={[
                    styles.noTodayCard,
                    {
                      backgroundColor: theme.custom.surfaceElevated,
                      borderColor: theme.custom.borderSubtle,
                    },
                  ]}
                >
                  <MaterialCommunityIcons
                    name="calendar-blank-outline"
                    size={22}
                    color={theme.colors.onSurfaceVariant}
                  />
                  <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, flex: 1 }}>
                    No classes scheduled for today. Tap any subject below to review or add past records.
                  </Text>
                </Surface>
              ) : (
                todaysSummaries.map((summary) => {
                  const { subject } = summary;
                  const todayRecord = attendanceMap.get(subject.id)?.get(todayStr) ?? null;
                  const dotColor = SUBJECT_COLORS[subject.colorIndex % SUBJECT_COLORS.length];
                  const isSavingThis = savingSubjectId === subject.id;

                  return (
                    <Surface
                      key={`today-${subject.id}`}
                      elevation={0}
                      style={[
                        styles.todayCard,
                        {
                          backgroundColor: theme.custom.surfaceElevated,
                          borderColor: theme.custom.borderSubtle,
                        },
                      ]}
                    >
                      <View style={styles.todayTitleRow}>
                        <View style={styles.todayNameWrap}>
                          <View style={[styles.colorDot, { backgroundColor: dotColor }]} />
                          <Text
                            variant="titleSmall"
                            numberOfLines={1}
                            style={[styles.todayName, { color: theme.colors.onSurface }]}
                          >
                            {subject.name}
                          </Text>
                        </View>
                        <Text
                          variant="labelMedium"
                          style={{ color: theme.custom.zones[summary.zone].accent, fontWeight: '700' }}
                        >
                          {summary.held === 0 ? '—' : `${summary.percentage.toFixed(1)}%`}
                        </Text>
                      </View>

                      <StatusButtons
                        currentStatus={todayRecord?.status ?? null}
                        onSelect={(status) => handleMarkToday(subject.id, status)}
                        disabled={isOffline}
                        savingStatus={isSavingThis ? savingStatus : null}
                        subjectName={subject.name}
                      />
                    </Surface>
                  );
                })
              )}

              <View style={[styles.sectionHeader, { marginTop: 12 }]}>
                <Text variant="titleMedium" style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
                  My subjects
                </Text>
                <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                  {summaries.length} total
                </Text>
              </View>

              {summaries.map((summary) => (
                <SubjectCard
                  key={summary.subject.id}
                  summary={summary}
                  onPress={() =>
                    navigation.navigate('SubjectDetail', { subjectId: summary.subject.id })
                  }
                />
              ))}
            </>
          )}
        </ScrollView>
      )}

      <FAB
        icon="plus"
        label="Add subject"
        onPress={handleOpenAddSubject}
        accessibilityLabel="Add subject"
        style={[
          styles.fab,
          {
            backgroundColor: isOffline ? theme.colors.surfaceVariant : theme.colors.primary,
          },
        ]}
        color={isOffline ? theme.colors.onSurfaceVariant : theme.colors.onPrimary}
      />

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
  loadingCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 96,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  greeting: {
    fontWeight: '800',
    marginTop: 2,
  },
  heroCard: {
    borderRadius: 22,
    padding: 20,
    marginBottom: 20,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  heroOverline: {
    color: 'rgba(255,255,255,0.82)',
    letterSpacing: 0.9,
    fontWeight: '700',
  },
  heroPercent: {
    color: '#FFFFFF',
    fontWeight: '800',
    marginTop: 4,
  },
  heroSub: {
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  heroStatsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 16,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroStatValue: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  heroStatLabel: {
    color: 'rgba(255,255,255,0.82)',
    marginTop: 1,
  },
  heroDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontWeight: '800',
  },
  noTodayCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  todayCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    marginBottom: 12,
    gap: 10,
  },
  todayTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  todayNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  todayName: {
    fontWeight: '700',
    flex: 1,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    borderRadius: 16,
  },
});
