package com.still.tracker

import android.accessibilityservice.AccessibilityService
import android.content.ComponentName
import android.content.Context
import android.os.Build
import android.provider.Settings
import android.util.Log
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

class StillAccessibilityService : AccessibilityService() {

  companion object {
    @Volatile
    var isConnected = false
      private set

    /** Live service, used by the tracker to draw its pill in a window above the status bar. */
    @Volatile
    var instance: StillAccessibilityService? = null
      private set

    @Volatile
    var currentForegroundPackage: String? = null
      private set

    @Volatile
    var onShortFormListener: ((pkg: String, kind: String, count: Int) -> Unit)? = null

    private const val TAG = "StillA11y"

    // Two counts closer than this are the same swipe reported twice (nested scrollables).
    private const val MIN_COUNT_GAP_MS = 220L
    // Heuristic paths (no page index available) need a real gap so one swipe is one count.
    private const val FALLBACK_GAP_MS = 650L
    // Walking the view tree is slow; reuse the "is this the reels/shorts viewer?" answer briefly.
    private const val KIND_CACHE_MS = 900L
    private const val INDEX_FRESH_MS = 20_000L
    private const val FIRST_SWIPE_MIN_PX = 300

    private val TRANSIENT_SYSTEM_PACKAGES = setOf(
      "com.android.systemui",
      "com.google.android.inputmethod.latin",
      "com.android.inputmethod.latin",
      "com.samsung.android.honeyboard",
      "com.google.android.permissioncontroller",
      "com.android.permissioncontroller"
    )

    fun isServiceEnabled(context: Context): Boolean {
      if (isConnected) return true
      val expected = ComponentName(context, StillAccessibilityService::class.java).flattenToString()
      val enabled = Settings.Secure.getString(
        context.contentResolver,
        Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
      ) ?: return false
      return enabled.split(':').any { it.equals(expected, ignoreCase = true) }
    }
  }

  private val lastSwipeByPkg = HashMap<String, Long>()
  private val lastSignatureByPkg = HashMap<String, String>()
  private val lastPageByPkg = HashMap<String, Int>()
  private val lastIndexEventByPkg = HashMap<String, Long>()
  private var kindCachePkg: String? = null
  private var kindCacheValue: String? = null
  private var kindCacheAt = 0L

  override fun onServiceConnected() {
    super.onServiceConnected()
    instance = this
    isConnected = true
  }

  override fun onDestroy() {
    instance = null
    isConnected = false
    super.onDestroy()
  }

  override fun onInterrupt() {
    // no-op
  }

