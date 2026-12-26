import ActivityKit
import SwiftUI
import WidgetKit

@main
struct StillWidgetBundle: WidgetBundle {
  var body: some Widget {
    LeafWidget()
    if #available(iOS 16.1, *) {
      LeafLiveActivity()
    }
  }
}

struct LeafEntry: TimelineEntry {
  let date: Date
  let day: LeafDay?
}

struct LeafProvider: TimelineProvider {
  func placeholder(in context: Context) -> LeafEntry {
    LeafEntry(date: Date(), day: LeafDay(leaves: 5, minutes: 75))
  }

  func getSnapshot(in context: Context, completion: @escaping (LeafEntry) -> Void) {
    let day = Self.read(at: Date())
    completion(context.isPreview && day == nil ? placeholder(in: context) : LeafEntry(date: Date(), day: day))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<LeafEntry>) -> Void) {
    let now = Date()
    let calendar = Calendar.current
    // The extension that counts leaves only runs while the device is in use, so the widget regrows the
    // tree at midnight by itself.
    let midnight =
      calendar.date(byAdding: .day, value: 1, to: calendar.startOfDay(for: now)) ?? now.addingTimeInterval(86400)
    completion(
      Timeline(
        entries: [
          LeafEntry(date: now, day: Self.read(at: now)),
          LeafEntry(date: midnight, day: Self.read(at: midnight)),
        ],
        policy: .after(midnight.addingTimeInterval(60))))
  }

  /// Keys are written by ScreenTimeController.swift and DeviceActivityMonitorExtension.swift.
  static func read(at date: Date) -> LeafDay? {
    guard let store = UserDefaults(suiteName: "group.me.zameel7.still"), let day = store.string(forKey: "day"),
      store.object(forKey: "tracking") as? Bool ?? true
    else { return nil }
    let c = Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: date)
    let today = String(format: "%04d-%02d-%02d", c.year ?? 0, c.month ?? 0, c.day ?? 0)
    guard day == today else { return LeafDay(leaves: 0, minutes: 0) }
    let leaves = min(96, store.integer(forKey: "leaves"))
    return LeafDay(leaves: leaves, minutes: leaves * (store.object(forKey: "minutesPerLeaf") as? Int ?? 15))
  }
}

struct LeafWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "StillLeaves", provider: LeafProvider()) { LeafWidgetView(entry: $0) }
      .configurationDisplayName("Your tree")
      .description("Today's time and the leaves still on your tree.")
      .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
      .contentMarginsDisabledIfAvailable()
  }
}

struct LeafWidgetView: View {
  @Environment(\.widgetFamily) private var family
  @Environment(\.colorScheme) private var scheme
  let entry: LeafEntry

  var body: some View {
    let palette = TreePalette.of(scheme)
    switch family {
    case .accessoryCircular:
      Gauge(value: Double(entry.day?.leavesLeft ?? 96), in: 0...96) {
        Image(systemName: "leaf.fill")
      } currentValueLabel: {
        Text("\(entry.day?.leavesLeft ?? 96)")
      }
      .gaugeStyle(.accessoryCircular)
      .accessibilityLabel("Leaves left")
      .widgetBackground(.clear)
    case .accessoryRectangular:
      VStack(alignment: .leading, spacing: 2) {
        Label("\(entry.day?.leavesLeft ?? 96) leaves left", systemImage: "leaf.fill").font(.headline)
        Text(entry.day.map { "\($0.time) today" } ?? "Open still. to start")
        Gauge(value: Double(entry.day?.leavesLeft ?? 96), in: 0...96) { EmptyView() }
          .gaugeStyle(.accessoryLinearCapacity)
      }
      .frame(maxWidth: .infinity, alignment: .leading)
      .widgetBackground(.clear)
    case .accessoryInline:
      Label("\(entry.day?.leavesLeft ?? 96) leaves left", systemImage: "leaf.fill")
    case .systemMedium:
      MediumLeafView(day: entry.day, palette: palette).widgetBackground(palette.card)
    default:
      SmallLeafView(day: entry.day, palette: palette).widgetBackground(palette.card)
    }
  }
}

@available(iOS 16.1, *)
struct LeafLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: LeafActivityAttributes.self) { context in
      LockScreenLeafView(day: LeafDay(context.state), palette: .dark)
        .activityBackgroundTint(TreePalette.dark.card)
        .activitySystemActionForegroundColor(TreePalette.dark.ink)
    } dynamicIsland: { context in
      let day = LeafDay(context.state)
      let palette = TreePalette.dark
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          TreeScene(leavesLeft: day.leavesLeft, palette: palette, scale: 0.4, soil: false)
            .frame(width: 52, height: 52)
        }
        DynamicIslandExpandedRegion(.center) {
          Text(day.time).font(.system(size: 24, weight: .bold, design: .rounded)).foregroundStyle(palette.ink)
        }
        DynamicIslandExpandedRegion(.trailing) {
          VStack(alignment: .trailing) {
            Text("\(day.leavesLeft)").font(.system(size: 20, weight: .bold, design: .rounded))
              .foregroundStyle(palette.accent)
            Text("left").font(.system(size: 12)).foregroundStyle(palette.muted)
          }
        }
        DynamicIslandExpandedRegion(.bottom) {
          VitalityBar(leavesLeft: day.leavesLeft, palette: palette)
        }
      } compactLeading: {
        Image(systemName: "leaf.fill").foregroundStyle(palette.accent).accessibilityLabel("Leaves left")
      } compactTrailing: {
        Text("\(day.leavesLeft)").fontWeight(.semibold).monospacedDigit().foregroundStyle(palette.accent)
      } minimal: {
        Text("\(day.leavesLeft)").font(.system(size: 13, weight: .semibold)).monospacedDigit()
          .foregroundStyle(palette.accent)
      }
      .keylineTint(palette.gold)
    }
  }
}

@available(iOS 16.1, *)
extension LeafDay {
  init(_ state: LeafActivityAttributes.ContentState) {
    self.init(leaves: state.leaves, minutes: state.minutes)
  }
}

extension View {
  /// iOS 17 insists on containerBackground; iOS 16 does not have it.
  @ViewBuilder func widgetBackground(_ color: Color) -> some View {
    if #available(iOS 17.0, *) {
      containerBackground(color, for: .widget)
    } else {
      background(color)
    }
  }
}

extension WidgetConfiguration {
  func contentMarginsDisabledIfAvailable() -> some WidgetConfiguration {
    if #available(iOS 17.0, *) { return contentMarginsDisabled() }
    return self
  }
}
