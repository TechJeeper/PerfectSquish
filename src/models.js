// Printable models, each defined as a signed distance field in millimeters.
// x,y lie on the build plate, z is up, negative is inside. z = 0 is the plate.

import { phone, phoneCol, PARTS, B as PB } from './phone.js';
import { peony, BANDS, S as PS, TOP } from './peony.js';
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

// Rigid Organizer: five small bins in front, three tall ones behind them, a card slot at the back, and mesh panels.
// It stands on its flat bottom to print. The mesh is all diamonds, because a hole with a pointed roof needs no support.
const RG = { x: 34, y0: -24, mid: -6.5, y1: 12, y2: 21.5, lo: 18, hi: 44, back: 27, T: 1.8, d: .5 }, RGt = y => min(RG.hi, RG.lo + (y - RG.y0) * .98), RGf = [-1.5, -.5, .5, 1.5].map(i => i * 12.88), RGb = [-10.75, 10.75];
const mesh45 = (u, v, ok) => { const s = 2.85, p = (u + v) * .70711, q = (u - v) * .70711, a = Math.round(p / s) * s, b = Math.round(q / s) * s; return ok((a + b) * .70711, (a - b) * .70711) ? max(abs(p - a), abs(q - b)) - .93 : 9; };
function rigid(x, y, z) {
  const G = RG, X = abs(x), T = G.T, t = RGt(y), slope = (z - G.lo - (y - G.y0) * .98) * .714, cut = max(z - G.hi, slope);
  const plan = (y0, y1, c) => max(X - G.x, y0 - y, y - y1, (X - G.x + max(y0 - y, y - y1) + c) * .70711);
  const shell = max(plan(G.y0, G.y1, 2.6), cut), rear = max(plan(G.y1 - 6, G.y2, 2.6), z - G.back); let d = min(shell, rear); if (d > 4) return d;
  // the bins, cut from above
  const zf = 1.4 - z, bin = (x0, x1, y0, y1) => max(x0 - x, x - x1, y0 - y, y - y1, zf), W = G.x - T; let c = 9;
  if (y < G.mid + 3) { let a = -W; for (const e of [...RGf, W + G.d]) { c = min(c, bin(a, e - G.d, G.y0 + T, G.mid - T / 2)); a = e + G.d; } c = min(c, max(X - W, G.y0 + T - y, y - G.mid + T / 2, -slope - 1.3)); }
  if (y > G.mid - 3 && y < G.y1 + 2) { let a = -W; for (const e of [...RGb, W + G.d]) { c = min(c, bin(a, e - G.d, G.mid + T / 2, G.y1 - T)); a = e + G.d; } c = min(c, max(X - W, G.mid + T / 2 - y, y - G.y1 + T, -cut - 1.3)); }
  if (y > G.y1 - 3) c = min(c, max(X - W, G.y1 - y, y - G.y2 + T, zf)); d = max(d, -c);
  // mesh: front panel, the wall between the rows, then the sides and the dividers
  if (y < G.y0 + T + .6) d = max(d, -mesh45(x, z - 9.2, (u, v) => abs(u) < 27.5 && abs(v) < 4.6));
  else if (abs(y - G.mid) < T / 2 + .6) d = max(d, -mesh45(x, z - 9.2, (u, v) => { if (abs(u) > 29 || v < -4.4 || v > 19) return false; for (const e of RGf) if (abs(u - e) < 2.2) return false; for (const e of RGb) if (abs(u - e) < 2.2) return false; return true; }));
  else { const side = X > G.x - T - .6; d = max(d, -mesh45(y, z, (u, v) => { const g = RGt(u) - v; if ((!side && abs(u - G.mid) < 2.8) || u > 8.2 || g < (side ? 4 : 5.2) || v < 4.6) return false; return side ? u > -14.5 && g < 17 : u > -20; })); }
  if (X > G.x - .55 && y < -14) { const u = y + 18.2, v = z - 8.6; d = max(d, -max(abs(u) - 2.9, abs(v) - 4.8, (abs(u) + abs(v) - 5.9) * .70711, G.x - .55 - X)); } // the notch pressed into each side
  return max(d, -z);
}

