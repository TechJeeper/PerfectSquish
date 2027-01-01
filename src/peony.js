// HugeForge Flower by BizLiz. A painting made of nothing but thickness: thin spots stop in a dark color,
// thick ones reach the light one, and thin light layers let the color under them through.
const { min, max, abs, hypot, sin, cos, exp, atan2, floor, PI } = Math;
export const S = 42, Q = .25, N = S * 2 / Q + 1; // half the plate in mm, pixel size, pixels across
export const FH = .16, LH = .08, BANDS = [0, .64, .88, 1.28], TOP = 2.24; // where black, blue, red and white begin
const ss = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const RND = Float32Array.from({ length: 1024 }, (_, n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return (v - floor(v)) * 2 - 1; });
const noise = (x, s) => { const i = floor(x), f = x - i, u = f * f * (3 - 2 * f), q = i + s * 61 & 1023; return RND[q] * (1 - u) + RND[q + 1 & 1023] * u; };
let map = null;
function paint() {
  let sd = 7; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647, A = new Float32Array(N * N), put = (bx0, bx1, by0, by1, fn) => { const q = (v) => min(N - 1, max(0, Math.round((v + S) / Q))); for (let j = q(by0); j <= q(by1); j++) for (let i = q(bx0); i <= q(bx1); i++) A[j * N + i] = fn(i * Q - S, j * Q - S, A[j * N + i]); };
  // one petal grows from (px, py) towards angle a: a fan with a ruffled rim
  const petal = (px, py, a, L, wide, lo, hi, seed, notch) => put(px - L * 1.35, px + L * 1.35, py - L * 1.35, py + L * 1.35, (x, y, v) => {
    const dx = x - px, dy = y - py, r = Math.sqrt(dx * dx + dy * dy); if (r > L * 1.3) return v; let d = atan2(dy, dx) - a; d -= Math.round(d / (2 * PI)) * 2 * PI; const w = d / wide; if (abs(w) > 1.25) return v;
    const e = 1 - w * w * w * w * .5 - (abs(w) > 1 ? (abs(w) - 1) * 4 : 0), R = L * max(.05, e) * (1 + noise(w * 3.1 + 9, seed) * .055 + noise(w * 9 + 3, seed + 2) * .02 - notch * exp(-(((w - .1) * 9) ** 2))), t = r / R;
    if (t > 1) return max(min(v, .1), v * (1 - .62 * exp(-(r - R) / (L * .07 + .5)) * ss(1.22, 1, abs(w)))); // the shadow it throws on whatever lies behind
    const vein = noise(w * 15, seed + 5) * .05 * ss(.3, .7, t) * (1 - ss(.86, .97, t)), fold = .11 * noise(w * 2.3 + t * .7, seed + 8), lit = .09 * cos(a - 2.1);
    return min(1, max(.16, lo + (hi - lo) * ss(.28, 1, t) ** 1.1 + vein + fold * ss(.3, .8, t) + lit * t - .16 * ss(.62, 1, abs(w)) + .1 * ss(.9, .965, t) - .07 * ss(.975, 1, t)));
  });
  const leaf = (a, r0, L, W, bend) => { const c = cos(a), s = sin(a); const mx = c * (r0 + L / 2), my = s * (r0 + L / 2), e = L * .62 + 3; put(mx - e, mx + e, my - e, my + e, (x, y, v) => { const u = (x * c + y * s - r0) / L, q = (-x * s + y * c) - bend * u * u; if (u < 0 || u > 1) return v; const w = W * sin(PI * u ** .8) ** .9 * (1 - .25 * u), t = q / (w + .01); if (abs(t) > 1) return v; const rib = exp(-((q / .45) ** 2)), side = abs(((u * 9 - abs(t) * 1.5) % 1 + 1) % 1 - .5); return max(v, .09 + .075 * (t > 0 ? 1 : .35) + (side < .08 ? .05 : 0) * (1 - rib) + .12 * rib * (1 - u * .5)); }); };
  for (const q of [[.35, 14, 31, 8, 4], [.95, 14, 37, 9, -4], [2.25, 14, 37, 9, 5], [2.95, 14, 29, 8, -5], [3.75, 14, 37, 9, 5], [4.4, 14, 27, 8, 4], [5.5, 14, 37, 9, -5]]) leaf(...q);
  const ring = (n, r0, L, wide, lo, hi, off) => { for (let i = 0; i < n; i++) { const k = (i * 2) % n + (n % 2 ? 0 : i * 2 >= n ? 1 : 0), a = off + (k + (rnd() - .5) * .45) / n * 2 * PI; petal(cos(a) * r0, sin(a) * r0 - .8, a, L * (.91 + rnd() * .18), wide * (.9 + rnd() * .2), lo, hi, 11 + floor(rnd() * 90), rnd() < .45 ? .09 : 0); } };
  ring(7, 2, 31.5, .78, .1, .74, .3); ring(8, 2.5, 27, .68, .1, .80, .75); ring(8, 2.5, 22.5, .66, .1, .86, .1); ring(9, 3, 17.5, .60, .1, .92, .5); ring(8, 3, 13.2, .66, .12, .96, .2); ring(7, 2.6, 9.8, .72, .12, 1, .7); ring(6, 2, 7, .8, .14, 1, .1); ring(5, 1.2, 5, .9, .16, 1, .9); ring(3, .4, 3.4, 1.2, .24, 1, .3);
  for (let i = 0; i < A.length; i++) { const v = A[i]; A[i] = v < .05 ? BANDS[1] : v < .24 ? BANDS[1] + (v - .05) / .19 * .24 : v < .5 ? BANDS[2] + (v - .24) / .26 * .4 : BANDS[3] + ((v - .5) / .5) ** 1.8 * (TOP - BANDS[3]); }
  return A;
}
export function heightAt(x, y) { map ||= paint(); const u = min(N - 1.001, max(0, (x + S) / Q)), v = min(N - 1.001, max(0, (y + S) / Q)), i = u | 0, j = v | 0, a = u - i, b = v - j, q = j * N + i; return (map[q] * (1 - a) + map[q + 1] * a) * (1 - b) + (map[q + N] * (1 - a) + map[q + N + 1] * a) * b; }
const edge = (x, y) => { const a = abs(x) - S + 5, b = abs(y) - S + 5; return hypot(max(a, 0), max(b, 0)) + min(max(a, b), 0) - 4.6; }; // rounded corners
export const peony = (x, y, z) => { const e = edge(x, y); return e > 1 ? e : max(e, z - heightAt(x, y), -z); };
export { edge };
// How deep you can see into a plastic, in mm. Pale plastic lets a lot through, black hardly any
export const deep = c => { const q = parseInt(String(c).slice(1), 16), l = ((q >> 16) * .3 + (q >> 8 & 255) * .59 + (q & 255) * .11) / 255; return .035 + .33 * l * l + .12 * l; };
// what you see from above at height z, through every color that lies underneath. bands: [[start, color], ...]
export function seen(bands, z, rgb) { let o = null; for (let i = 0; i < bands.length; i++) { const t = min(z, bands[i + 1]?.[0] ?? 99) - bands[i][0]; if (t <= 1e-4) break; const c = rgb(bands[i][1]), k = o ? 1 - exp(-t / deep(bands[i][1])) : 1; o = o ? o.map((v, n) => v + (c[n] - v) * k) : c; } return o; }
