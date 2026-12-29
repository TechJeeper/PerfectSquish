// Zed and Zee, sculpted: signed distance fields for skin, hair and knitwear, turned into meshes once and kept.
// Units are scene units, y up, z towards the camera.
import * as THREE from 'three';
import { Kit, material, hookNormalMatrix } from './core.js';
import { netSDF, keepGeo } from './props.js';
import { rbox, bcyl } from './printer.js';

const { PI, sin, cos, min, max, abs, sqrt, atan2, exp, random } = Math, hypot = (a, b, c = 0) => sqrt(a * a + b * b + c * c), // Math.hypot is several times slower
  clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const U = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, cut = (a, b, k) => -U(-a, b, k);
const ell = (x, y, z, a, b, c) => { const p = hypot(x / a, y / b, z / c), q = hypot(x / a / a, y / b / b, z / c / c); return p < 1e-6 ? -min(a, b, c) : p * (p - 1) / q; };
const cap = (x, y, z, a, b, c, d, e, f, r, R = r) => { const u = d - a, v = e - b, w = f - c, t = clamp(((x - a) * u + (y - b) * v + (z - c) * w) / (u * u + v * v + w * w)); return hypot(x - a - u * t, y - b - v * t, z - c - w * t) - r - (R - r) * t; };
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

