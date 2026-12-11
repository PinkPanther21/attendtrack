import React, { useEffect, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import {
  DarkTheme as NavDarkTheme,
  DefaultTheme as NavDefaultTheme,
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ActivityIndicator, Text, useTheme } from 'react-native-paper';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Notifications from 'expo-notifications';
import type { AppStackParamList } from './types';
import { useAuth } from '../context/AuthContext';
import type { AppTheme } from '../theme';
import { AuthStack } from './AuthStack';
import { MainTabs } from './MainTabs';
import { SubjectEditScreen } from '../screens/SubjectEditScreen';
import { SubjectDetailScreen } from '../screens/SubjectDetailScreen';

const AppStack = createNativeStackNavigator<AppStackParamList>();
export const appNavigationRef = createNavigationContainerRef<AppStackParamList>();

export const RootNavigator: React.FC = () => {
  const theme = useTheme<AppTheme>();
  const { user, initializing } = useAuth();

  const navTheme = useMemo(() => {
    const base = theme.dark ? NavDarkTheme : NavDefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: theme.colors.primary,
        background: theme.colors.background,
        card: theme.colors.surface,
        text: theme.colors.onSurface,
        border: theme.custom.borderSubtle,
        notification: theme.colors.primary,
      },
    };
  }, [theme]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = Notifications.addNotificationResponseReceivedListener(() => {
      if (user && appNavigationRef.isReady()) {
        appNavigationRef.navigate('MainTabs', { screen: 'Home' });
      }
    });
    return () => {
      subscription.remove();
    };
  }, [user]);

  if (initializing) {
    return (
      <View style={[styles.splash, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.splashIcon, { backgroundColor: theme.colors.primaryContainer }]}>
          <MaterialCommunityIcons
            name="calendar-check"
            size={40}
            color={theme.colors.primary}
          />
        </View>
        <Text variant="headlineSmall" style={[styles.splashTitle, { color: theme.colors.onSurface }]}>
          AttendTrack
        </Text>
        <ActivityIndicator size="small" color={theme.colors.primary} style={{ marginTop: 16 }} />
      </View>
    );
  }

  return (
    <NavigationContainer ref={appNavigationRef} theme={navTheme}>
      {user ? (
        <AppStack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: theme.colors.surface },
            headerTintColor: theme.colors.onSurface,
            headerShadowVisible: false,
          }}
        >
          <AppStack.Screen
            name="MainTabs"
            component={MainTabs}
            options={{ headerShown: false }}
          />
          <AppStack.Screen
            name="SubjectEdit"
            component={SubjectEditScreen}
            options={{ title: 'Add Subject' }}
          />
          <AppStack.Screen
            name="SubjectDetail"
            component={SubjectDetailScreen}
            options={{ title: 'Subject Detail' }}
          />
        </AppStack.Navigator>
      ) : (
        <AuthStack />
      )}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  splashIcon: {
    width: 76,
    height: 76,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  splashTitle: {
    fontWeight: '800',
  },
});
