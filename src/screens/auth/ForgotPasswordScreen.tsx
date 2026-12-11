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

type Props = NativeStackScreenProps<AuthStackParamList, 'ForgotPassword'>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const ForgotPasswordScreen: React.FC<Props> = ({ navigation, route }) => {
  const theme = useTheme<AppTheme>();
  const { resetPassword } = useAuth();
  const { isOffline } = useNetworkStatus();

  const [email, setEmail] = useState(route.params?.email ?? '');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setFormError(null);
    setSent(false);
    const trimmed = email.trim();
    if (!trimmed) {
      setEmailError('Email is required.');
      return;
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      setEmailError('Enter a valid email address.');
      return;
    }
    setEmailError(null);

    if (isOffline) {
      setFormError('No internet connection. Please connect before resetting your password.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(trimmed);
      setSent(true);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not send reset email.');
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
                Reset password
              </Text>
              <Text variant="bodyMedium" style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
                Enter your email and we will send you a password reset link.
              </Text>

              {formError && (
                <View
                  accessibilityRole="alert"
                  style={[styles.bannerBox, { backgroundColor: theme.colors.errorContainer }]}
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

              {sent && (
                <View
                  accessibilityRole="alert"
                  style={[styles.bannerBox, { backgroundColor: theme.custom.zones.SAFE.bg }]}
                >
                  <MaterialCommunityIcons
                    name="check-circle"
                    size={18}
                    color={theme.custom.zones.SAFE.text}
                  />
                  <Text variant="bodySmall" style={{ flex: 1, color: theme.custom.zones.SAFE.text }}>
                    Password reset email sent! Check your inbox and spam folder.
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
                error={Boolean(emailError)}
                left={<TextInput.Icon icon="email-outline" />}
              />
              <HelperText type="error" visible={Boolean(emailError)}>
                {emailError}
              </HelperText>

              <Button
                mode="contained"
                onPress={handleSubmit}
                loading={submitting}
                disabled={submitting}
                style={styles.submitButton}
                contentStyle={styles.submitContent}
              >
                Send Reset Link
              </Button>
            </Surface>

            <Button mode="text" onPress={() => navigation.goBack()} style={styles.backButton}>
              Back to Sign In
            </Button>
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
  bannerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
  },
  submitButton: {
    marginTop: 6,
    borderRadius: 12,
  },
  submitContent: {
    minHeight: 48,
  },
  backButton: {
    marginTop: 14,
  },
});
