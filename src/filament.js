// Turns toolpaths into real extruded beads: one swept cross-section per path
// point, written into GPU buffers just before the nozzle gets there, so what
// the player does mid print (live Z, clogs, layer shifts) ends up in the part.
import * as THREE from 'three';
import { T } from './slicer.js';
import { frameU, PLATEGL } from './core.js';
import { ISL_GLSL, islU } from './pops.js';

const { hypot, sin, cos, min, max, abs, sqrt, PI } = Math;
const RV = 6;
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// smooth 1D noise
const h1 = i => { const s = sin(i * 127.1) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
export const noise1 = x => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return h1(i) * (1 - u) + h1(i + 1) * u; };

export const TYPE_COLORS = ['#ff7d38', '#ffe64d', '#9a54cc', '#b03029', '#00b050', '#00876e', '#00876e', '#f04040'];

// how brightly everything that glows is glowing right now, shared by prints, rolls and the shelf
export const glowK = { value: 0 };
const glowV = (v, f) => { if (!f?.glow) return v.set(0, 0, 0, 0); if (f.glow === 'rainbow') return v.set(1, 1, 1, 2); const c = fxTmp.set(f.glow); return v.set(c.r, c.g, c.b, f.gk || 1); };
export const glowAt = (f, y, c) => !f?.glow ? c.setRGB(0, 0, 0) : f.glow === 'rainbow' ? (rain(y / 45, c), c.setRGB(c.r ** 1.8 * 1.3, c.g ** 1.8 * 1.3, c.b ** 1.8 * 1.3)) : c.set(f.glow).multiplyScalar(f.gk || 1);
export const toolGlow = (U, i, f) => glowV(U.uToolG.value[i], f);
const FX = ['rainbow', 'shift', 'sprinkles', 'fade', 'dual'], fadeAt = t => .5 - .5 * Math.cos(6.2832 * t);
const fract = x => x - Math.floor(x), rain = (t, c) => c.setRGB(...[0, .67, .33].map(o => .5 + .44 * Math.cos(6.2832 * (t + o))));
// the same finishes for finished prints on the shelf and the order cards
export function fxColor(f, x, y, z, nx, ny, nz, c) {
  c.set(f.color); if (f.fx === 'rainbow') rain(y / 45, c); else if (f.fx === 'shift') { const k = Math.min(1, Math.max(0, (Math.abs(nx * -.42 + ny * .36 + nz * .83) - .3) / .6)); c.set(f.color2).lerp(fxTmp.set(f.color), k); }
  else if (f.fx === 'fade') c.lerp(fxTmp.set(f.color2), fadeAt(y / 48)); else if (f.fx === 'dual') c.lerp(fxTmp.set(f.color2), Math.min(1, Math.max(0, .5 + (nx * .8 + nz * .6) * 2.5)));
  else if (f.fx === 'sprinkles') { const q = [x, y, z].map(v => Math.floor(v / 1.6)), h = fract(Math.sin(q[0] * 12.99 + q[1] * 78.23 + q[2] * 37.72) * 43758.5); if (h > .84) rain(fract(h * 71), c); } return c;
}
const fxTmp = new THREE.Color();
// The same finishes for a full roll. A rainbow roll goes through every color in about one layer of turns:
// bands across the front, rings on the side. sfx(base, radius, across, along, cell, facing, px)
export const SPOOLGL = `uniform float uSx, uSs, uSq; uniform vec3 uSc; uniform vec4 uSg; uniform float uGlowK;
float sH(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
vec3 sR(float t){ return .5 + .44 * cos(6.2832 * (t + vec3(0., .67, .33))); }
vec3 sGlow(float t){ return (uSg.w > 1.5 ? pow(sR(t), vec3(1.8)) * 1.3 : uSg.rgb * uSg.w) * uGlowK; }
vec3 sfx(vec3 c, float r, float y, vec2 cell, float face, float px, vec3 vd){
  if (uSx > 4.5) c = mix(mix(c, uSc, step(.5, sH(vec3(floor(cell.x / 5.), cell.y, 5.)))), mix(c, uSc, .5), smoothstep(2., 6., px)); else if (uSx > 3.5) c = mix(c, uSc, .5 - .5 * cos(6.2832 * (r / 26. + y / 62.)));
  else if (uSx > 2.5) { float h = sH(vec3(cell, 7.)); vec3 s = h > .84 ? sR(fract(h * 71.)) : c; c = mix(s, c * .84 + .08, smoothstep(1.2, 4., px)); }
  else if (uSx > 1.5) c = mix(uSc, c, smoothstep(.3, .9, face)); else if (uSx > .5) c = sR(r / 17.5 + y / 62.);
  if (uSs > 0.) { float h = sH(vec3(cell, 3.)); c += uSs * (.55 * step(.93, h) * step(.4, sH(vec3(cell, 11.) + floor(vd * 9.))) * (1. - smoothstep(1.6, 5., px)) + .03); } return c; }`;
