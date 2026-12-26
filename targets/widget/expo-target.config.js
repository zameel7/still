/** @type {import('@bacons/apple-targets/app.plugin').Config} */
module.exports = (config) => ({
  type: 'widget',
  name: 'StillWidget',
  displayName: 'still.',
  bundleIdentifier: '.widget',
  deploymentTarget: '16.0',
  // Only the app group: it reads counts and never talks to Screen Time itself.
  entitlements: {
    'com.apple.security.application-groups':
      config.ios.entitlements['com.apple.security.application-groups'],
  },
});
