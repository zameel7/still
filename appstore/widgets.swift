// Renders the app's own widget views to PNG on a Mac:
//   swiftc -parse-as-library appstore/widgets.swift targets/widget/{TreeScene,WidgetViews}.swift -o /tmp/w && /tmp/w appstore/raw
import AppKit
import SwiftUI

@main
struct RenderWidgets {
  @MainActor static func save(_ view: some View, _ name: String) throws {
    let renderer = ImageRenderer(content: view)
    renderer.scale = 5
    let png = NSBitmapImageRep(cgImage: renderer.cgImage!).representation(using: .png, properties: [:])!
    try png.write(to: URL(fileURLWithPath: CommandLine.arguments[1]).appendingPathComponent(name + ".png"))
  }

  @MainActor static func main() throws {
    // iOS paints the card colour behind widgets, so it is added here.
    // The same sample day as tools/ios-screenshots/use-sample-data.mjs
    let day = LeafDay(leaves: 9, minutes: 135)
    try save(MediumLeafView(day: day, palette: .dark).frame(width: 338, height: 158).background(TreePalette.dark.card), "widget-medium")
    for (name, palette) in [("light", TreePalette.light), ("dark", TreePalette.dark)] {
      try save(
        SmallLeafView(day: day, palette: palette).frame(width: 158, height: 158).background(palette.card),
        "widget-small-" + name)
    }
    try save(LockScreenLeafView(day: day, palette: .dark).frame(width: 338).background(TreePalette.dark.card), "widget-lock")
  }
}
