// swift-tools-version: 5.8
import PackageDescription

let package = Package(
    name: "DrummingCore",
    platforms: [.iOS(.v16), .macOS(.v12)],
    products: [.library(name: "DrummingCore", targets: ["DrummingCore"])],
    targets: [
        .target(name: "DrummingCore"),
        .testTarget(name: "DrummingCoreTests", dependencies: ["DrummingCore"])
    ]
)
