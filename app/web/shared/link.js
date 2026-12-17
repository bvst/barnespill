// Link: a small wrapper around the NearbyLink Bluetooth plugin, shared by all games.
//
//   Link.on('connected', ({role}) => ...)   role is 'host' or 'join'
//   Link.on('message', (obj) => ...)        any JSON object the other device sent
//   Link.on('disconnected', ({reason}) => ...)
//   Link.on('hostFound', ({id, name, rssi}) => ...)
//   Link.on('rtt', (ms) => ...)             round-trip time, measured every second
//   Link.on('log', (text) => ...), Link.on('error', ({code, message}) => ...)
//
//   await Link.host('Navn')   be visible and wait for the other device
//   await Link.scan()         look for hosts (hostFound events)
//   await Link.connect(id)
//   Link.send({...})          send a JSON object (keep it small; ~20-30 per second is fine)
//   await Link.disconnect()
//
// Load shared/capacitor.js before this file.
(function () {
  'use strict';
  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const plugin = native ? cap.registerPlugin('NearbyLink') : null;
  const listeners = {};
  let connected = false;
  let role = null;
  let pingTimer = null;
  let lastRtt = null;

  function emit(name, value) {
    (listeners[name] || []).slice().forEach((fn) => {
      try { fn(value); } catch (e) { console.error(e); }
    });
  }

  function startPing() {
    stopPing();
    pingTimer = setInterval(() => {
      if (connected) rawSend({ _t: 'ping', ts: performance.now() });
    }, 1000);
  }
  function stopPing() {
    if (pingTimer) clearInterval(pingTimer);
    pingTimer = null;
  }

  function rawSend(obj) {
    if (!plugin || !connected) return Promise.resolve({ sent: false });
    return plugin.send({ data: JSON.stringify(obj) }).catch((e) => {
      emit('log', 'send feilet: ' + (e && e.message));
      return { sent: false };
    });
  }

  if (plugin) {
    plugin.addListener('connected', (e) => {
      connected = true;
      role = e.role;
      startPing();
      emit('connected', e);
    });
    plugin.addListener('disconnected', (e) => {
      connected = false;
      stopPing();
      lastRtt = null;
      emit('disconnected', e);
    });
    plugin.addListener('hostFound', (e) => emit('hostFound', e));
    plugin.addListener('log', (e) => emit('log', e.msg));
    plugin.addListener('error', (e) => emit('error', e));
    plugin.addListener('message', (e) => {
      let obj;
      try { obj = JSON.parse(e.data); } catch (_) { emit('log', 'ugyldig melding'); return; }
      if (obj && obj._t === 'ping') { rawSend({ _t: 'pong', ts: obj.ts }); return; }
      if (obj && obj._t === 'pong') {
        lastRtt = performance.now() - obj.ts;
        emit('rtt', lastRtt);
        return;
      }
      emit('message', obj);
    });
  }

  function needNative() {
    if (!plugin) return Promise.reject(Object.assign(new Error('Spill sammen virker bare i appen'), { code: 'NOT_APP' }));
    return null;
  }

  window.Link = {
    available: !!plugin,
    get connected() { return connected; },
    get role() { return role; },
    get rtt() { return lastRtt; },
    platform: native ? cap.getPlatform() : 'web',
    on(name, fn) {
      (listeners[name] = listeners[name] || []).push(fn);
      return () => { listeners[name] = listeners[name].filter((f) => f !== fn); };
    },
    host(name) { return needNative() || plugin.startHosting({ name: name || '' }); },
    scan() { return needNative() || plugin.startScan(); },
    stopScan() { return needNative() || plugin.stopScan(); },
    connect(id) { return needNative() || plugin.connect({ id }); },
    send(obj) { return rawSend(obj); },
    disconnect() { return needNative() || plugin.disconnect(); },
    state() { return needNative() || plugin.getState(); },
  };

  /** Norwegian text for an error code from the plugin. */
  window.Link.errorText = function (e) {
    const code = e && e.code;
    if (code === 'BT_OFF') return 'Bluetooth er slått av. Slå det på i Innstillinger (det går fint i flymodus).';
    if (code === 'NO_PERMISSION') return 'Appen har ikke lov til å bruke Bluetooth. Gi lov i Innstillinger → Barnespill.';
    if (code === 'NO_BLUETOOTH') return 'Denne enheten har ikke Bluetooth.';
    if (code === 'NOT_APP') return 'Spill sammen virker bare i appen, ikke i nettleseren.';
    return (e && e.message) || 'Noe gikk galt';
  };
})();
