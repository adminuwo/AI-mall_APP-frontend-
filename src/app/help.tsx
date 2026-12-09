import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { TranslationStrings } from '../constants/i18n';
import { useAuth } from '../context/AuthContext';
import { AppTextInput as TextInput } from '../components/AppTextInput';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { supportApi } from '../services/userWorkspaceApi';

interface FaqItem {
  id: string;
  questionKey: keyof TranslationStrings;
  answerKey: keyof TranslationStrings;
}

const ISSUE_OPTIONS: ReadonlyArray<{
  value:
    | 'General Inquiry'
    | 'Technical Support'
    | 'Account Access'
    | 'Payment Issue'
    | 'Refund Request'
    | 'Other';
  labelKey: keyof TranslationStrings;
}> = [
  { value: 'General Inquiry', labelKey: 'helpIssueGeneral' },
  { value: 'Technical Support', labelKey: 'helpIssueTech' },
  { value: 'Account Access', labelKey: 'helpIssueAccount' },
  { value: 'Payment Issue', labelKey: 'helpIssuePayment' },
  { value: 'Refund Request', labelKey: 'helpIssueRefund' },
  { value: 'Other', labelKey: 'helpIssueOther' },
];

type IssueTypeValue = (typeof ISSUE_OPTIONS)[number]['value'];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'what-is',
    questionKey: 'helpFaq1Q',
    answerKey: 'helpFaq1A',
  },
  {
    id: 'subscription',
    questionKey: 'helpFaq2Q',
    answerKey: 'helpFaq2A',
  },
  {
    id: 'models',
    questionKey: 'helpFaq3Q',
    answerKey: 'helpFaq3A',
  },
  {
    id: 'security',
    questionKey: 'helpFaq4Q',
    answerKey: 'helpFaq4A',
  },
  {
    id: 'agents-limit',
    questionKey: 'helpFaq5Q',
    answerKey: 'helpFaq5A',
  },
];

/**
 * Help & Support screen featuring Knowledge Base (expandable FAQs)
 * and Support Desk (ticket submission form wired to /api/support).
 */
