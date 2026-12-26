// Printable models, each defined as a signed distance field in millimetres.
// x,y lie on the build plate, z is up, negative is inside. z = 0 is the plate.

const { sqrt, abs, min, max, sin, cos, atan2, PI, hypot, floor, round } = Math;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const box2 = (x, y, hx, hy, r = 0) => {
  const qx = abs(x) - hx + r, qy = abs(y) - hy + r;
  return hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - r;
};
const box3 = (x, y, z, hx, hy, hz, r = 0) => {
  const qx = abs(x) - hx + r, qy = abs(y) - hy + r, qz = abs(z) - hz + r;
  return sqrt(max(qx, 0) ** 2 + max(qy, 0) ** 2 + max(qz, 0) ** 2) + min(max(qx, qy, qz), 0) - r;
};
// 2D profile d extruded along an axis of half height h
const extrude = (d, z, h) => { const w = abs(z) - h; return min(max(d, w), 0) + hypot(max(d, 0), max(w, 0)); };
const seg2 = (px, py, ax, ay, bx, by) => {
  const vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay;
  const t = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy), 0, 1);
  return hypot(wx - vx * t, wy - vy * t);
};
// signed distance to a closed polygon [x0,y0,x1,y1,...]
export const poly2 = (px, py, v) => {
  let d = 1e9, s = 1; const n = v.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
    const ex = v[j] - v[i], ey = v[j + 1] - v[i + 1], wx = px - v[i], wy = py - v[i + 1];
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
    const bx = wx - ex * t, by = wy - ey * t; d = min(d, bx * bx + by * by);
    const a = py >= v[i + 1], b = py < v[j + 1], c = ex * wy > ey * wx;
    if ((a && b && c) || (!a && !b && !c)) s = -s;
  }
  return s * sqrt(d);
};

const glyph = {
  X: (u, v) => min(seg2(u, v, -2.6, -3.8, 2.6, 3.8), seg2(u, v, -2.6, 3.8, 2.6, -3.8)) - 0.95,
  Y: (u, v) => min(seg2(u, v, -2.7, 3.8, 0, 0.2), seg2(u, v, 2.7, 3.8, 0, 0.2), seg2(u, v, 0, 0.2, 0, -3.8)) - 0.95,
  Z: (u, v) => min(seg2(u, v, -2.5, 3.8, 2.5, 3.8), seg2(u, v, 2.5, 3.8, -2.5, -3.8), seg2(u, v, -2.5, -3.8, 2.5, -3.8)) - 0.95,
};

function cube(x, y, z) {
  const zc = z - 10;
  let d = box3(x, y, zc, 10, 10, 10, 0.7);
  if (d > 1.2) return d;
  d = max(d, -extrude(glyph.X(x, zc), y + 10, 0.8));
  d = max(d, -extrude(glyph.Y(y, zc), x - 10, 0.8));
  d = max(d, -extrude(glyph.Z(x, y), zc - 10, 0.8));
  return d;
}