export const spoolUniforms = () => ({ uSx: { value: 0 }, uSs: { value: 0 }, uSq: { value: 1 }, uSc: { value: new THREE.Color(1, 1, 1) }, uSg: { value: new THREE.Vector4() }, uGlowK: glowK });
export function spoolFx(U, f) { U.uSx.value = FX.indexOf(f.fx) + 1; U.uSs.value = f.sparkle || 0; U.uSc.value.set(f.color2 || f.color); glowV(U.uSg.value, f); }
export const strandColor = (f, r, c) => f.fx === 'rainbow' ? rain(r / 17.5, c) : f.fx === 'fade' ? c.set(f.color).lerp(fxTmp.set(f.color2), fadeAt(r / 26)) : c.set(f.color); // the strand has the color of the turn it comes off
export function makeFilamentUniforms() {
  return {
    uNow: { value: 0 }, uTopY: { value: 1000 }, uLh: { value: 0.2 }, uTypeMode: { value: 0 },
    uTypeCol: { value: TYPE_COLORS.map(c => new THREE.Color(c)) },
    uWarp: { value: new THREE.Vector4(1, 0, 20, 0) }, uFlex: { value: 0 }, uMulti: { value: 0 }, uTool: { value: Array.from({ length: 8 }, () => new THREE.Color(1, 1, 1)) }, uTool2: { value: Array.from({ length: 8 }, () => new THREE.Color(1, 1, 1)) }, uToolX: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -1, 0)) }, uPlate: { value: 0 }, uPlateK: { value: 0 }, uSparkle: { value: 0 }, uFx: { value: 0 }, uFx2: { value: new THREE.Color(1, 1, 1) }, uTrans: { value: 0.25 }, uHue: { value: new THREE.Vector4() }, uHz: { value: new Float32Array(9).fill(99) }, uHt: { value: new Float32Array(8).fill(1) }, uCell: { value: 4 }, uGlowK: glowK, uGlow: { value: new THREE.Vector4() }, uToolG: { value: Array.from({ length: 8 }, () => new THREE.Vector4()) },
    uLightDir: { value: new THREE.Vector3(0.3, 0.9, 0.3) }, ...islU(),
  };
}

const WARP_GLSL = ISL_GLSL + `
uniform vec4 uWarp; uniform float uFlex;
// purge line and skirt are stuck to the sheet, so they follow it when it is flexed
vec3 warpPos(vec3 p, float ty){ if (abs(ty * 255. - 5.) < .5) { if (abs(uFlex) < 1e-5) return p; float R = 1. / uFlex, a = p.x * uFlex; return vec3(sin(a) * (R - p.y), R - cos(a) * (R - p.y), p.z); } float s = max(0., dot(p.xz, uWarp.xy) - uWarp.z); p.y += uWarp.w * s * s * 0.012 * exp(-p.y*0.012); return islPos(p); }`;

