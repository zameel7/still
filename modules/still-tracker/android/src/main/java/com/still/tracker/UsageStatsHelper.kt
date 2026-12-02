package com.still.tracker

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Process
import java.util.Calendar

data class InstalledAppInfo(
  val packageName: String,
  val name: String,
  val isKnownSocial: Boolean,
  val mediaType: String
)

data class DayUsageSummary(
  val dateLabel: String,
  val dayShort: String,
  val seconds: Int
)

object UsageStatsHelper {

  private val KNOWN_SOCIAL = mapOf(
    "com.instagram.android" to Pair("Instagram", "Reels"),
    "com.google.android.youtube" to Pair("YouTube", "Shorts"),
    "com.whatsapp" to Pair("WhatsApp", "Messages"),
    "com.facebook.katana" to Pair("Facebook", "Reels"),
    "com.zhiliaoapp.musically" to Pair("TikTok", "Short videos"),
    "com.ss.android.ugc.trill" to Pair("TikTok", "Short videos"),
    "com.twitter.android" to Pair("X", "Feed"),
    "com.reddit.frontpage" to Pair("Reddit", "Feed"),
    "com.snapchat.android" to Pair("Snapchat", "Stories"),
    "com.linkedin.android" to Pair("LinkedIn", "Feed"),
    "com.pinterest" to Pair("Pinterest", "Pins"),
    "tv.twitch.android.app" to Pair("Twitch", "Streams"),
    "com.discord" to Pair("Discord", "Chat")
  )

  fun hasUsageStatsPermission(context: Context): Boolean {
    val appOps = context.getSystemService(Context.APP_OPS_SERVICE) as? AppOpsManager ?: return false
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      appOps.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    } else {
      @Suppress("DEPRECATION")
      appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }

  fun startOfTodayMillis(): Long {
    val cal = Calendar.getInstance()
    cal.set(Calendar.HOUR_OF_DAY, 0)
    cal.set(Calendar.MINUTE, 0)
    cal.set(Calendar.SECOND, 0)
    cal.set(Calendar.MILLISECOND, 0)
    return cal.timeInMillis
  }

  /**
   * Computes accurate foreground seconds per package between [startTime] and [endTime]
   * using UsageEvents (ACTIVITY_RESUMED / ACTIVITY_PAUSED).
   */
  fun queryForegroundSecondsByPackage(
    context: Context,
    startTime: Long,
    endTime: Long,
    filterPackages: Set<String>? = null
  ): Map<String, Int> {
    if (!hasUsageStatsPermission(context)) return emptyMap()
    val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager ?: return emptyMap()
    val events = usm.queryEvents(startTime, endTime) ?: return emptyMap()

    val openStart = HashMap<String, Long>()
    val totalMs = HashMap<String, Long>()
    val event = UsageEvents.Event()

    while (events.hasNextEvent()) {
      events.getNextEvent(event)
      val pkg = event.packageName ?: continue
      if (filterPackages != null && !filterPackages.contains(pkg)) continue

      when (event.eventType) {
        UsageEvents.Event.ACTIVITY_RESUMED,
        @Suppress("DEPRECATION")
        UsageEvents.Event.MOVE_TO_FOREGROUND -> {
          if (!openStart.containsKey(pkg)) {
            openStart[pkg] = event.timeStamp
          }
        }
        UsageEvents.Event.ACTIVITY_PAUSED,
        @Suppress("DEPRECATION")
        UsageEvents.Event.MOVE_TO_BACKGROUND,
        UsageEvents.Event.ACTIVITY_STOPPED -> {
          val started = openStart.remove(pkg)
          if (started != null && event.timeStamp >= started) {
            totalMs[pkg] = (totalMs[pkg] ?: 0L) + (event.timeStamp - started)
          }
        }
      }
    }

    // Close any still-foregrounded activity at endTime
    for ((pkg, started) in openStart) {
      if (endTime >= started) {
        totalMs[pkg] = (totalMs[pkg] ?: 0L) + (endTime - started)
      }
    }

    val out = HashMap<String, Int>()
    for ((pkg, ms) in totalMs) {
      out[pkg] = (ms / 1000L).toInt()
    }
    return out
  }