  override fun onAccessibilityEvent(event: AccessibilityEvent?) {
    if (event == null) return
    val pkg = event.packageName?.toString() ?: return

    // Ignore transient system UI / keyboards so a connected social app doesn't lose foreground
    if (TRANSIENT_SYSTEM_PACKAGES.contains(pkg)) return

    if (event.eventType == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
      currentForegroundPackage = pkg
      lastSignatureByPkg.remove(pkg)
      kindCachePkg = null
      if (StillPrefs.isTrackingEnabled(this) &&
        StillPrefs.getConnectedPackages(this).contains(pkg) &&
        !StillTrackingService.isRunning
      ) {
        StillTrackingService.start(this)
      }
      return
    }

    if (!StillPrefs.isTrackingEnabled(this) || !StillPrefs.isCountMediaEnabled(this)) return

    val connected = StillPrefs.getConnectedPackages(this)
    if (!connected.contains(pkg)) return

    // Keep foreground accurate even if window state event was missed
    currentForegroundPackage = pkg
    if (!StillTrackingService.isRunning) {
      StillTrackingService.start(this)
    }

    val now = System.currentTimeMillis()
    val sinceLast = now - (lastSwipeByPkg[pkg] ?: 0L)

    when (event.eventType) {
      AccessibilityEvent.TYPE_VIEW_SCROLLED -> {
        val cls = event.className?.toString()?.lowercase() ?: ""
        val isPager = cls.contains("viewpager")
        // YouTube's Shorts recycler reports no page index (fromIndex == -1), so it is counted by
        // the scroll-distance path below. Its scroll arrives alongside not-important parent
        // ViewGroup/FrameLayout scrolls; notificationTimeout must stay 0 in the service config or
        // the system merges them and the recycler's event never reaches this callback.
        val isYouTube = pkg == "com.google.android.youtube"
        if (!isPager && !cls.contains("recyclerview") && !cls.contains("listview")) return

        val from = event.fromIndex
        val to = event.toIndex
        // A full-screen pager shows exactly one page once it settles (from == to); mid-drag it
        // shows two. Counting the settled page index is exact: one swipe = one count, however
        // fast the swipes come, and a half-drag that springs back counts nothing.
        if (from >= 0 && to >= 0) {
          if (from != to) return
          val kind = detectShortFormKind(pkg, event, now) ?: return
          lastIndexEventByPkg[pkg] = now
          val prevPage = lastPageByPkg.put(pkg, from)
          // A page change always arrives with scroll distance; an event without any is the viewer
          // being laid out (opening the tab), not a swipe.
          val dyAbs = kotlin.math.abs(event.scrollDeltaY)
          // Once a page baseline exists, a settled index change (prevPage != from) is genuine even
          // when RecyclerView SnapHelper emits scrollDeltaY == 0 on settle. Initial tab layout
          // (prevPage == null) still requires a real drag distance.
          val moved = prevPage != null || dyAbs > 0 || Build.VERSION.SDK_INT < Build.VERSION_CODES.P
          // No baseline yet (first swipe after the service starts): the first event of a swipe
          // already reports the new page, so a long scroll on it is that swipe.
          val changed = if (prevPage == null) dyAbs >= FIRST_SWIPE_MIN_PX else prevPage != from
          debug { "scroll pkg=$pkg cls=$cls page=$from prev=$prevPage dy=$dyAbs items=${event.itemCount}" }
          if (changed && moved && sinceLast >= MIN_COUNT_GAP_MS) {
            recordShortFormSwipe(pkg, kind, now)
          }
          return
        }

        // No indices on this event: fall back to the scroll distance.
        val dy = kotlin.math.abs(event.scrollDeltaY)
        if (!isPager && dy < 40) return
        if (sinceLast < FALLBACK_GAP_MS) {
          // Rest of the swipe that was just counted: keep the content-signature path muted.
          if (isYouTube) lastIndexEventByPkg[pkg] = now
          return
        }
        val kind = detectShortFormKind(pkg, event, now) ?: return
        // Scroll events now drive YouTube's count, so the content-signature path stays off
        // (it would otherwise add a second count for the same swipe).
        if (isYouTube) lastIndexEventByPkg[pkg] = now
        debug { "scroll(no index) pkg=$pkg cls=$cls dy=$dy" }
        recordShortFormSwipe(pkg, kind, now)
      }

      AccessibilityEvent.TYPE_VIEW_SELECTED -> {
        if (indexDriven(pkg, now) || sinceLast < FALLBACK_GAP_MS) return
        val cls = event.className?.toString()?.lowercase() ?: ""
        if (!cls.contains("viewpager")) return
        val kind = detectShortFormKind(pkg, event, now) ?: return
        debug { "selected pkg=$pkg cls=$cls" }
        recordShortFormSwipe(pkg, kind, now)
      }

      AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED -> {
        // Last resort for viewers whose scroll events carry no page index. Captions and counters
        // change on their own, so this path stays off whenever the exact index path is working.
        if (indexDriven(pkg, now) || sinceLast < FALLBACK_GAP_MS) return
        val kind = detectShortFormKind(pkg, event, now) ?: return
        val sig = extractShortFormSignature(pkg)
        if (sig.isNotEmpty()) {
          val oldSig = lastSignatureByPkg[pkg]
          lastSignatureByPkg[pkg] = sig
          if (oldSig != null && oldSig != sig) {
            debug { "content-signature pkg=$pkg" }
            recordShortFormSwipe(pkg, kind, now)
          }
        }
      }
    }
  }

  // True when the exact page-index path covers this app, so the heuristic fallbacks must stay off.
  // Instagram always pages reels through an indexed pager; its captions and counters change on
  // their own and its tree keeps the reels viewer alive behind other tabs, so heuristics there
  // would only add false counts.
  private fun indexDriven(pkg: String, now: Long): Boolean =
    pkg == "com.instagram.android" || now - (lastIndexEventByPkg[pkg] ?: 0L) < INDEX_FRESH_MS

  private inline fun debug(msg: () -> String) {
    // adb shell setprop log.tag.StillA11y DEBUG
    if (Log.isLoggable(TAG, Log.DEBUG)) Log.d(TAG, msg())
  }

  private fun recordShortFormSwipe(pkg: String, kind: String, now: Long) {
    lastSwipeByPkg[pkg] = now
    val newCount = if (kind == "short") {
      StillPrefs.incrementShorts(this)
    } else {
      StillPrefs.incrementReels(this)
    }

    StillTrackingService.pulsePlusOne(this, kind, newCount, pkg)
    StillWidgetUpdater.updateAll(this)
    onShortFormListener?.invoke(pkg, kind, newCount)
  }

