// Painting a model you brought yourself. The brush colors triangles, and cuts the ones on the edge of a stroke into
// smaller pieces first, so a line on a flat wall comes out as a line and not as half a wall.
import * as THREE from 'three';
import { FILAMENTS } from './data.js';
const { min, max, abs, hypot, sqrt, round } = Math, $ = id => document.getElementById(id), TOUCH = matchMedia('(pointer: coarse)').matches;
const INKS = ['white', 'orange', 'red', 'macaw', 'lime', 'teal', 'ocean', 'galaxy', 'gum'], SIZES = [['Small', .022], ['Medium', .05], ['Large', .1]], MOST = TOUCH ? 3e5 : 9e5;

// squared distance from a point to triangle T
function near(p, T) {
  const ab = [0, 1, 2].map(k => T[3 + k] - T[k]), ac = [0, 1, 2].map(k => T[6 + k] - T[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], to = q => dot(q, q);
  const ap = [0, 1, 2].map(k => p[k] - T[k]), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return to(ap);
  const bp = [0, 1, 2].map(k => p[k] - T[3 + k]), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return to(bp);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return to(ap.map((q, k) => q - ab[k] * v)); }
  const cp = [0, 1, 2].map(k => p[k] - T[6 + k]), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return to(cp);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return to(ap.map((q, k) => q - ac[k] * w)); }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return to(bp.map((q, k) => q - (ac[k] - ab[k]) * w)); }
  const s = 1 / (va + vb + vc); return to(ap.map((q, k) => q - ab[k] * vb * s - ac[k] * vc * s));
}
// faces that run into each other without a sharp edge belong together: that is what Fill colors
function areas(P, long) {
  const n = P.length / 9, V = new Int32Array(n * 3), size = 1 << Math.ceil(Math.log2(n * 6 + 16)), H = new Int32Array(size).fill(-1), X = [], q = long * 2e-5; let nv = 0;
  for (let i = 0; i < n * 3; i++) { const a = round(P[i * 3] / q), b = round(P[i * 3 + 1] / q), c = round(P[i * 3 + 2] / q); let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) & size - 1; for (; ;) { const k = H[h]; if (k < 0) { H[h] = nv; X.push(a, b, c); V[i] = nv++; break; } if (X[k * 3] === a && X[k * 3 + 1] === b && X[k * 3 + 2] === c) { V[i] = k; break; } h = h + 1 & size - 1; } }
  const N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const m = normal(P, i * 9); N.set(m, i * 3); }
  const U = new Int32Array(n).map((_, i) => i), root = i => { while (U[i] !== i) i = U[i] = U[U[i]]; return i; }, E = new Map();
  for (let i = 0; i < n; i++) for (let e = 0; e < 3; e++) { const a = V[i * 3 + e], b = V[i * 3 + (e + 1) % 3], k = min(a, b) * nv + max(a, b), o = E.get(k); if (o === undefined) { E.set(k, i); continue; } if (abs(N[i * 3] * N[o * 3] + N[i * 3 + 1] * N[o * 3 + 1] + N[i * 3 + 2] * N[o * 3 + 2]) > .82) U[root(i)] = root(o); }
  return U.map((_, i) => root(i));
}
function normal(P, i) { const a = P[i + 3] - P[i], b = P[i + 4] - P[i + 1], c = P[i + 5] - P[i + 2], d = P[i + 6] - P[i], e = P[i + 7] - P[i + 1], f = P[i + 8] - P[i + 2], x = b * f - c * e, y = c * d - a * f, z = a * e - b * d, l = hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }

