// A real slicer: distance field -> layers -> perimeters, solid skins, sparse
// infill, supports, brim, travel moves -> planned motion with acceleration.
import { MODELS, gradient } from './models.js';

export const T = { OUTER: 0, INNER: 1, SOLID: 2, SPARSE: 3, SUPPORT: 4, SKIRT: 5, BRIM: 6, TOP: 7 };
const { sqrt, abs, min, max, hypot, floor, ceil, PI } = Math;
const LW0 = 0.45;              // line width for a 0.4 nozzle
const G = 0.3;                 // slicing grid, mm

class Grow {
  constructor(C, n = 8192) { this.C = C; this.a = new C(n); this.n = 0; }
  push(v) { if (this.n === this.a.length) { const b = new this.C(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; }
  done() { return this.a.slice(0, this.n); }
}

// How many of a model fit on the plate, and where each one goes. Gaps leave room for the nozzle, and for a brim.
// what the printer on the bench can fit: printable width and depth, purge line position, most copies
// crisps are flat, so they may sit closer together and closer to the edge: cw, ch and cmax
export const PLATE = { w: 196, h: 156, line: -96, max: 9, cw: 222, ch: 178, cmax: 20 };
// solid layers over and under the infill, unless somebody picks their own
export const skins = lh => [max(3, ceil(0.8 / lh)), max(3, ceil(0.6 / lh))];
export function layout(key, n = 12, brim = false) {
  const b = MODELS[key].b, flat = key === 'crisp' && !brim, g = brim ? 18 : flat ? 5 : 9, w = b[1] - b[0], h = b[3] - b[2], rows = max(1, Math.floor(((flat ? PLATE.ch : PLATE.h) + g) / (h + g))), cols = max(1, min(Math.floor(((flat ? PLATE.cw : PLATE.w) + g) / (w + g)), flat ? Math.floor(PLATE.cmax / rows) : 99)), fit = flat ? cols * rows : min(PLATE.max, cols * rows), N = max(1, min(n, fit));
  let best = null; for (let c = 1; c <= min(cols, N); c++) { const r = ceil(N / c); if (r > rows) continue; const s = max(c * (w + g), r * (h + g)); if (!best || s < best.s) best = { s, c, r }; }
  const at = []; for (let i = 0; i < N; i++) { const r = Math.floor(i / best.c), k = i % best.c, inRow = min(best.c, N - r * best.c); at.push([(k - (inRow - 1) / 2) * (w + g), (r - (best.r - 1) / 2) * (h + g)]); }
  return { fit, at };
}
// Lay the finished toolpaths out once per copy, the way a slicer prints several parts at once: layer by layer, part by part.
function multiply(A, paths, layers, at, box) {
  const B = A.map(a => new a.constructor(a.length * at.length + 4000)), out = []; let n = 0, prev = paths[0].tool, swaps = 0;
  const ex = max(...at.map(o => abs(o[0]))), ey = max(...at.map(o => abs(o[1]))), cx = (box[0] + box[1]) / 2, cy = (box[2] + box[3]) / 2;
  const add = (q, dx, dy, first) => {
    const s = n; for (let i = 0; i < A.length; i++) B[i].set(A[i].subarray(q.s, q.e), s); n += q.e - q.s; if (dx || dy) for (let i = s; i < n; i++) { B[0][i] += dx; B[1][i] += dy; }
    const tc = q.tool !== prev ? prev + 1 : 0; if (tc) swaps++; prev = q.tool; out.push({ ...q, s, e: n, id: out.length, tc, ox: dx, oy: dy, air: first && q.k > 1 ? 1 : q.air });
  };
  const ring = q => { // stretch the skirt around everything
    let c = []; for (let i = q.s; i < q.e; i++) c.push(A[0][i] + Math.sign(A[0][i] - cx) * ex, A[1][i] + Math.sign(A[1][i] - cy) * ey); c = split(c, 5); const s = n;
    for (let i = 0; i < c.length / 2; i++) { for (let j = 0; j < A.length; j++) B[j][n] = A[j][q.s]; B[0][n] = c[2 * i]; B[1][n++] = c[2 * i + 1]; } out.push({ ...q, s, e: n, id: out.length });
  };
  layers.forEach((L, k) => {
    const s = out.length, P = paths.slice(L.s, L.e), runs = []; let sk = 0;
    for (const q of P) { if (q.type === T.SKIRT) { if (sk++) ring(q); else add(q, 0, 0); continue; } const key = q.type === T.BRIM ? -1 : q.tool, r = runs[runs.length - 1]; if (r && r.key === key) r.P.push(q); else runs.push({ key, P: [q] }); }
    for (const r of runs) for (const o of k & 1 ? [...at].reverse() : at) r.P.forEach((q, i) => add(q, o[0], o[1], !i));
    L.s = s; L.e = out.length;
  });
  return { A: B.map(b => b.slice(0, n)), paths: out, swaps };
}

// ---- belt printers ----------------------------------------------------------
// The gantry leans at 45 degrees, so every layer is a slanted plane that starts on the belt and rises the way the belt travels.
// To slice for one, the model is cut as if it lay tilted: across the belt is x, up the slanted layer is y, and layers stack along z.
// r says which side of the model goes first: 0 right, 1 back, 2 left, 3 front.
export const BELT = { w: 100, h: 100, strip: 6 };
const R2 = Math.SQRT1_2;
export function beltFit(b, r, S = 1) { // [across from, to, along from, to, height]
  const [x0, x1, y0, y1, H] = b.map(v => v * S); return r === 0 ? [-y1, -y0, x0, x1, H] : r === 1 ? [x0, x1, y0, y1, H] : r === 2 ? [y0, y1, -x1, -x0, H] : [-x1, -x0, -y1, -y0, H];
}
export const beltOk = (b, r) => { const q = beltFit(b, r); return q[1] - q[0] <= BELT.w && q[4] <= BELT.h; };
function tilt(f, b, r, S, sup) { // what holds up the front end starts on the belt well ahead of the part
  const [u0, u1, s0, s1, H] = beltFit(b, r, S), W0 = (s1 + (sup ? H : 0)) * R2, e = .02;
  const at = r === 0 ? (u, s, z) => f(s, -u, z) : r === 1 ? (u, s, z) => f(u, s, z) : r === 2 ? (u, s, z) => f(-s, u, z) : (u, s, z) => f(-u, -s, z);
  return { W0, s0, s1, u0, u1, H, r, b: [u0, u1, s0 * R2, (s1 + H) * R2, (H - s0) * R2 + W0], f: (u, v, t) => { const w = t - W0, s = (v - w) * R2, z = (v + w) * R2; return max(at(u, s, z), -z, z - H - e, s0 - e - s, s - s1 - e, u0 - e - u, u - u1 - e); } };
}

// params: {lh, infill, walls, supports, brim, speed (mm/s), accel, scale}
export function* slice(key, p) {
  let copies = 1, box = null, lost = 0; const LW = p.lw || LW0;
  const model = MODELS[key], S0 = p.scale || 1, fm = S0 === 1 ? model.f : (x, y, z) => model.f(x / S0, y / S0, z / S0) * S0, BT = p.belt ? tilt(fm, model.b, p.belt.r, S0, p.supports) : null, S = BT ? 1 : S0;
  const f = BT ? BT.f : fm;
  const [bx0, bx1, by0, by1, H0] = BT ? BT.b : model.b, H = H0 * S;
  const pad = p.brim ? 5.4 : 1.5;
  const x0 = bx0 * S - pad, y0 = by0 * S - pad;
  const nx = ceil((bx1 * S + pad - x0) / G) + 1, ny = ceil((by1 * S + pad - y0) / G) + 1, NN = nx * ny;
  const lh = p.lh, fh = LW < .3 ? .14 : LW > .5 ? LW * .42 : p.solid && lh < .1 ? .16 : max(0.2, min(lh, 0.28));
  const nL = max(2, Math.round((H - fh) / lh) + 1);
  const layerZ = k => fh + k * lh;          // top of layer k
  const D = new Array(nL), edge = k => BT.W0 - layerZ(k) + (k ? lh : fh) / 2, onBelt = (q, k, m) => BT && y0 + (q / nx | 0) * G < edge(k) + m; // where the belt crosses a layer, and what rests on it
  const N4 = [1, -1, nx, -nx], N4b = [-1, 1, -nx, nx]; // the four neighbors of a cell
  const cpx = new Float32Array(NN), cpy = new Float32Array(NN), F = new Float32Array(NN);

  // --- pass 1: 2D signed distance per layer ---------------------------------
  const B = 8;
  for (let k = 0; k < nL; k++) {
    const h = k ? lh : fh, z = layerZ(k) - h * 0.5;
    for (let bj = 0; bj < ny; bj += B) for (let bi = 0; bi < nx; bi += B) {
      const i1 = min(bi + B, nx), j1 = min(bj + B, ny);
      const c = f(x0 + (bi + B / 2) * G, y0 + (bj + B / 2) * G, z);
      if (abs(c) > 3.2) { for (let j = bj; j < j1; j++) F.fill(c > 0 ? 9 : -9, j * nx + bi, j * nx + i1); }
      else for (let j = bj; j < j1; j++) for (let i = bi; i < i1; i++) F[j * nx + i] = f(x0 + i * G, y0 + j * G, z);
    }
    const d = D[k] = new Float32Array(NN);
    let any = false;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const q = j * nx + i, v = F[q]; cpx[q] = 1e6; cpy[q] = 1e6;
      if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) { if (v < 0) F[q] = 0.01; continue; }
      const s = v < 0;
      if ((F[q - 1] < 0) !== s || (F[q + 1] < 0) !== s || (F[q - nx] < 0) !== s || (F[q + nx] < 0) !== s) {
        any = true;
        // nearest crossing along the axes, refined with the gradient
        let gx = (F[q + 1] - F[q - 1]) * 0.5, gy = (F[q + nx] - F[q - nx]) * 0.5;
        const g2 = gx * gx + gy * gy;
        let ox = 0, oy = 0, ok = false;
        if (g2 > 1e-5) { ox = -v * gx / g2; oy = -v * gy / g2; ok = hypot(ox, oy) < 1.3; }
        let best = 9, bx = 0, by = 0;
        for (let e = 0; e < 4; e++) {
          const o = e === 0 ? -1 : e === 1 ? 1 : e === 2 ? -nx : nx, dx = e === 0 ? -1 : e === 1 ? 1 : 0, dy = e === 2 ? -1 : e === 3 ? 1 : 0, u = F[q + o]; if ((u < 0) === s) continue;
          const t = v / (v - u); if (t < best) { best = t; bx = dx * t; by = dy * t; }
        }
        if (!ok || hypot(ox, oy) > best + 1e-3) { ox = bx; oy = by; }
        cpx[q] = i + ox; cpy[q] = j + oy;
      }
    }
    if (any) {
      // take over a neighbor's nearest wall point when it is closer. Most cells have no neighbor that knows one yet
      const try1 = (q, i, j, o) => { const X = cpx[q + o]; if (X > 1e5) return; const Y = cpy[q + o], u = cpx[q] - i, v = cpy[q] - j; if ((X - i) * (X - i) + (Y - j) * (Y - j) < u * u + v * v) { cpx[q] = X; cpy[q] = Y; } };
      const try4 = (q, i, j, a, b, c, d) => {
        const A = cpx[a], B = cpx[b], C = cpx[c], E = cpx[d]; if (A > 1e5 && B > 1e5 && C > 1e5 && E > 1e5) return; let bx = cpx[q], by = cpy[q], m = (bx - i) * (bx - i) + (by - j) * (by - j), hit = false, Y, n;
        if (A <= 1e5) { Y = cpy[a]; n = (A - i) * (A - i) + (Y - j) * (Y - j); if (n < m) { m = n; bx = A; by = Y; hit = true; } }
        if (B <= 1e5) { Y = cpy[b]; n = (B - i) * (B - i) + (Y - j) * (Y - j); if (n < m) { m = n; bx = B; by = Y; hit = true; } }
        if (C <= 1e5) { Y = cpy[c]; n = (C - i) * (C - i) + (Y - j) * (Y - j); if (n < m) { m = n; bx = C; by = Y; hit = true; } }
        if (E <= 1e5) { Y = cpy[d]; n = (E - i) * (E - i) + (Y - j) * (Y - j); if (n < m) { m = n; bx = E; by = Y; hit = true; } }
        if (hit) { cpx[q] = bx; cpy[q] = by; }
      };
      for (let pass = 0; pass < 2; pass++) {
        for (let j = 1; j < ny - 1; j++) {
          for (let i = 1; i < nx - 1; i++) { const q = j * nx + i; try4(q, i, j, q - 1, q - nx, q - nx - 1, q - nx + 1); }
          for (let i = nx - 2; i > 0; i--) try1(j * nx + i, i, j, 1);
        }
        for (let j = ny - 2; j > 0; j--) {
          for (let i = nx - 2; i > 0; i--) { const q = j * nx + i; try4(q, i, j, q + 1, q + nx, q + nx + 1, q + nx - 1); }
          for (let i = 1; i < nx - 1; i++) try1(j * nx + i, i, j, -1);
        }
      }
    }
    for (let j = 0, q = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) {
      const s = F[q] < 0 ? -1 : 1;
      const u = cpx[q] - i, v = cpy[q] - j; d[q] = cpx[q] > 1e5 ? s * 50 : s * sqrt(u * u + v * v) * G;
    }
    yield { stage: 'Slicing', p: 0.45 * (k + 1) / nL };
  }

