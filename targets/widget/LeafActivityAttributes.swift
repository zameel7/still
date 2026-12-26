import ActivityKit
import Foundation

/// The Live Activity's data. ActivityKit pairs the app and its extensions by this type's name and its
/// encoding, so keep every copy identical: both extensions and
/// modules/still-tracker/ios/LeafActivity.swift have one.
@available(iOS 16.1, *)
struct LeafActivityAttributes: ActivityAttributes {
  struct ContentState: Codable, Hashable {
    var leaves: Int
    var minutes: Int
  }

  var startedAt: Date
}