// ---- heads. The chin sits near y 20, the crown near y 220
const skull = (x, y, z, i) => {
  const ax = abs(x); let d = ell(x, y - 128, z + 8, i ? 82 : 85, 92, 90); d = U(d, i ? ell(x, y - 68, z - 14, 56, 54, 62) : ell(x, y - 66, z - 14, 64, 56, 62), 44); d = U(d, ell(ax - 40, y - 84, z - 50, 30, 28, 30), 26); return U(d, hypot(x, y - (i ? 27 : 28), z - (i ? 58 : 56)) - (i ? 14 : 21), 30);
};
const face = i => (x, y, z) => {
  const ax = abs(x); let d = skull(x, y, z, i);
  d = U(d, cap(ax, y, z, 10, 146, 76, 44, 148, 58, i ? 9 : 12), 26); d = cut(d, ell(ax - 33, y - 118, z - 92, 23, 19, 24), 16); // brow, eye socket
  d = U(d, cap(x, y, z, 0, 130, 78, 0, i ? 92 : 90, i ? 97 : 102, i ? 6 : 8, i ? 11 : 13.5), 14); d = U(d, hypot(ax - (i ? 9 : 11), y - (i ? 87 : 85), z - (i ? 90 : 93)) - (i ? 7 : 8), 8); d = cut(d, hypot(ax - 6, y - 78, z - 98) - 3, 5); // nose
  let e = ell(ax - 88, y - 106, z + 6, 9, 25, 17); e = cut(e, ell(ax - 97, y - 108, z - 1, 8, 15, 10), 6); d = U(d, e, 9);
  d = U(d, ell(x, y - 57, z - 82, 22, 14, 14), 16); // muzzle
  return U(d, cap(x, y, z, 0, 50, -14, 0, -70, -20, i ? 36 : 45, i ? 42 : 54), 24);
};
const beard = (x, y, z) => {
  const ax = abs(x), a = atan2(x, z), wave = 1.7 * sin(a * 34 + sin(y * .11) * 1.7) + 1.1 * sin(a * 59 - y * .16), full = 12 * ss(100, 40, y) + 4; let d = skull(x, y, z, 0) - full - wave; d = U(d, ell(x, y - 16, z - 62, 40, 24, 32) - wave, 22);
  const line = 58 + max(0, ax - 34) * 1.25; d = max(d, (y - line - 3 * sin(a * 30)) * .75, -z - 6 - (y - 60) * .1); d = cut(d, ell(x, y - 57, z - 108, 17, 9, 26), 7);
  const st = U(cap(ax, y, z, 5, 75, 101, 24, 69, 95, 8.5, 7.5), cap(ax, y, z, 24, 69, 95, 40, 55, 80, 7.5, 3), 6) - .9 * sin(ax * .9 + y * .55) ; return U(d, st, 5);
};
const AN = (a, b, k) => -U(-a, -b, k); // rounded intersection
const curl = (x, y, z) => { const q = .115; return 5.5 * sin(x * q + 2.1 * sin(y * q * .8)) * sin(y * q + 1.7 * sin(z * q * .9)) * sin(z * q + 1.9 * sin(x * q * .7)) + 1.8 * sin(x * .31 + y * .17) * sin(y * .29 - z * .21) * sin(z * .33); };
const cap2 = (x, y, z) => { // a cap worn backwards
  const ax = abs(x), Z = z + 10, yy = y - z * .11, a = atan2(x, Z), seam = 1.3 * exp(-(((a / (PI / 3) + 9) % 1 - .5) ** 2) * 260); let d = AN(ell(x, yy - 152, Z, 95, 80, 101) + seam, 152 - yy, 8);
  d = U(d, hypot(max(abs(hypot(x / .94, Z) - 99) - 1.5, 0), max(abs(yy - 155) - 5, 0)) - 2.5, 4); const by = y - 134 + ax * ax * .0042 + (z + 90) * -.10; d = U(d, max(hypot(x / 78, (z + 92) / 84) * 80 - 80, abs(by) - 3.5, z + 84) * .8, 5); return U(d, hypot(x, yy - 231, Z) - 7, 3);
};
const zeeHair = (x, y, z) => { const w = 1.8 * sin(atan2(x, z) * 40 + y * .2); return max(skull(x, y, z, 0) - 8 - w, y - z * .11 - 154, 58 - y, z - 30 + (y - 90) * .25); };
const zedHair = (x, y, z) => { // long, parted off center, falling past the shoulders
  const side = x > 14 ? 1 : -1, px = abs(x - 14), a = atan2(abs(x), z + 14), st = 1.5 * sin(atan2(x, z + 14) * 30 + sin(y * .035) * 2.2) + .8 * sin(atan2(x, z + 14) * 67 + y * .03), part = 7 * exp(-px * px / 60) * ss(-90, 30, z);
  let top = AN(skull(x, y, z, 1) - 17 - st + part, (178 - ss(8, 80, px) * 62 - ss(30, -40, z) * 120 - y) * .75, 12);
  const f = ss(-5, -85, y), zz = z + 14 - f * 26 * ss(1.9, .9, a), R = hypot(x * 1.02, zz * (1.06 - .1 * f)), r = 90 + 7 * sin(y * .042 + side) + 9 * ss(60, -60, y), th = 15 - 6 * ss(-30, -100, y); let d = AN(abs(R - r) - th - st, max(y - 128, -106 - y + 7 * sin(a * 9 + side)), 14); d = AN(d, (.93 + .16 * ss(40, -80, y) - atan2(abs(x), zz)) * R * .8, 10);
  return U(top, d, 16);
};
// ---- UnrealSam: a ringmaster's hat, curls and a waxed mustache
const topHat = (x, y, z) => { const Y = y - 171 - z * .05, Z = z + 8, R = hypot(x, Z), c = Y - x * x * .0010 + Z * Z * .0002; let d = AN(R - 84 - Y * .085 - 3 * sin(Y * .04), max(Y - 104, -Y), 9); return U(d, hypot(max(R - 126, 0), max(abs(c) - .5, 0)) - 4.6, 14) * .92; };
const hatBand = (x, y, z) => { const Y = y - 171 - z * .05; return max(abs(hypot(x, z + 8) - 87 - Y * .085) - 3, abs(Y - 20) - 13); };
const samHair = (x, y, z) => { const c = curl(x * 1.35, y * 1.35, z * 1.35) * .75, ax = abs(x); const d = U(ell(ax - 84, y - 112, z + 26, 25, 44, 44) - c, ell(x, y - 100, z + 78, 78, 56, 34) - c, 14); return U(d, AN(AN(skull(x, y, z, 0) - 6 - c * .5, abs(z - 6 - (100 - y) * .16) - 6 - 17 * clamp((y - 46) / 54), 7), max(y - 104, 44 - y, 40 - ax), 7), 9); };
const waxed = (x, y, z) => { const ax = abs(x), w = .8 * sin(ax * .8 + y * .6); return U(U(cap(ax, y, z, 4, 73, 103, 26, 66, 98, 9.5, 8.5), cap(ax, y, z, 26, 66, 98, 50, 72, 82, 8.5, 5.5), 6), U(cap(ax, y, z, 50, 72, 82, 62, 88, 74, 5.5, 3.6), cap(ax, y, z, 62, 88, 74, 53, 98, 78, 3.6, 2.2), 3), 4) - w * .7; };
const goatee = (x, y, z) => cap(x, y, z, 0, 36, 80, 0, 6, 86, 13, 4) - 1.1 * sin(x * .7 + y * .12);

