'use strict';
/* Badebukkene – scenen: tegner i 3D, lys, himmel, vann, sprut og kamera. */
(function () {
const T = window.THREE, { mat, plastic, V3, clamp } = BF.fig;
const cv = document.getElementById('game');
const R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 0.92;
R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.1, 420);
scene.fog = new T.Fog(0x9fd4f5, 90, 620);

// ---------- Himmel, og speilbilde til blankt vann og plast ----------
const skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `varying vec3 p; void main(){ vec3 d = normalize(p); float h = d.y;
    vec3 c = mix(vec3(.62,.88,1.), vec3(.10,.42,.86), smoothstep(-.02,.65,h));
    c = mix(vec3(.93,.92,.80), c, smoothstep(-.12,.16,h));
    float s = max(dot(d, normalize(vec3(.45,.62,.55))), 0.); c += vec3(1.,.85,.55) * (pow(s, 380.) * 2.5 + pow(s, 9.) * .22);
    gl_FragColor = vec4(c, 1.); }` });
const sky = new T.Mesh(new T.SphereGeometry(380, 32, 20), skyMat); scene.add(sky);
{ const es = new T.Scene(); const em = skyMat.clone(); em.fragmentShader = em.fragmentShader.replace('vec4(c, 1.)', 'vec4(c * .36, 1.)'); es.add(new T.Mesh(new T.SphereGeometry(50, 32, 20), em));
  const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(es, 0.02).texture; pm.dispose(); }

const sun = new T.DirectionalLight(0xffe2b0, 2.05); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.035; sun.shadow.radius = 5;
scene.add(sun, sun.target, new T.HemisphereLight(0xcdeeff, 0xffcf98, 0.3));
// back: figurene ser mot -z, så sola må komme fra den andre siden.
function sunAt(p, size, back) {
  sun.target.position.copy(p); sun.position.set(p.x + 18, p.y + 26, p.z + (back ? -20 : 20));
  const c = sun.shadow.camera; if (c.right !== size) { c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 90; c.updateProjectionMatrix(); }
}

