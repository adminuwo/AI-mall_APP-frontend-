import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import {
  getStoredDeviceFolderAccess,
  setStoredDeviceFolderAccess,
} from '../services/secureStorage';

interface PermissionRequest {
  resolve: (granted: boolean) => void;
}

type PermissionListener = (req: PermissionRequest | null) => void;

let activeListener: PermissionListener | null = null;
let pendingRequest: PermissionRequest | null = null;

/**
 * Ensures the user has granted first-time permission to access/open their
 * device folders and files before launching the gallery or document picker.
 */
export async function ensureDeviceFolderPermission(): Promise<boolean> {
  const alreadyGranted = await getStoredDeviceFolderAccess();
  if (alreadyGranted) {
    return true;
  }

  // Wait briefly so any preceding Alert/Modal dismissal finishes cleanly.
  await new Promise<void>((resolve) => setTimeout(resolve, 120));

  if (!activeListener) {
    return new Promise<boolean>((resolve) => {
      Alert.alert(
        'Allow Folder & File Access',
        'AISA™ needs permission to access and open your device folders so you can select photos and documents to upload.',
        [
          {
            text: "Don't Allow",
            style: 'cancel',
            onPress: () => resolve(false),
          },
          {
            text: 'Allow Access',
            onPress: () => {
              void setStoredDeviceFolderAccess(true);
              resolve(true);
            },
          },
        ],
        { cancelable: true, onDismiss: () => resolve(false) }
      );
    });
  }

  if (pendingRequest) {
    pendingRequest.resolve(false);
    pendingRequest = null;
  }

  return new Promise<boolean>((resolve) => {
    const req: PermissionRequest = { resolve };
    pendingRequest = req;
    activeListener?.(req);
  });
}

/**
 * Global themed modal host that asks the user for device folder/file access
 * the first time they try to upload a photo or document from their device.
 */
export function DeviceFolderPermissionHost() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [request, setRequest] = useState<PermissionRequest | null>(null);

  useEffect(() => {
    activeListener = (next) => setRequest(next);
    return () => {
      activeListener = null;
      if (pendingRequest) {
        pendingRequest.resolve(false);
        pendingRequest = null;
      }
    };
  }, []);

  if (!request) return null;

  const handleDecision = async (allowed: boolean) => {
    const current = request;
    setRequest(null);
    if (pendingRequest === current) {
      pendingRequest = null;
    }
    if (allowed) {
      await setStoredDeviceFolderAccess(true);
    }
    current.resolve(allowed);
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => void handleDecision(false)}
    >
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => void handleDecision(false)}
        />
        <LinearGradient
          colors={colors.modalGradient}
          locations={[0, 0.5, 1]}
          style={[styles.card, { borderColor: colors.suggestionBorder }]}
        >
          <View
            style={[
              styles.iconBadge,
              {
                backgroundColor: colors.pillBg,
                borderColor: colors.suggestionBorder,
              },
            ]}
          >
            <Ionicons
              name="folder-open-outline"
              size={28}
              color={colors.primaryText}
            />
          </View>

          <Text style={[styles.title, { color: colors.textDark }]}>
            {t('folderPermTitle')}
          </Text>

          <Text style={[styles.desc, { color: colors.textMuted }]}>
            {t('folderPermDesc')}
          </Text>

          <View style={styles.btnRow}>
            <TouchableOpacity
              onPress={() => void handleDecision(false)}
              activeOpacity={0.8}
              style={[
                styles.secondaryBtn,
                styles.flexBtn,
                {
                  backgroundColor: colors.surfaceBg,
                  borderColor: colors.borderLight,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Don't Allow"
            >
              <Text style={[styles.secondaryBtnText, { color: colors.textMuted }]}>
                {t('dontAllow')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => void handleDecision(true)}
              activeOpacity={0.86}
              style={[styles.primaryBtnWrap, styles.flexBtn]}
              accessibilityRole="button"
              accessibilityLabel="Allow Access"
            >
              <LinearGradient
                colors={[colors.primary, '#7C3AED']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtn}
              >
                <Text style={styles.primaryBtnText}>{t('allowAccess')}</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 17, 26, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 26,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 20,
    alignItems: 'center',
    borderWidth: 1.2,
    shadowColor: '#3B2FA3',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 12,
  },
  iconBadge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  desc: {
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 18,
  },
  btnRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  flexBtn: {
    flex: 1,
  },
  primaryBtnWrap: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  primaryBtn: {
    paddingVertical: 12.5,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    paddingVertical: 12.5,
    paddingHorizontal: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

