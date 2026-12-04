import AppKit

let args = CommandLine.arguments
if args.count != 5 {
  fatalError("Usage: swift assert-crop.swift source.png export.png originX originY")
}

func readPNG(_ path: String) -> NSBitmapImageRep? {
  guard let data = try? Data(contentsOf: URL(fileURLWithPath: path)) else { return nil }
  return NSBitmapImageRep(data: data)
}

guard let source = readPNG(args[1]),
      let export = readPNG(args[2]),
      let originX = Int(args[3]), let originY = Int(args[4]),
      export.pixelsWide == 80, export.pixelsHigh == 60,
      originX >= 0, originX <= source.pixelsWide - export.pixelsWide,
      originY >= 0, originY <= source.pixelsHigh - export.pixelsHigh else {
  fputs("Invalid fixture, crop dimensions, or origin\n", stderr)
  exit(2)
}

func rgba(_ image: NSBitmapImageRep, x: Int, y: Int) -> [Int]? {
  guard let color = image.colorAt(x: x, y: y)?.usingColorSpace(.sRGB) else { return nil }
  return [color.redComponent, color.greenComponent, color.blueComponent, color.alphaComponent].map {
    Int(($0 * 255).rounded())
  }
}

var different = 0
for y in 0..<export.pixelsHigh {
  for x in 0..<export.pixelsWide {
    guard let expected = rgba(source, x: x + originX, y: y + originY),
          let actual = rgba(export, x: x, y: y) else {
      fputs("Unable to read PNG pixels\n", stderr)
      exit(2)
    }
    if expected != actual { different += 1 }
  }
}
print("PNG 80x60 at (\(originX),\(originY)): \(different) differing pixels")
exit(different == 0 ? 0 : 1)