// ---- hoodie: body with hood and pocket, then sleeve and hand (for the +x arm, mirrored for the other)
const torso = (i, plainFront) => { const w = i ? .86 : 1, D = i ? .92 : 1; return (x, y, z) => {
  const ax = abs(x), X = x / w, Z = z / D; let d = U(ell(X, y - 190, Z, 156, 190, 100), ell(X, y - 20, Z - 4, 162, 150, 104), 60); d = U(d, cap(abs(X), y, Z, 0, 322, -14, 126, 284, -8, 48, 50), 56);
  d += (2.6 * sin(y * .052 + ax * .034 + sin(x * .02) * 1.2) * ss(330, 120, y) + 2 * sin((ax * .8 - y * .6) * .07) * ss(60, 130, ax)) * .9; // slack in the cloth
  const pk = hypot(max(ax - 84 * w + max(0, y - 70) * .55, 0), max(abs(y - 60) - 52, 0)); if (!plainFront && !i) d = min(d, max(d - 5, pk - 7)); return d * min(w, D);
}; };
const hood = i => { const w = i ? .88 : 1; return (x, y, z) => {
  const X = x / w, t = clamp((z + 40) / 120, -.4, 1), R = hypot(X, (z + 6) * 1.04) - 71, Y = y - 354 + t * 34 + abs(x) * .04; let d = ell(R, Y, 0, 22, 30, 60); d = U(d, ell(X, y - 322, z + 92, 96, 62, 34), 34); const gap = max(abs(x) - 5 - max(0, y - 316) * .35, 30 - z); d = cut(d, gap, 10); return (d + 1.6 * sin(atan2(x, z) * 7 + y * .06)) * .82;
}; };
const crew = (i, full) => { const w = i ? .88 : 1; return (x, y, z) => { const t = clamp((z + 40) / 120, -.4, 1), R = hypot(x / w, (z + 8) * 1.02) - 72, Y = y - 364 + t * 18; return hypot(max(full ? R - 5 : abs(R) - 3, 0), max(abs(Y) - (full ? 13 : 9), 0)) - 5 - .9 * sin(atan2(x, z) * 34); }; };
const poly = (P, x, y) => { let d = 1e9, s = 1; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, e] = P[j], u = c - a, v = e - b, m = x - a, n = y - b, t = clamp((m * u + n * v) / (u * u + v * v)); d = min(d, (m - u * t) ** 2 + (n - v * t) ** 2); if ((b > y) !== (e > y) && x < (e === b ? 0 : (c - a) * (y - b) / (e - b)) + a) s = -s; } return s * sqrt(d); };
const LEAF = (() => { const h = [[0, 34], [6, 22], [13, 26], [10.5, 9], [19, 18], [21, 12.5], [30, 14], [26.5, 5], [31, 1.5], [15.5, -11], [17, -17], [1.8, -14.5], [1.8, -31]]; return [...h, ...h.slice(1).reverse().map(([x, y]) => [-x, y])]; })();
const ZED = [[-24, 27], [24, 27], [24, 14], [-3, -14], [24, -14], [24, -27], [-24, -27], [-24, -14], [3, 14], [-24, 14]];
const patch = (T, P, cy, t = 2.2, k = 1) => (x, y, z) => max(abs(T(x, y, z)) - t, poly(P, x / k, (y - cy) / k) * k, -z);
const upper = i => (x, y, z) => { const r = i ? 43 : 51, s = 1.5 * sin(y * .11 + x * .05) * ss(-120, -210, y) + 2 * sin(y * .045 + z * .05); return cap(x, y, z, -26, -16, 0, 38, -222, 30, r + 4, r - 7) + s; };
const arm = { a: [0, 0, 0], w: [-72, -36, 184] }, dir = (() => { const q = [-.34, -.05, .94], l = hypot(...q); return q.map(k => k / l); })(), sd = [-dir[2], 0, dir[0]].map(k => k / hypot(dir[0], dir[2]));
const fore = i => (x, y, z) => { const r = i ? 36 : 43, t = clamp(z / 184), s = 2.1 * sin(z * .10 + y * .05) * ss(.35, .95, t) + 1.4 * sin(z * .045); const d = cap(x, y, z, 0, 0, 0, ...arm.w, r, r - 6) + s; return d; };
const cuff = (i, big) => (x, y, z) => { const p = [x + 72, y + 36, z - 184], t = p[0] * dir[0] + p[1] * dir[1] + p[2] * dir[2], u = p[0] * sd[0] + p[2] * sd[2], v = p[1], R = big ? 38 : i ? 26 : 31, a = atan2(u, v); return max(hypot(max(hypot(u, v) - R, 0), max(abs(t - 6) - 11, 0)) - 5.5 - .4 * sin(a * 17), -99); };
const hand = i => { const P = (u, v, t) => [0, 1, 2].map(k => arm.w[k] + dir[k] * t + sd[k] * u + (k === 1 ? v : 0)), s = i ? .88 : 1, bones = []; const B = (a, b, r, R, k) => bones.push([...P(...a.map(q => q * s)), ...P(...b.map(q => q * s)), r * s, R * s, k]);
  B([0, 0, 0], [0, 0, 30], 22, 20, 14); [-24, -8, 8, 23].forEach((u, j) => { const L = [.84, 1, 1.06, .95][j]; B([u * .6, 0, 34], [u, 2, 68], 14, 11.5, 13); B([u, 2, 68], [u * 1.12, 1, 68 + 30 * L], 10.5, 9.6, 5); B([u * 1.12, 1, 68 + 30 * L], [u * 1.16, -10, 68 + 52 * L], 9.6, 7.8, 5); }); B([14, -2, 26], [40, -3, 50], 13, 11, 12); B([40, -3, 50], [47, -8, 78], 10.5, 8.4, 5);
  return (x, y, z) => { let d = 99; for (const b of bones) d = U(d, cap(x, y, z, b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7]), b[8]); return d; }; };

