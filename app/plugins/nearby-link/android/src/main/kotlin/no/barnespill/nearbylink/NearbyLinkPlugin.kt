package no.barnespill.nearbylink

import android.Manifest
import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothGattCharacteristic
import android.bluetooth.BluetoothGattDescriptor
import android.bluetooth.BluetoothGattServer
import android.bluetooth.BluetoothGattServerCallback
import android.bluetooth.BluetoothGattService
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.bluetooth.BluetoothStatusCodes
import android.bluetooth.le.AdvertiseCallback
import android.bluetooth.le.AdvertiseData
import android.bluetooth.le.AdvertiseSettings
import android.bluetooth.le.ScanCallback
import android.bluetooth.le.ScanFilter
import android.bluetooth.le.ScanResult
import android.bluetooth.le.ScanSettings
import android.content.Context
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.ParcelUuid
import com.getcapacitor.JSObject
import com.getcapacitor.PermissionState
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import com.getcapacitor.annotation.Permission
import com.getcapacitor.annotation.PermissionCallback
import java.io.ByteArrayOutputStream
import java.util.UUID

/**
 * Bluetooth Low Energy link between two devices, no internet or Wi-Fi needed.
 *
 * One device "hosts" (GATT server + advertising), the other "joins" (scans and connects).
 * Host -> joiner messages go as notifications on TX, joiner -> host as writes on RX.
 * Messages are UTF-8 strings, split into chunks that fit the negotiated MTU; the first
 * byte of every chunk is 1 for the last chunk of a message and 0 otherwise.
 * The same protocol is implemented in the iOS plugin, so iOS and Android can play together.
 */
@SuppressLint("MissingPermission")
@CapacitorPlugin(
    name = "NearbyLink",
    permissions = [
        Permission(
            alias = "bluetooth",
            strings = [
                Manifest.permission.BLUETOOTH_SCAN,
                Manifest.permission.BLUETOOTH_CONNECT,
                Manifest.permission.BLUETOOTH_ADVERTISE,
            ],
        ),
        Permission(alias = "location", strings = [Manifest.permission.ACCESS_FINE_LOCATION]),
    ],
)
class NearbyLinkPlugin : Plugin() {

    companion object {
        val SERVICE_UUID: UUID = UUID.fromString("6E1D0001-7B3A-4C55-9F0B-5A1B2C3D4E5F")
        val TX_UUID: UUID = UUID.fromString("6E1D0002-7B3A-4C55-9F0B-5A1B2C3D4E5F")
        val RX_UUID: UUID = UUID.fromString("6E1D0003-7B3A-4C55-9F0B-5A1B2C3D4E5F")
        val CCCD_UUID: UUID = UUID.fromString("00002902-0000-1000-8000-00805f9b34fb")
        const val MAX_QUEUED_CHUNKS = 400
    }

    private val main = Handler(Looper.getMainLooper())
    private val manager by lazy { context.getSystemService(Context.BLUETOOTH_SERVICE) as BluetoothManager }
    private val adapter: BluetoothAdapter? get() = manager.adapter

    private var role: String? = null // "host" | "join"
    private var connected = false
    private var mtu = 23

    // Host
    private var server: BluetoothGattServer? = null
    private var serverTx: BluetoothGattCharacteristic? = null
    private var client: BluetoothDevice? = null
    private var advertising = false
    private var hostName = ""

    // Join
    private var scanning = false
    private val found = HashMap<String, BluetoothDevice>()
    private var gatt: BluetoothGatt? = null
    private var remoteRx: BluetoothGattCharacteristic? = null
    private var connectTimeout: Runnable? = null

    // Sending / receiving
    private val outQueue = ArrayDeque<ByteArray>()
    private var busy = false
    private var busyTimeout: Runnable? = null
    private val inBuf = ByteArrayOutputStream()

    // ---------------------------------------------------------------- permissions

