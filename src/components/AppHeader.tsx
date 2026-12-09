import React from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from 'expo-router';
import { COLORS } from '../constants/theme';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';

interface AppHeaderProps {
  userName?: string;
  onNewChat?: () => void;
  onHistory?: () => void;
  onShareChat?: () => void;
  onNotifications?: () => void;
  unreadNotificationsCount?: number;
}

/**
 * Shared top navigation bar with hamburger drawer trigger, AI MALL™ brand,
 * and user greeting pill.
 */
export function AppHeader({
  userName,
  onNewChat,
  onHistory,
  onShareChat,
  onNotifications,
  unreadNotificationsCount = 0,
}: AppHeaderProps) {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { t } = useLanguage();
  const resolvedUserName = userName || `${t('hiPrefix')} ${t('guest').toUpperCase()}`;

  const handleOpenDrawer = () => {
    navigation.dispatch({ type: 'OPEN_DRAWER' });
  };

  return (
    <View style={[styles.header, { borderBottomColor: colors.borderLight }]}>
      <View style={styles.leftGroup}>
        <TouchableOpacity
          onPress={handleOpenDrawer}
          style={styles.menuButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          accessibilityRole="button"
          accessibilityLabel="Open navigation menu"
        >
          <Ionicons name="menu" size={26} color={colors.textDark} />
        </TouchableOpacity>

        <View style={styles.brandWordmark}>
          <Text style={[styles.brandText, { color: colors.primaryText }]} numberOfLines={1}>
            AISA
          </Text>
          <Text style={[styles.tmText, { color: colors.primaryText }]}>TM</Text>
        </View>
      </View>

      <View style={styles.rightGroup}>
        {onHistory ? (
          <TouchableOpacity
            onPress={onHistory}
            style={[styles.newChatBtn, { backgroundColor: colors.pillBg }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Chat history"
          >
            <Ionicons name="time-outline" size={19} color={colors.primaryText} />
          </TouchableOpacity>
        ) : null}

        {onNewChat ? (
          <TouchableOpacity
            onPress={onNewChat}
            style={[styles.newChatBtn, { backgroundColor: colors.pillBg }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="New chat"
          >
            <Ionicons name="add" size={20} color={colors.primaryText} />
          </TouchableOpacity>
        ) : null}

        <View style={[styles.userPill, { backgroundColor: colors.pillBg }]}>
          <Text style={[styles.userPillText, { color: colors.primaryText }]} numberOfLines={1}>
            {resolvedUserName}
          </Text>
        </View>

        {onNotifications ? (
          <TouchableOpacity
            onPress={onNotifications}
            style={[styles.newChatBtn, { backgroundColor: colors.pillBg }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t('notifications')}
          >
            <Ionicons name="notifications-outline" size={18} color={colors.primaryText} />
            {unreadNotificationsCount > 0 ? (
              <View style={styles.notifDot} />
            ) : null}
          </TouchableOpacity>
        ) : null}

        {onShareChat ? (
          <TouchableOpacity
            onPress={onShareChat}
            style={[styles.newChatBtn, { backgroundColor: colors.pillBg }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Share chat session"
          >
            <Ionicons name="share-outline" size={18} color={colors.primaryText} />
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: Platform.OS === 'ios' ? 10 : 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderLight,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexShrink: 1,
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandWordmark: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  brandText: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.4,
    paddingRight: 2,
  },
  tmText: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '800',
    marginTop: 1,
    marginLeft: 1.5,
    paddingRight: 2,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  newChatBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.pillBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userPill: {
    backgroundColor: COLORS.pillBg,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    maxWidth: 118,
    flexShrink: 1,
  },
  notifDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#EF4444',
  },
  userPillText: {
    color: COLORS.primary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
});