  // --- supports, top down ---------------------------------------------------
  const sup = new Array(nL); let hasSup = false;
  // What counts as trouble: a region that starts with nothing under it, or a ledge
  // reaching more than a millimeter past the layer below. A span held on two
  // opposite sides is a bridge, and short bridges print fine.
  let airN = 0, airV = 0, allV = 0, air0 = 0, fly = BT && new Uint8Array(NN), flyN = BT && new Uint8Array(NN); // on a belt: what starts in mid air, and all that is laid on top of it before it joins the rest
  let ovArea = 0, islands = 0, bridge = 0, badZ = 1e9; const bad = [], need = new Array(nL);
  { let tiny = new Uint8Array(NN), tinyN = new Uint8Array(NN); const seen = new Uint8Array(NN), st = [], cells = [], DIR = Array.from({ length: 12 }, (_, i) => [Math.cos(i * PI / 6), Math.sin(i * PI / 6)]);
    for (let k = 1; k < nL; k++) {
      if (NN * (k & 15) > 6e5 || !(k & 15)) yield { stage: 'Supports', p: 0.45 };
      const d = D[k], e = D[k - 1]; let nd = null; seen.fill(0); tinyN.fill(0); if (BT) flyN.fill(0); // specks too small to notice must not count as footing for the next layer
      for (let q = 0; q < NN; q++) if (d[q] < 0 && !seen[q]) { // whole islands
        st.length = cells.length = 0; st.push(q); seen[q] = 1; let held = 0, firm = 0; while (st.length) { const c = st.pop(); cells.push(c); if (e[c] < -0.02 && !tiny[c] || BT && onBelt(c, k, .9)) { held++; if (BT && !fly[c]) firm++; } for (let e4 = 0; e4 < 4; e4++) { const o = N4[e4]; const n = c + o; if (n >= 0 && n < NN && d[n] < 0 && !seen[n]) { seen[n] = 1; st.push(n); } } }
        if (BT) { allV += cells.length; if (cells.length > 3 && firm <= cells.length * .02) { airV += cells.length; air0 ||= k; for (const c of cells) flyN[c] = 1; } }
        if (held > cells.length * .02) continue; if (cells.length < 4) { for (const c of cells) tinyN[c] = 1; continue; } islands++; airN += cells.length; nd ||= need[k] = new Uint8Array(NN); for (const c of cells) nd[c] = 1; }
      seen.fill(0);
      for (let q = 0; q < NN; q++) if (d[q] < 0 && e[q] > 0.12 && !seen[q] && !(nd && nd[q]) && !(BT && onBelt(q, k, 1.2))) { // ledges and spans
        st.length = cells.length = 0; st.push(q); seen[q] = 1; let m = 0, far = q; while (st.length) { const c = st.pop(); cells.push(c); if (e[c] > m) { m = e[c]; far = c; } for (let e4 = 0; e4 < 4; e4++) { const o = N4[e4]; const n = c + o; if (n >= 0 && n < NN && d[n] < 0 && e[n] > 0.12 && !seen[n]) { seen[n] = 1; st.push(n); } } }
        if (m < 1.0) continue; const fi = far % nx, fj = far / nx | 0, L = (m * 1.7 + 1) / G, hit = DIR.map(([u, v]) => { for (let t = 1; t < L; t += .8) { const i = Math.round(fi + u * t), j = Math.round(fj + v * t); if (i < 0 || j < 0 || i >= nx || j >= ny) return 0; const n = j * nx + i; if (e[n] < 0) return 1; if (d[n] > 0.3) return 0; } return 0; });
        let span = false; for (let i = 0; i < 6; i++) if (hit[i] && (hit[i + 6] || hit[(i + 5) % 12] || hit[(i + 7) % 12])) span = true; if (span) { bridge = max(bridge, m * 2); if (m < 10) continue; } nd ||= need[k] = new Uint8Array(NN); for (const c of cells) if (e[c] > lh) nd[c] = 1; }
      [tiny, tinyN] = [tinyN, tiny]; if (BT) [fly, flyN] = [flyN, fly];
      if (nd) { let n = 0; for (let q = 0; q < NN; q++) if (nd[q]) { n++; if (n % 9 === 0 && bad.length < 9000) bad.push(x0 + (q % nx) * G, y0 + (q / nx | 0) * G, layerZ(k) - lh / 2); } ovArea += n; if (n > 12) badZ = min(badZ, k); }
    }
  }
  const footOf = () => { let c = 0; for (let k = 0; k < nL; k++) { const j = Math.round((edge(k) + .35 - y0) / G); if (j > 0 && j < ny) for (let i = 0; i < nx; i++) if (D[k][j * nx + i] < 0) c++; } return c * G * lh / R2; };
  const suits = BT && { mid: airN * G * G, steep: (ovArea - airN) * G * G, fly: airV / max(1, allV), footprint: footOf(), height: BT.H }; if (p.rate) { yield { suits }; return; }
  { const none = new Uint8Array(NN); sup.fill(none); }
  if (p.supports) { let run = new Uint8Array(NN);
    for (let k = nL - 1; k >= 0; k--) {
      if (!(k & 7)) yield { stage: 'Supports', p: 0.45 };
      const cur = new Uint8Array(NN), d = D[k]; for (let q = 0; q < NN; q++) if (run[q] && d[q] > 0.55 && !(BT && onBelt(q, k, .2))) cur[q] = 1; sup[k] = cur;
      if (k > 0) { const e = D[k - 1], nd = need[k]; run = new Uint8Array(NN); for (let q = 0; q < NN; q++) { if (nd && nd[q] || badZ < 1e9 && d[q] < 0 && e[q] > lh * 1.5) { run[q] = 1; hasSup = true; } else if (cur[q]) run[q] = 1; } }
    }
    if (hasSup) for (let k = 0; k < nL - 1; k++) sup[k] = dilate(sup[k], D[k], nx, ny);
  }

