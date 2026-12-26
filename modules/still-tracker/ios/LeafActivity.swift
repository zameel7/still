import ActivityKit
import Foundation

/// Keep identical to LeafActivityAttributes.swift in targets/widget and targets/activity-monitor.
@available(iOS 16.1, *)
struct LeafActivityAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var leaves: Int
    var minutes: Int
  }

  var startedAt: Date
}

/// The Dynamic Island and Lock Screen activity. iOS only lets the app start one while it is open.
enum LeafActivity {
  /// iOS ends an activity after eight hours, so one this old is replaced when the app is opened.
  private static let renewAfter: TimeInterval = 4 * 3600

  static var isSupported: Bool {
    guard #available(iOS 16.2, *) else { return false }
    return ActivityAuthorizationInfo().areActivitiesEnabled
  }

  /// Starts, renews, updates or ends the activity so that it matches the saved choice.
  static func sync(enabled: Bool, leaves: Int, minutes: Int) async {
    guard #available(iOS 16.2, *) else { return }
    let content = ActivityContent(
      state: LeafActivityAttributes.ContentState(leaves: leaves, minutes: minutes), staleDate: nil)
    var running = false
    for activity in Activity<LeafActivityAttributes>.activities {
      let fresh = activity.attributes.startedAt.timeIntervalSinceNow > -renewAfter
      if enabled, fresh, !running, activity.activityState == .active {
        running = true
        await activity.update(content)
      } else {
        await activity.end(nil, dismissalPolicy: .immediate)
      }
    }
    if enabled, !running, isSupported {
      // Fails when the app is not in front; the next time it opens tries again.
      _ = try? Activity.request(attributes: LeafActivityAttributes(startedAt: Date()), content: content)
    }
  }
}
