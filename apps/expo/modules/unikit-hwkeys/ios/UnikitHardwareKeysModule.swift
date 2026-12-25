import ExpoModulesCore
import UIKit

public final class UnikitHardwareKeysModule: Module {
  public func definition() -> ModuleDefinition {
    Name("UnikitHardwareKeys")

    View(HardwareKeyHostView.self) {
      Events("onHardwareKeyDown", "onHardwareKeyUp", "onHardwareFocus", "onHardwareBlur")

      Prop("capturedKeys") { (view: HardwareKeyHostView, keys: [String]) in
        view.capturedKeys = Set(keys)
      }

      Prop("captureShiftTab") { (view: HardwareKeyHostView, capture: Bool?) in
        view.captureShiftTab = capture ?? true
      }

      Prop("autoFocus") { (view: HardwareKeyHostView, autoFocus: Bool?) in
        view.autoFocus = autoFocus == true
      }
    }
  }
}

final class HardwareKeyHostView: ExpoView, UIGestureRecognizerDelegate {
  let onHardwareKeyDown = EventDispatcher()
  let onHardwareKeyUp = EventDispatcher()
  let onHardwareFocus = EventDispatcher()
  let onHardwareBlur = EventDispatcher()

  var capturedKeys: Set<String> = []
  var captureShiftTab = true
  var autoFocus = false {
    didSet {
      if autoFocus && !oldValue { requestInitialFocus() }
    }
  }
  private var capturedPresses: Set<UIPress> = []

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    let tap = UITapGestureRecognizer(target: self, action: #selector(focusFromTap))
    tap.cancelsTouchesInView = false
    tap.delegate = self
    addGestureRecognizer(tap)
  }

  override var canBecomeFirstResponder: Bool { window != nil }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    if window == nil {
      _ = resignFirstResponder()
    } else if autoFocus {
      requestInitialFocus()
    }
  }

  override func becomeFirstResponder() -> Bool {
    let wasFocused = isFirstResponder
    let focused = super.becomeFirstResponder()
    if focused && !wasFocused { onHardwareFocus() }
    return focused
  }

  override func resignFirstResponder() -> Bool {
    let wasFocused = isFirstResponder
    let resigned = super.resignFirstResponder()
    if resigned && wasFocused {
      finishPresses(capturedPresses)
      onHardwareBlur()
    }
    return resigned
  }

  private func requestInitialFocus() {
    DispatchQueue.main.async { [weak self] in
      guard let self, self.autoFocus, self.window != nil else { return }
      _ = self.becomeFirstResponder()
    }
  }

  @objc private func focusFromTap() {
    _ = becomeFirstResponder()
  }

  func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
    var view = touch.view
    while let candidate = view, candidate !== self {
      if candidate is UITextInput || candidate is HardwareKeyHostView { return false }
      view = candidate.superview
    }
    return true
  }

  func gestureRecognizer(
    _ gestureRecognizer: UIGestureRecognizer,
    shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer
  ) -> Bool { true }

  override func pressesBegan(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
    var unhandled = presses
    for press in presses {
      guard isFirstResponder, let key = press.key, let name = Self.keyName(key.keyCode),
            capturedKeys.contains(name),
            key.modifierFlags.intersection([.command, .control, .alternate]).isEmpty,
            captureShiftTab || key.keyCode != .keyboardTab || !key.modifierFlags.contains(.shift) else { continue }
      capturedPresses.insert(press)
      unhandled.remove(press)
      onHardwareKeyDown(Self.payload(key, name: name))
    }
    if !unhandled.isEmpty { super.pressesBegan(unhandled, with: event) }
  }

  override func pressesChanged(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
    let unhandled = presses.subtracting(capturedPresses)
    if !unhandled.isEmpty { super.pressesChanged(unhandled, with: event) }
  }

  override func pressesEnded(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
    let unhandled = finishPresses(presses)
    if !unhandled.isEmpty { super.pressesEnded(unhandled, with: event) }
  }

  override func pressesCancelled(_ presses: Set<UIPress>, with event: UIPressesEvent?) {
    let unhandled = finishPresses(presses)
    if !unhandled.isEmpty { super.pressesCancelled(unhandled, with: event) }
  }

  @discardableResult
  private func finishPresses(_ presses: Set<UIPress>) -> Set<UIPress> {
    var unhandled = presses
    for press in presses where capturedPresses.remove(press) != nil {
      unhandled.remove(press)
      if let key = press.key, let name = Self.keyName(key.keyCode) {
        onHardwareKeyUp(Self.payload(key, name: name))
      }
    }
    return unhandled
  }

  static func keyName(_ code: UIKeyboardHIDUsage) -> String? {
    switch code {
    case .keyboardLeftArrow: "ArrowLeft"
    case .keyboardRightArrow: "ArrowRight"
    case .keyboardUpArrow: "ArrowUp"
    case .keyboardDownArrow: "ArrowDown"
    case .keyboardReturnOrEnter, .keypadEnter: "Enter"
    case .keyboardSpacebar: " "
    case .keyboardTab: "Tab"
    case .keyboardEscape: "Escape"
    case .keyboardHome: "Home"
    case .keyboardEnd: "End"
    default: nil
    }
  }

  private static func payload(_ key: UIKey, name: String) -> [String: Any] {
    let flags = key.modifierFlags
    return [
      "key": name,
      "ctrlKey": flags.contains(.control),
      "altKey": flags.contains(.alternate),
      "metaKey": flags.contains(.command),
      "shiftKey": flags.contains(.shift),
    ]
  }
}
