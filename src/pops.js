// Flexing the plate: finds the parts that do not touch each other and lets every one of them ride the bending
// sheet, crack loose and hop on its own.
import * as THREE from 'three';
import { T } from './slicer.js';
import { FOLD_GLSL } from './phone.js';

const { abs, min, max, sin, cos, exp, floor, ceil, hypot, random, PI } = Math;
const MAX = 64, STAGE = [.1, .4, .75, 1]; // how much of the plate is loose after each good bend
const dot1 = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); dot1.needsUpdate = true;
const mov0 = new THREE.DataTexture(new Float32Array(8), 1, 2, THREE.RGBAFormat, THREE.FloatType); mov0.needsUpdate = true;

export const islU = () => ({ uIslGo: { value: 0 }, uIslMap: { value: dot1 }, uIslMov: { value: mov0 }, uIslB: { value: new THREE.Vector4(0, 0, 1, 1) }, uFold: { value: new THREE.Vector2() } });
export const ISL_GLSL = FOLD_GLSL + `
uniform float uIslGo; uniform sampler2D uIslMap; uniform highp sampler2D uIslMov; uniform vec4 uIslB; mat3 islM = mat3(1.);
vec3 islPos(vec3 p){ if (uIslGo < .5) { p = foldPos(p); islM = foldM; return p; } int id = int(texture2D(uIslMap, (p.xz - uIslB.xy) * uIslB.zw).r * 255. + .5);
  vec4 a = texelFetch(uIslMov, ivec2(id, 0), 0), b = texelFetch(uIslMov, ivec2(id, 1), 0); float c = cos(a.w), s = sin(a.w), e = cos(b.z), f = sin(b.z);
  islM = mat3(c, s, 0., -s, c, 0., 0., 0., 1.) * mat3(e, 0., -f, 0., 1., 0., f, 0., e); return islM * (p - vec3(b.x, 0., b.y)) + vec3(b.x, 0., b.y) + a.xyz; }`;

// seen from above, on a 1 mm grid: which parts hang together? A brim ties them together, a skirt does not
export function islands(R) {
  const b = R.bounds, x0 = floor(b[0]) - 12, z0 = floor(-b[3]) - 12, W = ceil(b[1]) + 12 - x0, H = ceil(-b[2]) + 12 - z0, on = new Uint8Array(W * H), id = new Uint8Array(W * H);
  const mark = (x, z) => { const i = floor(x - x0), j = floor(z - z0); if (i >= 0 && j >= 0 && i < W && j < H) on[j * W + i] = 1; };
  for (const p of R.paths) { if (p.type === T.SKIRT) continue; for (let i = p.s; i < p.e; i++) { const x = R.X[i], y = -R.Y[i]; mark(x, y); if (i + 1 < p.e) { const u = R.X[i + 1] - x, v = -R.Y[i + 1] - y, n = floor(hypot(u, v) / .7); for (let k = 1; k <= n; k++) mark(x + u * k / (n + 1), y + v * k / (n + 1)); } } }
  const L = [], q = new Int32Array(W * H), seen = new Uint8Array(W * H); let n = 0;
  for (let s = 0; s < W * H; s++) {
    if (!on[s] || seen[s]) continue; let h = 0, t = 0; q[t++] = s; seen[s] = 1; let ax = 1e9, bx = -1e9, az = 1e9, bz = -1e9;
    while (h < t) { const c = q[h++], i = c % W, j = c / W | 0; ax = min(ax, i); bx = max(bx, i); az = min(az, j); bz = max(bz, j); for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const I = i + u, J = j + v; if (I < 0 || J < 0 || I >= W || J >= H) continue; const k = J * W + I; if (on[k] && !seen[k]) { seen[k] = 1; q[t++] = k; } } }
    if (t < 12) continue; if (++n > MAX) return null; for (let k = 0; k < t; k++) id[q[k]] = n; L.push({ x: (ax + bx + 1) / 2 + x0, z: (az + bz + 1) / 2 + z0, w: bx - ax + 1, d: bz - az + 1 });
  }
  if (n < 2) return null;
  // every other spot belongs to the nearest part, so nothing at an edge is left behind
  let h = 0, t = 0; for (let i = 0; i < W * H; i++) if (id[i]) q[t++] = i;
  while (h < t) { const c = q[h++], i = c % W; for (const k of [i ? c - 1 : -1, i < W - 1 ? c + 1 : -1, c - W, c + W]) if (k >= 0 && k < W * H && !id[k]) { id[k] = id[c]; q[t++] = k; } }
  for (let i = 0; i < id.length; i++) id[i]--; return { L, id, W, H, x0, z0 };
}

