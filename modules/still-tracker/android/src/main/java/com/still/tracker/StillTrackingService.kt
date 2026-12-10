package com.still.tracker

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.Rect
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import android.util.TypedValue
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowInsets
import android.view.WindowManager
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.Space
import android.widget.TextView
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

class StillTrackingService : Service() {

  companion object {
    const val CHANNEL_ID = "still_tracking_channel"
    const val NOTIF_ID = 4109
    const val ACTION_START = "com.still.tracker.ACTION_START"
    const val ACTION_STOP = "com.still.tracker.ACTION_STOP"
    const val ACTION_PULSE_PLUS_ONE = "com.still.tracker.ACTION_PULSE_PLUS_ONE"
    const val EXTRA_MEDIA_KIND = "media_kind"
    const val EXTRA_MEDIA_COUNT = "media_count"
    const val EXTRA_PACKAGE_NAME = "package_name"

    @Volatile
    var isRunning = false
      private set

    // While the calibration screen is open the pill shows over still. itself, so the user can see
    // it against the camera as they nudge it. Expires on its own in case the screen never says so.
    @Volatile
    private var calibratingUntilMs = 0L
    private const val CALIBRATION_TIMEOUT_MS = 10 * 60 * 1000L

    @Volatile
    private var instance: StillTrackingService? = null

    val isCalibrating: Boolean
      get() = System.currentTimeMillis() < calibratingUntilMs

    fun setCalibrating(context: Context, on: Boolean) {
      calibratingUntilMs = if (on) System.currentTimeMillis() + CALIBRATION_TIMEOUT_MS else 0L
      if (on && !isRunning) start(context) else refreshNow()
    }

    /** Re-run the tick now instead of waiting up to a second, so calibration nudges feel live. */
    fun refreshNow() {
      val svc = instance ?: return
      svc.handler.post { if (instance === svc) svc.tick() }
    }

    fun start(context: Context) {
      val intent = Intent(context, StillTrackingService::class.java).apply { action = ACTION_START }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(intent)
      } else {
        context.startService(intent)
      }
    }

    fun stop(context: Context) {
      val intent = Intent(context, StillTrackingService::class.java).apply { action = ACTION_STOP }
      context.startService(intent)
    }