// Toasty Duck: a duck in a pom-pom hat, scarf and mittens, hugging a slice of toast.
// Everything that sticks out is a teardrop (round on top, 45 degrees underneath), so it prints sitting up with no supports.
const drop = (r, w, R) => w < 0 && r < -w ? (r - w - 1.4142 * R) * .70711 : sqrt(r * r + w * w) - R;
const limb = (x, y, z, a, b, c, d, e, f, r0, r1) => { const vx = d - a, vy = e - b, t = clamp(((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy), 0, 1); return drop(hypot(x - a - vx * t, y - b - vy * t), z - c - (f - c) * t, r0 + (r1 - r0) * t); };
const TD = [0, 0, 0, 0]; // feathers, beak and toast, wool, eyes
function toastyAt(wx, wy, z) {
  const x = -wy, y = wx; // it faces the front of the plate
  const ay = abs(y), hx = x - 5, hr = hypot(hx, y), an = atan2(y, hx);
  // body: an egg that narrows gently to a wide flat base
  const lo = z < 13 ? 1 - .17 * ((13 - z) / 13) ** 2 : 1; let b = ell((x + 2) / lo, y / lo, z < 13 ? 0 : z - 13, 19, 15.5, 14.5) * .9;
  b = smin(b, cap3(x, y, z, -13, 0, 15, -21, 0, 27, 7, 1.6), 5); const egg = b;
  b = smin(b, sqrt(hx * hx + y * y + (z - 35) ** 2) - 12, 3);
  b = smin(b, min(limb(x, ay, z, -13, 10.6, 20, 0, 13.6, 16, 1.6, 5), limb(x, ay, z, 0, 13.6, 16, 12.5, 9.2, 12.5, 5, 3.2)), 1.6);
  // bill, with a line for the smile
  let bill = max(ell(x - 16, y, z - 34, 7.8, 6.8, 4.6), (x - z + 13.5) * .70711); bill = max(bill, -max(abs(z - 33.4 - .04 * y * y) - .32, -.6 - bill));
  // toast: a slice standing on the plate, crust proud of the crumb, a heart of jam in the middle
  const w = 6.4 + clamp((z - 9) * .8, 0, 1.9), lobe = z > 13.4 ? smin(hypot(ay - 4.5, z - 13.4) - 3.8, max(ay - 5, z - 15.6), .6) : max(ay - w, -z);
  const crumb = max(lobe, x - 19.7, 16.2 - x), rim = max(abs(lobe + .8) - .8, 15.8 - x, x - 20.6), back = max(ay - 5.4, z - 14.5, 8 - x, x - 16.6);
  const hu = ay, hv = z - 8, heart = max((hu * hu * .9 + (hv - .75 * Math.pow(hu, .8)) ** 2 - 7.6) * .2, x - 20.5, 18.5 - x);
  // wool
  const knit = .22 * sin(an * 26), dome = ell(hx, y, max(0, z - 43), 10.4, 10.4, 11.4) + knit, hat = max(dome, 42 - z), brim = drop(abs(hr - 9.4), z - 43.4, 2.7) + .28 * sin(an * 30);
  const pom = drop(hr, z - 56.6, 4.3) + .35 * sin(an * 7) * sin(z * 1.7);
  const wrap = drop(abs(hr - 8.3), z - 26, 3.3) + .2 * sin(an * 20 + z * 1.6);
  const tail = max(egg - 2.1, abs(y - 7.2 + (z - 20) * .12) - 3, z - 26, (11.4 - z + egg) * .70711, 4 - x) + .16 * sin(z * 3.2);
  const mitt = min(max(drop(hypot(x - 15.9, ay - 7.9), z - 11.8, 4), (ay - z + 1.2) * .70711), drop(hypot(x - 19.6, ay - 6.4), z - 13, 1.9)), cuff = drop(hypot(x - 12.6, ay - 9), z - 12.4, 4);
  const eye = sqrt((x - 14.4) ** 2 + (ay - 7) ** 2 + (z - 36.6) ** 2) - 2;
  TD[0] = min(b, crumb, back); TD[1] = min(bill, rim, brim, pom, cuff); TD[2] = min(hat, wrap, tail, mitt, heart); TD[3] = eye; return TD;
}
const toasty = (x, y, z) => { const d = ell(x, y + 1, z - 28, 26, 32, 44); if (d > 6) return d; const r = toastyAt(x, y, z); return max(min(r[0], r[1], r[2], r[3]), -z); };

// Mini Druid: head and body are one block with no neck, on stubby legs, and he is not impressed.
// Nothing needs supports: hems climb off the legs and hands grow out of the body at 45 degrees, and the cloak stands on the plate.
const MD = [0, 0, 0, 0, 0, 0]; // cloak, face, beard and eyes, wood
function druidAt(wx, wy, z) {
  const f = -wy, s = wx, as = abs(s), k = .70711;
  const up = z > 46 ? (z - 46) / 13 : 0, wide = 11.8 + .9 * cos((z - 46) * .19) * clamp((z - 8) / 22, .3, 1), deep = wide * .84;
  const peg = z > 46 ? ell(s, f, z - 46, 12.7, 10.7, 13) * .95 : (hypot(s, f * wide / deep) - wide) * .86; // head and body in one
  const leg = hypot(as - 5.5, f * .92) - 4.7, hem = (leg - z + 9) * k;
  const body = max(peg, hem, z - 60);
  // cloak: a shell round the back that reaches the plate, and a hood round the face
  const fl = max(0, 18 - z) * .11, cr = (hypot(s, (f + .6) * 1.13) - wide - 2.1 - fl) * .86, fold = .35 * sin(atan2(s, -f) * 11) * clamp((36 - z) / 20, 0, 1);
  const cloak = max(cr + fold, -cr - 2.5, f + 1.5 + (z < 30 ? 0 : (30 - z) * .5), z - 40);
  const zo = z - 45.5 - (z > 47 ? clamp(peg, 0, 3) : 0);
  const hd = z > 46 ? ell(s, f + .5, z - 46, 14.8, 12.8, 15.4) * .95 : (hypot(s, (f + .5) * 1.156) - 14.8 + max(0, 40 - z) * .75) * .84;
  const peak = cap3(s, f, z, 0, -4, 56, 0, -9.5, 61.5, 5.2, 1.6), open = max(hypot(s / 10.2, zo / (zo > 0 ? 9.2 : 12)) * 9.6 - 9.6, 1 - f);
  const hood = max(smin(hd, peak, 3), -open, 33 - z), trim = max(abs(open) - 1.1, abs(hd) - .7, 36 - z, 1.5 - f);
  // arms hang by his sides, fists grown out of the body
  const arm = (g, n) => max(limb(s * g, f, z, 11.6, 0, 31, 13.8, n, 20, 3.9, 3.3), (peg - z + 11.5) * k);
  const fist = (g, n) => max(limb(s * g, f, z, 9.6, n * .5, 14.6, 14.6, n, 17, 3.7, 3.7), (peg - z + 9.6) * k), n1 = 3.2, n2 = 3.2;
  const cuff = (g, n) => max(drop(hypot(s * g - 13.7, f - n + .3), z - 21, 4.1), 19.6 - z, (peg - z + 11.5) * k);
  // face: a big nose, heavy eyelids and a frown
  const sk = max(peg - .2, 38 - z, open - .6, -f), nose = drop(hypot(s, f - 11.6), z - 44.8, 3);
  const lid = z - 47.9 - (as - 4.4) * .16, eye = max(peg - .75, hypot(as - 4.5, z - 47.2) - 3, lid, 0 - f), pup = max(peg - 1.1, hypot(as - 3.9, z - 46.7) - 1.35, lid, 0 - f);
  const bz = z - 50.2 - (as - 4.5) * .34, brow = max(peg - 2 - min(0, bz + .6), abs(bz) - 1.25, abs(as - 4.6) - 3.6, -f);
  // beard: combed into locks, ending in a point
  const bw = 9.4 * Math.pow(clamp((z - 20.5) / 17, 0, 1), .62), bu = clamp((z - 20) / 17, 0, 1), bt = 3.7 * bu * (2 - bu) + .32 * cos(s * 2.3 + sin(z * .5) * .8);
  const beard = max(peg - bt, (as - bw) * .8, z - 42 + as * .12 - max(0, as - 6.5) * 1.5, 20.6 - z, -f);
  const tash = max(limb(as, f, z, 1.6, 13, 40.4, 8, 10.6, 37.8, 2.2, 1), 0 - f);
  // belt, boots, antlers
  const belt = max(peg - .9, (peg - z + 16.4) * k, abs(z - 18.2) - 1.5, hem), buck = max(peg - 1.7, (peg - z + 15.2) * k, abs(max(as, abs(z - 18.2)) - 1.9) - .7, -f, hem);
  const boot = box3(as - 5.6, f - 1.9, z - 2, 4.7, 7.4, 5, 2.6), cuffs = max(leg - .7, abs(z - 7.4) - 1.1);
  const horn = min(cap3(as, f, z, 6, -1, 54, 11.4, -1.4, 65, 1.9, 1.5), cap3(as, f, z, 11.4, -1.4, 65, 10, -1.4, 71, 1.5, 1.1), cap3(as, f, z, 9.8, -1.3, 62, 14.6, -1.3, 67.6, 1.4, 1.1));
  MD[0] = min(body, cloak, hood, trim, arm(1, n1), arm(-1, n2)); MD[1] = min(sk, nose, fist(1, n1), fist(-1, n2), buck); MD[2] = min(beard, tash, brow, eye); MD[3] = min(max(leg, z - 13), boot, cuffs, belt, horn, pup); MD[4] = pup; MD[5] = nose; return MD;
}
const druid = (x, y, z) => { const d = box3(x, y, z - 36, 21, 17, 38); if (d > 5) return d; const r = druidAt(x, y, z); return max(min(r[0], r[1], r[2], r[3]) * .9, -z); };

// Vase 007: round belly, narrow neck, flared lip, and eighteen ridges that swirl round it. One continuous thin wall.
const V7 = [[0, 13.4, 34], [.33, 22.4, 0], [.74, 12.4, 0], [1, 18.8, 34]], V7H = 74;
function vase7(x, y, z) {
  const H = V7H, t = z < 0 ? 0 : z > H ? 1 : z / H, r = hypot(x, y), i = t < V7[1][0] ? 0 : t < V7[2][0] ? 1 : 2, [t0, p, m] = V7[i], [t1, q, n] = V7[i + 1], w = t1 - t0, s = (t - t0) / w, s2 = s * s, s3 = s2 * s;
  const R = (2 * s3 - 3 * s2 + 1) * p + (s3 - 2 * s2 + s) * w * m + (3 * s2 - 2 * s3) * q + (s3 - s2) * w * n, dR = ((6 * s2 - 6 * s) * (p - q)) / w + (3 * s2 - 4 * s + 1) * m + (3 * s2 - 2 * s) * n;
  const o0 = r - R; if (o0 > 5 || o0 < -7 && z > 8) return max(abs(o0) * .7 - 2, z - H, -z); // well clear of the wall
  const tw = 2.1 * (3 * t * t - 2 * t * t * t), dtw = 12.6 * t * (1 - t), a = atan2(y, x) + tw, u = a * 9, su = sin(u), cu = cos(u), c = sqrt(su * su + .03), fade = min(1, (1 - t) * 9) * min(1, .35 + t * 6), A = 1.7 * fade, B = .45 * fade;
  const rib = A * (c - .75) + B * sin(a * 5 + 1.3), da = A * 9 * su * cu / c + B * 5 * cos(a * 5 + 1.3), g = 1 / sqrt(1 + (da / max(r, 6)) ** 2 + ((dR + da * dtw) / H) ** 2), o = (o0 - rib) * g;
  return max(min(max(o, -(o + 1.02)), max(o, z - 1.4)), -z, z - H);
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
// Print in place, lying on its side: two wheels, the spare and one whole side of the car share the plate. Each axle stands
// up through the body as one piece, an hourglass with 45 degree cones, so neither the wheels nor the wells need supports.
const HEEP = { ax: 14.5, zc: 8.6, R: 8.6, W: 16, r0: 2.8, gap: .72 };
const coneR = ay => HEEP.r0 + max(0, ay - 4.3);
function heep(px, py, pz) { // [body, wheels, which body color]. Inside, y runs across the car and z is up when it stands on its wheels
  const { ax, zc, R, W, gap } = HEEP, x = -px, y = pz - W, z = 17 + py, ay = abs(y), wx = abs(x) - ax, wz = z - zc, wr = hypot(wx, wz);
  const tread = ay > 10.4 ? .6 * clamp(cos(atan2(wz, wx) * 18 + abs(ay - 13) * 1.5) * 3 + .4, 0, 1) : 0;
  let w = max(wr - R + tread, (wr - coneR(ay)) * .707, ay - W, (wr - R + ay - W + .7) * .707); w = max(w, -max((wr - 5.6 + W - ay) * .707, W - 3.6 - ay)); // tire, cone and dished hub
  // tub, bonnet and cab. Whatever leans out over the plate leans at 45 degrees
  const f2 = x - 25, r2 = -26.2 - x, u = x - (7.4 - (z - 20) * .42), side = ay - W;
  let b = max(side, (side + 7 - z) * .707, f2, r2, 3.6 - z, z - (x > 6 ? 20.6 - (x - 6) * .06 : 21.2), x > 6 ? (side + z - 16) * .707 : -1e3);
  b = min(b, max(side, (side + z - 31.8) * .707, r2, u * .92, 18 - z, z - 33.6));
  const zi = abs(z - 26.2), room = max(zi - 5, (ay + zi - 14) * .707, -24.2 - x, 21.2 - z); // hollow cab with a pointed ceiling, open at the windscreen
  const win = max(min(box2(x + 18.4, z - 26.2, 5, 4.2, 1), max(box2(x + 4.6, z - 26.2, 6.4, 4.2, 1), (u + 2.2) * .92)), 21.4 - z); b = max(b, -min(room, win));
  const seat = max(min(max(abs(x + 8.6) - 1.2, z - 27), max(abs(x + 20.4) - 1.2, z - 26.4)), (side + z - 21.2) * .707, 20 - z); b = min(b, seat);
  b = min(b, max(side, (side + max(0, f2 - 1)) * .707, f2 - 3.6, -f2 - 4, abs(z - 7) - 2.5), max(side, (side + max(0, r2 - 1)) * .707, r2 - 3.6, -r2 - 4, abs(z - 7) - 2.5)); // bumpers
  const sy = y + 7.8, sr = hypot(sy, z - 20), spare = max(sr - 8.8, abs(sy) - 8.2, (abs(sy) + abs(z - 20)) * .707 - 8.2, r2 - 4.4, -r2 - 1, (sr - 8.8 + r2 - 3.6) * .707); b = min(b, spare);
  b = min(b, max((ay - 3 - z + 3.6) * .707, 2.3 - z, z - 6, abs(x + .6) - 21)); // spine under the belly
  b = max(b, -(wr - min(coneR(ay) + gap, R + 1.6)) * .707); // wells and tunnels, one steady gap from the wheels
  // engraving: doors, flares, grille, lights, roof ribs
  let cut = max(abs(wr - 12) - .32, -.5 - side, 8 - z), col = 0;
  cut = min(cut, max(abs(max(box2(x + 4, z - 16.4, 7.6, 11.8, 1.4), (u + 1) * .92, 12.9 - wr)) - .32, -.5 - side), max(abs(z - 20.6) - .3, -.5 - side, x - 6));
  const gr = max(abs(y - 2.6 * clamp(round(y / 2.6), -2, 2)) - .62, abs(z - 14.4) - 3.4, -f2 - 1.3), lamp = hypot(ay - 9.4, z - 14.8); cut = min(cut, gr, max(abs(lamp - 2.5) - .36, -f2 - .8));
  cut = min(cut, max(abs(y - 3.6 * clamp(round(y / 3.6), -3, 3)) - .5, abs(x + 11) - 11.5, 33 - z), max(abs(sr - 4.6) - .4, 3.8 - r2)); b = max(b, -cut * .9);
  if (z > 31.3) col = 2; else if (spare < .1 && r2 > .2 || seat < .1 && z > 21.3 || gr < .15 || abs(z - 7) < 2.6 && (f2 > .1 || r2 > .1)) col = 1; else if (lamp < 2.2 && f2 > -1) col = 2;
  return [b, w, col];
}
const offroader = (x, y, z) => { const r = heep(x, y, z); return max(min(r[0], r[1]) * .9, -z); };
// ---- stack of bins ---------------------------------------------------------------
// Prints on its back with every bin already in its bay, then stands up. Under each front the scoop climbs at 45 degrees, so
// the only thing holding the bins apart is half a millimeter of air. y is up when it stands, z comes out of the front.
const WACK = { W: 23, D: 17, y0: -26, row: 13, in: 21.2, cut: [[-9.4, 8.6], [3.2], [-6.4, 9.8], [-11.6, -1]] }; // cut: where one bin ends and the next starts, bottom row last
function wacky(x, y, z) { // [case, bins, row counted from the top]
  const { W, D, y0, row, cut } = WACK, I = WACK.in, n = clamp(floor((y - y0) / row), 0, 3), cy = y0 + (n + .5) * row, ly = y - cy, hy = row / 2 - .8, r = 3 - n, top = y0 + 4 * row;
  let c = max(abs(x) - W + max(0, .55 - abs(ly - (ly > 0 ? 1 : -1) * row / 2)), y0 - y, y - top, z - D); // a groove where the modules stack
  c = max(c, -box2(x, ly, I, hy, .5));
  c = min(c, max(box2(x, y - y0 + 1.1, W + 1, 1.3, .5), z - D - 1)); // foot
  let tray = max(box2(x, y - top - 1.6, W + 1, 1.9, .5), z - D - 1); // grid top: four by two chamfered pockets
  const px = x - 11.6 * (clamp(round(x / 11.6 - .5), -2, 1) + .5), pz = z - 9 - 8.6 * (z > 9 ? .5 : -.5), dp = top + 3.5 - y; tray = max(tray, -max((box2(px, pz, 5.4, 3.9, 1) + dp) * .707, dp - 2.3)); c = min(c, tray);
  const e = cut[r]; let b = 1e9;
  for (let i = 0; i <= e.length; i++) {
    const l = i ? e[i - 1] + .28 : -I + .5, h = i < e.length ? e[i] - .28 : I - .5, hx = (h - l) / 2, lx = x - (l + h) / 2, H = hy - .5, o = box2(lx, ly, hx, H, .4); if (o > 6) { b = min(b, o); continue; }
    const up = clamp((ly - H + 5.4) * .95, 0, 4.6), rib = abs(lx) > hx - 1.3 ? .7 : up > .2 && up < 4.4 ? -.22 * (sin(ly * 5) > 0 ? 1 : 0) : 0; // the lip you pull, ribbed for a thumb
    const well = max(abs(lx) - hx + 1.3, -H + 1.3 - ly, 1.6 - z, (z - D - 2.7 + (H - ly)) * .707); b = min(b, max(o, -well, (z - D - .4 - up - rib) * .72));
  }
  return [c, b, r];
}
const organizer = (x, y, z) => { const r = wacky(x, y, z); return max(min(r[0], r[1]), -z); };
// color regions return a tool number for a point on or in the model
const COL = {
  druid: (x, y, z) => { const r = druidAt(x, y, z), a = r[0], b = r[1], c = r[2], d = r[3]; return r[4] < .12 ? 3 : r[5] < .12 && c > -.1 && z < 48 ? 1 : c < .12 && c <= min(b, d) + .3 && c <= a + .1 ? 2 : d < .12 && d <= b + .3 && d <= a + .3 ? 3 : b < .12 && b <= a + .2 ? 1 : 0; },
  toasty: (x, y, z) => { const r = toastyAt(x, y, z); return r[3] < .1 ? 3 : r[2] < .1 && r[2] <= r[1] + (y < -17 && z < 20 ? .6 : 0) && r[2] <= r[0] + .3 ? 2 : r[1] < .1 && r[1] <= r[0] + .5 ? 1 : 0; },
  wacky: (x, y, z) => { const r = wacky(x, y, z); return r[1] < r[0] && z > WACK.D - 1.7 ? (r[2] + 1) % 4 : 0; },
  heep: (x, y, z) => { const r = heep(x, y, z); return r[1] < r[0] ? 1 : r[2]; },
  dragon: (x, y, z) => { const r = rope(x, y, z); return r[2] < .05 && r[2] < r[0] + 1.2 ? 2 : r[1] < .05 && r[0] > -.5 ? 1 : 0; },
  pod: (x, y, z) => { const r = pod(x, y, z); return r[2] < .1 && z > POD.D - .3 ? 3 : r[1] < .1 && z > POD.D - 1.7 && r[3] < 4 ? r[3] : 0; },
  tug: (x, y, z) => { if (z > 23.5) return z > 32.3 && hypot(x + 2.6, y) < 4.4 ? 1 : 2; if (z > 6.3 && box2(x - 1.5, y, 7.5, 7.3) < 0) return 3; if (z > 6.3 && x < -10.6 && box2(x + 15.5, y, 4.8, 5.2) < 0) return 2; if (hypot(x - 17.5, y) < 2.5 && z > 9) return 2; if (z > sheer(x) - 2.3 && z < sheer(x) + 1 && abs(y) > hullHalf(x > 0 ? x * 26 / (24 + z * .24) : x, z) - 1) return 3; return z < 4.4 ? 0 : 1; },
  toadstool: (x, y, z) => { const r = hypot(x, y), cz = z - 23; if (cz < -1.2 || r < 6.5 && cz < 8 || (sqrt(r * r + (cz * 1.18) ** 2) - 19.5) * 0.86 < -1.5) return 0; for (const [az, el, s] of SPOTS) { const a = x - 19.4 * cos(el) * cos(az), b = y - 19.4 * cos(el) * sin(az), c = cz - 19.4 / 1.18 * sin(el); if (a * a + b * b + c * c < (s + 0.1) ** 2) return 0; } return 1; },
  rocket: (x, y, z) => { const r = hypot(x, y); if (z > 52) return 1; if (abs(z - 45.5) < 0.95) return 2; const zb = z - 9, R = zb < 28 ? 8.4 + 1.5 * sin(clamp(zb / 28, 0, 1) * PI) : 9.2; if (abs(z - 34) < 4.2 && r > 6.4) for (const ph of [0.55, 0.55 + 2 * PI / 3, 0.55 + 4 * PI / 3]) if (hypot(-x * sin(ph) + y * cos(ph), z - 34) < 4.1 && x * cos(ph) + y * sin(ph) > 0) return 2; return r > R + 0.35 || z < 9 ? 1 : 0; },
  fisher: (x, y, z) => { const ay = abs(y); if (hypot(x + 1.5, y) > 7 && z < 9.4 && x > -11 || z < 5 && x > -11) return 3; const [u, v] = beakAt(x, z); if (u > 0.6 && hypot(v, y) < 4.6 && x > 8.6) return 3; if (sqrt((x - 6.4) ** 2 + (ay - 7.5) ** 2 + (z - 45.6) ** 2) < 1.95) return 3; if (hypot(x + 1.0, (z - 41.2) * 0.9) < 3.1 && ay > 5) return 2; if (x > 3.2 + (z - 37) ** 2 * 0.28 && z > 33.6 && z < 40.6) return 2; if (hypot((x - 5.4) * .8, z - 43) < 2.9 && ay > 5) return 1; if (z < 35.5 && x + (z - 25) * 0.10 > -0.5 + ay * 0.16 && ay < 9.6) return 1; return 0; },
};

export const MODELS = {
  fisher:   { name: 'Kingfisher', f: fisher, b: [-15.5, 24, -13, 13, 61.6], infill: 12, col: COL.fisher, base: 3, colours: ['ocean', 'orange', 'white', 'galaxy'], blurb: 'Four colors, and the beak is unforgiving.' },
  cube:     { name: 'Calibration cube', f: cube, b: [-10.6, 10.6, -10.6, 10.6, 20], infill: 15, blurb: 'Twenty millimeters of truth.' },
  tug:      { name: 'Harbor tug', f: tug, col: COL.tug, colours: ['red', 'galaxy', 'orange', 'white'], swapAt: [[4.4, 'the hull']], b: [-27, 33, -13.8, 13.8, 35.4], infill: 15, blurb: 'Arches, portholes and a raked bow.' },
  vase:     { name: 'Twisted vase', f: vase, b: [-28, 28, -28, 28, 72], infill: 0, thin: 1, blurb: 'Thin walls. Every wobble shows.' },
  vase7:    { name: 'Vase 007', f: vase7, b: [-23.5, 23.5, -23.5, 23.5, 74], infill: 0, thin: 1, blurb: 'Shaken by ringing. Not stirred.' },
  rigid:    { name: 'Rigid Organizer', f: rigid, col: (x, y, z) => z < 3.5 || z > 35.1 ? 1 : 0, colours: ['galaxy', 'orange'], swapAt: [[3.5, 'the bins'], [35.1, 'the rim']], b: [-34, 34, -24, 21.5, 44], infill: 12, blurb: 'Eight bins, one card slot, no nonsense.' },
  gear:     { name: 'Herringbone gear', f: gear, b: [-25, 25, -25, 25, 14], infill: 40, blurb: 'Has to mesh. Tolerances matter.' },
  gyroid:   { name: 'Gyroid orb', f: gyroid, b: [-21.5, 21.5, -21.5, 21.5, 39.4], infill: 15, heals: 1, blurb: 'Pure travel moves. Stringing magnet.' },
  toadstool:{ name: 'Toadstool', f: toadstool, col: COL.toadstool, colours: ['white', 'red'], b: [-21, 21, -21, 21, 40.4], infill: 12, supports: true, blurb: 'That cap will not print in mid air.' },
  rocket:   { name: 'Toy rocket', f: rocket, col: COL.rocket, colours: ['white', 'red', 'ocean'], swapAt: [[52, 'the nose']], b: [-20, 20, -20, 20, 66.2], infill: 12, blurb: 'Tall, narrow, three small feet.' },
  dragon:   { name: 'Rope Dragon', f: dragon, col: COL.dragon, colours: ['teal', 'white', 'galaxy'], b: [-28, 29, -35.5, 37, 16.8], infill: 12, blurb: 'Fourteen pieces that must never fuse.' },
  pod:      { name: 'PODULITH Drawers', f: drawers, col: COL.pod, colours: ['galaxy', 'orange', 'teal', 'white'], b: [-27.7, 27.7, -24.2, 22.3, 30.6], infill: 12, blurb: 'Three drawers, already in their case.' },
  heep:     { name: 'PIP Heep 4x4', f: offroader, col: COL.heep, colours: ['ocean', 'galaxy', 'white'], b: [-29, 31, -17, 16.9, 32], stand: 1, infill: 12, blurb: 'Prints on its side. Drives off on its wheels.' },
  wacky:    { name: 'WackyStacky Organizer', f: organizer, col: COL.wacky, colours: ['galaxy', 'red', 'macaw', 'ocean'], b: [-24.2, 24.2, -28.6, 29.7, 22.6], stand: 1, infill: 12, blurb: 'Eleven bins, one print, no assembly.' },
  toasty:   { name: 'Toasty Duck', f: toasty, col: COL.toasty, colours: ['macaw', 'orange', 'red', 'galaxy'], b: [-19, 19, -23, 23, 61.2], infill: 12, blurb: 'Hat, scarf, mittens, toast. Ready.' },
  druid:    { name: 'Mini Druid', f: druid, col: COL.druid, colours: ['teal', 'macaw', 'white', 'galaxy'], b: [-19.2, 19.2, -16, 15.4, 72.3], infill: 12, blurb: 'Small druid. Large opinions.' },
  // fold: prints flat as three joined pieces and opens up afterwards
  phone:    { name: 'Folding phone stand', f: phone, fold: PARTS, col: phoneCol, colours: ['galaxy', 'orange', 'teal'], b: PB, stand: 1, infill: 15, blurb: 'Three pieces, two hinges, no assembly.' },
  // hue: where each color starts. Solid all through, 0.08 mm layers, and what you see depends on the thickness alone
  peony:    { name: 'HugeForge Flower', f: peony, hue: BANDS, solid: 1, stand: 1, col: (x, y, z) => { let k = 0; while (k < 3 && z >= BANDS[k + 1]) k++; return k; }, colours: ['galaxy', 'ocean', 'red', 'white'], swapAt: [[BANDS[1], 'the shadows'], [BANDS[2], 'the petals'], [BANDS[3], 'the light']], b: [-PS, PS, -PS, PS, TOP], infill: 100, blurb: 'A painting made of nothing but thickness.' },
  hook:     { name: 'Coat hook', f: hook, b: [-17, 19.5, -25, 25, 16], infill: 40, blurb: 'Someone will hang a wet coat on this.' },
};

export function gradient(f, x, y, z, e = 0.12) {
  const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
  const l = sqrt(gx * gx + gy * gy + gz * gz) || 1;
  return [gx / l, gy / l, gz / l];
}
