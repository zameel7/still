Pod::Spec.new do |s|
  s.name           = 'StillScreenTime'
  s.version        = '1.0.0'
  s.summary        = 'Screen Time bridge for still.'
  s.description    = 'Family Controls authorization, app picker and DeviceActivity monitoring for still.'
  s.license        = 'GPL-3.0-only'
  s.author         = 'still.'
  s.homepage       = 'https://still.zameel7.me'
  s.platforms      = { :ios => '16.0' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/zameel7/still.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'FamilyControls', 'DeviceActivity', 'SwiftUI', 'UserNotifications', 'WidgetKit'
  # The app runs on iOS 16.0, one release before ActivityKit.
  s.weak_frameworks = 'ActivityKit'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
  s.source_files = '**/*.{h,m,swift}'
end
