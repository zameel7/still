import DeviceActivity
import Foundation

/// Runs outside the app, woken by the system. It has a very small memory budget, so it only records
/// which leaf was reached. Keys are duplicated from modules/still-tracker/ios/ScreenTimeController.swift.
class DeviceActivityMonitorExtension: DeviceActivityMonitor {
  private let store = UserDefaults(suiteName: "group.me.zameel7.still")
  private let maxLogEntries = 400

  override func intervalDidStart(for activity: DeviceActivityName) {
    super.intervalDidStart(for: activity)
    rollOverIfNeeded()
    append("interval start")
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
    }
  }

  private func rollOverIfNeeded() {
    let c = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: Date())
    let today = String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    guard store?.string(forKey: "day") != today else { return }
    store?.set(today, forKey: "day")
    store?.set(0, forKey: "leaves")
  }

  private func append(_ message: String) {
    var log = store?.stringArray(forKey: "log") ?? []
    log.append("\(ISO8601DateFormatter().string(from: Date())) \(message)")
    store?.set(Array(log.suffix(maxLogEntries)), forKey: "log")
  }
}