// ---- meshing: contact shade from the fields themselves, color painted per vertex
const store = {}, dummy = keepGeo(new THREE.BufferGeometry()); let queue = null;
function sculpt(id, f, b, h, near = [f], paint) {
  if (store[id]) return store[id]; if (queue) { if (!queue.some(q => q.id === id)) queue.push({ id, run: () => sculpt(id, f, b, h, near, paint) }); return dummy; } const g = netSDF((x, y, z) => f(x, z, -y), [b[0], b[1], -b[5], -b[4], b[3], b[2]], h, 14), p = g.attributes.position, n = g.attributes.normal, ao = new Float32Array(p.count), col = paint && new Float32Array(p.count * 3);
  const all = (x, y, z) => { let d = 1e3; for (const q of near) d = min(d, q(x, y, z)); return d; };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n.getX(i), c = n.getY(i), e = n.getZ(i); let o = 0; for (const [s, w] of [[5, .3], [14, .35], [34, .35]]) o += w * clamp(all(x + a * s, y + c * s, z + e * s) / s); ao[i] = .22 + .78 * o; if (paint) { const k = paint(x, y, z, o); col[i * 3] = k[0]; col[i * 3 + 1] = k[1]; col[i * 3 + 2] = k[2]; } }
  g.setAttribute('ao', new THREE.BufferAttribute(ao, 1)); if (paint) g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return store[id] = keepGeo(g);
}
const lin = h => new THREE.Color(h).toArray(), lerp3 = (a, b, t) => a.map((q, i) => q + (b[i] - q) * t);

