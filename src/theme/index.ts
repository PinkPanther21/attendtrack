import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';
import type { Zone } from '../domain/attendanceCalculator';
import type { AttendanceStatus } from '../types';

export interface ZoneThemeColors {
  bg: string;
  text: string;
  border: string;
  accent: string;
}

export interface AppCustomColors {
  zones: Record<Zone, ZoneThemeColors>;
  statuses: Record<AttendanceStatus, { color: string; bg: string; label: string }>;
  surfaceElevated: string;
  borderSubtle: string;
  textMuted: string;
  heroGradient: [string, string];
  chartGrid: string;
  chartLabel: string;
}

export type AppTheme = MD3Theme & {
  custom: AppCustomColors;
};

export const SUBJECT_COLORS = [
  '#0F766E', // Deep Teal
  '#2563EB', // Cobalt Blue
  '#7C3AED', // Indigo Violet
  '#DB2777', // Rose
  '#D97706', // Amber
  '#059669', // Emerald
  '#0891B2', // Cyan
  '#4F46E5', // Indigo
];

export const SUBJECT_COLOR_NAMES = [
  'Teal',
  'Blue',
  'Violet',
  'Rose',
  'Amber',
  'Emerald',
  'Cyan',
  'Indigo',
];

export const lightTheme: AppTheme = {
  ...MD3LightTheme,
  roundness: 16,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#0F766E',
    onPrimary: '#FFFFFF',
    primaryContainer: '#CCFBF1',
    onPrimaryContainer: '#042F2E',
    secondary: '#0369A1',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#E0F2FE',
    onSecondaryContainer: '#0C4A6E',
    tertiary: '#6366F1',
    background: '#F4F7F9',
    surface: '#FFFFFF',
    surfaceVariant: '#EBF1F5',
    onSurface: '#0F172A',
    onSurfaceVariant: '#475569',
    outline: '#CBD5E1',
    outlineVariant: '#E2E8F0',
    error: '#DC2626',
    errorContainer: '#FEE2E2',
    onErrorContainer: '#7F1D1D',
  },
  custom: {
    zones: {
      SAFE: {
        bg: '#DCFCE7',
        text: '#166534',
        border: '#86EFAC',
        accent: '#16A34A',
      },
      WARNING: {
        bg: '#FEF3C7',
        text: '#92400E',
        border: '#FCD34D',
        accent: '#D97706',
      },
      DANGER: {
        bg: '#FEE2E2',
        text: '#991B1B',
        border: '#FCA5A5',
        accent: '#DC2626',
      },
      NO_DATA: {
        bg: '#F1F5F9',
        text: '#475569',
        border: '#CBD5E1',
        accent: '#64748B',
      },
    },
    statuses: {
      PRESENT: { color: '#16A34A', bg: '#DCFCE7', label: 'Present' },
      ABSENT: { color: '#DC2626', bg: '#FEE2E2', label: 'Absent' },
      LEAVE: { color: '#0284C7', bg: '#E0F2FE', label: 'Leave' },
      CANCELLED: { color: '#64748B', bg: '#F1F5F9', label: 'Cancelled' },
    },
    surfaceElevated: '#FFFFFF',
    borderSubtle: '#E2E8F0',
    textMuted: '#64748B',
    heroGradient: ['#0F766E', '#0E7490'],
    chartGrid: '#E2E8F0',
    chartLabel: '#334155',
  },
};

export const darkTheme: AppTheme = {
  ...MD3DarkTheme,
  roundness: 16,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#2DD4BF',
    onPrimary: '#042F2E',
    primaryContainer: '#115E59',
    onPrimaryContainer: '#CCFBF1',
    secondary: '#38BDF8',
    onSecondary: '#082F49',
    secondaryContainer: '#075985',
    onSecondaryContainer: '#E0F2FE',
    tertiary: '#818CF8',
    background: '#0B1120',
    surface: '#111827',
    surfaceVariant: '#1E293B',
    onSurface: '#F8FAFC',
    onSurfaceVariant: '#94A3B8',
    outline: '#334155',
    outlineVariant: '#1E293B',
    error: '#F87171',
    errorContainer: '#450A0A',
    onErrorContainer: '#FECACA',
  },
  custom: {
    zones: {
      SAFE: {
        bg: '#052E16',
        text: '#86EFAC',
        border: '#166534',
        accent: '#4ADE80',
      },
      WARNING: {
        bg: '#451A03',
        text: '#FDE68A',
        border: '#92400E',
        accent: '#FBBF24',
      },
      DANGER: {
        bg: '#450A0A',
        text: '#FCA5A5',
        border: '#991B1B',
        accent: '#F87171',
      },
      NO_DATA: {
        bg: '#1E293B',
        text: '#CBD5E1',
        border: '#334155',
        accent: '#94A3B8',
      },
    },
    statuses: {
      PRESENT: { color: '#4ADE80', bg: '#052E16', label: 'Present' },
      ABSENT: { color: '#F87171', bg: '#450A0A', label: 'Absent' },
      LEAVE: { color: '#38BDF8', bg: '#082F49', label: 'Leave' },
      CANCELLED: { color: '#94A3B8', bg: '#1E293B', label: 'Cancelled' },
    },
    surfaceElevated: '#172033',
    borderSubtle: '#1E293B',
    textMuted: '#94A3B8',
    heroGradient: ['#115E59', '#155E75'],
    chartGrid: '#334155',
    chartLabel: '#CBD5E1',
  },
};
