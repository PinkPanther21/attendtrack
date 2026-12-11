import AsyncStorage from '@react-native-async-storage/async-storage';
import type { AppSettings, ThemeMode } from '../types';

const SETTINGS_STORAGE_KEY = '@attendtrack/settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'system',
  countLeaveAsPresent: false,
  remindersEnabled: true,
  defaultRequiredPercentage: 75,
};

const VALID_THEMES: ReadonlySet<ThemeMode> = new Set(['system', 'light', 'dark']);

export const loadSettings = async (): Promise<AppSettings> => {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      themeMode:
        parsed.themeMode && VALID_THEMES.has(parsed.themeMode)
          ? parsed.themeMode
          : DEFAULT_SETTINGS.themeMode,
      countLeaveAsPresent:
        typeof parsed.countLeaveAsPresent === 'boolean'
          ? parsed.countLeaveAsPresent
          : DEFAULT_SETTINGS.countLeaveAsPresent,
      remindersEnabled:
        typeof parsed.remindersEnabled === 'boolean'
          ? parsed.remindersEnabled
          : DEFAULT_SETTINGS.remindersEnabled,
      defaultRequiredPercentage:
        typeof parsed.defaultRequiredPercentage === 'number' &&
        parsed.defaultRequiredPercentage >= 1 &&
        parsed.defaultRequiredPercentage <= 100
          ? Math.round(parsed.defaultRequiredPercentage)
          : DEFAULT_SETTINGS.defaultRequiredPercentage,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
};

export const saveSettings = async (settings: AppSettings): Promise<void> => {
  await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
};