// i: 0 Zed, 1 Zee, 2 UnrealSam
const WHO = [
  { s: 1, skin: 0xf0bd9e, blush: 0xe07f6c, lip: 0xc9505a, dark: 0xc98a6c, hair: 0x1d1719, cloth: 0x4a3b63, trim: 0x3a2d50, logo: 0xe23b35, iris: 0x4d7f8f, smile: 7.5, lash: 0x1a1112 },
  { s: 0, skin: 0xe9b492, blush: 0xdd7d62, lip: 0xc07060, dark: 0xc08562, hair: 0x35231a, cloth: 0x7b8088, trim: 0x63686f, logo: 0xff7a2c, iris: 0x5c4326, smile: 5, lash: 0x7c5240, hat: 0xe9e9ec },
  { s: 0, skin: 0xc98f68, blush: 0xb8553c, lip: 0xa85848, dark: 0x8f5c3c, hair: 0x2a1a14, cloth: 0x6a2c91, trim: 0x18161c, logo: 0xf6f1e6, iris: 0x3b2a1a, smile: 5.5, lash: 0x2a1a14, hat: 0x1a1b20 },
];
export function makeZ(i, x, own, low) {
  const C = WHO[i], S = C.s, mt = (c, r = .85, e = {}) => { const q = material({ color: c, roughness: r, ...e }); own.push(q); return q; }, H = low ? 1.45 : 1, sid = q => 's' + S + q + H, id = q => 'w' + i + q + H, sam = i === 2;
  const skin = lin(C.skin), blush = lin(C.blush), dark = lin(C.dark);
  const paint = (x, y, z, o) => { let c = skin; const ax = abs(x); c = lerp3(c, blush, .55 * exp(-((ax - 47) ** 2 + (y - 82) ** 2) / 420) * (z > 20 ? 1 : 0)); c = lerp3(c, blush, .38 * exp(-(x * x + (y - 90) ** 2 + (z - 112) ** 2) / 190)); c = lerp3(c, blush, .4 * ss(80, 96, ax)); return lerp3(c, dark, .55 * (1 - o)); };
  const skinM = mt(0xffffff, .56, { vertexColors: true }), handM = sam ? mt(0xf4f2ec, .8) : mt(C.skin, .58), cloth = mt(C.cloth, sam ? .7 : .95, { grain: .17, grainScale: 3 }), trim = mt(C.trim, sam ? .35 : .97, sam ? {} : { grain: .17, grainScale: 3 }), hairM = mt(C.hair, S ? .56 : .66), white = mt(0xf8f6f0, .16), logo = mt(C.logo, .7), M = { k: mt(0x17191c, .38), g: mt(0x17191c, .22), a: mt(0xe2342c, .4), gold: mt(0xe3b04a, .25, { metalness: 1 }), cord: mt(0xf3ecdc, .85), pad: mt(0x26292d, .9) };
  const g = new THREE.Group(); g.position.set(x, 0, -150); g.rotation.y = sam ? 0 : i ? -.22 : .22; const put = (geo, m, to, tiny) => { const q = new THREE.Mesh(geo, m); q.receiveShadow = true; q.castShadow = !tiny; hookNormalMatrix(q); to.add(q); return q; }, plain = geo => { geo.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(1), 1)); return geo; };
  // body
  const T = torso(S, sam), W = S ? .86 : 1, NK = i === 1 ? hood(0) : crew(S, sam); put(sculpt(id('body'), T, [-200, 200, -30, 380, -125, 125], 8.5 * H, [T, NK]), cloth, g);
  let k = new Kit(); if (i === 1) { put(sculpt(id('hood'), NK, [-130, 130, 235, 410, -150, 105], 5.5 * H, [T, NK]), cloth, g); for (const q of [-1, 1]) { const px = q * 19, L = q > 0 ? 74 : 86; k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[px * .7, 330, 70], [px, 312, 98], [px * 1.15, 312 - L * .5, 106], [px * 1.1, 312 - L, 109]].map(v => new THREE.Vector3(...v))), 20, 3.4, 8), 'cord'); k.add(new THREE.CapsuleGeometry(4.6, 11, 6, 12), 'a', px * 1.1, 312 - L - 7, 109); } k.build(M, g); }
  else if (!sam) put(sculpt(id('neck'), NK, [-96, 96, 310, 400, -102, 96], 4 * H, [T, NK]), trim, g);
  if (sam) { const V = [[-60, 174], [0, -62], [60, 174]], LP = [[-50, 175], [-84, 175], [-100, 70], [-70, 48], [-6, -70], [6, -70], [70, 48], [100, 70], [84, 175], [50, 175], [0, -30]], sh = patch(T, V, 190, 3), lp = patch(T, LP, 190, 7); put(sculpt(id('shirt'), sh, [-72, 72, 120, 376, 10, 135], 4 * H, [sh]), logo, g); put(sculpt(id('lapel'), lp, [-110, 110, 110, 376, 5, 137], 2.8 * H, [lp, T]), trim, g);
    const bow = (x, y, z) => { const ax = abs(x); return U(U(ell(ax - 30, y - (ax - 30) * 0, z, 24, 12 + max(0, ax - 14) * .42, 9) * .8, hypot(x, y, z) - 10, 5), 99, 1) + 1.2 * sin(y * .5) * ss(10, 24, ax); }; const bw = put(sculpt(id('bow'), bow, [-58, 58, -30, 30, -14, 14], 2.6 * H, [bow]), M.a, g); bw.position.set(0, 336, 84); put(sculpt(id('neck'), NK, [-96, 96, 310, 400, -102, 96], 4 * H, [T, NK]), logo, g); for (const y of [128, 92]) k.add(new THREE.SphereGeometry(6, 14, 10).scale(1, 1, .5), 'gold', 0, y, 108); k.build(M, g); }
  else { const B = patch(T, i ? ZED : LEAF, i ? 176 : 200, 2.2, i ? 1.1 : 1.05); put(sculpt(id('logo'), B, [-38, 38, 140, 240, 40, 130], 2.6 * H, [B]), logo, g); }
  const arms = [-1, 1].map(q => { const a = new THREE.Group(); a.position.set(q * 160 * W, 292, 0); a.scale.x = q; const up = upper(S), fo = fore(S), cu = cuff(S, sam), ha = hand(S); put(sculpt(sid('up'), up, [-90, 95, -285, 45, -65, 90], 6.5 * H, [up]), cloth, a); const f = new THREE.Group(); f.position.set(38, -222, 30); put(sculpt(sid('fore'), fo, [-115, 50, -80, 50, -50, 226], 6 * H, [fo]), cloth, f); put(sculpt((sam ? id : sid)('cuff'), cu, [-128, -22, -93, 18, 156, 226], 4 * H, [cu, fo]), sam ? logo : trim, f); put(sculpt(sid('hand'), ha, [-190, -55, -70, -5, 170, 312], 3.8 * H, [ha, cu]), handM, f); a.add(f); g.add(a); return { a, f, q }; });
  // head
  const hd = new THREE.Group(); hd.position.set(0, 400, 6); hd.scale.setScalar(1.13); g.add(hd); const F = face(S), near = [[F, zedHair], [F, beard, cap2], [F, topHat, samHair, waxed]][i]; put(sculpt(id('face'), F, [-104, 104, -68, 226, -104, 122], 4.8 * H, near, paint), skinM, hd);
  if (S) put(sculpt(id('hair'), zedHair, [-128, 128, -118, 246, -124, 122], 5.8 * H, [zedHair, F]), hairM, hd);
  else if (i === 1) { const hatM = mt(C.hat, .9, { grain: .17, grainScale: 3 }); put(sculpt(id('beard'), beard, [-102, 102, -14, 118, -14, 126], 4.4 * H, [beard, F]), hairM, hd); put(sculpt(id('hat'), cap2, [-108, 108, 95, 244, -184, 106], 5 * H, [cap2, F]), hatM, hd); put(sculpt(id('hair'), zeeHair, [-104, 104, 55, 190, -112, 110], 5 * H, [zeeHair, cap2]), hairM, hd); }
  else { put(sculpt(id('hat'), topHat, [-136, 136, 145, 292, -146, 130], 5.6 * H, [topHat, F]), mt(C.hat, .5), hd); put(sculpt(id('band'), hatBand, [-98, 98, 160, 212, -106, 92], 3 * H, [hatBand, topHat]), M.a, hd); put(sculpt(id('hair'), samHair, [-124, 124, 36, 168, -124, 62], 4.6 * H, [samHair, topHat, F]), hairM, hd); put(sculpt(id('wax'), (a, b, c) => min(waxed(a, b, c), goatee(a, b, c)), [-70, 70, -2, 104, 60, 118], 3 * H, [waxed, F]), hairM, hd); }
  // eyes that turn, lids that close, brows that move
  const ez = S ? 68 : 69, iris = mt(C.iris, .25), glint = new THREE.MeshBasicMaterial({ color: 0xffffff }); own.push(glint); const rim = mt(C.lash, .7), lidM = mt(C.dark, .6);
  const eyes = [-1, 1].map(q => { const o = new THREE.Group(); o.position.set(q * 33, 118, ez); o.scale.setScalar(1.1); hd.add(o); put(plain(new THREE.SphereGeometry(19, 28, 20)), white, o, 1); const e = new THREE.Group(); o.add(e); const disc = (r, z, m) => { const s = new THREE.SphereGeometry(19.2 + z, 24, 10, 0, PI * 2, 0, Math.asin(r / 19)); s.rotateX(PI / 2); return put(plain(s), m, e, 1); }; disc(10.8, .15, M.k); disc(9.7, .35, iris); disc(5.6, .55, M.k); const gl = new THREE.Mesh(new THREE.SphereGeometry(2.5, 10, 8), glint); gl.position.set(-4.4, 5.6, 18.6); o.add(gl);
    const lid = dn => { const s = new THREE.Group(); put(plain(new THREE.SphereGeometry(20.6, 26, 12, 0, PI * 2, 0, PI / 2)), lidM, s, 1); const r = new THREE.TorusGeometry(20.6, dn ? .6 : S ? 2 : 1.2, 8, 34); r.rotateX(PI / 2); put(plain(r), rim, s, 1); o.add(s); return s; }; const u = lid(0), l = lid(1); l.rotation.x = PI + .72; u.rotation.z = -q * (S ? .06 : -.04); return { e, u, gl }; });
  const bw = S ? 3.8 : sam ? 7.5 : 6.2, by = S ? 149 : 146, brows = [-1, 1].map(q => { const f = (X, y, z) => U(cap(X, y, z, 14, 1, 9, 32, 5, 5, bw, bw), cap(X, y, z, 32, 5, 5, 53, -5, -11, bw, 1.8), 4) - .6 * sin(X * .8 + y * .5), o = new THREE.Group(); put(sculpt(id('brow'), f, [3, 59, -18, 17, -20, 21], 2 * H, [f]), hairM, o); o.scale.x = q; o.position.set(0, by, S ? 80 : 82); hd.add(o); return o; });
  // the mouth is reshaped every frame: corners pull up, lips part, teeth show
  const mouth = new THREE.Group(); mouth.position.set(0, 57, 98); hd.add(mouth); const shape = (geo, m) => { const q = put(plain(geo), m, mouth, 1); q.base = geo.attributes.position.array.slice(); return q; };
  const parts = { mi: shape(new THREE.SphereGeometry(15, 22, 14).scale(1, 1, .25), mt(0x3a0f12, .7)), teeth: shape(new THREE.BoxGeometry(24, 7, 2.4, 10, 1, 1), white), tg: shape(new THREE.SphereGeometry(8.5, 14, 10).scale(1, .5, .4), mt(0xc4545a, .5)), lips: shape(new THREE.TorusGeometry(16, S ? 3.5 : 2.8, 10, 36), mt(C.lip, .4)) };
  // headphones and the cap badge
  if (i === 1) { k = new Kit(); const bx = 104; k.add(new THREE.TorusGeometry(bx, 6, 10, 48, PI).scale(1, 1.24, 2.1), 'k', 0, 114, -14); k.add(new THREE.TorusGeometry(bx - 6, 4, 10, 48, PI * .7).rotateZ(PI * .15).scale(1, 1.24, 2.6), 'pad', 0, 114, -14); for (const q of [-1, 1]) { k.add(rbox(8, 44, 15, 4), 'k', q * (bx + 1), 122, -14); k.add(new THREE.TorusGeometry(24, 11, 14, 30), 'pad', q * (bx - 7), 104, -8, 0, PI / 2); k.add(bcyl(31, 15, 6), 'a', q * (bx + 7), 104, -8, 0, 0, PI / 2); k.add(new THREE.TorusGeometry(22, 2.6, 10, 34), 'k', q * (bx + 15), 104, -8, 0, PI / 2); } k.build(M, hd); }
  if (S) { k = new Kit(); for (const q of [-1, 1]) k.add(new THREE.SphereGeometry(5, 14, 10), 'gold', q * 74, 66, 34); k.build(M, hd); }
  return { i, g, hd, arms, eyes, brows, by, parts, smile: C.smile, ry: g.rotation.y, talk: 0, y: 0, sx: 0, sy: 0, st: 0, br: 0, op: 0 };
}

