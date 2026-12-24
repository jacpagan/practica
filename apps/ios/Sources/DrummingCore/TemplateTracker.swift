import Foundation

/// Conventional grayscale template matching baseline. It can follow the wrong object.
/// Coordinates are inferred image positions, never calibrated physical height or strike times.
public struct TemplateTracker {
    private var template: [UInt8]?
    private var center: (x: Int, y: Int)?
    private let radius = 3
    private var sourceSize = (width: 0, height: 0)
    public init() {}
    public mutating func reset() { template = nil; center = nil }
    public mutating func seed(x: Double, y: Double, pixels: [UInt8], width: Int, height: Int) -> Bool {
        reset()
        guard x.isFinite, y.isFinite, (0...1).contains(x), (0...1).contains(y),
              pixels.count == width * height, width > 6, height > 6 else { return false }
        let cx = Int(x * Double(width - 1)), cy = Int(y * Double(height - 1))
        guard cx >= radius, cy >= radius, cx < width - radius, cy < height - radius else { return false }
        var patch = [UInt8]()
        for dy in -radius...radius { for dx in -radius...radius { patch.append(pixels[(cy + dy) * width + cx + dx]) } }
        let mean = patch.map(Double.init).reduce(0, +) / Double(patch.count)
        let variance = patch.map { pow(Double($0) - mean, 2) }.reduce(0, +) / Double(patch.count)
        guard variance >= 100 else { return false } // Flat patches cannot identify a tip.
        template = patch; center = (cx, cy); sourceSize = (width, height)
        return true
    }
    public struct Match {
        public let x: Double, y: Double, similarity: Double
    }
    public mutating func track(pixels: [UInt8], width: Int, height: Int) -> Match? {
        guard let template = template, let center = center, pixels.count == width * height,
              width > 6, height > 6, sourceSize.width == width, sourceSize.height == height else { reset(); return nil }
        var scored = [(error: Double, x: Int, y: Int)]()
        for cy in max(radius, center.y - 20)...min(height - radius - 1, center.y + 20) {
            for cx in max(radius, center.x - 20)...min(width - radius - 1, center.x + 20) {
                var error = 0.0, index = 0
                for dy in -radius...radius { for dx in -radius...radius {
                    error += abs(Double(pixels[(cy + dy) * width + cx + dx]) - Double(template[index]))
                    index += 1
                } }
                scored.append((error / Double(template.count), cx, cy))
            }
        }
        guard let best = scored.min(by: { $0.error < $1.error }), best.error < 35 else {
            reset(); return nil
        }
        // Distinct alternative peaks suggest identity ambiguity. Fail closed rather than interpolate.
        let runner = scored.filter { abs($0.x - best.x) > 4 || abs($0.y - best.y) > 4 }.map(\.error).min()
        guard runner.map({ $0 - best.error >= 8 }) ?? false else { reset(); return nil }
        self.center = (best.x, best.y)
        return Match(x: Double(best.x) / Double(width - 1), y: Double(best.y) / Double(height - 1),
                     similarity: max(0, 1 - best.error / 255))
    }
}
