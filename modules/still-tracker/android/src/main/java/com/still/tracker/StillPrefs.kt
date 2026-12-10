package com.still.tracker

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONArray
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

object StillPrefs {
  private const val PREFS_NAME = "still_tracker_prefs"
  private const val KEY_CONNECTED_PACKAGES = "connected_packages"
  private const val KEY_REELS_COUNT = "reels_count"
  private const val KEY_SHORTS_COUNT = "shorts_count"
  private const val KEY_REELS_DATE = "reels_date"
  private const val KEY_TODAY_SECONDS = "today_seconds"
  private const val KEY_THEME = "theme"
  private const val KEY_TRACKING_ENABLED = "tracking_enabled"
  private const val KEY_COUNT_MEDIA = "count_media"
  private const val KEY_OVERLAY_ENABLED = "overlay_enabled"
  private const val KEY_PILL_OFFSET_X = "pill_offset_x_dp"
  private const val KEY_PILL_OFFSET_Y = "pill_offset_y_dp"
  private const val KEY_PILL_GAP = "pill_gap_dp"
  private const val KEY_PILL_MODE = "pill_mode"

  /** Manual nudges on top of the auto-detected pill position, for devices that report the camera wrong. */
  data class PillCalibration(val offsetXDp: Int, val offsetYDp: Int, val gapDp: Int, val mode: String)

  val PILL_MODES = listOf("auto", "wrap", "below")

  val DEFAULT_PACKAGES = listOf(
    "com.instagram.android",
    "com.google.android.youtube",
    "com.whatsapp",
    "com.facebook.katana"
  )

  private fun prefs(context: Context): SharedPreferences {
    return context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
  }

  private fun todayKey(): String {
    return SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
  }

  private fun ensureTodayReset(p: SharedPreferences) {
    val today = todayKey()
    val saved = p.getString(KEY_REELS_DATE, "")
    if (saved != today) {
      p.edit()
        .putString(KEY_REELS_DATE, today)
        .putInt(KEY_REELS_COUNT, 0)
        .putInt(KEY_SHORTS_COUNT, 0)
        .putInt(KEY_TODAY_SECONDS, 0)
        .apply()
    }
  }

  fun getConnectedPackages(context: Context): List<String> {
    val p = prefs(context)
    val raw = p.getString(KEY_CONNECTED_PACKAGES, null) ?: return DEFAULT_PACKAGES
    return try {
      val arr = JSONArray(raw)
      val out = mutableListOf<String>()
      for (i in 0 until arr.length()) {
        val pkg = arr.optString(i)
        if (pkg.isNotEmpty()) out.add(pkg)
      }
      out
    } catch (_: Exception) {
      DEFAULT_PACKAGES
    }
  }

  fun setConnectedPackages(context: Context, packages: List<String>) {
    val arr = JSONArray()
    packages.distinct().forEach { arr.put(it) }
    prefs(context).edit().putString(KEY_CONNECTED_PACKAGES, arr.toString()).apply()
  }

  fun getReelsCount(context: Context): Int {
    val p = prefs(context)
    ensureTodayReset(p)
    return p.getInt(KEY_REELS_COUNT, 0)
  }

  fun getShortsCount(context: Context): Int {
    val p = prefs(context)
    ensureTodayReset(p)
    return p.getInt(KEY_SHORTS_COUNT, 0)
  }

  fun incrementReels(context: Context): Int {
    val p = prefs(context)
    ensureTodayReset(p)
    val next = p.getInt(KEY_REELS_COUNT, 0) + 1
    p.edit().putInt(KEY_REELS_COUNT, next).apply()
    return next
  }

  fun incrementShorts(context: Context): Int {
    val p = prefs(context)
    ensureTodayReset(p)
    val next = p.getInt(KEY_SHORTS_COUNT, 0) + 1
    p.edit().putInt(KEY_SHORTS_COUNT, next).apply()
    return next
  }

  fun getTodaySeconds(context: Context): Int {
    val p = prefs(context)
    ensureTodayReset(p)
    return p.getInt(KEY_TODAY_SECONDS, 0)
  }

  fun setTodaySeconds(context: Context, seconds: Int) {
    val p = prefs(context)
    ensureTodayReset(p)
    p.edit().putInt(KEY_TODAY_SECONDS, seconds.coerceAtLeast(0)).apply()
  }

  fun getTheme(context: Context): String {
    return prefs(context).getString(KEY_THEME, "dark") ?: "dark"
  }

  fun setTheme(context: Context, theme: String) {
    prefs(context).edit().putString(KEY_THEME, if (theme == "light") "light" else "dark").apply()
  }

  fun isTrackingEnabled(context: Context): Boolean {
    return prefs(context).getBoolean(KEY_TRACKING_ENABLED, true)
  }

  fun setTrackingEnabled(context: Context, enabled: Boolean) {
    prefs(context).edit().putBoolean(KEY_TRACKING_ENABLED, enabled).apply()
  }

  fun isCountMediaEnabled(context: Context): Boolean {
    return prefs(context).getBoolean(KEY_COUNT_MEDIA, true)
  }

  fun setCountMediaEnabled(context: Context, enabled: Boolean) {
    prefs(context).edit().putBoolean(KEY_COUNT_MEDIA, enabled).apply()
  }

  fun isOverlayEnabled(context: Context): Boolean {
    return prefs(context).getBoolean(KEY_OVERLAY_ENABLED, true)
  }

  fun setOverlayEnabled(context: Context, enabled: Boolean) {
    prefs(context).edit().putBoolean(KEY_OVERLAY_ENABLED, enabled).apply()
  }

  fun getPillCalibration(context: Context): PillCalibration {
    val p = prefs(context)
    val mode = p.getString(KEY_PILL_MODE, "auto") ?: "auto"
    return PillCalibration(
      p.getInt(KEY_PILL_OFFSET_X, 0),
      p.getInt(KEY_PILL_OFFSET_Y, 0),
      p.getInt(KEY_PILL_GAP, 0),
      if (mode in PILL_MODES) mode else "auto"
    )
  }

  fun setPillCalibration(context: Context, offsetXDp: Int, offsetYDp: Int, gapDp: Int, mode: String) {
    prefs(context).edit()
      .putInt(KEY_PILL_OFFSET_X, offsetXDp.coerceIn(-200, 200))
      .putInt(KEY_PILL_OFFSET_Y, offsetYDp.coerceIn(-60, 200))
      .putInt(KEY_PILL_GAP, gapDp.coerceIn(-40, 80))
      .putString(KEY_PILL_MODE, if (mode in PILL_MODES) mode else "auto")
      .apply()
  }
}