  // --- pass 2: toolpaths ----------------------------------------------------
  const PX = new Grow(Float32Array), PY = new Grow(Float32Array), PW = new Grow(Float32Array), PO = new Grow(Float32Array);
  const NXa = new Grow(Float32Array), NYa = new Grow(Float32Array), NZa = new Grow(Float32Array), EX = new Grow(Uint8Array);
  const paths = [], layers = [];
  let curX = -80, curY = -90, curTool = p.colours && model.base || 0;
  const bands = p.bands || [], own = p.colours && model.col, col = own || p.colours && bands.length ? (x, y, z) => { for (let i = bands.length; i--;) if (z >= bands[i][0] - 1e-3) return bands[i][1]; return own ? own(x / S, y / S, z / S) : 0; } : null, bucket = col ? new Map() : null; let swaps = 0;
  const samp = (d, x, y) => {
    let u = (x - x0) / G, v = (y - y0) / G; if (u < 0 || v < 0 || u >= nx - 1 || v >= ny - 1) return 50;
    const i = u | 0, j = v | 0, q = j * nx + i; u -= i; v -= j;
    return (d[q] * (1 - u) + d[q + 1] * u) * (1 - v) + (d[q + nx] * (1 - u) + d[q + nx + 1] * u) * v;
  };
  const near = (a, x, y) => { const i = Math.round((x - x0) / G), j = Math.round((y - y0) / G); return i < 0 || j < 0 || i >= nx || j >= ny ? 0 : a[j * nx + i]; };

