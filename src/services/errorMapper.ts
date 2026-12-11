const AUTH_ERROR_MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/user-disabled': 'This account has been disabled. Please contact support.',
  'auth/user-not-found': 'No account found with this email address.',
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/invalid-credential': 'Incorrect email or password. Please check your credentials.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/weak-password': 'Password is too weak. Please use at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment before trying again.',
  'auth/network-request-failed': 'Network error. Please check your internet connection and try again.',
  'auth/operation-not-allowed': 'Email/password sign-in is not enabled for this project.',
  'auth/requires-recent-login': 'Please sign out and sign back in to complete this action.',
  'auth/invalid-api-key': 'Firebase configuration is invalid or missing. Check your .env file.',
  'auth/configuration-not-found': 'Firebase Authentication is not configured. Enable Email/Password in Firebase Console.',
};

const FIRESTORE_ERROR_MESSAGES: Record<string, string> = {
  'permission-denied':
    'Permission denied by Firestore. Make sure your Firestore rules are published.',
  'unavailable':
    'Firestore is temporarily unavailable or offline. Check your internet connection and try again.',
  'unauthenticated': 'Your session has expired. Please sign in again.',
  'not-found':
    'Firestore database or document was not found. Ensure Cloud Firestore is created in Firebase Console.',
  'failed-precondition':
    'Firestore could not complete this request. Check that Cloud Firestore is enabled in Firebase Console.',
  'deadline-exceeded': 'Request timed out. Please check your connection and try again.',
  'resource-exhausted': 'Too many requests right now. Please try again shortly.',
  'invalid-argument': 'Invalid data format sent to Firestore.',
  'cancelled': 'The operation was cancelled.',
};

function extractErrorCode(error: unknown): string | null {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === 'string') {
      return code.replace(/^firestore\//, '');
    }
  }
  return null;
}

export function mapAuthError(error: unknown): string {
  const code = extractErrorCode(error);
  if (code && AUTH_ERROR_MESSAGES[code]) {
    return AUTH_ERROR_MESSAGES[code];
  }
  return 'Unable to complete authentication. Please check your details and try again.';
}

export function mapFirestoreError(
  error: unknown,
  fallback = 'Something went wrong while syncing your data.'
): string {
  const code = extractErrorCode(error);
  if (code && FIRESTORE_ERROR_MESSAGES[code]) {
    return FIRESTORE_ERROR_MESSAGES[code];
  }
  if (code && AUTH_ERROR_MESSAGES[code]) {
    return AUTH_ERROR_MESSAGES[code];
  }

  if (error instanceof Error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('offline') || lower.includes('network')) {
      return 'Could not reach Firestore. Check your internet connection and try again.';
    }
    if (lower.includes('permission') || lower.includes('insufficient')) {
      return FIRESTORE_ERROR_MESSAGES['permission-denied'];
    }
  }

  return fallback;
}