// ---- tugboat ---------------------------------------------------------------
// half-breadth of the hull at station x (bow at +x), before flare
const hullHalf = (x, z) => {
  const t = clamp((x + 26) / 52, 0, 1);
  const stern = 1 - Math.pow(clamp(1 - t / 0.3, 0, 1), 3) * 0.34;
  const bw = clamp((t - 0.34) / 0.66, 0, 1), bow = Math.pow(max(0, 1 - Math.pow(bw, 2.1)), 0.78);
  const flare = 0.74 + 0.26 * Math.pow(clamp(z / 13, 0, 1.3), 0.75);
  return 12.6 * stern * bow * flare;
};
const sheer = x => 10.2 + 0.0088 * (x + 6) ** 2 * (x > -6 ? 1 : 0.35);
function tug(x, y, z) {
  const ay = abs(y);
  const ext = 24 + z * 0.24;                       // raked bow
  const hx = x > 0 ? x * 26 / ext : x;
  const hb = hullHalf(hx, z);
  const top = sheer(x);
  // approximate distance: half-breadth difference scaled by slope
  let side = (ay - hb) * (hx > 2 ? 0.62 : 0.92);
  side = max(side, -x - 25.2, x - ext);
  let hull = max(side, z - top, -z);
  hull = max(hull, -(z - 0) + 0);
  // deck well
  const well = max((ay - hb + 2.1) * (hx > 2 ? 0.62 : 0.92), -x - 22.8, x - ext + 3.4, 6.2 + max(0, (x - 10) * 0.12) - z);
  hull = max(hull, -well);
  // rub rail
  const rs = (ay - hb) * (hx > 2 ? 0.62 : 0.92), rz = z - top + 1.2, rail = max(rs - 0.8, -1 - rs, rz - 0.9, (rs - 0.8 - (rz + 0.9)) * 0.7, -x - 25.9);
  hull = min(hull, rail);
  // wheelhouse
  let cab = box3(x - 1.5, y, z - 14.2, 7.2, 7.0, 9.8, 0.8);
  const inner = box3(x - 1.5, y, z - 15.4, 5.6, 5.4, 8.2, 0.5);
  cab = max(cab, -inner);
  // doors with arched top (self-supporting), front and side windows
  const doorU = x - 1.8, arch = v => { const q = v - 17.2; return q > 0 ? hypot(doorU, q) - 2.7 : abs(doorU) - 2.7; };
  cab = max(cab, -max(arch(z), 8 - z));
  const winF = max(box2(ay - 2.9, z - 17.6, 1.9, 2.5, 0.9), -(x - 4));
  cab = max(cab, -winF);
  // roof
  const g = clamp(z - 21.7, 0, 1.9), eave = max((box2(x - 1.3, y, 7.0 + g, 6.7 + g, 0.8)) * 0.72, 21.7 - z, z - 24.4, -inner);
  const roof = min(box3(x - 1.2, y, z - 24.6, 9.0, 8.5, 1.0, 0.7), eave);
  // funnel, with band, hollow
  const fr = hypot(x + 2.6, y);
  let fun = max(fr - 3.1 + 0.02 * (z - 25), 25 - z, z - 35.2);
  fun = min(fun, max(abs(fr - 3.0) - 0.75, abs(z - 33.2) - 0.8));
  fun = max(fun, -max(fr - 1.7, 28 - z));
  // cargo hatch at the stern, bow bollard
  let hatch = box3(x + 15.5, y, z - 8.6, 4.4, 4.8, 3.4, 0.6);
  hatch = max(hatch, -box3(x + 15.5, y, z - 11.6, 3.0, 3.4, 3.2, 0.3));
  const br = hypot(x - 17.5, y);
  const boll = min(max(br - 1.5, z - 13.6, 5 - z), max(br - 2.2, abs(z - 13.2) - 0.7));
  // portholes
  let d = min(hull, cab, roof, fun, hatch, boll);
  const port = max(hypot(x - 13.5, z - 6.6) - 1.7, hb - 1.0 - ay);
  d = max(d, -port);
  return max(d, -z);
}

function vase(x, y, z) {
  const H = 72, t = z / H;
  const a = atan2(y, x) + t * 1.75, r = hypot(x, y);
  const R = 15.5 + 7.5 * sin(t * PI * 1.12 + 0.35) - 2.0 * t + 3.4 * max(0, t - 0.82) * 5;
  // eight soft ribs with crisp valleys
  const u = abs(sin(a * 4));
  const rib = 1.9 * sqrt(u + 0.02) - 1.2;
  const o = (r - R - rib) * 0.80;
  const shell = max(o, -(o + 1.02));
  const floorD = max(o, z - 1.4);
  return max(min(shell, floorD), -z, z - H);
}

// herringbone gear with a hub, web pockets and a keyed bore
function gear(x, y, z) {
  const N = 26, m = 1.75, H = 14;
  const r = hypot(x, y);
  const zz = abs(z - H / 2);
  const tw = zz * 0.034;
  let a = (atan2(y, x) + tw) * N / (2 * PI);
  a = a - floor(a) - 0.5;
  const pitch = N * m / 2, pr = r - pitch;
  // tooth half width in mm, straight flank approximation to an involute
  const half = PI * m / 4 - pr * 0.40 - 0.10;
  const u = abs(a) * 2 * PI * pitch / N;
  let teeth = max((u - half) * 0.90, pr - m * 0.95);
  teeth = smin(teeth, pr + m * 1.18, 0.7);
  let d = teeth;
  // recessed web with six round lightening holes
  const web = max(max(r - 17.0, 8.6 - r), 4.0 - zz);
  d = smax(d, -web, 0.8);
  const s = PI / 3, an = atan2(y, x), k = an - s * round(an / s);
  d = max(d, 3.4 - hypot(r * cos(k) - 12.7, r * sin(k)));
  const bore = min(r - 4.05, max(abs(x) - 1.25, abs(y - 3.4) - 2.0));
  d = max(d, -bore);
  // chamfer the ends
  d = max(d, (zz + pr * 0.75 - H / 2 - 0.4) * 0.8, zz - H / 2);
  return d;
}

function gyroid(x, y, z) {
  const R = 21, zc = z - 18.4, r = sqrt(x * x + y * y + zc * zc);
  if (r > R + 3) return r - R;
  const k = 2 * PI / 15.5;
  const g = sin(x * k) * cos(y * k) + sin(y * k) * cos(zc * k) + sin(zc * k) * cos(x * k);
  let d = max((abs(g) - 0.33) / k * 0.72, r - R);
  const ring = max(abs(hypot(x, y) - 10.4) - 2.0, z - 2.0);
  d = min(d, ring);
  return max(d, -z);
}

