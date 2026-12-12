import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Button,
  Dialog,
  HelperText,
  IconButton,
  Portal,
  Surface,
  Text,
  TextInput,
  useTheme,
} from 'react-native-paper';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../navigation/types';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useSettings } from '../context/SettingsContext';
import { useNetworkStatus } from '../hooks/useNetworkStatus';
import {
  createSubject,
  deleteSubjectWithRecords,
  updateSubject,
  updateSubjectNotificationIds,
} from '../services/subjectService';
import {
  cancelNotificationIds,
  scheduleSubjectReminders,
} from '../services/reminderService';
import { formatTimeDisplay, ISO_WEEKDAYS } from '../utils/dateUtils';
import type { AppTheme } from '../theme';
import { ColorPicker } from '../components/ColorPicker';
import { OfflineBanner } from '../components/OfflineBanner';

type Props = NativeStackScreenProps<AppStackParamList, 'SubjectEdit'>;

const PRESET_PERCENTAGES = [65, 70, 75, 80, 85, 90];

const timeStringToDate = (timeStr: string | null): Date => {
  const date = new Date();
  if (!timeStr) {
    date.setHours(9, 0, 0, 0);
    return date;
  }
  const [hRaw, mRaw] = timeStr.split(':');
  const h = Number.parseInt(hRaw ?? '9', 10);
  const m = Number.parseInt(mRaw ?? '0', 10);
  date.setHours(Number.isNaN(h) ? 9 : h, Number.isNaN(m) ? 0 : m, 0, 0);
  return date;
};

