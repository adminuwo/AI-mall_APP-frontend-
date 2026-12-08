const { withAppBuildGradle } = require('expo/config-plugins');

/**
 * Expo config plugin that configures Android productFlavors (development, preview, production),
 * release signing from Gradle properties/env vars, and environment-specific BuildConfig fields.
 * Safe to run repeatedly across `expo prebuild --clean`.
 */
function withAndroidBuildVariants(config) {
  return withAppBuildGradle(config, (modConfig) => {
    let contents = modConfig.modResults.contents;

    // Enable Metro live-reload for developmentDebug while bundling JS & assets
    // inside previewRelease and productionRelease standalone builds.
    if (!contents.includes('debuggableVariants = ["developmentDebug"]')) {
      contents = contents.replace(
        /(\s*autolinkLibrariesWithApp\(\))/,
        `\n    debuggableVariants = ["developmentDebug"]$1`
      );
    }

    // Add release signingConfig reading from Gradle properties / environment variables
    const releaseSigningBlock = `        release {
            def storeFilePath = findProperty('MYAPP_UPLOAD_STORE_FILE') ?: System.getenv('ANDROID_KEYSTORE_PATH')
            if (storeFilePath) {
                storeFile file(storeFilePath)
                storePassword(findProperty('MYAPP_UPLOAD_STORE_PASSWORD') ?: System.getenv('ANDROID_KEYSTORE_PASSWORD') ?: '')
                keyAlias(findProperty('MYAPP_UPLOAD_KEY_ALIAS') ?: System.getenv('ANDROID_KEY_ALIAS') ?: '')
                keyPassword(findProperty('MYAPP_UPLOAD_KEY_PASSWORD') ?: System.getenv('ANDROID_KEY_PASSWORD') ?: '')
            } else {
                storeFile file('debug.keystore')
                storePassword 'android'
                keyAlias 'androiddebugkey'
                keyPassword 'android'
            }
        }`;

    if (!contents.includes('MYAPP_UPLOAD_STORE_FILE')) {
      contents = contents.replace(
        /(signingConfigs\s*\{\s*\n\s*debug\s*\{[\s\S]*?\n\s*\})/,
        `$1\n${releaseSigningBlock}`
      );
    }

    // Point buildTypes.release to signingConfigs.release (do not touch buildTypes.debug)
    contents = contents.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig signingConfigs\.debug/,
      `$1signingConfig signingConfigs.release`
    );

    // Add environment flavorDimensions and productFlavors if not already present
    const flavorsBlock = `    flavorDimensions += "environment"
    productFlavors {
        development {
            dimension "environment"
            versionNameSuffix "-dev"
            resValue "string", "app_name", "AI MALL (Dev)"
            buildConfigField "String", "APP_ENV", "\\"development\\""
            buildConfigField "String", "API_BASE_URL", "\\"\${System.getenv('DEV_API_BASE_URL') ?: 'https://ai-mall-app.orangewave-9a62bb29.centralindia.azurecontainerapps.io/api'}\\""
        }
        preview {
            dimension "environment"
            versionNameSuffix "-preview"
            resValue "string", "app_name", "AI MALL (Preview)"
            buildConfigField "String", "APP_ENV", "\\"preview\\""
            buildConfigField "String", "API_BASE_URL", "\\"\${System.getenv('PREVIEW_API_BASE_URL') ?: 'https://ai-mall-app.orangewave-9a62bb29.centralindia.azurecontainerapps.io/api'}\\""
        }
        production {
            dimension "environment"
            resValue "string", "app_name", "AI MALL"
            buildConfigField "String", "APP_ENV", "\\"production\\""
            buildConfigField "String", "API_BASE_URL", "\\"\${System.getenv('PROD_API_BASE_URL') ?: 'https://ai-mall-app.orangewave-9a62bb29.centralindia.azurecontainerapps.io/api'}\\""
        }
    }`;

    if (!contents.includes('flavorDimensions += "environment"')) {
      contents = contents.replace(
        /(buildTypes\s*\{)/,
        `${flavorsBlock}\n    $1`
      );
    }

    modConfig.modResults.contents = contents;
    return modConfig;
  });
}

module.exports = withAndroidBuildVariants;
