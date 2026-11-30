import Foundation
import Capacitor
import CoreBluetooth

/// Bluetooth Low Energy link between two devices, no internet or Wi-Fi needed.
///
/// One device "hosts" (peripheral: GATT service + advertising), the other "joins"
/// (central: scans and connects). Host -> joiner messages are notifications on TX,
/// joiner -> host messages are writes on RX. Messages are UTF-8 strings split into
/// chunks that fit the link; the first byte of every chunk is 1 for the last chunk
/// of a message and 0 otherwise. The Android plugin speaks the same protocol, so
/// iOS and Android devices can play together.
@objc(NearbyLinkPlugin)
public class NearbyLinkPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NearbyLinkPlugin"
    public let jsName = "NearbyLink"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "getState", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startHosting", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startScan", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stopScan", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "connect", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "send", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "disconnect", returnType: CAPPluginReturnPromise)
    ]

    static let serviceUUID = CBUUID(string: "6E1D0001-7B3A-4C55-9F0B-5A1B2C3D4E5F")
    static let txUUID = CBUUID(string: "6E1D0002-7B3A-4C55-9F0B-5A1B2C3D4E5F")
    static let rxUUID = CBUUID(string: "6E1D0003-7B3A-4C55-9F0B-5A1B2C3D4E5F")
    static let maxQueuedChunks = 400

    // Everything runs on the main queue, so no locking is needed.
    fileprivate var peripheralManager: CBPeripheralManager?
    fileprivate var centralManager: CBCentralManager?
    fileprivate var pendingPeripheral: [(CAPPluginCall, () -> Void)] = []
    fileprivate var pendingCentral: [(CAPPluginCall, () -> Void)] = []
    private var peripheralDelegate: PeripheralSide?
    private var centralDelegate: CentralSide?

    fileprivate var role: String?
    fileprivate var connected = false
    fileprivate var chunkSize = 19

    // Host
    fileprivate var txChar: CBMutableCharacteristic?
    fileprivate var subscriber: CBCentral?
    fileprivate var hostName = "iPad"
    fileprivate var serviceAdded = false

    // Join
    fileprivate var scanning = false
    fileprivate var found: [UUID: CBPeripheral] = [:]
    fileprivate var lastFoundEmit: [UUID: Date] = [:]
    fileprivate var peripheral: CBPeripheral?
    fileprivate var remoteRx: CBCharacteristic?
    fileprivate var connectTimer: DispatchWorkItem?

    // Sending / receiving
    fileprivate var outQueue: [Data] = []
    fileprivate var inBuf = Data()

    // MARK: - JS API

    @objc func getState(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let state = self.peripheralManager?.state ?? self.centralManager?.state
            let enabled: Any = state.map { s -> Any in s == .poweredOn } ?? NSNull()
            call.resolve([
                "available": state != .unsupported,
                "enabled": enabled,
                "permission": self.permissionString(),
                "role": nullable(self.role),
                "connected": self.connected,
                "mtu": self.chunkSize + 4,
                "platform": "ios"
            ])
        }
    }

    @objc func startHosting(_ call: CAPPluginCall) {
        let name = call.getString("name") ?? ""
        DispatchQueue.main.async {
            self.stopAll()
            self.role = "host"
            self.hostName = String((name.isEmpty ? "iPad" : name).prefix(20))
            self.withPeripheral(call) {
                guard let pm = self.peripheralManager else { return }
                pm.removeAllServices()
                self.serviceAdded = false
                let tx = CBMutableCharacteristic(type: Self.txUUID, properties: [.notify, .read],
                                                 value: nil, permissions: [.readable])
                let rx = CBMutableCharacteristic(type: Self.rxUUID, properties: [.writeWithoutResponse, .write],
                                                 value: nil, permissions: [.writeable])
                let service = CBMutableService(type: Self.serviceUUID, primary: true)
                service.characteristics = [tx, rx]
                self.txChar = tx
                // Advertising starts in didAdd.
                pm.add(service)
                call.resolve()
            }
        }
    }

    @objc func startScan(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.stopAll()
            self.role = "join"
            self.withCentral(call) {
                guard let cm = self.centralManager else { return }
                self.found.removeAll()
                self.lastFoundEmit.removeAll()
                cm.scanForPeripherals(withServices: [Self.serviceUUID],
                                      options: [CBCentralManagerScanOptionAllowDuplicatesKey: true])
                self.scanning = true
                self.debugLog("leter etter verter")
                call.resolve()
            }
        }
    }

    @objc func stopScan(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.stopScanInternal()
            call.resolve()
        }
    }

    @objc func connect(_ call: CAPPluginCall) {
        guard let idString = call.getString("id"), let id = UUID(uuidString: idString) else {
            call.reject("Mangler id")
            return
        }
        DispatchQueue.main.async {
            self.withCentral(call) {
                guard let cm = self.centralManager else { return }
                self.stopScanInternal()
                self.closePeripheral()
                self.role = "join"
                guard let p = self.found[id] ?? cm.retrievePeripherals(withIdentifiers: [id]).first else {
                    call.reject("Fant ikke enheten", "NOT_FOUND")
                    return
                }
                self.peripheral = p
                p.delegate = self.centralDelegate
                self.debugLog("kobler til")
                cm.connect(p, options: nil)
                let timer = DispatchWorkItem { [weak self] in
                    guard let self = self, !self.connected else { return }
                    self.debugLog("tidsavbrudd ved tilkobling")
                    self.closePeripheral()
                    self.emitDisconnected("timeout")
                }
                self.connectTimer = timer
                DispatchQueue.main.asyncAfter(deadline: .now() + 15, execute: timer)
                call.resolve()
            }
        }
    }

    @objc func send(_ call: CAPPluginCall) {
        guard let text = call.getString("data") else {
            call.reject("Mangler data")
            return
        }
        DispatchQueue.main.async {
            guard self.connected else {
                call.resolve(["sent": false])
                return
            }
            let bytes = Data(text.utf8)
            let size = max(1, self.chunkSize)
            let count = max(1, (bytes.count + size - 1) / size)
            if self.outQueue.count + count > Self.maxQueuedChunks {
                call.resolve(["sent": false, "queueFull": true])
                return
            }
            if bytes.isEmpty {
                self.outQueue.append(Data([1]))
            }
            var start = 0
            while start < bytes.count {
                let end = min(bytes.count, start + size)
                var chunk = Data([end == bytes.count ? 1 : 0])
                chunk.append(bytes.subdata(in: start..<end))
                self.outQueue.append(chunk)
                start = end
            }
            self.pump()
            call.resolve(["sent": true, "queued": self.outQueue.count])
        }
    }

    @objc func disconnect(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let was = self.connected
            self.stopAll()
            if was { self.emitDisconnected("local") }
            call.resolve()
        }
    }

    // MARK: - Managers and permission

    private func permissionString() -> String {
        switch CBManager.authorization {
        case .allowedAlways: return "granted"
        case .denied, .restricted: return "denied"
        default: return "prompt"
        }
    }

    private func withPeripheral(_ call: CAPPluginCall, _ then: @escaping () -> Void) {
        if peripheralManager == nil {
            let d = PeripheralSide(self)
            peripheralDelegate = d
            peripheralManager = CBPeripheralManager(delegate: d, queue: .main)
        }
        guard let pm = peripheralManager else { return }
        if pm.state == .unknown || pm.state == .resetting {
            pendingPeripheral.append((call, then))
        } else {
            runOrReject(pm.state, call, then)
        }
    }

    private func withCentral(_ call: CAPPluginCall, _ then: @escaping () -> Void) {
        if centralManager == nil {
            let d = CentralSide(self)
            centralDelegate = d
            centralManager = CBCentralManager(delegate: d, queue: .main)
        }
        guard let cm = centralManager else { return }
        if cm.state == .unknown || cm.state == .resetting {
            pendingCentral.append((call, then))
        } else {
            runOrReject(cm.state, call, then)
        }
    }

    fileprivate func runOrReject(_ state: CBManagerState, _ call: CAPPluginCall, _ then: () -> Void) {
        switch state {
        case .poweredOn: then()
        case .poweredOff: call.reject("Bluetooth er slått av", "BT_OFF")
        case .unauthorized: call.reject("Appen fikk ikke lov til å bruke Bluetooth", "NO_PERMISSION")
        case .unsupported: call.reject("Denne enheten har ikke Bluetooth", "NO_BLUETOOTH")
        default: call.reject("Bluetooth er ikke klar", "NOT_READY")
        }
    }

    // MARK: - Shared helpers

    fileprivate func nullable(_ value: String?) -> Any {
        if let value = value { return value }
        return NSNull()
    }

    fileprivate func debugLog(_ msg: String) {
        notifyListeners("log", data: ["msg": msg])
    }

    fileprivate func emitConnected() {
        connected = true
        outQueue.removeAll()
        inBuf.removeAll()
        debugLog("tilkoblet som \(role ?? "?"), pakke \(chunkSize)")
        notifyListeners("connected", data: ["role": nullable(role), "mtu": chunkSize + 4])
    }

    fileprivate func emitDisconnected(_ reason: String) {
        let wasRole = role
        connected = false
        outQueue.removeAll()
        inBuf.removeAll()
        notifyListeners("disconnected", data: ["reason": reason, "role": nullable(wasRole)])
    }

    fileprivate func handleIncoming(_ value: Data?) {
        guard let value = value, !value.isEmpty else { return }
        inBuf.append(value.dropFirst())
        if value[value.startIndex] == 1 {
            let text = String(decoding: inBuf, as: UTF8.self)
            inBuf.removeAll()
            notifyListeners("message", data: ["data": text])
        }
    }

    /// Sends queued chunks until the Bluetooth stack says it is full; it then calls us
    /// back (isReady delegate methods) and we continue.
    fileprivate func pump() {
        guard connected else { return }
        while let chunk = outQueue.first {
            if role == "host" {
                guard let pm = peripheralManager, let tx = txChar, let sub = subscriber else { return }
                if !pm.updateValue(chunk, for: tx, onSubscribedCentrals: [sub]) { return }
            } else {
                guard let p = peripheral, let rx = remoteRx else { return }
                if !p.canSendWriteWithoutResponse { return }
                p.writeValue(chunk, for: rx, type: .withoutResponse)
            }
            outQueue.removeFirst()
        }
    }

    fileprivate func startAdvertising() {
        guard let pm = peripheralManager, pm.state == .poweredOn, serviceAdded, !pm.isAdvertising else { return }
        pm.startAdvertising([
            CBAdvertisementDataServiceUUIDsKey: [Self.serviceUUID],
            CBAdvertisementDataLocalNameKey: hostName
        ])
    }

    fileprivate func stopScanInternal() {
        if scanning { centralManager?.stopScan() }
        scanning = false
    }

    fileprivate func closePeripheral() {
        connectTimer?.cancel()
        connectTimer = nil
        if let p = peripheral { centralManager?.cancelPeripheralConnection(p) }
        peripheral = nil
        remoteRx = nil
    }

    fileprivate func stopAll() {
        stopScanInternal()
        closePeripheral()
        if let pm = peripheralManager {
            if pm.isAdvertising { pm.stopAdvertising() }
            if pm.state == .poweredOn { pm.removeAllServices() }
        }
        serviceAdded = false
        txChar = nil
        subscriber = nil
        role = nil
        connected = false
        outQueue.removeAll()
        inBuf.removeAll()
        chunkSize = 19
    }
}