    private fun permAlias() = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) "bluetooth" else "location"

    private fun withPermission(call: PluginCall, then: () -> Unit) {
        if (getPermissionState(permAlias()) == PermissionState.GRANTED) {
            checkAdapterThen(call, then)
        } else {
            pendingAction = then
            requestPermissionForAlias(permAlias(), call, "permissionDone")
        }
    }

    private var pendingAction: (() -> Unit)? = null

    @PermissionCallback
    private fun permissionDone(call: PluginCall) {
        val action = pendingAction
        pendingAction = null
        if (getPermissionState(permAlias()) == PermissionState.GRANTED && action != null) {
            checkAdapterThen(call, action)
        } else {
            call.reject("Appen fikk ikke lov til å bruke Bluetooth", "NO_PERMISSION")
        }
    }

    private fun checkAdapterThen(call: PluginCall, then: () -> Unit) {
        val a = adapter
        if (a == null) {
            call.reject("Denne enheten har ikke Bluetooth", "NO_BLUETOOTH")
        } else if (!a.isEnabled) {
            call.reject("Bluetooth er slått av", "BT_OFF")
        } else {
            then()
        }
    }

    // ---------------------------------------------------------------- JS API

    @PluginMethod
    fun getState(call: PluginCall) {
        val a = adapter
        call.resolve(
            JSObject().apply {
                put("available", a != null)
                put("enabled", a?.isEnabled == true)
                put("permission", getPermissionState(permAlias()).toString().lowercase())
                put("role", role)
                put("connected", connected)
                put("mtu", mtu)
                put("platform", "android")
            },
        )
    }

    @PluginMethod
    fun startHosting(call: PluginCall) {
        hostName = (call.getString("name") ?: "").take(20)
        withPermission(call) {
            main.post {
                stopAll()
                role = "host"
                val s = manager.openGattServer(context, serverCallback)
                if (s == null) {
                    call.reject("Kunne ikke starte Bluetooth-vert", "SERVER_FAILED")
                    return@post
                }
                server = s
                val service = BluetoothGattService(SERVICE_UUID, BluetoothGattService.SERVICE_TYPE_PRIMARY)
                val tx = BluetoothGattCharacteristic(
                    TX_UUID,
                    BluetoothGattCharacteristic.PROPERTY_NOTIFY or BluetoothGattCharacteristic.PROPERTY_READ,
                    BluetoothGattCharacteristic.PERMISSION_READ,
                )
                tx.addDescriptor(
                    BluetoothGattDescriptor(
                        CCCD_UUID,
                        BluetoothGattDescriptor.PERMISSION_READ or BluetoothGattDescriptor.PERMISSION_WRITE,
                    ),
                )
                val rx = BluetoothGattCharacteristic(
                    RX_UUID,
                    BluetoothGattCharacteristic.PROPERTY_WRITE_NO_RESPONSE or BluetoothGattCharacteristic.PROPERTY_WRITE,
                    BluetoothGattCharacteristic.PERMISSION_WRITE,
                )
                service.addCharacteristic(tx)
                service.addCharacteristic(rx)
                serverTx = tx
                // Advertising starts in onServiceAdded.
                if (!s.addService(service)) {
                    call.reject("Kunne ikke starte Bluetooth-vert", "SERVER_FAILED")
                    return@post
                }
                call.resolve()
            }
        }
    }

    @PluginMethod
    fun startScan(call: PluginCall) {
        withPermission(call) {
            main.post {
                stopAll()
                role = "join"
                val scanner = adapter?.bluetoothLeScanner
                if (scanner == null) {
                    call.reject("Kunne ikke lete etter enheter", "SCAN_FAILED")
                    return@post
                }
                found.clear()
                val filters = listOf(ScanFilter.Builder().setServiceUuid(ParcelUuid(SERVICE_UUID)).build())
                val settings = ScanSettings.Builder().setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY).build()
                scanner.startScan(filters, settings, scanCallback)
                scanning = true
                log("leter etter verter")
                call.resolve()
            }
        }
    }

    @PluginMethod
    fun stopScan(call: PluginCall) {
        main.post {
            stopScanInternal()
            call.resolve()
        }
    }

    @PluginMethod
    fun connect(call: PluginCall) {
        val id = call.getString("id")
        if (id == null) {
            call.reject("Mangler id")
            return
        }
        withPermission(call) {
            main.post {
                stopScanInternal()
                closeGatt()
                role = "join"
                val device = found[id] ?: try {
                    adapter?.getRemoteDevice(id)
                } catch (e: IllegalArgumentException) {
                    null
                }
                if (device == null) {
                    call.reject("Fant ikke enheten", "NOT_FOUND")
                    return@post
                }
                log("kobler til ${device.address}")
                gatt = device.connectGatt(context, false, gattCallback, BluetoothDevice.TRANSPORT_LE)
                val t = Runnable {
                    if (!connected) {
                        log("tidsavbrudd ved tilkobling")
                        closeGatt()
                        emitDisconnected("timeout")
                    }
                }
                connectTimeout = t
                main.postDelayed(t, 15000)
                call.resolve()
            }
        }
    }

    @PluginMethod
    fun send(call: PluginCall) {
        val data = call.getString("data")
        if (data == null) {
            call.reject("Mangler data")
            return
        }
        main.post {
            if (!connected) {
                call.resolve(JSObject().apply { put("sent", false) })
                return@post
            }
            val bytes = data.toByteArray(Charsets.UTF_8)
            val size = maxOf(1, chunkPayload())
            val count = (bytes.size + size - 1) / size
            if (outQueue.size + count > MAX_QUEUED_CHUNKS) {
                call.resolve(JSObject().apply { put("sent", false); put("queueFull", true) })
                return@post
            }
            var i = 0
            if (bytes.isEmpty()) outQueue.addLast(byteArrayOf(1))
            while (i < bytes.size) {
                val end = minOf(bytes.size, i + size)
                val chunk = ByteArray(end - i + 1)
                chunk[0] = if (end == bytes.size) 1 else 0
                System.arraycopy(bytes, i, chunk, 1, end - i)
                outQueue.addLast(chunk)
                i = end
            }
            pump()
            call.resolve(JSObject().apply { put("sent", true); put("queued", outQueue.size) })
        }
    }

    @PluginMethod
    fun disconnect(call: PluginCall) {
        main.post {
            val was = connected
            stopAll()
            if (was) emitDisconnected("local")
            call.resolve()
        }
    }

    override fun handleOnDestroy() {
        main.post { stopAll() }
        super.handleOnDestroy()
    }

    // ---------------------------------------------------------------- shared helpers

    private fun chunkPayload() = mtu - 3 - 1

    private fun log(msg: String) {
        notifyListeners("log", JSObject().apply { put("msg", msg) })
    }

    private fun emitConnected() {
        connected = true
        busy = false
        outQueue.clear()
        inBuf.reset()
        log("tilkoblet som $role, mtu $mtu")
        notifyListeners("connected", JSObject().apply { put("role", role); put("mtu", mtu) })
    }

    private fun emitDisconnected(reason: String) {
        val wasRole = role
        connected = false
        busy = false
        outQueue.clear()
        inBuf.reset()
        notifyListeners("disconnected", JSObject().apply { put("reason", reason); put("role", wasRole) })
    }

    private fun handleIncoming(value: ByteArray?) {
        if (value == null || value.isEmpty()) return
        inBuf.write(value, 1, value.size - 1)
        if (value[0].toInt() == 1) {
            val text = inBuf.toString("UTF-8")
            inBuf.reset()
            notifyListeners("message", JSObject().apply { put("data", text) })
        }
    }

    private fun pump() {
        if (busy || !connected) return
        val chunk = outQueue.firstOrNull() ?: return
        val ok = if (role == "host") notifyChunk(chunk) else writeChunk(chunk)
        if (ok) {
            outQueue.removeFirst()
            busy = true
            busyTimeout?.let { main.removeCallbacks(it) }
            val t = Runnable { busy = false; pump() }
            busyTimeout = t
            main.postDelayed(t, 300)
        } else {
            // Stack busy: try again shortly.
            main.postDelayed({ pump() }, 4)
        }
    }

    private fun sendDone() {
        main.post {
            busyTimeout?.let { main.removeCallbacks(it) }
            busy = false
            pump()
        }
    }

    @Suppress("DEPRECATION")
    private fun notifyChunk(chunk: ByteArray): Boolean {
        val s = server ?: return false
        val c = client ?: return false
        val tx = serverTx ?: return false
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            s.notifyCharacteristicChanged(c, tx, false, chunk) == BluetoothStatusCodes.SUCCESS
        } else {
            tx.value = chunk
            s.notifyCharacteristicChanged(c, tx, false)
        }
    }

    @Suppress("DEPRECATION")
    private fun writeChunk(chunk: ByteArray): Boolean {
        val g = gatt ?: return false
        val rx = remoteRx ?: return false
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            g.writeCharacteristic(rx, chunk, BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE) ==
                BluetoothStatusCodes.SUCCESS
        } else {
            rx.writeType = BluetoothGattCharacteristic.WRITE_TYPE_NO_RESPONSE
            rx.value = chunk
            g.writeCharacteristic(rx)
        }
    }

    private fun stopAll() {
        stopScanInternal()
        stopAdvertising()
        closeGatt()
        try {
            server?.close()
        } catch (_: Exception) {
        }
        server = null
        serverTx = null
        client = null
        role = null
        connected = false
        busy = false
        outQueue.clear()
        inBuf.reset()
        mtu = 23
    }

    // ---------------------------------------------------------------- host side

    private val advertiseCallback = object : AdvertiseCallback() {
        override fun onStartSuccess(settingsInEffect: AdvertiseSettings?) {
            log("synlig for andre enheter")
        }

        override fun onStartFailure(errorCode: Int) {
            main.post {
                advertising = false
                if (errorCode == ADVERTISE_FAILED_DATA_TOO_LARGE && includeName) {
                    includeName = false
                    startAdvertising()
                } else {
                    log("kunne ikke bli synlig (feil $errorCode)")
                    notifyListeners("error", JSObject().apply {
                        put("code", "ADVERTISE_FAILED")
                        put("message", "Kunne ikke bli synlig for andre enheter (feil $errorCode)")
                    })
                }
            }
        }
    }

    private var includeName = true

    private fun startAdvertising() {
        val adv = adapter?.bluetoothLeAdvertiser ?: return
        if (advertising) return
        val settings = AdvertiseSettings.Builder()
            .setAdvertiseMode(AdvertiseSettings.ADVERTISE_MODE_LOW_LATENCY)
            .setTxPowerLevel(AdvertiseSettings.ADVERTISE_TX_POWER_HIGH)
            .setConnectable(true)
            .build()
        val data = AdvertiseData.Builder().addServiceUuid(ParcelUuid(SERVICE_UUID)).build()
        val scanResponse = AdvertiseData.Builder().setIncludeDeviceName(includeName).build()
        advertising = true
        adv.startAdvertising(settings, data, scanResponse, advertiseCallback)
    }

    private fun stopAdvertising() {
        if (!advertising) return
        advertising = false
        try {
            adapter?.bluetoothLeAdvertiser?.stopAdvertising(advertiseCallback)
        } catch (_: Exception) {
        }
    }

    private val serverCallback = object : BluetoothGattServerCallback() {
        override fun onServiceAdded(status: Int, service: BluetoothGattService?) {
            main.post {
                if (status == BluetoothGatt.GATT_SUCCESS) {
                    includeName = true
                    startAdvertising()
                } else {
                    log("tjeneste feilet ($status)")
                }
            }
        }

        override fun onConnectionStateChange(device: BluetoothDevice, status: Int, newState: Int) {
            main.post {
                if (newState == BluetoothProfile.STATE_CONNECTED) {
                    if (client != null && client?.address != device.address) {
                        // Only one other player at a time.
                        server?.cancelConnection(device)
                    } else {
                        log("enhet koblet til ${device.address}")
                    }
                } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    if (client?.address == device.address) {
                        client = null
                        emitDisconnected("remote")
                        if (role == "host") startAdvertising()
                    }
                }
            }
        }

        override fun onMtuChanged(device: BluetoothDevice, mtu: Int) {
            main.post { this@NearbyLinkPlugin.mtu = mtu; log("mtu $mtu") }
        }

        override fun onDescriptorWriteRequest(
            device: BluetoothDevice, requestId: Int, descriptor: BluetoothGattDescriptor,
            preparedWrite: Boolean, responseNeeded: Boolean, offset: Int, value: ByteArray?,
        ) {
            if (responseNeeded) server?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, 0, value)
            main.post {
                if (descriptor.uuid != CCCD_UUID) return@post
                val enable = value != null && value.isNotEmpty() && value[0].toInt() != 0
                if (enable && (client == null || client?.address == device.address)) {
                    client = device
                    stopAdvertising()
                    emitConnected()
                } else if (!enable && client?.address == device.address) {
                    client = null
                    emitDisconnected("remote")
                    if (role == "host") startAdvertising()
                }
            }
        }

        override fun onDescriptorReadRequest(
            device: BluetoothDevice, requestId: Int, offset: Int, descriptor: BluetoothGattDescriptor,
        ) {
            val v = if (client?.address == device.address) {
                BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
            } else {
                BluetoothGattDescriptor.DISABLE_NOTIFICATION_VALUE
            }
            server?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, 0, v)
        }

        override fun onCharacteristicReadRequest(
            device: BluetoothDevice, requestId: Int, offset: Int, characteristic: BluetoothGattCharacteristic,
        ) {
            server?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, 0, ByteArray(0))
        }

        override fun onCharacteristicWriteRequest(
            device: BluetoothDevice, requestId: Int, characteristic: BluetoothGattCharacteristic,
            preparedWrite: Boolean, responseNeeded: Boolean, offset: Int, value: ByteArray?,
        ) {
            if (responseNeeded) server?.sendResponse(device, requestId, BluetoothGatt.GATT_SUCCESS, 0, null)
            val copy = value?.copyOf()
            main.post {
                if (characteristic.uuid == RX_UUID && client?.address == device.address) handleIncoming(copy)
            }
        }

        override fun onNotificationSent(device: BluetoothDevice, status: Int) {
            sendDone()
        }
    }

    // ---------------------------------------------------------------- join side

    private val scanCallback = object : ScanCallback() {
        override fun onScanResult(callbackType: Int, result: ScanResult) {
            main.post {
                if (!scanning) return@post
                val d = result.device
                found[d.address] = d
                val name = result.scanRecord?.deviceName ?: d.name ?: "Enhet"
                notifyListeners("hostFound", JSObject().apply {
                    put("id", d.address)
                    put("name", name)
                    put("rssi", result.rssi)
                })
            }
        }

        override fun onScanFailed(errorCode: Int) {
            main.post {
                scanning = false
                notifyListeners("error", JSObject().apply {
                    put("code", "SCAN_FAILED")
                    put("message", "Kunne ikke lete etter enheter (feil $errorCode)")
                })
            }
        }
    }

    private fun stopScanInternal() {
        if (!scanning) return
        scanning = false
        try {
            adapter?.bluetoothLeScanner?.stopScan(scanCallback)
        } catch (_: Exception) {
        }
    }

    private fun closeGatt() {
        connectTimeout?.let { main.removeCallbacks(it) }
        connectTimeout = null
        try {
            gatt?.disconnect()
            gatt?.close()
        } catch (_: Exception) {
        }
        gatt = null
        remoteRx = null
    }

    private val gattCallback = object : BluetoothGattCallback() {
        override fun onConnectionStateChange(g: BluetoothGatt, status: Int, newState: Int) {
            main.post {
                if (g != gatt) return@post
                if (newState == BluetoothProfile.STATE_CONNECTED) {
                    log("koblet, setter opp")
                    g.requestConnectionPriority(BluetoothGatt.CONNECTION_PRIORITY_HIGH)
                    if (!g.requestMtu(517)) g.discoverServices()
                } else if (newState == BluetoothProfile.STATE_DISCONNECTED) {
                    log("frakoblet (status $status)")
                    closeGatt()
                    emitDisconnected(if (connected) "remote" else "failed")
                }
            }
        }

        override fun onMtuChanged(g: BluetoothGatt, mtu: Int, status: Int) {
            main.post {
                if (g != gatt) return@post
                if (status == BluetoothGatt.GATT_SUCCESS) this@NearbyLinkPlugin.mtu = mtu
                g.discoverServices()
            }
        }

        @Suppress("DEPRECATION")
        override fun onServicesDiscovered(g: BluetoothGatt, status: Int) {
            main.post {
                if (g != gatt) return@post
                val service = g.getService(SERVICE_UUID)
                val tx = service?.getCharacteristic(TX_UUID)
                val rx = service?.getCharacteristic(RX_UUID)
                val cccd = tx?.getDescriptor(CCCD_UUID)
                if (tx == null || rx == null || cccd == null) {
                    log("fant ikke spilltjenesten")
                    closeGatt()
                    emitDisconnected("failed")
                    return@post
                }
                remoteRx = rx
                g.setCharacteristicNotification(tx, true)
                val v = BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    g.writeDescriptor(cccd, v)
                } else {
                    cccd.value = v
                    g.writeDescriptor(cccd)
                }
            }
        }

        override fun onDescriptorWrite(g: BluetoothGatt, descriptor: BluetoothGattDescriptor, status: Int) {
            main.post {
                if (g != gatt) return@post
                connectTimeout?.let { main.removeCallbacks(it) }
                connectTimeout = null
                if (status == BluetoothGatt.GATT_SUCCESS) {
                    emitConnected()
                } else {
                    log("kunne ikke abonnere ($status)")
                    closeGatt()
                    emitDisconnected("failed")
                }
            }
        }

        override fun onCharacteristicChanged(
            g: BluetoothGatt, characteristic: BluetoothGattCharacteristic, value: ByteArray,
        ) {
            val copy = value.copyOf()
            main.post { if (characteristic.uuid == TX_UUID) handleIncoming(copy) }
        }

        @Deprecated("Used on Android 12 and older")
        @Suppress("DEPRECATION")
        override fun onCharacteristicChanged(g: BluetoothGatt, characteristic: BluetoothGattCharacteristic) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) return
            val copy = characteristic.value?.copyOf()
            main.post { if (characteristic.uuid == TX_UUID) handleIncoming(copy) }
        }

        override fun onCharacteristicWrite(g: BluetoothGatt, characteristic: BluetoothGattCharacteristic, status: Int) {
            sendDone()
        }
    }
}