export default function HelpSupportScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'knowledge' | 'support'>(
    'knowledge'
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [issueType, setIssueType] = useState<IssueTypeValue>(
    'General Inquiry'
  );
  const [issueModalVisible, setIssueModalVisible] = useState(false);
  const [issueText, setIssueText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const selectedIssueOption =
    ISSUE_OPTIONS.find((opt) => opt.value === issueType) || ISSUE_OPTIONS[0];

  const toggleFaq = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleSubmitTicket = async () => {
    const trimmedMessage = issueText.trim();
    if (!trimmedMessage) {
      Alert.alert(t('helpMissingTitle'), t('helpMissingMsg'));
      return;
    }

    try {
      setSubmitting(true);
      await supportApi.submitTicket({
        email: user?.email?.trim() || 'guest@aimall24.com',
        senderName: user?.name || 'App User',
        issueType,
        subject: issueType,
        message: trimmedMessage,
        userId: user?.id || user?._id || null,
      });
      Alert.alert(t('helpSubmittedTitle'), t('helpSubmittedMsg'));
      setIssueText('');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not submit support ticket right now.';
      Alert.alert(t('helpSupportNotice'), msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <LinearGradient
      colors={[colors.bgTop, colors.bgMid, colors.bgBottom]}
      locations={[0, 0.55, 1]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        {/* Top Header */}
        <View style={[styles.header, { borderBottomColor: colors.borderLight }]}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={[styles.backBtn, { backgroundColor: colors.backBtnBg }]}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color={colors.textDark} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textDark }]}>
            {t('helpSupport')}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Segmented Tab Bar */}
        <View style={styles.tabOuter}>
          <View
            style={[
              styles.tabBar,
              {
                backgroundColor: colors.cardBg,
                borderColor: colors.cardBorder,
              },
            ]}
          >
            <TouchableOpacity
              onPress={() => setActiveTab('knowledge')}
              style={[
                styles.tabPill,
                activeTab === 'knowledge' && { backgroundColor: colors.primary },
              ]}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === 'knowledge' ? '#FFFFFF' : colors.textMuted,
                  },
                ]}
              >
                {t('knowledgeBase')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveTab('support')}
              style={[
                styles.tabPill,
                activeTab === 'support' && { backgroundColor: colors.primary },
              ]}
              activeOpacity={0.85}
            >
              <Text
                style={[
                  styles.tabText,
                  {
                    color:
                      activeTab === 'support' ? '#FFFFFF' : colors.textMuted,
                  },
                ]}
              >
                {t('supportDesk')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {activeTab === 'knowledge' ? (
              <View style={styles.faqList}>
                {FAQ_ITEMS.map((item) => {
                  const isOpen = expandedId === item.id;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      onPress={() => toggleFaq(item.id)}
                      style={[
                        styles.faqCard,
                        {
                          backgroundColor: colors.cardBg,
                          borderColor: colors.cardBorder,
                        },
                      ]}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: isOpen }}
                    >
                      <View style={styles.faqHeader}>
                        <Text
                          style={[styles.faqQuestion, { color: colors.textDark }]}
                        >
                          {t(item.questionKey)}
                        </Text>
                        <Ionicons
                          name={isOpen ? 'chevron-up' : 'chevron-down'}
                          size={18}
                          color={isOpen ? colors.primaryText : colors.textMuted}
                        />
                      </View>
                      {isOpen && (
                        <Text
                          style={[styles.faqAnswer, { color: colors.textMuted }]}
                        >
                          {t(item.answerKey)}
                        </Text>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <View
                style={[
                  styles.supportCard,
                  {
                    backgroundColor: colors.cardBg,
                    borderColor: colors.cardBorder,
                  },
                ]}
              >
                <Text style={[styles.formLabel, { color: colors.textDark }]}>
                  {t('issueType')}
                </Text>
                <TouchableOpacity
                  onPress={() => setIssueModalVisible(true)}
                  activeOpacity={0.82}
                  style={[
                    styles.dropdownBtn,
                    {
                      backgroundColor: colors.surfaceBg,
                      borderColor: colors.borderLight,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel="Select issue type"
                >
                  <Text style={[styles.dropdownValue, { color: colors.textDark }]}>
                    {t(selectedIssueOption.labelKey)}
                  </Text>
                  <Ionicons
                    name="chevron-down"
                    size={18}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>

                <Text
                  style={[
                    styles.formLabel,
                    styles.spacingTop,
                    { color: colors.textDark },
                  ]}
                >
                  {t('describeIssue')}
                </Text>
                <TextInput
                  value={issueText}
                  onChangeText={setIssueText}
                  placeholder={t('describeIssuePlaceholder')}
                  placeholderTextColor={colors.textSubtle}
                  multiline
                  textAlignVertical="top"
                  style={[
                    styles.textArea,
                    {
                      backgroundColor: colors.surfaceBg,
                      borderColor: colors.borderLight,
                      color: colors.textDark,
                    },
                  ]}
                />

                <TouchableOpacity
                  onPress={handleSubmitTicket}
                  disabled={submitting}
                  activeOpacity={0.86}
                  style={styles.submitWrap}
                  accessibilityRole="button"
                >
                  <LinearGradient
                    colors={[colors.primary, '#7C3AED']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.submitBtn}
                  >
                    {submitting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.submitBtnText}>{t('submitTicket')}</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        {/* Issue Type Dropdown Picker Modal */}
        <Modal
          visible={issueModalVisible}
          transparent
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setIssueModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setIssueModalVisible(false)}
            />
            <LinearGradient
              colors={colors.modalGradient}
              locations={[0, 0.5, 1]}
              style={[styles.modalCard, { borderColor: colors.suggestionBorder }]}
            >
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.textDark }]}>
                  {t('helpSelectIssueType')}
                </Text>
                <TouchableOpacity
                  onPress={() => setIssueModalVisible(false)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              {ISSUE_OPTIONS.map((option) => {
                const selected = issueType === option.value;
                return (
                  <TouchableOpacity
                    key={option.value}
                    onPress={() => {
                      setIssueType(option.value);
                      setIssueModalVisible(false);
                    }}
                    activeOpacity={0.8}
                    style={[
                      styles.modalOptionRow,
                      {
                        backgroundColor: selected
                          ? colors.pillBg
                          : colors.surfaceBg,
                        borderColor: selected
                          ? colors.suggestionBorder
                          : colors.borderLight,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        {
                          color: selected ? colors.primaryText : colors.textDark,
                        },
                      ]}
                    >
                      {t(option.labelKey)}
                    </Text>
                    {selected ? (
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color={colors.primary}
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </LinearGradient>
          </View>
        </Modal>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  headerSpacer: {
    width: 38,
  },
  tabOuter: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
  },
  tabBar: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 6,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  scrollContent: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 32,
  },
  faqList: {
    gap: 12,
  },
  faqCard: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
  },
  faqAnswer: {
    marginTop: 10,
    fontSize: 13.5,
    lineHeight: 20,
  },
  supportCard: {
    borderWidth: 1,
    borderRadius: 22,
    padding: 16,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  spacingTop: {
    marginTop: 14,
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  dropdownValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  textArea: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    minHeight: 132,
    fontSize: 14,
  },
  submitWrap: {
    borderRadius: 14,
    overflow: 'hidden',
    marginTop: 16,
  },
  submitBtn: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(18, 17, 26, 0.52)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    borderRadius: 24,
    padding: 18,
    borderWidth: 1.2,
    gap: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  modalOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  modalOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
