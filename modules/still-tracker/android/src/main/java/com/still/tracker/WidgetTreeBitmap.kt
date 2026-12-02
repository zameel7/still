package com.still.tracker

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RectF
import android.util.LruCache
import kotlin.math.PI
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * Home-screen widget art, a 1:1 port of the prototype's `renderWidgetTreeSVG` (120 x 132 unit tree).
 *
 * Two layers, both rendered at their exact on-screen pixel size so nothing is ever stretched:
 *  - [renderSoilStrip]: horizontally uniform soil band (moss line, soil, deep soil). It is the only layer
 *    scaled by the layout (sideways, to span the widget edge-to-edge) and is immune to that by design.
 *  - [renderTree]: halo + trunk + canopy + leaves + the soil mound, shown with wrap_content.
 */
object WidgetTreeBitmap {

  class Palette(
    val foliage: IntArray,
    val leaf: Int,
    val gold: Int,
    val bark: Int,
    val barkShade: Int,
    val soil: Int,
    val soilDeep: Int,
    val moss: Int,
    val halo: Int,
    val onSoil: Int,
    val onSoilMuted: Int,
    val ink: Int,
    val muted: Int,
    val accent: Int
  )

  // Prototype `--wt-*` tokens (styles.css) + app ink / muted / accent
  val DARK = Palette(
    foliage = intArrayOf(c("#24432B"), c("#37653C"), c("#5D8F4A"), c("#93BF68")),
    leaf = c("#C1DF93"),
    gold = c("#D8B45E"),
    bark = c("#7D624A"),
    barkShade = c("#4A382C"),
    soil = c("#4F3D30"),
    soilDeep = c("#2C221B"),
    moss = c("#4C7040"),
    halo = Color.argb(23, 170, 206, 148),
    onSoil = c("#EFE6D3"),
    onSoilMuted = Color.argb(179, 239, 230, 211),
    ink = c("#EFF1E9"),
    muted = c("#A9B5A4"),
    accent = c("#B5C99F")
  )

  val LIGHT = Palette(
    foliage = intArrayOf(c("#2F5D35"), c("#4A8442"), c("#74AB57"), c("#A6CF78")),
    leaf = c("#C9E89B"),
    gold = c("#DD9F45"),
    bark = c("#7B5B41"),
    barkShade = c("#553C2B"),
    soil = c("#A27F5E"),
    soilDeep = c("#7C5D45"),
    moss = c("#6D9A4B"),
    halo = Color.argb(128, 214, 230, 186),
    onSoil = c("#FFF7E6"),
    onSoilMuted = Color.argb(214, 255, 247, 230),
    ink = c("#222B20"),
    muted = c("#5C6855"),
    accent = c("#44603B")
  )

  fun palette(isLight: Boolean) = if (isLight) LIGHT else DARK

  private fun c(hex: String) = Color.parseColor(hex)

  const val TREE_UNITS_W = 120f
  const val TREE_UNITS_H = 132f
  private const val CREST_Y = 106f
  private const val MOSS_STROKE = 2.4f
  private const val LEAF_COUNT = 24

  /** Soil strip height in tree units (moss line half-stroke above the crest down to the bottom edge). */
  const val STRIP_UNITS_H = TREE_UNITS_H - CREST_Y + MOSS_STROKE / 2f

  private data class Blob(val cx: Float, val cy: Float, val r: Float, val tone: Int, val minVit: Float)

  private val BLOBS = listOf(
    Blob(39f, 54f, 17f, 0, 0.35f), Blob(81f, 52f, 17f, 0, 0.35f),
    Blob(60f, 38f, 21f, 0, 0.04f), Blob(60f, 56f, 16f, 0, 0.04f),
    Blob(46f, 42f, 15f, 1, 0.20f), Blob(74f, 41f, 15f, 1, 0.20f),
    Blob(60f, 52f, 13f, 1, 0.04f), Blob(31f, 59f, 10f, 1, 0.60f),
    Blob(89f, 58f, 10f, 1, 0.60f), Blob(60f, 27f, 13f, 1, 0.45f),
    Blob(43f, 37f, 9f, 2, 0.20f), Blob(70f, 35f, 10f, 2, 0.20f),
    Blob(57f, 23f, 8f, 2, 0.45f), Blob(56f, 48f, 8f, 2, 0.04f),
    Blob(29f, 56f, 6f, 2, 0.60f), Blob(86f, 54f, 6f, 2, 0.60f),
    Blob(41f, 34f, 4.5f, 3, 0.20f), Blob(68f, 31f, 5f, 3, 0.20f),
    Blob(55f, 45f, 4f, 3, 0.04f)
  )

  private val cache = LruCache<String, Bitmap>(12)

  private fun seeded(index: Int, salt: Int): Float {
    val x = sin((index + 1) * 19.31 + salt * 73.17) * 43758.5453
    return (x - floor(x)).toFloat()
  }

  private fun moundY(x: Float): Float {
    val t = ((x - 60f) / 72f).coerceIn(-1f, 1f)
    return CREST_Y - 7f * (cos(PI.toFloat() * t) + 1f)
  }

