import SwiftUI

/// A port of WidgetTreeBitmap.kt, so the iOS widget shows the same tree as the Android one.
struct TreePalette {
  let card, leaf, gold, bark, barkShade, soil, soilDeep, moss, halo, onSoil, ink, muted, accent: Color
  let foliage: [Color]

  static let dark = TreePalette(
    card: hex(0x232923), leaf: hex(0xC1DF93), gold: hex(0xD8B45E), bark: hex(0x7D624A),
    barkShade: hex(0x4A382C), soil: hex(0x4F3D30), soilDeep: hex(0x2C221B), moss: hex(0x4C7040),
    halo: hex(0xAACE94).opacity(0.09), onSoil: hex(0xEFE6D3), ink: hex(0xEFF1E9), muted: hex(0xA9B5A4),
    accent: hex(0xB5C99F), foliage: [hex(0x24432B), hex(0x37653C), hex(0x5D8F4A), hex(0x93BF68)])

  static let light = TreePalette(
    card: hex(0xFBFCF6), leaf: hex(0xC9E89B), gold: hex(0xDD9F45), bark: hex(0x7B5B41),
    barkShade: hex(0x553C2B), soil: hex(0xA27F5E), soilDeep: hex(0x7C5D45), moss: hex(0x6D9A4B),
    halo: hex(0xD6E6BA).opacity(0.5), onSoil: hex(0xFFF7E6), ink: hex(0x222B20), muted: hex(0x5C6855),
    accent: hex(0x44603B), foliage: [hex(0x2F5D35), hex(0x4A8442), hex(0x74AB57), hex(0xA6CF78)])

  static func of(_ scheme: ColorScheme) -> TreePalette { scheme == .dark ? .dark : .light }

  private static func hex(_ v: UInt32) -> Color {
    Color(
      red: Double((v >> 16) & 0xFF) / 255, green: Double((v >> 8) & 0xFF) / 255, blue: Double(v & 0xFF) / 255)
  }
}

/// The tree on its soil, rooted on the bottom edge. The soil spans the full width.
struct TreeScene: View {
  let leavesLeft: Int
  let palette: TreePalette
  /// Points per tree unit; the tree is 120 units wide and 132 tall.
  let scale: CGFloat
  /// Where the trunk stands, as a fraction of the width.
  var trunkAt: CGFloat = 0.5
  var soil = true

  private static let leafCount = 24
  private static let crestY: CGFloat = 106

  private static let blobs: [(x: CGFloat, y: CGFloat, r: CGFloat, tone: Int, minVitality: Double)] = [
    (39, 54, 17, 0, 0.35), (81, 52, 17, 0, 0.35), (60, 38, 21, 0, 0.04), (60, 56, 16, 0, 0.04),
    (46, 42, 15, 1, 0.20), (74, 41, 15, 1, 0.20), (60, 52, 13, 1, 0.04), (31, 59, 10, 1, 0.60),
    (89, 58, 10, 1, 0.60), (60, 27, 13, 1, 0.45), (43, 37, 9, 2, 0.20), (70, 35, 10, 2, 0.20),
    (57, 23, 8, 2, 0.45), (56, 48, 8, 2, 0.04), (29, 56, 6, 2, 0.60), (86, 54, 6, 2, 0.60),
    (41, 34, 4.5, 3, 0.20), (68, 31, 5, 3, 0.20), (55, 45, 4, 3, 0.04),
  ]

  var body: some View {
    Canvas { context, size in
      var c = context
      c.translateBy(x: size.width * trunkAt - 60 * scale, y: size.height - 132 * scale)
      c.scaleBy(x: scale, y: scale)
      let left = 60 - size.width * trunkAt / scale
      draw(in: c, from: left - 4, to: left + size.width / scale + 4)
    }
    .accessibilityHidden(true)
  }

  private func draw(in c: GraphicsContext, from x0: CGFloat, to x1: CGFloat) {
    let vitality = min(1, max(0, Double(leavesLeft) / 96))
    let kept = leavesLeft > 0 ? max(1, Int((vitality * Double(Self.leafCount)).rounded())) : 0

    c.fill(circle(60, 50, 48), with: .color(palette.halo))
    c.fill(Self.trunk, with: .color(palette.bark))
    c.fill(Self.trunkShade, with: .color(palette.barkShade.opacity(0.7)))

    for b in Self.blobs where vitality >= b.minVitality {
      c.fill(circle(b.x, b.y, b.r), with: .color(palette.foliage[b.tone]))
    }

    for i in 0..<kept {
      let r = (Double(i) + 0.6) / Double(Self.leafCount)
      let reach = r.squareRoot() * (0.45 + 0.55 * min(1, vitality + 0.25))
      let angle = Double(i) * 2.39996 + 0.7
      drawLeaf(
        in: c, x: 60 + cos(angle) * reach * 30, y: 41 + sin(angle) * reach * 21,
        degrees: Self.seeded(i, 203) * 360, bulge: 2.3, color: palette.leaf)
    }

    guard soil else { return }
    c.fill(ground(from: x0, to: x1, drop: 0, closed: true), with: .color(palette.soil))
    c.fill(ground(from: x0, to: x1, drop: 7, closed: true), with: .color(palette.soilDeep))
    c.stroke(
      ground(from: x0, to: x1, drop: 0, closed: false), with: .color(palette.moss),
      style: StrokeStyle(lineWidth: 2.4, lineCap: .round, lineJoin: .round))

    for i in kept..<Self.leafCount {
      let x = 8 + Self.seeded(i, 201) * 98
      drawLeaf(
        in: c, x: x, y: Self.moundY(x) + 2.2 + Self.seeded(i, 202) * 4.2,
        degrees: (Self.seeded(i, 203) * 360).truncatingRemainder(dividingBy: 50) - 25, bulge: 1.8,
        color: palette.gold)
    }
  }

