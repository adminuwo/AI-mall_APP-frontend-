import React, { useEffect } from 'react';
import { Linking, LogBox, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { Drawer } from 'expo-router/drawer';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { CustomDrawerContent } from '../components/CustomDrawerContent';
import { CookieConsentModal } from '../components/CookieConsentModal';
import { DeviceFolderPermissionHost } from '../components/DeviceFolderPermissionModal';
import { FloatingNotificationHost } from '../components/FloatingNotificationHost';
import { ThemedAlertHost } from '../components/ThemedAlertModal';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { LanguageProvider, useLanguage } from '../context/LanguageContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { setStoredPendingShareId } from '../services/secureStorage';
import { dismissKeyboardOnOutsideTap } from '../utils/keyboardDismiss';

LogBox.ignoreAllLogs(true);

const splashScreenModule = requireOptionalNativeModule('ExpoSplashScreen')
  ? // eslint-disable-next-line @typescript-eslint/no-require-imports
    (require('expo-splash-screen') as typeof import('expo-splash-screen'))
  : null;

if (splashScreenModule) {
  void splashScreenModule.preventAutoHideAsync().catch(() => {});
}

if (requireOptionalNativeModule('ExpoWebBrowser')) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const WebBrowser = require('expo-web-browser') as typeof import('expo-web-browser');
  WebBrowser.maybeCompleteAuthSession();
}

function parseSharedChatUrl(rawUrl: string | null | undefined): {
  shareId: string;
  targetRoute: 'signup' | 'login' | 'chat';
} | null {
  if (!rawUrl) return null;
  const shareMatch =
    rawUrl.match(/[?&]shareId=([^&#]+)/i) ||
    rawUrl.match(/\/chat\/shared\/([^/?#]+)/i);
  if (!shareMatch?.[1]) return null;
  let shareId = shareMatch[1];
  try {
    shareId = decodeURIComponent(shareId).trim();
  } catch {
    shareId = shareId.trim();
  }
  if (!shareId) return null;
  const lower = rawUrl.toLowerCase();
  const targetRoute = lower.includes('signup')
    ? 'signup'
    : lower.includes('login')
      ? 'login'
      : 'chat';
  return { shareId, targetRoute };
}

function RootNavigator() {
  const { width } = useWindowDimensions();
  const { isAuthenticated, isBootstrapping } = useAuth();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const drawerWidth = Math.min(width * 0.78, 320);

  useEffect(() => {
    if (splashScreenModule) {
      void splashScreenModule.hideAsync().catch(() => {});
    }
  }, []);

  useEffect(() => {
    if (isBootstrapping) return;

    const handleIncomingUrl = async (rawUrl: string | null | undefined) => {
      const parsed = parseSharedChatUrl(rawUrl);
      if (!parsed) return;
      await setStoredPendingShareId(parsed.shareId);
      if (!isAuthenticated && parsed.targetRoute === 'signup') {
        router.replace({ pathname: '/signup', params: { shareId: parsed.shareId } });
      } else if (!isAuthenticated && parsed.targetRoute === 'login') {
        router.replace({ pathname: '/login', params: { shareId: parsed.shareId } });
      } else {
        router.replace({ pathname: '/', params: { shareId: parsed.shareId } });
      }
    };

    void Linking.getInitialURL().then((url) => {
      void handleIncomingUrl(url);
    });
    const sub = Linking.addEventListener('url', ({ url }) => {
      void handleIncomingUrl(url);
    });
    return () => {
      sub.remove();
    };
  }, [isAuthenticated, isBootstrapping]);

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
            drawerLabel: t('chat'),
            title: 'AISA™ Chat',
          }}
        />
        <Drawer.Screen
          name="marketplace"
          options={{
            drawerLabel: t('marketplace'),
            title: t('marketplaceTitle'),
          }}
        />
        <Drawer.Screen
          name="tasks"
          options={{
            drawerLabel: t('tasksReminders'),
            title: t('tasksReminders'),
          }}
        />
        <Drawer.Screen
          name="notifications"
          options={{
            drawerLabel: t('notifications'),
            title: t('notifications'),
          }}
        />
        <Drawer.Screen
          name="help"
          options={{
            drawerLabel: t('helpSupport'),
            title: t('helpSupport'),
          }}
        />
        <Drawer.Screen
          name="profile"
          options={{
            drawerLabel: t('profileSettings'),
            title: t('profileSettings'),
          }}
        />
        <Drawer.Screen
          name="plans"
          options={{
            drawerLabel: t('plansScreenTitle'),
            title: t('plansScreenTitle'),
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
          <LanguageProvider>
            <ThemeProvider>
              <RootNavigator />
            </ThemeProvider>
          </LanguageProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

