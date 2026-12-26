import DeviceActivity
import FamilyControls
import Foundation
import SwiftUI
import UIKit
import UserNotifications
import WidgetKit

/// Keys and names here are duplicated in targets/activity-monitor/DeviceActivityMonitorExtension.swift and
/// targets/widget/StillWidget.swift, which are separate binaries. Keep them in sync.
enum ScreenTimeKeys {
  static let appGroup = "group.me.zameel7.still"
  static let selection = "selection"
  static let day = "day"
  static let leaves = "leaves"
  static let log = "log"
  static let config = "config"
  static let minutesPerLeaf = "minutesPerLeaf"
  static let history = "history"
  static let tracking = "tracking"
  static let startedAt = "startedAt"
  static let notify = "notify"
  static let live = "live"
  static let eventPrefix = "leaf-"
  static let activity = DeviceActivityName("still.daily")
}

enum ScreenTimeError: LocalizedError {
  case noAppGroup
  case nothingSelected
  case badConfig

  var errorDescription: String? {
    switch self {
    case .noAppGroup: return "App group \(ScreenTimeKeys.appGroup) is unavailable. Check the entitlement."
    case .nothingSelected: return "Pick at least one app or category first."
    case .badConfig: return "Minutes per leaf and leaf count must be at least 1 and fit inside one day."
    }
  }
}

