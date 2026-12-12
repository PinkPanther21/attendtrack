import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { Subject } from '../types';
import { updateSubjectNotificationIds } from './subjectService';

export const CLASS_REMINDERS_CHANNEL_ID = 'class-reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const ensureNotificationChannel = async (): Promise<boolean> => {
  if (Platform.OS !== 'android') return false;

  try {
    const existing = await Notifications.getNotificationChannelAsync(CLASS_REMINDERS_CHANNEL_ID);
    if (existing) return true;
  } catch {
    // Ignore lookup failure and attempt creation
  }

  try {
    await Notifications.setNotificationChannelAsync(CLASS_REMINDERS_CHANNEL_ID, {
      name: 'Class reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#0F766E',
    });
    return true;
  } catch {
    try {
      await Notifications.setNotificationChannelAsync(CLASS_REMINDERS_CHANNEL_ID, {
        name: 'Class reminders',
        importance: Notifications.AndroidImportance.HIGH,
      });
      return true;
    } catch {
      // Expo Go on some Android builds rejects setNotificationChannelAsync; schedule without channelId
      return false;
    }
  }
};

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.status === 'granted') {
    return true;
  }
  const requested = await Notifications.requestPermissionsAsync();
  return requested.status === 'granted';
};

export const cancelNotificationIds = async (ids: string[]): Promise<void> => {
  if (Platform.OS === 'web' || ids.length === 0) return;
  await Promise.all(
    ids.map(async (id) => {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch {
        // Ignore already-cancelled or missing notification ids
      }
    })
  );
};

export const cancelAllReminders = async (): Promise<void> => {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch {
    // Ignore errors during cleanup/logout
  }
};

export interface ScheduleResult {
  notificationIds: string[];
  permissionGranted: boolean;
  schedulingFailed?: boolean;
}

const parseReminderTime = (timeStr: string): { hour: number; minute: number } | null => {
  const parts = timeStr.split(':');
  if (parts.length !== 2) return null;
  const hour = Number.parseInt(parts[0], 10);
  const minute = Number.parseInt(parts[1], 10);
  if (
    Number.isNaN(hour) ||
    Number.isNaN(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }
  return { hour, minute };
};

export const scheduleSubjectReminders = async (
  subject: Pick<Subject, 'id' | 'name' | 'classDays' | 'reminderTime' | 'notificationIds'>,
  remindersEnabled: boolean
): Promise<ScheduleResult> => {
  await cancelNotificationIds(subject.notificationIds);

  if (
    Platform.OS === 'web' ||
    !remindersEnabled ||
    !subject.reminderTime ||
    subject.classDays.length === 0
  ) {
    return { notificationIds: [], permissionGranted: true };
  }

  const parsedTime = parseReminderTime(subject.reminderTime);
  if (!parsedTime) {
    return { notificationIds: [], permissionGranted: true };
  }

  const granted = await requestNotificationPermission();
  if (!granted) {
    return { notificationIds: [], permissionGranted: false };
  }

  const channelReady = await ensureNotificationChannel();
  const scheduledIds: string[] = [];

  try {
    for (const isoDay of subject.classDays) {
      // Convert ISO weekday (1=Mon..7=Sun) to Expo weekday (1=Sun..7=Sat)
      const expoWeekday = (isoDay % 7) + 1;
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Class reminder',
          body: `${subject.name} starts soon. Tap to mark attendance.`,
          data: { subjectId: subject.id, screen: 'Home' },
          sound: true,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: expoWeekday,
          hour: parsedTime.hour,
          minute: parsedTime.minute,
          ...(channelReady ? { channelId: CLASS_REMINDERS_CHANNEL_ID } : {}),
        },
      });
      scheduledIds.push(id);
    }

    return { notificationIds: scheduledIds, permissionGranted: true };
  } catch (err) {
    console.warn('[reminderService] Failed to schedule reminders:', err);
    await cancelNotificationIds(scheduledIds);
    return {
      notificationIds: [],
      permissionGranted: true,
      schedulingFailed: true,
    };
  }
};

export const syncAllReminders = async (
  uid: string,
  subjects: Subject[],
  remindersEnabled: boolean
): Promise<{ permissionGranted: boolean }> => {
  if (Platform.OS === 'web') return { permissionGranted: true };

  await cancelAllReminders();

  if (!remindersEnabled) {
    await Promise.all(
      subjects
        .filter((s) => s.notificationIds.length > 0)
        .map((s) => updateSubjectNotificationIds(uid, s.id, []))
    );
    return { permissionGranted: true };
  }

  const hasAnyReminder = subjects.some((s) => s.reminderTime !== null && s.classDays.length > 0);
  if (!hasAnyReminder) {
    return { permissionGranted: true };
  }

  const granted = await requestNotificationPermission();
  if (!granted) {
    return { permissionGranted: false };
  }

  for (const subject of subjects) {
    if (!subject.reminderTime || subject.classDays.length === 0) {
      if (subject.notificationIds.length > 0) {
        await updateSubjectNotificationIds(uid, subject.id, []);
      }
      continue;
    }

    const { notificationIds } = await scheduleSubjectReminders(
      { ...subject, notificationIds: [] },
      true
    );
    await updateSubjectNotificationIds(uid, subject.id, notificationIds);
  }

  return { permissionGranted: true };
};

export const getScheduledRemindersCount = async (): Promise<number> => {
  if (Platform.OS === 'web') return 0;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled.length;
};

export const scheduleTestNotification = async (): Promise<{
  permissionGranted: boolean;
}> => {
  if (Platform.OS === 'web') {
    return { permissionGranted: false };
  }
  const granted = await requestNotificationPermission();
  if (!granted) {
    return { permissionGranted: false };
  }
  const channelReady = await ensureNotificationChannel();
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Class reminder',
      body: 'Test notification — tap to open AttendTrack Home.',
      data: { screen: 'Home' },
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      repeats: false,
      ...(channelReady ? { channelId: CLASS_REMINDERS_CHANNEL_ID } : {}),
    },
  });
  return { permissionGranted: true };
};
