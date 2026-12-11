import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { AttendanceRecord, Subject } from '../types';
import { useAuth } from './AuthContext';
import { useSettings } from './SettingsContext';
import { subscribeToSubjects } from '../services/subjectService';
import { subscribeToAttendance } from '../services/attendanceService';
import { syncAllReminders } from '../services/reminderService';

interface DataContextValue {
  subjects: Subject[];
  attendance: AttendanceRecord[];
  loading: boolean;
  error: string | null;
  clearError: () => void;
  retrySync: () => void;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const { settings, loading: settingsLoading } = useSettings();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [subjectsLoaded, setSubjectsLoaded] = useState(false);
  const [attendanceLoaded, setAttendanceLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncNonce, setSyncNonce] = useState(0);

  const syncedRemindersUidRef = useRef<string | null>(null);

  useEffect(() => {
    const uid = user?.uid;
    if (!uid) {
      setSubjects([]);
      setAttendance([]);
      setSubjectsLoaded(false);
      setAttendanceLoaded(false);
      setError(null);
      syncedRemindersUidRef.current = null;
      return;
    }

    let isActive = true;
    setSubjectsLoaded(false);
    setAttendanceLoaded(false);
    setError(null);

    const unsubSubjects = subscribeToSubjects(
      uid,
      (items) => {
        if (!isActive) return;
        setSubjects(items);
        setSubjectsLoaded(true);
        setError(null);
      },
      (message) => {
        if (!isActive) return;
        setSubjectsLoaded(true);
        setError(message);
      }
    );

    const unsubAttendance = subscribeToAttendance(
      uid,
      (records) => {
        if (!isActive) return;
        setAttendance(records);
        setAttendanceLoaded(true);
        setError(null);
      },
      (message) => {
        if (!isActive) return;
        setAttendanceLoaded(true);
        setError(message);
      }
    );

    return () => {
      isActive = false;
      unsubSubjects();
      unsubAttendance();
    };
  }, [user?.uid, syncNonce]);

  // Reschedule all local reminders once after login when subjects & settings have loaded.
  useEffect(() => {
    const uid = user?.uid;
    if (!uid || !subjectsLoaded || settingsLoading) return;
    if (syncedRemindersUidRef.current === uid) return;

    syncedRemindersUidRef.current = uid;
    void syncAllReminders(uid, subjects, settings.remindersEnabled).catch(() => {
      // Non-fatal: reminders are best-effort local notifications
    });
  }, [user?.uid, subjectsLoaded, settingsLoading, subjects, settings.remindersEnabled]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const retrySync = useCallback(() => {
    setSyncNonce((n) => n + 1);
  }, []);

  const loading = Boolean(user?.uid) && (!subjectsLoaded || !attendanceLoaded);

  const value = useMemo<DataContextValue>(
    () => ({
      subjects,
      attendance,
      loading,
      error,
      clearError,
      retrySync,
    }),
    [subjects, attendance, loading, error, clearError, retrySync]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

export const useData = (): DataContextValue => {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error('useData must be used within a DataProvider');
  }
  return ctx;
};
