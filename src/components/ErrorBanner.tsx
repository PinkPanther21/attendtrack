import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text, useTheme } from 'react-native-paper';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { AppTheme } from '../theme';

interface ErrorBannerProps {
  message: string | null;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export const ErrorBanner: React.FC<ErrorBannerProps> = ({ message, onRetry, onDismiss }) => {
  const theme = useTheme<AppTheme>();

  if (!message) return null;

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.errorContainer,
          borderColor: theme.colors.error,
        },
      ]}
    >
      <View style={styles.row}>
        <MaterialCommunityIcons
          name="alert-circle-outline"
          size={20}
          color={theme.colors.onErrorContainer}
          style={styles.icon}
        />
        <Text
          variant="bodyMedium"
          style={[styles.message, { color: theme.colors.onErrorContainer }]}
        >
          {message}
        </Text>
      </View>
      {(onRetry || onDismiss) && (
        <View style={styles.actions}>
          {onDismiss && (
            <Button
              mode="text"
              compact
              textColor={theme.colors.onErrorContainer}
              onPress={onDismiss}
            >
              Dismiss
            </Button>
          )}
          {onRetry && (
            <Button
              mode="contained-tonal"
              compact
              buttonColor={theme.colors.error}
              textColor="#FFFFFF"
              onPress={onRetry}
            >
              Retry
            </Button>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  icon: {
    marginRight: 10,
    marginTop: 2,
  },
  message: {
    flex: 1,
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 8,
    gap: 8,
  },
});
