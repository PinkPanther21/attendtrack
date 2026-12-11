import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '../firebase/config';
import { mapAuthError } from './errorMapper';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

const toAuthUser = (user: User | null): AuthUser | null => {
  if (!user) return null;
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
  };
};

export const subscribeToAuthChanges = (callback: (user: AuthUser | null) => void): (() => void) => {
  return onAuthStateChanged(auth, (firebaseUser) => {
    callback(toAuthUser(firebaseUser));
  });
};

export const loginUser = async (email: string, password: string): Promise<AuthUser> => {
  try {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    return {
      uid: credential.user.uid,
      email: credential.user.email,
      displayName: credential.user.displayName,
    };
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
};

export const registerUser = async (
  displayName: string,
  email: string,
  password: string
): Promise<AuthUser> => {
  try {
    const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const trimmedName = displayName.trim();
    if (trimmedName) {
      await updateProfile(credential.user, { displayName: trimmedName });
    }
    return {
      uid: credential.user.uid,
      email: credential.user.email,
      displayName: trimmedName || credential.user.displayName,
    };
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
};

export const sendResetPassword = async (email: string): Promise<void> => {
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
};

export const logoutUser = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch (error) {
    throw new Error(mapAuthError(error));
  }
};
