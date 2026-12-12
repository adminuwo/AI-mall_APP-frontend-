import React, { useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { LanguageCode } from '../constants/i18n';
import { useTheme } from '../context/ThemeContext';
import {
  ClarifyingQuestion,
  formatClarifyingAnswers,
  getClarifyingUiCopy,
} from '../utils/clarifyingQuestions';

interface ClarifyingQuestionsCardProps {
  questions: ClarifyingQuestion[];
  languageCode: LanguageCode;
  isActive: boolean;
  disabled?: boolean;
  onSubmitAnswers: (formattedReply: string) => void;
  onSkip: (skipPrompt: string) => void;
}

export function ClarifyingQuestionsCard({
  questions,
  languageCode,
  isActive,
  disabled = false,
  onSubmitAnswers,
  onSkip,
}: ClarifyingQuestionsCardProps) {
  const { colors } = useTheme();
  const ui = useMemo(() => getClarifyingUiCopy(languageCode), [languageCode]);

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [customOpen, setCustomOpen] = useState<Record<string, boolean>>({});
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const locked = !isActive || submitted || disabled;

  const formattedReply = useMemo(
    () => formatClarifyingAnswers(questions, selectedOptions, customAnswers),
    [customAnswers, questions, selectedOptions]
  );

  const hasAnyAnswer = formattedReply.trim().length > 0;

  const handleSelectOption = (qId: string, option: string) => {
    if (locked) return;
    setCustomOpen((prev) => ({ ...prev, [qId]: false }));
    setCustomAnswers((prev) => ({ ...prev, [qId]: '' }));
    setSelectedOptions((prev) => ({
      ...prev,
      [qId]: prev[qId] === option ? '' : option,
    }));
  };

  const handleToggleOther = (qId: string) => {
    if (locked) return;
    setSelectedOptions((prev) => ({ ...prev, [qId]: '' }));
    setCustomOpen((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleSubmit = () => {
    if (locked || !hasAnyAnswer) return;
    setSubmitted(true);
    onSubmitAnswers(formattedReply);
  };

  const handleSkipClick = () => {
    if (locked) return;
    setSubmitted(true);
    onSkip(ui.skipPrompt);
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surfaceBg,
          borderColor: colors.cardBorder,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={[styles.badge, { backgroundColor: colors.pillBg }]}>
          <Ionicons name="help-circle-outline" size={14} color={colors.primaryText} />
          <Text style={[styles.badgeText, { color: colors.primaryText }]}>
            {ui.badge}
          </Text>
        </View>

        {(!isActive || submitted) && (
          <View style={[styles.answeredBadge, { backgroundColor: colors.pillBg }]}>
            <Ionicons name="checkmark" size={12} color={colors.primaryText} />
            <Text style={[styles.answeredText, { color: colors.primaryText }]}>
              {ui.answeredBadge}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.questionsStack}>
        {questions.map((q, idx) => {
          const picked = selectedOptions[q.id] || '';
          const isOtherActive = Boolean(customOpen[q.id]);
          const customVal = customAnswers[q.id] || '';

          return (
            <View key={q.id} style={styles.questionBlock}>
              <Text style={[styles.questionTitle, { color: colors.textDark }]}>
                {idx + 1}. {q.question}
              </Text>

              <View style={styles.chipsRow}>
                {q.options.map((opt) => {
                  const selected = picked === opt && !isOtherActive;
                  return (
                    <TouchableOpacity
                      key={opt}
                      activeOpacity={0.78}
                      disabled={locked}
                      onPress={() => handleSelectOption(q.id, opt)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected ? colors.primary : colors.cardBg,
                          borderColor: selected ? colors.primary : colors.cardBorder,
                          opacity: locked && !selected ? 0.72 : 1,
                        },
                      ]}
                    >
                      {selected ? (
                        <Ionicons name="checkmark" size={13} color="#FFFFFF" />
                      ) : null}
                      <Text
                        style={[
                          styles.chipText,
                          { color: selected ? '#FFFFFF' : colors.textDark },
                        ]}
                      >
                        {opt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                {isActive && !submitted ? (
                  <TouchableOpacity
                    activeOpacity={0.78}
                    disabled={locked}
                    onPress={() => handleToggleOther(q.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: isOtherActive ? colors.pillBg : colors.cardBg,
                        borderColor: isOtherActive ? colors.primary : colors.cardBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name="create-outline"
                      size={13}
                      color={isOtherActive ? colors.primaryText : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.chipText,
                        { color: isOtherActive ? colors.primaryText : colors.textMuted },
                      ]}
                    >
                      {ui.otherChip}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              {isOtherActive && isActive && !submitted ? (
                <TextInput
                  value={customVal}
                  editable={!locked}
                  onChangeText={(txt) =>
                    setCustomAnswers((prev) => ({
                      ...prev,
                      [q.id]: txt,
                    }))
                  }
                  onSubmitEditing={handleSubmit}
                  placeholder={ui.otherPlaceholder}
                  placeholderTextColor={colors.textSubtle}
                  style={[
                    styles.customInput,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.cardBorder,
                      color: colors.textDark,
                    },
                  ]}
                />
              ) : null}
            </View>
          );
        })}
      </View>

      {isActive && !submitted ? (
        <View style={[styles.footerRow, { borderTopColor: colors.borderLight }]}>
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={locked}
            onPress={handleSkipClick}
            style={[
              styles.skipBtn,
              {
                backgroundColor: colors.cardBg,
                borderColor: colors.cardBorder,
              },
            ]}
          >
            <Text style={[styles.skipBtnText, { color: colors.textMuted }]}>
              {ui.skipBtn}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={locked || !hasAnyAnswer}
            onPress={handleSubmit}
            style={[
              styles.continueBtn,
              {
                backgroundColor: colors.primary,
                opacity: locked || !hasAnyAnswer ? 0.42 : 1,
              },
            ]}
          >
            <Text style={styles.continueBtnText}>{ui.continueBtn}</Text>
            <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 10,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  answeredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  answeredText: {
    fontSize: 10,
    fontWeight: '700',
  },
  questionsStack: {
    gap: 14,
  },
  questionBlock: {
    gap: 8,
  },
  questionTitle: {
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  customInput: {
    marginTop: 2,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 12.5,
  },
  footerRow: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
  },
  skipBtn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  skipBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  continueBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 8,
  },
  continueBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});