// MARK: - Host side (peripheral)

private class PeripheralSide: NSObject, CBPeripheralManagerDelegate {
    weak var plugin: NearbyLinkPlugin?
    init(_ plugin: NearbyLinkPlugin) { self.plugin = plugin }

    func peripheralManagerDidUpdateState(_ pm: CBPeripheralManager) {
        guard let p = plugin else { return }
        let waiting = p.pendingPeripheral
        p.pendingPeripheral.removeAll()
        for (call, then) in waiting { p.runOrReject(pm.state, call, then) }
        if pm.state != .poweredOn && p.role == "host" {
            let was = p.connected
            p.subscriber = nil
            p.serviceAdded = false
            if was { p.emitDisconnected("bluetooth_off") }
        }
    }

    func peripheralManager(_ pm: CBPeripheralManager, didAdd service: CBService, error: Error?) {
        guard let p = plugin else { return }
        if let error = error {
            p.debugLog("tjeneste feilet: \(error.localizedDescription)")
            p.notifyListeners("error", data: ["code": "SERVER_FAILED", "message": "Kunne ikke starte Bluetooth-vert"])
            return
        }
        p.serviceAdded = true
        p.startAdvertising()
    }

    func peripheralManagerDidStartAdvertising(_ pm: CBPeripheralManager, error: Error?) {
        guard let p = plugin else { return }
        if let error = error {
            p.notifyListeners("error", data: [
                "code": "ADVERTISE_FAILED",
                "message": "Kunne ikke bli synlig for andre enheter: \(error.localizedDescription)"
            ])
        } else {
            p.debugLog("synlig for andre enheter")
        }
    }

