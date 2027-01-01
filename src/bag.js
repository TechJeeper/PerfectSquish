// A new roll in its vacuum bag, on the bench and up close. You tear the top off along the notch, or you pick a spot and stab it.
// The film is sucked onto the spool until the first hole. Then the air rushes in from there and everything goes slack.
import * as THREE from 'three';
import { makeSpool } from './printer.js';
import { hookNormalMatrix } from './core.js';
import { canvasTex } from './textures.js';
const { PI, min, max, abs, sin, cos, exp, hypot, atan2, round, random } = Math, $ = id => document.getElementById(id);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
// The bag lying flat ("rest"): half width, bottom edge, tear line, top edge. Then the spool under it: height, and how much film goes down its side
const W = 166, Z1 = 168, ZT = -162, Z0 = -200, TOP = 68.6, RIM = 101.5, WALL = 34, SEAM = RIM + WALL, MOUTH = [136, 78, -136];
const RND = Float32Array.from({ length: 512 }, () => random() * 2 - 1), n1 = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return RND[i + s * 37 & 511] * (1 - u) + RND[i + 1 + s * 37 & 511] * u; };
// what lies under the film at a spot: the empty middle, bare filament in the windows of the flange and all around the side, plastic, or only bag
export function zoneAt(x, z) { const r = hypot(x, z); if (r < 27) return 'hub'; if (r > SEAM) return 'flap'; if (r > RIM + 5) return 'wind'; const a = ((atan2(z, x) / (PI / 3)) % 1 + 1) % 1; return r > 50 && r < 75 && a > .17 && a < .83 ? 'wind' : 'rim'; }
const windows = (r, x, z) => { const a = ((atan2(z, x) / (PI / 3)) % 1 + 1) % 1; return ss(47, 56, r) * ss(77, 68, r) * ss(.12, .27, a) * ss(.88, .73, a); };
const tri = v => abs(v - Math.floor(v) - .5) * 4 - 1; // flat, sharp, flat: what film does when it has to go somewhere
const WV = [[.0105, .004, 1], [-.0065, .0125, .9], [.019, -.011, .55], [.012, .024, .5], [-.033, .016, .3], [.027, .037, .26]].map(w => [...w, random()]);
const crum = (x, z) => { const q = x + 9 * tri(z * .013 + .2), v = z + 9 * tri(x * .011 + .6); let h = 0; for (const [a, b, k, f] of WV) h += k * tri(q * a + v * b + f); return h / 2; };
// where the edge of the bag ends up. The open end stands up behind the spool, the rest lies about
function rimPos(x, z) { const b = ss(70, ZT, z), c = crum(x * 1.3 + 50, z * 1.3), u = crum(z + 300, x); const e1 = exp(-(((x - W) / 75) ** 2 + ((z - Z1) / 75) ** 2)), e2 = exp(-(((x + W) / 60) ** 2 + ((z - 60) / 70) ** 2)), f = 1 - b; // one corner sticks up, one side is folded under
  return [x / W * MOUTH[0] * (1 - .05 * f) + 13 * u * f - 14 * e1 + 20 * e2, max(2, lerp(14 + 13 * c, MOUTH[1] + 3 * c, b ** 1.6) + 40 * e1 - 6 * e2), z * (z < 0 ? MOUTH[2] / ZT : .86) + 12 * c * f - 20 * e1]; }
// the film at a spot of the flat bag. k = 0 is vacuum tight, 1 has let go
function wrap(x, z, k) {
  const r = hypot(x, z), a = atan2(z, x), c = cos(a), s = sin(a);
  if (r <= RIM) { const y = TOP - 2.2 * windows(r, x, z) - 11 * ss(29, 16, r) + .35 * n1(a * 9 + r * .05, 2) * ss(40, 95, r); return [x, lerp(y, TOP + 5 + 3.4 * crum(x * .8, z * .8) * ss(RIM + 6, 60, r) - 3 * ss(70, RIM, r), k), z]; }
  const w = min(1, (r - RIM) / WALL), cr = crum(x, z), R = RIM + 1.2 + lerp(1.6 * w + 2.2 * max(0, cr) * ss(.15, 1, w), 13 * w ** 1.2 + 6 * cr * w, k), C = [c * R, TOP - 1 - w * WALL + lerp(0, 2, k), s * R]; if (r <= SEAM) return C;
  const q = min(W / max(1e-6, abs(c)), (s > 0 ? Z1 : -ZT) / max(1e-6, abs(s))), t = min(1, (r - SEAM) / (q - SEAM)), E = rimPos(c * q, s * q), m = (t * (1 - t)) ** .6 * (1.35 + .25 * k), back = ss(-60, ZT, z), e = crum(x * 1.15 + 20, z * 1.15 + 90);
  return [lerp(C[0], E[0], t) + c * m * 9 * e, max(1.5, lerp(C[1], E[1], t) + m * (19 * cr * (1 - .55 * back) - 7 * (1 - back))), lerp(C[2], E[2], t) + s * m * 9 * e * (1 - back) + m * 13 * cr * back];
}
function lid(x, z) { const E = rimPos(x, ZT), d = ZT - z, c = crum(x * 1.1, z * 1.1) - crum(x * 1.1, ZT * 1.1); return [E[0], E[1] + d * .78 + 2 * c, E[2] - d * .5 + 5 * c]; }