function toadstool(x, y, z) {
  const r = hypot(x, y);
  // stem, curved profile with a foot
  const sr = 5.4 + 3.6 * Math.exp(-z / 4.2) + 0.7 * sin(z * 0.16);
  let stem = max((r - sr) * 0.88, z - 28);
  // skirt ring
  stem = smin(stem, max(hypot(r - 6.6, (z - 18.5) * 1.5) - 1.5, 0 - z), 1.4);
  // cap: dome minus gill cavity
  const cz = z - 23;
  const dome = (sqrt(r * r + (cz * 1.18) ** 2) - 19.5) * 0.86;
  let cap = smax(dome, -(cz + 0.6 + 0.013 * r * r - 2.4), 2.0);
  const a = atan2(y, x);
  const gill = abs(sin(a * 14)) * 0.6;
  const under = (sqrt(r * r + (cz * 1.7) ** 2) - 16.2 + gill) * 0.6;
  cap = max(cap, -max(under, 0 - r + 5));
  // raised spots
  for (const [az, el, s] of SPOTS) {
    const sx = 19.4 * cos(el) * cos(az), sy = 19.4 * cos(el) * sin(az), sz = 19.4 / 1.18 * sin(el);
    const q = sqrt((x - sx) ** 2 + (y - sy) ** 2 + (cz - sz) ** 2);
    if (q < s + 3) cap = smin(cap, max(q - s, dome - 0.85), 0.5);
  }
  return max(smin(stem, cap, 1.6), -z);
}
const SPOTS = [[0.2, 1.25, 3.4], [1.5, 0.75, 3.0], [2.9, 0.95, 2.6], [4.1, 0.62, 3.2], [5.3, 0.9, 2.4], [0.5, 0.42, 2.5], [2.2, 0.32, 2.2], [3.4, 0.28, 2.0], [4.9, 0.25, 2.3], [5.9, 0.3, 1.8]];

function rocket(x, y, z) {
  const r = hypot(x, y);
  // ogive body
  const zb = z - 9;
  const t = clamp((zb - 28) / 30, 0, 1);
  const R = zb < 28 ? 8.4 + 1.5 * sin(clamp(zb / 28, 0, 1) * PI) : 8.4 * sqrt(max(0, 1 - t * t)) + 0.01;
  let d = max((r - R) * (zb > 44 ? 0.6 : 0.88), (r - z + 3.4) * 0.7, 8.5 - z);
  d = max(d, z - 66.2);
  // nozzle bell
  const bell = max(abs(r - (7.2 - (z - 1) * 0.36)) - 1.0, z - 10.5);
  d = min(d, bell);
  // porthole rims, three of them
  for (const ph of [0.55, 0.55 + 2 * PI / 3, 0.55 + 4 * PI / 3]) {
    const u = -x * sin(ph) + y * cos(ph), w = x * cos(ph) + y * sin(ph);
    if (w > 0) {
      const q = hypot(u, z - 34);
      d = max(d, -max(q - 2.7, 7.9 - w));
      d = min(d, max(abs(q - 3.2) - 0.75, r - R - 0.9, 6 - w));
    }
  }
  // band
  d = min(d, max(r - R - 0.7, abs(z - 45.5) - 0.8, 4 - r));
  // three swept fins reaching the plate
  const s = 2 * PI / 3, an = atan2(y, x), k = an - s * round(an / s);
  const fx = r * cos(k), fy = r * sin(k);
  const f = poly2(fx, z, FIN);
  d = smin(d, max(f, abs(fy) - 1.35 - max(0, 11 - fx) * 0.10), 1.1);
  return max(d, -z);
}
const FIN = [5.5, 14.5, 8, 31, 12.5, 26, 17.8, 14, 19.4, 0, 14.6, 0, 11.2, 8];

function hook(x, y, z) {
  // printed on its side: profile lies in x,y so layers run along the load
  const W = 16, zc = z - W / 2;
  let p = box2(x + 13, y, 2.6, 24, 1.2);
  // open J: a sloping arm, a round belly, an upturned tip
  const cx = 6.6, cy = -4.2, q0 = hypot(x - cx, y - cy), a = atan2(y - cy, x - cx);
  let arm = a > -2.3 && a < 0.45 ? abs(q0 - 8.6) - 2.7 : 1e3;
  arm = min(arm, hypot(x - cx - 8.6 * cos(0.45), y - cy - 8.6 * sin(0.45)) - 3.3);
  arm = smin(arm, seg2(x, y, -13, -7.0, cx + 8.6 * cos(-2.3), cy + 8.6 * sin(-2.3)) - 3.0, 2);
  p = max(smin(p, arm, 6), -(x + 15.6));
  let d = extrude(p + 0.8, zc, W / 2 - 0.8) - 0.8;
  // screw holes through the plate with a countersink
  for (const hy of [16.5, -18.5]) {
    const q = hypot(y - hy, zc);
    d = max(d, -(q - 2.15), -(q - 2.15 - max(0, x + 12.6)) * 0.7);
  }
  return max(d, -z);
}

