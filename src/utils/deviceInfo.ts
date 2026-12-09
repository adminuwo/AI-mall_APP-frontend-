import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { requireOptionalNativeModule } from 'expo-modules-core';

interface ExpoDeviceLike {
  modelName?: string | null;
  deviceName?: string | null;
  brand?: string | null;
}

const optionalDevice = requireOptionalNativeModule('ExpoDevice') as ExpoDeviceLike | null;

/**
 * Returns a human-friendly label for the current device (e.g., "motorola edge 60 fusion").
 */
export function getCurrentDeviceLabel(): string {
  const model = optionalDevice?.modelName?.trim();
  const deviceName = optionalDevice?.deviceName?.trim();
  const constName = Constants.deviceName?.trim();

  if (model) {
    const brand = optionalDevice?.brand?.trim();
    if (brand && !model.toLowerCase().includes(brand.toLowerCase())) {
      return `${brand} ${model}`;
    }
    return model;
  }
  if (deviceName) return deviceName;
  if (constName) return constName;
  if (Platform.OS === 'android') return 'Android Device';
  if (Platform.OS === 'ios') return 'iOS Device';
  return 'Web Browser';
}

