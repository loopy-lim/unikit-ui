import XCTest

final class TriggerImeUITests: XCTestCase {
  private let app = XCUIApplication(bundleIdentifier: "com.anonymous.unikitexpo")
  private var field: XCUIElement { app.textFields["message"] }
  private var suggestion: XCUIElement { app.buttons["하나"].firstMatch }

  override func setUpWithError() throws {
    continueAfterFailure = false
    app.launch()
    app.open(URL(string: "unikitexpo:///uisdk-cov-trigger")!)
    XCTAssertTrue(field.waitForExistence(timeout: 20))
    field.tap()
    if !app.keys["ㅎ"].waitForExistence(timeout: 2), app.buttons["Next keyboard"].exists {
      app.buttons["Next keyboard"].tap()
    }
    try XCTSkipUnless(app.keys["ㅎ"].waitForExistence(timeout: 5), "Enable the Korean two-set software keyboard")
    field.typeText("/")
    XCTAssertTrue(suggestion.waitForExistence(timeout: 5))
  }

  private func composing(_ key: String, _ value: String) {
    app.keys[key].tap()
    XCTAssertTrue(app.staticTexts["조합: 진행"].firstMatch.waitForExistence(timeout: 3))
    XCTAssertEqual(field.value as? String, value)
    XCTAssertFalse(suggestion.exists)
    XCTAssertFalse(app.buttons["Heading"].exists)
    XCTAssertFalse(app.buttons["Note"].exists)
  }

  private func commit(_ value: String) {
    field.tap()
    XCTAssertTrue(app.staticTexts["조합: 없음"].firstMatch.waitForExistence(timeout: 3))
    XCTAssertEqual(field.value as? String, value)
    XCTAssertTrue(suggestion.waitForExistence(timeout: 3))
  }

  func testCommitAndSelect() {
    composing("ㅎ", "/ㅎ")
    composing("ㅏ", "/하")
    XCTAssertFalse(suggestion.waitForExistence(timeout: 2))
    commit("/하")
    suggestion.tap()
    XCTAssertTrue(app.staticTexts["선택: 하나"].firstMatch.waitForExistence(timeout: 3))
    XCTAssertEqual(field.value as? String, "/하나 ")
  }

  func testContinueSyllable() {
    composing("ㅎ", "/ㅎ")
    composing("ㅏ", "/하")
    composing("ㄴ", "/한")
    composing("ㅏ", "/하나")
    commit("/하나")
  }

  func testDeleteTrailingJamoAndMoveCaret() {
    composing("ㅎ", "/ㅎ")
    composing("ㅏ", "/하")
    composing("ㄴ", "/한")
    composing("ㄱ", "/한ㄱ")
    for value in ["/한", "/하"] {
      deleteKey.tap()
      XCTAssertEqual(field.value as? String, value)
      XCTAssertTrue(app.staticTexts["조합: 진행"].firstMatch.exists)
      XCTAssertFalse(suggestion.exists)
    }
    app.typeKey(XCUIKeyboardKey.leftArrow.rawValue, modifierFlags: [])
    XCTAssertTrue(app.staticTexts["조합: 없음"].firstMatch.waitForExistence(timeout: 3))
  }

  func testCancelAtMiddleCaret() {
    field.typeText("cd")
    app.typeKey(XCUIKeyboardKey.leftArrow.rawValue, modifierFlags: [])
    app.typeKey(XCUIKeyboardKey.leftArrow.rawValue, modifierFlags: [])
    composing("ㅎ", "/ㅎcd")
    composing("ㅏ", "/하cd")
    deleteKey.tap()
    deleteKey.tap()
    XCTAssertTrue(app.staticTexts["조합: 없음"].firstMatch.waitForExistence(timeout: 3))
    XCTAssertEqual(field.value as? String, "/cd")
    XCTAssertFalse(suggestion.exists)
    XCTAssertFalse(app.buttons["Note"].exists)
    field.typeText("n")
    let note = app.buttons["Note"].firstMatch
    XCTAssertTrue(note.waitForExistence(timeout: 3))
    note.tap()
    XCTAssertEqual(field.value as? String, "/Note cd")
  }

  private var deleteKey: XCUIElement {
    app.keyboards.keys.matching(NSPredicate(format: "label IN %@", ["삭제", "delete", "Delete", "지우기"])).firstMatch
  }

  func testCancelAndResumeEnglish() {
    composing("ㅎ", "/ㅎ")
    composing("ㅏ", "/하")
    deleteKey.tap()
    XCTAssertEqual(field.value as? String, "/ㅎ")
    XCTAssertFalse(suggestion.exists)
    deleteKey.tap()
    XCTAssertTrue(app.staticTexts["조합: 없음"].firstMatch.waitForExistence(timeout: 3))
    XCTAssertEqual(field.value as? String, "/")
    XCTAssertFalse(suggestion.exists)
    XCTAssertFalse(app.buttons["Note"].exists)
    field.typeText("n")
    XCTAssertTrue(app.buttons["Note"].firstMatch.waitForExistence(timeout: 3))
  }
}
