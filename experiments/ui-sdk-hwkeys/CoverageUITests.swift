import XCTest

final class CoverageUITests: XCTestCase {
  private let app = XCUIApplication(bundleIdentifier: "com.anonymous.unikitexpo")

  override func setUpWithError() throws {
    continueAfterFailure = false
  }

  func testTriggerMenuReplacesTextAtTheHardwareCaret() {
    open("uisdk-cov-trigger")
    let field = app.textFields["message"]
    XCTAssertTrue(field.waitForExistence(timeout: 15))
    field.tap()
    field.typeText("ab cd")
    app.typeKey(XCUIKeyboardKey.leftArrow.rawValue, modifierFlags: [])
    app.typeKey(XCUIKeyboardKey.leftArrow.rawValue, modifierFlags: [])
    field.typeText("/n")
    let note = app.buttons["Note"]
    XCTAssertTrue(note.waitForExistence(timeout: 8), String(describing: field.value))
    note.tap()
    XCTAssertTrue(app.staticTexts["선택: note"].waitForExistence(timeout: 5))
    XCTAssertEqual(field.value as? String, "ab /Note cd")
  }

  func testTimelineAndToolbarMoveWithTab() {
    open("uisdk-cov-focus")
    let draft = app.buttons["draft"]
    XCTAssertTrue(draft.waitForExistence(timeout: 15))
    draft.tap()
    XCTAssertTrue(app.staticTexts["Timeline stop: draft"].waitForExistence(timeout: 5))
    app.typeKey(XCUIKeyboardKey.tab.rawValue, modifierFlags: [])
    XCTAssertTrue(app.staticTexts["Timeline stop: review"].waitForExistence(timeout: 5))
    app.typeKey(XCUIKeyboardKey.tab.rawValue, modifierFlags: .shift)
    XCTAssertTrue(app.staticTexts["Timeline stop: draft"].waitForExistence(timeout: 5))
    app.typeKey(XCUIKeyboardKey.tab.rawValue, modifierFlags: .shift)
    XCTAssertTrue(app.staticTexts["Timeline stop: draft"].exists)
    draft.tap()
    app.typeKey(XCUIKeyboardKey.tab.rawValue, modifierFlags: [])
    app.typeKey(XCUIKeyboardKey.tab.rawValue, modifierFlags: [])
    XCTAssertTrue(app.staticTexts["Toolbar stop: bold"].waitForExistence(timeout: 5))
    app.typeKey(XCUIKeyboardKey.tab.rawValue, modifierFlags: [])
    XCTAssertTrue(app.staticTexts["Toolbar stop: query"].waitForExistence(timeout: 5), app.debugDescription)
    app.typeText("tool")
    XCTAssertTrue(app.staticTexts["찾기: tool"].waitForExistence(timeout: 5))
  }

  private func open(_ route: String) {
    app.launch()
    app.open(URL(string: "unikitexpo:///\(route)")!)
  }
}