  const emit = (pts, type, k, closed, tool = curTool) => {
    const tc = tool !== curTool ? curTool + 1 : 0; if (tc) swaps++; curTool = tool;
    const h = k ? lh : fh, z = layerZ(k), start = PX.n, n = pts.length / 2;
    const dPrev = k ? D[k - 1] : null, dUp = k < nL - 1 ? D[k + 1] : null, sPrev = k ? sup[k - 1] : null;
    const dl = type === T.SPARSE || type === T.SUPPORT ? 0 : 1;
    let exposedAny = 0;
    // no roof or no floor: how far light gets to this spot through the open infill. 250 is right at the opening, 3 is deep inside
    const cellH = 1.6 * (p.infill ? 0.5 / (p.infill / 100) : 6), opens = type === T.SUPPORT || type >= T.SKIRT ? 0 : (p.top === 0 ? 1 : 0) | (p.bot === 0 ? 2 : 0);
    const light = (x, y) => { const q = Math.round((y - y0) / G) * nx + Math.round((x - x0) / G); for (let j = 1; j < 40; j++) { const o = Math.exp(-(j - 1) * lh / cellH); if (o < .06) return 0; if (opens & 1 && (k + j >= nL || D[k + j][q] > -0.35) || opens & 2 && (k - j < 0 || D[k - j][q] > -0.2)) return max(3, Math.round(250 * o)); } return 0; };
    for (let i = 0; i < n; i++) {
      const x = pts[2 * i], y = pts[2 * i + 1];
      PX.push(x); PY.push(y);
      PW.push(type === T.SPARSE ? LW * 1.02 : type === T.SUPPORT ? LW * 0.92 : LW);
      let ov = 0;
      if (dPrev && type !== T.SUPPORT) { ov = samp(dPrev, x, y); if (ov > 0 && near(sPrev, x, y)) ov = -0.2; }
      PO.push(ov);
      if (type === T.OUTER) { const g = gradient(f, x, y, z - h * 0.5, 0.18); NXa.push(g[0]); NYa.push(g[1]); NZa.push(g[2]); }
      else { NXa.push(0); NYa.push(0); NZa.push(1); }
      let e = type === T.OUTER || type >= T.SKIRT && type !== T.TOP ? 1 : 0;
      if (dl && !e) { const a = dUp ? samp(dUp, x, y) : 1, b = dPrev ? samp(dPrev, x, y) : 1; if (a > -0.35) e = 1; else if (b > -0.2) e = 2; }
      if (opens && !e) e = opens & 2 && !k ? 2 : light(x, y);
      EX.push(e); exposedAny |= e;
    }
    const L0 = paths.length, d0 = hypot(pts[0] - curX, pts[1] - curY);
    // does the travel to this path cross open air?
    let air = 0;
    if (d0 > 2) { let c = 0; for (let t = 1; t < 8; t++) if (samp(D[k], curX + (pts[0] - curX) * t / 8, curY + (pts[1] - curY) * t / 8) > 0.6) c++; air = c > 1 && k > 1 ? 1 : 0; }
    paths.push({ s: start, e: PX.n, type, k, closed: !!closed, air, id: L0, ex: exposedAny, tool, tc });
    curX = pts[2 * n - 2]; curY = pts[2 * n - 1];
  };
  // multi color: cut a path wherever the surface color changes and file the pieces by tool
  const put = (pts, type, k, closed) => {
    if (!col) return emit(pts, type, k, closed);
    const z = layerZ(k) - (k ? lh : fh) * 0.5, n = pts.length / 2, runs = []; let cur = [pts[0], pts[1]], t = col(pts[0], pts[1], z);
    for (let i = 1; i < n; i++) {
      const ax = pts[2 * i - 2], ay = pts[2 * i - 1], bx = pts[2 * i], by = pts[2 * i + 1], m = ceil(hypot(bx - ax, by - ay) / 0.4) || 1; let lo = 0;
      for (let j = 1; j <= m; j++) {
        const u = j / m, c = col(ax + (bx - ax) * u, ay + (by - ay) * u, z);
        if (c !== t) { let a = lo, b = u; for (let q = 0; q < 6; q++) { const w = (a + b) / 2; if (col(ax + (bx - ax) * w, ay + (by - ay) * w, z) === t) a = w; else b = w; } const X = ax + (bx - ax) * b, Y = ay + (by - ay) * b; cur.push(X, Y); runs.push([t, cur]); cur = [X, Y]; t = c; }
        lo = u;
      }
      cur.push(bx, by);
    }
    runs.push([t, cur]);
    let whole = runs.length === 1;
    if (closed && !whole && runs[0][0] === runs[runs.length - 1][0]) { const a = runs.pop(); a[1].push(...runs[0][1].slice(2)); runs[0] = a; }
    for (const [c, q] of runs) { let l = 0; for (let i = 2; i < q.length; i += 2) l += hypot(q[i] - q[i - 2], q[i + 1] - q[i - 1]); if (l < 0.25 && !whole) continue; if (!bucket.has(c)) bucket.set(c, []); bucket.get(c).push([q, type, closed && whole, l]); }
    curX = pts[2 * n - 2]; curY = pts[2 * n - 1];
  };
  const flush = k => {
    // hidden fill never earns its own tool change
    const vis = new Map(); let top = -1, best = -1; for (const [c, L] of bucket) { let s = 0; for (const q of L) if (q[1] === T.OUTER || q[1] === T.SOLID) s += q[3]; vis.set(c, s); if (s > best) { best = s; top = c; } }
    for (const [c, L] of [...bucket]) if (c !== top && vis.get(c) < 0.6) { bucket.get(top).push(...L); bucket.delete(c); }
    const order = [...bucket.keys()].sort((a, b) => (a === curTool ? -1 : b === curTool ? 1 : a - b));
    for (const c of order) for (const [q, type, cl] of bucket.get(c)) emit(q, type, k, cl, c); bucket.clear();
  };

  // how far outside the neighboring layers above and below are: positive means this spot needs solid skin
  const [nt0, nb0] = skins(lh), nt = p.top ?? nt0, nb = p.solid ? 1e4 : p.bot ?? nb0, inner = -LW * p.walls, thr = -LW * 0.6;
  const skin = (k, Sk) => {
    const d = D[k]; let hasIn = false;
    for (let q = 0; q < NN; q++) {
      if (d[q] > inner + 0.4) { Sk[q] = 9; continue; }
      hasIn = true; let s = -50;
      if (k < nb || k > nL - 1 - nt) s = 9;
      else { for (let j = 1; j <= nt; j++) { const v = D[k + j][q]; if (v > s) s = v; } for (let j = 1; j <= nb; j++) { const v = D[k - j][q]; if (v > s) s = v; } }
      Sk[q] = s;
    }
    return hasIn;
  };
  const pat = p.pat || 'grid', dens = p.infill / 100, GX = x0 + nx * G / 2, GY = y0 + ny * G / 2;
  // lightning: branches grow down from every roof, lean 45 degrees at most, and end on a wall
  let trees = null;
  if (pat === 'lightning' && dens > 0) {
    trees = new Array(nL); let live = [], up = null; const reach = LW / dens, sk = new Float32Array(NN), st = max(1, Math.round(reach / G / 1.5));
    const wallward = (d, x, y) => { for (let n = 0; n < 160; n++) { if (samp(d, x, y) > inner) break; const e = 0.45; let gx = samp(d, x + e, y) - samp(d, x - e, y), gy = samp(d, x, y + e) - samp(d, x, y - e); const l = hypot(gx, gy); if (l < 1e-4) { gx = 1; gy = 0; } else { gx /= l; gy /= l; } x += gx * 0.4; y += gy * 0.4; } return [x, y]; };
    for (let k = nL - 1; k >= 0; k--) {
      skin(k, sk); const d = D[k], add = [];
      // shorten the tips by one layer height, keep whatever still carries a branch
      for (const b of live) if (!b.kids) { const l = hypot(b.bx - b.ax, b.by - b.ay), n = l - lh; if (n < 0.3) { b.dead = 1; if (b.up) b.up.kids--; } else { b.bx = b.ax + (b.bx - b.ax) * n / l; b.by = b.ay + (b.by - b.ay) * n / l; } }
      live = live.filter(b => !b.dead);
      if (up) {
        const pts = []; for (let j = st; j < ny - st; j += st) for (let i = st; i < nx - st; i += st) { const q = j * nx + i; if (sk[q] <= thr && up[q] > thr && d[q] < inner - reach * 0.5) pts.push([x0 + i * G, y0 + j * G, d[q]]); }
        pts.sort((a, b) => b[2] - a[2]);
        for (const [x, y] of pts) {
          let best = null, bd = 1e9, bx = 0, by = 0;
          for (const b of live) { const ux = b.bx - b.ax, uy = b.by - b.ay, t = min(1, max(0, ((x - b.ax) * ux + (y - b.ay) * uy) / (ux * ux + uy * uy + 1e-9))), px = b.ax + ux * t, py = b.ay + uy * t, q = hypot(px - x, py - y); if (q < bd) { bd = q; best = b; bx = px; by = py; } }
          if (bd < reach * 0.75) continue;
          const w = -samp(d, x, y) + inner; if (w < bd) { const [wx, wy] = wallward(d, x, y); live.push({ ax: wx, ay: wy, bx: x, by: y, kids: 0, up: null }); } else { best.kids++; live.push({ ax: bx, ay: by, bx: x, by: y, kids: 0, up: best }); }
        }
      }
      // walls move from layer to layer: keep each root touching one
      for (const b of live) { let ax = b.ax, ay = b.ay; if (!b.up) { const l = hypot(b.bx - ax, b.by - ay) || 1, ux = (ax - b.bx) / l, uy = (ay - b.by) / l; for (let n = 0; n < 40 && samp(d, ax, ay) < inner; n++) { ax += ux * 0.3; ay += uy * 0.3; } } add.push([ax, ay, b.bx, b.by]); }
      trees[k] = add; up = up || new Float32Array(NN); up.set(sk);
    }
  }

