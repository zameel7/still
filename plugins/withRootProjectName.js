const { withSettingsGradle } = require('expo/config-plugins');

/**
 * The app is named "still." but Gradle rejects project names that end in a dot, so every
 * `expo prebuild` would otherwise regenerate a settings.gradle that cannot build.
 */
module.exports = function withRootProjectName(config, name = 'still') {
  return withSettingsGradle(config, (cfg) => {
    cfg.modResults.contents = cfg.modResults.contents.replace(
      /rootProject\.name\s*=\s*['"][^'"]*['"]/,
      `rootProject.name = '${name}'`
    );
    return cfg;
  });
};