  fun getTodayUsageByPackage(context: Context, packages: List<String>): Map<String, Int> {
    val now = System.currentTimeMillis()
    val start = startOfTodayMillis()
    return queryForegroundSecondsByPackage(context, start, now, packages.toSet())
  }

  fun getWeeklyUsage(context: Context, packages: List<String>): List<DayUsageSummary> {
    val pkgSet = packages.toSet()
    val cal = Calendar.getInstance()
    cal.set(Calendar.HOUR_OF_DAY, 0)
    cal.set(Calendar.MINUTE, 0)
    cal.set(Calendar.SECOND, 0)
    cal.set(Calendar.MILLISECOND, 0)
    cal.add(Calendar.DAY_OF_YEAR, -6)

    val dayNames = arrayOf("Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday")
    val dayShorts = arrayOf("S", "M", "T", "W", "T", "F", "S")
    val now = System.currentTimeMillis()
    val result = mutableListOf<DayUsageSummary>()

    for (i in 0..6) {
      val dayStart = cal.timeInMillis
      val dayEnd = if (i == 6) now else dayStart + 86_400_000L - 1L
      val map = queryForegroundSecondsByPackage(context, dayStart, dayEnd, pkgSet)
      val sumSec = map.values.sum()
      val dow = cal.get(Calendar.DAY_OF_WEEK) - 1
      val label = if (i == 6) "Today" else dayNames[dow]
      result.add(DayUsageSummary(label, dayShorts[dow], sumSec))
      cal.add(Calendar.DAY_OF_YEAR, 1)
    }
    return result
  }

  fun getForegroundPackage(context: Context): String? {
    // Prefer AccessibilityService if active (instantaneous)
    val a11yPkg = StillAccessibilityService.currentForegroundPackage
    if (!a11yPkg.isNullOrEmpty()) return a11yPkg

    if (!hasUsageStatsPermission(context)) return null
    val usm = context.getSystemService(Context.USAGE_STATS_SERVICE) as? UsageStatsManager ?: return null
    val now = System.currentTimeMillis()
    val events = usm.queryEvents(now - 120_000L, now) ?: return null
    val event = UsageEvents.Event()
    var latestPkg: String? = null
    var latestTs = 0L

    while (events.hasNextEvent()) {
      events.getNextEvent(event)
      if (event.eventType == UsageEvents.Event.ACTIVITY_RESUMED ||
        @Suppress("DEPRECATION")
        event.eventType == UsageEvents.Event.MOVE_TO_FOREGROUND
      ) {
        if (event.timeStamp >= latestTs) {
          latestTs = event.timeStamp
          latestPkg = event.packageName
        }
      }
    }
    return latestPkg
  }

  fun getInstalledLaunchableApps(context: Context): List<InstalledAppInfo> {
    val pm = context.packageManager
    val intent = Intent(Intent.ACTION_MAIN, null).apply {
      addCategory(Intent.CATEGORY_LAUNCHER)
    }
    val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      pm.queryIntentActivities(intent, PackageManager.ResolveInfoFlags.of(0L))
    } else {
      @Suppress("DEPRECATION")
      pm.queryIntentActivities(intent, 0)
    }

    val seen = HashSet<String>()
    val list = mutableListOf<InstalledAppInfo>()
    for (ri in resolved) {
      val pkg = ri.activityInfo?.packageName ?: continue
      if (pkg == context.packageName || !seen.add(pkg)) continue
      val known = KNOWN_SOCIAL[pkg]
      val label = known?.first ?: ri.loadLabel(pm).toString()
      val mediaType = known?.second ?: "Screen time"
      list.add(
        InstalledAppInfo(
          packageName = pkg,
          name = label,
          isKnownSocial = known != null,
          mediaType = mediaType
        )
      )
    }

    return list.sortedWith(
      compareByDescending<InstalledAppInfo> { it.isKnownSocial }
        .thenBy { it.name.lowercase() }
    )
  }
}
