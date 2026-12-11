import React, { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { AuthProvider } from './src/context/AuthContext';
import { DataProvider } from './src/context/DataContext';
import { SettingsProvider, useSettings } from './src/context/SettingsContext';
import { darkTheme, lightTheme } from './src/theme';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ErrorBoundary } from './src/components/ErrorBoundary';

const paperSettings = {
  icon: ({
    name,
    color,
    size,
    direction,
  }: {
    name: string;
    color?: string;
    size: number;
    direction: 'rtl' | 'ltr';
  }) => (
    <MaterialCommunityIcons
      name={name as React.ComponentProps<typeof MaterialCommunityIcons>['name']}
      color={color}
      size={size}
      style={{ transform: [{ scaleX: direction === 'rtl' ? -1 : 1 }] }}
    />
  ),
};

const ThemedApp: React.FC = () => {
  const systemScheme = useColorScheme();
  const { settings } = useSettings();

  const isDark = useMemo(() => {
    if (settings.themeMode === 'dark') return true;
    if (settings.themeMode === 'light') return false;
    return systemScheme === 'dark';
  }, [settings.themeMode, systemScheme]);

  const theme = isDark ? darkTheme : lightTheme;

  return (
    <PaperProvider theme={theme} settings={paperSettings}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <RootNavigator />
    </PaperProvider>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <SettingsProvider>
          <AuthProvider>
            <DataProvider>
              <ThemedApp />
            </DataProvider>
          </AuthProvider>
        </SettingsProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