  private fun detectShortFormKind(pkg: String, event: AccessibilityEvent, now: Long): String? {
    if (pkg == "com.zhiliaoapp.musically" || pkg == "com.ss.android.ugc.trill") return "reel"

    val hints = when (pkg) {
      "com.instagram.android" -> IG_REEL_HINTS
      "com.google.android.youtube" -> YT_SHORTS_HINTS
      "com.facebook.katana" -> FB_REEL_HINTS
      else -> return null
    }
    val kind = if (pkg == "com.google.android.youtube") "short" else "reel"

    // 1. Cheap and exact: the scrolled view itself. Instagram / Facebook page reels in a vertical
    //    pager (their tab and story pagers are horizontal).
    val cls = event.className?.toString()?.lowercase() ?: ""
    if (pkg == "com.facebook.katana" &&
      event.eventType == AccessibilityEvent.TYPE_VIEW_SCROLLED &&
      event.scrollDeltaX != 0 && event.scrollDeltaY == 0
    ) {
      return null
    }
    val verticalPager = pkg != "com.google.android.youtube" &&
      event.eventType == AccessibilityEvent.TYPE_VIEW_SCROLLED &&
      cls.contains("viewpager") && event.scrollDeltaY != 0 && event.scrollDeltaX == 0
    val source = try { event.source } catch (_: Exception) { null }
    val sourceId = source?.viewIdResourceName?.lowercase() ?: ""
    if (verticalPager || hints.any { sourceId.contains(it) }) return kind

    // 2. Otherwise walk the tree, which is slow, so the answer is reused briefly.
    if (kindCachePkg == pkg && now - kindCacheAt < KIND_CACHE_MS) return kindCacheValue
    // Instagram keeps the reels viewer in the tree while another tab is showing, so its window
    // root proves nothing; only the event's own subtree counts there.
    val root = try { rootInActiveWindow } catch (_: Exception) { null }
    val found = if (pkg == "com.facebook.katana") {
      // Meta obfuscates Facebook view IDs to "(name removed)", so detect the Reels tab or "Reel" node.
      hasAnyHint(source, hints, maxDepth = 6) ||
        hasFacebookReelSignal(source, maxDepth = 8) ||
        hasFacebookReelSignal(root, maxDepth = 14)
    } else {
      hasAnyHint(source, hints, maxDepth = 6) ||
        (pkg != "com.instagram.android" && hasAnyHint(root, hints))
    }

    kindCachePkg = pkg
    kindCacheValue = if (found) kind else null
    kindCacheAt = now
    return kindCacheValue
  }

  private fun hasFacebookReelSignal(
    node: AccessibilityNodeInfo?,
    depth: Int = 0,
    maxDepth: Int = 14
  ): Boolean {
    if (node == null || depth > maxDepth) return false
    val desc = node.contentDescription?.toString()?.trim() ?: ""
    if (desc.equals("Reel", ignoreCase = true)) return true
    if (desc.startsWith("Reels,", ignoreCase = true) && node.isSelected) return true
    val count = minOf(node.childCount, 24)
    for (i in 0 until count) {
      if (hasFacebookReelSignal(node.getChild(i), depth + 1, maxDepth)) return true
    }
    return false
  }

  private fun extractShortFormSignature(pkg: String): String {
    val root = try { rootInActiveWindow } catch (_: Exception) { null } ?: return ""
    val parts = ArrayList<String>(4)
    collectTexts(root, parts, 0)
    if (parts.isEmpty()) return ""
    // Use the first few distinct non-chrome labels (author / caption / audio) as video fingerprint
    return "$pkg|${parts.take(4).joinToString("|")}"
  }

  private fun collectTexts(node: AccessibilityNodeInfo?, out: MutableList<String>, depth: Int) {
    if (node == null || depth > 18 || out.size >= 5) return
    val text = node.text?.toString()?.trim()
    if (!text.isNullOrEmpty() && text.length in 3..80) {
      val lower = text.lowercase()
      if (lower != "shorts" && lower != "reels" && lower != "subscribe" && lower != "follow" && lower != "like") {
        if (!out.contains(text)) out.add(text)
      }
    }
    val count = minOf(node.childCount, 20)
    for (i in 0 until count) {
      collectTexts(node.getChild(i), out, depth + 1)
    }
  }

  private fun hasAnyHint(
    node: AccessibilityNodeInfo?,
    hints: Array<String>,
    depth: Int = 0,
    maxDepth: Int = 22
  ): Boolean {
    if (node == null || depth > maxDepth) return false
    val id = node.viewIdResourceName?.lowercase() ?: ""
    for (h in hints) {
      if (id.contains(h)) {
        return true
      }
    }
    val count = minOf(node.childCount, 24)
    for (i in 0 until count) {
      if (hasAnyHint(node.getChild(i), hints, depth + 1, maxDepth)) return true
    }
    return false
  }
}

// View-id fragments that only exist inside the full-screen viewer. Deliberately excludes ids that
// also live on other screens (the Reels/Shorts tab button, the stories tray, the home Shorts shelf),
// which would make ordinary feed scrolling count as reels.
private val IG_REEL_HINTS = arrayOf(
  "clips_viewer",
  "clips_video",
  "clips_media",
  "clips_swipe",
  "clips_ufi",
  "clips_author"
)

private val YT_SHORTS_HINTS = arrayOf(
  "reel_recycler",
  "reel_watch",
  "reel_player",
  "reel_progress",
  "shorts_player",
  "shorts_container"
)

private val FB_REEL_HINTS = arrayOf(
  "fb_shorts",
  "reel_viewer",
  "reels_viewer"
)
