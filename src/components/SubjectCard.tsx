import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ProgressBar, Text, useTheme } from 'react-native-paper';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { SubjectSummary } from '../types';
import { formatZoneStatusMessage } from '../domain/attendanceCalculator';
import { SUBJECT_COLORS, type AppTheme } from '../theme';
import { formatClassDaysSummary } from '../utils/dateUtils';
import { ZoneChip } from './ZoneChip';

interface SubjectCardProps {
  summary: SubjectSummary;
  onPress: () => void;
}

export const SubjectCard: React.FC<SubjectCardProps> = ({ summary, onPress }) => {
  const theme = useTheme<AppTheme>();
  const { subject, percentage, attended, held, zone } = summary;
  const accentColor = SUBJECT_COLORS[subject.colorIndex % SUBJECT_COLORS.length];
  const zoneColors = theme.custom.zones[zone];
  const statusLine = formatZoneStatusMessage(summary, subject.requiredPercentage);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${subject.name}, ${percentage.toFixed(1)} percent, ${zone}`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.custom.surfaceElevated,
          borderColor: theme.custom.borderSubtle,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View style={[styles.accentBar, { backgroundColor: accentColor }]} />
      <View style={styles.content}>
        <View style={styles.topRow}>
          <View style={styles.titleBlock}>
            <Text
              variant="titleMedium"
              numberOfLines={1}
              style={[styles.name, { color: theme.colors.onSurface }]}
            >
              {subject.name}
            </Text>
            <Text
              variant="bodySmall"
              numberOfLines={1}
              style={{ color: theme.colors.onSurfaceVariant, marginTop: 2 }}
            >
              {formatClassDaysSummary(subject.classDays)} · Target {subject.requiredPercentage}%
            </Text>
          </View>
          <View style={styles.rightStats}>
            <Text
              variant="headlineSmall"
              style={[styles.percent, { color: zoneColors.accent }]}
            >
              {held === 0 ? '—' : `${percentage.toFixed(1)}%`}
            </Text>
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {attended}/{held} held
            </Text>
          </View>
        </View>

        <ProgressBar
          progress={held === 0 ? 0 : Math.min(1, Math.max(0, percentage / 100))}
          color={zoneColors.accent}
          style={[styles.progress, { backgroundColor: theme.colors.surfaceVariant }]}
        />

        <View style={styles.bottomRow}>
          <ZoneChip zone={zone} compact />
          <View style={styles.messageRow}>
            <Text
              variant="bodySmall"
              numberOfLines={1}
              style={[styles.message, { color: theme.colors.onSurfaceVariant }]}
            >
              {statusLine}
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={18}
              color={theme.colors.onSurfaceVariant}
            />
          </View>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 12,
    elevation: 1,
  },
  accentBar: {
    width: 6,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  titleBlock: {
    flex: 1,
  },
  name: {
    fontWeight: '700',
  },
  rightStats: {
    alignItems: 'flex-end',
  },
  percent: {
    fontWeight: '800',
    lineHeight: 28,
  },
  progress: {
    height: 6,
    borderRadius: 999,
    marginTop: 12,
    marginBottom: 12,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  messageRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 2,
  },
  message: {
    textAlign: 'right',
    flexShrink: 1,
  },
});
