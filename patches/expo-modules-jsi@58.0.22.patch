diff --git a/apple/Sources/ExpoModulesJSI/Runtime/Values/JavaScriptObject.swift b/apple/Sources/ExpoModulesJSI/Runtime/Values/JavaScriptObject.swift
index de76b9762d8f3cdd05a68fca7a01e8f1b0af973f..29d721f67079cb1a23dc40d6366352a26b153b44 100644
--- a/apple/Sources/ExpoModulesJSI/Runtime/Values/JavaScriptObject.swift
+++ b/apple/Sources/ExpoModulesJSI/Runtime/Values/JavaScriptObject.swift
@@ -935,6 +935,7 @@ private func withEncodedValue(
   try withUnsafeTemporaryAllocation(of: facebook.jsi.Value.self, capacity: 1) { buffer in
     // The isolated closure below runs synchronously on this thread.
     nonisolated(unsafe) let slot = buffer.baseAddress!
+    let slotAddress = UInt(bitPattern: slot)
     expo.emplaceUndefined(slot)
     defer {
       expo.destroyValues(slot, 1)
@@ -943,7 +944,7 @@ private func withEncodedValue(
     // a retain.
     try runtime._withUnsafeGuaranteedRef { runtime in
       try JavaScriptActor.assumeIsolated {
-        try encode(JavaScriptValue.Slot(slot), runtime)
+        try encode(JavaScriptValue.Slot(UnsafeMutablePointer<facebook.jsi.Value>(bitPattern: slotAddress)!), runtime)
       }
     }
     body(slot.pointee)