// a kingfisher on a stump, beak up so it prints without supports
export const ell = (x, y, z, a, b, c) => { const k = sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2), g = sqrt((x / a / a) ** 2 + (y / b / b) ** 2 + (z / c / c) ** 2); return k < 0.05 ? -min(a, b, c) : k * (k - 1) / g; };
const beakAt = (x, z) => { const c = 0.70, s = 0.714, u = (x - 9.2) * c + (z - 46.5) * s, v = -(x - 9.2) * s + (z - 46.5) * c; return [u, v]; };
function fisher(x, y, z) {
  const ay = abs(y), r = hypot(x, y);
  // body leans back a little, wings folded against it
  const lx = x + (z - 25) * 0.10; let d = ell(lx, y, z - 24.5, 11.6, 10.4, 17);
  d = smin(d, sqrt((x - 2.6) ** 2 + y * y * 1.03 + (z - 43.5) ** 2) - 9.4, 5);
  d = smin(d, ell((x + 5.2) * 0.97 + (z - 25) * 0.24, ay - 7.2, z - 25 + (x + 5) * 0.2, 6.6, 4.1, 15), 0.9);
  // crest
  d = smin(d, ell(x + 3.4, y, z - 50.4, 5.2, 2.6, 4.2), 3);
  // tail reaches down past the perch
  d = smin(d, max(ell(x + 9.5 + (z - 8) * -0.22, y, z - 9, 3.6, 4.8, 14), -z), 2);
  const [u, v] = beakAt(x, z), t = clamp(u / 19.5, 0, 1); d = smin(d, max((hypot(v * 1.05, y) - 3.5 * (1 - t) - 0.42) * 0.94, -u - 4, u - 19.5), 0.8);
  d = min(d, sqrt((x - 6.4) ** 2 + (ay - 7.5) ** 2 + (z - 45.6) ** 2) - 1.75);
  // stump with bark grooves
  const a = atan2(y, x + 1.5), q = hypot(x + 1.5, y) - 10.5 - 1.6 * Math.exp(-z / 2.4) - 0.45 * abs(sin(a * 7 + sin(z * 0.8) * 0.5));
  d = smin(d, max(q * 0.9, z - 9.2), 1.0); void r;
  return max(d, -z);
}
// ---- rope dragon -------------------------------------------------------------
// Print in place: a head and thirteen lengths of coiled rope, each holding the next by a round tongue in a closed socket.
const ROPE = (() => {
  const P = 7.5, D2 = PI / 180, turn = [6, 12, 8, 8, 20, 26, 26, 12, 9, 20, 28, 32, 34], R = [7.0, 7.5, 7.8, 7.8, 7.7, 7.5, 7.3, 7.0, 6.5, 5.9, 5.3, 4.7, 4.2];
  let a = 205 * D2, x = -7.5, y = -24; const S = [{ x, y, a, R: 8 }]; // the head comes first, facing against the walk
  for (let i = 0; i < 13; i++) { const st = i ? P : 10; a += turn[i] * D2 / 2; x -= st * cos(a); y -= st * sin(a); a += turn[i] * D2 / 2; S.push({ x, y, a, R: R[i] }); }
  for (let i = 0; i < S.length; i++) { const s = S[i], n = S[i + 1]; s.c = cos(s.a); s.s = sin(s.a); if (n) { const w = i ? .5 : .62, m = (s.a + n.a) / 2, px = s.x + (n.x - s.x) * w, py = s.y + (n.y - s.y) * w; s.B = { x: px, y: py, c: cos(m), s: sin(m) }; n.F = s.B; } }
  return S;
})();
const cone = (x, y, z, bx, by, bz, nx, ny, nz, r, h) => { x -= bx; y -= by; z -= bz; const t = x * nx + y * ny + z * nz, q = sqrt(max(0, x * x + y * y + z * z - t * t)); return max((q - r * (1 - t / h) - .22) * .92, -t, t - h); };
const cap3 = (x, y, z, a, b, c, d, e, f, r0, r1) => { const vx = d - a, vy = e - b, vz = f - c, wx = x - a, wy = y - b, wz = z - c, t = clamp((wx * vx + wy * vy + wz * vz) / (vx * vx + vy * vy + vz * vz), 0, 1); return sqrt((wx - vx * t) ** 2 + (wy - vy * t) ** 2 + (wz - vz * t) ** 2) - r0 - (r1 - r0) * t; };
// one turn of laid rope: v runs across it (0..1), w along it
const lay = (v, w) => { const c = 2 * v - 1, q = abs(sin(w + c * 1.15)); return 1.25 * (1 - sqrt(max(0, 1 - c * c * .97))) + .42 * (1 - sqrt(q)); };
function rope(x, y, z) { // [rope, pale parts, eyes]
  let body = 1e9, pale = 1e9, eye = 1e9;
  for (let i = 0; i < ROPE.length; i++) {
    const S = ROPE[i], dx = x - S.x, dy = y - S.y, far = hypot(dx, dy) - (i ? i === 13 ? 18.5 : i === 3 || i === 8 ? 16.5 : S.R + 3.5 : 19.5); if (far > 3.5) { body = min(body, far); continue; } // a safe lower bound is enough out here
    const u = dx * S.c + dy * S.s, v = -dx * S.s + dy * S.c, av = abs(v), R = S.R; let d, p = 1e9;
    const db = S.B ? (x - S.B.x) * S.B.c + (y - S.B.y) * S.B.s - .3 : u + P2, df = S.F ? -((x - S.F.x) * S.F.c + (y - S.F.y) * S.F.s) - .3 : 1e9;
    if (!i) {
      d = smin(ell(u, v, z - 5.0, 8.6, 8.2, 7.9), ell(u - 9.6, v, z - 3.1, 8.2, 5.4, 5.5), 3.2);
      const f = clamp((7 - u) / 4, 0, 1), w = (u + 9) / 3.4; if (f > 0 && d < 3) d += f * .8 * lay(w - floor(w), atan2(z - 4, v) * 6.5);
      d = max(d, -max(abs(z - 3.3 - .012 * (u - 9) ** 2) - .32, 7 - u, -.6 - d), -(hypot(u - 16.2, av - 1.9, z - 6.4) - .8), -db);
      d = min(d, sqrt((u - 4.6) ** 2 + (av - 6.1) ** 2 + (z - 9.0) ** 2) < 3 ? smin(d, sqrt((u - 4.4) ** 2 + (av - 5.7) ** 2 + (z - 9.2) ** 2) - 2.2, .8) : d);
      eye = min(eye, sqrt((u - 5.1) ** 2 + (av - 6.6) ** 2 + (z - 9.1) ** 2) - 1.75);
      p = min(cone(u, av, z, -2.6, 4.0, 10.2, -.35, .22, .91, 2.3, 7.5), cone(u, v, z, 1.8, 0, 12, -.25, 0, .97, 1.9, 5), cone(u, av, z, -3.0, 5.3, 6.6, -.36, .52, .78, 1.9, 7)); p = max(p, -db);
    } else {
      const zz = max(0, z - 3.4), q = zz > 0 ? hypot(v, zz) : av, top = 3.4 + R * PI / 2, arc = zz > 0 ? 3.4 + atan2(zz, av) * R : z, w = v > 0 ? arc : 2 * top - arc, L = max(.5, df + (i === 13 ? u + 3.6 : db)), k = clamp((i === 13 ? u + 3.6 : db) / L, 0, .9999) * 2;
      d = max((q - R + lay(k - floor(k), w * 1.25)) * .8, -df, i === 13 ? -(u + 3.6) : -db);
      p = cone(u, v, z, -.2, 0, 2.6 + R, -.2, 0, .98, .9 + R * .21, 2.4 + R * .36);
      if (i === 3 || i === 8) {
        const o = R - 1.5; const leg = min(cap3(u, av, z, 0, o, 2.3, .8, R + 3.6, 2.4, 2.7, 2.4) + .3 * abs(sin(av * 1.9 + z)), cap3(u, av, z, .8, R + 3.6, 2.4, 4.4, R + 5.4, 1.5, 2.4, 2.1)); d = min(d, av < R + 2.4 ? max(leg, -df, -db) : leg);
        for (const t of [-2, 0, 2]) p = min(p, cap3(u, av, z, 5.6, R + 5.4 + t, 1.1, 7 - abs(t) * .3, R + 5.4 + t * 1.25, .9, 1.15, .75));
      }
      if (i === 13) { d = min(d, sqrt((u + 5.6) ** 2 + v * v + (z - 3.4) ** 2) - 4.1 + .35 * abs(sin((u - v) * 1.5 + z))); for (const t of [-2, -1, 0, 1, 2]) p = min(p, cap3(u, v, z, -8.6, t * .9, 1.3, -16.5 + abs(t), t * 2.6, 1.0, 1.35, 1.1)); }
    }
    if (S.B) { const t = (x - S.B.x) * S.B.c + (y - S.B.y) * S.B.s, e = -(x - S.B.x) * S.B.s + (y - S.B.y) * S.B.c, c2 = min(hypot(t - 2.8, e) - 2.3, box2(t - 1.2, e, 1.8, 1.5)); d = max(d, -(c2 + max(0, z - 3.9) * .85) * .8); }
    if (S.F) { const t = (x - S.F.x) * S.F.c + (y - S.F.y) * S.F.s, e = -(x - S.F.x) * S.F.s + (y - S.F.y) * S.F.c; d = min(d, max(min(hypot(t - 2.8, e) - 1.75, box2(t - .6, e, 2.4, .95)), z - 3.3)); }
    body = min(body, d); pale = min(pale, p);
  }
  return [body, pale, eye];
}
const P2 = 9;
const dragon = (x, y, z) => { const r = rope(x, y, z); return max(min(r[0], r[1], r[2]), -z); };

