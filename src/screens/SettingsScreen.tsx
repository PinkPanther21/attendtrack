import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Avatar,
  Button,
  Dialog,
  Divider,
  IconButton,
  Portal,
  SegmentedButtons,
  Snackbar,
  Surface,
  Switch,
  Text,
  useTheme,
} from 'react-native-paper';
import Constants from 'expo-constants';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSettings } from '../context/SettingsContext';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import { exportAttendanceCsv } from '../services/exportService';
import {
  getScheduledRemindersCount,
  scheduleTestNotification,
  syncAllReminders,
} from '../services/reminderService';
import { seedSampleData } from '../services/seedService';
import type { ThemeMode } from '../types';
import type { AppTheme } from '../theme';
import { OfflineBanner } from '../components/OfflineBanner';

export const SettingsScreen: React.FC = () => {
  const theme = useTheme<AppTheme>();
  const { user, logout } = useAuth();
  const { subjects, attendance } = useData();
  const { settings, updateSettings } = useSettings();
  const { isOffline } = useNetworkStatus();

  const [exporting, setExporting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState<string | null>(null);

  const initials = (user?.displayName || user?.email || 'S')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  const handleToggleReminders = async (enabled: boolean) => {
    await updateSettings({ remindersEnabled: enabled });
    if (!user?.uid) return;
    try {
      const result = await syncAllReminders(user.uid, subjects, enabled);
      if (enabled && !result.permissionGranted) {
        setSnackbarMessage(
          'Notification permission was denied. Enable notifications in your device settings to receive reminders.'
        );
      } else {
        setSnackbarMessage(enabled ? 'Class reminders enabled.' : 'Class reminders turned off.');
      }
    } catch {
      setSnackbarMessage('Updated reminder preference.');
    }
  };

  const handleDefaultPctChange = async (delta: number) => {
    const next = Math.min(100, Math.max(1, settings.defaultRequiredPercentage + delta));
    await updateSettings({ defaultRequiredPercentage: next });
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      await exportAttendanceCsv(subjects, attendance);
    } catch (err) {
      setSnackbarMessage(
        err instanceof Error ? err.message : 'Failed to export CSV.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleSeedData = async () => {
    if (!user?.uid) return;
    if (isOffline) {
      setSnackbarMessage('Connect to the internet before seeding sample data.');
      return;
    }

    setSeeding(true);
    try {
      const res = await seedSampleData(user.uid, subjects);
      setSnackbarMessage(
        `Seeded ${res.createdSubjects} subjects and ${res.createdRecords} attendance records.`
      );
    } catch (err) {
      setSnackbarMessage(
        err instanceof Error ? err.message : 'Failed to seed sample data.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleTestNotification = async () => {
    try {
      const res = await scheduleTestNotification();
      if (!res.permissionGranted) {
        setSnackbarMessage(
          'Notification permission denied. Enable notifications in your device settings.'
        );
        return;
      }
      const count = await getScheduledRemindersCount();
      setSnackbarMessage(
        `Test notification scheduled in 5s! (${count} total reminders queued)`
      );
    } catch (err) {
      setSnackbarMessage(
        err instanceof Error ? err.message : 'Could not schedule test notification.'
      );
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutDialogVisible(false);
    } catch (err) {
      setLogoutDialogVisible(false);
      setSnackbarMessage(
        err instanceof Error ? err.message : 'Could not sign out. Try again.'
      );
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <OfflineBanner />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text variant="headlineSmall" style={[styles.pageTitle, { color: theme.colors.onSurface }]}>
          Settings
        </Text>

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
          <View style={styles.accountRow}>
            <Avatar.Text
              size={48}
              label={initials}
              style={{ backgroundColor: theme.colors.primaryContainer }}
              color={theme.colors.primary}
            />
            <View style={styles.accountInfo}>
              <Text variant="titleMedium" style={{ fontWeight: '700', color: theme.colors.onSurface }}>
                {user?.displayName || 'Student'}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {user?.email || ''}
              </Text>
            </View>
            <Button
              mode="outlined"
              textColor={theme.colors.error}
              style={{ borderColor: theme.colors.error }}
              onPress={() => setLogoutDialogVisible(true)}
            >
              Log out
            </Button>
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
            Appearance
          </Text>
          <SegmentedButtons
            value={settings.themeMode}
            onValueChange={(value) => void updateSettings({ themeMode: value as ThemeMode })}
            buttons={[
              { value: 'system', label: 'System', icon: 'theme-light-dark' },
              { value: 'light', label: 'Light', icon: 'white-balance-sunny' },
              { value: 'dark', label: 'Dark', icon: 'moon-waning-crescent' },
            ]}
          />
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
            Attendance & Reminders
          </Text>

          <View style={styles.settingRow}>
            <View style={styles.settingText}>
              <Text variant="bodyLarge" style={{ fontWeight: '600', color: theme.colors.onSurface }}>
                Count leave as present
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                Include approved leave records in attended classes
              </Text>
            </View>
            <Switch
              value={settings.countLeaveAsPresent}
              onValueChange={(val) => void updateSettings({ countLeaveAsPresent: val })}
              accessibilityLabel="Count leave as present"
            />
          </View>

          <Divider style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingText}>
              <Text variant="bodyLarge" style={{ fontWeight: '600', color: theme.colors.onSurface }}>
                Class reminders
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                Weekly notifications before scheduled classes
              </Text>
            </View>
            <Switch
              value={settings.remindersEnabled}
              onValueChange={(val) => void handleToggleReminders(val)}
              accessibilityLabel="Class reminders"
            />
          </View>

          <Divider style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingText}>
              <Text variant="bodyLarge" style={{ fontWeight: '600', color: theme.colors.onSurface }}>
                Default required percentage
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                Pre-filled target when adding new subjects
              </Text>
            </View>
            <View style={styles.stepperGroup}>
              <IconButton
                icon="minus"
                mode="contained-tonal"
                size={18}
                accessibilityLabel="Decrease default required percentage"
                onPress={() => void handleDefaultPctChange(-5)}
                style={styles.stepperBtn}
              />
              <Text variant="titleMedium" style={styles.stepperValue}>
                {settings.defaultRequiredPercentage}%
              </Text>
              <IconButton
                icon="plus"
                mode="contained-tonal"
                size={18}
                accessibilityLabel="Increase default required percentage"
                onPress={() => void handleDefaultPctChange(5)}
                style={styles.stepperBtn}
              />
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
            Data Export
          </Text>
          <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
            Export all attendance records as a CSV file (subject, date, status).
          </Text>
          <Button
            mode="contained-tonal"
            icon="file-delimited-outline"
            loading={exporting}
            disabled={exporting}
            onPress={handleExportCsv}
            contentStyle={{ minHeight: 48 }}
          >
            Export CSV
          </Button>
        </Surface>

        {__DEV__ && (
          <Surface
            elevation={0}
            style={[
              styles.card,
              {
                backgroundColor: theme.custom.surfaceElevated,
                borderColor: theme.colors.primary,
              },
            ]}
          >
            <Text variant="titleSmall" style={[styles.sectionTitle, { color: theme.colors.primary }]}>
              Developer Testing Tools
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 12 }}>
              Insert 3 sample subjects with ~30 days of mixed attendance for testing Home, Calendar, and Stats.
            </Text>
            <Button
              mode="outlined"
              icon="database-plus-outline"
              loading={seeding}
              disabled={seeding || isOffline}
              onPress={handleSeedData}
              contentStyle={{ minHeight: 48 }}
            >
              Seed Sample Data
            </Button>
            <Button
              mode="outlined"
              icon="bell-ring-outline"
              onPress={handleTestNotification}
              style={{ marginTop: 10 }}
              contentStyle={{ minHeight: 48 }}
            >
              Test Notification (5s)
            </Button>
          </Surface>
        )}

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
            About
          </Text>
          <View style={styles.aboutRow}>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              App
            </Text>
            <Text variant="bodyMedium" style={{ fontWeight: '700', color: theme.colors.onSurface }}>
              AttendTrack
            </Text>
          </View>
          <View style={styles.aboutRow}>
            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              Version
            </Text>
            <Text variant="bodyMedium" style={{ fontWeight: '700', color: theme.colors.onSurface }}>
              {appVersion}
            </Text>
          </View>
        </Surface>
      </ScrollView>

      <Portal>
        <Dialog visible={logoutDialogVisible} onDismiss={() => setLogoutDialogVisible(false)}>
          <Dialog.Title>Log out?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              You will stop receiving class reminders on this device until you sign back in.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setLogoutDialogVisible(false)} disabled={loggingOut}>
              Cancel
            </Button>
            <Button
              textColor={theme.colors.error}
              loading={loggingOut}
              disabled={loggingOut}
              onPress={handleLogout}
            >
              Log out
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>

      <Snackbar
        visible={Boolean(snackbarMessage)}
        onDismiss={() => setSnackbarMessage(null)}
        duration={3500}
      >
        {snackbarMessage}
      </Snackbar>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  pageTitle: {
    fontWeight: '800',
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
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  accountInfo: {
    flex: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: 48,
  },
  settingText: {
    flex: 1,
  },
  divider: {
    marginVertical: 12,
  },
  stepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stepperBtn: {
    width: 44,
    height: 44,
    margin: 0,
  },
  stepperValue: {
    minWidth: 48,
    textAlign: 'center',
    fontWeight: '700',
  },
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
});