/// Everything that talks to Apple's Screen Time frameworks, free of Expo types.
enum ScreenTimeController {
  static func defaults() throws -> UserDefaults {
    // UserDefaults(suiteName:) succeeds without the entitlement, so check the container instead.
    guard
      FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: ScreenTimeKeys.appGroup) != nil,
      let defaults = UserDefaults(suiteName: ScreenTimeKeys.appGroup)
    else { throw ScreenTimeError.noAppGroup }
    return defaults
  }

  static func dayString(_ date: Date = Date()) -> String {
    let c = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: date)
    return String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
  }

  static func authorizationStatus() -> String {
    switch AuthorizationCenter.shared.authorizationStatus {
    case .notDetermined: return "notDetermined"
    case .denied: return "denied"
    case .approved: return "approved"
    default: return "unknown"
    }
  }

  static func requestAuthorization() async throws {
    try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
  }

  static func loadSelection() throws -> FamilyActivitySelection {
    guard let data = try defaults().data(forKey: ScreenTimeKeys.selection) else {
      return FamilyActivitySelection()
    }
    return try JSONDecoder().decode(FamilyActivitySelection.self, from: data)
  }

  static func saveSelection(_ selection: FamilyActivitySelection) throws {
    try defaults().set(JSONEncoder().encode(selection), forKey: ScreenTimeKeys.selection)
  }

  /// Completes with true when a selection was saved, false when the user cancelled.
  @MainActor
  static func presentPicker(
    from presenter: UIViewController, completion: @escaping (Result<Bool, Error>) -> Void
  ) {
    do {
      weak var host: UIViewController?
      let sheet = ActivityPickerSheet(selection: try loadSelection()) { picked in
        host?.dismiss(animated: true)
        completion(
          Result {
            guard let picked else { return false }
            try saveSelection(picked)
            return true
          })
      }
      let controller = UIHostingController(rootView: sheet)
      // Swiping down would skip onFinish and leave the promise pending.
      controller.isModalInPresentation = true
      host = controller
      presenter.present(controller, animated: true)
    } catch {
      completion(.failure(error))
    }
  }

  /// Minutes per day, keyed by yyyy-MM-dd. The extension files each day away at midnight; the day still
  /// being counted is added here.
  static func history(_ store: UserDefaults) -> [String: Int] {
    var days = store.dictionary(forKey: ScreenTimeKeys.history) as? [String: Int] ?? [:]
    if let day = store.string(forKey: ScreenTimeKeys.day) {
      // Builds before daily history did not store the pace, and only 15 minutes was in real use.
      let pace = store.object(forKey: ScreenTimeKeys.minutesPerLeaf) as? Int ?? 15
      days[day] = store.integer(forKey: ScreenTimeKeys.leaves) * pace
    }
    return days
  }

  /// Registers one daily activity with a threshold event per leaf.
  static func startMonitoring(minutesPerLeaf: Int, leafCount: Int, includePast: Bool) throws {
    guard (1...1440).contains(minutesPerLeaf), (1...1440).contains(leafCount),
      minutesPerLeaf * leafCount <= 1440
    else { throw ScreenTimeError.badConfig }

    let selection = try loadSelection()
    guard
      !selection.applicationTokens.isEmpty || !selection.categoryTokens.isEmpty
        || !selection.webDomainTokens.isEmpty
    else { throw ScreenTimeError.nothingSelected }

    var events: [DeviceActivityEvent.Name: DeviceActivityEvent] = [:]
    for leaf in 1...leafCount {
      let total = leaf * minutesPerLeaf
      let threshold = DateComponents(hour: total / 60, minute: total % 60)
      let event: DeviceActivityEvent
      if #available(iOS 17.4, macCatalyst 17.4, *) {
        event = DeviceActivityEvent(
          applications: selection.applicationTokens,
          categories: selection.categoryTokens,
          webDomains: selection.webDomainTokens,
          threshold: threshold,
          includesPastActivity: includePast
        )
      } else {
        event = DeviceActivityEvent(
          applications: selection.applicationTokens,
          categories: selection.categoryTokens,
          webDomains: selection.webDomainTokens,
          threshold: threshold
        )
      }
      events[DeviceActivityEvent.Name("\(ScreenTimeKeys.eventPrefix)\(leaf)")] = event
    }

    let schedule = DeviceActivitySchedule(
      intervalStart: DateComponents(hour: 0, minute: 0),
      intervalEnd: DateComponents(hour: 23, minute: 59),
      repeats: true
    )

    let store = try defaults()
    let center = DeviceActivityCenter()
    center.stopMonitoring([ScreenTimeKeys.activity])
    // An earlier day may not have been filed yet. Today is counted afresh, so its entry is replaced.
    store.set(history(store), forKey: ScreenTimeKeys.history)
    store.set(minutesPerLeaf, forKey: ScreenTimeKeys.minutesPerLeaf)
    store.set(Date().timeIntervalSince1970, forKey: ScreenTimeKeys.startedAt)
    // Reset before registering: with past activity included, events can fire straight away.
    store.set(dayString(), forKey: ScreenTimeKeys.day)
    store.set(0, forKey: ScreenTimeKeys.leaves)
    store.set([String](), forKey: ScreenTimeKeys.log)
    store.set(
      "\(minutesPerLeaf) min x \(leafCount), past=\(includePast), started \(ISO8601DateFormatter().string(from: Date()))",
      forKey: ScreenTimeKeys.config
    )
    try center.startMonitoring(ScreenTimeKeys.activity, during: schedule, events: events)
    store.set(true, forKey: ScreenTimeKeys.tracking)
    WidgetCenter.shared.reloadAllTimelines()
  }

  static func stopMonitoring() {
    DeviceActivityCenter().stopMonitoring([ScreenTimeKeys.activity])
    try? defaults().set(false, forKey: ScreenTimeKeys.tracking)
    WidgetCenter.shared.reloadAllTimelines()
  }

  /// Resolves whether leaf notifications are on: iOS can refuse them, or have refused them before.
  static func setNotifications(_ enabled: Bool) async throws -> Bool {
    let allowed =
      enabled ? try await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) : false
    try defaults().set(allowed, forKey: ScreenTimeKeys.notify)
    return allowed
  }

  static func setLive(_ enabled: Bool) async throws {
    try defaults().set(enabled, forKey: ScreenTimeKeys.live)
    try await refreshSurfaces()
  }

  /// Brings the widget and the Live Activity up to date. Called while the app is open.
  static func refreshSurfaces() async throws {
    let store = try defaults()
    WidgetCenter.shared.reloadAllTimelines()
    let isToday = store.string(forKey: ScreenTimeKeys.day) == dayString()
    let leaves = isToday ? store.integer(forKey: ScreenTimeKeys.leaves) : 0
    let pace = store.object(forKey: ScreenTimeKeys.minutesPerLeaf) as? Int ?? 15
    let tracking = DeviceActivityCenter().activities.contains(ScreenTimeKeys.activity)
    await LeafActivity.sync(
      enabled: tracking && store.bool(forKey: ScreenTimeKeys.live), leaves: leaves, minutes: leaves * pace)
  }

  static func notificationsOn() async -> Bool {
    guard (try? defaults().bool(forKey: ScreenTimeKeys.notify)) == true else { return false }
    // They can be switched off later in the Settings app.
    return await UNUserNotificationCenter.current().notificationSettings().authorizationStatus == .authorized
  }

  static func snapshot() throws -> [String: Any] {
    let store = try defaults()
    let selection = try loadSelection()
    // The extension only runs while the device is in use, so yesterday's count can outlive midnight.
    let isToday = store.string(forKey: ScreenTimeKeys.day) == dayString()
    let monitoring = DeviceActivityCenter().activities.contains(ScreenTimeKeys.activity)
    var days = history(store)
    if monitoring && days[dayString()] == nil {
      days[dayString()] = 0
    }
    return [
      "authorization": authorizationStatus(),
      "monitoring": monitoring,
      "leaves": isToday ? store.integer(forKey: ScreenTimeKeys.leaves) : 0,
      "apps": selection.applicationTokens.count,
      "categories": selection.categoryTokens.count,
      "config": store.string(forKey: ScreenTimeKeys.config) ?? "",
      "history": days,
      "live": store.bool(forKey: ScreenTimeKeys.live),
      "liveSupported": LeafActivity.isSupported,
      "log": store.stringArray(forKey: ScreenTimeKeys.log) ?? [],
    ]
  }
}

/// Apple's picker with explicit Cancel and Done; the app only ever receives opaque tokens.
struct ActivityPickerSheet: View {
  @State var selection: FamilyActivitySelection
  let onFinish: @MainActor (FamilyActivitySelection?) -> Void

  var body: some View {
    NavigationView {
      FamilyActivityPicker(selection: $selection)
        .toolbar {
          ToolbarItem(placement: .cancellationAction) {
            Button("Cancel") { onFinish(nil) }
          }
          ToolbarItem(placement: .confirmationAction) {
            Button("Done") { onFinish(selection) }
          }
        }
    }
    .navigationViewStyle(.stack)
  }
}
