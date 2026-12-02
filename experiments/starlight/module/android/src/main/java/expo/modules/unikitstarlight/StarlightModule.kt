package expo.modules.unikitstarlight

import android.content.Context
import android.view.View
import android.widget.Button
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import kotlin.math.roundToInt

internal object SegmentGeometry {
  init { System.loadLibrary("unikit_starlight") }
  external fun compute(width: Int, height: Int, count: Int, gap: Int, rtl: Boolean): IntArray
}

class StarlightModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("UniKitStarlight")
    View(SegmentRow::class) {
      Events("onChoose")
      Prop("labels") { view: SegmentRow, labels: List<String> -> view.setLabels(labels) }
      Prop("reverse") { view: SegmentRow, reverse: Boolean -> view.reverse = reverse }
    }
  }
}

class SegmentRow(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  override val shouldUseAndroidLayout = true
  private val onChoose by EventDispatcher()
  private val gap = (resources.displayMetrics.density * 8).roundToInt()
  private data class Geometry(val width: Int, val height: Int, val count: Int, val rtl: Boolean)
  private var measured: Geometry? = null
  private var bounds = IntArray(0)
  var reverse = false
    set(value) {
      if (field != value) { field = value; requestLayout() }
    }

  fun setLabels(labels: List<String>) {
    require(labels.size <= 16) { "SegmentRow supports at most 16 segments" }
    while (childCount > labels.size) removeViewAt(childCount - 1)
    labels.forEachIndexed { index, label ->
      val button = getChildAt(index) as? Button ?: Button(context).also {
        it.isAllCaps = false
        it.isSingleLine = true
        it.setOnClickListener { onChoose(mapOf("index" to index)) }
        addView(it)
      }
      if (button.text != label) button.text = label
    }
  }

  override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
    val w = MeasureSpec.getSize(widthMeasureSpec)
    val h = MeasureSpec.getSize(heightMeasureSpec)
    val key = Geometry(w, h, childCount, reverse xor (layoutDirection == View.LAYOUT_DIRECTION_RTL))
    if (key != measured) {
      bounds = SegmentGeometry.compute(w, h, childCount, gap, key.rtl)
      measured = key
    }
    for (i in 0 until childCount) {
      val j = i * 4
      getChildAt(i).measure(MeasureSpec.makeMeasureSpec(bounds[j+2] - bounds[j], MeasureSpec.EXACTLY),
        MeasureSpec.makeMeasureSpec(bounds[j+3] - bounds[j+1], MeasureSpec.EXACTLY))
    }
    setMeasuredDimension(w, h)
  }

  override fun onLayout(changed: Boolean, l: Int, t: Int, r: Int, b: Int) {
    for (i in 0 until minOf(childCount, bounds.size / 4)) {
      val j = i * 4
      getChildAt(i).layout(bounds[j], bounds[j+1], bounds[j+2], bounds[j+3])
    }
  }
}