  const label = new Int32Array(NN), stack = new Int32Array(NN);
  const contour = makeContour(nx, ny, x0, y0);
  let grams = 0;

  for (let k = 0; k < nL; k++) {
    const d = D[k], LS = paths.length;
    if (k === 0 && !BT) {
      // purge line along the front edge, then a two loop skirt to dial in Z
      const pl = [-85, PLATE.line]; for (let i = 1; i <= 24; i++) pl.push(-85 + i * 5, PLATE.line);
      emit(pl, T.SKIRT, 0, false);
      const rx = (bx1 - bx0) * S / 2 + pad + 3, ry = (by1 - by0) * S / 2 + pad + 3, cx = (bx0 + bx1) * S / 2, cy = (by0 + by1) * S / 2;
      for (const o of [LW * 2, LW, 0]) emit(roundRect(cx, cy, rx + o, ry + o, 6 + o), T.SKIRT, 0, true);
      if (p.brim) { for (let i = 9; i >= 0; i--) for (const c of contour(d, LW * (i + 0.5))) emit(prep(c, curX, curY, 4), T.BRIM, 0, true); }
    }
    // supports first
    if (hasSup && k < nL - 1) {
      const sk = sup[k]; let dense = false;
      const segs = [];
      const run = (sp, off) => {
        for (let j = off; j < ny; j += sp) { let i = 0; const row = [];
          while (i < nx) { while (i < nx && !sk[j * nx + i]) i++; const a = i; while (i < nx && sk[j * nx + i]) i++; if (i - a > 3) row.push([x0 + a * G, x0 + (i - 1) * G, y0 + j * G]); }
          segs.push(row); }
      };
      run(7, 3);
      for (const c of zigzag(segs.map(r => r.map(s => [s[0], s[2], s[1], s[2]])), 3.0)) emit(split(c, 5), T.SUPPORT, k, false);
    }
    // islands
    label.fill(-1); let nLab = 0;
    for (let q = 0; q < NN; q++) if (d[q] < 0 && label[q] < 0) {
      let sp = 0; stack[sp++] = q; label[q] = nLab;
      while (sp) { const a = stack[--sp]; for (let e4 = 0; e4 < 4; e4++) { const o = N4b[e4]; const b = a + o; if (b >= 0 && b < NN && d[b] < 0 && label[b] < 0) { label[b] = nLab; stack[sp++] = b; } } }
      nLab++;
    }
    const labAt = (x, y) => { const i = floor((x - x0) / G), j = floor((y - y0) / G); for (let r = 0; r < 3; r++) for (let b = -r; b <= r + 1; b++) for (let a = -r; a <= r + 1; a++) { const q = (j + b) * nx + i + a; if (q >= 0 && q < NN && label[q] >= 0) return label[q]; } return 0; };
    const isl = Array.from({ length: max(1, nLab) }, () => ({ outer: [], inner: [], solid: [], sparse: [] }));
    const walls = p.walls, one1 = LW > .5 && walls === 1 && MODELS[key].thin, area = c => { let a = 0; for (let i = 2; i < c.length; i += 2) a += c[i - 2] * c[i + 1] - c[i] * c[i - 1]; return a; };
    for (let w = 0; w < walls; w++) for (const c of contour(d, -LW * (0.5 + w * 0.98) + (LW > .8 ? .09 : 0))) isl[labAt(c[0], c[1])][w ? 'inner' : 'outer'].push(c);
    if (one1) for (const I of isl) if (I.outer.length > 1) { const A = I.outer.map(area), big = A.reduce((a, b) => abs(b) > abs(a) ? b : a); I.outer = I.outer.filter((_, i) => A[i] * big > 0); }
    if (LW > .5 && nLab) { const A = new Int32Array(nLab); for (let q = 0; q < NN; q++) if (label[q] >= 0) A[label[q]]++; for (let i = 0; i < nLab; i++) if (!isl[i].outer.length) lost += A[i] * G * G * lh; } // too thin for a fat nozzle: it never gets drawn

    const Sk = F, hasIn = skin(k, Sk);
    if (hasIn) {
      const fillLines = (ang, sp, off, want) => {
        const ca = Math.cos(ang), sa = Math.sin(ang), R = hypot(nx * G, ny * G) / 2, cx = x0 + nx * G / 2, cy = y0 + ny * G / 2, rows = [];
        for (let u = -ceil(R / sp) * sp + off; u < R; u += sp) {
          const row = []; let on = false, a = 0, px = 0;
          for (let t = -R; t <= R; t += 0.25) {
            const x = cx + ca * t - sa * u, y = cy + sa * t + ca * u;
            const i = (x - x0) / G, j = (y - y0) / G;
            let ok = false;
            if (i >= 1 && j >= 1 && i < nx - 2 && j < ny - 2) {
              const q = (j | 0) * nx + (i | 0);
              if (d[q] < inner + 0.45 && samp(d, x, y) < inner + 0.02) ok = want(near(Sk, x, y));
            }
            if (ok && !on) { on = true; a = t; } else if (!ok && on) { on = false; if (px - a > 0.55) row.push([cx + ca * a - sa * u, cy + sa * a + ca * u, cx + ca * px - sa * u, cy + sa * px + ca * u]); }
            px = t;
          }
          rows.push(row);
        }
        return rows;
      };
      const a0 = (k & 1 ? 1 : -1) * PI / 4;
      for (const c of zigzag(fillLines(a0, LW, 0, s => s > thr), LW * 2.6)) isl[labAt(c[0], c[1])].solid.push(c);
      if (p.infill > 0) {
        const keep = c => isl[labAt(c[0], c[1])].sparse.push(c), open = s => s <= thr, z = layerZ(k);
        // follow any curve and keep the stretches that run through open infill
        const inn = (x, y) => { const a = (x - x0) / G, b = (y - y0) / G; return a >= 1 && b >= 1 && a < nx - 2 && b < ny - 2 && samp(d, x, y) < inner + 0.1 && near(Sk, x, y) <= thr; }; // lines run on until they touch the wall
        const trace = (n, at) => { let cur = [], was = false, lx = 0, ly = 0; const end = () => { if (cur.length > 4) keep(cur); cur = []; }; for (let i = 0; i <= n; i++) { const [x, y] = at(i), ok = inn(x, y); if (ok !== was && i) { let [ax, ay, bx, by] = ok ? [x, y, lx, ly] : [lx, ly, x, y]; for (let q = 0; q < 5; q++) { const mx = (ax + bx) / 2, my = (ay + by) / 2; if (inn(mx, my)) { ax = mx; ay = my; } else { bx = mx; by = my; } } cur.push(ax, ay); } if (ok) cur.push(x, y); else end(); was = ok; lx = x; ly = y; } end(); };
        if (pat === 'gyroid') {
          // one slice through sin x cos y + sin y cos z + sin z cos x = 0, solved line by line
          const u = LW / (dens * 2.44), cz = Math.cos(z / u), sz = Math.sin(z / u), flat = abs(cz) >= abs(sz), LA = (flat ? nx : ny) * G / u, LB = (flat ? ny : nx) * G / u, n = ceil(LA * u / 0.55);
          for (let m = -2; m * 2 * PI < LB + 2 * PI; m++) for (const o of [0, 1]) trace(n, i => {
            const t = LA * i / n; let a, ph;
            if (flat) { const sx = Math.sin(t); a = -sz * Math.cos(t) / hypot(sx, cz); ph = Math.atan2(sx, cz); if (cz < 0 && ph < 0) ph += 2 * PI; }
            else { const cy = Math.cos(t); a = -Math.sin(t) * cz / hypot(cy, sz); ph = Math.atan2(sz, cy); }
            a = Math.asin(max(-1, min(1, a))); const v = (o ? PI - a : a) - ph + 2 * PI * m; return flat ? [x0 + t * u, y0 + v * u] : [x0 + v * u, y0 + t * u];
          });
        } else if (pat === 'cubic') {
          // cubes standing on a corner: three sets of lines that slide with height
          const sp = 3 * LW / dens, dx = z * Math.SQRT1_2; for (const [a, o] of [[0, dx], [PI / 3, -dx], [2 * PI / 3, dx]]) for (const c of zigzag(fillLines(a, sp, ((o % sp) + sp) % sp, open), 0)) keep(c);
        } else if (pat === 'lightning') {
          for (const [ax, ay, bx, by] of trees[k]) { const n = max(2, ceil(hypot(bx - ax, by - ay) / 0.3)); trace(n, i => [ax + (bx - ax) * i / n, ay + (by - ay) * i / n]); }
        } else { const sp = 2 * LW / dens; for (const a of [PI / 4, -PI / 4]) for (const c of zigzag(fillLines(a, sp, sp * 0.37, open), 0)) keep(c); }
      }
    }
    const fine = p.scar && k > nb; // short steps, so marks in the top can follow the infill underneath
    // print islands nearest first: inner walls, outer walls, then fill
    const mx = curX, my = curY;
    const todo = isl.filter(o => o.outer.length || o.solid.length);
    while (todo.length) {
      let bi = 0, bd = 1e9;
      todo.forEach((o, i) => { const c = (o.outer[0] || o.solid[0]); const q = hypot(c[0] - curX, c[1] - curY); if (q < bd) { bd = q; bi = i; } });
      const o = todo.splice(bi, 1)[0];
      const go = (list, type, closed) => { while (list.length) { let b = 0, bd = 1e9, rev = false;
        for (let i = 0; i < list.length; i++) { const c = list[i], q = hypot(c[0] - curX, c[1] - curY); if (q < bd) { bd = q; b = i; rev = false; } if (!closed) { const m = c.length, r = hypot(c[m - 2] - curX, c[m - 1] - curY); if (r < bd) { bd = r; b = i; rev = true; } } }
        let c = list.splice(b, 1)[0]; if (closed) c = prep(c, curX, curY, type === T.OUTER ? 2.5 : 4, type === T.OUTER); else { if (rev) c = reverse(c); if (type === T.SPARSE && c.length > 8) c = thinOut(c, 0.03); c = split(c, type === T.SOLID && fine ? 1.5 : 5); } if (c.length >= 4) put(c, type, k, closed); } };
      go(o.inner, T.INNER, true); go(o.outer, T.OUTER, true); go(o.sparse, T.SPARSE, false); go(o.solid, T.SOLID, false);
    }
    if (col) { curX = mx; curY = my; flush(k); }
    layers.push({ s: LS, e: paths.length, z: layerZ(k), h: k ? lh : fh });
    yield { stage: 'Toolpaths', p: 0.45 + 0.5 * (k + 1) / nL };
  }

