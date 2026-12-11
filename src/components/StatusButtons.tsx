import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { AttendanceStatus } from '../types';
import type { AppTheme } from '../theme';

interface StatusButtonsProps {
  currentStatus: AttendanceStatus | null;
  onSelect: (status: AttendanceStatus) => void;
  disabled?: boolean;
  savingStatus?: AttendanceStatus | null;
  subjectName?: string;
}

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const STATUS_ITEMS: { status: AttendanceStatus; label: string; icon: IconName }[] = [
  { status: 'PRESENT', label: 'Present', icon: 'check' },
  { status: 'ABSENT', label: 'Absent', icon: 'close' },
  { status: 'LEAVE', label: 'Leave', icon: 'calendar-clock' },
  { status: 'CANCELLED', label: 'Cancelled', icon: 'cancel' },
];

export const StatusButtons: React.FC<StatusButtonsProps> = ({
  currentStatus,
  onSelect,
  disabled = false,
  savingStatus = null,
  subjectName,
}) => {
  const theme = useTheme<AppTheme>();

  return (
    <View style={styles.row}>
      {STATUS_ITEMS.map((item) => {
        const isSelected = currentStatus === item.status;
        const isSavingThis = savingStatus === item.status;
        const statusPalette = theme.custom.statuses[item.status];

        return (
          <Pressable
            key={item.status}
            disabled={disabled || savingStatus !== null}
            onPress={() => onSelect(item.status)}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected, disabled: disabled || savingStatus !== null }}
            accessibilityLabel={
              subjectName
                ? `Mark ${subjectName} as ${item.label}`
                : `Mark as ${item.label}`
            }
            style={({ pressed }) => [
              styles.button,
              {
                backgroundColor: isSelected
                  ? statusPalette.color
                  : theme.colors.surfaceVariant,
                borderColor: isSelected
                  ? statusPalette.color
                  : theme.custom.borderSubtle,
                opacity: disabled ? 0.48 : pressed ? 0.8 : 1,
              },
            ]}
          >
            {isSavingThis ? (
              <ActivityIndicator
                size={16}
                color={isSelected ? '#FFFFFF' : statusPalette.color}
              />
            ) : (
              <MaterialCommunityIcons
                name={item.icon}
                size={16}
                color={isSelected ? '#FFFFFF' : statusPalette.color}
              />
            )}
            <Text
              variant="labelSmall"
              numberOfLines={1}
              style={[
                styles.label,
                {
                  color: isSelected ? '#FFFFFF' : theme.colors.onSurface,
                },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  button: {
    flex: 1,
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    paddingVertical: 6,
    gap: 3,
  },
  label: {
    fontWeight: '700',
    fontSize: 11,
    textAlign: 'center',
  },
});
