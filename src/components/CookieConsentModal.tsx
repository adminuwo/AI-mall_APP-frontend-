import React, { useEffect, useState } from 'react';
import {
  Modal,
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
  CookieConsentChoice,
  getStoredCookieConsent,
  setStoredCookieConsent,
} from '../services/secureStorage';
import { AisaLogo } from './AisaLogo';

/**
 * First-visit cookie & local storage consent modal shown once until the user
 * chooses either "Accept All" or "Reject Non-Essential".
 */
export function CookieConsentModal() {
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const existing = await getStoredCookieConsent();
      if (mounted && !existing) {
        setVisible(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleChoice = async (choice: CookieConsentChoice) => {
    setVisible(false);
    await setStoredCookieConsent(choice);
  };

  if (!visible) return null;

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => void handleChoice('essential')}
    >
      <View style={styles.overlay}>
        <LinearGradient
          colors={colors.modalGradient}
          locations={[0, 0.5, 1]}
          style={[styles.card, { borderColor: colors.suggestionBorder }]}
        >
          <View style={styles.topIconRow}>
            <AisaLogo size={46} />
          </View>

          <Text style={[styles.title, { color: colors.textDark }]}>
            {t('cookieTitle')}
          </Text>

          <Text style={[styles.desc, { color: colors.textMuted }]}>
            {t('cookieDesc')}
          </Text>

          <View
            style={[
              styles.infoBox,
              {
                backgroundColor: colors.surfaceBg,
                borderColor: colors.borderLight,
              },
            ]}
          >
            <Text style={[styles.infoItem, { color: colors.textDark }]}>
              • <Text style={styles.bold}>{t('cookieEssentialLabel')}</Text> {t('cookieEssentialDesc')}
            </Text>
            <Text style={[styles.infoItem, { color: colors.textDark }]}>
              • <Text style={styles.bold}>{t('cookieNonEssentialLabel')}</Text> {t('cookieNonEssentialDesc')}
            </Text>
          </View>

          <View style={styles.btnStack}>
            <TouchableOpacity
              onPress={() => void handleChoice('all')}
              activeOpacity={0.86}
              style={styles.primaryBtnWrap}
              accessibilityRole="button"
              accessibilityLabel="Accept All Cookies"
            >
              <LinearGradient
                colors={[colors.primary, '#7C3AED']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtn}
              >
                <Ionicons name="checkmark-circle-outline" size={17} color="#FFFFFF" />
                <Text style={styles.primaryBtnText}>{t('acceptAll')}</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => void handleChoice('essential')}
              activeOpacity={0.8}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: colors.surfaceBg,
                  borderColor: colors.borderLight,
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Reject Non-Essential Cookies"
            >
              <Text style={[styles.secondaryBtnText, { color: colors.textMuted }]}>
                {t('rejectNonEssential')}
              </Text>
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
    paddingHorizontal: 22,
  },
  card: {
    width: '100%',
    maxWidth: 370,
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
  topIconRow: {
    marginBottom: 10,
  },
  title: {
    fontSize: 18.5,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  desc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 14,
  },
  infoBox: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 5,
    marginBottom: 16,
  },
  infoItem: {
    fontSize: 12,
    lineHeight: 17,
  },
  bold: {
    fontWeight: '700',
  },
  btnStack: {
    width: '100%',
    gap: 9,
  },
  primaryBtnWrap: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});