  while (layers.length && layers[layers.length - 1].s >= layers[layers.length - 1].e) layers.pop();
  let X = PX.done(), Y = PY.done(), W = PW.done(), O = PO.done(), E = EX.done(), NX = NXa.done(), NY = NYa.done(), NZ = NZa.done(), pathsOut = paths; box = [bx0 * S, bx1 * S, by0 * S, by1 * S]; const one = [box[1] - box[0], box[3] - box[2]];
  let touch = 0; if (p.bot === 0) for (const q of paths) if (!q.k && q.type !== T.SKIRT && q.type !== T.SUPPORT) for (let i = q.s + 1; i < q.e; i++) touch += hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]) * LW; // without a floor only the lines themselves hold on
  if (p.copies > 1) {
    const { at } = layout(key, min(p.copies, max(1, Math.floor((p.maxPts || 6e5) / X.length))), p.brim); copies = at.length;
    if (copies > 1) { const m = multiply([X, Y, W, O, E, NX, NY, NZ], paths, layers, at, box); [X, Y, W, O, E, NX, NY, NZ] = m.A; pathsOut = m.paths; swaps = m.swaps; const xs = at.map(o => o[0]), ys = at.map(o => o[1]), b0 = bad.slice(); bad.length = 0; for (const o of at) for (let i = 0; i < b0.length; i += 3) bad.push(b0[i] + o[0], b0[i + 1] + o[1], b0[i + 2]); box = [box[0] + min(...xs), box[1] + max(...xs), box[2] + min(...ys), box[3] + max(...ys)]; }
  }
  let belt = null, lead = 0, need1 = need; if (BT) { // a strip across the belt goes first, to set the height on. Then the part starts right behind it
    while (layers.length > 2 && layers[layers.length - 1].s >= paths.length) layers.pop(); let e0 = 0; while (e0 < layers.length - 2 && layers[e0].e <= layers[e0].s) e0++; layers.splice(0, e0); // nothing to draw before the first bit touches down
    const N = BELT.strip, pts = [], P = [], L = [], up = N * lh + 4 - (layers[0].z - fh), W0 = BT.W0 + up;
    for (let k = 0; k < N; k++) { const z = fh + k * lh, v = W0 - z + (k ? lh : fh) / 2 + LW * .5; L.push({ s: P.length, e: P.length + 2, z, h: k ? lh : fh }); for (let j = 0; j < 2; j++) { const a = pts.length; for (let i = 0; i <= 16; i++) { const t = (k + j) & 1 ? 1 - i / 8 : i / 8 - 1; pts.push([t * 42, v + j * LW * .95]); } P.push({ s: a, e: pts.length, type: T.SKIRT, k, closed: false, air: 0, id: P.length, ex: 1, tool: 0, tc: 0 }); } }
    const n = pts.length, m = P.length, join = (A, g) => { const o = new A.constructor(n + A.length); for (let i = 0; i < n; i++) o[i] = g(i); o.set(A, n); return o; };
    X = join(X, i => pts[i][0]); Y = join(Y, i => pts[i][1]); W = join(W, () => LW); O = join(O, () => 0); E = join(E, () => 1); NX = join(NX, () => 0); NY = join(NY, () => 0); NZ = join(NZ, () => 1);
    for (const q of paths) { q.s += n; q.e += n; q.k += N - e0; q.id += m; } for (const q of layers) { q.s += m; q.e += m; q.z += up; } for (let i = 2; i < bad.length; i += 3) bad[i] += up; if (badZ < 1e9) badZ += N - e0; paths.unshift(...P); layers.unshift(...L); need1 = [...new Array(N), ...need.slice(e0)]; pathsOut = paths; lead = N;
    belt = { W0, r: BT.r, s0: BT.s0, s1: BT.s1, u0: BT.u0, u1: BT.u1, H: BT.H, foot: suits.footprint, mid: suits.mid, steep: suits.steep, fly: suits.fly, air0: air0 && air0 - e0 + N }; box = [BT.u0, BT.u1, BT.s0, BT.s1];
  }
  const plan = planMotion(X, Y, W, pathsOut, layers, { ...p, lead });
  let vol = 0;
  for (const q of pathsOut) { const h = layers[q.k].h; for (let i = q.s + 1; i < q.e; i++) vol += hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]) * W[i] * h * 0.93; }
  grams = vol * 1.24e-3;
  const foot = belt ? belt.foot : D[0].reduce((a, v) => a + (v < 0 ? 1 : 0), 0) * G * G;
  yield { stage: 'Done', p: 1, result: { key, params: { ...p }, n: X.length, X, Y, W, O, E, NX, NY, NZ, paths: pathsOut, layers, copies, one, ...plan, grams, metres: vol / (PI * 0.875 * 0.875) / 1000, footprint: touch ? min(foot, touch * 1.5) : foot, belt, lead, height: belt ? belt.H : layers[layers.length - 1].z, overhang: ovArea * G * G, islands, lost, bridge, bad, sagN: hasSup && badZ < 1e9 ? { need: need1, x0, y0, nx, ny, G } : null, sag: !hasSup && badZ < 1e9 ? { need: need1, x0, y0, nx, ny, G } : null, badLayer: badZ < 1e9 ? badZ + 1 : 0, hasSup, web: { sp: dens > 0 ? 2 * LW / dens : 14, x: GX, y: GY }, swaps, multi: !!col, bounds: box } };
}