const dateToTimeString = (date: Date): string => {
  const h = String(date.getHours()).padStart(2, '0');
  const m = String(date.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
};

export const SubjectEditScreen: React.FC<Props> = ({ navigation, route }) => {
  const theme = useTheme<AppTheme>();
  const { user } = useAuth();
  const { subjects } = useData();
  const { settings } = useSettings();
  const { isOffline } = useNetworkStatus();

  const subjectId = route.params?.subjectId;
  const existingSubject = useMemo(
    () => (subjectId ? subjects.find((s) => s.id === subjectId) ?? null : null),
    [subjectId, subjects]
  );
  const isEditing = Boolean(subjectId);

  const [name, setName] = useState('');
  const [requiredText, setRequiredText] = useState(
    String(settings.defaultRequiredPercentage)
  );
  const [classDays, setClassDays] = useState<number[]>([1, 3, 5]);
  const [reminderTime, setReminderTime] = useState<string | null>(null);
  const [colorIndex, setColorIndex] = useState(0);

  const [showTimePicker, setShowTimePicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false);

  const [nameError, setNameError] = useState<string | null>(null);
  const [pctError, setPctError] = useState<string | null>(null);
  const [daysError, setDaysError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (existingSubject) {
      setName(existingSubject.name);
      setRequiredText(String(existingSubject.requiredPercentage));
      setClassDays(existingSubject.classDays);
      setReminderTime(existingSubject.reminderTime);
      setColorIndex(existingSubject.colorIndex);
    } else if (!isEditing) {
      setRequiredText(String(settings.defaultRequiredPercentage));
      setColorIndex(subjects.length % 8);
    }
  }, [existingSubject, isEditing, settings.defaultRequiredPercentage, subjects.length]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Edit Subject' : 'Add Subject',
    });
  }, [navigation, isEditing]);

  const parsedPct = Number.parseInt(requiredText, 10);

  const adjustPercentage = (delta: number) => {
    const base = Number.isNaN(parsedPct) ? settings.defaultRequiredPercentage : parsedPct;
    const next = Math.min(100, Math.max(1, base + delta));
    setRequiredText(String(next));
    setPctError(null);
  };

  const toggleDay = (dayValue: number) => {
    setDaysError(null);
    setClassDays((prev) =>
      prev.includes(dayValue)
        ? prev.filter((d) => d !== dayValue)
        : [...prev, dayValue].sort((a, b) => a - b)
    );
  };

  const handleTimeChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }
    if (event.type === 'dismissed' || !selectedDate) return;
    setReminderTime(dateToTimeString(selectedDate));
  };

  const validate = (): boolean => {
    let valid = true;
    const trimmed = name.trim();
    const lower = trimmed.toLowerCase();

    if (!trimmed) {
      setNameError('Subject name is required.');
      valid = false;
    } else if (
      subjects.some((s) => s.nameLower === lower && s.id !== subjectId)
    ) {
      setNameError('A subject with this name already exists.');
      valid = false;
    } else {
      setNameError(null);
    }

    const pctVal = Number(requiredText);
    if (!Number.isInteger(pctVal) || pctVal < 1 || pctVal > 100) {
      setPctError('Enter a whole number between 1 and 100.');
      valid = false;
    } else {
      setPctError(null);
    }

    if (classDays.length === 0) {
      setDaysError('Select at least one class day.');
      valid = false;
    } else {
      setDaysError(null);
    }

    return valid;
  };

  const handleSave = async () => {
    setFormError(null);
    if (!user?.uid) return;
    if (!validate()) return;
    if (isOffline) {
      setFormError('No internet connection. Connect to save changes.');
      return;
    }

    const pctVal = Number(requiredText);
    setSaving(true);
    try {
      if (isEditing && subjectId) {
        await updateSubject(user.uid, subjectId, {
          name,
          requiredPercentage: pctVal,
          classDays,
          reminderTime,
          colorIndex,
        });

        try {
          const scheduleResult = await scheduleSubjectReminders(
            {
              id: subjectId,
              name: name.trim(),
              classDays,
              reminderTime,
              notificationIds: existingSubject?.notificationIds ?? [],
            },
            settings.remindersEnabled
          );
          await updateSubjectNotificationIds(
            user.uid,
            subjectId,
            scheduleResult.notificationIds
          );
        } catch {
          // Non-fatal: subject changes are saved even if local reminder scheduling fails
        }
      } else {
        const created = await createSubject(user.uid, {
          name,
          requiredPercentage: pctVal,
          classDays,
          reminderTime,
          colorIndex,
        });
        if (reminderTime) {
          try {
            const scheduleResult = await scheduleSubjectReminders(
              created,
              settings.remindersEnabled
            );
            if (scheduleResult.notificationIds.length > 0) {
              await updateSubjectNotificationIds(
                user.uid,
                created.id,
                scheduleResult.notificationIds
              );
            }
          } catch {
            // Non-fatal: subject creation succeeded
          }
        }
      }
      navigation.goBack();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save subject.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!user?.uid || !subjectId) return;
    if (isOffline) {
      setDeleteDialogVisible(false);
      setFormError('No internet connection. Connect to delete this subject.');
      return;
    }

    setDeleting(true);
    try {
      await cancelNotificationIds(existingSubject?.notificationIds ?? []);
      await deleteSubjectWithRecords(user.uid, subjectId);
      setDeleteDialogVisible(false);
      navigation.popToTop();
    } catch (err) {
      setDeleteDialogVisible(false);
      setFormError(err instanceof Error ? err.message : 'Failed to delete subject.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: theme.colors.background }]}>
      <OfflineBanner />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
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

          <Surface
            elevation={0}
            style={[
              styles.sectionCard,
              {
                backgroundColor: theme.custom.surfaceElevated,
                borderColor: theme.custom.borderSubtle,
              },
            ]}
          >
            <Text variant="titleSmall" style={[styles.label, { color: theme.colors.onSurface }]}>
              Subject Name
            </Text>
            <TextInput
              label="e.g. Data Structures"
              value={name}
              onChangeText={(text) => {
                setName(text);
                if (nameError) setNameError(null);
              }}
              mode="outlined"
              error={Boolean(nameError)}
              autoCapitalize="words"
            />
            <HelperText type="error" visible={Boolean(nameError)}>
              {nameError}
            </HelperText>

            <Text variant="titleSmall" style={[styles.label, { color: theme.colors.onSurface, marginTop: 6 }]}>
              Required Percentage
            </Text>
            <View style={styles.stepperRow}>
              <IconButton
                icon="minus"
                mode="contained-tonal"
                size={22}
                accessibilityLabel="Decrease required percentage"
                onPress={() => adjustPercentage(-1)}
                style={styles.stepperButton}
              />
              <TextInput
                value={requiredText}
                onChangeText={(text) => {
                  setRequiredText(text.replace(/[^0-9]/g, ''));
                  if (pctError) setPctError(null);
                }}
                mode="outlined"
                keyboardType="number-pad"
                maxLength={3}
                right={<TextInput.Affix text="%" />}
                style={styles.pctInput}
                error={Boolean(pctError)}
              />
              <IconButton
                icon="plus"
                mode="contained-tonal"
                size={22}
                accessibilityLabel="Increase required percentage"
                onPress={() => adjustPercentage(1)}
                style={styles.stepperButton}
              />
            </View>
            <View style={styles.presetRow}>
              {PRESET_PERCENTAGES.map((preset) => {
                const active = parsedPct === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => {
                      setRequiredText(String(preset));
                      setPctError(null);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Set required percentage to ${preset}%`}
                    style={[
                      styles.presetChip,
                      {
                        backgroundColor: active
                          ? theme.colors.primaryContainer
                          : theme.colors.surfaceVariant,
                        borderColor: active ? theme.colors.primary : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      variant="labelMedium"
                      style={{
                        color: active ? theme.colors.primary : theme.colors.onSurfaceVariant,
                        fontWeight: '700',
                      }}
                    >
                      {preset}%
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <HelperText type="error" visible={Boolean(pctError)}>
              {pctError}
            </HelperText>
          </Surface>

          <Surface
            elevation={0}
            style={[
              styles.sectionCard,
              {
                backgroundColor: theme.custom.surfaceElevated,
                borderColor: theme.custom.borderSubtle,
              },
            ]}
          >
            <Text variant="titleSmall" style={[styles.label, { color: theme.colors.onSurface }]}>
              Class Days
            </Text>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant, marginBottom: 10 }}>
              Select every weekday this class meets
            </Text>
            <View style={styles.daysGrid}>
              {ISO_WEEKDAYS.map((day) => {
                const selected = classDays.includes(day.value);
                return (
                  <Pressable
                    key={day.value}
                    onPress={() => toggleDay(day.value)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={day.full}
                    style={[
                      styles.dayChip,
                      {
                        backgroundColor: selected
                          ? theme.colors.primary
                          : theme.colors.surfaceVariant,
                        borderColor: selected
                          ? theme.colors.primary
                          : theme.custom.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      variant="labelMedium"
                      style={{
                        color: selected ? theme.colors.onPrimary : theme.colors.onSurface,
                        fontWeight: '700',
                      }}
                    >
                      {day.short}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <HelperText type="error" visible={Boolean(daysError)}>
              {daysError}
            </HelperText>
          </Surface>

          <Surface
            elevation={0}
            style={[
              styles.sectionCard,
              {
                backgroundColor: theme.custom.surfaceElevated,
                borderColor: theme.custom.borderSubtle,
              },
            ]}
          >
            <Text variant="titleSmall" style={[styles.label, { color: theme.colors.onSurface }]}>
              Class Reminder (Optional)
            </Text>
            <View style={styles.reminderRow}>
              <Button
                mode="outlined"
                icon="bell-outline"
                onPress={() => setShowTimePicker(true)}
                contentStyle={styles.reminderBtnContent}
                style={styles.reminderBtn}
              >
                {reminderTime ? formatTimeDisplay(reminderTime) : 'Set reminder time'}
              </Button>
              {reminderTime && (
                <IconButton
                  icon="close-circle-outline"
                  accessibilityLabel="Clear reminder time"
                  onPress={() => {
                    setReminderTime(null);
                    setShowTimePicker(false);
                  }}
                />
              )}
            </View>
            {!settings.remindersEnabled && reminderTime && (
              <Text variant="bodySmall" style={{ color: theme.custom.zones.WARNING.text, marginTop: 6 }}>
                Class reminders are currently turned off in Settings.
              </Text>
            )}

            {showTimePicker && (
              <View style={styles.pickerWrap}>
                <DateTimePicker
                  value={timeStringToDate(reminderTime)}
                  mode="time"
                  is24Hour={false}
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={handleTimeChange}
                />
                {Platform.OS === 'ios' && (
                  <Button mode="text" onPress={() => setShowTimePicker(false)}>
                    Done
                  </Button>
                )}
              </View>
            )}

            <Text
              variant="titleSmall"
              style={[styles.label, { color: theme.colors.onSurface, marginTop: 18 }]}
            >
              Color Tag
            </Text>
            <ColorPicker selectedIndex={colorIndex} onSelect={setColorIndex} />
          </Surface>

          <Button
            mode="contained"
            onPress={handleSave}
            loading={saving}
            disabled={saving || deleting || isOffline}
            style={styles.saveButton}
            contentStyle={styles.saveContent}
          >
            {isEditing ? 'Save Changes' : 'Create Subject'}
          </Button>

          {isEditing && (
            <Button
              mode="outlined"
              icon="delete-outline"
              textColor={theme.colors.error}
              onPress={() => setDeleteDialogVisible(true)}
              disabled={saving || deleting || isOffline}
              style={[styles.deleteButton, { borderColor: theme.colors.error }]}
              contentStyle={styles.saveContent}
            >
              Delete Subject
            </Button>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <Portal>
        <Dialog visible={deleteDialogVisible} onDismiss={() => setDeleteDialogVisible(false)}>
          <Dialog.Title>Delete subject?</Dialog.Title>
          <Dialog.Content>
            <Text variant="bodyMedium">
              This will permanently delete "{existingSubject?.name}" along with all of its recorded attendance history and cancel its reminders.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button onPress={() => setDeleteDialogVisible(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button
              textColor={theme.colors.error}
              loading={deleting}
              disabled={deleting}
              onPress={handleDelete}
            >
              Delete
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  sectionCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  label: {
    fontWeight: '700',
    marginBottom: 8,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepperButton: {
    width: 48,
    height: 48,
  },
  pctInput: {
    flex: 1,
    textAlign: 'center',
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  presetChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dayChip: {
    minWidth: 52,
    minHeight: 48,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  reminderBtn: {
    flex: 1,
    borderRadius: 12,
  },
  reminderBtnContent: {
    minHeight: 48,
  },
  pickerWrap: {
    marginTop: 8,
    alignItems: 'center',
  },
  saveButton: {
    borderRadius: 14,
    marginTop: 4,
  },
  saveContent: {
    minHeight: 50,
  },
  deleteButton: {
    borderRadius: 14,
  },
});