    func peripheralManager(_ pm: CBPeripheralManager, central: CBCentral,
                           didSubscribeTo characteristic: CBCharacteristic) {
        guard let p = plugin, characteristic.uuid == NearbyLinkPlugin.txUUID else { return }
        if let sub = p.subscriber, sub.identifier != central.identifier { return } // only one other player
        p.subscriber = central
        p.chunkSize = max(19, central.maximumUpdateValueLength - 1)
        if pm.isAdvertising { pm.stopAdvertising() }
        pm.setDesiredConnectionLatency(.low, for: central)
        p.emitConnected()
    }

    func peripheralManager(_ pm: CBPeripheralManager, central: CBCentral,
                           didUnsubscribeFrom characteristic: CBCharacteristic) {
        guard let p = plugin, p.subscriber?.identifier == central.identifier else { return }
        p.subscriber = nil
        p.emitDisconnected("remote")
        if p.role == "host" { p.startAdvertising() }
    }

    func peripheralManager(_ pm: CBPeripheralManager, didReceiveWrite requests: [CBATTRequest]) {
        guard let p = plugin else { return }
        for req in requests where req.characteristic.uuid == NearbyLinkPlugin.rxUUID {
            if p.subscriber?.identifier == req.central.identifier { p.handleIncoming(req.value) }
        }
        if let first = requests.first { pm.respond(to: first, withResult: .success) }
    }