function dilate(a, d, nx, ny) {
  const b = new Uint8Array(a);
  for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) { const q = j * nx + i; if (!a[q] && d[q] > 0.55 && (a[q - 1] || a[q + 1] || a[q - nx] || a[q + nx] || a[q - 2] || a[q + 2])) b[q] = 1; }
  return b;
}
// drop points that sit on a straight run
function thinOut(c, eps) {
  const r = [c[0], c[1]]; let a = 0; const n = c.length / 2;
  for (let i = 2; i < n; i++) { const ax = c[2 * a], ay = c[2 * a + 1], dx = c[2 * i] - ax, dy = c[2 * i + 1] - ay, l = hypot(dx, dy) || 1e-9; let bad = false; for (let q = a + 1; q < i && !bad; q++) bad = abs((c[2 * q] - ax) * dy - (c[2 * q + 1] - ay) * dx) / l > eps; if (bad) { a = i - 1; r.push(c[2 * a], c[2 * a + 1]); } }
  r.push(c[2 * n - 2], c[2 * n - 1]); return r;
}
const reverse = c => { const r = []; for (let i = c.length - 2; i >= 0; i -= 2) r.push(c[i], c[i + 1]); return r; };
function split(c, m) {
  const r = [c[0], c[1]];
  for (let i = 2; i < c.length; i += 2) { const ax = c[i - 2], ay = c[i - 1], bx = c[i], by = c[i + 1], l = hypot(bx - ax, by - ay), n = ceil(l / m) || 1; for (let j = 1; j <= n; j++) r.push(ax + (bx - ax) * j / n, ay + (by - ay) * j / n); }
  return r;
}
function roundRect(cx, cy, hx, hy, r) {
  const p = [];
  for (const [sx, sy, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 8; i++) { const t = (a + i / 8) * PI / 2; p.push(cx + sx * (hx - r) + r * Math.cos(t), cy + sy * (hy - r) + r * Math.sin(t)); }
  p.push(p[0], p[1]); return split(p, 5);
}
// join neighboring scan segments into long zigzags
function zigzag(rows, link) {
  const out = [], used = rows.map(r => r.map(() => false));
  for (let r = 0; r < rows.length; r++) for (let s = 0; s < rows[r].length; s++) {
    if (used[r][s]) continue; used[r][s] = true;
    const g = rows[r][s], path = r & 1 ? [g[2], g[3], g[0], g[1]] : g.slice();
    let R = r + 1;
    while (link && R < rows.length) {
      const ex = path[path.length - 2], ey = path[path.length - 1]; let b = -1, bd = link, rev = false;
      rows[R].forEach((q, i) => { if (used[R][i]) return; const a = hypot(q[0] - ex, q[1] - ey), c = hypot(q[2] - ex, q[3] - ey); if (a < bd) { bd = a; b = i; rev = false; } if (c < bd) { bd = c; b = i; rev = true; } });
      if (b < 0) break;
      used[R][b] = true; const q = rows[R][b]; if (rev) path.push(q[2], q[3], q[0], q[1]); else path.push(q[0], q[1], q[2], q[3]); R++;
    }
    out.push(path);
  }
  return out;
}
// close, simplify and rotate a loop so the seam sits in a sensible place
function prep(c, cx, cy, maxSeg, seam) {
  const n = c.length / 2; let b = 0, bv = -1e9;
  for (let i = 0; i < n; i++) {
    let v;
    if (seam) { const a = (i + n - 3) % n, e = (i + 3) % n; const ux = c[2 * i] - c[2 * a], uy = c[2 * i + 1] - c[2 * a + 1], wx = c[2 * e] - c[2 * i], wy = c[2 * e + 1] - c[2 * i + 1]; const dot = (ux * wx + uy * wy) / (hypot(ux, uy) * hypot(wx, wy) + 1e-6); v = (1 - dot) * 14 + c[2 * i + 1] * 0.9; }
    else v = -hypot(c[2 * i] - cx, c[2 * i + 1] - cy);
    if (v > bv) { bv = v; b = i; }
  }
  const r = []; for (let i = 0; i < n; i++) { const q = (i + b) % n; r.push(c[2 * q], c[2 * q + 1]); } r.push(r[0], r[1]);
  return split(simplify(r, 0.018), maxSeg);
}
function simplify(c, eps) {
  const n = c.length / 2, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1;
  // closed loops need a second anchor
  let far = 0, fd = 0; for (let i = 1; i < n; i++) { const q = hypot(c[2 * i] - c[0], c[2 * i + 1] - c[1]); if (q > fd) { fd = q; far = i; } } keep[far] = 1;
  const st = [[0, far], [far, n - 1]];
  while (st.length) { const [a, b] = st.pop(); if (b - a < 2) continue; const ax = c[2 * a], ay = c[2 * a + 1], dx = c[2 * b] - ax, dy = c[2 * b + 1] - ay, l = hypot(dx, dy) || 1e-9; let m = -1, md = eps; for (let i = a + 1; i < b; i++) { const q = abs((c[2 * i] - ax) * dy - (c[2 * i + 1] - ay) * dx) / l; if (q > md) { md = q; m = i; } } if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
  const r = []; for (let i = 0; i < n; i++) if (keep[i]) r.push(c[2 * i], c[2 * i + 1]); return r;
}
// marching squares with linking, returns closed loops
function makeContour(nx, ny, x0, y0) {
  const NN = nx * ny, next = new Int32Array(NN * 2).fill(-1);
  return (d, iso) => {
    const touched = [];
    const link = (a, b) => { next[a] = b; touched.push(a); };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const q = j * nx + i, a = d[q] < iso, b = d[q + 1] < iso, c = d[q + nx + 1] < iso, e = d[q + nx] < iso;
      const m = (a ? 1 : 0) | (b ? 2 : 0) | (c ? 4 : 0) | (e ? 8 : 0); if (m === 0 || m === 15) continue;
      const Bt = q * 2, R = (q + 1) * 2 + 1, Tp = (q + nx) * 2, L = q * 2 + 1;   // edge ids
      switch (m) {
        case 1: link(Bt, L); break; case 2: link(R, Bt); break; case 3: link(R, L); break; case 4: link(Tp, R); break;
        case 6: link(Tp, Bt); break; case 7: link(Tp, L); break; case 8: link(L, Tp); break; case 9: link(Bt, Tp); break;
        case 11: link(R, Tp); break; case 12: link(L, R); break; case 13: link(Bt, R); break; case 14: link(L, Bt); break;
        case 5: if ((d[q] + d[q + 1] + d[q + nx] + d[q + nx + 1]) / 4 < iso) { link(Bt, R); link(Tp, L); } else { link(Bt, L); link(Tp, R); } break;
        case 10: if ((d[q] + d[q + 1] + d[q + nx] + d[q + nx + 1]) / 4 < iso) { link(L, Bt); link(R, Tp); } else { link(R, Bt); link(L, Tp); } break;
      }
    }
    const out = [];
    for (const s of touched) {
      if (next[s] < 0) continue;
      const c = []; let e = s, len = 0;
      while (next[e] >= 0) {
        const q = e >> 1, o = e & 1 ? nx : 1, i = q % nx, j = (q / nx) | 0, va = d[q], vb = d[q + o]; let t = (iso - va) / (vb - va); t = t < 0 ? 0 : t > 1 ? 1 : t;
        const x = x0 + (i + (e & 1 ? 0 : t)) * G, y = y0 + (j + (e & 1 ? t : 0)) * G;
        if (c.length) len += hypot(x - c[c.length - 2], y - c[c.length - 1]);
        c.push(x, y); const nn = next[e]; next[e] = -1; e = nn;
      }
      if (len > 1.2) out.push(c);
    }
    return out;
  };
}

// --- motion planner: junction deviation + trapezoids, like real firmware -----
function planMotion(X, Y, W, paths, layers, p) {
  const n = X.length, tm = new Float64Array(n), V = new Float32Array(n), acc = p.accel || 2500, tacc = acc * 1.3, vt = p.vt || 200, v1 = p.v1 || 22, sw = p.swapT || 6;
  const mult = { [T.OUTER]: 0.62, [T.INNER]: 0.95, [T.SOLID]: 0.95, [T.SPARSE]: 1.25, [T.SUPPORT]: 1.1, [T.SKIRT]: 0.8, [T.BRIM]: 0.8, [T.TOP]: 0.6 };
  let t = 0, lx = -80, ly = -90;
  for (const q of paths) {
    const vmax = q.k === 0 ? v1 : q.k < p.lead ? v1 * 1.3 : p.speed * mult[q.type];
    q.v = vmax;
    const dT = hypot(X[q.s] - lx, Y[q.s] - ly);
    q.t0 = t;                                        // travel starts here
    const vp = min(vt, sqrt(dT * tacc)); q.travel = dT;
    q.tt = dT < 0.02 ? 0 : (vp < vt ? 2 * vp / tacc : dT / vt + vt / tacc) + (dT > 2 ? 0.05 : 0);
    q.sw = q.tc ? sw : 0; q.tt += q.sw; t += q.tt;
    // corner speeds
    V[q.s] = 1; V[q.e - 1] = 1;
    for (let i = q.s + 1; i < q.e - 1; i++) {
      const ax = X[i] - X[i - 1], ay = Y[i] - Y[i - 1], bx = X[i + 1] - X[i], by = Y[i + 1] - Y[i];
      const c = (ax * bx + ay * by) / (hypot(ax, ay) * hypot(bx, by) + 1e-9);
      const s = sqrt(max(0, 0.5 * (1 + c)));          // cos of half the turn
      V[i] = c > 0.9999 ? vmax : min(vmax, sqrt(acc * 0.02 * s / max(1e-4, 1 - s)));
    }
    for (let i = q.s + 1; i < q.e; i++) { const l = hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]); V[i] = min(V[i], sqrt(V[i - 1] ** 2 + 2 * acc * l)); }
    for (let i = q.e - 2; i >= q.s; i--) { const l = hypot(X[i + 1] - X[i], Y[i + 1] - Y[i]); V[i] = min(V[i], sqrt(V[i + 1] ** 2 + 2 * acc * l)); }
    tm[q.s] = t;
    for (let i = q.s + 1; i < q.e; i++) {
      const l = hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]), a = V[i - 1], b = V[i];
      const pk = min(vmax, sqrt((2 * acc * l + a * a + b * b) / 2)), da = (pk * pk - a * a) / (2 * acc), db = (pk * pk - b * b) / (2 * acc);
      t += (pk - a) / acc + (pk - b) / acc + max(0, l - da - db) / max(pk, 1); tm[i] = t;
    }
    lx = X[q.e - 1]; ly = Y[q.e - 1];
  }
  for (const L of layers) { L.t0 = L.s < paths.length ? paths[L.s].t0 : t; L.t1 = L.e < paths.length ? paths[L.e].t0 : t; }
  return { tm, V, time: t, accel: acc, taccel: tacc, vtravel: vt };
}