export function makeFilamentMaterial(spec, U, quality = 1) {
  const m = new THREE.MeshPhysicalMaterial({ color: spec.color, roughness: spec.rough ?? 0.5, metalness: spec.metal ?? 0, specularIntensity: spec.spec ?? 0.8 });
  if (spec.sheen) { m.sheen = spec.sheen; m.sheenRoughness = 0.5; m.sheenColor = new THREE.Color(spec.sheenColor || spec.color); }
  U.uSparkle.value = spec.sparkle || 0; U.uFx.value = FX.indexOf(spec.fx) + 1; U.uFx2.value.set(spec.color2 || spec.color); U.uTrans.value = spec.trans ?? 0.25; glowV(U.uGlow.value, spec);
  m.userData.U = U;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.uniforms.uFrame = frameU.uFrame;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aMacro; attribute vec4 aInfo; attribute float aT;
      varying vec3 vMacroN; varying vec3 vDn; varying float vV; varying float vSide; varying vec4 vInfo; varying float vT; varying vec3 vLoc; ${WARP_GLSL}`)
      .replace('#include <begin_vertex>', `vec3 transformed = warpPos(position, aInfo.x); vec3 am = aMacro.xyz; if (am.y < -.5 && normal.y > -.05) am = -am; vMacroN = normalMatrix * (islM * am); vDn = normalMatrix * (islM * vec3(0., -1., 0.)); if (uIslGo > .5 || uFold.x != 0. || uFold.y != 0.) vNormal = normalize(normalMatrix * (islM * normal)); vV = aMacro.w; vSide = am.x * .8 + am.z * .6; vInfo = aInfo; vT = aT; vLoc = position;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMacroN; varying vec3 vDn; varying float vV; varying float vSide; varying vec4 vInfo; varying float vT; varying vec3 vLoc;
      uniform float uNow, uTopY, uLh, uTypeMode, uSparkle, uTrans, uCell, uFx; uniform vec3 uFx2; vec3 fRain(float t){ return .5 + .44 * cos(6.2832 * (t + vec3(0., .67, .33))); } uniform vec3 uTypeCol[8]; uniform vec3 uTool[8], uTool2[8]; uniform vec4 uHue; uniform float uHz[9], uHt[8]; uniform vec4 uToolX[8]; uniform float uMulti, uPlate, uPlateK; ${PLATEGL} uniform vec3 uLightDir; uniform float uGlowK; uniform vec4 uGlow, uToolG[8];
      float fHash(vec3 p){ p = fract(p*vec3(.1031,.1030,.0973)); p += dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
      float fAO; float fSub; float fFresh; float fStamp = 0.;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float px = length(fwidth(vLoc)) * 0.75;
        fSub = smoothstep(0.20, 0.80, px / uLh);
        fFresh = exp(-max(0., uNow - vT) * 1.7) * step(vT, uNow + 1.);
        // plastic self-occlusion in the groove between beads
        float groove = 1. - 0.62 * smoothstep(0.35, 1.0, abs(vV));
        fAO = mix(groove, 0.74, fSub);
        // light falls off down inside open infill
        float inner = 1. - step(0.99, vInfo.y);
        fAO *= mix(1., 0.10 + 0.90 * max(vInfo.y, exp(-max(0., uTopY - vLoc.y) / uCell)), inner);
        if (uTypeMode > .5) { diffuseColor.rgb = uTypeCol[int(vInfo.x * 255. + .5)]; }
        else {
          float fxN = uFx, spk = uSparkle; vec3 fx2 = uFx2; if (uMulti > .5) { int ti = int(vInfo.w * 255. + .5); diffuseColor.rgb = uTool[ti]; fxN = uToolX[ti].x; spk = uToolX[ti].y; fx2 = uTool2[ti]; }
          if (fxN > 4.5) { float w = smoothstep(-.25, .25, vSide + vV * .5 * (1. - fSub) * (1. - abs(vSide))); diffuseColor.rgb = mix(diffuseColor.rgb, fx2, w); } // two plastics side by side in one strand
          else if (fxN > 3.5) diffuseColor.rgb = mix(diffuseColor.rgb, fx2, .5 - .5 * cos(6.2832 * vLoc.y / 48.));
          else if (fxN > 2.5) { vec3 q = floor(vLoc / vec3(1.5, .6, 1.5)); float h = fHash(q + 7.); if (h > .84) diffuseColor.rgb = fRain(fract(h * 71.)); }
          else if (fxN > 1.5) diffuseColor.rgb = mix(fx2, diffuseColor.rgb, smoothstep(.3, .9, abs(dot(normalize(vMacroN), normalize(vViewPosition)))));
          else if (fxN > .5) diffuseColor.rgb = fRain(vLoc.y / 45.);
          if (uHue.x > .5) { // filament painting: thin layers, so the colors below show through
            int ti = int(vInfo.w * 255. + .5); float hz = uHue.y + ceil(max(0., vLoc.y - uHue.y - .012) / uHue.z) * uHue.z; vec3 u = uTool[0];
            for (int i = 1; i < 8; i++) { if (i > ti) break; float th = (i == ti ? hz : uHz[i + 1]) - uHz[i]; u = mix(u, i == ti ? diffuseColor.rgb : uTool[i], 1. - exp(-max(th, 0.) / uHt[i])); } if (ti > 0) diffuseColor.rgb = u; }
          diffuseColor.rgb *= 1. + (vInfo.z - .5) * .05;
          if (spk > 0.) { vec3 q = floor(vLoc * 9.); float h = fHash(q); float tw = fHash(q + floor(normalize(vViewPosition) * 7.)); diffuseColor.rgb += spk * step(.965, h) * step(.45, tw) * (1. - fSub * .55); }
          fStamp = uPlate > .5 ? uPlateK * (1. - smoothstep(.012 + .1 * uPlateK, .05 + .16 * uPlateK, vLoc.y)) * smoothstep(-.25, .1, dot(normalize(vNormal), normalize(vDn))) : 0.;
          if (fStamp > 0.) { vec3 pv = normalize((vec4(normalize(vViewPosition), 0.) * viewMatrix).xyz); fAO = mix(fAO, .95, fStamp); diffuseColor.rgb = uPlate > 1.5 ? mix(diffuseColor.rgb, diffuseColor.rgb * .25 + holoCol(vLoc.xz, pv) * .62, fStamp) : diffuseColor.rgb * mix(1., .12 + 1.75 * cfWeave(vLoc.xz, pv), fStamp); }
        }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        if (uMulti > .5 && uTypeMode < .5) { float tr = uToolX[int(vInfo.w * 255. + .5)].z; if (tr > 0.) roughnessFactor = tr; }
        roughnessFactor = mix(roughnessFactor, .24, fStamp); roughnessFactor = clamp(roughnessFactor + fSub * 0.16 - fFresh * 0.22, 0.12, 1.);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
        if (uMulti > .5 && uTypeMode < .5) metalnessFactor = uToolX[int(vInfo.w * 255. + .5)].w;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        if (uGlowK > 0. && uTypeMode < .5) { vec4 gl = uMulti > .5 ? uToolG[int(vInfo.w * 255. + .5)] : uGlow; totalEmissiveRadiance += (gl.w > 1.5 ? pow(fRain(vLoc.y / 45.), vec3(1.8)) * 1.3 : gl.rgb * gl.w) * uGlowK * (.3 + 1.1 * fAO) * (.8 + 2.4 * pow(abs(dot(normalize(vMacroN), normalize(vViewPosition))), 1.6)); }`)
      .replace('#include <normal_fragment_maps>', `
        // once beads shrink below a pixel, shade the averaged surface instead: no moire
        { vec3 mn = normalize(vMacroN); normal = normalize(mix(normal, mn, fSub * step(0.25, vInfo.y))); normal = normalize(mix(normal, normalize(vDn), fStamp * .92)); }`)
      .replace('#include <aomap_fragment>', `
        reflectedLight.indirectDiffuse *= fAO; reflectedLight.indirectSpecular *= fAO * fAO; reflectedLight.directDiffuse *= mix(1., fAO, .75); reflectedLight.directSpecular *= fAO;
        // light scattering through the plastic fills the grooves with saturated color
        reflectedLight.indirectDiffuse += diffuseColor.rgb * mix(diffuseColor.rgb, vec3(1.), .55) * uTrans * (0.18 + 0.16 * fFresh) * mix(1., fAO, .6);`);
  };
  m.customProgramCacheKey = () => 'filament';
  return m;
}
export function makeFilamentDepth(U) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = s => { s.uniforms.uWarp = U.uWarp; s.uniforms.uFlex = U.uFlex; for (const k in islU()) s.uniforms[k] = U[k]; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aInfo;\n' + WARP_GLSL).replace('#include <begin_vertex>', 'vec3 transformed = warpPos(position, aInfo.x);'); };
  return m;
}

export function defaultState() {
  return { dz: 0, shiftX: 0, shiftY: 0, flow: 1, wobble: 1, cold: 0, hot: 0, now: 0, pristine: false };
}

const WALLV = [92, 92, 0, -92, -92, 0], FLATV = [62, 62, 127, 62, 62, 127];
export class FilamentMesh {
  constructor(R, material, U) {
    this.R = R; this.U = U; U.uLh.value = R.params.lh;
    U.uCell.value = R.params.infill ? 0.9 / (R.params.infill / 100) * 0.55 : 6;
    // a turn sharper than this gets two rounded ends instead of one twisted joint
    const sharp = this.sharp = new Uint8Array(R.n); let ns = 0;
    for (const p of R.paths) for (let i = p.s + 1; i < p.e - 1; i++) { const a = R.X[i] - R.X[i - 1], b = R.Y[i] - R.Y[i - 1], c = R.X[i + 1] - R.X[i], d = R.Y[i + 1] - R.Y[i]; if (a * c + b * d < -.2 * hypot(a, b) * hypot(c, d)) { sharp[i] = 1; ns++; } }
    const rings = R.n + R.paths.length * 2 + ns * 3; this.maxRings = rings;
    const nv = rings * RV;
    this.pos = new Float32Array(nv * 3); this.nor = new Int8Array(nv * 4); this.mac = new Int8Array(nv * 4); this.inf = new Uint8Array(nv * 4); this.tt = new Float32Array(nv);
    // count indices per list
    let cs = 0, ci = 0, cp = 0;
    for (const p of R.paths) for (let i = p.s; i <= p.e; i++) { const l = this.listOf(p, min(i, p.e - 1)), q = sharp[i] ? 5 : 1; if (l === 0) cs += q; else if (l === 1) ci += q; else cp += q; }
    this.A = {
      position: new THREE.BufferAttribute(this.pos, 3), normal: new THREE.BufferAttribute(this.nor, 4, true),
      aMacro: new THREE.BufferAttribute(this.mac, 4, true), aInfo: new THREE.BufferAttribute(this.inf, 4, true), aT: new THREE.BufferAttribute(this.tt, 1),
    };
    this.group = new THREE.Group(); this.lists = [];
    const dep = makeFilamentDepth(U);
    const sph = new THREE.Sphere(new THREE.Vector3((R.bounds[0] + R.bounds[1]) / 2, R.height / 2, -(R.bounds[2] + R.bounds[3]) / 2), 160);
    for (const c of [cs, ci, cp]) {
      const g = new THREE.BufferGeometry(); for (const k in this.A) g.setAttribute(k, this.A[k]);
      const idx = new Uint32Array(max(1, c) * RV * 6), ia = new THREE.BufferAttribute(idx, 1); g.setIndex(ia); g.boundingSphere = sph; g.setDrawRange(0, 0);
      const m = new THREE.Mesh(g, material); m.customDepthMaterial = dep; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.group.add(m);
      this.lists.push({ idx, ia, n: 0, mesh: m, pre: new Uint32Array(R.n + 1), lo: 1e9 });
    }
    this.lists[1].mesh.castShadow = false;
    this.nextPath = 0; this.nextPt = 0; this.ring = 0; this.dirtyLo = 1e9;
    this.tm = [0, 0, 0];
    // little live piece between the last finished point and the nozzle
    this.hp = new Float32Array(18 * 3); this.hn = new Float32Array(18 * 3);
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(this.hp, 3)); hg.setAttribute('normal', new THREE.BufferAttribute(this.hn, 3));
    hg.setAttribute('aMacro', new THREE.BufferAttribute(new Float32Array(18 * 4), 4)); hg.setAttribute('aInfo', new THREE.BufferAttribute(new Float32Array(18 * 4).fill(1), 4)); hg.setAttribute('aT', new THREE.BufferAttribute(new Float32Array(18).fill(1e9), 1));
    const hi = []; for (const [a, b] of [[0, 1], [1, 2]]) for (let j = 0; j < RV; j++) { const q = (j + 1) % RV; hi.push(a * RV + j, b * RV + j, a * RV + q, a * RV + q, b * RV + j, b * RV + q); }
    hg.setIndex(hi); hg.boundingSphere = sph; this.head = new THREE.Mesh(hg, material); this.head.frustumCulled = false; this.head.visible = false; this.group.add(this.head);
    this.lastBead = null;
  }
  listOf(p, i) { if (p.type === T.SUPPORT) return 2; const E = this.R.E, a = E[min(i, p.e - 1)], b = E[max(p.s, i - 1)]; return a || b ? 0 : 1; }

  // cross-section at a point given live state; returns {w,h,cy,ridge,dx}
  // which of the last few layers had nothing under them here
  sagRows(k) { const N = this.sg.need, out = []; for (let j = 0; j < 9 && k - j > 0; j++) if (N[k - j]) out.push([N[k - j], (1 - j / 9) ** 2]); return out.length ? out : null; }
  sagBead(rows, x, y, i, p, st, o) {
    if (st.fell && x * st.fell.x + y * st.fell.y < st.fell.c - 3) return; // the rest of the support is still standing
    const { x0, y0, nx, ny, G } = this.sg, H = (a, b) => { const c = Math.round((a - (p.ox || 0) - x0) / G), d = Math.round((b - (p.oy || 0) - y0) / G); if (c < 0 || d < 0 || c >= nx || d >= ny) return 0; const q = d * nx + c; let m = 0; for (const [n, w] of rows) if (n[q] && w > m) m = w; return m; };
    const s = (H(x, y) + H(x + 1, y) + H(x - 1, y) + H(x, y + 1) + H(x, y - 1)) / 5 * (st.droop || 1); if (s < .02) return; const f = p.id * 1.7, a = Math.sin(i * .19 + f), b = Math.sin(i * .083 + f * 2.3), deep = h1(p.id * 3 + 1) > .45 ? 8.5 * max(0, b) ** 3 : 0;
    o.top = max(o.h, o.top - s * (1.1 + 1.5 * a * a + deep)); o.dx += s * (a * .5 + b * .9); o.w = o.w * (1 - .15 * s); o.h = min(.42, o.h * (1 + s));
  }
  bead(i, p, L, st, o) {
    o.tx = o.ty = 0; const R = this.R, w0 = R.W[i], h0 = L.h, z1 = L.z; let w = w0, h = h0, top = z1, ridge = 0, dx = 0, sag = 0;
    if (p.k === 0) {
      const gap = max(0.05, h0 + st.dz), area = w0 * h0, dia = sqrt(area * 4 / PI);
      h = min(gap, dia); w = min(area / h, w0 * 1.55); top = h;
      if (gap < h0) ridge = min(0.16, (h0 - gap) * 0.85) * (0.8 + 0.14 * noise1(i * 1.7));
      if (gap > dia * 0.92) dx = (gap - dia * 0.92) * 2.2 * noise1(i * 0.83 + p.id * 9);
    } else if (p.k < 4 && st.dz0) { w *= 1 + max(0, -st.dz0) * [0, 1.1, 0.5, 0.2][p.k]; }
    if (st.pristine) { o.w = w0 * 1.0; o.h = h0 * 1.02; o.top = z1; o.ridge = 0; o.dx = 0; return o; }
    let fl = st.flow; if (st.gap) fl *= noise1((R.X[i] + R.Y[i] * 1.3) * .55 + p.k * 5.3) < st.gap * 2 - 1 ? .02 : 1;
    if (st.cold > 0) fl *= 1 - st.cold * (0.22 + 0.30 * max(0, noise1(i * 0.31 + p.k * 3.1)));
    w *= fl; if (fl < 0.75) h *= 0.6 + 0.4 * fl / 0.75;
    w *= 1 + 0.022 * noise1(i * 0.7 + p.k * 11.3) * st.wobble;
    if (st.soft) { const a = noise1(i * .11 + p.k * .7), b = noise1(i * .037 + p.id * .31); w *= 1 + st.soft * (.12 + .2 * a); dx += st.soft * (.2 * a + .34 * b); top -= st.soft * .06 * (1 + a); } // no cooling: it slumps before it sets
    if (st.line) { w *= .34; h *= .72; } // cold restart after a pause: a thin, sunken layer
    const ov = R.O[i];
    if (ov > 0.30 && p.type !== T.SUPPORT) {
      const q = min(1, (ov - 0.30) / 0.5), n = 0.5 + 0.5 * noise1(i * 0.9 + p.k * 5.7);
      sag = q * (0.10 + 0.30 * n) * (1 + st.hot); if (ov > 1.3) sag += min(.5, (ov - 1.3) * 0.12) * (0.35 + n);
      w = w * (1 - 0.18 * q); h = max(h, min(0.36, h * (1 + 0.5 * q)));
    }
    if (st.cool) sag *= 1 - st.cool; if (st.hot > 0) w *= 1 + 0.05 * st.hot * noise1(i * 0.23 + p.k);
    o.w = w; o.h = h * 1.03; o.top = max(h * 0.5, top - sag); o.ridge = ridge; o.dx = dx;
    if ((st.scar || st.pillow) && p.type === T.SOLID && R.E[i] === 1 && p.k > 4) this.roof(i, p, st, o); return o;
  }
  // a roof shows what is under it: bumps dragged off crossing infill lines, or skin sunk between lines too far apart
  roof(i, p, st, o) {
    const W = this.R.web, r = Math.SQRT1_2, a = this.R.X[i] - W.x - (p.ox || 0), b = this.R.Y[i] - W.y - (p.oy || 0), s = W.sp, u = (r * (b - a) - s * .37) / s, v = (r * (a + b) - s * .37) / s, fu = u - Math.round(u), fv = v - Math.round(v), du = fu * s, dv = fv * s;
    if (st.scar) {
      const lu = Math.exp(-du * du * 1.5), lv = Math.exp(-dv * dv * 1.5), g = 2.6 * min(1, s / 5.5), cell = .35 + .65 * h1(Math.round(u) * 7.3 + Math.round(v) * 3.1), k = st.scar * cell, x = Math.exp(-(du * du + dv * dv) * .55);
      o.top += k * (.05 * (lu + lv) + .13 * x); o.dx += k * x * .26 * noise1(i * .9 + p.id); if (x > .2 && h1(i * 1.7 + p.id) < .7 * k * min(1, s / 5.5)) { o.w *= .55; o.top -= .10; }
      o.tx += k * r * (-du * lu + dv * lv) * g; o.ty += k * r * (du * lu + dv * lv) * g;
    }
    if (st.pillow) { const m = Math.cos(PI * fu) * Math.cos(PI * fv), q = st.pillow * (1 - m) ; o.top -= q * .3; o.w *= 1 - .22 * q * h1(i * 2.3 + p.id); o.tx += st.pillow * r * (-fu + fv) * 1.1; o.ty += st.pillow * r * (fu + fv) * 1.1; }
  }
  writeRing(P, N, v, x, y, top, w, h, sx, sy, m, ridge, scale, nScale, ends) {
    // sx,sy: unit side vector in plate space, m: miter scale
    const hw = w * 0.5 * m * scale, r = min(h * 0.5, w * 0.5), fl = max(0.02, hw - r * 0.72 * scale), hh = h * 0.5 * (0.35 + 0.65 * scale), c = top - h * 0.5;
    const put = (k, a, b, na, nb) => {
      const q = (v + k) * 3; P[q] = x + sx * a; P[q + 1] = c + b; P[q + 2] = -(y + sy * a);
      const u = (v + k) * nScale; let nx = sx * na + ends[0] * 0.8, ny = nb, nz = -(sy * na + ends[1] * 0.8); const l = 1 / hypot(nx, ny, nz); const s = nScale === 4 ? 127 : 1;
      N[u] = nx * l * s; N[u + 1] = ny * l * s; N[u + 2] = nz * l * s;
    };
    put(0, -fl, hh + ridge, -0.42, 0.907); put(1, fl, hh + ridge, 0.42, 0.907); put(2, hw, 0, 1, 0.0); put(3, fl, -hh, 0.42, -0.907); put(4, -fl, -hh, -0.42, -0.907); put(5, -hw, 0, -1, 0.0);
  }
  // write geometry for every point up to and including index iEnd
  deposit(iEnd, st) {
    const { R } = this, { X, Y, NX, NY, NZ, paths, layers } = R, o = {}; const Z2 = [0, 0];
    iEnd = min(iEnd, R.n - 1);
    while (this.nextPath < paths.length) {
      const p = paths[this.nextPath], L = layers[p.k];
      if (this.nextPt < p.s) this.nextPt = p.s;
      if (this.nextPt > iEnd) break;
      const lim = min(iEnd, p.e - 1);
      // per layer placement noise: what makes real walls catch light unevenly
      this.sg = st.fell ? R.sagN : R.sag; const sg = (st.droop || st.fell) && this.sg && p.type !== T.SUPPORT ? this.sagRows(p.k) : null; const jx = st.pristine ? 0 : noise1(p.k * 1.37) * 0.013 * st.wobble + st.shiftX, jy = st.pristine ? 0 : noise1(p.k * 1.91 + 40) * 0.013 * st.wobble + st.shiftY;
      for (let i = this.nextPt; i <= lim; i++) {
        let ax, ay, bx, by; const f = i === p.s, l = i === p.e - 1;
        if (f && p.closed) { ax = X[p.e - 1] - X[p.e - 2]; ay = Y[p.e - 1] - Y[p.e - 2]; } else if (!f) { ax = X[i] - X[i - 1]; ay = Y[i] - Y[i - 1]; }
        if (l && p.closed) { bx = X[p.s + 1] - X[p.s]; by = Y[p.s + 1] - Y[p.s]; } else if (!l) { bx = X[i + 1] - X[i]; by = Y[i + 1] - Y[i]; }
        if (ax === undefined) { ax = bx; ay = by; } if (bx === undefined) { bx = ax; by = ay; }
        const la = hypot(ax, ay) || 1, lb = hypot(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb;
        let tx = ax + bx, ty = ay + by, tl = hypot(tx, ty), m = 1; const c = ax * bx + ay * by;
        if (this.sharp[i]) { tx = ax; ty = ay; } else { tx /= tl; ty /= tl; m = min(1.42, 1 / sqrt(max(0.3, (1 + c) / 2))); }
        const sx = -ty, sy = tx;
        this.mute = st.fell && p.type === T.SUPPORT && X[i] * st.fell.x + Y[i] * st.fell.y > st.fell.c; this.bead(i, p, L, st, o); if (sg) this.sagBead(sg, X[i], Y[i], i, p, st, o);
        const x = X[i] + jx + sx * o.dx, y = Y[i] + jy + sy * o.dx, rj = 118 + noise1(p.k * 2.3) * 110;
        const nMac = R.E[i] === 1 && p.type === T.OUTER ? [NX[i], NZ[i], -NY[i]] : o.tx || o.ty ? (l => [o.tx / l, 1 / l, -o.ty / l])(hypot(o.tx, 1, o.ty)) : [0, R.E[i] === 2 ? -1 : 1, 0];
        const info = (v, ex) => { for (let k = 0; k < RV; k++) { const q = (v + k) * 4; this.mac[q] = nMac[0] * 127; this.mac[q + 1] = nMac[1] * 127; this.mac[q + 2] = nMac[2] * 127; this.mac[q + 3] = (nMac[1] ? FLATV : WALLV)[k]; this.inf[q] = p.type; this.inf[q + 1] = R.E[i] > 2 ? R.E[i] : ex ? 255 : 0; this.inf[q + 2] = rj; this.inf[q + 3] = st.lock ?? (p.tool || 0); this.tt[v + k] = R.tm[i] / 1; } };
        const ex = this.listOf(p, i) !== 1;
        if (f) { const v = this.ring++ * RV; this.writeRing(this.pos, this.nor, v, x - ax * o.w * 0.32, y - ay * o.w * 0.32, o.top, o.w, o.h, sx, sy, 1, o.ridge * 0.5, 0.52, 4, [-ax, -ay]); info(v, ex); }
        const v = this.ring++ * RV; this.writeRing(this.pos, this.nor, v, x, y, o.top, o.w, o.h, sx, sy, m, o.ridge, 1, 4, Z2); info(v, ex);
        const li = this.lists[this.listOf(p, i)];
        this.quads(li, v - RV, v);
        if (l) { const e = this.ring++ * RV; this.writeRing(this.pos, this.nor, e, x + bx * o.w * 0.32, y + by * o.w * 0.32, o.top, o.w, o.h, sx, sy, 1, o.ridge * 0.5, 0.52, 4, [bx, by]); info(e, ex); this.quads(li, v, e); }
        if (this.sharp[i]) {
          const e = this.ring++ * RV; this.writeRing(this.pos, this.nor, e, x + ax * o.w * .32, y + ay * o.w * .32, o.top, o.w, o.h, sx, sy, 1, o.ridge * .5, .52, 4, [ax, ay]); info(e, ex); this.quads(li, v, e);
          const g = this.ring++ * RV, h = this.ring++ * RV; this.writeRing(this.pos, this.nor, g, x - bx * o.w * .32, y - by * o.w * .32, o.top, o.w, o.h, -by, bx, 1, o.ridge * .5, .52, 4, [-bx, -by]); info(g, ex);
          this.writeRing(this.pos, this.nor, h, x, y, o.top, o.w, o.h, -by, bx, 1, o.ridge, 1, 4, Z2); info(h, ex); this.quads(li, g, h);
        }
        for (const q of this.lists) q.pre[i + 1] = q.n;
        if (p.closed && l) { }
      }
      this.nextPt = lim + 1;
      if (lim === p.e - 1) this.nextPath++; else break;
    }
    const v1 = this.ring * RV, v0 = this.upTo || 0;
    if (v1 > v0) {
      for (const k in this.A) { const a = this.A[k]; a.addUpdateRange(v0 * a.itemSize, (v1 - v0) * a.itemSize); a.needsUpdate = true; }
      for (const q of this.lists) { const s = q.up || 0; if (q.n > s) { q.ia.addUpdateRange(s, q.n - s); q.ia.needsUpdate = true; } q.up = q.n; }
      this.upTo = v1;
    }
  }
  quads(L, a, b) {
    if (this.mute) return; // nothing left standing to print it on
    const I = L.idx; let n = L.n;
    for (let j = 0; j < RV; j++) { const q = (j + 1) % RV; I[n++] = a + j; I[n++] = b + j; I[n++] = a + q; I[n++] = a + q; I[n++] = b + j; I[n++] = b + q; }
    L.n = n;
  }
  // show everything up to point i (finished segments), with only recent infill
  reveal(i, layer, all = false) {
    const R = this.R; i = min(i + 1, this.nextPt); const [s, n, p] = this.lists;
    s.mesh.geometry.setDrawRange(0, s.pre[i]);
    const k0 = max(0, layer - 34), i0 = R.paths[R.layers[k0].s].s; const a = all ? 0 : n.pre[i0];
    n.mesh.geometry.setDrawRange(a, max(0, n.pre[i] - a)); p.mesh.geometry.setDrawRange(0, p.pre[i]);
    n.mesh.visible = n.pre[i] > a; p.mesh.visible = p.pre[i] > 0; this.U.uTopY.value = R.layers[layer].z;
  }
  setHead(loc, st) {
    const R = this.R, p = R.paths[loc.path]; const h = this.head;
    if (loc.travel || !p || loc.frac <= 0.001) { h.visible = false; return; }
    const o = {}, L = R.layers[p.k]; this.bead(loc.i, p, L, st, o);
    const j = loc.i + 1; let dx = R.X[j] - R.X[loc.i], dy = R.Y[j] - R.Y[loc.i]; const l = hypot(dx, dy) || 1; dx /= l; dy /= l;
    const ax = R.X[loc.i] + st.shiftX, ay = R.Y[loc.i] + st.shiftY;
    this.writeRing(this.hp, this.hn, 0, ax, ay, o.top, o.w, o.h, -dy, dx, 1, o.ridge, 1, 3, [0, 0]);
    this.writeRing(this.hp, this.hn, RV, loc.x + st.shiftX, loc.y + st.shiftY, o.top, o.w, o.h, -dy, dx, 1, o.ridge, 1, 3, [0, 0]);
    this.writeRing(this.hp, this.hn, 2 * RV, loc.x + st.shiftX + dx * o.w * .3, loc.y + st.shiftY + dy * o.w * .3, o.top, o.w, o.h, -dy, dx, 1, 0, .5, 3, [dx, dy]);
    const g = h.geometry; g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
    const mc = g.attributes.aMacro.array; for (let k = 0; k < 18; k++) { mc[k * 4 + 1] = 1; mc[k * 4 + 3] = [.72, .72, 0, -.72, -.72, 0][k % 6]; } const ia = g.attributes.aInfo; for (let k = 0; k < 18; k++) ia.array[k * 4 + 3] = (st.lock ?? (p.tool || 0)) / 255; ia.needsUpdate = true; g.attributes.aMacro.needsUpdate = true;
    h.visible = true;
  }
  dispose() { for (const l of this.lists) l.mesh.geometry.dispose(); this.head.geometry.dispose(); this.group.removeFromParent(); }
}

// hair-thin ooze strings left behind by travel moves
export class Strings {
  constructor(max_ = 1600, segs = 7) {
    this.max = max_; this.S = segs; this.n = 0;
    const nv = max_ * (segs + 1) * 2; this.p = new Float32Array(nv * 3); this.d = new Float32Array(nv * 4); this.o = new Float32Array(nv);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('dir', new THREE.BufferAttribute(this.d, 4)); g.setAttribute('ord', new THREE.BufferAttribute(this.o, 1));
    const ix = new Uint32Array(max_ * segs * 6); let q = 0; for (let s = 0; s < max_; s++) for (let i = 0; i < segs; i++) { const a = (s * (segs + 1) + i) * 2; ix[q++] = a; ix[q++] = a + 1; ix[q++] = a + 2; ix[q++] = a + 1; ix[q++] = a + 3; ix[q++] = a + 2; }
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 300);
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uCol: { value: new THREE.Color() }, uRes: { value: 900 }, uMelt: { value: new THREE.Vector4(0, -999, 0, 0) }, uLit: { value: 1 }, ...islU() },
      vertexShader: ISL_GLSL + `attribute vec4 dir; attribute float ord; varying float vA; varying float vS; uniform float uRes;
        void main(){ vec4 mv = modelViewMatrix*vec4(islPos(position),1.); vec3 d = normalize((modelViewMatrix*vec4(dir.xyz,0.)).xyz); vec3 s = normalize(cross(d, normalize(-mv.xyz)));
        float px = -mv.z * 2. / (projectionMatrix[1][1]*uRes); float r = .035 * ord; float w = max(r, px*.75); vA = min(1., r/w*1.6); vS = dir.w; mv.xyz += s*w*dir.w; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `uniform vec3 uCol; uniform float uLit; varying float vA; varying float vS; void main(){ float e = 1.-vS*vS; if(vA<.004) discard; gl_FragColor = vec4(uCol*(.55+.6*e)*uLit + .10*e*uLit, vA*(.35+.65*e)); }`,
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.items = []; g.setDrawRange(0, 0); this.mesh.renderOrder = 3;
  }
  add(a, b, thick = 1) {
    if (this.n >= this.max) return; const S = this.S, s = this.n++, len = a.distanceTo(b), sag = len * (0.03 + 0.10 * rnd()), brk = rnd() < 0.3 ? 0.35 + 0.4 * rnd() : 1;
    const pt = i => { const t = i / S * brk; return [a.x + (b.x - a.x) * t + (rnd() - .5) * .05, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t) * (brk < 1 ? 1.8 : 1), a.z + (b.z - a.z) * t + (rnd() - .5) * .05]; };
    const P = []; for (let i = 0; i <= S; i++) P.push(pt(i));
    for (let i = 0; i <= S; i++) { const A = P[max(0, i - 1)], B = P[min(S, i + 1)]; for (let k = 0; k < 2; k++) { const v = (s * (S + 1) + i) * 2 + k; this.p.set(P[i], v * 3); this.d.set([B[0] - A[0], B[1] - A[1], B[2] - A[2], k ? 1 : -1], v * 4); this.o[v] = thick * (0.6 + 0.8 * rnd()) * (i === 0 || i === S ? 1.8 : 0.8); } }
    this.items.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, live: true });
    const v0 = s * (S + 1) * 2, c = (S + 1) * 2, G = this.mesh.geometry.attributes;
    for (const [k, z] of [['position', 3], ['dir', 4], ['ord', 1]]) { G[k].addUpdateRange(v0 * z, c * z); G[k].needsUpdate = true; }
    this.mesh.geometry.setDrawRange(0, this.n * S * 6);
  }
  // hot air: remove strings near a point, returns how many went
  melt(p, r) {
    let c = 0; const S = this.S;
    this.items.forEach((q, s) => { if (q.live && hypot(q.x - p.x, q.y - p.y, q.z - p.z) < r) { q.live = false; c++; const v0 = s * (S + 1) * 2; this.o.fill(0, v0, v0 + (S + 1) * 2); const o = this.mesh.geometry.attributes.ord; o.addUpdateRange(v0, (S + 1) * 2); o.needsUpdate = true; } });
    return c;
  }
  get live() { let c = 0; for (const q of this.items) if (q.live) c++; return c; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.removeFromParent(); }
}