    func peripheralManager(_ pm: CBPeripheralManager, didReceiveRead request: CBATTRequest) {
        request.value = Data()
        pm.respond(to: request, withResult: .success)
    }

    func peripheralManagerIsReady(toUpdateSubscribers pm: CBPeripheralManager) {
        plugin?.pump()
    }
}

// MARK: - Join side (central)

private class CentralSide: NSObject, CBCentralManagerDelegate, CBPeripheralDelegate {
    weak var plugin: NearbyLinkPlugin?
    init(_ plugin: NearbyLinkPlugin) { self.plugin = plugin }

    func centralManagerDidUpdateState(_ cm: CBCentralManager) {
        guard let p = plugin else { return }
        let waiting = p.pendingCentral
        p.pendingCentral.removeAll()
        for (call, then) in waiting { p.runOrReject(cm.state, call, then) }
        if cm.state != .poweredOn && p.role == "join" {
            let was = p.connected
            p.scanning = false
            p.peripheral = nil
            p.remoteRx = nil
            if was { p.emitDisconnected("bluetooth_off") }
        }
    }

    func centralManager(_ cm: CBCentralManager, didDiscover peripheral: CBPeripheral,
                        advertisementData: [String: Any], rssi RSSI: NSNumber) {
        guard let p = plugin, p.scanning else { return }
        let id = peripheral.identifier
        p.found[id] = peripheral
        let now = Date()
        if let last = p.lastFoundEmit[id], now.timeIntervalSince(last) < 1 { return }
        p.lastFoundEmit[id] = now
        let name = (advertisementData[CBAdvertisementDataLocalNameKey] as? String) ?? peripheral.name ?? "Enhet"
        p.notifyListeners("hostFound", data: ["id": id.uuidString, "name": name, "rssi": RSSI.intValue])
    }