  /** Rect path whose bottom corners can be rounded (pre-Android 12 hosts don't clip widget children). */
  private fun cornerClip(w: Float, h: Float, bottomLeft: Float, bottomRight: Float): Path? {
    if (bottomLeft <= 0f && bottomRight <= 0f) return null
    return Path().apply {
      addRoundRect(
        RectF(0f, 0f, w, h),
        floatArrayOf(0f, 0f, 0f, 0f, bottomRight, bottomRight, bottomLeft, bottomLeft),
        Path.Direction.CW
      )
    }
  }

  /**
   * @param pxPerUnit  device pixels per tree unit (the 120-unit tree is `120 * pxPerUnit` px wide)
   * @param unitX0     left edge of the bitmap in tree units (may be negative to include more soil)
   * @param unitX1     right edge of the bitmap in tree units
   */
  fun renderTree(
    leavesLeft: Int,
    totalLeaves: Int,
    isLight: Boolean,
    pxPerUnit: Float,
    unitX0: Float,
    unitX1: Float,
    halo: Boolean,
    clipBottomLeftPx: Float = 0f,
    clipBottomRightPx: Float = 0f
  ): Bitmap {
    val key = "tree|$leavesLeft|$totalLeaves|$isLight|$pxPerUnit|$unitX0|$unitX1|$halo|$clipBottomLeftPx|$clipBottomRightPx"
    cache.get(key)?.let { return it }

    val pal = palette(isLight)
    val widthPx = max(1, ((unitX1 - unitX0) * pxPerUnit).roundToInt())
    val heightPx = max(1, ceil(TREE_UNITS_H * pxPerUnit).toInt())
    val bmp = Bitmap.createBitmap(widthPx, heightPx, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)
    cornerClip(widthPx.toFloat(), heightPx.toFloat(), clipBottomLeftPx, clipBottomRightPx)?.let { canvas.clipPath(it) }
    // Root the art on the bottom edge so soil is flush with the widget.
    canvas.translate(0f, heightPx - TREE_UNITS_H * pxPerUnit)
    canvas.scale(pxPerUnit, pxPerUnit)
    canvas.translate(-unitX0, 0f)

    val vitality = (if (totalLeaves > 0) leavesLeft.toFloat() / totalLeaves.toFloat() else 0f).coerceIn(0f, 1f)
    val kept = if (leavesLeft > 0) max(1, (vitality * LEAF_COUNT).roundToInt()) else 0
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)

    if (halo) {
      paint.color = pal.halo
      canvas.drawCircle(60f, 50f, 48f, paint)
    }

    // Trunk
    val trunk = Path().apply {
      moveTo(52f, 101f)
      cubicTo(56f, 96f, 57f, 88f, 57f, 76f)
      cubicTo(57f, 70f, 54f, 64f, 46.5f, 57.5f)
      lineTo(49f, 55f)
      cubicTo(54f, 59.5f, 57.5f, 63f, 59f, 67f)
      cubicTo(59.5f, 60f, 59.3f, 53f, 59f, 46f)
      lineTo(62.2f, 46f)
      cubicTo(62.2f, 54f, 62.5f, 61f, 62.5f, 66f)
      cubicTo(64f, 62f, 67f, 58f, 72.5f, 53.5f)
      lineTo(75f, 56f)
      cubicTo(68f, 62f, 64.5f, 68f, 64f, 76f)
      cubicTo(64f, 88f, 65f, 96f, 69f, 101f)
      close()
    }
    paint.color = pal.bark
    canvas.drawPath(trunk, paint)

    val trunkShade = Path().apply {
      moveTo(61f, 99f)
      cubicTo(62.3f, 92f, 62.3f, 82f, 62f, 72f)
      cubicTo(62.6f, 66f, 65f, 61f, 69f, 57f)
      lineTo(75f, 56f)
      cubicTo(68f, 62f, 64.5f, 68f, 64f, 76f)
      cubicTo(64f, 88f, 65f, 96f, 69f, 101f)
      close()
    }
    paint.color = pal.barkShade
    paint.alpha = 179
    canvas.drawPath(trunkShade, paint)
    paint.alpha = 255

    // Canopy clumps (thin out as leaves are lost)
    for (b in BLOBS) {
      if (vitality >= b.minVit) {
        paint.color = pal.foliage[b.tone]
        canvas.drawCircle(b.cx, b.cy, b.r, paint)
      }
    }

    // Leaves still on the tree
    val leafPath = Path().apply {
      moveTo(0f, 0f)
      cubicTo(1.6f, -2.3f, 4.6f, -2.3f, 6.4f, 0f)
      cubicTo(4.6f, 2.3f, 1.6f, 2.3f, 0f, 0f)
      close()
    }
    paint.color = pal.leaf
    for (i in 0 until kept) {
      val rot = (seeded(i, 203) * 360f).roundToInt().toFloat()
      val r = sqrt((i + 0.6f) / LEAF_COUNT) * (0.45f + 0.55f * min(1f, vitality + 0.25f))
      val th = i * 2.39996f + 0.7f
      canvas.save()
      canvas.translate(60f + cos(th) * r * 30f, 41f + sin(th) * r * 21f)
      canvas.rotate(rot)
      canvas.drawPath(leafPath, paint)
      canvas.restore()
    }

