import React, { ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { AiMallLogo } from '../components/AiMallLogo';
import { AppTextInput as TextInput } from '../components/AppTextInput';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { useKeyboardHeight } from '../utils/keyboardDismiss';

const OTP_LENGTH = 6;

/**
 * Two-step Reset Password flow:
 * 1) Request 6-digit OTP via POST /auth/forgot-password
 * 2) Enter 6-digit OTP + new password via POST /auth/verify-otp
 */
export default function ResetPasswordScreen() {
  const { isAuthenticated, forgotPassword, resetPasswordWithOtp } = useAuth();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const params = useLocalSearchParams<{ from?: string }>();
  const [step, setStep] = useState<'email' | 'verify'>('email');
  const [email, setEmail] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(
    Array(OTP_LENGTH).fill('')
  );
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const otpRefs = useRef<Array<{ focus: () => void } | null>>([]);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const newPasswordYRef = useRef(0);
  const confirmPasswordYRef = useRef(0);
  const keyboardHeight = useKeyboardHeight();

  const scrollToField = (y: number) => {
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - 90),
        animated: true,
      });
    }, 120);
  };

  const handleSendOtp = async (isResend = false) => {
    const trimmed = email.trim();
    if (!trimmed) {
      Alert.alert(t('emailRequiredTitle'), t('emailRequiredMsg'));
      return;
    }
    try {
      setSubmitting(true);
      const message = await forgotPassword(trimmed);
      setStep('verify');
      if (isResend) {
        Alert.alert(t('otpResentTitle'), message);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not send reset OTP.';
      Alert.alert(t('resetErrorTitle'), msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpChange = (text: string, index: number) => {
    const digitsOnly = text.replace(/\D/g, '');
    if (!digitsOnly) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    // Handle paste of full 6-digit code
    if (digitsOnly.length > 1) {
      const next = Array(OTP_LENGTH).fill('');
      for (let i = 0; i < OTP_LENGTH; i++) {
        next[i] = digitsOnly[i] || '';
      }
      setOtpDigits(next);
      const lastFilled = Math.min(digitsOnly.length, OTP_LENGTH) - 1;
      otpRefs.current[lastFilled]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digitsOnly;
      return next;
    });

    if (index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleUpdatePassword = async () => {
    const otp = otpDigits.join('');
    if (otp.length !== OTP_LENGTH) {
      Alert.alert(t('invalidCodeTitle'), t('invalidCodeMsg'));
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert(t('weakPasswordTitle'), t('passwordMin6Msg'));
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert(t('mismatchTitle'), t('passwordsDoNotMatchMsg'));
      return;
    }

    try {
      setSubmitting(true);
      const message = await resetPasswordWithOtp({
        email: email.trim(),
        otp,
        newPassword,
      });
      Alert.alert(t('successTitle'), message, [
        { text: t('signInBtn'), onPress: () => router.replace('/login') },
      ]);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to update password.';
      Alert.alert(t('verificationErrorTitle'), msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleBack = () => {
    if (step === 'verify') {
      setStep('email');
      return;
    }
    if (params.from === 'profile') {
      router.navigate('/profile');
    } else if (params.from === 'login') {
      router.navigate('/login');
    } else if (isAuthenticated) {
      router.navigate('/profile');
    } else {
      router.navigate('/login');
    }
  };

  return (
    <LinearGradient
      colors={[colors.bgTop, colors.bgMid, colors.bgBottom]}
      locations={[0, 0.55, 1]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={handleBack}
            style={[styles.backBtn, { backgroundColor: colors.backBtnBg }]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.textDark} />
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingBottom: 36 + (Platform.OS === 'android' ? keyboardHeight : 0),
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {step === 'email' ? (
              <>
                <View style={styles.centerHeader}>
                  <AiMallLogo size={58} />
                  <Text style={[styles.title, { color: colors.textDark }]}>
                    {t('resetPassword')}
                  </Text>
                  <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                    {t('resetPasswordPrompt')}
                  </Text>
                </View>

                <View style={styles.formSection}>
                  <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                    {t('emailAddress')}
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.cardBg,
                        borderColor: colors.cardBorder,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="mail-outline"
                      size={18}
                      color={colors.primaryText}
                    />
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      placeholder={t('enterYourEmail')}
                      placeholderTextColor={colors.textSubtle}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={[styles.textInput, { color: colors.textDark }]}
                    />
                  </View>

                  <TouchableOpacity
                    onPress={() => handleSendOtp(false)}
                    disabled={submitting}
                    activeOpacity={0.88}
                    style={styles.ctaWrap}
                  >
                    <LinearGradient
                      colors={[colors.primary, '#7C3AED']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.ctaBtn}
                    >
                      {submitting ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <>
                          <Text style={styles.ctaText}>{t('sendOtpCode')}</Text>
                          <Ionicons
                            name="arrow-forward"
                            size={16}
                            color="#FFFFFF"
                          />
                        </>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <View style={styles.centerHeader}>
                  <AiMallLogo size={54} />
                  <Text style={[styles.title, { color: colors.textDark }]}>
                    {t('enterVerificationCode')}
                  </Text>
                  <Text style={[styles.subtitle, { color: colors.textMuted }]}>
                    {t('resetOtpSentPrefix')}{'\n'}
                    <Text style={[styles.emailHighlight, { color: colors.textDark }]}>
                      {email.trim()}.
                    </Text>
                    {'\n'}{t('resetOtpSentInstruction')}
                  </Text>
                </View>

                <View style={styles.formSection}>
                  <Text style={[styles.otpSectionLabel, { color: colors.textMuted }]}>
                    {t('resetOtpBoxLabel')}
                  </Text>

                  <View style={styles.otpRow}>
                    {otpDigits.map((digit, index) => {
                      const isFocused = focusedIndex === index;
                      return (
                        <TextInput
                          key={`otp-${index}`}
                          ref={(ref) => {
                            otpRefs.current[index] = ref;
                          }}
                          value={digit}
                          onChangeText={(text) => handleOtpChange(text, index)}
                          onKeyPress={({ nativeEvent }) =>
                            handleOtpKeyPress(nativeEvent.key, index)
                          }
                          onFocus={() => setFocusedIndex(index)}
                          keyboardType="number-pad"
                          maxLength={index === 0 ? OTP_LENGTH : 1}
                          style={[
                            styles.otpBox,
                            {
                              backgroundColor: colors.cardBg,
                              borderColor: isFocused ? colors.primary : colors.cardBorder,
                              color: colors.textDark,
                            },
                          ]}
                          placeholder={isFocused ? '_' : ''}
                          placeholderTextColor={colors.primaryText}
                          textAlign="center"
                        />
                      );
                    })}
                  </View>

                  <Text style={[styles.otpHelper, { color: colors.textMuted }]}>
                    {t('resetOtpSpamHint')}
                  </Text>

                  <Text style={[styles.verifyLabel, { color: colors.textMuted }]}>
                    {t('newPasswordLabel')}
                  </Text>
                  <View
                    onLayout={(e) => {
                      newPasswordYRef.current = e.nativeEvent.layout.y;
                    }}
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.cardBg,
                        borderColor: colors.cardBorder,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="key-outline"
                      size={18}
                      color={colors.primaryText}
                    />
                    <TextInput
                      value={newPassword}
                      onChangeText={setNewPassword}
                      placeholder={t('enterNewPasswordPlaceholder')}
                      placeholderTextColor={colors.textSubtle}
                      secureTextEntry={!showNewPassword}
                      onFocus={() => scrollToField(newPasswordYRef.current)}
                      style={[styles.textInput, { color: colors.textDark }]}
                    />
                    <TouchableOpacity
                      onPress={() => setShowNewPassword((prev) => !prev)}
                    >
                      <Ionicons
                        name={
                          showNewPassword ? 'eye-off-outline' : 'eye-outline'
                        }
                        size={18}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>
                  </View>

                  <Text
                    style={[
                      styles.verifyLabel,
                      styles.confirmLabelSpacing,
                      { color: colors.textMuted },
                    ]}
                  >
                    {t('confirmNewPasswordLabel')}
                  </Text>
                  <View
                    onLayout={(e) => {
                      confirmPasswordYRef.current = e.nativeEvent.layout.y;
                    }}
                    style={[
                      styles.inputBox,
                      {
                        backgroundColor: colors.cardBg,
                        borderColor: colors.cardBorder,
                        borderWidth: 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="key-outline"
                      size={18}
                      color={colors.primaryText}
                    />
                    <TextInput
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder={t('reenterNewPasswordPlaceholder')}
                      placeholderTextColor={colors.textSubtle}
                      secureTextEntry={!showConfirmPassword}
                      onFocus={() => scrollToField(confirmPasswordYRef.current)}
                      style={[styles.textInput, { color: colors.textDark }]}
                    />
                    <TouchableOpacity
                      onPress={() => setShowConfirmPassword((prev) => !prev)}
                    >
                      <Ionicons
                        name={
                          showConfirmPassword
                            ? 'eye-off-outline'
                            : 'eye-outline'
                        }
                        size={18}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity
                    onPress={handleUpdatePassword}
                    disabled={submitting}
                    activeOpacity={0.88}
                    style={styles.ctaWrap}
                  >
                    <LinearGradient
                      colors={[colors.primary, '#7C3AED']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.ctaBtn}
                    >
                      {submitting ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <>
                          <Text style={styles.updateBtnText}>
                            {t('updatePasswordBtn')}
                          </Text>
                          <Ionicons
                            name="checkmark-circle-outline"
                            size={18}
                            color="#FFFFFF"
                          />
                        </>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>

                  <View style={styles.footerLinks}>
                    <TouchableOpacity
                      onPress={() => handleSendOtp(true)}
                      disabled={submitting}
                      style={styles.resendBtn}
                    >
                      <Ionicons name="refresh" size={14} color={colors.primaryText} />
                      <Text style={[styles.resendText, { color: colors.primaryText }]}>
                        {t('resendCode')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        setStep('email');
                        setOtpDigits(Array(OTP_LENGTH).fill(''));
                      }}
                    >
                      <Text style={[styles.changeEmailText, { color: colors.textDark }]}>
                        {t('changeEmailQ')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 8,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  centerHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 14,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: '#475569',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 8,
  },
  emailHighlight: {
    color: '#1E293B',
    fontWeight: '600',
  },
  formSection: {
    width: '100%',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
    marginLeft: 2,
  },
  otpSectionLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  otpBox: {
    flex: 1,
    height: 52,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
    borderWidth: 1.5,
    borderColor: 'rgba(226, 232, 240, 0.9)',
  },
  otpBoxFocused: {
    borderColor: '#6D4AFF',
  },
  otpHelper: {
    fontSize: 11,
    color: '#475569',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  verifyLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  confirmLabelSpacing: {
    marginTop: 14,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 52,
    gap: 10,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
    color: '#0F172A',
  },
  ctaWrap: {
    marginTop: 18,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 999,
    shadowColor: '#5B46F6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 4,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  updateBtn: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 52,
    borderRadius: 999,
    backgroundColor: '#5FD4A2',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 3,
  },
  updateBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  footerLinks: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 22,
    paddingHorizontal: 6,
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  resendText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4F46E5',
  },
  changeEmailText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
});