// ---------- Vann ----------
const waterU = { uT: { value: 0 } };
function water(w, d, color) {
  const g = new T.PlaneGeometry(w, d, Math.min(90, Math.ceil(w * 1.6)), Math.min(90, Math.ceil(d * 1.6))); g.rotateX(-Math.PI / 2);
  const m = new T.MeshPhysicalMaterial({ color: color || 0x0596cc, roughness: 0.08, transparent: true, opacity: 0.86, clearcoat: 1, clearcoatRoughness: 0.05 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = waterU.uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec2 vW;')
      .replace('#include <beginnormal_vertex>', `vec2 wp = (modelMatrix * vec4(position, 1.)).xz; vW = wp;
        float dx = cos(wp.x*1.1+uT*1.8)*.11 + cos((wp.x+wp.y)*.7+uT*1.3)*.07; float dz = cos(wp.y*1.3-uT*1.5)*.117 + cos((wp.x+wp.y)*.7+uT*1.3)*.07;
        vec3 objectNormal = normalize(vec3(-dx, 1., -dz));`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position; transformed.y += sin(wp.x*1.1+uT*1.8)*.1 + sin(wp.y*1.3-uT*1.5)*.09 + sin((wp.x+wp.y)*.7+uT*1.3)*.1;');
    // lysflekker som i et svømmebasseng
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec2 vW;')
      .replace('#include <color_fragment>', `vec2 q = vW * .75; float ca = 0.; for (int i = 0; i < 3; i++) { float a = float(i) * 2.1; vec2 r = mat2(cos(a), sin(a), -sin(a), cos(a)) * q; ca += abs(sin(r.x * 1.7 + sin(r.y * 1.3 + uT) + uT * .6)); }
        diffuseColor.rgb += vec3(.55,.85,.8) * pow(clamp(1. - ca / 2.1, 0., 1.), 2.2) * .9;`);
  };
  const o = new T.Mesh(g, m); o.receiveShadow = true; return o;
}
const waveY = (x, z) => { const t = waterU.uT.value; return Math.sin(x * 1.1 + t * 1.8) * 0.1 + Math.sin(z * 1.3 - t * 1.5) * 0.09 + Math.sin((x + z) * 0.7 + t * 1.3) * 0.1; };

// ---------- Dråper og konfetti ----------
const N = 900, drops = [], dg = new T.IcosahedronGeometry(1, 1);
const dm = new T.InstancedMesh(dg, new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.68, envMapIntensity: 1.6 }), N);
dm.frustumCulled = false; dm.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(dm);
for (let i = 0; i < N; i++) { drops.push({ life: 0 }); dm.setColorAt(i, new T.Color(0xc9f3ff)); }
let di = 0; const TM = new T.Matrix4(), TQ = new T.Quaternion(), TS = V3(1, 1, 1), TC = new T.Color(), TE = new T.Euler();
function drop(p, v, size, life, color, o) {
  const i = di = (di + 1) % N;
  Object.assign(drops[i], { x: p.x, y: p.y, z: p.z, vx: v.x, vy: v.y, vz: v.z, size, life, max: life, g: 13, flat: 0, floor: -50, r: Math.random() * 6 }, o);
  dm.setColorAt(i, TC.set(color || (i % 4 ? 0x4cc4f2 : 0xe4f9ff))); dm.instanceColor.needsUpdate = true;
}
const rnd = (a, b) => a + Math.random() * (b - a);
// k: 0 (lite) til 1 (kjempestort)
function splash(p, k) {
  const n = 70 + k * 420;
  for (let i = 0; i < n; i++) {
    const a = rnd(0, 6.283), out = rnd(0.4, 2.2 + k * 3.4), up = rnd(2.5, 6 + k * 8.5) * (1 - out / (9 + k * 5));
    drop(V3(p.x + Math.cos(a) * rnd(0, 0.5 + k), p.y, p.z + Math.sin(a) * rnd(0, 0.5 + k)), V3(Math.cos(a) * out, up, Math.sin(a) * out), rnd(0.03, 0.08 + k * 0.08), rnd(0.9, 1.7 + k * 0.5), 0, { floor: p.y - 0.3 });
  }
}
const CONF = [0xf2542d, 0xffc21f, 0x17a6a6, 0xff4f8b, 0x7a3fa0, 0x4cc35a];
function confetti() { // foran kameraet
  const f = V3(0, 0, -1).applyQuaternion(cam.quaternion), r = V3(1, 0, 0).applyQuaternion(cam.quaternion);
  for (let i = 0; i < 160; i++) { const p = cam.position.clone().addScaledVector(f, rnd(5, 9)).addScaledVector(r, rnd(-6, 6)); p.y += rnd(3, 7); drop(p, V3(rnd(-1, 1), rnd(-1, 0), rnd(-1, 1)), rnd(0.05, 0.09), rnd(3, 4.5), CONF[i % 6], { g: 1.6, flat: 1 }); }
}
function updateDrops(dt) {
  for (let i = 0; i < N; i++) {
    const d = drops[i];
    if (d.life > 0) {
      d.life -= dt; d.vy -= d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.r += dt * 5;
      if (d.y < d.floor) d.life = 0;
      const s = d.size * clamp(d.life * 4, 0, 1);
      TQ.setFromEuler(TE.set(d.r, d.r * 0.7, 0)); TS.set(s, d.flat ? s * 0.15 : s * (1 + Math.min(1.3, Math.abs(d.vy) * 0.13)), s);
      if (!d.flat) TQ.identity();
      TM.compose(V3(d.x, d.y, d.z), TQ, TS);
    } else TM.makeScale(0, 0, 0);
    dm.setMatrixAt(i, TM);
  }
  dm.instanceMatrix.needsUpdate = true;
}

