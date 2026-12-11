import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, HelperText, Surface, Text, TextInput, useTheme } from 'react-native-paper';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../navigation/types';
import { useAuth } from '../../context/AuthContext';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import type { AppTheme } from '../../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme<AppTheme>();
  const { register } = useAuth();
  const { isOffline } = useNetworkStatus();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const validate = (): boolean => {
    let valid = true;

    if (!displayName.trim()) {
      setNameError('Display name is required.');
      valid = false;
    } else {
      setNameError(null);
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError('Email is required.');
      valid = false;
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      setEmailError('Enter a valid email address.');
      valid = false;
    } else {
      setEmailError(null);
    }

    if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      valid = false;
    } else {
      setPasswordError(null);
    }

    if (confirmPassword !== password) {
      setConfirmError('Passwords do not match.');
      valid = false;
    } else {
      setConfirmError(null);
    }

    return valid;
  };

  const handleRegister = async () => {
    setFormError(null);
    if (!validate()) return;
    if (isOffline) {
      setFormError('No internet connection. Please connect before creating an account.');
      return;
    }

    setSubmitting(true);
    try {
      await register(displayName, email, password);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.container}>
            <Surface
              elevation={1}
              style={[
                styles.card,
                {
                  backgroundColor: theme.custom.surfaceElevated,
                  borderColor: theme.custom.borderSubtle,
                },
              ]}
            >
              <Text variant="headlineSmall" style={[styles.title, { color: theme.colors.onSurface }]}>
                Create account
              </Text>
              <Text variant="bodyMedium" style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
                Sync your subjects and attendance securely with Firebase
              </Text>

              {formError && (
                <View
                  accessibilityRole="alert"
                  style={[styles.errorBox, { backgroundColor: theme.colors.errorContainer }]}
                >
                  <MaterialCommunityIcons
                    name="alert-circle"
                    size={18}
                    color={theme.colors.onErrorContainer}
                  />
                  <Text variant="bodySmall" style={{ flex: 1, color: theme.colors.onErrorContainer }}>
                    {formError}
                  </Text>
                </View>
              )}

              <TextInput
                label="Display name"
                value={displayName}
                onChangeText={(text) => {
                  setDisplayName(text);
                  if (nameError) setNameError(null);
                }}
                mode="outlined"
                autoCapitalize="words"
                textContentType="name"
                error={Boolean(nameError)}
                left={<TextInput.Icon icon="account-outline" />}
              />
              <HelperText type="error" visible={Boolean(nameError)}>
                {nameError}
              </HelperText>

              <TextInput
                label="Email"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (emailError) setEmailError(null);
                }}
                mode="outlined"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                error={Boolean(emailError)}
                left={<TextInput.Icon icon="email-outline" />}
              />
              <HelperText type="error" visible={Boolean(emailError)}>
                {emailError}
              </HelperText>

              <TextInput
                label="Password (min 6 characters)"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (passwordError) setPasswordError(null);
                }}
                mode="outlined"
                secureTextEntry={!showPassword}
                textContentType="newPassword"
                error={Boolean(passwordError)}
                left={<TextInput.Icon icon="lock-outline" />}
                right={
                  <TextInput.Icon
                    icon={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    onPress={() => setShowPassword((v) => !v)}
                  />
                }
              />
              <HelperText type="error" visible={Boolean(passwordError)}>
                {passwordError}
              </HelperText>

              <TextInput
                label="Confirm password"
                value={confirmPassword}
                onChangeText={(text) => {
                  setConfirmPassword(text);
                  if (confirmError) setConfirmError(null);
                }}
                mode="outlined"
                secureTextEntry={!showPassword}
                textContentType="newPassword"
                error={Boolean(confirmError)}
                left={<TextInput.Icon icon="lock-check-outline" />}
              />
              <HelperText type="error" visible={Boolean(confirmError)}>
                {confirmError}
              </HelperText>

              <Button
                mode="contained"
                onPress={handleRegister}
                loading={submitting}
                disabled={submitting}
                style={styles.submitButton}
                contentStyle={styles.submitContent}
              >
                Create Account
              </Button>
            </Surface>

            <View style={styles.footerRow}>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                Already have an account?
              </Text>
              <Button mode="text" onPress={() => navigation.goBack()} disabled={submitting}>
                Sign in
              </Button>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  card: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
  },
  title: {
    fontWeight: '800',
    marginBottom: 4,
  },
  subtitle: {
    marginBottom: 16,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  submitButton: {
    marginTop: 8,
    borderRadius: 12,
  },
  submitContent: {
    minHeight: 48,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
  },
});