let creases = null;
function creaseMap() { // flat facets that meet in sharp folds, a few long pulled lines, and how white each fold has gone. It repeats
  if (creases) return creases; const N = 512, H = new Float32Array(N * N), T2 = 2 * PI / N, ws = Array.from({ length: 9 }, (_, n) => { const k = 1.6 + n * .8, a = random() * 2 * PI; return [round(cos(a) * k), round(sin(a) * k) || 1, 15 / k, random()]; });
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i + 17 * sin(j * T2 * 2 + 1) + 7 * sin((j + i) * T2 * 3), v = j + 17 * sin(i * T2 * 2 + 4) + 7 * sin((i - j) * T2 * 4); let h = 0; for (const [a, b, k, f] of ws) { const q = tri((a * u + b * v) / N + f); h += k * (q > 0 ? q : q * .35); } H[j * N + i] = h; }
  const D = new Uint8Array(N * N * 4), at = (x, y) => H[(y & 511) * N + (x & 511)]; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const gx = (at(i + 1, j) - at(i - 1, j)) * .5, gy = (at(i, j + 1) - at(i, j - 1)) * .5, l = hypot(gx, gy, 1), o = (j * N + i) * 4, cv = abs(at(i + 2, j) + at(i - 2, j) + at(i, j + 2) + at(i, j - 2) - 4 * at(i, j)); D[o] = 127.5 - gx / l * 127; D[o + 1] = 127.5 - gy / l * 127; D[o + 2] = 127.5 + 127 / l; D[o + 3] = min(255, max(0, cv - 1.1) * 70); }
  const t = creases = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// pulled lines: across the flange from window to rim, and slanting down the side. Each is a thin bright crease that fades at both ends
