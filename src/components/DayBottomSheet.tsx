import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Divider, IconButton, Text, useTheme } from 'react-native-paper';
import type { AttendanceRecord, AttendanceStatus, Subject } from '../types';
import { SUBJECT_COLORS, type AppTheme } from '../theme';
import { formatDisplayDate } from '../utils/dateUtils';
import { StatusButtons } from './StatusButtons';

interface DayBottomSheetProps {
  visible: boolean;
  date: string | null;
  subjects: Subject[];
  attendanceMap: Map<string, Map<string, AttendanceRecord>>;
  isOffline: boolean;
  savingKey: string | null;
  onMark: (subjectId: string, date: string, status: AttendanceStatus) => void;
  onDelete: (recordId: string, key: string) => void;
  onClose: () => void;
}

export const DayBottomSheet: React.FC<DayBottomSheetProps> = ({
  visible,
  date,
  subjects,
  attendanceMap,
  isOffline,
  savingKey,
  onMark,
  onDelete,
  onClose,
}) => {
  const theme = useTheme<AppTheme>();

  if (!date) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={onClose} accessibilityLabel="Close day details" />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.custom.borderSubtle,
            },
          ]}
        >
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: theme.colors.outline }]} />
          </View>
          <View style={styles.header}>
            <View style={styles.headerText}>
              <Text variant="titleMedium" style={{ fontWeight: '700', color: theme.colors.onSurface }}>
                {formatDisplayDate(date)}
              </Text>
              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                Update or record attendance for this date
              </Text>
            </View>
            <IconButton
              icon="close"
              onPress={onClose}
              accessibilityLabel="Close sheet"
            />
          </View>
          <Divider />

          <ScrollView contentContainerStyle={styles.listContent}>
            {subjects.length === 0 ? (
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.onSurfaceVariant, textAlign: 'center', paddingVertical: 24 }}
              >
                No subjects match your current filter.
              </Text>
            ) : (
              subjects.map((subject) => {
                const record = attendanceMap.get(subject.id)?.get(date) ?? null;
                const key = `${subject.id}_${date}`;
                const isSavingThis = savingKey === key;
                const dotColor = SUBJECT_COLORS[subject.colorIndex % SUBJECT_COLORS.length];

                return (
                  <View
                    key={subject.id}
                    style={[
                      styles.subjectRow,
                      {
                        backgroundColor: theme.custom.surfaceElevated,
                        borderColor: theme.custom.borderSubtle,
                      },
                    ]}
                  >
                    <View style={styles.subjectHeader}>
                      <View style={styles.subjectTitleWrap}>
                        <View style={[styles.dot, { backgroundColor: dotColor }]} />
                        <Text
                          variant="titleSmall"
                          numberOfLines={1}
                          style={{ fontWeight: '700', color: theme.colors.onSurface, flex: 1 }}
                        >
                          {subject.name}
                        </Text>
                      </View>
                      {record && (
                        <Button
                          mode="text"
                          compact
                          disabled={isOffline || isSavingThis}
                          textColor={theme.colors.error}
                          onPress={() => onDelete(record.id, key)}
                        >
                          Clear
                        </Button>
                      )}
                    </View>
                    <StatusButtons
                      currentStatus={record?.status ?? null}
                      onSelect={(status) => onMark(subject.id, date, status)}
                      disabled={isOffline}
                      savingStatus={isSavingThis ? (record?.status ?? 'PRESENT') : null}
                      subjectName={subject.name}
                    />
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    maxHeight: '78%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    paddingBottom: 20,
  },
  handleWrap: {
    alignItems: 'center',
    paddingTop: 10,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  headerText: {
    flex: 1,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  subjectRow: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  subjectHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  subjectTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