// ---- modular drawers -----------------------------------------------------------
// Stands on its back, so the case and all three drawers are plain upright walls and come out already assembled.
const POD = { W: 26, H: 22, D: 26, bay: [[0, 11.5, 23.5, 8], [-12.5, -9.5, 11, 10], [12.5, -9.5, 11, 10]] };
const podIcon = [ // what lives in each drawer: a wrench, a nut, a screw
  (x, y) => min(max(hypot(x + 17, y) - 4.2, -box2(x + 20, y, 3.4, 1.5)), box2(x + 9.5, y, 5, 1.25), max(abs(hypot(x + 2.2, y) - 2.9) - 1.1, -9)),
  (x, y) => { const a = atan2(y, x + 5.6), s = PI / 3, r = hypot(x + 5.6, y); return max(r * cos(a - s * round(a / s)) - 4.2, 2.1 - r); },
  (x, y) => min(box2(x + 5.6, y - 4, 3.2, 1.2), box2(x + 5.6, y + 1.2, 1.25, 4.6), box2(x + 5.6, y - .4, 2.3, .55), box2(x + 5.6, y + 2, 2.3, .55), box2(x + 5.6, y + 4.4, 2.0, .55)),
];
function pod(x, y, z) { // [case and drawer bodies, faces, icons, which drawer]
  const { W, H, D, bay } = POD, cut = (abs(x) + abs(y) - W - H + 3.4) * .707; // two clipped corners
  let c2 = box2(x, y, W, H, .6); if (x * y < 0) c2 = max(c2, cut);
  const rib = max(abs(abs(y) - 10) - 2.2 + (abs(x) - W) * .6, abs(x) - W - 1.4, W - 1 - abs(x)); c2 = min(c2, rib, max(abs(abs(x) - 17) - 4.4, abs(y + H + .9) - 1.1)); // side rails, two feet
  let hole = 1e9, body = 1e9, face = 1e9, ico = 1e9, n = 0;
  for (let i = 0; i < 3; i++) {
    const [cx, cy, hx, hy] = bay[i], lx = x - cx, ly = y - cy; hole = min(hole, box2(lx, ly, hx + .5, hy + .5, .5)); const o = box2(lx, ly, hx, hy, .4); if (o > 6) { body = min(body, o); continue; }
    const well = max(abs(lx) - hx + 1.5, -hy + 1.5 - ly, 2 - z, (z - (D - 4.5) + (hy - ly) * .9) * .74); body = min(body, max(o, -well, z - D + 1.6));
    // the face: flat label on the left, a folded wedge to pull on the right, split along a slant
    const sl = (lx - (i ? 1.5 : 7) - ly * .55) * .876, up = sl > 0 ? min(sl * .75, 4.6) * clamp(.35 + (ly + hy) / (2 * hy), .35, 1) : 0, f = max(o, D - 1.6 - z, (z - D - up) * .78);
    if (f < face) { face = f; n = sl > 0 ? i ? 1 : 2 : 4; } ico = min(ico, max(podIcon[i](lx, ly), D - .4 - z, z - D - .9));
  }
  body = min(body, max(c2, -hole, z - D + .6));
  return [body, face, ico, n];
}
const drawers = (x, y, z) => { const r = pod(x, y, z); return max(min(r[0], r[1], r[2]), -z); };
// ---- little off-roader ----------------------------------------------------------
// Print in place: each axle is one piece with its two wheels, trapped in a tunnel through the body. The belly and the
// flats on the tyres share the plate. Pick it up and the wheels drop by the gap in the tunnels, and then it rolls.
const HEEP = { ax: 15.5, zc: 8, R: 8.5, gap: .5 };
const axleR = ay => 2.3 + clamp(ay - 6.4, 0, 3.6) * .8;
function heep(x, y, z) { // [body, wheels, which body colour]
  const { ax, zc, R, gap } = HEEP, ay = abs(y), wx = abs(x) - ax, wz = z - zc, wr = hypot(wx, wz), dia = (abs(wx) + abs(wz)) * .707; // axles are square on edge, so nothing under them is flat
  const a = atan2(wz, wx), tread = z < 3.4 ? .3 : ay > 11 ? .55 * clamp(cos(a * 16) * 3 + (ay > 13.6 ? -1 : 1), 0, 1) : .3;
  let w = smax(wr - R + tread, abs(ay - 12.9) - 3.4, .9); w = max(w, -max(wr - 5.4 + (16.3 - ay) * .9, 13.6 - ay) * .75, -max(wr - 1.5, 13 - ay)); // tyre and dished hub
  w = min(w, max(dia - axleR(ay), ay - 12));
  // tub: widens at 45 degrees from the belly, so it needs no supports
  const slab = max(ay - min(14.4, 8.6 + z), (abs(x + 1.2) - min(25.4, 21.5 + z)) , z - 20.2);
  const nose = x > 6 ? max(ay - 14.4 + (x - 6) * .13, z - 20.4 + (x - 6) * .06) : -1e3; let b = max(slab, nose);
  const u = x - (7.4 - (z - 20) * .42), cab = max(box2(x + 9.6, y, 16.8, 14.4 - max(0, z - 20) * .09, 1.2), u * .92, z - 33.6, 18 - z); b = min(b, smax(cab, max(abs(x + 9.6) - 17.4, ay - 14) + z - 32.6, .8));
  const fl = max(abs(wr - 11.5) - 1.0, abs(ay - 14) - 2.2, 9.5 - z + max(0, ay - 14.4) * 1.1, abs(x + 1.2) - 25.2); // flares over the tyres
  b = max(b, -max(wr - R - 1.6, 8.9 - ay)); b = min(b, fl);
  const f2 = x - 23.8; b = min(b, max(ay - 14.5 + max(0, f2 - 2) * .7, f2 - 4.4, -f2 - 2, z - 8.4, (max(ay - 8.8, x - 20.4) - z) * .7)); // bumpers
  const r2 = -26.4 - x; b = min(b, max(ay - 14, r2 - 2.6, -r2 - 2, z - 7.6, (max(ay - 8.8, -22.8 - x) - z) * .7));
  const sr = hypot(y, z - 21.5), spare = smax(sr - 8.2 + max(0, r2) * .75, max(r2 - 4.6, -r2 - 1), .5); b = min(b, spare); b = max(b, -max(wr - R - 1, 8.9 - ay)); // nothing reaches the tyres
  // engraving: windows, doors, grille, lights, roof ribs
  let cut = 1e9, col = z > 31 || z > 20.4 && r2 < 0 && x < -30 ? 2 : 0; const side = ay - (14.4 - max(0, z - 20) * .09);
  const win = min(box2(x + 19.2, z - 26, 4.9, 3.9, 1), max(box2(x + 5.4, z - 26, 7.2, 3.9, 1), (x - 3.4 + (z - 22) * .42) * .92)); cut = min(cut, max(win, -.9 - side));
  const door = max(abs(max(box2(x + 5.2, z - 20.6, 8.0, 10.6, 1.6), (x - 5.0 + (z - 20) * .42) * .92, -(wr - 14.8))) - .32, -.5 - side); cut = min(cut, door);
  const ws = max(box2(y, z - 26, 11.6, 4, 1), -.9 - u * .92); cut = min(cut, ws);
  const nx = x > 6 ? x - 24.2 : -9; const gr = max(abs(y - 2.6 * clamp(round(y / 2.6), -2, 2)) - .62, abs(z - 14.4) - 3.6, -nx - 1.4, nx - 3), lamp = hypot(ay - 9.2, z - 15.2); cut = min(cut, gr, max(abs(lamp - 2.5) - .36, -nx - .8, nx - 3));
  if (z > 31) cut = min(cut, max(abs(y - 3.6 * clamp(round(y / 3.6), -3, 3)) - .5, abs(x + 9.8) - 12.5, 33 - z));
  cut = min(cut, max(abs(sr - 4.6) - .4, 3.8 - r2)); b = max(b, -cut * .9);
  if (win < .1 && side > -1.3 || ws < .1 && z > 21 || spare < .1 && r2 > .4 || gr < .15) col = 1; else if (lamp < 2.2 && nx > -1) col = 2;
  b = max(b, -(dia - axleR(max(6.4, min(ay, 9.2))) - gap)); // tunnels
  return [b, w, col];
}
const offroader = (x, y, z) => { const r = heep(x, y, z); return max(min(r[0], r[1]) * .9, -z); };
// colour regions return a tool number for a point on or in the model
const COL = {
  heep: (x, y, z) => { const r = heep(x, y, z); return r[1] < r[0] ? 1 : r[2]; },
  dragon: (x, y, z) => { const r = rope(x, y, z); return r[2] < .05 && r[2] < r[0] + 1.2 ? 2 : r[1] < .05 && r[0] > -.5 ? 1 : 0; },
  pod: (x, y, z) => { const r = pod(x, y, z); return r[2] < .1 && z > POD.D - .3 ? 3 : r[1] < .1 && z > POD.D - 1.7 && r[3] < 4 ? r[3] : 0; },
  tug: (x, y, z) => { if (z > 23.5) return z > 32.3 && hypot(x + 2.6, y) < 4.4 ? 1 : 2; if (z > 6.3 && box2(x - 1.5, y, 7.5, 7.3) < 0) return 3; if (z > 6.3 && x < -10.6 && box2(x + 15.5, y, 4.8, 5.2) < 0) return 2; if (hypot(x - 17.5, y) < 2.5 && z > 9) return 2; if (z > sheer(x) - 2.3 && z < sheer(x) + 1 && abs(y) > hullHalf(x > 0 ? x * 26 / (24 + z * .24) : x, z) - 1) return 3; return z < 4.4 ? 0 : 1; },
  toadstool: (x, y, z) => { const r = hypot(x, y), cz = z - 23; if (cz < -1.2 || r < 6.5 && cz < 8 || (sqrt(r * r + (cz * 1.18) ** 2) - 19.5) * 0.86 < -1.5) return 0; for (const [az, el, s] of SPOTS) { const a = x - 19.4 * cos(el) * cos(az), b = y - 19.4 * cos(el) * sin(az), c = cz - 19.4 / 1.18 * sin(el); if (a * a + b * b + c * c < (s + 0.1) ** 2) return 0; } return 1; },
  rocket: (x, y, z) => { const r = hypot(x, y); if (z > 52) return 1; if (abs(z - 45.5) < 0.95) return 2; const zb = z - 9, R = zb < 28 ? 8.4 + 1.5 * sin(clamp(zb / 28, 0, 1) * PI) : 9.2; if (abs(z - 34) < 4.2 && r > 6.4) for (const ph of [0.55, 0.55 + 2 * PI / 3, 0.55 + 4 * PI / 3]) if (hypot(-x * sin(ph) + y * cos(ph), z - 34) < 4.1 && x * cos(ph) + y * sin(ph) > 0) return 2; return r > R + 0.35 || z < 9 ? 1 : 0; },
  fisher: (x, y, z) => { const ay = abs(y); if (hypot(x + 1.5, y) > 7 && z < 9.4 && x > -11 || z < 5 && x > -11) return 3; const [u, v] = beakAt(x, z); if (u > 0.6 && hypot(v, y) < 4.6 && x > 8.6) return 3; if (sqrt((x - 6.4) ** 2 + (ay - 7.5) ** 2 + (z - 45.6) ** 2) < 1.95) return 3; if (hypot(x + 1.0, (z - 41.2) * 0.9) < 3.1 && ay > 5) return 2; if (x > 3.2 + (z - 37) ** 2 * 0.28 && z > 33.6 && z < 40.6) return 2; if (hypot((x - 5.4) * .8, z - 43) < 2.9 && ay > 5) return 1; if (z < 35.5 && x + (z - 25) * 0.10 > -0.5 + ay * 0.16 && ay < 9.6) return 1; return 0; },
};