function reshape(p, w, o) { // o: how open, 0 to 1
  const L = p.smile * (1 - o * .35), curve = X => { const u = X / 17; return [L * u * u - L * .45, -6.5 * u * u]; }, run = (q, sx, sy, dy, dz, n) => { const a = q.geometry.attributes.position, b = q.base; for (let j = 0; j < b.length; j += 3) { const X = b[j] * sx, c = curve(X); a.array[j] = X; a.array[j + 1] = b[j + 1] * sy + dy + c[0]; a.array[j + 2] = b[j + 2] + dz + c[1]; } a.needsUpdate = true; if (n) q.geometry.computeVertexNormals(); };
  const P = p.parts, h = .13 + o * .62; run(P.lips, w, h, -o * 3, 0, 1); run(P.mi, w, h * .95, -o * 3, -.6); const t = P.teeth.visible = o > .10; if (t) run(P.teeth, w * .95, clamp(o * 1.5, .35, 1), -o * 3 + h * 15 - clamp(o * 1.5, .35, 1) * 3.6 - 1, 3.3); if (P.tg.visible = o > .38) run(P.tg, w, 1, -o * 3 - h * 15 + 4.5, 1.6);
}
// sculpt somebody ahead of time, one part per idle moment, so that opening the show does not wait for it
const asked = new Set();
export function presculpt(who, low) {
  who = who.filter(i => !asked.has(i)); if (!who.length) return; const own = [], q = queue = []; try { for (const i of who) { asked.add(i); makeZ(i, 0, own, low); } } finally { queue = null; own.forEach(m => m.dispose()); }
  const idle = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 120), step = () => { const j = q.shift(); if (!j) return; j.run(); idle(step); }; idle(step);
}
export function poseZ(p, i, T, dt, who, blink) {
  const on = who === i, K = r => 1 - exp(-dt * r); p.talk += ((on ? 1 : 0) - p.talk) * K(9); const v = p.talk * clamp(.42 + .55 * sin(T * 15 + i) * sin(T * 6.7) + .28 * sin(T * 27)), turn = i > 1 ? .2 * sin(T * .9) : who < 0 ? 0 : on ? .10 * sin(T * .8) : i ? -.36 : .36; p.y += (turn - p.y) * K(3.4);
  p.hd.rotation.set(.03 * sin(T * 1.1 + i * 2) + v * .05 + (i > 1 ? .1 : .03), p.y, .035 * sin(T * .7 + i) + (on || i > 1 ? 0 : (i ? 1 : -1) * .03)); p.hd.position.y = 400 + v * 3; p.g.position.y = 1.6 * sin(T * 1.6 + i);
  if ((p.st -= dt) < 0) { p.st = .7 + random() * 2.2; const c = random() < .7; p.gx = c ? 0 : (random() - .5) * .4; p.gy = c ? 0 : (random() - .5) * .16; p.up = on && random() < .55 ? 1 : random() < .15 ? .7 : 0; } p.sx += ((p.gx || 0) - p.y * .55 - p.ry * .8 - p.sx) * K(22); p.sy += ((p.gy || 0) - p.sy) * K(22); p.br += ((p.up || 0) - p.br) * K(9);
  const b = (T + blink) % 3.7, c = b < .16 ? sin(b / .16 * PI) : 0; for (const e of p.eyes) { e.e.rotation.set(-p.sy, p.sx, 0); e.u.rotation.x = (i ? -.62 : -.55) - .12 * p.br + c * 1.2; e.gl.visible = c < .45; } p.brows.forEach((o, j) => { o.position.y = p.by + p.br * (j === (i & 1) ? 6 : 3.5) + v * 1.2; });
  p.op += (max(v, i ? 0 : .2 * (1 - p.talk)) - p.op) * K(26); reshape(p, 1.04 - p.op * .16, p.op);
  p.arms.forEach((q, j) => { const w = p.talk * (.5 + .5 * sin(T * 1.9 + j * 2.4 + i)); q.f.rotation.set(-w * .62, w * .16, w * .22 * sin(T * 2.3 + j)); q.a.rotation.x = -w * .10; });
}
