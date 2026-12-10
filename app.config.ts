import { ExpoConfig, ConfigContext } from 'expo/config';
import baseConfig from './app.json';

type AppEnv = 'development' | 'preview' | 'production';

const DEFAULT_GOOGLE_WEB_CLIENT_ID =
  '743928421487-11ekdipsot3ai7elrfq6j90t2qiiu37f.apps.googleusercontent.com';
const DEFAULT_GOOGLE_DEV_ANDROID_CLIENT_ID =
  '743928421487-d89abeillet67mq7eop2si1kdubse56k.apps.googleusercontent.com';
const DEFAULT_GOOGLE_PROD_ANDROID_CLIENT_ID =
  '743928421487-drob9n4untcogtn5v1ukp6lk3k5rid29.apps.googleusercontent.com';

const ENV_SETTINGS: Record<
  AppEnv,
  {
    nameSuffix: string;
    bundleSuffix: string;
    defaultApiUrl: string;
    enableDebugLogs: boolean;
  }
> = {
  development: {
    nameSuffix: ' (Dev)',
    bundleSuffix: '',
    defaultApiUrl: 'https://ai-mall-app.orangewave-9a62bb29.centralindia.azurecontainerapps.io/api',
    enableDebugLogs: true,
  },
  preview: {
    nameSuffix: ' (Preview)',
    bundleSuffix: '',
    defaultApiUrl: 'https://ai-mall-app.orangewave-9a62bb29.centralindia.azurecontainerapps.io/api',
    enableDebugLogs: true,
  },
  production: {
    nameSuffix: '',
    bundleSuffix: '',
    defaultApiUrl: 'https://ai-mall-app.orangewave-9a62bb29.centralindia.azurecontainerapps.io/api',
    enableDebugLogs: false,
  },
};

function resolveAppEnv(): AppEnv {
  const raw = (process.env.APP_ENV || 'development').toLowerCase();
  if (raw === 'preview' || raw === 'production') {
    return raw;
  }
  return 'development';
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const appEnv = resolveAppEnv();
  const envCfg = ENV_SETTINGS[appEnv];
  const baseExpo = baseConfig.expo as ExpoConfig;

  const parsedBuildNumber = Number.parseInt(
    process.env.BUILD_NUMBER || String(baseExpo.android?.versionCode ?? 147),
    10
  );
  const buildNumber =
    Number.isFinite(parsedBuildNumber) && parsedBuildNumber > 0
      ? parsedBuildNumber
      : 147;

  const apiBaseUrl = process.env.API_BASE_URL || envCfg.defaultApiUrl;
  const baseBundleId = baseExpo.ios?.bundleIdentifier || 'com.aimall.app';
  const basePackage = baseExpo.android?.package || 'com.uwo.aisa';
  const webClientId = (
    process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID || DEFAULT_GOOGLE_WEB_CLIENT_ID
  ).trim();
  const defaultAndroidClientId =
    appEnv === 'production'
      ? DEFAULT_GOOGLE_PROD_ANDROID_CLIENT_ID
      : DEFAULT_GOOGLE_DEV_ANDROID_CLIENT_ID;
  const androidClientId = (
    process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || defaultAndroidClientId
  ).trim();
  const iosClientId = (
    process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || ''
  ).trim();
  const googleReversedScheme = androidClientId
    ? `com.googleusercontent.apps.${androidClientId.replace('.apps.googleusercontent.com', '')}`
    : '';
  const googleIosReversedScheme = iosClientId
    ? `com.googleusercontent.apps.${iosClientId.replace('.apps.googleusercontent.com', '')}`
    : '';
  const baseScheme = baseExpo.scheme || 'aimall';
  const baseSchemes = Array.isArray(baseScheme) ? baseScheme : [baseScheme];
  const appPackageScheme = `${basePackage}${envCfg.bundleSuffix}`;
  const schemes: string[] = Array.from(
    new Set([
      ...baseSchemes,
      appPackageScheme,
      ...(googleReversedScheme ? [googleReversedScheme] : []),
      ...(googleIosReversedScheme ? [googleIosReversedScheme] : []),
    ])
  );

  return {
    ...config,
    ...baseExpo,
    scheme: schemes,
    name: `${baseExpo.name}${envCfg.nameSuffix}`,
    version: baseExpo.version,
    ios: {
      ...baseExpo.ios,
      bundleIdentifier: `${baseBundleId}${envCfg.bundleSuffix}`,
      buildNumber: String(buildNumber),
      associatedDomains: ['applinks:aimall24.com', 'applinks:www.aimall24.com'],
    },
    android: {
      ...baseExpo.android,
      package: basePackage,
      versionCode: buildNumber,
      intentFilters: [
        {
          action: 'VIEW',
          autoVerify: true,
          data: [
            {
              scheme: 'https',
              host: 'aimall24.com',
              pathPrefix: '/reset-password',
            },
            {
              scheme: 'https',
              host: 'aimall24.com',
              pathPrefix: '/signup',
            },
            {
              scheme: 'https',
              host: 'aimall24.com',
              pathPrefix: '/login',
            },
            {
              scheme: 'https',
              host: 'aimall24.com',
              pathPrefix: '/chat/shared',
            },
            {
              scheme: 'https',
              host: 'ai-mall-app.orangewave-9a62bb29.centralindia.azurecontainerapps.io',
              pathPrefix: '/api/chat/shared',
            },
          ],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    extra: {
      appEnv,
      apiBaseUrl,
      assetBaseUrl: process.env.ASSET_BASE_URL || 'https://aimall24.com',
      googleClientId: webClientId,
      googleAndroidClientId: androidClientId,
      enableDebugLogs: envCfg.enableDebugLogs,
      buildNumber,
    },
    plugins: [
      ...(baseExpo.plugins || []),
      [
        'expo-splash-screen',
        {
          image: './assets/splash-icon.png',
          imageWidth: 220,
          resizeMode: 'contain',
          backgroundColor: '#EEF2FF',
        },
      ],
      'expo-web-browser',
      'expo-secure-store',
      'expo-audio',
      'expo-image-picker',
      [
        'expo-notifications',
        {
          icon: './assets/icon.png',
          color: '#6D4AFF',
        },
      ],
      [
        'expo-speech-recognition',
        {
          microphonePermission: 'Allow $(PRODUCT_NAME) to use the microphone for voice commands.',
          speechRecognitionPermission: 'Allow $(PRODUCT_NAME) to use speech recognition for live voice typing.',
        },
      ],
      googleIosReversedScheme
        ? [
            '@react-native-google-signin/google-signin',
            { iosUrlScheme: googleIosReversedScheme },
          ]
        : '@react-native-google-signin/google-signin',
      './plugins/withAndroidBuildVariants',
      './plugins/withAndroidAppThemeBackground',
    ],
  };
};
