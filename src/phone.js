// Folding phone stand. Prints flat in one go as three pieces that are already joined: a frame, a foot and a back leg.
// Both hinges are cones in sockets, so nothing starts in mid air. Opened, the ears of the foot click into the leg.
const { max, min, abs, hypot, sin, cos, acos, PI } = Math;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const T = 5, M = T / 2, FY = -37, LY = 33, FC = 47, LC = 61, HR = 2.8, CR = 1.9; // thickness, the two hinge lines, hinge to lock on each piece, barrel, cone
export const B = [-32, 32, -44, 40.5, 19.5];
const box = (x, y, x0, x1, y0, y1, r = 0) => { const a = max(x0 - x, x - x1) + r, b = max(y0 - y, y - y1) + r; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - r; };
const slab = (d, z, c = .45) => { const w = abs(z - M) - M; return max(d, w, (d + w + c) * .7071); }; // every edge has a small chamfer, so the first layer cannot weld the pieces
const cone = (X, y, z, at, h, r) => (hypot(y - h, z - M) - r + at - X) * .7071;
const barrel = (X, y, z, w, h) => max(hypot(y - h, z - M) - HR, X - w, -z);
export function frame(x, y, z) {
  const X = abs(x), hole = min(box(X, y, -9, 22, -33.9, 36.3), box(X, y, -9, 14.9, -40.3, -30)); let d = slab(max(box(x, y, B[0], B[1], B[2], B[3], 5), -hole), z);
  d = min(d, max(cone(X, y, z, 22, LY, CR), X - 22.5), max(cone(X, y, z, 14.9, FY, CR), X - 15.4)); // the cones the other two turn on
  const s = clamp(z - 16, 0, 3.5); return min(d, max(box(X, z, 10, 26, .6, B[4], 1.2), B[2] + .3 - y, (y + 40.4 - s) * .7071)); // hooks for the phone, with a lip that slopes at 45 degrees
}
export function leg(x, y, z) {
  const X = abs(x); let d = max(box(X, y, -9, 21.4, -33.3, LY, 2), -box(X, y, -9, 15, -60, 17, 1)); d = max(d, -box(X, y, 9, 18.1, 10 - 3.1, 10 + 3.1), -box(X, y, 9, 18.1, LY - LC - 3.2, LY - LC + 3.2));
  return max(min(slab(d, z), barrel(X, y, z, 21.5, LY)), -cone(X, y, z, 22, LY, CR + .62));
}
export function foot(x, y, z) {
  const X = abs(x), e = FY + FC; let d = min(box(X, y, -9, 14.4, FY, e + 2.3, 1), box(X, y, -9, 17.5, e - 2.3, e + 2.3, .6)); d = max(d, -box(x, y, -8.5, 8.5, -29, 2, 4));
  return max(min(slab(d, z), barrel(X, y, z, 14.4, FY)), -cone(X, y, z, 14.9, FY, CR + .62));
}
export const PARTS = [frame, leg, foot];
export const phone = (x, y, z) => z > T + 1 ? frame(x, y, z) : min(frame(x, y, z), leg(x, y, z), foot(x, y, z));
export const phoneCol = (x, y, z) => { const a = frame(x, y, z), b = leg(x, y, z), c = foot(x, y, z); return a <= b && a <= c ? 0 : b <= c ? 1 : 2; };

// ---- opening it ------------------------------------------------------------
// the two angles of the locked triangle, from its three sides
const L = LY - FY, GA = acos((L * L + FC * FC - LC * LC) / (2 * L * FC)), BE = acos((L * L + LC * LC - FC * FC) / (2 * L * LC));
const turn = (y, z, h, a) => { const u = y - h, v = z - M, c = cos(a), s = sin(a); return [h + u * c + v * s, M - u * s + v * c]; };
const corners = (g, b) => [[-44, 0], [-44, 19.5], [40.5, 0], [40.5, 5], ...[[12.3, 0], [12.3, 5]].map(p => turn(...p, FY, g)), ...[[-33.3, 0], [-33.3, 5]].map(p => turn(...p, LY, -b))];
const LEAN = (() => { let a = .5, b = 1.4; const C = corners(GA, BE), h = (p, t) => p[0] * sin(t) + p[1] * cos(t); for (let i = 0; i < 40; i++) { const t = (a + b) / 2; if (h(C[0], t) > Math.min(h(C[4], t), h(C[5], t))) a = t; else b = t; } return a; })();
const ez = (u, a, b) => { const t = clamp((u - a) / (b - a)); return t * t * (3 - 2 * t); };
// u 0: flat, as printed. 1: standing. The foot swings out too far, the leg comes down, and the foot clicks back into it
export function pose(u) {
  const a = LEAN * ez(u, 0, .4), g = (GA + .34) * ez(u, .18, .58) - .34 * ez(u, .88, 1), b = BE * ez(u, .48, .86), C = corners(g, b), Y = C.map(p => p[0] * sin(a) + p[1] * cos(a)), Z = C.map(p => p[1] * sin(a) - p[0] * cos(a));
  return { a, g, b, y: -min(...Y), z: -(min(...Z) + max(...Z)) / 2, h: max(...Y) - min(...Y) };
}
export const OPEN = pose(1);
// which piece a spot on the plate belongs to, and where the pieces are when it is open. The same for the plastic on screen
export const FOLD_GLSL = `
uniform vec2 uFold; mat3 foldM = mat3(1.);
vec3 foldPos(vec3 p){ if ((uFold.x == 0. && uFold.y == 0.) || p.y > 5.7) return p; float X = abs(p.x), y = -p.z, h, a;
  if ((X < 14.7 && y > -40.05 && y < 12.6) || (X < 17.8 && y > 7.3 && y < 12.7)) { h = ${FY}.; a = uFold.x; } else if (X < 21.75 && y > -33.6 && y < 36.05) { h = ${LY}.; a = -uFold.y; } else return p;
  float c = cos(a), s = sin(a); foldM = mat3(1., 0., 0., 0., c, -s, 0., s, c); vec3 o = vec3(0., ${M}, -h); return foldM * (p - o) + o; }`;
// a finished print, drawn flat piece by piece, opened in place
export function unfold(g, n) {
  const p = g.attributes.position, q = g.attributes.normal, P = OPEN, c = cos(P.a), s = sin(P.a); let k = 0;
  for (let i = 0; i < p.count; i++) {
    while (i >= n[k]) k++; let y = -p.getZ(i), z = p.getY(i), u = -q.getZ(i), v = q.getY(i); const a = k === 2 ? P.g : k ? -P.b : 0;
    if (k) { const h = k === 2 ? FY : LY, r = turn(y, z, h, a), w = [u * cos(a) + v * sin(a), v * cos(a) - u * sin(a)]; [y, z] = r; [u, v] = w; }
    p.setXYZ(i, p.getX(i), y * s + z * c + P.y, z * s - y * c + P.z); q.setXYZ(i, q.getX(i), u * s + v * c, v * s - u * c);
  }
  return g;
}
