import React from 'react';
import { LogBox, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Drawer } from 'expo-router/drawer';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { CustomDrawerContent } from '../components/CustomDrawerContent';
import { CookieConsentModal } from '../components/CookieConsentModal';
import { DeviceFolderPermissionHost } from '../components/DeviceFolderPermissionModal';
import { FloatingNotificationHost } from '../components/FloatingNotificationHost';
import { ThemedAlertHost } from '../components/ThemedAlertModal';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { dismissKeyboardOnOutsideTap } from '../utils/keyboardDismiss';

LogBox.ignoreAllLogs(true);

if (requireOptionalNativeModule('ExpoWebBrowser')) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const WebBrowser = require('expo-web-browser') as typeof import('expo-web-browser');
  WebBrowser.maybeCompleteAuthSession();
}

function RootNavigator() {
  const { width } = useWindowDimensions();
  const { colors } = useTheme();
  const drawerWidth = Math.min(width * 0.78, 320);

  return (
    <>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <ThemedAlertHost />
      <DeviceFolderPermissionHost />
      <CookieConsentModal />
      <Drawer
        drawerContent={(props) => <CustomDrawerContent {...props} />}
        screenOptions={{
          headerShown: false,
          drawerType: 'front',
          swipeEdgeWidth: 60,
          drawerStyle: {
            width: drawerWidth,
            backgroundColor: 'transparent',
          },
        }}
      >
        <Drawer.Screen
          name="index"
          options={{
            drawerLabel: 'Chat',
            title: 'AISA™ Chat',
          }}
        />
        <Drawer.Screen
          name="marketplace"
          options={{
            drawerLabel: 'Marketplace',
            title: 'AI MALL Marketplace',
          }}
        />
        <Drawer.Screen
          name="tasks"
          options={{
            drawerLabel: 'Tasks & Reminders',
            title: 'Tasks & Reminders',
          }}
        />
        <Drawer.Screen
          name="notifications"
          options={{
            drawerLabel: 'Notifications',
            title: 'Notifications',
          }}
        />
        <Drawer.Screen
          name="help"
          options={{
            drawerLabel: 'Help & Support',
            title: 'Help & Support',
          }}
        />
        <Drawer.Screen
          name="profile"
          options={{
            drawerLabel: 'Profile',
            title: 'Profile & Settings',
          }}
        />
        <Drawer.Screen
          name="login"
          options={{
            drawerLabel: 'Log In',
            title: 'AISA™ Login',
            swipeEnabled: false,
          }}
        />
        <Drawer.Screen
          name="reset-password"
          options={{
            drawerLabel: 'Reset Password',
            title: 'Reset Password',
            swipeEnabled: false,
          }}
        />
        <Drawer.Screen
          name="signup"
          options={{
            drawerLabel: 'Create Account',
            title: 'Create Account',
            swipeEnabled: false,
          }}
        />
      </Drawer>
      <FloatingNotificationHost />
    </>
  );
}

/**
 * Root layout configuring the responsive Drawer (sidebar) navigator
 * with Chat and Marketplace screens for iOS and Android.
 */
export default function RootLayout() {
  return (
    <GestureHandlerRootView
      style={{ flex: 1 }}
      onTouchEnd={dismissKeyboardOnOutsideTap}
    >
      <SafeAreaProvider>
        <AuthProvider>
          <ThemeProvider>
            <RootNavigator />
          </ThemeProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

