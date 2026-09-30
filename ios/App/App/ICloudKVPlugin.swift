import Foundation
import Capacitor

// Sincronização iCloud via NSUbiquitousKeyValueStore (key-value store, máx 1MB).
// A app guarda um snapshot dos dados; o iCloud propaga entre iPhone/iPad.
@objc(ICloudKVPlugin)
public class ICloudKVPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ICloudKVPlugin"
    public let jsName = "ICloudKV"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "remove", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "synchronize", returnType: CAPPluginReturnPromise)
    ]

    public override func load() {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(kvStoreDidChange(_:)),
            name: NSUbiquitousKeyValueStore.didChangeExternallyNotification,
            object: NSUbiquitousKeyValueStore.default
        )
        NSUbiquitousKeyValueStore.default.synchronize()
    }

    @objc private func kvStoreDidChange(_ notification: Notification) {
        var reason = -1
        var keys: [String] = []
        if let userInfo = notification.userInfo {
            reason = userInfo[NSUbiquitousKeyValueStoreChangeReasonKey] as? Int ?? -1
            keys = userInfo[NSUbiquitousKeyValueStoreChangedKeysKey] as? [String] ?? []
        }
        notifyListeners("icloudChanged", data: ["reason": reason, "keys": keys])
    }

    @objc func set(_ call: CAPPluginCall) {
        guard let key = call.getString("key") else { call.reject("key obrigatória"); return }
        let value = call.getString("value") ?? ""
        // Limite do iCloud KV: 1MB por valor / 1MB total
        if value.utf8.count > 1_000_000 {
            call.reject("valor excede 1MB")
            return
        }
        let store = NSUbiquitousKeyValueStore.default
        store.set(value, forKey: key)
        let ok = store.synchronize()
        call.resolve(["success": ok])
    }

    @objc func get(_ call: CAPPluginCall) {
        guard let key = call.getString("key") else { call.reject("key obrigatória"); return }
        let value = NSUbiquitousKeyValueStore.default.string(forKey: key)
        call.resolve(["value": value ?? NSNull()])
    }

    @objc func remove(_ call: CAPPluginCall) {
        guard let key = call.getString("key") else { call.reject("key obrigatória"); return }
        NSUbiquitousKeyValueStore.default.removeObject(forKey: key)
        NSUbiquitousKeyValueStore.default.synchronize()
        call.resolve(["success": true])
    }

    @objc func synchronize(_ call: CAPPluginCall) {
        let ok = NSUbiquitousKeyValueStore.default.synchronize()
        call.resolve(["success": ok])
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }
}