    fun pulsePlusOne(context: Context, kind: String, count: Int = -1, pkg: String? = null) {
      val intent = Intent(context, StillTrackingService::class.java).apply {
        action = ACTION_PULSE_PLUS_ONE
        putExtra(EXTRA_MEDIA_KIND, kind)
        putExtra(EXTRA_MEDIA_COUNT, count)
        if (!pkg.isNullOrEmpty()) putExtra(EXTRA_PACKAGE_NAME, pkg)
      }
      if (!isRunning && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        context.startForegroundService(intent)
      } else {
        context.startService(intent)
      }
    }
  }

  private val handler = Handler(Looper.getMainLooper())
  private var windowManager: WindowManager? = null
  // Window root: the pill, plus the stats card that drops below it when the pill is tapped.
  private var overlayView: LinearLayout? = null
  private var pillView: LinearLayout? = null
  private var cardView: LinearLayout? = null
  private var cardAppView: TextView? = null
  private var cardTimeView: TextView? = null
  private var cardLeavesView: TextView? = null
  private var cardBarView: ImageView? = null
  private var cardMediaView: TextView? = null
  private var expanded = false
  private var lastFgPackage: String? = null
  private val collapseRunnable = Runnable { setExpanded(false) }
  private var leftTextView: TextView? = null
  private var rightTextView: TextView? = null
  private var cutoutSpacer: Space? = null
  private var overlayAttached = false
  // The window manager the pill is currently attached to (it differs per host, see overlayHost).
  private var attachedWm: WindowManager? = null
  private var attachedType = 0
  private var pulseUntilMs = 0L
  private var pulseLabel = "+1"
  private var pulseCountLabel = ""
  private var activePulsePackage: String? = null
  private var tickCounter = 0

  private val tickRunnable = object : Runnable {
    override fun run() {
      tick()
      handler.postDelayed(this, 1000L)
    }
  }

  override fun onCreate() {
    super.onCreate()
    windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
    instance = this
    createNotificationChannel()
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_STOP -> {
        removeOverlay()
        isRunning = false
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
        return START_NOT_STICKY
      }
      ACTION_PULSE_PLUS_ONE -> {
        val kind = intent.getStringExtra(EXTRA_MEDIA_KIND) ?: "reel"
        val count = intent.getIntExtra(EXTRA_MEDIA_COUNT, -1)
        val pkg = intent.getStringExtra(EXTRA_PACKAGE_NAME)
        if (!pkg.isNullOrEmpty()) activePulsePackage = pkg
        pulseLabel = if (kind == "short") "+1 short" else "+1 reel"
        pulseCountLabel = if (count > 0) {
          "$count ${if (kind == "short") "short" else "reel"}${if (count == 1) "" else "s"}"
        } else {
          ""
        }
        pulseUntilMs = System.currentTimeMillis() + 3200L
        val notification = buildNotification()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
          startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
        } else {
          startForeground(NOTIF_ID, notification)
        }
        if (!isRunning) {
          isRunning = true
          handler.removeCallbacks(tickRunnable)
          handler.post(tickRunnable)
        } else {
          tick()
        }
        pillView?.let { pill ->
          pill.animate().cancel()
          pill.scaleX = 1.0f
          pill.scaleY = 1.0f
          pill.animate().scaleX(1.08f).scaleY(1.08f).setDuration(140L).withEndAction {
            pill.animate().scaleX(1.0f).scaleY(1.0f).setDuration(220L).start()
          }.start()
        }
        return START_STICKY
      }
    }

    val notification = buildNotification()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(NOTIF_ID, notification)
    }

    if (!isRunning) {
      isRunning = true
      handler.removeCallbacks(tickRunnable)
      handler.post(tickRunnable)
    }
    return START_STICKY
  }

  override fun onDestroy() {
    handler.removeCallbacks(tickRunnable)
    removeOverlay()
    isRunning = false
    if (instance === this) instance = null
    super.onDestroy()
  }

  override fun onBind(intent: Intent?): IBinder? = null

  private fun dp(v: Float): Int {
    return TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v, resources.displayMetrics).roundToInt()
  }

  private fun createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val ch = NotificationChannel(
        CHANNEL_ID,
        "still. Live Tracker",
        NotificationManager.IMPORTANCE_LOW
      ).apply {
        description = "Tracks connected social apps and updates your tree & camera-dot pill"
        setShowBadge(false)
      }
      val nm = getSystemService(NotificationManager::class.java)
      nm?.createNotificationChannel(ch)
    }
  }

  private fun buildNotification(): Notification {
    val launch = packageManager.getLaunchIntentForPackage(packageName)
    val pi = launch?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      Notification.Builder(this, CHANNEL_ID)
    } else {
      @Suppress("DEPRECATION")
      Notification.Builder(this)
    }
    return builder
      .setContentTitle("still. is tending your tree")
      .setContentText("Monitoring connected apps on-device")
      .setSmallIcon(android.R.drawable.ic_menu_recent_history)
      .setOngoing(true)
      .setContentIntent(pi)
      .build()
  }

  /**
   * A centred camera at the top of the screen. [punchHole] is true for a floating hole the pill
   * can wrap around; false for a notch / waterdrop joined to the top edge, whose flared shoulders
   * would cover the pill's inner ends, so the pill goes below it at [belowY] instead.
   */
  private class TopCamera(val rect: Rect, val punchHole: Boolean, val belowY: Int)

  private fun getTopCamera(): TopCamera? {
    val wm = windowManager ?: return null
    val screenW = screenWidthPx()
    val topRects: List<Rect>
    val statusTop: Int
    var cutoutObj: android.view.DisplayCutout? = null
    when {
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.R -> {
        val metrics = wm.currentWindowMetrics
        val cutout = metrics.windowInsets.displayCutout ?: return null
        cutoutObj = cutout
        topRects = cutout.boundingRects
        statusTop = metrics.windowInsets.getInsets(WindowInsets.Type.statusBars()).top
      }
      // Android 9/10 phones (often a waterdrop notch) have no WindowMetrics. Without this the
      // pill fell back to plain top-centre and sat right on the camera.
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q -> {
        @Suppress("DEPRECATION")
        val cutout = wm.defaultDisplay.cutout ?: return null
        topRects = cutout.boundingRects
        statusTop = statusBarHeightPx()
      }
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.P -> {
        // Android 9 only exposes the cutout through an attached window's insets, so the first
        // frame uses the fallback position and the next tick moves the pill onto the camera.
        val cutout = overlayView?.rootWindowInsets?.displayCutout ?: return null
        topRects = cutout.boundingRects
        statusTop = statusBarHeightPx()
      }
      else -> return null
    }
    // Look for a centered punch-hole or top-edge camera cutout
    val rect = topRects.firstOrNull { r ->
      r.width() > 0 && r.height() > 0 && r.top <= max(statusTop, dp(56f)) &&
        r.centerX() in (screenW / 4)..(screenW * 3 / 4)
    } ?: return null
    // Bounding rects can't tell the shapes apart: a punch-hole is also reported as a box from the
    // top edge to the bottom of the status bar. The real outline can: a hole floats below the
    // edge, a notch touches it. Before Android 12 there is no outline; notches are much wider
    // than tall, punch-hole boxes are not.
    val path = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) cutoutObj?.cutoutPath else null
    var holeRect = rect
    val punchHole = if (path != null) {
      val b = android.graphics.RectF()
      @Suppress("DEPRECATION")
      path.computeBounds(b, true)
      // Some OEM cutout specs (e.g. Nothing Phone 2a, "@left" anchored) make Android report a
      // bounding rect covering only half the hole, which pushed the pill off-centre. The path
      // outline is the real hole, so centre on that when it overlaps the reported box.
      if (!b.isEmpty && b.top > dp(2f) && b.right >= rect.left && b.left <= rect.right) {
        holeRect = Rect(b.left.toInt(), b.top.toInt(), kotlin.math.ceil(b.right).toInt(), kotlin.math.ceil(b.bottom).toInt())
      }
      b.isEmpty || b.top > dp(2f)
    } else {
      rect.width() < rect.height() * 3 / 2
    }
    return TopCamera(holeRect, punchHole, max(statusTop, rect.bottom) + dp(6f))
  }

  private fun statusBarHeightPx(): Int {
    val id = resources.getIdentifier("status_bar_height", "dimen", "android")
    return if (id > 0) resources.getDimensionPixelSize(id) else dp(24f)
  }

  private fun ensureOverlayCreated(cutoutRect: Rect?) {
    if (overlayView != null) return

    val pill = LinearLayout(this).apply {
      orientation = LinearLayout.HORIZONTAL
      gravity = Gravity.CENTER_VERTICAL
      setPadding(dp(14f), dp(5f), dp(14f), dp(5f))
      background = GradientDrawable().apply {
        shape = GradientDrawable.RECTANGLE
        cornerRadius = dp(999f).toFloat()
        setColor(Color.parseColor("#F5111611"))
        setStroke(dp(1.5f), Color.parseColor("#88B5C99F"))
      }
      isClickable = true
      setOnClickListener { setExpanded(!expanded) }
    }

    val leftTv = TextView(this).apply {
      text = "0m"
      setTextColor(Color.parseColor("#B5C99F"))
      textSize = 13f
      typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
      gravity = Gravity.CENTER
      maxLines = 1
      layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT)
    }

    val spacer = Space(this).apply {
      val w = if (cutoutRect != null) cutoutRect.width() + dp(12f) else dp(10f)
      layoutParams = LinearLayout.LayoutParams(w, dp(24f))
    }

    val rightTv = TextView(this).apply {
      text = "96"
      setTextColor(Color.parseColor("#EFF1E9"))
      textSize = 13f
      typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
      gravity = Gravity.CENTER
      maxLines = 1
      layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT)
    }

    pill.addView(leftTv)
    pill.addView(spacer)
    pill.addView(rightTv)

    val card = buildStatsCard()
    val root = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      gravity = Gravity.CENTER_HORIZONTAL
      clipChildren = false
      clipToPadding = false
      // A tap anywhere else on screen folds the card away again.
      setOnTouchListener { _, ev ->
        if (ev.actionMasked == MotionEvent.ACTION_OUTSIDE && expanded) setExpanded(false)
        false
      }
    }
    root.addView(pill, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT))
    root.addView(
      card,
      LinearLayout.LayoutParams(dp(264f), LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(8f) }
    )

    overlayView = root
    pillView = pill
    cardView = card
    leftTextView = leftTv
    rightTextView = rightTv
    cutoutSpacer = spacer
  }

  private fun cardText(sizeSp: Float, color: String, bold: Boolean): TextView = TextView(this).apply {
    setTextColor(Color.parseColor(color))
    textSize = sizeSp
    typeface = if (bold) Typeface.create("sans-serif-medium", Typeface.BOLD) else Typeface.create("sans-serif", Typeface.NORMAL)
    maxLines = 1
    includeFontPadding = false
  }

  /** The stats card that drops below the pill on tap. Hidden until then. */
  private fun buildStatsCard(): LinearLayout {
    val wrap = LinearLayout.LayoutParams.WRAP_CONTENT
    val fill = LinearLayout.LayoutParams.MATCH_PARENT
    val card = LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      setPadding(dp(16f), dp(14f), dp(16f), dp(14f))
      background = GradientDrawable().apply {
        shape = GradientDrawable.RECTANGLE
        cornerRadius = dp(22f).toFloat()
        setColor(Color.parseColor("#F7141A14"))
        setStroke(dp(1f), Color.parseColor("#55B5C99F"))
      }
      visibility = View.GONE
      isClickable = true // swallow taps so they don't reach the app underneath
    }

    val head = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.CENTER_VERTICAL }
    val dot = View(this).apply {
      background = GradientDrawable().apply { shape = GradientDrawable.OVAL; setColor(Color.parseColor("#B5C99F")) }
    }
    val app = cardText(13f, "#EFF1E9", true).apply { ellipsize = android.text.TextUtils.TruncateAt.END }
    val live = cardText(12f, "#A9B5A4", false).apply { text = "live" }
    head.addView(dot, LinearLayout.LayoutParams(dp(7f), dp(7f)).apply { rightMargin = dp(7f) })
    head.addView(app, LinearLayout.LayoutParams(0, wrap, 1f))
    head.addView(live, LinearLayout.LayoutParams(wrap, wrap))

    val stat = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL; gravity = Gravity.BOTTOM }
    val time = cardText(26f, "#EFF1E9", true).apply { letterSpacing = -0.03f }
    val leaves = cardText(12f, "#A9B5A4", false).apply { gravity = Gravity.END }
    stat.addView(time, LinearLayout.LayoutParams(wrap, wrap))
    stat.addView(leaves, LinearLayout.LayoutParams(0, wrap, 1f).apply { bottomMargin = dp(3f) })

    val bar = ImageView(this).apply { scaleType = ImageView.ScaleType.FIT_XY }
    val media = cardText(12.5f, "#CFD6C8", false)

    val open = cardText(13.5f, "#172014", true).apply {
      text = "Open still."
      gravity = Gravity.CENTER
      setPadding(0, dp(10f), 0, dp(10f))
      background = GradientDrawable().apply {
        shape = GradientDrawable.RECTANGLE
        cornerRadius = dp(999f).toFloat()
        setColor(Color.parseColor("#B5C99F"))
      }
      isClickable = true
      setOnClickListener {
        setExpanded(false)
        try {
          packageManager.getLaunchIntentForPackage(packageName)?.let {
            it.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_REORDER_TO_FRONT)
            startActivity(it)
          }
        } catch (_: Exception) {
          // launching from the background can be refused; the card just closes
        }
      }
    }

    card.addView(head, LinearLayout.LayoutParams(fill, wrap))
    card.addView(stat, LinearLayout.LayoutParams(fill, wrap).apply { topMargin = dp(10f) })
    card.addView(bar, LinearLayout.LayoutParams(fill, dp(6f)).apply { topMargin = dp(9f) })
    card.addView(media, LinearLayout.LayoutParams(fill, wrap).apply { topMargin = dp(9f) })
    card.addView(open, LinearLayout.LayoutParams(fill, wrap).apply { topMargin = dp(12f) })

    cardAppView = app
    cardTimeView = time
    cardLeavesView = leaves
    cardBarView = bar
    cardMediaView = media
    return card
  }

  private fun setExpanded(open: Boolean) {
    val card = cardView ?: return
    handler.removeCallbacks(collapseRunnable)
    if (open == expanded) return
    expanded = open
    card.animate().cancel()
    if (open) {
      refreshStatsCard()
      card.alpha = 0f
      card.translationY = -dp(10f).toFloat()
      card.scaleX = 0.94f
      card.scaleY = 0.94f
      card.pivotY = 0f
      card.visibility = View.VISIBLE
      card.post { card.pivotX = card.width / 2f }
      card.animate().alpha(1f).translationY(0f).scaleX(1f).scaleY(1f).setDuration(200L).start()
      handler.postDelayed(collapseRunnable, 6000L)
    } else {
      card.animate().alpha(0f).translationY(-dp(8f).toFloat()).scaleX(0.96f).scaleY(0.96f).setDuration(150L)
        .withEndAction { if (!expanded) card.visibility = View.GONE }.start()
    }
  }

  private fun refreshStatsCard() {
    val sec = StillPrefs.getTodaySeconds(this)
    val h = sec / 3600
    val m = (sec % 3600) / 60
    val left = max(0, 96 - min(96, ((sec / 86400f) * 96f).roundToInt()))
    val pkg = lastFgPackage
    val label = try {
      if (pkg == null) null
      else packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString()
    } catch (_: Exception) { null }
    cardAppView?.text = label ?: "Tracked app"
    cardTimeView?.text = if (h > 0) "${h}h ${m}m" else "${m}m"
    cardLeavesView?.text = "$left / 96 leaves left"
    val reels = StillPrefs.getReelsCount(this)
    val shorts = StillPrefs.getShortsCount(this)
    cardMediaView?.text = if (StillPrefs.isCountMediaEnabled(this)) {
      "$reels reel${if (reels == 1) "" else "s"} · $shorts short${if (shorts == 1) "" else "s"}"
    } else {
      "Reels & Shorts counter off"
    }
    cardBarView?.setImageBitmap(
      WidgetTreeBitmap.renderVitalityBar(left, false, dp(232f), dp(6f), resources.displayMetrics.density)
    )
  }

  private fun showOrUpdateOverlay(textLeft: String, textRight: String, isPulsing: Boolean) {
    // Ordinary app overlays sit below the status bar, so its icons draw over the pill. A window
    // owned by the accessibility service is layered above the status bar, so use it when the
    // service is running and fall back to the app overlay otherwise.
    val a11y = StillAccessibilityService.instance
    val a11yWm = a11y?.getSystemService(Context.WINDOW_SERVICE) as? WindowManager
    val wm = a11yWm ?: windowManager ?: return
    val windowType = when {
      a11yWm != null -> WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY
      Build.VERSION.SDK_INT >= Build.VERSION_CODES.O -> WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
      else -> @Suppress("DEPRECATION") WindowManager.LayoutParams.TYPE_PHONE
    }
    if (a11yWm == null && !Settings.canDrawOverlays(this)) {
      removeOverlay()
      return
    }
    // Host changed (service connected or went away): move the pill to the new window.
    if (overlayAttached && (attachedWm !== wm || attachedType != windowType)) removeOverlay()

    val cal = StillPrefs.getPillCalibration(this)
    val camera = getTopCamera()
    // Only a punch-hole is wrapped; for a notch the pill sits below it with no camera gap.
    // The user can override that call when the device misreports its cutout shape.
    val wrap = when (cal.mode) {
      "wrap" -> camera != null
      "below" -> false
      else -> camera?.punchHole == true
    }
    val cutout = camera?.rect?.takeIf { wrap }
    ensureOverlayCreated(cutout)

    val root = overlayView ?: return
    val pill = pillView ?: return
    if (expanded) refreshStatsCard()
    leftTextView?.text = textLeft
    leftTextView?.setTextColor(
      Color.parseColor(if (isPulsing) "#E3C878" else "#B5C99F")
    )
    rightTextView?.text = textRight

    (pill.background as? GradientDrawable)?.setStroke(
      dp(1.5f),
      Color.parseColor(if (isPulsing) "#FFE8C66A" else "#88B5C99F")
    )

    val desiredSpacerW = max(0, (if (cutout != null) cutout.width() + dp(10f) else dp(8f)) + dp(cal.gapDp.toFloat()))
    // Some devices report a cutout rect as tall as the whole status bar; keep the pill slim.
    val desiredSpacerH = if (cutout != null) min(dp(24f), max(dp(20f), cutout.height() + dp(2f))) else dp(22f)
    val sp = cutoutSpacer
    if (sp != null && (sp.layoutParams.width != desiredSpacerW || sp.layoutParams.height != desiredSpacerH)) {
      sp.layoutParams = LinearLayout.LayoutParams(desiredSpacerW, desiredSpacerH)
    }

    // Both wings get the same width so the pill is mirror-symmetric around the camera dot,
    // whatever the two labels say.
    val spec = View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)
    val lt = leftTextView
    val rt = rightTextView
    var wingW = dp(40f)
    if (lt != null && rt != null) {
      lt.measure(spec, spec)
      rt.measure(spec, spec)
      wingW = max(wingW, max(lt.measuredWidth, rt.measuredWidth))
      for (tv in arrayOf(lt, rt)) {
        if (tv.layoutParams.width != wingW) {
          tv.layoutParams = LinearLayout.LayoutParams(wingW, LinearLayout.LayoutParams.WRAP_CONTENT)
        }
      }
    }
    pill.measure(spec, spec)
    val measuredH = max(dp(26f), pill.measuredHeight)

    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      windowType,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
        WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL or
        WindowManager.LayoutParams.FLAG_WATCH_OUTSIDE_TOUCH or
        WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
        WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
      PixelFormat.TRANSLUCENT
    ).apply {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        fitInsetsTypes = 0
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
        layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
      }
      if (cutout != null) {
        // The pill is mirror-symmetric, so centring the window on the camera centres the pill
        // on it, and the wider stats card stays centred under it too.
        gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        x = cutout.centerX() - screenWidthPx() / 2
        y = cutout.centerY() - measuredH / 2
      } else {
        gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        y = camera?.belowY ?: dp(10f)
      }
      x += dp(cal.offsetXDp.toFloat())
      y = max(0, y + dp(cal.offsetYDp.toFloat()))
    }

    if (!overlayAttached) {
      try {
        wm.addView(root, params)
        overlayAttached = true
        attachedWm = wm
        attachedType = windowType
      } catch (_: Exception) {
        overlayAttached = false
      }
    } else {
      try {
        wm.updateViewLayout(root, params)
      } catch (_: Exception) {
        // The host window is gone (e.g. the accessibility service stopped); re-attach next tick.
        overlayAttached = false
        attachedWm = null
      }
    }
  }

  private fun screenWidthPx(): Int {
    val wm = windowManager
    return if (wm != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
      wm.currentWindowMetrics.bounds.width()
    } else {
      resources.displayMetrics.widthPixels
    }
  }

  private fun removeOverlay() {
    if (expanded) {
      handler.removeCallbacks(collapseRunnable)
      expanded = false
      cardView?.let { it.animate().cancel(); it.visibility = View.GONE }
    }
    if (overlayAttached && overlayView != null) {
      try {
        (attachedWm ?: windowManager)?.removeView(overlayView)
      } catch (_: Exception) {
        // ignore
      }
    }
    overlayAttached = false
    attachedWm = null
  }

  private fun tick() {
    tickCounter++
    val calibrating = isCalibrating
    if (!StillPrefs.isTrackingEnabled(this) && !calibrating) {
      removeOverlay()
      return
    }

    val pm = getSystemService(Context.POWER_SERVICE) as? PowerManager
    if (pm != null && !pm.isInteractive) {
      removeOverlay()
      return
    }

    val connected = StillPrefs.getConnectedPackages(this)
    val now = System.currentTimeMillis()
    val pulsing = now < pulseUntilMs
    val fg = UsageStatsHelper.getForegroundPackage(this)
    val effectiveFg = if (pulsing && activePulsePackage != null && connected.contains(activePulsePackage)) {
      activePulsePackage
    } else {
      if (!pulsing) activePulsePackage = null
      fg
    }
    val isConnectedFg = effectiveFg != null && connected.contains(effectiveFg)
    if (isConnectedFg) lastFgPackage = effectiveFg

    // Refresh today's usage every 5s or while connected app is open
    if (tickCounter % 5 == 1 || isConnectedFg) {
      val usageMap = UsageStatsHelper.getTodayUsageByPackage(this, connected)
      if (usageMap.isNotEmpty()) {
        StillPrefs.setTodaySeconds(this, usageMap.values.sum())
      }
    }

    if (tickCounter % 15 == 0) {
      StillWidgetUpdater.updateAll(this)
    }

    val canOverlay = Settings.canDrawOverlays(this) || StillAccessibilityService.instance != null
    if (canOverlay && (calibrating || (isConnectedFg && StillPrefs.isOverlayEnabled(this)))) {
      val sec = StillPrefs.getTodaySeconds(this)
      val h = sec / 3600
      val m = (sec % 3600) / 60
      val timeStr = if (h > 0) "${h}h ${m}m" else "${m}m ${sec % 60}s"
      val shed = min(96, ((sec / 86400f) * 96f).roundToInt())
      val left = max(0, 96 - shed)
      // Left wing: time today. Right wing: leaves left. A swipe briefly swaps in "+1 reel" / "N reels".
      val leftStr = if (pulsing) pulseLabel else timeStr
      val rightStr = if (pulsing && pulseCountLabel.isNotEmpty()) pulseCountLabel else "$left 🍃"
      showOrUpdateOverlay(leftStr, rightStr, pulsing)
    } else {
      removeOverlay()
    }
  }
}