export const BEND = [.42, .6, .74, .85]; // how far to bend for each of the four cracks, left and right in turn
const reach = v => max(-1, min(1, v));

export const Pops = {
  // the line under the plate: a knob that moves with the finger, and a lit end to slide it to
  slidW() { return max(62, min(150, this.w * .13)); }, // pixels from the middle to one end, which is also how far a finger goes for a full bend
  slidTick(dt) {
    let e = this.slidEl; const on = this.cr < 4 && !this.free && this.lift > .5;
    if (!e) { e = this.slidEl = document.createElement('div'); e.id = 'slid'; e.hidden = true; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div><s></s><i class="zl"></i><i class="zr"></i><u></u><b></b></div><p></p>'; const p = document.getElementById('panel'); p.parentNode.insertBefore(e, p); }
    if (e.hidden === on) { e.hidden = !on; this.slidT = -1; } if (!on) return;
    const W = this.slidW(), t = BEND[this.cr], [, l, r, g, k] = e.firstChild.children, want = this.cr ? -this.side : 0;
    if (this.bendG || this.cr) this.slidGo = 1; else if (this.lift < .6) this.slidGo = 0;
    if ((this.slidT -= dt) < 0) {
      this.slidT = .15; e.style.width = 2 * W + 88 + 'px'; e.firstChild.style.width = 2 * W + 'px'; l.style.width = r.style.width = (1 - t) * W + 13 + 'px';
      e.className = want < 0 ? 'gl' : want > 0 ? 'gr' : 'gl gr'; const s = this.autoF ? 'Bending it for you' : want < 0 ? 'Now slide left' : want > 0 ? 'Now slide right' : 'Slide left or right'; if (e.lastChild.textContent !== s) e.lastChild.textContent = s;
      // just under the front edge of the plate, clear of the menu and the chat
      const v = this.v3.set(0, 0, this.pr.SD / 2).applyMatrix4(this.pr.sheet.matrixWorld).project(this.st.cam), w = e.offsetWidth / 2, h = e.offsetHeight, a = document.getElementById('panel').getBoundingClientRect(), c = document.getElementById('live').getBoundingClientRect();
      let x = (v.x + 1) / 2 * this.w, y = (1 - v.y) / 2 * this.h + 16, R = this.w - 8, B = this.h - 10; if (a.width) if (a.width > this.w * .8) B = a.top - 8; else R = a.left - 8;
      x = max(w + 8, min(R - w, x)); y = min(y, B - h); if (c.width && x - w < c.right + 6 && x + w > c.left - 6 && y + h > c.top - 6 && y < c.bottom) y = c.top - h - 6;
      if (!this.bendG || !e.style.transform) e.style.transform = `translate(${x - w}px,${y}px)`; // never moves under a finger
    }
    k.style.transform = `translateX(${reach(this.bend) * W}px)`; k.className = abs(this.bend) > t && (!want || want * this.bend > 0) ? 'hit' : '';
    g.style.opacity = this.slidGo ? 0 : .75; if (!this.slidGo) g.style.transform = `translateX(${sin(this.t * 2.6) * .8 * W}px)`; // shows the move until somebody tries it
  },
  popSet() { // called once, when the plate comes off
    this.isl = null; const I = islands(this.R); if (!I) return; const U = this.U, n = I.L.length, map = new THREE.DataTexture(I.id, I.W, I.H, THREE.RedFormat, THREE.UnsignedByteType), mov = new THREE.DataTexture(new Float32Array(n * 8), n, 2, THREE.RGBAFormat, THREE.FloatType);
    map.unpackAlignment = 1; map.needsUpdate = mov.needsUpdate = true; U.uIslMap.value = map; U.uIslMov.value = mov; U.uIslB.value.set(I.x0, I.z0, 1 / I.W, 1 / I.H); U.uIslGo.value = 1;
    const X = max(1, ...I.L.map(o => abs(o.x))), S = max(...I.L.map(o => o.w)); for (const o of I.L) { const r = hypot(o.w, o.d) / 2; Object.assign(o, { h: 0, v: 0, sx: 0, vs: 0, yaw: 0, vy: 0, wob: 0, t: 0, lim: min(.3, 3 / r), free: 0, key: .7 * abs(o.x) / X - .3 * o.w / S + .4 * random() }); }
    this.isl = { L: I.L, order: [...I.L].sort((a, b) => a.key - b.key), due: 0, out: 0, wait: 0, map, mov }; this.popMove(0);
  },
  popEnd() { const I = this.isl; if (!I) return; this.isl = null; this.U.uIslGo.value = 0; this.U.uIslMap.value = dot1; this.U.uIslMov.value = mov0; I.map.dispose(); I.mov.dispose(); },
  popStage(c) { this.isl.due = max(this.isl.due, floor(this.isl.L.length * STAGE[c - 1] + 1e-6)); },
  // the sheet curves most in the middle, so parts there tend to go first, and wide ones before narrow ones
  popMove(dt) {
    const I = this.isl, k = this.pr.sheetU.uBend.value, D = I.mov.image.data, n = I.L.length;
    if (I.out < I.due && (I.wait -= dt) <= 0) {
      const o = I.order[I.out++]; o.free = 1; o.v = 60 + 45 * random(); o.vy = (random() - .5) * 2.4; o.wob = (random() - .5) * .22; I.wait = min(.12, .9 / n) * (.5 + random()); this.snd.play('pop', .35 + .4 / n); if (navigator.vibrate) navigator.vibrate(8);
      const e = document.getElementById('pN'); if (e) e.textContent = `${I.out} of ${n} loose`;
    }
    I.L.forEach((o, i) => {
      const s0 = o.x + o.sx, a = s0 * k, flat = abs(k) < 1e-5;
      if (o.free) {
        o.t += dt; o.v -= 420 * dt; o.h += o.v * dt; if (o.h <= 0) { o.h = 0; o.v = abs(o.v) > 14 ? abs(o.v) * .28 : 0; o.vy *= .4; }
        o.yaw = max(-o.lim, min(o.lim, o.yaw + o.vy * dt));
        // resting on the slope it slides once it is steep enough
        const g = o.h > 0 ? 0 : max(0, abs(sin(a)) - .3 * cos(a)) * 420; o.vs = g ? o.vs + g * dt : 0; o.sx = max(-3, min(3, o.sx + Math.sign(s0) * o.vs * dt));
      }
      const x = flat ? s0 : sin(a) / k, y = flat ? 0 : (1 - cos(a)) / k, w = o.free ? o.wob * sin(o.t * 22) * exp(-o.t * 4) : sin(this.t * 70 + i * 2) * .006 * (this.jig || 0), lift = o.h + abs(sin(w)) * o.w / 2;
      D.set([x - sin(a) * lift - o.x, y + cos(a) * lift, 0, a + w], i * 4); D.set([o.x, o.z, o.yaw, 0], (n + i) * 4);
    });
    I.mov.needsUpdate = true;
  },
  popDone() { return !this.isl || this.isl.out >= this.isl.L.length; },
};
