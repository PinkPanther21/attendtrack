import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import type { AppTheme } from '../theme';

export const OfflineBanner: React.FC = () => {
  const { isOffline } = useNetworkStatus();
  const theme = useTheme<AppTheme>();

  if (!isOffline) return null;

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.banner,
        {
          backgroundColor: theme.custom.zones.WARNING.bg,
          borderColor: theme.custom.zones.WARNING.border,
        },
      ]}
    >
      <MaterialCommunityIcons
        name="wifi-off"
        size={20}
        color={theme.custom.zones.WARNING.text}
        style={styles.icon}
      />
      <View style={styles.textWrap}>
        <Text variant="labelLarge" style={{ color: theme.custom.zones.WARNING.text, fontWeight: '700' }}>
          No internet connection
        </Text>
        <Text variant="bodySmall" style={{ color: theme.custom.zones.WARNING.text }}>
          Connect to the internet to load or save attendance changes.
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  icon: {
    marginRight: 10,
  },
  textWrap: {
    flex: 1,
  },
});
