package com.still.tracker

import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class StillTrackerModule : Module() {
  private val ctx: Context
    get() = appContext.reactContext ?: throw IllegalStateException("React context unavailable")

  override fun definition() = ModuleDefinition {
    Name("StillTracker")

    Events("onShortFormIncrement")

    OnStartObserving {
      StillAccessibilityService.onShortFormListener = { pkg, kind, count ->
        sendEvent(
          "onShortFormIncrement",
          mapOf(
            "packageName" to pkg,
            "kind" to kind,
            "count" to count,
            "reelsCount" to StillPrefs.getReelsCount(ctx),
            "shortsCount" to StillPrefs.getShortsCount(ctx)
          )
        )
      }
    }

    OnStopObserving {
      StillAccessibilityService.onShortFormListener = null
    }

    Function("getPermissionsStatus") {
      mapOf(
        "usageAccess" to UsageStatsHelper.hasUsageStatsPermission(ctx),
        "overlay" to Settings.canDrawOverlays(ctx),
        "accessibility" to StillAccessibilityService.isServiceEnabled(ctx),
        "serviceRunning" to StillTrackingService.isRunning
      )
    }

    Function("openUsageAccessSettings") {
      val intent = Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      ctx.startActivity(intent)
      true
    }

    Function("openOverlaySettings") {
      val intent = Intent(
        Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
        Uri.parse("package:${ctx.packageName}")
      ).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      ctx.startActivity(intent)
      true
    }

    Function("openAccessibilitySettings") {
      val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      ctx.startActivity(intent)
      true
    }

    AsyncFunction("getInstalledApps") {
      UsageStatsHelper.getInstalledLaunchableApps(ctx).map { app ->
        mapOf(
          "packageName" to app.packageName,
          "name" to app.name,
          "isKnownSocial" to app.isKnownSocial,
          "mediaType" to app.mediaType
        )
      }
    }

    Function("getConnectedPackages") {
      StillPrefs.getConnectedPackages(ctx)
    }

    Function("setConnectedPackages") { packages: List<String> ->
      StillPrefs.setConnectedPackages(ctx, packages)
      StillWidgetUpdater.updateAll(ctx)
      true
    }

    Function("setThemePreference") { theme: String ->
      StillPrefs.setTheme(ctx, theme)
      StillWidgetUpdater.updateAll(ctx)
      true
    }

    Function("setTrackingConfig") { trackingEnabled: Boolean, countMedia: Boolean, overlayEnabled: Boolean ->
      StillPrefs.setTrackingEnabled(ctx, trackingEnabled)
      StillPrefs.setCountMediaEnabled(ctx, countMedia)
      StillPrefs.setOverlayEnabled(ctx, overlayEnabled)
      if (trackingEnabled) {
        StillTrackingService.start(ctx)
      } else {
        StillTrackingService.stop(ctx)
      }
      StillWidgetUpdater.updateAll(ctx)
      true
    }

    Function("startTrackingService") {
      StillPrefs.setTrackingEnabled(ctx, true)
      StillTrackingService.start(ctx)
      true
    }

    Function("stopTrackingService") {
      StillPrefs.setTrackingEnabled(ctx, false)
      StillTrackingService.stop(ctx)
      true
    }

    AsyncFunction("getTodayUsage") {
      val connected = StillPrefs.getConnectedPackages(ctx)
      val hasPerm = UsageStatsHelper.hasUsageStatsPermission(ctx)
      val perApp = if (hasPerm) UsageStatsHelper.getTodayUsageByPackage(ctx, connected) else emptyMap()
      val totalSeconds = perApp.values.sum()
      if (hasPerm) {
        StillPrefs.setTodaySeconds(ctx, totalSeconds)
      }
      val fg = UsageStatsHelper.getForegroundPackage(ctx)
      mapOf(
        "hasPermission" to hasPerm,
        "totalSeconds" to totalSeconds,
        "perApp" to perApp,
        "reelsCount" to StillPrefs.getReelsCount(ctx),
        "shortsCount" to StillPrefs.getShortsCount(ctx),
        "foregroundPackage" to (fg ?: "")
      )
    }

    AsyncFunction("getWeeklyUsage") {
      val connected = StillPrefs.getConnectedPackages(ctx)
      val days = UsageStatsHelper.getWeeklyUsage(ctx, connected)
      days.map { d ->
        mapOf(
          "full" to d.dateLabel,
          "day" to d.dayShort,
          "seconds" to d.seconds
        )
      }
    }

    Function("requestPinWidget") { compact: Boolean ->
      StillWidgetUpdater.updateAll(ctx)
      StillWidgetUpdater.requestPin(ctx, compact)
    }

    Function("refreshWidgets") {
      StillWidgetUpdater.updateAll(ctx)
      true
    }

    Function("getPillCalibration") {
      val c = StillPrefs.getPillCalibration(ctx)
      mapOf("offsetX" to c.offsetXDp, "offsetY" to c.offsetYDp, "gap" to c.gapDp, "mode" to c.mode)
    }

    Function("setPillCalibration") { offsetX: Int, offsetY: Int, gap: Int, mode: String ->
      StillPrefs.setPillCalibration(ctx, offsetX, offsetY, gap, mode)
      StillTrackingService.refreshNow()
      true
    }

    Function("setPillCalibrating") { on: Boolean ->
      StillTrackingService.setCalibrating(ctx, on)
      // Calibration may have started the service while tracking is off; don't leave it running.
      if (!on && !StillPrefs.isTrackingEnabled(ctx)) StillTrackingService.stop(ctx)
      true
    }

    Function("triggerPlusOnePulse") { kind: String ->
      val next = if (kind == "short") StillPrefs.incrementShorts(ctx) else StillPrefs.incrementReels(ctx)
      StillTrackingService.pulsePlusOne(ctx, kind)
      StillWidgetUpdater.updateAll(ctx)
      next
    }
  }
}
