package unikit.ime

import android.view.inputmethod.BaseInputConnection
import android.widget.EditText
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class UnikitImeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("UnikitIme")

    AsyncFunction("compositionState") { input: EditText -> compositionState(input) }.runOnQueue(Queues.MAIN)
  }

  private fun compositionState(input: EditText): Map<String, Any>? {
    if (!input.isFocused) return null
    val text = input.text ?: return null
    val start = BaseInputConnection.getComposingSpanStart(text)
    val end = if (start < 0) start else BaseInputConnection.getComposingSpanEnd(text)
    return mapOf(
      "composing" to (start >= 0 && end > start),
      "start" to start,
      "end" to end,
      "text" to text.toString()
    )
  }
}