    // Soil: flat strip that swells into a mound under the trunk
    val xa = unitX0 - 4f
    val xb = unitX1 + 4f
    fun crest(dy: Float, closed: Boolean): Path {
      val p = Path()
      p.moveTo(xa, CREST_Y + dy)
      var x = -12f
      while (x <= 132f) {
        p.lineTo(x, moundY(x) + dy)
        x += 6f
      }
      p.lineTo(xb, CREST_Y + dy)
      if (closed) {
        p.lineTo(xb, TREE_UNITS_H + 8f)
        p.lineTo(xa, TREE_UNITS_H + 8f)
        p.close()
      }
      return p
    }

    paint.style = Paint.Style.FILL
    paint.color = pal.soil
    canvas.drawPath(crest(0f, true), paint)
    paint.color = pal.soilDeep
    canvas.drawPath(crest(7f, true), paint)

    paint.style = Paint.Style.STROKE
    paint.strokeWidth = MOSS_STROKE
    paint.strokeCap = Paint.Cap.ROUND
    paint.strokeJoin = Paint.Join.ROUND
    paint.color = pal.moss
    canvas.drawPath(crest(0f, false), paint)

    // Shed leaves resting on the soil
    val dryLeaf = Path().apply {
      moveTo(0f, 0f)
      cubicTo(1.6f, -1.8f, 4.6f, -1.8f, 6.4f, 0f)
      cubicTo(4.6f, 1.8f, 1.6f, 1.8f, 0f, 0f)
      close()
    }
    paint.style = Paint.Style.FILL
    paint.color = pal.gold
    for (i in kept until LEAF_COUNT) {
      val rot = ((seeded(i, 203) * 360f).roundToInt() % 50) - 25f
      val x = 8f + seeded(i, 201) * 98f
      val y = moundY(x) + 2.2f + seeded(i, 202) * 4.2f
      canvas.save()
      canvas.translate(x, y)
      canvas.rotate(rot)
      canvas.drawPath(dryLeaf, paint)
      canvas.restore()
    }

    cache.put(key, bmp)
    return bmp
  }

  /** Flat part of the soil (same bands as the tree bitmap), stretched edge-to-edge by the layout. */
  fun renderSoilStrip(
    isLight: Boolean,
    pxPerUnit: Float,
    widthPx: Int,
    clipBottomRadiusPx: Float = 0f
  ): Bitmap {
    val key = "soil|$isLight|$pxPerUnit|$widthPx|$clipBottomRadiusPx"
    cache.get(key)?.let { return it }

    val pal = palette(isLight)
    val w = max(8, widthPx)
    // Same pixel rows as the tree bitmap so the two layers meet without a seam.
    val treeH = ceil(TREE_UNITS_H * pxPerUnit).toInt()
    val top = floor((CREST_Y - MOSS_STROKE / 2f) * pxPerUnit + (treeH - TREE_UNITS_H * pxPerUnit)).toInt()
    val h = max(1, treeH - top)
    val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)
    cornerClip(w.toFloat(), h.toFloat(), clipBottomRadiusPx, clipBottomRadiusPx)?.let { canvas.clipPath(it) }
    canvas.translate(0f, (treeH - TREE_UNITS_H * pxPerUnit) - top)
    canvas.scale(pxPerUnit, pxPerUnit)

    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    val wu = w / pxPerUnit + 2f
    paint.color = pal.soil
    canvas.drawRect(-1f, CREST_Y, wu, TREE_UNITS_H + 8f, paint)
    paint.color = pal.soilDeep
    canvas.drawRect(-1f, CREST_Y + 7f, wu, TREE_UNITS_H + 8f, paint)
    paint.color = pal.moss
    canvas.drawRect(-1f, CREST_Y - MOSS_STROKE / 2f, wu, CREST_Y + MOSS_STROKE / 2f, paint)

    cache.put(key, bmp)
    return bmp
  }

  /** 24-segment vitality bar: accent = leaves alive, translucent gold = leaves shed. */
  fun renderVitalityBar(leavesLeft: Int, isLight: Boolean, widthPx: Int, heightPx: Int, density: Float): Bitmap {
    val key = "vit|$leavesLeft|$isLight|$widthPx|$heightPx"
    cache.get(key)?.let { return it }

    val pal = palette(isLight)
    val w = max(48, widthPx)
    val h = max(2, heightPx)
    val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)
    val segs = 24
    val alive = (leavesLeft / 4f).roundToInt().coerceIn(0, segs)
    val gap = 2f * density
    val radius = 2f * density
    val segW = (w - gap * (segs - 1)) / segs.toFloat()
    val shed = Color.argb(117, Color.red(pal.gold), Color.green(pal.gold), Color.blue(pal.gold))
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    for (i in 0 until segs) {
      paint.color = if (i < alive) pal.accent else shed
      val left = i * (segW + gap)
      canvas.drawRoundRect(RectF(left, 0f, left + segW, h.toFloat()), radius, radius, paint)
    }

    cache.put(key, bmp)
    return bmp
  }
}