    func centralManager(_ cm: CBCentralManager, didConnect peripheral: CBPeripheral) {
        guard let p = plugin, peripheral == p.peripheral else { return }
        p.debugLog("koblet, setter opp")
        peripheral.discoverServices([NearbyLinkPlugin.serviceUUID])
    }

    func centralManager(_ cm: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: Error?) {
        guard let p = plugin, peripheral == p.peripheral else { return }
        p.debugLog("tilkobling feilet: \(error?.localizedDescription ?? "")")
        p.closePeripheral()
        p.emitDisconnected("failed")
    }

    func centralManager(_ cm: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: Error?) {
        guard let p = plugin, peripheral == p.peripheral else { return }
        p.debugLog("frakoblet")
        let was = p.connected
        p.closePeripheral()
        p.emitDisconnected(was ? "remote" : "failed")
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: Error?) {
        guard let p = plugin, peripheral == p.peripheral else { return }
        guard let service = peripheral.services?.first(where: { $0.uuid == NearbyLinkPlugin.serviceUUID }) else {
            p.debugLog("fant ikke spilltjenesten")
            p.closePeripheral()
            p.emitDisconnected("failed")
            return
        }
        peripheral.discoverCharacteristics([NearbyLinkPlugin.txUUID, NearbyLinkPlugin.rxUUID], for: service)
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: Error?) {
        guard let p = plugin, peripheral == p.peripheral else { return }
        let chars = service.characteristics ?? []
        guard let tx = chars.first(where: { $0.uuid == NearbyLinkPlugin.txUUID }),
              let rx = chars.first(where: { $0.uuid == NearbyLinkPlugin.rxUUID }) else {
            p.debugLog("fant ikke spilltjenesten")
            p.closePeripheral()
            p.emitDisconnected("failed")
            return
        }
        p.remoteRx = rx
        peripheral.setNotifyValue(true, for: tx)
    }

    func peripheral(_ peripheral: CBPeripheral, didUpdateNotificationStateFor characteristic: CBCharacteristic,
                    error: Error?) {
        guard let p = plugin, peripheral == p.peripheral, characteristic.uuid == NearbyLinkPlugin.txUUID else {
            return
        }
        p.connectTimer?.cancel()
        p.connectTimer = nil
        if error == nil && characteristic.isNotifying {
            p.chunkSize = max(19, peripheral.maximumWriteValueLength(for: .withoutResponse) - 1)
            p.emitConnected()
        } else {
            p.debugLog("kunne ikke abonnere: \(error?.localizedDescription ?? "")")
            p.closePeripheral()
            p.emitDisconnected("failed")
        }
    }

    func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: Error?) {
        guard let p = plugin, peripheral == p.peripheral, characteristic.uuid == NearbyLinkPlugin.txUUID else {
            return
        }
        p.handleIncoming(characteristic.value)
    }

    func peripheralIsReady(toSendWriteWithoutResponse peripheral: CBPeripheral) {
        plugin?.pump()
    }
}