// ---------- Ting i badelandet ----------
function palm(x, y, z, h) {
  const g = new T.Group(); g.position.set(x, y, z);
  const lean = Math.sin(x * 3.1 + z) * 0.18;
  BF.fig.tube([[0, 0, 0], [lean * h * 0.3, h * 0.5, 0], [lean * h, h, 0]], 0.32, 0.19, mat(0x9a6b42, 0.9), g, 12);
  const leaf = mat(0x3fae4a, 0.7, { side: T.DoubleSide }), leaf2 = mat(0x62c94f, 0.7, { side: T.DoubleSide });
  for (let i = 0; i < 9; i++) {
    const L = h * 0.42 + 0.8, lg = new T.PlaneGeometry(0.95, L, 4, 8), pos = lg.attributes.position;
    for (let k = 0; k < pos.count; k++) { const v = (pos.getY(k) + L / 2) / L, u = pos.getX(k); pos.setXYZ(k, u * Math.sin(Math.min(1, v * 1.15 + 0.05) * Math.PI) * 1.2, 0.55 * Math.sin(v * 2.2) * L * 0.4 - v * v * L * 0.42 - Math.abs(u) * 0.45, v * L); }
    lg.computeVertexNormals(); const l = new T.Mesh(lg, i % 2 ? leaf : leaf2); l.castShadow = true; l.position.set(lean * h, h, 0); l.rotation.y = i * 0.698; g.add(l);
  }
  for (let i = 0; i < 3; i++) BF.fig.ball(mat(0x6a4326, 0.8), lean * h + Math.cos(i * 2.1) * 0.27, h - 0.22, Math.sin(i * 2.1) * 0.27, 0.2, 0.2, 0.2, g);
  return g;
}
function parasol(x, y, z, a, b) {
  const g = new T.Group(); g.position.set(x, y, z);
  const pole = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 3, 10), mat(0xffffff)); pole.position.y = 1.5; g.add(pole);
  const cg = new T.ConeGeometry(1.7, 0.8, 16, 1, true).toNonIndexed(), col = [], A = new T.Color(a), B = new T.Color(b);
  for (let i = 0; i < cg.attributes.position.count; i++) { const c = Math.floor(i / 6 / 2) % 2 ? A : B; col.push(c.r, c.g, c.b); }
  cg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); cg.computeVertexNormals();
  const top = new T.Mesh(cg, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8 })); top.position.y = 3; top.castShadow = true; g.add(top); return g;
}
const WHITEM = mat(0xffffff, 0.9);
function cloud(x, y, z, s) { const g = new T.Group(); g.position.set(x, y, z); const m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xbfdfff, emissiveIntensity: 0.35, fog: false }); for (const [a, b, r] of [[0, 0, 1], [1.1, -0.15, 0.75], [-1.15, -0.2, 0.7], [0.45, 0.45, 0.7], [-0.5, 0.35, 0.65], [1.9, -0.35, 0.45], [-1.9, -0.4, 0.42]]) { const o = BF.fig.ball(m, a * s, b * s, 0, r * s, r * s * 0.8, r * s * 0.8, g); o.castShadow = o.receiveShadow = false; } return g; }
// Snaut norsk fjell bak palmene: badelandet ligger jo i Norge.
function mountain(x, z, r, h) {
  const g = new T.ConeGeometry(r, h, 40, 14), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), v = (p.getY(i) + h / 2) / h, n = Math.sin(a * 5 + x) * 0.09 + Math.sin(a * 11 + v * 7) * 0.05 + Math.sin(a * 2 + z) * 0.1;
    const k = 1 + n * (1 - v); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) + Math.sin(a * 7 + v * 9) * h * 0.02 * (1 - v));
    const c = new T.Color(v + n * 0.7 > 0.66 ? 0xffffff : v > 0.38 + n ? 0x5f7396 : 0x3f8a4d); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const o = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); o.position.set(x, h / 2 - 3, z); return o;
}
function tiles(w, d, a, b, rep) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = a; x.fillRect(0, 0, 128, 128); x.fillStyle = b; x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64);
  x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 3; x.strokeRect(0, 0, 64, 64); x.strokeRect(64, 64, 64, 64); x.strokeRect(64, 0, 64, 64); x.strokeRect(0, 64, 64, 64);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(w / (rep || 3), d / (rep || 3)); t.anisotropy = 8;
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: t, roughness: 0.55 })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m;
}
function backdrop(g, cx, cz) {
  for (const [x, z, r, h] of [[-150, -180, 85, 75], [-60, -230, 90, 95], [45, -220, 100, 82], [150, -170, 80, 70], [210, -40, 80, 55], [-215, -40, 80, 60]]) g.add(mountain(cx + x, cz + z, r, h));
  for (const [x, y, z, s] of [[-70, 62, -120, 9], [30, 78, -140, 11], [95, 56, -110, 8], [-130, 80, -90, 10], [140, 75, -40, 9]]) g.add(cloud(cx + x, y, cz + z, s));
}

// ---------- Kamera og størrelse ----------
const view = { fov: 42 };
function resize() {
  const w = innerWidth, h = innerHeight;
  R.setPixelRatio(Math.min(devicePixelRatio || 1, view.low ? 1 : 1.75)); R.setSize(w, h, false);
  cam.aspect = w / h; applyFov();
}
// På høykant utvides synsfeltet, så det viktige midt i bildet alltid får plass.
function applyFov() { const a = cam.aspect, f = view.fov * Math.PI / 180; cam.fov = a >= 1.4 ? view.fov : Math.min(95, 2 * Math.atan(Math.tan(f / 2) * 1.4 / a) * 180 / Math.PI); cam.updateProjectionMatrix(); }
addEventListener('resize', resize);
const eyeP = V3(0, 3, 10), at = V3(0, 1, 0); let shake = 0;
function camTo(e, a, dt, speed) { const k = dt === 0 ? 1 : 1 - Math.exp(-dt * (speed || 4)); eyeP.lerp(e, k); at.lerp(a, k); }
function render(dt, t) {
  waterU.uT.value = t; updateDrops(dt);
  shake = Math.max(0, shake - dt * 1.4);
  cam.position.copy(eyeP); cam.position.x += Math.sin(t * 47) * shake * 0.16; cam.position.y += Math.sin(t * 61) * shake * 0.16;
  cam.lookAt(at); sky.position.copy(cam.position);
  R.render(scene, cam);
}
BF.stage = { scene, cam, R, water, waveY, drop, splash, confetti, sunAt, palm, parasol, cloud, mountain, tiles, backdrop, camTo, render, resize, view, applyFov, rnd, shake(k) { shake = k; }, dropsReset() { drops.forEach((d) => { d.life = 0; }); } };
resize();
})();