export const Paint = {
  paintRow() { // on the model screen
    const n = this.ud.pos.length / 9, no = this.tools() < 2 ? 'Painting needs a printer with more than one color. The cheapest way is a Rattan Mini with the Feeder Lite.' : n > MOST ? 'This model has too many triangles to paint on this device.' : '';
    return `<div><h3>Color</h3><button data-a="paint" ${no ? 'disabled' : ''} style="width:100%;margin-top:8px">Paint this model</button>${no ? `<p style="margin-top:8px">${no}</p>` : ''}</div>`;
  },
  paintOn() {
    const u = this.ud, n = u.pos.length / 9, cap = min(n * 2 + 60000, n + 400000), grow = (A, k, T) => { const B = new T(cap * k); B.set(A); return B; };
    const p = this.pnt = { tool: 'brush', size: 1, n, cap, pos: grow(u.pos, 9, Float32Array), col: grow(u.col, 1, Uint8Array), item: grow(u.item, 1, u.item.constructor), side: grow(u.side || new Int8Array(n).fill(1), 1, (u.side || new Int8Array()).constructor), grp: grow(areas(u.pos, u.long), 1, Int32Array), log: [], on: null };
    const ink = INKS.map(i => FILAMENTS.find(f => f.id === i).color); p.inks = [...new Set([...(u.known ? u.pal : []), ...ink])].slice(0, 12); p.ink = ink[2];
    this.dropUp(); const g = p.g = new THREE.BufferGeometry(), A = k => new THREE.BufferAttribute(new Float32Array(cap * 9), 3); g.setAttribute('position', A()); g.setAttribute('normal', A()); g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(cap * 9), 3, true));
    const m = this.uM = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide })); m.frustumCulled = false; m.scale.setScalar(u.s); this.ssG.add(m); for (let i = 0; i < n; i++) this.paintPut(i); this.paintSend(true);
    p.ring = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 8, 48), new THREE.MeshBasicMaterial({ color: 0x111111 })); p.ring.visible = false; m.add(p.ring); this.photoN = 0; this.paintPanel();
  },
  paintPut(i) { // one triangle into the picture
    const p = this.pnt, u = this.ud, a = p.g.attributes, Q = a.position.array, N = a.normal.array, C = a.color.array, o = i * 9, B = u.box, cx = (B.lo[0] + B.hi[0]) / 2, cy = (B.lo[1] + B.hi[1]) / 2; if (u.pick >= 0 && p.item[i] !== u.pick) { Q.fill(0, o, o + 9); return; }
    const m = normal(p.pos, o), c = (p.rgb ||= {})[p.col[i]] ||= (q => [q.r, q.g, q.b].map(v => round(v * 255)))(new THREE.Color(u.pal[p.col[i]])); for (let j = 0; j < 9; j += 3) { Q[o + j] = p.pos[o + j] - cx; Q[o + j + 1] = p.pos[o + j + 2] - B.lo[2]; Q[o + j + 2] = cy - p.pos[o + j + 1]; N[o + j] = m[0]; N[o + j + 1] = m[2]; N[o + j + 2] = -m[1]; C[o + j] = c[0]; C[o + j + 1] = c[1]; C[o + j + 2] = c[2]; }
    (p.sent ||= []).push(i);
  },
  paintSend(all) { const p = this.pnt, S = p.sent || []; p.sent = []; p.g.setDrawRange(0, p.n * 3); if (!S.length && !all) return; for (const k of ['position', 'normal', 'color']) { const a = p.g.attributes[k]; if (!all && S.length < 3000) { S.sort((x, y) => x - y); let s = S[0], e = s; for (const i of S) { if (i > e + 40) { a.addUpdateRange(s * 9, (e - s + 1) * 9); s = i; } e = i; } a.addUpdateRange(s * 9, (e - s + 1) * 9); } else a.clearUpdateRanges(); a.needsUpdate = true; } this.photoN = 0; },
  paintInk(hex) { const u = this.ud; let k = u.pal.indexOf(hex); if (k < 0) { u.pal = [...u.pal, hex]; k = u.pal.length - 1; } return k; },
  paintPanel() {
    const p = this.pnt, t = this.tools(), used = new Set(); for (let i = 0; i < p.n; i++) if (this.ud.pick < 0 || p.item[i] === this.ud.pick) used.add(p.col[i]); const n = used.size;
    this.panel(`<h2>Paint</h2><p>${p.tool === 'fill' ? 'Tap a face to color it up to the next sharp edge.' : 'Drag on the model to paint.'} ${TOUCH ? 'Use two fingers to turn and zoom.' : 'Drag beside it to turn it.'}</p>
      <div class="inks" role="group" aria-label="Color">${p.inks.map(h => `<button data-a="pink" data-v="${h}" class="${h === p.ink ? 'on' : ''}" aria-pressed="${h === p.ink}" aria-label="${FILAMENTS.find(f => f.color === h)?.name || 'Color ' + h}"><i style="background:${h}"></i></button>`).join('')}</div>
      <div><h3>Tool</h3><div class="pats duo" style="margin-top:8px"><button data-a="ptool" data-v="brush" class="${p.tool === 'brush' ? 'on' : ''}" aria-pressed="${p.tool === 'brush'}">Brush</button><button data-a="ptool" data-v="fill" class="${p.tool === 'fill' ? 'on' : ''}" aria-pressed="${p.tool === 'fill'}">Fill a face</button></div>
      ${p.tool === 'brush' ? `<div class="pats trio">${SIZES.map(([s], i) => `<button data-a="psize" data-v="${i}" class="${i === p.size ? 'on' : ''}" aria-pressed="${i === p.size}">${s}</button>`).join('')}</div>` : ''}</div>
      <div class="pats duo"><button data-a="pall">Color everything</button><button data-a="pundo" ${p.log.length ? '' : 'disabled'}>Undo</button></div>
      <p id="pN" class="${n > t ? 'warn' : ''}">${n} ${n > 1 ? 'colors' : 'color'} so far. ${n > t ? `Your printer has ${t}, so the closest ones will be merged.` : `Your printer can do ${t}.`}</p>`, '<button class="go" data-a="pdone">Done painting</button>', 'tall');
  },
  paintAct(a, v) {
    const p = this.pnt; if (a === 'paint') return this.paintOn(); if (!p) return; if (a === 'pink') p.ink = v; if (a === 'ptool') { p.tool = v; p.ring.visible = false; } if (a === 'psize') p.size = +v;
    if (a === 'pall') { this.paintBegin(); const c = this.paintInk(p.ink); for (let i = 0; i < p.n; i++) this.paintSet(i, c); this.paintEnd(); } if (a === 'pundo') this.paintUndo();
    if (a === 'pdone') { this.paintKeep(); this.showUp(); return this.upPanel(); } const b = $('panel').querySelector('.body'), s = b.scrollTop; this.paintPanel(); $('panel').querySelector('.body').scrollTop = s;
  },
  paintKeep() { // hand the finished paint job back, without colors nothing uses any more
    const p = this.pnt, u = this.ud, n = p.n; u.pos = p.pos.slice(0, n * 9); u.item = p.item.slice(0, n); u.side = p.side.slice(0, n); const map = [], pal = [], col = new Uint8Array(n); for (let i = 0; i < n; i++) { const c = p.col[i]; if (map[c] === undefined) { map[c] = pal.length; pal.push(u.pal[c]); } col[i] = map[c]; } u.col = col; u.pal = pal; if (p.did) { u.known = true; u.mine = 1; u.merged = false; } this.pnt = null;
  },
  paintBegin() { const p = this.pnt; p.step = { n: p.n, old: new Map() }; p.did = 1; },
  paintEnd() { const p = this.pnt, s = p?.step; if (!s) return; p.step = null; if (s.old.size) { p.log.push(s); let k = p.log.reduce((a, q) => a + q.old.size, 0); while (p.log.length > 1 && (p.log.length > 40 || k > 2e6)) k -= p.log.shift().old.size; } this.paintSend(); },
  paintUndo() { const p = this.pnt, s = p.log.pop(); if (!s) return; p.n = s.n; for (const [i, [T, c]] of s.old) { p.pos.set(T, i * 9); p.col[i] = c; this.paintPut(i); } this.paintSend(); this.snd.play('knob'); },
  paintOld(i) { const p = this.pnt, s = p.step; if (i < s.n && !s.old.has(i)) s.old.set(i, [p.pos.slice(i * 9, i * 9 + 9), p.col[i]]); },
  paintSet(i, c) { const p = this.pnt; if (p.col[i] === c || this.ud.pick >= 0 && p.item[i] !== this.ud.pick) return; this.paintOld(i); p.col[i] = c; this.paintPut(i); },

  // ---- finding the spot under the finger, and coloring it
  paintHit(x, y) {
    const p = this.pnt, u = this.ud, B = u.box, cx = (B.lo[0] + B.hi[0]) / 2, cy = (B.lo[1] + B.hi[1]) / 2; this.v2.set(x / this.w * 2 - 1, 1 - y / this.h * 2); this.ray.setFromCamera(this.v2, this.st.cam); this.uM.updateWorldMatrix(true, false); const r = this.ray.ray.clone().applyMatrix4(this.uM.matrixWorld.clone().invert()), o = [r.origin.x + cx, cy - r.origin.z, r.origin.y + B.lo[2]], d = [r.direction.x, -r.direction.z, r.direction.y], P = p.pos; let best = 1e99, k = -1;
    for (let i = 0, e = p.n * 9; i < e; i += 9) {
      const ax = P[i], ay = P[i + 1], az = P[i + 2], ux = P[i + 3] - ax, uy = P[i + 4] - ay, uz = P[i + 5] - az, vx = P[i + 6] - ax, vy = P[i + 7] - ay, vz = P[i + 8] - az, hx = d[1] * vz - d[2] * vy, hy = d[2] * vx - d[0] * vz, hz = d[0] * vy - d[1] * vx, det = ux * hx + uy * hy + uz * hz; if (det === 0) continue;
      const f = 1 / det, sx = o[0] - ax, sy = o[1] - ay, sz = o[2] - az, s = f * (sx * hx + sy * hy + sz * hz); if (s < 0 || s > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, t = f * (d[0] * qx + d[1] * qy + d[2] * qz); if (t < 0 || s + t > 1) continue; const l = f * (vx * qx + vy * qy + vz * qz); if (l > 1e-6 && l < best && (u.pick < 0 || p.item[i / 9] === u.pick)) { best = l; k = i / 9; }
    }
    if (k < 0) return null; const n = normal(P, k * 9); return { k, n, p: [0, 1, 2].map(a => o[a] + d[a] * best) };
  },
  paintDab(c, h) {
    const p = this.pnt, u = this.ud, P = p.pos, r = SIZES[p.size][1] * u.long, r2 = r * r, leaf = max(r * .22, u.long * .004) ** 2, [X, Y, Z] = c, n = p.n, ink = this.paintInk(p.ink), T = new Float64Array(9);
    const cut = (T, deep) => { // → true all painted, false none, or a list of pieces
      let far = 0, m = 0, e = 0; for (let j = 0; j < 9; j += 3) far = max(far, (T[j] - X) ** 2 + (T[j + 1] - Y) ** 2 + (T[j + 2] - Z) ** 2); if (far <= r2) return true; if (near(c, T) > r2) return false;
      for (let j = 0; j < 3; j++) { const a = j * 3, b = (j + 1) % 3 * 3, l = (T[a] - T[b]) ** 2 + (T[a + 1] - T[b + 1]) ** 2 + (T[a + 2] - T[b + 2]) ** 2; if (l > m) { m = l; e = j; } }
      if (m < leaf || deep > 40) return ((T[0] + T[3] + T[6]) / 3 - X) ** 2 + ((T[1] + T[4] + T[7]) / 3 - Y) ** 2 + ((T[2] + T[5] + T[8]) / 3 - Z) ** 2 <= r2;
      const a = e * 3, b = (e + 1) % 3 * 3, q = (e + 2) % 3 * 3, M = [0, 1, 2].map(k => (T[a + k] + T[b + k]) / 2), g = i => [T[i], T[i + 1], T[i + 2]], L = [...g(a), ...M, ...g(q)], R = [...M, ...g(b), ...g(q)], x = cut(L, deep + 1), y = cut(R, deep + 1); if (x === y && typeof x === 'boolean') return x; return [...(typeof x === 'boolean' ? [[L, x]] : x), ...(typeof y === 'boolean' ? [[R, y]] : y)];
    };
    for (let i = 0; i < n; i++) {
      if (p.col[i] === ink || u.pick >= 0 && p.item[i] !== u.pick) continue; const o = i * 9; if (min(P[o], P[o + 3], P[o + 6]) > X + r || max(P[o], P[o + 3], P[o + 6]) < X - r || min(P[o + 1], P[o + 4], P[o + 7]) > Y + r || max(P[o + 1], P[o + 4], P[o + 7]) < Y - r || min(P[o + 2], P[o + 5], P[o + 8]) > Z + r || max(P[o + 2], P[o + 5], P[o + 8]) < Z - r) continue;
      const m = normal(P, o); if (m[0] * h[0] + m[1] * h[1] + m[2] * h[2] < .05) continue; for (let j = 0; j < 9; j++) T[j] = P[o + j]; const q = cut(T, 0); if (q === false) continue; if (q === true || p.n + q.length > p.cap) { this.paintSet(i, ink); continue; }
      this.paintOld(i); const c0 = p.col[i]; q.forEach(([t, on], j) => { const k = j ? p.n++ : i; P.set(t, k * 9); p.col[k] = on ? ink : c0; p.item[k] = p.item[i]; p.side[k] = p.side[i]; p.grp[k] = p.grp[i]; this.paintPut(k); });
    }
  },
  paintDown(e, P) { // true when the brush takes this touch
    const p = this.pnt; if (!p) return false; if (p.on) { // a second finger: this was meant to turn the model, not to paint it
      const f = p.on; p.on = null; const L = p.log.length; this.paintEnd(); if (this.t - f.t < .35 && p.log.length > L) this.paintUndo(); P.set(f.id, { x: f.x, y: f.y, sx: f.x, sy: f.y, t: this.t, st: '', off: false }); return false;
    }
    if (P.size || e.button > 0) return false; const h = this.paintHit(e.clientX, e.clientY); if (!h) return false; p.on = { id: e.pointerId, x: e.clientX, y: e.clientY, t: this.t, last: h }; this.paintBegin();
    if (p.tool === 'fill') { const c = this.paintInk(p.ink), g = p.grp[h.k]; for (let i = 0; i < p.n; i++) if (p.grp[i] === g) this.paintSet(i, c); this.snd.play('set'); } else this.paintDab(h.p, h.n); this.paintSend(); return true;
  },
  paintMove(e) {
    const p = this.pnt, f = p?.on; if (!p) return false; if (!f || f.id !== e.pointerId) { if (e.pointerType === 'mouse' && !e.buttons && p.tool === 'brush') { const t = performance.now(); if (t - (p.hov || 0) > 40) { p.hov = t; this.paintRing(this.paintHit(e.clientX, e.clientY)); } } return false; }
    f.x = e.clientX; f.y = e.clientY; if (p.tool === 'fill') return true; const h = this.paintHit(f.x, f.y); if (!h) { f.last = null; return true; } const a = f.last?.p, r = SIZES[p.size][1] * this.ud.long, l = a ? hypot(a[0] - h.p[0], a[1] - h.p[1], a[2] - h.p[2]) : 0; if (a && l < r * .2) return true;
    const n = l < r * 8 ? min(6, max(1, Math.ceil(l / (r * .6)))) : 1; for (let i = 1; i <= n; i++) this.paintDab(a && n > 1 ? h.p.map((v, k) => a[k] + (v - a[k]) * i / n) : h.p, h.n); f.last = h; this.paintRing(h); this.paintSend(); return true;
  },
  paintUp(e) { const p = this.pnt; if (!p?.on || p.on.id !== e.pointerId) return false; p.on = null; this.paintEnd(); this.paintAct(''); return true; },
  paintRing(h) { const p = this.pnt, g = p.ring, B = this.ud.box; g.visible = !!h && !TOUCH; if (h) { g.position.set(h.p[0] - (B.lo[0] + B.hi[0]) / 2, h.p[2] - B.lo[2], (B.lo[1] + B.hi[1]) / 2 - h.p[1]); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(h.n[0], h.n[2], -h.n[1])); g.scale.setScalar(SIZES[p.size][1] * this.ud.long); g.material.color.set(p.ink); } this.photoN = 0; },
};
