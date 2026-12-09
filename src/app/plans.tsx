import React from 'react';
import {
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
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

/**
 * Subscription & Plan screen showing the active AISA™ tier and available upgrades.
 */
export default function PlansScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { t } = useLanguage();

  const rawPlan = String(
    (user as { plan?: string } | null)?.plan || 'free'
  ).toLowerCase();
  const isPro = rawPlan === 'pro' || rawPlan === 'quantum';

  const plans = [
    {
      id: 'free',
      title: t('freePlanTitle'),
      price: t('freePlanPrice'),
      desc: t('freePlanDesc'),
      active: !isPro,
      icon: 'sparkles-outline' as const,
      features: [
        t('planFeatureChat'),
        t('planFeatureVoice'),
        t('planFeatureAgents'),
      ],
    },
    {
      id: 'pro',
      title: t('proPlanTitle'),
      price: t('proPlanPrice'),
      desc: t('proPlanDesc'),
      active: isPro,
      icon: 'diamond-outline' as const,
      features: [
        t('planFeatureProAgents'),
        t('planFeaturePriority'),
        t('planFeatureVoice'),
      ],
    },
    {
      id: 'team',
      title: t('teamPlanTitle'),
      price: t('teamPlanPrice'),
      desc: t('teamPlanDesc'),
      active: false,
      icon: 'briefcase-outline' as const,
      features: [
        t('planFeatureTeam'),
        t('planFeaturePriority'),
        t('planFeatureProAgents'),
      ],
    },
  ];

  return (
    <LinearGradient
      colors={[colors.bgTop, colors.bgMid, colors.bgBottom]}
      locations={[0, 0.55, 1]}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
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
            {t('plansScreenTitle')}
          </Text>
          <View style={styles.headerSpacer} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {plans.map((plan) => (
            <View
              key={plan.id}
              style={[
                styles.planCard,
                {
                  backgroundColor: colors.cardBg,
                  borderColor: plan.active ? colors.primary : colors.cardBorder,
                  borderWidth: plan.active ? 1.6 : 1,
                },
              ]}
            >
              <View style={styles.planTopRow}>
                <View style={styles.planTitleRow}>
                  <View style={[styles.iconBox, { backgroundColor: colors.pillBg }]}>
                    <Ionicons name={plan.icon} size={18} color={colors.primaryText} />
                  </View>
                  <View style={styles.flex}>
                    <Text style={[styles.planTitle, { color: colors.textDark }]}>
                      {plan.title}
                    </Text>
                    <Text style={[styles.planPrice, { color: colors.primaryText }]}>
                      {plan.price}
                    </Text>
                  </View>
                </View>

                {plan.active ? (
                  <View style={[styles.badge, { backgroundColor: colors.pillBg }]}>
                    <Text style={[styles.badgeText, { color: colors.primaryText }]}>
                      {t('activePlanBadge')}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text style={[styles.planDesc, { color: colors.textMuted }]}>
                {plan.desc}
              </Text>

              <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

              <View style={styles.featureList}>
                {plan.features.map((feat, idx) => (
                  <Text
                    key={`${plan.id}-feat-${idx}`}
                    style={[styles.featureItem, { color: colors.textDark }]}
                  >
                    {feat}
                  </Text>
                ))}
              </View>

              {!plan.active ? (
                <TouchableOpacity
                  onPress={() => router.push('/help')}
                  activeOpacity={0.86}
                  style={styles.ctaWrap}
                >
                  <LinearGradient
                    colors={[colors.primary, '#7C3AED']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.ctaBtn}
                  >
                    <Text style={styles.ctaText}>{t('upgradeViaSupportBtn')}</Text>
                  </LinearGradient>
                </TouchableOpacity>
              ) : null}
            </View>
          ))}
        </ScrollView>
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
    paddingVertical: 12,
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
    fontSize: 17,
    fontWeight: '800',
  },
  headerSpacer: {
    width: 38,
  },
  scrollContent: {
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 14,
  },
  planCard: {
    borderRadius: 22,
    padding: 16,
    gap: 10,
  },
  planTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  planTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  planPrice: {
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  planDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  featureList: {
    gap: 6,
  },
  featureItem: {
    fontSize: 13,
    lineHeight: 19,
  },
  ctaWrap: {
    marginTop: 6,
    borderRadius: 14,
    overflow: 'hidden',
  },
  ctaBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

