import React, { useCallback, useRef, useState } from 'react';
import {
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  ScrollViewProps,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../context/ThemeContext';

export interface HorizontalSlideBarProps {
  containerWidth: number;
  contentWidth: number;
  scrollX: number;
  onSeek?: (offsetX: number) => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Slim interactive horizontal slidebar rendered beneath overflowing
 * horizontal ScrollViews/FlatLists so users can both see scroll progress
 * and scrub horizontally.
 */
export function HorizontalSlideBar({
  containerWidth,
  contentWidth,
  scrollX,
  onSeek,
  style,
}: HorizontalSlideBarProps) {
  const { colors } = useTheme();
  const [trackWidth, setTrackWidth] = useState(0);

  const canScroll = contentWidth > containerWidth + 4 && containerWidth > 0;
  const maxScroll = Math.max(1, contentWidth - containerWidth);
  const ratio = canScroll ? Math.min(1, Math.max(0.18, containerWidth / contentWidth)) : 1;
  const thumbWidth = trackWidth > 0 ? Math.max(28, trackWidth * ratio) : 0;
  const maxThumbOffset = Math.max(0, trackWidth - thumbWidth);
  const progress = Math.min(1, Math.max(0, scrollX / maxScroll));
  const thumbOffset = progress * maxThumbOffset;

  const seekFromLocationX = useCallback(
    (locationX: number) => {
      if (!onSeek || !canScroll || trackWidth <= 0) return;
      const centered = locationX - thumbWidth / 2;
      const clampedOffset = Math.min(maxThumbOffset, Math.max(0, centered));
      const targetProgress = maxThumbOffset > 0 ? clampedOffset / maxThumbOffset : 0;
      onSeek(targetProgress * maxScroll);
    },
    [canScroll, maxScroll, maxThumbOffset, onSeek, thumbWidth, trackWidth]
  );

  if (!canScroll) {
    return null;
  }

  return (
    <View
      style={[styles.hitArea, style]}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => Boolean(onSeek)}
      onMoveShouldSetResponder={() => Boolean(onSeek)}
      onResponderGrant={(e) => seekFromLocationX(e.nativeEvent.locationX)}
      onResponderMove={(e) => seekFromLocationX(e.nativeEvent.locationX)}
    >
      <View
        style={[
          styles.track,
          {
            backgroundColor: colors.isDark
              ? 'rgba(148, 163, 184, 0.22)'
              : 'rgba(99, 102, 241, 0.16)',
          },
        ]}
      >
        {thumbWidth > 0 ? (
          <View
            style={[
              styles.thumb,
              {
                width: thumbWidth,
                backgroundColor: colors.primary,
                transform: [{ translateX: thumbOffset }],
              },
            ]}
          />
        ) : null}
      </View>
    </View>
  );
}

/**
 * Hook returning scroll-tracking props and synchronized props for HorizontalSlideBar.
 */
export function useHorizontalSlideBar(onSeek?: (offsetX: number) => void) {
  const [containerWidth, setContainerWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [scrollX, setScrollX] = useState(0);

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setContainerWidth(e.nativeEvent.layout.width);
  }, []);

  const onContentSizeChange = useCallback((w: number) => {
    setContentWidth(w);
  }, []);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setScrollX(e.nativeEvent.contentOffset.x);
  }, []);

  return {
    scrollProps: {
      onLayout,
      onContentSizeChange,
      onScroll,
      scrollEventThrottle: 16 as const,
    },
    slideBarProps: {
      containerWidth,
      contentWidth,
      scrollX,
      onSeek,
    },
  };
}

interface HorizontalSlideScrollViewProps extends ScrollViewProps {
  barStyle?: StyleProp<ViewStyle>;
  wrapperStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * Drop-in horizontal ScrollView paired with an interactive HorizontalSlideBar.
 */
export function HorizontalSlideScrollView({
  barStyle,
  wrapperStyle,
  children,
  ...scrollViewProps
}: HorizontalSlideScrollViewProps) {
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const handleSeek = useCallback((offsetX: number) => {
    scrollRef.current?.scrollTo({ x: offsetX, animated: false });
  }, []);
  const { scrollProps, slideBarProps } = useHorizontalSlideBar(handleSeek);

  return (
    <View style={wrapperStyle}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        {...scrollViewProps}
        onLayout={(e) => {
          scrollProps.onLayout(e);
          scrollViewProps.onLayout?.(e);
        }}
        onContentSizeChange={(w, h) => {
          scrollProps.onContentSizeChange(w);
          scrollViewProps.onContentSizeChange?.(w, h);
        }}
        onScroll={(e) => {
          scrollProps.onScroll(e);
          scrollViewProps.onScroll?.(e);
        }}
        scrollEventThrottle={16}
      >
        {children}
      </ScrollView>
      <HorizontalSlideBar {...slideBarProps} style={barStyle} />
    </View>
  );
}

const styles = StyleSheet.create({
  hitArea: {
    height: 16,
    justifyContent: 'center',
  },
  track: {
    height: 4,
    borderRadius: 999,
    overflow: 'hidden',
    width: '100%',
  },
  thumb: {
    height: 4,
    borderRadius: 999,
  },
});

