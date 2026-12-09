const { withAndroidStyles } = require('expo/config-plugins');

/**
 * Sets AppTheme's `android:windowBackground` to `@color/splashscreen_background`
 * so Android does not show a black DayNight fallback window if the splash screen
 * transitions or times out before React renders its first frame.
 */
function withAndroidAppThemeBackground(config) {
  return withAndroidStyles(config, (modConfig) => {
    const styles = modConfig.modResults.resources?.style;
    if (!Array.isArray(styles)) {
      return modConfig;
    }

    const appTheme = styles.find((style) => style.$?.name === 'AppTheme');
    if (!appTheme) {
      return modConfig;
    }

    if (!Array.isArray(appTheme.item)) {
      appTheme.item = [];
    }

    const existingItem = appTheme.item.find(
      (item) => item.$?.name === 'android:windowBackground'
    );
    if (existingItem) {
      existingItem._ = '@color/splashscreen_background';
    } else {
      appTheme.item.push({
        $: { name: 'android:windowBackground' },
        _: '@color/splashscreen_background',
      });
    }

    return modConfig;
  });
}

module.exports = withAndroidAppThemeBackground;

