import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { requireOptionalNativeModule } from 'expo-modules-core';
import { getStoredPushToken, setStoredPushToken } from './secureStorage';
import { registerPushToken, unregisterPushToken } from './userWorkspaceApi';

export const HEADS_UP_CHANNEL_ID = 'aimall-alerts';

type NotificationsModule = typeof import('expo-notifications');
type DeviceModule = typeof import('expo-device');

function getNotificationsModule(): NotificationsModule | null {
  if (Platform.OS === 'web') return null;
  const hasRequiredModules =
    Boolean(requireOptionalNativeModule('ExpoNotificationsHandlerModule')) &&
    Boolean(requireOptionalNativeModule('ExpoNotificationPermissionsModule')) &&
    Boolean(requireOptionalNativeModule('ExpoPushTokenManager')) &&
    Boolean(requireOptionalNativeModule('ExpoNotificationsEmitter'));

  if (!hasRequiredModules) return null;
  if (
    Platform.OS === 'android' &&
    !requireOptionalNativeModule('ExpoNotificationChannelManager')
  ) {
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-notifications') as NotificationsModule;
  } catch {
    return null;
  }
}

function getDeviceModule(): DeviceModule | null {
  if (Platform.OS === 'web') return null;
  if (!requireOptionalNativeModule('ExpoDevice')) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-device') as DeviceModule;
  } catch {
    return null;
  }
}

/**
 * Configures OS-level heads-up notification display and creates the high-priority
 * Android channel (`AndroidImportance.MAX`) so alerts float over other apps.
 */
export async function configureSystemNotifications(): Promise<void> {
  const Notifications = getNotificationsModule();
  if (!Notifications) return;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      priority: Notifications.AndroidNotificationPriority.MAX,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(HEADS_UP_CHANNEL_ID, {
      name: 'AISA Alerts & Updates',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6D4AFF',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      enableVibrate: true,
      showBadge: true,
    });
  }
}

/**
 * Requests notification permission, obtains the Expo Push Token, and registers
 * it with the backend so push notifications arrive even when the app is closed.
 */
export async function registerDeviceForPushNotifications(): Promise<string | null> {
  const Notifications = getNotificationsModule();
  if (!Notifications) return null;

  const Device = getDeviceModule();
  if (Device && !Device.isDevice) {
    return null;
  }

  try {
    const existing = await Notifications.getPermissionsAsync();
    let finalStatus = existing.status;
    if (finalStatus !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
    }
    if (finalStatus !== 'granted') {
      return null;
    }

    const projectId =
      (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)
        ?.eas?.projectId ?? Constants.easConfig?.projectId;

    const tokenRes = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    const token = tokenRes?.data?.trim();
    if (!token) return null;

    await setStoredPushToken(token);
    await registerPushToken(token);
    return token;
  } catch {
    return null;
  }
}

/**
 * Unregisters this device's push token from the backend on logout.
 */
export async function unregisterDevicePushNotifications(): Promise<void> {
  try {
    const token = await getStoredPushToken();
    if (token) {
      await unregisterPushToken(token).catch(() => {});
      await setStoredPushToken(null);
    }
  } catch {
    // Non-blocking logout cleanup
  }
}

/**
 * Fires an immediate OS-level heads-up notification (used when running in the
 * background if native `expo-notifications` is compiled into the app build).
 */
export async function presentLocalHeadsUpNotification(payload: {
  id?: string;
  title: string;
  body: string;
  type?: string;
}): Promise<void> {
  const Notifications = getNotificationsModule();
  if (!Notifications) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: payload.title,
        body: payload.body,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: {
          notificationId: payload.id || '',
          type: payload.type || 'info',
        },
      },
      trigger: null,
    });
  } catch {
    // Ignore scheduling failure if permission was denied
  }
}

/**
 * Subscribes to OS notification tap events so tapping a heads-up notification
 * navigates straight to the Notifications screen.
 */
export function subscribeSystemNotificationListeners(handlers: {
  onReceiveForeground?: (notificationId?: string) => void;
  onTapNotification: (notificationId?: string) => void;
}): () => void {
  const Notifications = getNotificationsModule();
  if (!Notifications) return () => {};

  const receiveSub = Notifications.addNotificationReceivedListener((event) => {
    const notifId = event.request.content.data?.notificationId;
    handlers.onReceiveForeground?.(
      typeof notifId === 'string' ? notifId : undefined
    );
  });

  const responseSub = Notifications.addNotificationResponseReceivedListener(
    (response) => {
      const notifId = response.notification.request.content.data?.notificationId;
      handlers.onTapNotification(
        typeof notifId === 'string' ? notifId : undefined
      );
    }
  );

  return () => {
    receiveSub.remove();
    responseSub.remove();
  };
}

