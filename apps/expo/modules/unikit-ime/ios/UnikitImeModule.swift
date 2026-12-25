import ExpoModulesCore
import UIKit

public final class UnikitImeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("UnikitIme")

    AsyncFunction("compositionState") { (view: UIView) -> [String: Any]? in
      MainActor.assumeIsolated { Self.compositionState(in: view) }
    }.runOnQueue(.main)
  }

  @MainActor
  private static func compositionState(in view: UIView) -> [String: Any]? {
    guard let input = firstResponder(in: view) as? UITextInput else {
      return nil
    }
    let whole = input.textRange(from: input.beginningOfDocument, to: input.endOfDocument)
    guard let string = whole.flatMap({ input.text(in: $0) }) else {
      return nil
    }
    let marked = input.markedTextRange
    let offset = { (position: UITextPosition) in
      input.offset(from: input.beginningOfDocument, to: position)
    }
    return [
      "composing": marked?.isEmpty == false,
      "start": marked.map { offset($0.start) } ?? -1,
      "end": marked.map { offset($0.end) } ?? -1,
      "text": string
    ]
  }

  @MainActor
  private static func firstResponder(in view: UIView) -> UIView? {
    if view.isFirstResponder {
      return view
    }
    return view.subviews.lazy.compactMap({ firstResponder(in: $0) }).first
  }
}
