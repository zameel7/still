package com.still.tracker

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.text.SpannableString
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.text.style.StyleSpan
import android.widget.RemoteViews
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

object StillWidgetUpdater {

  private fun formatDuration(seconds: Int): String {
    val h = seconds / 3600
    val m = (seconds % 3600) / 60
    return "${h}h ${m}m"
  }

  private fun launchIntent(context: Context): PendingIntent? {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    launch.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
    return PendingIntent.getActivity(
      context,
      0,
      launch,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  fun updateAll(context: Context) {
    val appContext = context.applicationContext
    val mgr = AppWidgetManager.getInstance(appContext)

    val packages = StillPrefs.getConnectedPackages(appContext)
    val usageMap = UsageStatsHelper.getTodayUsageByPackage(appContext, packages)
    val seconds = if (usageMap.isNotEmpty()) {
      val sum = usageMap.values.sum()
      StillPrefs.setTodaySeconds(appContext, sum)
      sum
    } else {
      StillPrefs.getTodaySeconds(appContext)
    }

    val reels = if (StillPrefs.isCountMediaEnabled(appContext)) StillPrefs.getReelsCount(appContext) else 0
    val shorts = if (StillPrefs.isCountMediaEnabled(appContext)) StillPrefs.getShortsCount(appContext) else 0
    val shed = min(96, ((seconds / 86400f) * 96f).roundToInt())
    val leavesLeft = max(0, 96 - shed)
    val isLight = StillPrefs.getTheme(appContext) == "light"

    val pal = WidgetTreeBitmap.palette(isLight)
    val density = appContext.resources.displayMetrics.density
    // Hosts before Android 12 don't clip widget children to the rounded card, so bake the corners in.
    val bakeCorners = Build.VERSION.SDK_INT < Build.VERSION_CODES.S
    val radiusPx = if (bakeCorners) 26f * density else 0f
    val secText = NumberFormat.getIntegerInstance(Locale.US).format(seconds)
    val pending = launchIntent(appContext)
    val bgRes = if (isLight) R.drawable.widget_bg_light else R.drawable.widget_bg_dark

    // Update Compact (2x2): tree is 59% of the widget width, rooted bottom-right, 6dp in from the edge
    val compactIds = mgr.getAppWidgetIds(ComponentName(appContext, StillWidgetCompactProvider::class.java))
    for (id in compactIds) {
      val (wDp, _) = widgetSizeDp(mgr, id, 160f, 160f)
      val treeDp = (wDp * 0.59f).coerceIn(84f, 132f)
      val pxPerUnit = treeDp * density / WidgetTreeBitmap.TREE_UNITS_W
      val inset = 6f * density / pxPerUnit
      val treeBmp = WidgetTreeBitmap.renderTree(
        leavesLeft, 96, isLight, pxPerUnit,
        unitX0 = -12f,
        unitX1 = WidgetTreeBitmap.TREE_UNITS_W + inset,
        halo = false,
        clipBottomRightPx = radiusPx
      )
      val soilBmp = WidgetTreeBitmap.renderSoilStrip(isLight, pxPerUnit, (wDp * density).roundToInt(), radiusPx)

      val rv = RemoteViews(appContext.packageName, R.layout.widget_still_compact)
      rv.setInt(R.id.widget_compact_root, "setBackgroundResource", bgRes)
      rv.setTextViewText(R.id.widget_compact_seconds, secText)
      rv.setTextViewText(R.id.widget_compact_leaves, soilLabel("$leavesLeft", " / 96 leaves", pal))
      rv.setTextColor(R.id.widget_compact_brand, pal.accent)
      rv.setTextColor(R.id.widget_compact_seconds, pal.ink)
      rv.setTextColor(R.id.widget_compact_tag, pal.muted)
      rv.setTextColor(R.id.widget_compact_caption, pal.muted)
      rv.setImageViewBitmap(R.id.widget_compact_soil, soilBmp)
      rv.setImageViewBitmap(R.id.widget_compact_tree, treeBmp)
      if (pending != null) rv.setOnClickPendingIntent(R.id.widget_compact_root, pending)
      mgr.updateAppWidget(id, rv)
    }

    // Update Detailed (4x2): 112dp tree at 14dp from the left edge, readout column on the right
    val detailedIds = mgr.getAppWidgetIds(ComponentName(appContext, StillWidgetDetailedProvider::class.java))
    for (id in detailedIds) {
      val (wDp, _) = widgetSizeDp(mgr, id, 320f, 150f)
      val pxPerUnit = 112f * density / WidgetTreeBitmap.TREE_UNITS_W
      val treeBmp = WidgetTreeBitmap.renderTree(
        leavesLeft, 96, isLight, pxPerUnit,
        unitX0 = -(14f * density) / pxPerUnit,
        unitX1 = 132f,
        halo = true,
        clipBottomLeftPx = radiusPx
      )
      val soilBmp = WidgetTreeBitmap.renderSoilStrip(isLight, pxPerUnit, (wDp * density).roundToInt(), radiusPx)
      val vitalityBmp = WidgetTreeBitmap.renderVitalityBar(
        leavesLeft, isLight,
        widthPx = ((wDp - 154f) * density).roundToInt(),
        heightPx = (6f * density).roundToInt(),
        density = density
      )

      val rv = RemoteViews(appContext.packageName, R.layout.widget_still_detailed)
      rv.setInt(R.id.widget_detailed_root, "setBackgroundResource", bgRes)
      rv.setTextViewText(R.id.widget_detailed_seconds, secText)
      rv.setTextViewText(R.id.widget_detailed_duration, "Today · ${formatDuration(seconds)}")
      rv.setTextViewText(R.id.widget_detailed_leaves, soilLabel("$leavesLeft", " / 96 leaves left", pal))
      rv.setTextViewText(R.id.widget_detailed_reels, soilLabel("$reels", " reels", pal))
      rv.setTextViewText(R.id.widget_detailed_shorts, soilLabel("$shorts", " shorts", pal))
      rv.setTextColor(R.id.widget_detailed_brand, pal.accent)
      rv.setTextColor(R.id.widget_detailed_seconds, pal.ink)
      rv.setTextColor(R.id.widget_detailed_duration, pal.muted)
      rv.setTextColor(R.id.widget_detailed_caption, pal.muted)
      rv.setImageViewBitmap(R.id.widget_detailed_soil, soilBmp)
      rv.setImageViewBitmap(R.id.widget_detailed_tree, treeBmp)
      rv.setImageViewBitmap(R.id.widget_detailed_vitality, vitalityBmp)
      if (pending != null) rv.setOnClickPendingIntent(R.id.widget_detailed_root, pending)
      mgr.updateAppWidget(id, rv)
    }
  }

  /** "<b>96</b> / 96 leaves": bright number, muted label, both tuned to sit on the soil strip. */
  private fun soilLabel(strong: String, rest: String, pal: WidgetTreeBitmap.Palette): CharSequence {
    val text = SpannableString(strong + rest)
    text.setSpan(ForegroundColorSpan(pal.onSoil), 0, strong.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    text.setSpan(StyleSpan(Typeface.BOLD), 0, strong.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    text.setSpan(ForegroundColorSpan(pal.onSoilMuted), strong.length, text.length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    return text
  }

  /** Portrait size of a placed widget in dp (min width x max height), or the fallback before placement. */
  private fun widgetSizeDp(mgr: AppWidgetManager, id: Int, fallbackW: Float, fallbackH: Float): Pair<Float, Float> {
    val opts = mgr.getAppWidgetOptions(id)
    val w = opts?.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0) ?: 0
    val h = opts?.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0) ?: 0
    return Pair(if (w > 0) w.toFloat() else fallbackW, if (h > 0) h.toFloat() else fallbackH)
  }

  fun requestPin(context: Context, compact: Boolean): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return false
    val mgr = AppWidgetManager.getInstance(context)
    if (!mgr.isRequestPinAppWidgetSupported) return false
    val provider = ComponentName(
      context,
      if (compact) StillWidgetCompactProvider::class.java else StillWidgetDetailedProvider::class.java
    )
    return mgr.requestPinAppWidget(provider, null, null)
  }
}

class StillWidgetCompactProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
    StillWidgetUpdater.updateAll(context)
  }

  // Re-render the art at the new size when the widget is placed or resized
  override fun onAppWidgetOptionsChanged(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int, newOptions: Bundle) {
    StillWidgetUpdater.updateAll(context)
  }
}

class StillWidgetDetailedProvider : AppWidgetProvider() {
  override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
    StillWidgetUpdater.updateAll(context)
  }

  // Re-render the art at the new size when the widget is placed or resized
  override fun onAppWidgetOptionsChanged(context: Context, appWidgetManager: AppWidgetManager, appWidgetId: Int, newOptions: Bundle) {
    StillWidgetUpdater.updateAll(context)
  }
}
