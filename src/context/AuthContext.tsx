import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  loginUser,
  logoutUser,
  registerUser,
  sendResetPassword,
  subscribeToAuthChanges,
  type AuthUser,
} from '../services/authService';
import { cancelAllReminders } from '../services/reminderService';

interface AuthContextValue {
  user: AuthUser | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (displayName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((authUser) => {
      setUser(authUser);
      setInitializing(false);
    });
    return unsubscribe;
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const signedInUser = await loginUser(email, password);
    setUser(signedInUser);
  }, []);

  const register = useCallback(async (displayName: string, email: string, password: string) => {
    const createdUser = await registerUser(displayName, email, password);
    setUser(createdUser);
  }, []);

  const logout = useCallback(async () => {
    await cancelAllReminders();
    await logoutUser();
    setUser(null);
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    await sendResetPassword(email);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initializing,
      login,
      register,
      logout,
      resetPassword,
    }),
    [user, initializing, login, register, logout, resetPassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
