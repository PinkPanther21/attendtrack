import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from 'react-native-paper';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { SUBJECT_COLOR_NAMES, SUBJECT_COLORS, type AppTheme } from '../theme';

interface ColorPickerProps {
  selectedIndex: number;
  onSelect: (index: number) => void;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({ selectedIndex, onSelect }) => {
  const theme = useTheme<AppTheme>();

  return (
    <View style={styles.container}>
      {SUBJECT_COLORS.map((color, index) => {
        const isSelected = selectedIndex === index;
        return (
          <Pressable
            key={color}
            onPress={() => onSelect(index)}
            accessibilityRole="radio"
            accessibilityState={{ checked: isSelected }}
            accessibilityLabel={`Color ${SUBJECT_COLOR_NAMES[index]}`}
            style={[
              styles.touchTarget,
              isSelected && {
                borderColor: theme.colors.onSurface,
                borderWidth: 2,
              },
            ]}
          >
            <View style={[styles.circle, { backgroundColor: color }]}>
              {isSelected && (
                <MaterialCommunityIcons name="check" size={18} color="#FFFFFF" />
              )}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  touchTarget: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