// loose filament with verlet dynamics: spaghetti
export class Noodle {
  constructor(mat, r = 0.24, cap = 5200) {
    this.r = r; this.cap = cap; this.n = 0; this.act = 0; const K = 6; this.K = K;
    this.P = new Float32Array(cap * 3); this.Q = new Float32Array(cap * 3);
    this.vp = new Float32Array(cap * K * 3); this.vn = new Float32Array(cap * K * 3);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.vp, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.vn, 3));
    const ix = new Uint32Array((cap - 1) * K * 6); let q = 0; for (let i = 0; i < cap - 1; i++) for (let j = 0; j < K; j++) { const a = i * K + j, b = i * K + (j + 1) % K; ix[q++] = a; ix[q++] = a + K; ix[q++] = b; ix[q++] = b; ix[q++] = a + K; ix[q++] = b + K; }
    g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 300); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.L = 0.9; this.ph = 0;
    this.cell = new Map();
  }
  // extrude len mm at nozzle position (local space), ground(x,z) gives a floor height
  step(noz, len, ground, dt = 1 / 60) {
    const { P, Q, L } = this; this.acc = (this.acc || 0) + len;
    while (this.acc > L && this.n < this.cap - 2) {
      this.acc -= L; this.ph += 0.34; const c = 1.7 + 1.5 * noise1(this.n * 0.03); const i = this.n++;
      const x = noz.x + cos(this.ph) * c, y = noz.y - 0.2, z = noz.z + sin(this.ph) * c;
      P.set([x, y, z], i * 3); Q.set([x + (rnd() - .5) * .1, y + 0.1, z + (rnd() - .5) * .1], i * 3);
    }
    const a0 = max(0, this.n - 170), r = this.r;
    for (let i = a0; i < this.n; i++) { const q = i * 3; for (let k = 0; k < 3; k++) { const v = (P[q + k] - Q[q + k]) * 0.90; Q[q + k] = P[q + k]; P[q + k] += max(-0.8, min(0.8, v)) - (k === 1 ? 0.045 : 0); } }
    for (let it = 0; it < 5; it++) {
      for (let i = a0; i < this.n - 1; i++) { this.con(i, i + 1, L, 1); if (i < this.n - 2) this.con(i, i + 2, L * (1.62 + .3 * noise1(i * .11)), 0.25); }
      for (let i = a0; i < this.n; i++) { const q = i * 3, g = ground(P[q], P[q + 2]) + this.pile(i, P[q], P[q + 2]) + r; if (P[q + 1] < g) { P[q + 1] = g; Q[q] += (P[q] - Q[q]) * .6; Q[q + 2] += (P[q + 2] - Q[q + 2]) * .6; } }
      if (this.n) { const q = (this.n - 1) * 3; P[q] = noz.x; P[q + 1] = noz.y - .1; P[q + 2] = noz.z; }
    }
    // frozen nodes join the pile height map
    for (let i = this.frozen || 0; i < a0; i++) { const q = i * 3, k = this.key(P[q], P[q + 2]); this.cell.set(k, max(this.cell.get(k) || 0, P[q + 1] - ground(P[q], P[q + 2]))); } this.frozen = a0;
    this.build(max(0, a0 - 1));
  }
  key(x, z) { return Math.round(x / 1.1) * 4096 + Math.round(z / 1.1); }
  pile(i, x, z) { return (this.cell.get(this.key(x, z)) || 0) * 0.985; }
  con(i, j, L, k) { const P = this.P, a = i * 3, b = j * 3; const dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], dz = P[b + 2] - P[a + 2], d = hypot(dx, dy, dz) || 1e-4, s = (d - L) / d * .5 * k; P[a] += dx * s; P[a + 1] += dy * s; P[a + 2] += dz * s; P[b] -= dx * s; P[b + 1] -= dy * s; P[b + 2] -= dz * s; }
  build(from) {
    const { P, K, r, vp, vn, n } = this; if (n < 3) return; let ux = 0, uy = 1, uz = 0;
    for (let i = from; i < n; i++) {
      const a = max(0, i - 1) * 3, b = min(n - 1, i + 1) * 3, c = i * 3; let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2]; const l = hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let d = ux * tx + uy * ty + uz * tz; ux -= d * tx; uy -= d * ty; uz -= d * tz; let m = hypot(ux, uy, uz); if (m < .05) { ux = tz; uy = tx; uz = ty; d = ux * tx + uy * ty + uz * tz; ux -= d * tx; uy -= d * ty; uz -= d * tz; m = hypot(ux, uy, uz); } ux /= m; uy /= m; uz /= m;
      const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux;
      for (let j = 0; j < K; j++) { const t = j / K * 2 * PI, cc = cos(t), s = sin(t), q = (i * K + j) * 3; const nx = ux * cc + wx * s, ny = uy * cc + wy * s, nz = uz * cc + wz * s; vn[q] = nx; vn[q + 1] = ny; vn[q + 2] = nz; vp[q] = P[c] + nx * r; vp[q + 1] = P[c + 1] + ny * r; vp[q + 2] = P[c + 2] + nz * r; }
    }
    const G = this.mesh.geometry.attributes; for (const k of ['position', 'normal']) { G[k].addUpdateRange(from * K * 3, (n - from) * K * 3); G[k].needsUpdate = true; }
    this.mesh.geometry.setDrawRange(0, (n - 1) * K * 6);
  }
  dispose() { this.mesh.geometry.dispose(); this.mesh.removeFromParent(); }
}
