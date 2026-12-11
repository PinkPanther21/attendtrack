import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { Zone } from '../domain/attendanceCalculator';
import type { AppTheme } from '../theme';

interface ZoneChipProps {
  zone: Zone;
  compact?: boolean;
}

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const ZONE_META: Record<Zone, { label: string; icon: IconName }> = {
  SAFE: { label: 'SAFE', icon: 'check-circle' },
  WARNING: { label: 'WARNING', icon: 'alert' },
  DANGER: { label: 'DANGER', icon: 'alert-octagon' },
  NO_DATA: { label: 'NO DATA', icon: 'minus-circle-outline' },
};

export const ZoneChip: React.FC<ZoneChipProps> = ({ zone, compact = false }) => {
  const theme = useTheme<AppTheme>();
  const colors = theme.custom.zones[zone];
  const meta = ZONE_META[zone];

  return (
    <View
      accessibilityLabel={`Attendance status: ${meta.label}`}
      style={[
        styles.chip,
        compact && styles.chipCompact,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
        },
      ]}
    >
      <MaterialCommunityIcons
        name={meta.icon}
        size={compact ? 12 : 14}
        color={colors.text}
        style={styles.icon}
      />
      <Text
        variant="labelSmall"
        style={[
          styles.label,
          compact && styles.labelCompact,
          { color: colors.text },
        ]}
      >
        {meta.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  chipCompact: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  icon: {
    marginRight: 4,
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  labelCompact: {
    fontSize: 10,
  },
});