const F = n => n.toFixed(2);
const LINES = (() => { const o = [], g = (a, b, w) => o.push([...a, ...b, w]), at = (r, a) => [cos(a) * r, sin(a) * r]; for (let i = 0; i < 13; i++) { const a = i / 13 * 2 * PI + random() * .3, r = 24 + random() * 30; g(at(r, a), at(min(101, r + 30 + random() * 45), a + (random() - .5) * .7), .4 + random() * .6); } return o; })();
const SIDE = Array.from({ length: 22 }, (_, i) => { const u = (i + random() * .7) / 22 * 648 - 324, l = (random() - .5) * 40; return [u, random() * 8, u + l, 16 + random() * 22, .4 + random() * .6]; });
const seg = L => L.map(l => `cr = max(cr, line(q, vec4(${l.slice(0, 4).map(F).join(',')})) * ${F(l[4])});`).join('');
function filmMaterial(U) { // clear plastic: nearly nothing but reflections, milky where it is folded, doubled up or seen along its surface
  const m = new THREE.MeshPhysicalMaterial({ color: 0xf1f0fa, roughness: .13, ior: 1.95, normalMap: creaseMap(), side: THREE.DoubleSide, transparent: true, depthWrite: false, envMapIntensity: 1.5 }); m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rest; varying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = rest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vR; uniform float uGuide, uFade, uLoose; uniform vec2 uTorn;
      float line(vec2 p, vec4 s) { vec2 d = s.zw - s.xy; float h = dot(p - s.xy, d) / dot(d, d); if (h < 0. || h > 1.) return 0.; float o = ((p.x - s.x) * d.y - (p.y - s.y) * d.x) / length(d), k = 4. * h * (1. - h); return k * (smoothstep(.9, .15, abs(o)) + .28 * smoothstep(7., 0., o) * step(0., o)); }
      float pulled() { float r = length(vR), cr = 0.; if (r < ${F(RIM)}) { vec2 q = vR; ${seg(LINES)} } else if (r < ${F(SEAM + 6)}) { vec2 q = vec2(atan(vR.y, vR.x) * 103., r - ${F(RIM)}); ${seg(SIDE)} } return cr; }
      float crisp() { float r = length(vR); return mix(mix(.34, .5, smoothstep(${F(RIM)}, ${F(RIM + 8)}, r)) + .25 * uLoose, 1., smoothstep(${F(SEAM - 14)}, ${F(SEAM + 8)}, r)); }`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * crisp();')).replace('#include <opaque_fragment>', `
      float ex = ${F(W)} - abs(vR.x), e = min(ex, min(${F(Z1)} - vR.y, vR.y - ${F(Z0)})); if (abs(vR.y - ${F(ZT)}) < 4.5 - ex * .9) discard;
      float two = smoothstep(${F(SEAM - 4)}, ${F(SEAM + 12)}, length(vR)), seal = smoothstep(7., 6., e), cz = crisp(), pl = pulled(), fold = texture2D(normalMap, vNormalMapUv).a * cz, nv = abs(dot(normal, normalize(vViewPosition)));
      float a = clamp(.025 + .07 * two + (.28 + .2 * two) * pow(1. - nv, 2.5) + .26 * fold + .34 * pl * (1. - .6 * uLoose) + .05 * smoothstep(60., 100., length(vR)) * (1. - two) + seal * .1 + .3 * smoothstep(1.1, .2, e), 0., .8); vec3 col = totalDiffuse * a + totalSpecular * (1. + .7 * two);
      if (uGuide > 0. && abs(vR.y - ${F(ZT)}) < 1.2 && fract(vR.x / 11.) < .58 && (vR.x < uTorn.x || vR.x > uTorn.y)) { float g = uGuide; col = mix(col, vec3(.05, .9, .75), g); a = mix(a, 1., g); }
      gl_FragColor = vec4(col, a) * uFade;`); };
  m.customProgramCacheKey = () => 'bagfilm'; return m;
}
export class VacuumBag {
  constructor(st, f) {
    this.st = st; const S = this.scene = new THREE.Scene(), low = st.q.name === 'low'; S.background = st.scene.background; S.environment = st.env.texture; S.environmentIntensity = .62; this.cam = new THREE.PerspectiveCamera(28, 1, 20, 4000); this.own = [];
    // the same three lights as the workshop, so nothing has to be compiled again
    for (const [l, p, k] of [[st.key, [-420, 560, 120], .62], [st.rim, [560, 420, -160], .8]]) { const c = l.clone(); c.target = new THREE.Object3D(); c.position.set(...p); c.intensity = l.intensity * k; S.add(c, c.target); this.own.push(c); } S.add(new THREE.PointLight(0xfff4e6, 0, 10, 2));
    const room = st.room.root, src = room.children.filter(o => o.isMesh && o.geometry.parameters?.width), flat = (o, w, h, y, rz, uv) => { const g = new THREE.PlaneGeometry(w, h); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(4).fill(.9), 1)); uv && g.attributes.uv.array.forEach((v, i, a) => { a[i] = v * uv[i & 1]; }); const m = new THREE.Mesh(g, o.material); m.rotation.set(-PI / 2, 0, rz); m.position.y = y; m.receiveShadow = true; hookNormalMatrix(m); S.add(m); this.own.push(g); };
    flat(src[0], 2600, 4200, -3.2, 0, [2600 / 1400, 6]); const mat = src.find(o => o.geometry.parameters.width === 420); if (mat) flat(mat, 640, 442, -.2, -.02);
    const sp = this.sp = makeSpool(st.M, 0xffffff, .97, 3); sp.paint(f); sp.group.position.y = 34; S.add(sp.group); sp.group.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    const card = (tex, w, h, x, y, z, rz, bend = 0) => { const g = new THREE.PlaneGeometry(w, h, 10, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, bend * (1 - (2 * p.getX(i) / w) ** 2) * (1 - (2 * p.getY(i) / h) ** 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: .75 })); m.rotation.set(-PI / 2, 0, rz); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = bend > 0; S.add(m); this.own.push(g, m.material, tex); return m; };
    this.pack = card(canvasTex(256, 180, (c, w, h) => { c.fillStyle = '#eef0ee'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b4f8a'; c.textAlign = 'center'; c.font = '700 54px "Barlow Condensed"'; c.fillText('SILICA GEL', w / 2, 72); c.fillStyle = '#b3261e'; c.font = '700 40px "Barlow Condensed"'; c.fillText('DO NOT EAT', w / 2, 120); c.fillStyle = '#1b4f8a'; c.font = '500 24px "Barlow Condensed"'; c.fillText('(or print)', w / 2, 152); }), 38, 26, 0, TOP - 17, 2, .5, 4);
    this.U = { uGuide: { value: 0 }, uFade: { value: 1 }, uLoose: { value: 0 }, uTorn: { value: new THREE.Vector2(999, -999) } }; this.film(low ? 176 : 264); this.strip(); this.skirt(); this.knife(f);
    this.T = 0; this.air = -1; this.hole = [0, 0]; this.k = 0; this.phase = 'idle'; this.front = null; this.path = []; this.shape(true);
  }
  film(n) { // rings around the spool that end on the edge of the bag
    const R = [0, 8, 14, 18, 22, 26, 30, 38, 46, 51, 56, 62, 68, 73, 78, 86, 94, 99, RIM, 103, 106, 110, 114, 118, 122, 126, 130, SEAM], E = Array.from({ length: 17 }, (_, i) => (i + 1) / 17), A = Array.from({ length: n }, (_, i) => i / n * 2 * PI - PI); for (const [x, z] of [[W, Z1], [-W, Z1], [W, ZT], [-W, ZT]]) { const a = atan2(z, x); A[A.reduce((b, v, i) => abs(v - a) < abs(A[b] - a) ? i : b, 0)] = a; }
    const P = [], I = [], m = R.length + E.length; for (let j = 0; j < m; j++) for (const a of A) { const c = cos(a), s = sin(a), q = min(W / max(1e-6, abs(c)), (s > 0 ? Z1 : -ZT) / max(1e-6, abs(s))), r = j < R.length ? R[j] : lerp(SEAM, q, E[j - R.length]); P.push(c * r, s * r); }
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); } this.f = this.mesh(P, I);
  }
  skirt() { const n = 160, P = [], I = []; for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; P.push(cos(a) * (RIM + 7 + j * 5), sin(a) * (RIM + 7 + j * 5)); } for (let j = 0; j < 5; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, b, a + n, b, b + n, a + n); }
    this.u = this.mesh(P, I, (x, z, k) => { const r = hypot(x, z), w = (r - RIM - 7) / 25, c = crum(x * 1.4 + 70, z * 1.4 + 30), R = RIM + 1.4 + lerp(1.4 + 2.5 * max(0, c) * sin(w * PI), 9 * (1 - w) + 4 * c, k); return [x / r * R, 1.5 + w * (TOP - WALL - 2.5), z / r * R]; }); this.u.m.renderOrder = 4; }
  strip() { const X = 120, Y = 10, P = [], I = []; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) P.push(-W + i / X * W * 2, lerp(ZT, Z0, j / Y)); for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i; I.push(a, a + 1, a + X + 1, a + 1, a + X + 2, a + X + 1); } this.s = this.mesh(P, I); }
  mesh(P, I, pos) {
    const g = new THREE.BufferGeometry(), N = P.length / 2, uv = new Float32Array(N * 2); for (let i = 0; i < N; i++) { uv[i * 2] = P[i * 2] / 190; uv[i * 2 + 1] = P[i * 2 + 1] / 190; } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('rest', new THREE.BufferAttribute(new Float32Array(P), 2)); g.setIndex(I);
    const U = { ...this.U, uFade: { value: 1 } }, m = new THREE.Mesh(g, filmMaterial(U)); m.frustumCulled = false; m.renderOrder = 5; this.scene.add(m); this.own.push(g, m.material); const at = k => { const o = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const x = P[i * 2], z = P[i * 2 + 1]; o.set(pos ? pos(x, z, k) : z < ZT - 1e-4 || this.f ? lid(x, z) : wrap(x, z, k), i * 3); } return o; }; return { m, g, P, N, U, a: at(0), b: at(1) };
  }
  knife() {
    const g = this.kn = new THREE.Group(), h = this.kb = new THREE.Group(), sh = new THREE.Shape([[0, 0], [9, 17], [9, 62], [-9, 62], [-9, 26]].map(p => new THREE.Vector2(...p))), bl = new THREE.ExtrudeGeometry(sh, { depth: .9, bevelEnabled: false }), put = (geo, m, y, z = 0, x = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; h.add(q); this.own.push(geo, m); };
    put(bl, new THREE.MeshStandardMaterial({ color: 0xc9ced2, roughness: .22, metalness: 1 }), 0, -.45); const lines = new THREE.MeshStandardMaterial({ color: 0x6d7376, roughness: .5, metalness: .8 }); for (const y of [34, 46]) { const q = new THREE.BoxGeometry(18.4, .6, 1.2); put(q, lines, y); h.children.at(-1).rotation.z = .35; }
    const r = new THREE.Shape(); r.moveTo(-13, 0); r.lineTo(13, 0); r.quadraticCurveTo(17, 60, 13, 128); r.quadraticCurveTo(0, 138, -13, 128); r.quadraticCurveTo(-17, 60, -13, 0); put(new THREE.ExtrudeGeometry(r, { depth: 11, bevelSize: 3, bevelThickness: 3, bevelSegments: 4, curveSegments: 14 }), new THREE.MeshPhysicalMaterial({ color: 0x0f8f83, roughness: .4, clearcoat: .3 }), 56, -5.5); const s = new THREE.MeshStandardMaterial({ color: 0x17191a, roughness: .6 }); put(new THREE.BoxGeometry(9, 62, 2.4), s, 118, 8.6); put(new THREE.BoxGeometry(13, 16, 5), s, 100, 10);
    h.rotation.set(-.42, .35, -.5); g.add(h); g.visible = false; this.scene.add(g);
  }
  // the camera looks at whatever part of the screen the card leaves free
  aim(w, h, card) {
    const c = this.cam, side = card && card.width < w * .55 && h < 520, L = side ? w - card.left : 0, B = card && !side ? h - card.top : 0, T = this.phase === 'tear' ? 62 : 0, fw = max(120, w - L - 16), fh = max(150, h - B - T - (w < h ? 30 : 12)), t = Math.tan(c.fov * PI / 360), p = w < h ? .84 : .72, d = max(284 / 2 / t * h / fh, 306 / 2 / (t * w / h) * w / fw) + 40; c.aspect = w / h; c.position.set(0, 46 + sin(p) * d, -6 + cos(p) * d); c.lookAt(0, 46, -6); c.setViewOffset(w, h, L / 2, (B - T) / 2, w, h); c.updateProjectionMatrix(); this.d = d;
  }
  spot(px, py, w, h) { const r = this.ray ||= new THREE.Raycaster(), c = this.cam; c.updateMatrixWorld(); r.setFromCamera(new THREE.Vector2(px / w * 2 - 1, 1 - py / h * 2), c); const o = r.ray, k = (MOUTH[1] - o.origin.y) / o.direction.y; return [(o.origin.x + o.direction.x * k) * W / MOUTH[0], ZT + (o.origin.z + o.direction.z * k - MOUTH[2])]; }
  // the slide bar over the bag, like the one for flexing the plate: the knob is where the tear is, the lit end is where it goes
  bar(w, h, held) {
    let e = $('tear'); const on = this.phase === 'tear' && this.fly === undefined && !this.auto; if (!on) { e?.remove(); this.rail = null; return; } if (!e) { e = document.createElement('section'); e.id = 'tear'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<p>Slide to tear</p><div><s></s><i class="zl"></i><i class="zr"></i><u></u><b></b></div>'; $('modal').append(e); }
    const v = new THREE.Vector3(), at = (x, y, z) => { v.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }; this.cam.updateMatrixWorld(); const a = at(-MOUTH[0], MOUTH[1], MOUTH[2]), b = at(MOUTH[0], MOUTH[1], MOUTH[2]), x0 = max(44, a[0]), x1 = min(w - 44, b[0]), r = e.lastChild, D = this.dir || 1, k = this.front === null ? 0 : (this.front + W) / (2 * W), H = e.offsetHeight, top = max(6, at(0, MOUTH[1] + 34, MOUTH[2] - 20)[1] - H - 12); this.rail = { x0, x1, top, bot: top + H };
    e.style.width = x1 - x0 + 60 + 'px'; e.style.transform = `translate(${x0 - 30}px,${top}px)`; r.style.width = x1 - x0 + 'px'; r.children[1].style.width = r.children[2].style.width = '26px'; e.className = D > 0 ? 'gr' : 'gl'; r.children[3].style.left = (D > 0 ? 100 : 0) + '%'; r.children[4].style.left = (this.front === null ? 0 : k * 100) + '%'; r.children[4].className = held ? 'hit' : '';
  }
  // where on the tear line the pointer is, on the bag itself or on the slide bar
  grab(px, py, w, h) { const r = this.rail; if (this.onBar && r) return [(px - r.x0) / (r.x1 - r.x0) * 2 * W - W, ZT + (py - this.barY) * .5]; return this.spot(px, py, w, h); }
  // the bit of film under the pointer, nearest to the eye
  pick(px, py, w, h) { const c = this.cam, v = new THREE.Vector3(); c.updateMatrixWorld(); let best = null, bd = 1e9; for (const q of [this.f, this.s]) { const A = q.g.attributes.position.array; for (let i = 0; i < q.N; i++) { v.set(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]); const far = v.distanceTo(c.position); v.project(c); const d = hypot((v.x + 1) / 2 * w - px, (1 - v.y) / 2 * h - py); if (d > 13) continue; const k = d * 4 + far; if (k < bd) { bd = k; best = { q, i }; } } } return best; }
  point(b, p = new THREE.Vector3(), n = new THREE.Vector3()) { p.fromArray(b.q.g.attributes.position.array, b.i * 3); n.fromArray(b.q.g.attributes.normal.array, b.i * 3); if (n.dot(new THREE.Vector3().subVectors(this.cam.position, p)) < 0) n.negate(); return [p, n]; }
  hold(b, lift) { const [p, n] = this.point(b), up = new THREE.Vector3(0, 1, 0), d = n.multiplyScalar(.7).add(up).normalize(); this.kn.position.copy(p).addScaledVector(d, lift); this.kn.quaternion.setFromUnitVectors(up, d); }
  puncture(x, z) { this.hole = [x, z]; this.air = 0; this.sp0 = [x, z]; }
  edge(x) { const P = this.path; if (!P.length) return ZT; const i = clamp(round((x + W) / 2), 0, W); return P[i] ?? ZT; }
  shape() {
    const { front: F, dir: D } = this, hx = this.hole[0], hz = this.hole[1], go = this.air >= 0, t = max(0, this.air); this.U.uLoose.value = go ? ss(0, .7, t) : 0;
    for (const q of [this.f, this.s, this.u]) {
      if (q === this.s && !q.m.visible) continue; const A = q.g.attributes.position.array, P = q.P;
      for (let i = 0; i < q.N; i++) {
        const X = P[i * 2], Z = P[i * 2 + 1], d = hypot(X - hx, Z - hz); let x = q.a[i * 3], y = q.a[i * 3 + 1], z = q.a[i * 3 + 2];
        if (go) { const k = ss(0, 1, (t * 520 - d) / 150), w = k * (1 - .12 * exp(-t * 3) * sin(t * 15 + d * .05)); x = lerp(x, q.b[i * 3], w); y = lerp(y, q.b[i * 3 + 1], w); z = lerp(z, q.b[i * 3 + 2], w); }
        if (F !== null && q !== this.u) { const jag = (this.edge(X) - ZT) * (q === this.f ? ss(-135, ZT, Z) : ss(ZT - 26, ZT, Z)); y -= jag * .78; z += jag * .5;
          if (q === this.f) { const o = 15 * exp(-(Z - ZT) / 20) * ss(W, W - 60, abs(X)) * (this.open || 0); y -= o * .25; z += o; }
          else { const s = D > 0 ? F - X : X - F; if (s > 0) { const R = 24, m = min(s / R, 1.95), o = s - m * R, rx = R * sin(m) + o * cos(m), ry = R * (1 - cos(m)) + o * sin(m); x = (F - D * rx) * MOUTH[0] / W; z += ry * .6; y += ry * .75; } const fl = this.fly || 0; if (fl) { x += D * fl * 190; y += fl * 130 - fl * fl * 60; z += fl * 40; } } }
        A[i * 3] = x; A[i * 3 + 1] = y; A[i * 3 + 2] = z;
      }
      q.g.attributes.position.needsUpdate = true; q.g.computeVertexNormals();
    }
  }
  // a cut in the film, with its lips folded open
  slit(b) {
    const g = new THREE.Group(), lens = (w, h) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.quadraticCurveTo(0, h, w, 0); s.quadraticCurveTo(0, -h, -w, 0); return new THREE.ShapeGeometry(s, 12); }, add = (geo, o, y) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, depthTest: false, ...o })); m.rotation.x = -PI / 2; m.position.y = y; m.renderOrder = 8; g.add(m); this.own.push(geo, m.material); }; add(lens(17, 9), { color: 0xffffff, opacity: .42 }, .1); add(lens(15.5, 6), { color: 0x050606, opacity: .82 }, .2); this.cutAt = b; this.cutPose(g); g.scale.setScalar(.2); this.scene.add(g); this.cut = g;
    const n = 16, p = new Float32Array(n * 6), v = Array.from({ length: n }, () => { const b = random() * 2 * PI, u = .25 + random() * .5; return [cos(b) * u, 1, sin(b) * u, 110 + random() * 160, random() * .35]; }), pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3)); const l = new THREE.LineSegments(pg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false })); l.position.copy(g.position); l.quaternion.copy(g.quaternion); l.renderOrder = 9; l.frustumCulled = false; this.scene.add(l); this.jet = { l, v, t: 0 }; this.own.push(pg, l.material);
  }
  cutPose(g) { const [p, n] = this.point(this.cutAt); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); g.rotateY(.6); g.position.copy(p).addScaledVector(n, .8); }
  step(dt) {
    this.T += dt; let ch = false; const t = this.T; this.U.uGuide.value = this.phase === 'tear' ? .55 + .3 * sin(t * 4) : 0;
    if (this.air >= 0 && this.air < 2.6) { this.air += dt; ch = true; } if (this.fly !== undefined && this.s.m.visible) { this.fly += dt * 1.7; this.s.U.uFade.value = clamp(1.6 - this.fly * 1.5); if (this.fly > 1.05) this.s.m.visible = false; this.open = min(1, (this.open || 0) + dt * 2); ch = true; } if (this.moved) { ch = true; this.moved = false; }
    if (this.stabT !== undefined) { const q = this.stabT += dt, [x, z] = [this.at.q.P[this.at.i * 2], this.at.q.P[this.at.i * 2 + 1]], lift = q < .16 ? lerp(46, 74, ss(0, .16, q)) : q < .23 ? lerp(74, -15, (q - .16) / .07) : q < .52 ? -15 + sin((q - .23) * 40) * exp(-(q - .23) * 12) * 2 : lerp(-15, 190, ss(.52, 1.05, q)); this.hold(this.at, lift); if (q > .21 && !this.cut) { this.slit(this.at); this.puncture(x, z); this.onHit?.(); } if (q > 1.05) { this.kn.visible = false; this.stabT = undefined; } }
    if (this.cut) { const c = this.cut; c.scale.setScalar(min(1, c.scale.x + dt * 7)); this.cutPose(c); }
    if (this.jet) { const j = this.jet, A = j.l.geometry.attributes.position.array; j.t += dt; j.v.forEach((v, i) => { const q = max(0, j.t - v[4]), s = v[3] * q * exp(-q * 1.6), e = max(0, s - 13); for (let k = 0; k < 3; k++) { A[i * 6 + k] = v[k] * s; A[i * 6 + 3 + k] = v[k] * e; } }); j.l.geometry.attributes.position.needsUpdate = true; j.l.material.opacity = .5 * clamp(1 - j.t / .8); if (j.t > .8) { j.l.visible = false; this.jet = null; } }
    if (ch) this.shape();
  }
  dispose() { for (const o of this.own) o.dispose?.(); this.sp.group.traverse(o => { o.geometry?.dispose(); }); this.sp.mat.dispose(); this.sp.capMat.dispose(); }
}

// Two camps. Where you stab and how straight you tear shifts the odds, and the internet does the rest. Reputation on the left.
const SAID = {
  hub: [[3, 'Pssssht. You posted the hiss. It has been looped four thousand times.'], [2, 'Straight through the empty middle. The Layer Lines server salutes you.'], [1, 'Right through the hole in the roll. Textbook.'], [0, 'Pssht. Nobody saw it. It was still the best part of the day.']],
  wind: [[3, 'Blade to bare filament, and not a scratch. The clip is everywhere.'], [0, 'Close. One winding has a story to tell now.'], [-1, 'You nicked a winding. It will snap in the middle of the night.'], [-2, 'You nicked the top winding. The photo is going round.']],
  rim: [[2, 'One clean stab on the flange. The Layer Lines server salutes you.'], [0, 'Clonk. You hit the spool. The spool is fine.'], [0, 'Pssht. Nobody saw it. It was still the best part of the day.'], [-1, 'That was a reusable bag. Somebody in the comments noticed.']],
  flap: [[2, 'You only hit bag. Safety first, drama second. People like that.'], [1, 'Nowhere near the filament. A careful stab is still a stab.'], [0, 'A long, sad wheeze. Nothing happened.'], [-1, 'That was a reusable bag. Somebody in the comments noticed.']],
  straight: [[3, 'You kept the bag and put a half roll in it. Your storage post got pinned.'], [2, 'Bag saved, desiccant saved. The dry-box people nod slowly.'], [1, 'One straight tear. Oddly satisfying, says everybody.'], [0, 'Rrrip. Nothing happened. Very responsible.']],
  crooked: [[1, 'It looks like a raccoon opened it. People relate.'], [0, 'Not straight, but open is open.'], [-1, 'You filmed it and did not stab. The top comment just says “coward”.'], [-2, 'That bag will never close again. The dry-box people looked away.']],
};
export const Bags = {
  // every new roll comes vacuum packed, and how you get in is a matter of public record
  unbag(id, then) {
    this.bagEnd(); this.bag = { id, then }; const f = this.fil(id); try { this.bagG = new VacuumBag(this.st, f); } catch (e) { console.warn(e); this.bagG = null; }
    this.bagCard(`<h2>Stab or no stab?</h2><p>${f.name}, vacuum packed and hard as a brick. The community has opinions about what you do next.</p><div class="foot" style="padding:0;border:0"><button data-a="bag" data-v="tear">Tear it open</button><button class="go" data-a="bag" data-v="knife">Stab it</button></div>`);
  },
  bagCard(h) { this.modal(h); const m = $('modal'); if (!this.bagG) return; m.classList.add('bagm'); const i = document.createElement('i'); i.id = 'bagHit'; m.prepend(i); this.bagInput(i); this.bagFit(); },
  bagFit() { this.bagG?.aim(this.w, this.h, $('modal').querySelector(':scope>div')?.getBoundingClientRect()); },
  bagEnd() { const m = $('modal'); m.classList.remove('bagm'); const g = this.bagG; this.bagG = null; g?.dispose(); this.photoN = 0; },
  bagAct(v) {
    const B = this.bag, G = this.bagG; if (!B) return; if (v === 'load') { this.bag = null; this.bagEnd(); $('modal').hidden = true; B.then?.(); return; }
    if (v === 'tear' || v === 'knife') { if (B.pick) return; B.pick = v; if (!G) { B.zone = v === 'tear' ? 'straight' : 'rim'; return this.bagDone(v === 'tear' ? 'open' : 'stab'); } G.phase = v; this.snd.play('tap'); this.bagHint(v === 'tear' ? 'Grab the top of the bag at one edge and drag it across.' : matchMedia('(hover:hover)').matches ? 'Click where the blade should go in.' : 'Tap where the blade should go in.'); }
    if (v === 'auto' && G && !B.how) { if (G.phase === 'tear') { G.dir ||= 1; G.front ??= -W; G.auto = 1; } else if (G.stabT === undefined) { const R = G.cam, q = new R.position.constructor((random() - .5) * 150, TOP, (random() - .5) * 150).project(R); this.bagStab(G.pick((q.x + 1) / 2 * this.w, (1 - q.y) / 2 * this.h, this.w, this.h)); } }
  },
  bagHint(t) { const h = $('bagT'); if (h) { h.textContent = t; return; } this.bagCard(`<p id="bagT" role="status">${t}</p><button data-a="bag" data-v="auto">Do it for me</button>`); },
  bagInput(el) {
    let on = null; const P = e => [e.clientX, e.clientY, this.w, this.h], G = () => this.bagG;
    el.addEventListener('pointerdown', e => { const g = G(); if (!g) return; e.preventDefault(); this.snd.start(); try { el.setPointerCapture(e.pointerId); } catch { } on = e.pointerId;
      if (g.phase === 'tear' && !g.auto && g.fly === undefined) { const r = g.rail; g.onBar = !!r && e.clientY > r.top - 8 && e.clientY < r.bot + 6; g.barY = e.clientY; const [x, z] = g.grab(...P(e)); if (abs(z - ZT) > 42 || (g.front === null ? abs(x) < 95 : abs(x - g.front) > 65)) { on = null; return this.bagHint(g.front === null ? 'Start at an edge, where the dotted line begins.' : 'Grab it where the tear stopped.'); } if (g.front === null) { g.dir = x < 0 ? 1 : -1; g.front = -g.dir * W; g.path = []; } g.want = [x, z]; g.let = 0; }
      if (g.phase === 'knife') this.bagAim(...P(e), e.pointerType !== 'mouse'); });
    el.addEventListener('pointermove', e => { const g = G(); if (!g) return; if (g.phase === 'tear' && on === e.pointerId && g.front !== null && !g.auto) g.want = g.grab(...P(e)); else if (g.phase === 'knife' && g.stabT === undefined && !g.cut && (e.pointerType === 'mouse' || on === e.pointerId)) this.bagAim(...P(e)); });
    const up = e => { const g = G(); if (!g || on !== e.pointerId) return; on = null; if (g.phase === 'tear') { if (g.want && g.fly === undefined) { g.want = g.grab(...P(e)); g.let = 1; } } else if (g.phase === 'knife' && e.type === 'pointerup') { this.bagStab(g.pick(...P(e))); } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  },
  bagAim(px, py, w, h) { const g = this.bagG; if (g.stabT !== undefined || g.cut) return; const b = g.pick(px, py, w, h); if (b) { g.kn.visible = true; g.hold(b, 46); } },
  bagStab(b) { const g = this.bagG; if (!g || g.phase !== 'knife' || g.stabT !== undefined || g.cut) return; if (!b) return this.bagHint('That is the bench. Aim for the bag.'); this.bag.zone = zoneAt(b.q.P[b.i * 2], b.q.P[b.i * 2 + 1]); g.at = b; g.kn.visible = true; g.stabT = 0; g.onHit = () => { this.snd.play('stab'); navigator.vibrate?.(30); }; $('modal').querySelector('[data-v=auto]')?.setAttribute('disabled', ''); },
  bagTick(dt) {
    const g = this.bagG; if (!g) return; if ($('modal').hidden) return this.bagAct('load');
    if (g.phase === 'tear' && g.front !== null && g.fly === undefined && (g.want || g.auto)) { // the tear follows your hand, and so does its edge
      const D = g.dir, [x, z] = g.auto ? [D * 999, ZT] : g.want, f0 = g.front, f1 = clamp(D > 0 ? max(f0, min(x, f0 + 430 * dt)) : min(f0, max(x, f0 - 430 * dt)), -W, W); if (f1 !== f0) { const tz = clamp(z, ZT - 15, ZT + 22); for (let q = Math.ceil((min(f0, f1) + W) / 2); q <= (max(f0, f1) + W) / 2; q++) { const last = g.path[q - D] ?? ZT; g.path[q] = lerp(last, tz, .16) + (random() - .5) * 1.1; } g.front = f1; g.moved = true; g.U.uTorn.value.set(D > 0 ? -999 : f1, D > 0 ? f1 : 999); if (((f1 * .14) | 0) !== ((f0 * .14) | 0)) { this.snd.burst(1900 + random() * 1700, 1.4, .05, .22); this.snd.burst(5200, .8, .03, .1); }
        if (g.air < 0 && abs(f1 + D * W) > 62) { g.hole = [-D * 100, ZT]; g.air = 0; g.open = 0; this.snd.burst(5200, .6, .75, .22); } if (D * f1 > W - 9) { g.front = D * W; g.fly = 0; const p = g.path.filter(v => v !== undefined), s = p.reduce((a, v) => a + abs(v - ZT), 0) / max(1, p.length); this.bag.zone = s < 4.2 ? 'straight' : 'crooked'; this.snd.play('zip'); } } }
    if (g.let && g.fly === undefined && (f => g.dir > 0 ? f >= min(W, g.want[0]) - .1 : f <= max(-W, g.want[0]) + .1)(g.front)) { g.let = 0; g.want = null; this.bagHint('Keep going. Grab it where the tear stopped.'); } // the film catches up with your hand first
    g.bar(this.w, this.h, g.want && !g.let); g.step(dt); if (!this.bag.how && (g.fly > .75 || g.cut && g.air > .75)) this.bagDone(g.cut ? 'stab' : 'open');
  },
  bagDraw() { const st = this.st, p = st.pipe; this.photoN = 0; st.r.info.reset(); p.aperture = 0; p.focus = this.bagG.d; p.exposure = 1.06; p.render(this.bagG.scene, this.bagG.cam, this.t); },
  bagDone(v) {
    const B = this.bag; if (!B || B.how || v !== 'open' && v !== 'stab') return; B.how = v; const L = SAID[B.zone] || SAID[v === 'stab' ? 'rim' : 'straight'];
    const [n, t] = L[random() * L.length | 0], r0 = this.save.rep; if (n) this.addRep(n); const d = this.save.rep - r0;
    this.bagCard(`<h2>${v === 'stab' ? 'Stabbed' : 'Opened'}</h2><p>${t}</p><p class="${d > 0 ? 'good' : d < 0 ? 'warn' : ''}"><b>${d ? `${d > 0 ? '+' : '−'}${abs(d)} reputation` : 'No change in reputation'}</b></p><button class="go" data-a="bag" data-v="load">Load the roll</button>`); $('modal').querySelector('.go').focus({ preventScroll: true });
  },
};
