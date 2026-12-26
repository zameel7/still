import ExpoModulesCore

public class StillScreenTimeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("StillScreenTime")

    AsyncFunction("getSnapshot") { () async throws -> [String: Any] in
      var snapshot = try ScreenTimeController.snapshot()
      snapshot["notifications"] = await ScreenTimeController.notificationsOn()
      return snapshot
    }

    AsyncFunction("requestAuthorization") { () async throws -> String in
      try await ScreenTimeController.requestAuthorization()
      return ScreenTimeController.authorizationStatus()
    }

    /// Resolves true when the user saved a selection, false when they cancelled.
    AsyncFunction("presentAppPicker") { (promise: Promise) in
      guard let presenter = self.appContext?.utilities?.currentViewController() else {
        promise.reject("ERR_NO_VIEW_CONTROLLER", "No view controller to present from")
        return
      }
      // runOnQueue(.main) guarantees the main thread, which the compiler cannot see.
      MainActor.assumeIsolated {
        ScreenTimeController.presentPicker(from: presenter) { result in
          switch result {
          case .success(let saved): promise.resolve(saved)
          case .failure(let error): promise.reject(error)
          }
        }
      }
    }.runOnQueue(.main)

    AsyncFunction("startMonitoring") { (minutesPerLeaf: Int, leafCount: Int, includePast: Bool) throws in
      try ScreenTimeController.startMonitoring(
        minutesPerLeaf: minutesPerLeaf, leafCount: leafCount, includePast: includePast)
    }

    AsyncFunction("stopMonitoring") {
      ScreenTimeController.stopMonitoring()
    }

    /// Resolves whether notifications ended up on.
    AsyncFunction("setNotifications") { (enabled: Bool) async throws -> Bool in
      try await ScreenTimeController.setNotifications(enabled)
    }

    AsyncFunction("setLive") { (enabled: Bool) async throws in
      try await ScreenTimeController.setLive(enabled)
    }

    AsyncFunction("refreshSurfaces") { () async throws in
      try await ScreenTimeController.refreshSurfaces()
    }
  }
}