// where is the nozzle at time t? returns {x,y,i,frac,layer,travel,path}
export function locate(R, t, out, hint = 0) {
  const P = R.paths; let a = 0, b = P.length - 1;
  while (a < b) { const m = (a + b + 1) >> 1; if (P[m].t0 <= t) a = m; else b = m - 1; }
  const q = P[a]; out.path = a; out.layer = q.k;
  const { X, Y, tm, V } = R;
  if (t < q.t0 + q.tt) {
    const pv = a ? P[a - 1].e - 1 : -1, sx = pv < 0 ? -80 : X[pv], sy = pv < 0 ? -90 : Y[pv];
    out.swap = -1;
    if (q.sw && t < q.t0 + q.sw) { out.x = sx; out.y = sy; out.i = q.s; out.frac = 0; out.travel = true; out.u = 0; out.swap = max(0, (t - q.t0) / q.sw); return out; }
    let u = (t - q.t0 - q.sw) / (q.tt - q.sw); u = u < 0 ? 0 : u; u = u * u * (3 - 2 * u);
    out.x = sx + (X[q.s] - sx) * u; out.y = sy + (Y[q.s] - sy) * u; out.i = q.s; out.frac = 0; out.travel = true; out.u = u;
    return out;
  }
  out.swap = -1; let lo = q.s, hi = q.e - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (tm[m] <= t) lo = m; else hi = m - 1; }
  out.travel = false; out.u = 0;
  if (lo >= q.e - 1) { out.x = X[q.e - 1]; out.y = Y[q.e - 1]; out.i = q.e - 1; out.frac = 0; return out; }
  const l = hypot(X[lo + 1] - X[lo], Y[lo + 1] - Y[lo]), dt = t - tm[lo], T0 = tm[lo + 1] - tm[lo], v0 = V[lo], v1 = V[lo + 1], A = R.accel;
  const pk = min(q.v, sqrt((2 * A * l + v0 * v0 + v1 * v1) / 2)), ta = (pk - v0) / A, td = (pk - v1) / A;
  let s; if (dt < ta) s = v0 * dt + 0.5 * A * dt * dt; else if (dt < T0 - td) s = (pk * pk - v0 * v0) / (2 * A) + pk * (dt - ta); else { const r = T0 - dt; s = l - v1 * r - 0.5 * A * r * r; }
  const fr = l > 1e-6 ? min(1, max(0, s / l)) : 0;
  out.x = X[lo] + (X[lo + 1] - X[lo]) * fr; out.y = Y[lo] + (Y[lo + 1] - Y[lo]) * fr; out.i = lo; out.frac = fr;
  return out;
}
