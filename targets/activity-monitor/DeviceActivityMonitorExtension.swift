import ActivityKit
import DeviceActivity
import Foundation
import UserNotifications
import WidgetKit

/// Runs outside the app, woken by the system. It has a very small memory budget, so it only records
/// which leaf was reached. Keys are duplicated from modules/still-tracker/ios/ScreenTimeController.swift.
class DeviceActivityMonitorExtension: DeviceActivityMonitor {
  private let store = UserDefaults(suiteName: "group.me.zameel7.still")
  private let maxLogEntries = 400
  /// Starting to track replays the leaves that already fell today, all at once.
  private let replayWindow: TimeInterval = 30

  override func intervalDidStart(for activity: DeviceActivityName) {
    super.intervalDidStart(for: activity)
    rollOverIfNeeded()
    append("interval start")
    WidgetCenter.shared.reloadAllTimelines()
    updateLiveActivity()
  }

  override func intervalDidEnd(for activity: DeviceActivityName) {
    super.intervalDidEnd(for: activity)
    append("interval end")
  }

  override func eventDidReachThreshold(_ event: DeviceActivityEvent.Name, activity: DeviceActivityName) {
    super.eventDidReachThreshold(event, activity: activity)
    rollOverIfNeeded()
    append(event.rawValue)
    guard event.rawValue.hasPrefix("leaf-"), let leaf = Int(event.rawValue.dropFirst(5)) else { return }
    // Events can arrive late or out of order; the highest leaf reached wins.
    if leaf > (store?.integer(forKey: "leaves") ?? 0) {
      store?.set(leaf, forKey: "leaves")
      WidgetCenter.shared.reloadAllTimelines()
      notify(leaf)
      updateLiveActivity()
    }
  }

  private var minutesPerLeaf: Int { store?.object(forKey: "minutesPerLeaf") as? Int ?? 15 }

  private func notify(_ leaf: Int) {
    guard store?.bool(forKey: "notify") == true,
      Date().timeIntervalSince1970 - (store?.double(forKey: "startedAt") ?? 0) > replayWindow
    else { return }
    let minutes = leaf * minutesPerLeaf
    let time = minutes < 60 ? "\(minutes) min" : "\(minutes / 60)h \(String(format: "%02d", minutes % 60))m"
    let content = UNMutableNotificationContent()
    content.title = "A leaf just fell"
    content.body = "\(time) in your apps today. \(max(0, 96 - leaf)) leaves left."
    // One identifier, so the newest leaf replaces the last instead of piling up.
    UNUserNotificationCenter.current().add(
      UNNotificationRequest(identifier: "leaf", content: content, trigger: nil))
  }

  private func updateLiveActivity() {
    guard store?.bool(forKey: "live") == true, #available(iOS 16.2, *) else { return }
    let leaves = store?.integer(forKey: "leaves") ?? 0
    let state = LeafActivityAttributes.ContentState(leaves: leaves, minutes: leaves * minutesPerLeaf)
    let activities = Activity<LeafActivityAttributes>.activities
    append("live activities: \(activities.count)")
    guard !activities.isEmpty else { return }
    // The system may suspend the extension as soon as this callback returns, so wait for the update.
    let done = DispatchSemaphore(value: 0)
    Task.detached {
      for activity in activities {
        await activity.update(ActivityContent(state: state, staleDate: nil))
      }
      done.signal()
    }
    append(done.wait(timeout: .now() + 3) == .success ? "live updated" : "live timed out")
  }

  private func rollOverIfNeeded() {
    let c = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: Date())
    let today = String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    let day = store?.string(forKey: "day")
    guard day != today else { return }
    if let day {
      // File the finished day, in minutes, before its count is cleared.
      var history = store?.dictionary(forKey: "history") as? [String: Int] ?? [:]
      let pace = store?.object(forKey: "minutesPerLeaf") as? Int ?? 15
      history[day] = (store?.integer(forKey: "leaves") ?? 0) * pace
      store?.set(history, forKey: "history")
    }
    store?.set(today, forKey: "day")
    store?.set(0, forKey: "leaves")
  }

  private func append(_ message: String) {
    var log = store?.stringArray(forKey: "log") ?? []
    log.append("\(ISO8601DateFormatter().string(from: Date())) \(message)")
    store?.set(Array(log.suffix(maxLogEntries)), forKey: "log")
  }
}