  private func drawLeaf(
    in context: GraphicsContext, x: Double, y: Double, degrees: Double, bulge: Double, color: Color
  ) {
    var c = context
    c.translateBy(x: x, y: y)
    c.rotate(by: .degrees(degrees))
    var p = Path()
    p.move(to: .zero)
    p.addCurve(to: CGPoint(x: 6.4, y: 0), control1: CGPoint(x: 1.6, y: -bulge), control2: CGPoint(x: 4.6, y: -bulge))
    p.addCurve(to: .zero, control1: CGPoint(x: 4.6, y: bulge), control2: CGPoint(x: 1.6, y: bulge))
    c.fill(p, with: .color(color))
  }

  private func circle(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat) -> Path {
    Path(ellipseIn: CGRect(x: x - r, y: y - r, width: r * 2, height: r * 2))
  }

  /// A flat strip that swells into a mound under the trunk.
  private func ground(from x0: CGFloat, to x1: CGFloat, drop: CGFloat, closed: Bool) -> Path {
    var p = Path()
    p.move(to: CGPoint(x: min(x0, -12), y: Self.crestY + drop))
    for x in stride(from: -12.0, through: 132.0, by: 6.0) {
      p.addLine(to: CGPoint(x: x, y: Self.moundY(x) + Double(drop)))
    }
    p.addLine(to: CGPoint(x: max(x1, 132), y: Self.crestY + drop))
    if closed {
      p.addLine(to: CGPoint(x: max(x1, 132), y: 140))
      p.addLine(to: CGPoint(x: min(x0, -12), y: 140))
      p.closeSubpath()
    }
    return p
  }

  private static func moundY(_ x: Double) -> Double {
    let t = min(1, max(-1, (x - 60) / 72))
    return Double(crestY) - 7 * (cos(.pi * t) + 1)
  }

  private static func seeded(_ index: Int, _ salt: Int) -> Double {
    let x = sin(Double(index + 1) * 19.31 + Double(salt) * 73.17) * 43758.5453
    return x - x.rounded(.down)
  }

  private static let trunk = Path { p in
    p.move(to: CGPoint(x: 52, y: 101))
    p.addCurve(to: CGPoint(x: 57, y: 76), control1: CGPoint(x: 56, y: 96), control2: CGPoint(x: 57, y: 88))
    p.addCurve(to: CGPoint(x: 46.5, y: 57.5), control1: CGPoint(x: 57, y: 70), control2: CGPoint(x: 54, y: 64))
    p.addLine(to: CGPoint(x: 49, y: 55))
    p.addCurve(to: CGPoint(x: 59, y: 67), control1: CGPoint(x: 54, y: 59.5), control2: CGPoint(x: 57.5, y: 63))
    p.addCurve(to: CGPoint(x: 59, y: 46), control1: CGPoint(x: 59.5, y: 60), control2: CGPoint(x: 59.3, y: 53))
    p.addLine(to: CGPoint(x: 62.2, y: 46))
    p.addCurve(to: CGPoint(x: 62.5, y: 66), control1: CGPoint(x: 62.2, y: 54), control2: CGPoint(x: 62.5, y: 61))
    p.addCurve(to: CGPoint(x: 72.5, y: 53.5), control1: CGPoint(x: 64, y: 62), control2: CGPoint(x: 67, y: 58))
    p.addLine(to: CGPoint(x: 75, y: 56))
    p.addCurve(to: CGPoint(x: 64, y: 76), control1: CGPoint(x: 68, y: 62), control2: CGPoint(x: 64.5, y: 68))
    p.addCurve(to: CGPoint(x: 69, y: 101), control1: CGPoint(x: 64, y: 88), control2: CGPoint(x: 65, y: 96))
    p.closeSubpath()
  }

  private static let trunkShade = Path { p in
    p.move(to: CGPoint(x: 61, y: 99))
    p.addCurve(to: CGPoint(x: 62, y: 72), control1: CGPoint(x: 62.3, y: 92), control2: CGPoint(x: 62.3, y: 82))
    p.addCurve(to: CGPoint(x: 69, y: 57), control1: CGPoint(x: 62.6, y: 66), control2: CGPoint(x: 65, y: 61))
    p.addLine(to: CGPoint(x: 75, y: 56))
    p.addCurve(to: CGPoint(x: 64, y: 76), control1: CGPoint(x: 68, y: 62), control2: CGPoint(x: 64.5, y: 68))
    p.addCurve(to: CGPoint(x: 69, y: 101), control1: CGPoint(x: 64, y: 88), control2: CGPoint(x: 65, y: 96))
    p.closeSubpath()
  }
}

/// 24 segments, four leaves each: leaves still on the tree, then the ones that fell.
struct VitalityBar: View {
  let leavesLeft: Int
  let palette: TreePalette

  var body: some View {
    let alive = min(24, max(0, Int((Double(leavesLeft) / 4).rounded())))
    HStack(spacing: 2) {
      ForEach(0..<24, id: \.self) { i in
        Capsule().fill(i < alive ? palette.accent : palette.gold.opacity(0.46))
      }
    }
    .frame(height: 6)
    .accessibilityHidden(true)
  }
}
