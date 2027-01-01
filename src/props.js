// Light meshes for finished prints (shelf, order thumbnails): surface nets over the SDF.
import * as THREE from 'three';
import { fxColor, glowAt, glowK } from './filament.js';
import { MODELS, gradient } from './models.js';
import { S, FH, LH, TOP, heightAt, seen, edge } from './peony.js';
import { unfold, OPEN } from './phone.js';
import { material, hookNormalMatrix } from './core.js';

const cache = {}, min = Math.min, PI = Math.PI;
export function sdfGeometry(key, h = 0.9) {
  h *= MODELS[key].sc || 1;
  const id = key + h; return cache[id] ||= MODELS[key].fold ? pieces(MODELS[key], h) : netSDF(MODELS[key].f, MODELS[key].b, h);
}
// a model that folds is drawn piece by piece, so the small gaps in the hinges do not close up
function pieces(M, h) {
  const G = M.fold.map(f => netSDF(f, M.b, h)), g = new THREE.BufferGeometry(), I = [], n = []; let o = 0;
  for (const q of G) { for (const i of q.index.array) I.push(i + o); n.push(o += q.attributes.position.count); }
  for (const k of ['position', 'normal', 'ao']) { const s = G[0].attributes[k].itemSize, a = new Float32Array(o * s); let w = 0; for (const q of G) { a.set(q.attributes[k].array, w); w += q.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  g.setIndex(I); g.userData.n = n; return g;
}
// b: x0, x1, y0, y1, top and, when it is not the bed, bottom
export function netSDF(f, b, h, skip) {
  const x0 = b[0] - 2 * h, y0 = b[2] - 2 * h, z0 = (b[5] || 0) - 1.5 * h;
  const nx = Math.ceil((b[1] - b[0]) / h) + 5, ny = Math.ceil((b[3] - b[2]) / h) + 5, nz = Math.ceil((b[4] - (b[5] || 0)) / h) + 4;
  const F = new Float32Array(nx * ny * nz), id3 = (i, j, k) => (k * ny + j) * nx + i;
  if (skip) { // sculpted parts: look at the middle of each block first, and only sample blocks the surface can be in
    const B = 5, r = B * h * .87 * 1.25 + skip; for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const c = f(x0 + (i + 2) * h, y0 + (j + 2) * h, z0 + (k + 2) * h), far = Math.abs(c) > r; for (let w = k; w < min(nz, k + B); w++) for (let v = j; v < min(ny, j + B); v++) for (let u = i; u < min(nx, i + B); u++) F[id3(u, v, w)] = far ? c : f(x0 + u * h, y0 + v * h, z0 + w * h); }
  } else for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[id3(i, j, k)] = f(x0 + i * h, y0 + j * h, z0 + k * h);
  const vi = new Int32Array(F.length).fill(-1), P = [], N = [], I = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const v = []; for (let c = 0; c < 8; c++) { const q = F[id3(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; v.push(q); if (q < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue; let sx = 0, sy = 0, sz = 0, n = 0;
    for (let a = 0; a < 8; a++) for (const d of [1, 2, 4]) { if (a & d) continue; const e = a | d; if ((v[a] < 0) === (v[e] < 0)) continue; const t = v[a] / (v[a] - v[e]); sx += (a & 1) + (d === 1 ? t : 0); sy += (a >> 1 & 1) + (d === 2 ? t : 0); sz += (a >> 2) + (d === 4 ? t : 0); n++; }
    let x = x0 + (i + sx / n) * h, y = y0 + (j + sy / n) * h, z = z0 + (k + sz / n) * h; const g = gradient(f, x, y, z, h * .4), d = Math.max(-h * .5, Math.min(h * .5, f(x, y, z))); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d;
    vi[id3(i, j, k)] = P.length / 3; P.push(x, z, -y); N.push(g[0], g[2], -g[1]);
  }
  const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (s) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[id3(i, j, k)] < 0;
    if (s !== F[id3(i + 1, j, k)] < 0) quad(vi[id3(i, j - 1, k - 1)], vi[id3(i, j, k - 1)], vi[id3(i, j, k)], vi[id3(i, j - 1, k)], s);
    if (s !== F[id3(i, j + 1, k)] < 0) quad(vi[id3(i - 1, j, k - 1)], vi[id3(i - 1, j, k)], vi[id3(i, j, k)], vi[id3(i, j, k - 1)], s);
    if (s !== F[id3(i, j, k + 1)] < 0) quad(vi[id3(i - 1, j - 1, k)], vi[id3(i, j - 1, k)], vi[id3(i, j, k)], vi[id3(i - 1, j, k)], s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(P.length / 3).fill(.8), 1)); return g;
}
// the picture itself, one shade per layer
const pics = {};
function huePic(B) {
  return pics[B.join()] ||= (() => {
    const W = 672, cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d'), im = x.createImageData(W, W), q = new THREE.Color(), rgb = s => q.set(s).toArray(), L = []; for (let k = 0; k <= Math.round((TOP - FH) / LH); k++) { const v = seen(B, FH + k * LH, rgb); L.push(q.setRGB(...v).convertLinearToSRGB().toArray().map(v => v * 255)); }
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const c = L[Math.round((heightAt(((i + .5) / W * 2 - 1) * S, (1 - (j + .5) / W * 2) * S) - FH) / LH)], o = (j * W + i) * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
}
// a filament painting: a sheet whose height is the picture, with the lower colors showing through
function huePrint(key, fil) {
  const M = MODELS[key], F = Array.isArray(fil) ? fil : [fil, ...(fil.bands || []).map(b => b[1])], Z = Array.isArray(fil) ? M.hue : [0, ...(fil.bands || []).map(b => b[0])], n = 168, h = S * 2 / n, W = n + 1, B = F.slice(0, Z.length).map((f, i) => [Z[i], f.color]);
  const base = cache[key + '0h'] ||= (() => {
    const P = [], N = [], I = [], at = (i, j) => { let x = i * h - S, y = j * h - S; const e = edge(x, y); if (e > 0) { const a = Math.max(0, Math.abs(x) - S + 5), b = Math.max(0, Math.abs(y) - S + 5), l = Math.hypot(a, b) || 1; x -= Math.sign(x) * a / l * e; y -= Math.sign(y) * b / l * e; } return [x, y]; };
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const [x, y] = at(i, j), z = FH + Math.round((heightAt(x, y) - FH) / LH) * LH, gx = (heightAt(x + .5, y) - heightAt(x - .5, y)) * .6, gy = (heightAt(x, y + .5) - heightAt(x, y - .5)) * .6, l = Math.hypot(gx, gy, 1); P.push(x, z, -y); N.push(-gx / l, 1 / l, gy / l); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * W + i; I.push(a, a + 1, a + W + 1, a, a + W + 1, a + W); }
    const rim = []; for (let i = 0; i < n; i++) rim.push(i); for (let j = 0; j < n; j++) rim.push(j * W + n); for (let i = n; i > 0; i--) rim.push(n * W + i); for (let j = n; j > 0; j--) rim.push(j * W); const s = P.length / 3, c = s + rim.length * 3, R = rim.length;
    for (const top of [1, 0, 2]) for (const q of rim) { const x = P[q * 3], z = P[q * 3 + 2], l = Math.hypot(x, z); P.push(x, top === 1 ? P[q * 3 + 1] : 0, z); N.push(...(top === 2 ? [0, -1, 0] : [x / l, 0, z / l])); } P.push(0, 0, 0); N.push(0, -1, 0);
    for (let i = 0; i < R; i++) { const j = (i + 1) % R; I.push(s + i, s + R + i, s + R + j, s + i, s + R + j, s + j, s + 2 * R + i, c, s + 2 * R + j); }
    const g = new THREE.BufferGeometry(), uv = []; for (let i = 0; i < P.length; i += 3) i / 3 >= s + 2 * R ? uv.push(.5, .99) : uv.push((P[i] + S) / S / 2, (S - P[i + 2]) / S / 2); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(P.length / 3).fill(.9), 1)); return g.rotateX(PI / 2).translate(0, S, -TOP / 2);
  })();
  const g = base.clone(), p = g.attributes.position, q = new THREE.Color(), lit = F.some(f => f.glow), a = lit && new Float32Array(p.count * 3);
  if (lit) for (let i = 0; i < p.count; i++) { const z = Math.max(FH, p.getZ(i) + TOP / 2); let k = 0; while (Z[k + 1] <= z - 1e-3) k++; glowAt(F[k], p.getY(i), q); a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; }
  if (lit) g.setAttribute('gl', new THREE.BufferAttribute(a, 3)); const m = new THREE.Mesh(g, material({ map: huePic(B), color: '#ffffff', roughness: .6, envMapIntensity: .6, sheen: .001, specularIntensity: .22 })); m.castShadow = m.receiveShadow = true; hookNormalMatrix(m); if (lit) glows(m.material); return m;
}
// a little brass plate stand, the kind for the good china. Flat pictures lean on it, everything else stands by itself
export function onStand(key, m) {
  if (!MODELS[key].hue) return m; const g = new THREE.Group(), s = new THREE.Group(), a = .28, mt = material({ color: '#b48a3c', roughness: .32, metalness: .9 });
  const rod = (pts, r = 1.35) => { const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), false, 'catmullrom', .25), pts.length * 9, r, 9), mt); t.castShadow = t.receiveShadow = true; s.add(t); for (const p of [pts[0], pts.at(-1)]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r * 1.25, 10, 8), mt); b.position.set(...p); b.castShadow = true; s.add(b); } };
  for (const x of [-19, 19]) { rod([[x, 15, 11], [x, 10, 12.5], [x, 5.2, 9], [x, 5.2, 2], [x, 9, -2.6], [x, 30, -8.6], [x, 56, -16]]); rod([[x, 5.2, 7], [x, 1.5, 11]]); rod([[x, 50, -14.5], [x, 24, -26], [x, 1.5, -36]]); }
  rod([[-19, 30, -8.6], [19, 30, -8.6]]); rod([[-19, 5.2, 2], [19, 5.2, 2]]); rod([[-19, 24, -26], [19, 24, -26]]);
  m.position.set(0, 6.6, 1.2); m.rotation.x = -a; g.add(m, s); return g;
}
export function finishedPrint(key, fil, h) {
  if (MODELS[key].hue) return huePrint(key, fil);
  const multi = Array.isArray(fil) && MODELS[key].col ? fil : null, col = multi && (MODELS[key].colN?.(multi.length) || MODELS[key].col); if (Array.isArray(fil)) fil = fil[0]; const up = multi && fil.bands, over = (y, f) => { if (up) for (const [z, o] of up) if (y >= z) f = o; return f; }; let g = sdfGeometry(key, MODELS[key].thin ? .6 : multi ? min(h, .7) : h);
  if (multi) { g = g.clone(); const p = g.attributes.position, c = new Float32Array(p.count * 3), n = g.attributes.normal, k = new Map(), tone = f => { let t = k.get(f); if (!t) k.set(f, t = new THREE.Color(f.color)); return t; }; for (let i = 0; i < p.count; i++) { const q = tone(over(p.getY(i), multi[col(p.getX(i) - n.getX(i) * .1, -p.getZ(i) + n.getZ(i) * .1, p.getY(i) - n.getY(i) * .1)] || multi[0])); c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  if (!multi && fil.fx && !fil.bands) { g = g.clone(); const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { fxColor(fil, p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), q); c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  if (!multi && fil.bands) { g = g.clone(); const p = g.attributes.position, c = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { let f = fil; for (const [z, o] of fil.bands) if (p.getY(i) >= z) f = o; fxColor(f, p.getX(i), p.getY(i), p.getZ(i), 0, 0, 1, q); c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const gf = [...(multi || [fil]), ...(fil.bands || []).map(b => b[1])], lit = gf.some(f => f?.glow);
  if (lit) { g = g.clone(); const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { let f = fil; if (multi) f = multi[col(p.getX(i) - n.getX(i) * .1, -p.getZ(i) + n.getZ(i) * .1, p.getY(i) - n.getY(i) * .1)] || multi[0], f = over(p.getY(i), f); else if (fil.bands) for (const [z, o] of fil.bands) if (p.getY(i) >= z) f = o; glowAt(f, p.getY(i), q); a[i * 3] = q.r; a[i * 3 + 1] = q.g; a[i * 3 + 2] = q.b; } g.setAttribute('gl', new THREE.BufferAttribute(a, 3)); }
  if (MODELS[key].fold) g = unfold(g.clone(), g.userData.n); else if (MODELS[key].stand) { const b = MODELS[key].b; g = g.clone().rotateX(PI / 2).translate(0, -b[2], -b[4] / 2); } // printed lying down, shown on its wheels
  const vc = !!multi || !!fil.fx || !!fil.bands, m = new THREE.Mesh(g, material({ color: vc ? '#ffffff' : fil.color, vertexColors: vc, roughness: fil.rough ?? .5, metalness: fil.metal || 0, layers: MODELS[key].fold ? 0 : .2 })); m.castShadow = m.receiveShadow = true; hookNormalMatrix(m); if (lit) glows(m.material); return m;
}
// Kit parts are drawn small and printed bigger, close to the real thing. The picture of one needs no more detail for that
export const grow = (s, ...keys) => { for (const k of keys) { const m = MODELS[k], f = m.f; m.f = (x, y, z) => f(x / s, y / s, z / s) * s; m.b = m.b.map(v => v * s); m.sc = s; } };
// a kit part at the size it was drawn, for putting the finished kit together
export const kitPart = (k, f, h) => { const s = MODELS[k].sc || 1, m = finishedPrint(k, f, h); m.scale.setScalar(1 / s); return m; };
// lets a finished print light up with the UV light
function glows(m) { const b = m.onBeforeCompile; m.userData = { ...m.userData, key: 'glow' }; const ck = m.customProgramCacheKey?.bind(m); m.customProgramCacheKey = () => 'glow' + (ck?.() || ''); m.onBeforeCompile = s => { b(s); s.uniforms.uGlowK = glowK; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 gl; varying vec3 vGl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGl = gl;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vGl; uniform float uGlowK;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGl * uGlowK * (.5 + 1.3 * pow(abs(dot(normalize(normal), normalize(vViewPosition))), 1.6));'); }; }
export function dropGeometry(key) { if (key.startsWith('p_') || key === 'crisp') for (const k in thumbs) if (k.startsWith(key)) delete thumbs[k]; for (const k in cache) if (k.startsWith(key + '0') || k.startsWith(key + '1')) { cache[k].dispose(); delete cache[k]; } }
// small rendered portraits for the order cards. Lists ask for them with thumbAttr: known ones show at once, new ones are drawn one at a time
const thumbs = {}, wait = []; let seq = 0, busy = 0;
const pump = () => { // only what is on screen, or about to be
  let any = 0; for (let i = 0; i < wait.length; i++) { const j = wait[i], e = document.getElementById(j.n); if (!e || !MODELS[j.key]) { wait.splice(i--, 1); continue; } any = 1; const b = e.getBoundingClientRect(); if (b.bottom < -60 || b.top > innerHeight + 160) continue; wait.splice(i, 1); try { e.src = thumb(j.stage, j.key, j.fil); } catch (x) { console.warn(x); } return void setTimeout(pump, 40); }
  if (any) setTimeout(pump, 150); else busy = 0;
};
export function thumbAttr(stage, key, fil) { const u = thumbs[key + [].concat(fil).map(f => f.id).join()]; if (u) return `src="${u}"`; const n = 'th' + ++seq; wait.push({ n, stage, key, fil }); if (!busy) { busy = 1; setTimeout(pump, 30); } return `id="${n}"`; }
function shoot(r, rt, s, cam, W) { // draws a small scene and hands it back as a picture
  const sm = r.shadowMap.autoUpdate, en = r.shadowMap.enabled; r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, cam); const px = new Uint8Array(W * W * 4); r.readRenderTargetPixels(rt, 0, 0, W, W, px); r.setRenderTarget(null); r.shadowMap.enabled = en; r.shadowMap.autoUpdate = sm;
  const cv = document.createElement('canvas'); cv.width = cv.height = W; const x = cv.getContext('2d'), im = x.createImageData(W, W); for (let y = 0; y < W; y++) for (let i = 0; i < W; i++) { const a = ((W - 1 - y) * W + i) * 4, d = (y * W + i) * 4; const al = px[a + 3] / 255 || 1; for (let c = 0; c < 3; c++) im.data[d + c] = Math.min(255, px[a + c] / al); im.data[d + 3] = px[a + 3]; } x.putImageData(im, 0, 0);
  rt.dispose(); return cv.toDataURL('image/png');
}
export function portrait(stage, g, at, d, W = 200) { // a character's face, for the corner of the screen
  const up = g.parent, s = new THREE.Scene(), P = g.position.clone(), R = g.rotation.y; s.environment = stage.env.texture; s.environmentIntensity = .9; g.position.set(0, 0, 0); g.rotation.y = 0; s.add(g); const l = new THREE.DirectionalLight(0xfff0dc, 2.4); l.position.set(-1.2, 1.4, 2); s.add(l);
  const cam = new THREE.PerspectiveCamera(24, 1, 10, 5000); cam.position.set(at[0], at[1], at[2] + d); cam.lookAt(...at); g.updateWorldMatrix(true, true); const u = shoot(stage.r, new THREE.WebGLRenderTarget(W, W, { samples: 4, colorSpace: THREE.SRGBColorSpace }), s, cam, W); g.position.copy(P); g.rotation.y = R; up?.add(g); return u;
}
export function thumb(stage, key, fil) {
  const id = key + [].concat(fil).map(f => f.id).join(); if (thumbs[id]) return thumbs[id];
  const r = stage.r, W = 280, rt = new THREE.WebGLRenderTarget(W, W, { samples: 4, colorSpace: THREE.SRGBColorSpace }), s = new THREE.Scene(); s.environment = stage.env.texture; s.environmentIntensity = .95;
  const m = finishedPrint(key, fil, 1.0); s.add(m); const b = MODELS[key].b, c = new THREE.Vector3((b[0] + b[1]) / 2, (MODELS[key].fold ? OPEN.h : MODELS[key].stand ? b[3] - b[2] : b[4]) / 2, 0), R = Math.hypot(b[1] - b[0], b[3] - b[2], b[4]) / 2;
  const l = new THREE.DirectionalLight(0xfff0dc, 2.6); l.position.set(-1.2, 2, 1.6); s.add(l); const cam = new THREE.PerspectiveCamera(24, 1, 1, 2000); cam.position.set(key === 'hook' ? .35 : -.62, key === 'hook' ? 1.3 : .52, 1).normalize().multiplyScalar(R / Math.sin(.21) * .94).add(c); cam.lookAt(c);
  const u = shoot(r, rt, s, cam, W); m.geometry.dispose(); m.material.dispose(); return thumbs[id] = u;
}
