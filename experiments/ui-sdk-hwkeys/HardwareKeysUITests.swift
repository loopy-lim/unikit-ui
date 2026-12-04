import XCTest

final class HardwareKeysUITests: XCTestCase {
  private let app = XCUIApplication(bundleIdentifier: "com.anonymous.unikitexpo")

  override func setUpWithError() throws {
    continueAfterFailure = false
    app.launch()
    let link = app.descendants(matching: .any)["ui-sdk 하드웨어 키 화면 열기"].firstMatch
    reveal(link, maxSwipes: 16)
    link.tap()
    XCTAssertTrue(app.staticTexts["하드웨어 키 → 커널 직결"].waitForExistence(timeout: 10))
    XCTAssertTrue(app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", "value «a» · stop «a»")).firstMatch.waitForExistence(timeout: 10))
  }

  func testTabArrowFocusAndSpaceSelection() {
    let tabs = app.descendants(matching: .any)["하드웨어 탭 목록"].firstMatch
    XCTAssertTrue(tabs.waitForExistence(timeout: 5))
    tabs.coordinate(withNormalizedOffset: CGVector(dx: 0.125, dy: 0.5)).tap()
    settle()
    app.typeKey(XCUIKeyboardKey.rightArrow.rawValue, modifierFlags: [])
    assertText(matching: "value «a» · stop «(a|b)» · 포커스 b")
    app.typeKey(XCUIKeyboardKey.space.rawValue, modifierFlags: [])
    assertText(prefix: "value «b» · stop «b» · 포커스 b")
  }

  func testRadioArrowSelectsTheNextItem() {
    let radio = app.descendants(matching: .any)["하드웨어 라디오 목록"].firstMatch
    reveal(radio)
    radio.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.16)).tap()
    settle()
    app.typeKey(XCUIKeyboardKey.rightArrow.rawValue, modifierFlags: [])
    assertText(prefix: "value «b» · stop «b» · 포커스 b")
  }

  func testSliderArrowSteps() {
    let slider = app.descendants(matching: .any)["하드웨어 슬라이더 트랙"].firstMatch
    reveal(slider)
    slider.tap()
    settle()
    app.typeKey(XCUIKeyboardKey.rightArrow.rawValue, modifierFlags: [])
    assertText(prefix: "value «51» · ↓ArrowRight")
    app.typeKey(XCUIKeyboardKey.upArrow.rawValue, modifierFlags: [])
    assertText(prefix: "value «52» · ↓ArrowUp")
    app.typeKey(XCUIKeyboardKey.leftArrow.rawValue, modifierFlags: [])
    assertText(prefix: "value «51» · ↓ArrowLeft")
    app.typeKey(XCUIKeyboardKey.downArrow.rawValue, modifierFlags: [])
    assertText(prefix: "value «50» · ↓ArrowDown")
  }

  func testDialogSpaceOpensAndShiftTabStaysInside() {
    let trigger = element("하드웨어 다이얼로그 열기")
    reveal(trigger)
    trigger.tap()
    app.typeKey(XCUIKeyboardKey.space.rawValue, modifierFlags: [])
    let title = app.staticTexts["모달 제목(title 슬롯)"]
    XCTAssertTrue(title.waitForExistence(timeout: 5))
    app.typeKey(XCUIKeyboardKey.tab.rawValue, modifierFlags: .shift)
    XCTAssertTrue(title.waitForExistence(timeout: 2))
    assertText(prefix: "dialog ↓Tab")
    element("다이얼로그 닫기").tap()
    assertText(prefix: "open false")
  }

  private func settle() {
    Thread.sleep(forTimeInterval: 1.5)
  }

  private func element(_ name: String) -> XCUIElement {
    app.descendants(matching: .any).matching(NSPredicate(format: "label == %@ OR identifier == %@", name, name)).firstMatch
  }

  private func assertText(prefix: String, file: StaticString = #filePath, line: UInt = #line) {
    let text = app.staticTexts.matching(NSPredicate(format: "label BEGINSWITH %@", prefix)).firstMatch
    assertVisible(text, prefix, file: file, line: line)
  }

  private func assertText(matching pattern: String, file: StaticString = #filePath, line: UInt = #line) {
    let text = app.staticTexts.matching(NSPredicate(format: "label MATCHES %@", "^" + pattern + ".*")).firstMatch
    assertVisible(text, pattern, file: file, line: line)
  }

  private func assertVisible(_ text: XCUIElement, _ expected: String, file: StaticString, line: UInt) {
    guard text.waitForExistence(timeout: 5) else {
      let attachment = XCTAttachment(screenshot: app.screenshot())
      attachment.lifetime = .keepAlways
      add(attachment)
      let shown = app.staticTexts.allElementsBoundByIndex.prefix(30).map(\.label).filter { !$0.isEmpty }.joined(separator: " | ")
      XCTFail("\(expected) — shown: \(shown)", file: file, line: line)
      return
    }
  }

  private func reveal(_ element: XCUIElement, maxSwipes: Int = 5, file: StaticString = #filePath, line: UInt = #line) {
    for _ in 0..<maxSwipes {
      if element.isHittable { break }
      app.swipeUp()
    }
    XCTAssertTrue(element.isHittable, file: file, line: line)
  }
}
