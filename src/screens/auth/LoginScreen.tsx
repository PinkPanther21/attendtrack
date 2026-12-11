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
import { isFirebaseConfigured } from '../../firebase/config';
import { useNetworkStatus } from '../../hooks/useNetworkStatus';
import type { AppTheme } from '../../theme';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme<AppTheme>();
  const { login } = useAuth();
  const { isOffline } = useNetworkStatus();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const validate = (): boolean => {
    let valid = true;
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

    if (!password) {
      setPasswordError('Password is required.');
      valid = false;
    } else {
      setPasswordError(null);
    }
    return valid;
  };

  const handleLogin = async () => {
    setFormError(null);
    if (!validate()) return;
    if (isOffline) {
      setFormError('No internet connection. Please connect before signing in.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not sign in.');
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
            <View style={styles.brandBlock}>
              <View style={[styles.logoBox, { backgroundColor: theme.colors.primaryContainer }]}>
                <MaterialCommunityIcons
                  name="calendar-check"
                  size={36}
                  color={theme.colors.primary}
                />
              </View>
              <Text variant="headlineMedium" style={[styles.title, { color: theme.colors.onSurface }]}>
                AttendTrack
              </Text>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center' }}>
                Stay on top of your university attendance across devices
              </Text>
            </View>

            {!isFirebaseConfigured && (
              <View
                style={[
                  styles.noticeBox,
                  {
                    backgroundColor: theme.custom.zones.WARNING.bg,
                    borderColor: theme.custom.zones.WARNING.border,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name="cog-outline"
                  size={20}
                  color={theme.custom.zones.WARNING.text}
                />
                <Text variant="bodySmall" style={{ flex: 1, color: theme.custom.zones.WARNING.text }}>
                  Firebase keys are not set. Copy .env.example to .env and add your project configuration.
                </Text>
              </View>
            )}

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
              <Text variant="titleLarge" style={[styles.cardTitle, { color: theme.colors.onSurface }]}>
                Welcome back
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
                  <Text
                    variant="bodySmall"
                    style={{ flex: 1, color: theme.colors.onErrorContainer }}
                  >
                    {formError}
                  </Text>
                </View>
              )}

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
                label="Password"
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (passwordError) setPasswordError(null);
                }}
                mode="outlined"
                secureTextEntry={!showPassword}
                autoComplete="password"
                textContentType="password"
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

              <View style={styles.forgotRow}>
                <Button
                  mode="text"
                  compact
                  onPress={() => navigation.navigate('ForgotPassword', { email: email.trim() })}
                >
                  Forgot password?
                </Button>
              </View>

              <Button
                mode="contained"
                onPress={handleLogin}
                loading={submitting}
                disabled={submitting}
                style={styles.submitButton}
                contentStyle={styles.submitContent}
              >
                Sign In
              </Button>
            </Surface>

            <View style={styles.footerRow}>
              <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
                New to AttendTrack?
              </Text>
              <Button
                mode="text"
                onPress={() => navigation.navigate('Register')}
                disabled={submitting}
              >
                Create account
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
  brandBlock: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBox: {
    width: 68,
    height: 68,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontWeight: '800',
    marginBottom: 4,
  },
  noticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
  },
  card: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1,
  },
  cardTitle: {
    fontWeight: '700',
    marginBottom: 14,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  submitButton: {
    borderRadius: 12,
  },
  submitContent: {
    minHeight: 48,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
});
