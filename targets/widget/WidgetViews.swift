import SwiftUI

/// What the widget and the Live Activity show. nil means still. has not been set up yet.
struct LeafDay: Equatable {
  var leaves: Int
  var minutes: Int

  var leavesLeft: Int { max(0, 96 - leaves) }

  var time: String {
    minutes < 60 ? "\(minutes)m" : "\(minutes / 60)h \(String(format: "%02d", minutes % 60))m"
  }
}

struct SmallLeafView: View {
  let day: LeafDay?
  let palette: TreePalette

  var body: some View {
    GeometryReader { geo in
      ZStack(alignment: .top) {
        TreeScene(leavesLeft: day?.leavesLeft ?? 96, palette: palette, scale: geo.size.height * 0.8 / 132)
        HStack(alignment: .firstTextBaseline) {
          Text(day?.time ?? "still.")
            .font(.system(size: 17, weight: .bold, design: .rounded))
            .foregroundStyle(palette.ink)
          Spacer(minLength: 4)
          if day != nil {
            Text("today").font(.system(size: 12, weight: .medium)).foregroundStyle(palette.muted)
          }
        }
        .lineLimit(1)
        .minimumScaleFactor(0.7)
        .padding(.horizontal, 16)
        .padding(.top, 13)
        VStack {
          Spacer()
          Text(day.map { "\($0.leavesLeft) leaves left" } ?? "Open to start")
            .font(.system(size: 12, weight: .semibold))
            .foregroundStyle(palette.onSoil)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .padding(.bottom, 6)
        }
      }
    }
    .accessibilityElement(children: .combine)
  }
}

struct MediumLeafView: View {
  let day: LeafDay?
  let palette: TreePalette

  var body: some View {
    GeometryReader { geo in
      ZStack(alignment: .topTrailing) {
        TreeScene(
          leavesLeft: day?.leavesLeft ?? 96, palette: palette, scale: geo.size.height * 0.94 / 132, trunkAt: 0.23)
        VStack(alignment: .leading, spacing: 0) {
          Text("still.").font(.system(size: 14, weight: .bold)).foregroundStyle(palette.accent)
          Spacer(minLength: 4)
          if let day {
            Text(day.time)
              .font(.system(size: 34, weight: .bold, design: .rounded))
              .foregroundStyle(palette.ink)
            Text("in your apps today").font(.system(size: 12)).foregroundStyle(palette.muted)
            VitalityBar(leavesLeft: day.leavesLeft, palette: palette).padding(.top, 9)
          } else {
            Text("Plant your tree").font(.system(size: 20, weight: .bold)).foregroundStyle(palette.ink)
            Text("Open still. to pick your apps.").font(.system(size: 12)).foregroundStyle(palette.muted)
          }
          Spacer(minLength: 4)
        }
        .lineLimit(1)
        .minimumScaleFactor(0.6)
        .padding(.top, 14)
        .padding(.trailing, 18)
        .frame(width: geo.size.width * 0.54, height: geo.size.height * 0.8, alignment: .leading)
        if let day {
          Text("\(day.leavesLeft) of 96 leaves left")
            .font(.system(size: 12, weight: .semibold))
            .foregroundStyle(palette.onSoil)
            .lineLimit(1)
            .frame(width: geo.size.width * 0.54, height: geo.size.height - 7, alignment: .bottomLeading)
        }
      }
    }
    .accessibilityElement(children: .combine)
  }
}

/// The Live Activity on the Lock Screen, and on devices without a Dynamic Island.
struct LockScreenLeafView: View {
  let day: LeafDay
  let palette: TreePalette

  var body: some View {
    HStack(spacing: 14) {
      TreeScene(leavesLeft: day.leavesLeft, palette: palette, scale: 0.52)
        .frame(width: 68, height: 68)
        .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
      VStack(alignment: .leading, spacing: 6) {
        HStack(alignment: .firstTextBaseline) {
          Text(day.time).font(.system(size: 24, weight: .bold, design: .rounded)).foregroundStyle(palette.ink)
          Spacer()
          Text("\(day.leavesLeft) leaves left").font(.system(size: 13, weight: .semibold))
            .foregroundStyle(palette.muted)
        }
        VitalityBar(leavesLeft: day.leavesLeft, palette: palette)
      }
    }
    .padding(16)
    .accessibilityElement(children: .combine)
  }
}