export const MODELS = {
  fisher:   { name: 'Kingfisher', f: fisher, b: [-15.5, 24, -13, 13, 61.6], infill: 12, col: COL.fisher, base: 3, colours: ['ocean', 'orange', 'white', 'galaxy'], blurb: 'Four colours, and the beak is unforgiving.' },
  cube:     { name: 'Calibration cube', f: cube, b: [-10.6, 10.6, -10.6, 10.6, 20], infill: 15, blurb: 'Twenty millimetres of truth.' },
  tug:      { name: 'Harbour tug', f: tug, col: COL.tug, colours: ['red', 'galaxy', 'orange', 'white'], b: [-27, 33, -13.8, 13.8, 35.4], infill: 15, blurb: 'Arches, portholes and a raked bow.' },
  vase:     { name: 'Twisted vase', f: vase, b: [-28, 28, -28, 28, 72], infill: 0, thin: 1, blurb: 'Thin walls. Every wobble shows.' },
  gear:     { name: 'Herringbone gear', f: gear, b: [-25, 25, -25, 25, 14], infill: 40, blurb: 'Has to mesh. Tolerances matter.' },
  gyroid:   { name: 'Gyroid orb', f: gyroid, b: [-21.5, 21.5, -21.5, 21.5, 39.4], infill: 15, heals: 1, blurb: 'Pure travel moves. Stringing magnet.' },
  toadstool:{ name: 'Toadstool', f: toadstool, col: COL.toadstool, colours: ['white', 'red'], b: [-21, 21, -21, 21, 40.4], infill: 12, supports: true, blurb: 'That cap will not print in mid air.' },
  rocket:   { name: 'Toy rocket', f: rocket, col: COL.rocket, colours: ['white', 'red', 'ocean'], b: [-20, 20, -20, 20, 66.2], infill: 12, blurb: 'Tall, narrow, three small feet.' },
  dragon:   { name: 'Rope Dragon', f: dragon, col: COL.dragon, colours: ['teal', 'white', 'galaxy'], b: [-28, 29, -35.5, 37, 16.8], infill: 12, blurb: 'Fourteen pieces that must never fuse.' },
  pod:      { name: 'PODULITH Drawers', f: drawers, col: COL.pod, colours: ['galaxy', 'orange', 'teal', 'white'], b: [-27.7, 27.7, -24.2, 22.3, 30.6], infill: 12, blurb: 'Three drawers, already in their case.' },
  heep:     { name: 'PIP Heep 4x4', f: offroader, col: COL.heep, colours: ['ocean', 'galaxy', 'white'], b: [-31.6, 28.6, -16.8, 16.8, 33.6], infill: 12, blurb: 'Prints in place. Rolls off the plate.' },
  hook:     { name: 'Coat hook', f: hook, b: [-17, 19.5, -25, 25, 16], infill: 40, blurb: 'Someone will hang a wet coat on this.' },
};

export function gradient(f, x, y, z, e = 0.12) {
  const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
  const l = sqrt(gx * gx + gy * gy + gz * gz) || 1;
  return [gx / l, gy / l, gz / l];
}
