// The machine: an i3-style bed slinger, modeled in millimeters from real
// hardware sizes (NEMA17s, 8 mm rods, T8 lead screws, 3030 extrusion, GT2 belt).
import * as THREE from 'three';
import { SPOOLGL, spoolUniforms, spoolFx, strandColor } from './filament.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
import { Kit, material, hookNormalMatrix, PLATEGL } from './core.js';
import { canvasTex } from './textures.js';

const { PI, sin, cos, max, min, abs, hypot, round, floor } = Math;
export const BED_Y = 88, ROD_Z = -16;
// a material of the shared set in another color, keeping its shader
export const tint = (M, name, hex, o) => { const b = M[name], m = b.clone(); m.onBeforeCompile = b.onBeforeCompile; m.customProgramCacheKey = b.customProgramCacheKey; m.userData = { ...b.userData }; m.color.set(hex); return Object.assign(m, o); };
export const PIN_UP = 4.2, PIN_DOWN = -2.6; // probe tip against the nozzle tip, tucked away and dropped
export const rbox = (w, h, d, r = 2, s = 3) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const cyl = (r, h, n = 24, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n, h > 60 ? Math.ceil(h / 9) : 1);
export const tube = (pts, r, seg = 40, rad = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rad);
// cylinder with small bevels so edges catch the light
export const bcyl = (r, h, b = 0.6, n = 28) => new THREE.LatheGeometry([[0, -h / 2], [r - b, -h / 2], [r - b * .3, -h / 2 + b * .3], [r, -h / 2 + b], [r, h / 2 - b], [r - b * .3, h / 2 - b * .3], [r - b, h / 2], [0, h / 2]].map(p => new THREE.Vector2(...p)), n);
export const ring = (ro, ri, h, n = 32, b = .4) => new THREE.LatheGeometry([[ri, -h / 2 + b], [ri + b, -h / 2], [ro - b, -h / 2], [ro, -h / 2 + b], [ro, h / 2 - b], [ro - b, h / 2], [ri + b, h / 2], [ri, h / 2 - b], [ri, -h / 2 + b]].map(p => new THREE.Vector2(...p)), n);
export function shapeGeo(outline, holes, d, bevel = .6, seg = 6) {
  const s = new THREE.Shape(); outline(s); for (const h of holes) { const p = new THREE.Path(); h(p); s.holes.push(p); }
  const g = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: seg }); g.translate(0, 0, -d / 2 + bevel); return g;
}
export const rrect = (x0, y0, x1, y1, r) => p => { p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.quadraticCurveTo(x1, y0, x1, y0 + r); p.lineTo(x1, y1 - r); p.quadraticCurveTo(x1, y1, x1 - r, y1); p.lineTo(x0 + r, y1); p.quadraticCurveTo(x0, y1, x0, y1 - r); p.lineTo(x0, y0 + r); p.quadraticCurveTo(x0, y0, x0 + r, y0); };
export const circ = (x, y, r) => p => p.absarc(x, y, r, 0, PI * 2, true);
export const poly = v => p => { v.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); };

// button head / socket cap screws with a real hex recess
const DIRS = { x: [0, 0, -PI / 2], '-x': [0, 0, PI / 2], y: [0, 0, 0], '-y': [PI, 0, 0], z: [PI / 2, 0, 0], '-z': [-PI / 2, 0, 0] };
export function screw(k, x, y, z, dir = 'z', r = 2.75, mat = 'screw') {
  const h = r * .95, hr = r * .52;
  const head = new THREE.LatheGeometry([[hr * 1.12, h * .98], [r * .80, h], [r * .97, h * .80], [r, h * .55], [r, 0]].map(p => new THREE.Vector2(...p)), 20);
  const wall = new THREE.CylinderGeometry(hr * 1.14, hr * 1.14, h * .75, 6, 1, true); wall.scale(-1, 1, 1); wall.translate(0, h * .6, 0);
  const floor = new THREE.CircleGeometry(hr * 1.2, 6); floor.rotateX(-PI / 2); floor.translate(0, h * .24, 0);
  const e = DIRS[dir]; k.add(head, mat, x, y, z, ...e); k.add(wall, 'dark', x, y, z, ...e); k.add(floor, 'dark', x, y, z, ...e);
}
export function nema(k, x, y, z, ax = 'y', len = 38, shaft = 14) {
  const e = DIRS[ax], m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...e)), new THREE.Vector3(1, 1, 1));
  const t = (g, mt, px, py, pz) => k.add(g, mt, m.clone().multiply(new THREE.Matrix4().makeTranslation(px, py, pz)));
  const oct = c => poly([[-21 + c, -21], [21 - c, -21], [21, -21 + c], [21, 21 - c], [21 - c, 21], [-21 + c, 21], [-21, 21 - c], [-21, -21 + c]]);
  const ex = (c, d) => { const g = shapeGeo(oct(c), [], d, .5); g.rotateX(PI / 2); return g; };
  t(ex(4.5, 9), 'alu', 0, -4.5, 0); t(ex(5.5, len - 18), 'motor', 0, -len / 2, 0); t(ex(4.5, 9), 'alu', 0, -len + 4.5, 0);
  t(bcyl(11, 2, .4), 'alu', 0, 1, 0); t(cyl(2.5, shaft, 16), 'steel', 0, shaft / 2, 0);
}
function extrusion(len) { // 3030 slot profile
  const a = 15, s = 4, d = 6, q = 1.2; const v = [];
  const side = [[-a + q, -a], [-s, -a], [-s, -a + 2], [-7.5, -a + 2], [-7.5, -a + 4], [-4, -a + d + 2], [4, -a + d + 2], [7.5, -a + 4], [7.5, -a + 2], [s, -a + 2], [s, -a], [a - q, -a]];
  for (let i = 0; i < 4; i++) { const c = cos(i * PI / 2), n = sin(i * PI / 2); for (const p of side) v.push([p[0] * c - p[1] * n, p[0] * n + p[1] * c]); }
  return shapeGeo(poly(v), [circ(0, 0, 3.4)], len, .25, 10);
}

export function makeMaterials(T, q) {
  const lit = o => material(o);
  const M = {
    powder: lit({ color: 0x1b1c1e, roughness: .60, metalness: 0, grain: .95, grainScale: .85 }),
    coat: lit({ color: 0x202224, roughness: .56, grain: .22, grainScale: 1.1 }),
    anod: lit({ color: 0x1d1e20, roughness: .40, metalness: .55, smudge: .12 }),
    petg: lit({ color: 0x07635f, roughness: .46, layers: .25 }),
    blackp: lit({ color: 0x1a1a1b, roughness: .50, layers: .25 }),
    chrome: lit({ color: 0xd4d7da, roughness: .11, metalness: 1, smudge: .05 }),
    steel: lit({ color: 0xb9bcc0, roughness: .30, metalness: 1 }),
    screw: lit({ color: 0xa9adb2, roughness: .34, metalness: 1 }),
    alu: lit({ color: 0xc3c6c9, roughness: .42, metalness: 1, smudge: .1 }),
    brass: lit({ color: 0xc79a3e, roughness: .30, metalness: 1, smudge: .15 }),
    motor: lit({ color: 0x141516, roughness: .46, metalness: .2 }),
    gold: lit({ color: 0xc9992f, roughness: .34, metalness: .9 }), shell: lit({ color: 0x34373a, roughness: .46, metalness: .35, smudge: .1 }), shellW: lit({ color: 0xd9dad6, roughness: .42, smudge: .08 }), inside: lit({ color: 0x141618, roughness: .74 }), yel: lit({ color: 0xe6ab08, roughness: .48 }), carbon: (() => { const m = lit({ color: 0x17181b, roughness: .30, clearcoat: .8, clearcoatRoughness: .15 }); m.userData = { ...m.userData, key: 'cf', fcol: 'float cfa=atan(vObN.y,vObN.z)*1.9; float cfx=step(.5,fract((vObj.x+cfa*2.)*.24)); float cfy=step(.5,fract((vObj.x-cfa*2.)*.24)); diffuseColor.rgb*=.7+1.5*abs(cfx-cfy)*(1.-smoothstep(.5,2.,length(fwidth(vObj))));' }; return m; })(),
    dark: lit({ color: 0x08080a, roughness: .7 }),
    black: lit({ color: 0x131415, roughness: .48 }),
    rubber: lit({ color: 0x101011, roughness: .88 }),
    sock: lit({ color: 0x2d5f86, roughness: .72 }),
    fr4: lit({ color: 0xb8ab5e, roughness: .55 }),
    pcb: lit({ color: 0x15171a, roughness: .5 }),
    white: lit({ color: 0xd9d7d0, roughness: .55 }),
    red: lit({ color: 0xa81f18, roughness: .5 }),
    yellow: lit({ color: 0xe0a21a, roughness: .5 }),
    orange: lit({ color: 0xe2571a, roughness: .5 }),
    thread: lit({ color: 0xa9acb0, roughness: .33, metalness: 1 }),
    braid: lit({ color: 0x0d0d0f, roughness: .82, grain: 1.6, grainScale: 1.5 }),
    glassScreen: new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: .12, clearcoat: 1, clearcoatRoughness: .08 }),
  };
  // trapezoid lead screw thread, shaded in the normal and scrolled by rotation
  M.thread.userData = { ...M.thread.userData, key: 'thr', uniforms: { uRot: { value: 0 } }, fpars: 'uniform float uRot;', fcol: '' };
  const th = M.thread, base = th.onBeforeCompile;
  th.onBeforeCompile = s => { base(s); s.fragmentShader = s.fragmentShader.replace('float opx = length(fwidth(vObj));', `float opx = length(fwidth(vObj)); { float an=atan(vObN.z,vObN.x); float u=vObj.y/2.0-an/6.2831853*4.+uRot; float fu=fract(u); float fd=1.-smoothstep(.5,1.5,opx); float sl=(smoothstep(.10,.26,fu)-smoothstep(.36,.52,fu))-(smoothstep(.60,.76,fu)-smoothstep(.86,1.,fu)); normal=normalize(normal+normalMatrixF*vec3(0.,1.,0.)*sl*.85*fd); float dp=smoothstep(.45,.62,fu)*smoothstep(1.,.9,fu); diffuseColor.rgb*=mix(.75,1.-.62*dp,fd); roughnessFactor+=.12*(1.-fd); }`); };
  return M;
}

// what is printed on a bought plate: its own name, the small print, and no grid on the patterned ones
const PRINT = { sheet: ['EAST3D', 'PEI SHEET   EXTRA GRIP   DO NOT USE ACETONE'], carbon: ['CARBON FIBER', '      SMOOTH PEI   PATTERN SIDE UP', 1], holo: ['HOLOGRAPHIC', '      KEEP CLEAN   NO GLUE', 1] };
const CO = new Float64Array(200), PT = new Float64Array(9); // working space for bending tubes
export class Printer {
  constructor(renderer, M, tex, q) {
    this.M = M; this.root = new THREE.Group(); this.bed = new THREE.Group(); this.gantry = new THREE.Group(); this.car = new THREE.Group(); this.spool = new THREE.Group();
    this.root.add(this.bed, this.gantry, this.spool); this.gantry.add(this.car); this.pos = { x: 0, y: 0, z: 40 };
    this.spots = {}; this.leds = []; this.tools = 1; this.active = 0; this.glow = new THREE.Color(1, 1, 1); this.assemble(tex); this.set(0, 0, 40);
  }
  assemble(tex) {
    this.frame(); this.makeBed(tex); this.makeGantry(); this.carriage(); this.spoolHolder(); this.lcd(); this.dynamic(); this.slots = [this.spoolObj];
    this.mount = { touch: [this.root, 236, 300, -40, -.35], jet: [this.car, 30, 60, 6], claw: [this.car, 6, 108, 25], bar: [this.root, 0, 392, -50, 250], halo: [this.lcdG, 0, 4.6, 36.8, 130] };
  }
  // ---- what the game needs to know about any machine
  get SW() { return 250; } get SD() { return 232; } // steel sheet, width and depth
  surf() { return BED_Y; }
  plateZ() { return this.pos.y; }
  tip(v) { return v.set(this.pos.x, BED_Y + this.pos.z, 0); }
  views() { return { menu: { x: 20, y: 158, z: 10, d: 700, a: -.50, p: .16, f: 30 }, board: { x: 40, y: 200, z: 0, d: 880, a: -.36, p: .17, f: 30 }, wipe: { x: 0, y: 95, z: 74, d: 520, a: -.12, p: .72, f: 30 }, heat: { x: -20, y: 118, z: 40, d: 470, a: -.35, p: .24, f: 30 } }; }
  wide(h, lapse) { return { x: 0, y: BED_Y + 26 + h * .3, z: lapse ? 86 : 30, d: 330 + h * 2.2, a: -.42, p: .20, f: 30 }; }
  popPose(e, v) { return v.set(0, 62 * e, 44 * e); }
  popView(h) { return { x: 0, y: BED_Y + 62, z: 130, d: 480 + h, a: -.12, p: .24, f: 30 }; }
  park(h) { return { x: -106, y: 82, z: h + 14 }; }
  poses() { return { idle: { x: -104, y: 60, z: 60 }, wipe: { x: -104, y: 78, z: 90 }, heat: { x: -110, y: -92, z: 32 }, cool: h => ({ x: -112, y: 96, z: min(170, h + 45) }) }; }
  spot(t, v, b) { const g = BED_Y + this.pos.z; return t === 'tangle' ? v.set(6, this.spool.position.y - 20, this.spool.position.z + 90) : t === 'blob' ? v.set(this.pos.x + 2, g + 5, 4) : t === 'belt' ? v.set(-210, g + 63, 0) : v.set(b[0], this.surf() + 1, this.plateZ() - b[2]); }
  faultView(t) { return { tangle: { x: 0, y: 420, z: -30, d: 430, a: -.5, p: .12 }, blob: { d: 130, a: -.2, p: .10 }, belt: { x: -150, y: 170, z: 0, d: 380, a: -.5, p: .16 }, lift: { d: 170, a: .5, p: .2 }, loose: { x: 0, y: 110, z: 20, d: 330, a: -.35, p: .3 } }[t]; }
  motorSpeeds(vx, vy) { return [vx, vy]; }
  showSlot(i, on) { const s = this.slots[i]; if (!s) return; s.group.visible = on; const t = this.lines?.[i]; if (t) t.visible = on; }
  setFil(f, i = 0) { const s = this.slots[i]; if (!s) return; this.showSlot(i, true); s.fil = f; s.paint(f); const t = this.lines?.[i] || (i ? null : this.filMat); if (t) { strandColor(f, s.radius, t.color); t.metalness = f.metal || 0; t.roughness = f.rough * .8; } if (!i) this.blob.material.color.set(f.color); }
  setRoll(k) { const s = this.slots[0]; s?.fill?.(this.o ? .5 + k / 2 : k); s?.lay?.(); if (this.fil?.m.visible) this.set(this.pos.x, this.pos.y, this.pos.z); } // the strand follows the thinner roll even while nothing moves
  feed(mm, i = 0) { const s = this.slots[i] || this.slots[0]; this.fi = i; if (this.taut && s === this.snS) { const k = s.jk = ((s.jk || 0) + abs(mm)) % 9, a = .045 * (k < 7 ? k / 7 : (9 - k) / 2); s.group.rotation.set((s.ang || 0) * (s.dir || 1) + a * (s.dir || 1), 0, PI / 2); this.sn.rotation.x = a * (s.dir || 1); return; } s.ang = (s.ang || 0) + mm / s.radius; s.group.rotation.set(s.ang * (s.dir || 1), 0, PI / 2); } // an emptier roll has to turn faster for the same plastic
  // A tangle: an older turn has slipped over the strand and holds it down. Loose turns cross it both ways, the strand runs slantwise under them, and the roll can only twitch.
  snag(on, i = this.fi || 0) {
    on = !!on; if (on === !!this.taut) return; this.taut = on; if (this.sn) { this.sn.removeFromParent(); for (const m of this.sn.children) m.geometry.dispose(); this.sn = null; } const s = on ? this.slots[i] || this.slots[0] : this.snS; if (!s) return; this.snS = on ? s : null;
    if (!on) { s.group.rotation.set((s.ang || 0) * (s.dir || 1), 0, PI / 2); s.lay?.(); return; }
    s.lay?.(); const g = this.sn = new THREE.Group(), side = s.side || 1, up = s.up || -1, R = s.radius, th = s.th || 0, a0 = s.a0 ?? (side > 0 ? th - .55 : -PI - .1), off = s.off || 0, sg = off > 0 ? 1 : -1, xc = off - sg * 11, mat = this.lines?.[i] || (this.lines?.length ? null : this.filMat) || (s.snM ||= new THREE.MeshPhysicalMaterial({ roughness: .38 })); if (mat === s.snM) mat.color.copy(s.mat.color);
    const run = (n, f) => { const p = []; for (let k = 0; k <= n; k++) { const [a, x, r] = f(k / n); p.push([max(-28, min(28, x)), up * r * sin(a), side * r * cos(a)]); } const m = new THREE.Mesh(tube(p, .9, n * 7, 7), mat); m.castShadow = m.receiveShadow = true; g.add(m); };
    // [where it starts and ends around the roll, sideways at each end, how far it stands off]
    for (const [a, b, x, y, h] of [[-1.15, .5, 15, -9, 3], [-.8, .95, -17, 8, 4], [-1.3, .8, 7, -15, 1.8], [-.55, .6, -7, 12, 6], [-1.0, 1.1, 20, 3, 1.6], [-.7, .35, -12, -2, 8.5]]) run(12, u => [a0 + a + (b - a) * u, xc + x + (y - x) * (u * u * (3 - 2 * u)), R - 1.3 + (h + 1.3) * sin(PI * u) ** .7]);
    if (side < 0) run(22, u => { const a = a0 - .7 + (th - .9 - a0 + .7) * u; return [a, xc - sg * 9 * (1 - u) * 2 + (off - sg * 20 - xc) * u, R + .5]; });
    s.group.parent.add(g);
  }
  // a strand that stays put, from a roll on the side of a printer: laid again when the roll gets thinner
  layLine(s, c, e, side, up, end, rest, mat, i) {
    s.dir = -side * up; s.side = side; s.up = up; const t = new THREE.Mesh(undefined, mat); t.castShadow = true; this.root.add(t); this.lines.push(mat);
    s.lay = () => { const P = this.payout(s, c, e, side, up, end, this.taut && s === this.snS ? .2 : 1, i); t.geometry.dispose(); t.geometry = tube([...P, ...rest], .95, 190, 8); }; s.lay();
  }
  // Where the strand leaves a roll that hangs on a sideways axle, and how it gets to e. It lies on the coil, peels off where a line to e just touches it,
  // stays between the two rims until it is clear of them, and bows out a little: plastic that was wound up wants to stay curled.
  // side 1 is the front of the roll, -1 the back; up 1 pulls it upward, -1 down; end is the way it points when it arrives
  payout(s, c, e, side, up, end, slack = 1, i = 0) {
    const span = 52, q = (((i * 17 + 17 + (s.ang || 0) / (2 * PI) * 1.79) % (span * 2)) + span * 2) % (span * 2), off = (q < span ? q : span * 2 - q) - span / 2; // one turn lies next to the last, there and back
    const R = s.radius * (1 + .006 * sin(i - off * .32) - .01 * Math.pow(abs(off) / 30, 4)) + .5, ez = side * (e[2] - c.z), ey = up * (e[1] - c.y), D = max(R * 1.02, hypot(ez, ey)), th = Math.atan2(ey, ez) - Math.acos(R / D) - .16 * slack;
    const P = this.pay ||= Array.from({ length: 17 }, () => [0, 0, 0]), at = (k, x, y, z) => { P[k][0] = x; P[k][1] = y; P[k][2] = z; }, x0 = c.x + off, dg = this.taut && s === this.snS ? (off > 0 ? 5 : -5) : .07; s.th = th; s.off = off;
    for (let k = 0; k < 9; k++) { const a = th - (8 - k) * .32, r = k ? R : R - 1.6; at(k, x0 - min(8 - k, 4) * dg, c.y + up * r * sin(a), c.z + side * r * cos(a)); }
    const z0 = P[8][2], y0 = P[8][1], L = hypot(e[0] - x0, e[1] - y0, e[2] - z0), h = max(L * (.55 + .5 * slack), 80 * slack), dz = -side * sin(th) * h, dy = up * cos(th) * h, fz = end[2] * h, fy = end[1] * h, fx = end[0] * h;
    const H = (u, a, b, d, f) => { const v = u * u, w = v * u; return (2 * w - 3 * v + 1) * a + (w - 2 * v + u) * d + (3 * v - 2 * w) * b + (w - v) * f; };
    let ue = .9; for (let u = .04; u < .9; u += .04) if (hypot(H(u, y0, e[1], dy, fy) - c.y, H(u, z0, e[2], dz, fz) - c.z) > 101) { ue = u; break; }
    for (let k = 1; k < 9; k++) { const u = k / 8, lean = Math.sign(e[0] - x0) * min(abs(e[0] - x0) * .2, max(0, e[0] > x0 ? 29 - off : 29 + off)) * min(1, u / ue), w = max(0, (u - ue) / (1 - ue)), m = w * w * (3 - 2 * w); at(8 + k, (x0 + lean) * (1 - m) + e[0] * m + fx * (u - 1) * u * u * .5, H(u, y0, e[1], dy, fy), H(u, z0, e[2], dz, fz)); }
    return P;
  }
  swapTo() { }
  door() { }
  // ---- bolt-on parts from the shop, really there on the machine
  addMods(has) {
    const M = this.M, G = (m, y = 0) => { const g = new THREE.Group(); m[0].add(g); g.position.set(m[1], m[2], m[3]); return g; }, out = this.modParts = this.modParts || [], mt = this.mount;
    const led = (g, w, h, d, x, y, z, int = 5, col = 0xfff2dc) => { const m = new THREE.Mesh(rbox(w, h, d, .8), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: col, emissiveIntensity: int, roughness: .4 })); m.position.set(x, y, z); g.add(m); return m; };
    if (has('touch')) {
      const g = G(mt.touch), k = new Kit(); g.rotation.y = mt.touch[4]; k.add(rbox(132, 82, 9, 4.5, 4), 'black', 0, 0, 0); k.add(rbox(60, 40, 10, 4), 'blackp', 0, -6, -8); for (const x of [-20, 20]) k.add(bcyl(4, 3, .5), 'alu', x, -6, -14, PI / 2); k.add(rbox(14, 18, 34, 3), 'blackp', mt.touch[5] ? -58 : -40, -22, -20);
      if (!mt.touch[5]) { k.add(tube([[-40, -28, -34], [-44, -60, -44], [-60, -150, -40], [-62, -296, -20]], 2.4, 50, 8), 'rubber'); k.add(tube([[-40, -30, -30], [-40, -90, -30], [-40, -292, -30]], 6, 40, 12), 'alu'); k.add(bcyl(34, 10, 3, 40), 'black', -40, -294, -30); }
      const s = new THREE.Mesh(new THREE.PlaneGeometry(118, 66.4), new THREE.MeshPhysicalMaterial({ color: 0x050505, emissive: 0xffffff, emissiveMap: this.tt2(), emissiveIntensity: 1.2, roughness: .14 })); s.position.z = 4.7; g.add(s); out.push(k.build(M, g)); this.touchG = g;
    }
    if (has('glow')) { const [p, x, y, z, w] = mt.bar, g = G(mt.bar), k = new Kit(); k.add(rbox(w + 14, 9, 12, 2), 'alu', 0, 0, 0); out.push(k.build(M, g)); led(g, w, 2.4, 7, 0, -4.4, 1.5, 3.4); const l = new THREE.PointLight(0xfff0dc, mt.barI || 9000, 700, 2); l.position.set(0, -16, 34); g.add(l); void p; void x; void y; void z; }
    this.pin = null; if (has('pstouch') && this.car && !this.o && !this.mini) { // probe beside the hotend, with a pin that drops to feel the plate
      // The cooling ducts need the right side, so then it moves left. Heights are above the nozzle tip. Flange, body, cone, barrel and nose as on the real thing; the pin only shows when it is needed.
      const g = new THREE.Group(), k = new Kit(), left = has('jet'), f = left ? 1 : -1; this.pinX = left ? -49 : 32; g.position.set(this.pinX, 0, left ? 15 : 13); this.car.add(g);
      k.add(shapeGeo(p => { p.moveTo(-9, -5); p.lineTo(9, -5); p.absarc(9, 0, 5, -PI / 2, PI / 2, false); p.lineTo(-9, 5); p.absarc(-9, 0, 5, PI / 2, PI * 1.5, false); }, [], 2.6, .4, 14), 'shellW', 0, 41, 0, PI / 2);
      k.add(rbox(12.6, 17.5, 11, 1.3), 'shellW', 0, 31.4, 0); k.add(rbox(13, .7, 11.4, .3), 'inside', 0, 24.6, 0); k.add(cyl(4.7, 3.4, 32, 5.5), 'shellW', 0, 21.2, 0); k.add(bcyl(4.7, 9, .4, 32), 'shellW', 0, 15.2, 0); k.add(bcyl(5.3, 1.5, .4, 32), 'shellW', 0, 18.6, 0); k.add(cyl(2.5, 2.6, 32, 4.3), 'shellW', 0, 9.5, 0); k.add(cyl(1.45, .3, 20), 'inside', 0, 8.15, 0);
      for (const x of [-9.4, 9.4]) { screw(k, x, 39.7, 0, '-y', 2.5); k.add(new THREE.CylinderGeometry(2.7, 2.7, 2.2, 6), 'steel', x, 47.2, -1); }
      k.add(rbox(29, 4, 12, 1.2), 'petg', 0, 44.3, -1); k.add(rbox(20, 4, 9, 1.2), 'petg', f * 15, 44.3, -4); // printed bracket, back to the carriage
      k.add(rbox(8.5, 5, 4, .6), 'white', 0, 35.5, -7); for (let q = 0; q < 5; q++) k.add(tube([[-2.8 + q * 1.4, 35.5, -8], [-2.8 + q * 1.4, 36.5, -10.5], [f * 3 + q * 1.1, 47, -11], [f * 11 + q * .9, 58, left ? -11.6 : -10], [f * (left ? 17 : 19) + q * .7, left ? 66 : 63, left ? -23 : -7]], .55, 26, 6), ['red', 'yel', 'white', 'black', 'rubber'][q]);
      out.push(k.build(M, g));
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 5.3), new THREE.MeshStandardMaterial({ transparent: true, roughness: .5, map: canvasTex(256, 128, c => { c.clearRect(0, 0, 256, 128); c.fillStyle = '#23282a'; c.textAlign = 'center'; c.font = '700 66px "Barlow Condensed"'; c.fillText('PSTouch', 128, 68); c.font = '600 27px "Barlow Condensed"'; c.fillText('AUTO LEVEL', 128, 106); }) })); tag.position.set(0, 33.8, 5.56); g.add(tag); this.pinLed = led(g, 3.4, 1.5, .5, 0, 27.6, 5.5, 2.2, 0x3f8cff);
      const q = new Kit(), pin = this.pin = new THREE.Group(); q.add(cyl(.85, 15, 18), 'white', 0, 8.3, 0); q.add(new THREE.SphereGeometry(.85, 18, 12), 'white', 0, .85, 0); q.add(cyl(.9, 1.1, 18), 'red', 0, 2.6, 0); g.add(pin); out.push(q.build(M, pin)); pin.position.y = PIN_UP;
    }
    if (has('halo')) { const [, , , , w] = mt.halo, g = G(mt.halo); this.halo = led(g, w, 3.4, 2.2, 0, 0, 0, 3.2, 0x2fd17a); const k = new Kit(); k.add(rbox(w + 8, 7, 3, 1.4), 'black', 0, 0, -1.2); out.push(k.build(M, g)); }
    if (has('jet')) for (const [i, m] of (mt.jets || [mt.jet]).entries()) { const g = G(m), k = new Kit(); g.rotation.y = m[4] || 0; k.add(shapeGeo(poly([[-17, 17], [-17, -8], [-11, -17], [11, -17], [17, -10], [17, 12], [11, 17]]), [circ(0, 0, 11.5)], 14, 1.2, 20), 'gold', 6, 2, 2, 0, PI / 2.4, 0); k.add(ring(12, 3.5, 6, 28, 1), 'black', 6.5, 2, 2, PI / 2, 0, PI / 2.4 - PI / 2 + PI / 2); k.add(loft([[8, -13, 1, 13, 13], [3, -26, 0, 12, 13], [-6, -39, -1, 9, 13], [-14.5, -49.5, -2, 5.5, 13], [-19.5, -53.4, -2, 3.2, 12]].map(q => [q[0], q[1], q[2], q[3], q[4]])), 'gold'); out.push(k.build(M, g)); void i; }
    if (has('claw')) for (const m of (mt.claws || [mt.claw])) { const g = G(m), k = new Kit(); const gear = (r, n) => shapeGeo(p => { for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, s = PI / n; p[i ? 'lineTo' : 'moveTo'](cos(a - s * .55) * r, sin(a - s * .55) * r); p.lineTo(cos(a - s * .3) * (r + 1.7), sin(a - s * .3) * (r + 1.7)); p.lineTo(cos(a + s * .3) * (r + 1.7), sin(a + s * .3) * (r + 1.7)); p.lineTo(cos(a + s * .55) * r, sin(a + s * .55) * r); } p.closePath(); }, [circ(0, 0, 2)], 5, .5); const s = m[4] || 1; k.add(gear(12 * s, 26), 'gold', 0, 0, 0); k.add(gear(6.5 * s, 14), 'gold', -14.6 * s, 14.6 * s * .9, 0, 0, 0, .1); k.add(bcyl(4, 7, .8), 'steel', 0, 0, .6, PI / 2); out.push(k.build(M, g)); }
    if (has('breath') && mt.breath) { const g = G(mt.breath), k = new Kit(); k.add(rbox(74, 60, 30, 5), 'black', 0, 0, 0); k.add(ring(22, 3, 5, 36, 1), 'gold', 0, 0, 15, PI / 2); for (let i = 0; i < 5; i++) k.add(ring(20 - i * 3.6, 19 - i * 3.6, 2, 32, .3), 'steel', 0, 0, 17.6, PI / 2); out.push(k.build(M, g)); led(g, 30, 14, .6, 0, 0, 14, 1.6, 0xff5a1a); }
    if (has('sheet')) this.sheetTop.material.color.setRGB(1.18, 1.02, .72);
  }
  tt2() { if (!this.tc) { this.tc = document.createElement('canvas'); this.tc.width = 640; this.tc.height = 360; this.ttx = new THREE.CanvasTexture(this.tc); this.ttx.colorSpace = THREE.SRGBColorSpace; this.ttx.anisotropy = 4; } return this.ttx; }
  dispose() { this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && !Object.values(this.M).includes(o.material)) for (const m of [].concat(o.material)) { for (const k of ['map', 'emissiveMap']) if (m[k] && m[k] !== this.keepMap) m[k].dispose(); m.dispose(); } }); this.smudge.dispose(); this.sheetU.uPrint?.value.dispose(); this.root.removeFromParent(); }
  frame() {
    const k = new Kit(), Fz = -58, top = 398;
    // gantry plate
    k.add(shapeGeo(rrect(-196, 6, 196, top, 9), [rrect(-128, 70, 128, 348, 14), ...[-172, -148, 148, 172].flatMap(x => [120, 200, 280, 330].map(y => circ(x, y, 1.7)))], 8, .8, 8), 'powder', 0, 0, Fz);
    for (const s of [-1, 1]) for (const y of [92, 160, 240, 310]) screw(k, s * 138, y, Fz + 4, 'z', 2.6);
    // base extrusions, end plates, feet
    for (const s of [-1, 1]) {
      k.add(extrusion(212), 'anod', s * 78, 34, 72 + 28); k.add(extrusion(130), 'anod', s * 78, 34, -127);
      for (const z of [190, -176]) k.add(bcyl(11, 9, 1.4), 'rubber', s * 78, 4.6, z);
      for (const [dx, dy] of [[-9, 9], [9, 9], [-9, -9], [9, -9]]) { screw(k, s * 78 + dx, 36 + dy, 212.6, 'z', 2.9); screw(k, s * 78 + dx, 36 + dy, -196.6, '-z', 2.9); }
      // angle plates that tie the frame to the base
      k.add(shapeGeo(poly([[-54, 16], [54, 16], [54, 30], [22, 62], [-22, 62], [-54, 30]]), [circ(-36, 26, 2), circ(36, 26, 2)], 5, .6), 'powder', s * 96.5, 0, Fz + 4, 0, PI / 2, 0);
      for (const z of [-36, 36]) screw(k, s * 99, 26, Fz + 4 + z, s > 0 ? 'x' : '-x', 2.9);
    }
    const plate = [[-104, 16], [104, 16], [104, 50], [92, 62], [40, 62], [30, 52], [-30, 52], [-40, 62], [-92, 62], [-104, 50]];
    k.add(shapeGeo(poly(plate), [circ(0, 34, 6)], 6, .7), 'powder', 0, 0, 209.5); k.add(shapeGeo(poly(plate), [], 6, .7), 'powder', 0, 0, -193.5);
    // Y rods and holders
    for (const s of [-1, 1]) {
      k.add(cyl(4, 392, 28), 'chrome', s * 86, 66, 8, PI / 2);
      for (const z of [200, -184]) { k.add(rbox(18, 16, 15, 2.5), 'petg', s * 86, 64, z); k.add(rbox(14, 3, 11, 1), 'petg', s * 86, 73.2, z); screw(k, s * 86, 74.5, z, 'y', 2.3); }
    }
    // Y motor and idler, belt under the bed
    nema(k, 26, 40, -164, '-x', 38, 22); k.add(rbox(6, 50, 52, 2), 'petg', 30, 40, -164);
    k.add(ring(6.2, 2, 9, 24), 'alu', 12, 40, -164, 0, 0, PI / 2); k.add(ring(6.2, 2, 9, 24), 'alu', 12, 40, 186, 0, 0, PI / 2); k.add(rbox(26, 18, 18, 2.5), 'petg', 12, 40, 199);
    k.add(rbox(6, 1.3, 350, .5), 'rubber', 12, 46.2, 11); k.add(rbox(6, 1.3, 350, .5), 'rubber', 12, 33.8, 11);
    // Z: motors, lead screws, rods, top holders
    for (const s of [-1, 1]) {
      nema(k, s * 160, 58, ROD_Z, 'y', 40, 10);
      k.add(rbox(66, 9, 50, 3), 'petg', s * 164, 62.6, ROD_Z - 1); k.add(rbox(66, 44, 5, 2), 'petg', s * 164, 40, ROD_Z - 27.5); k.add(rbox(14, 20, 44, 2.5), 'petg', s * 186, 56, ROD_Z);
      for (const dx of [-15.5, 15.5]) for (const dz of [-15.5, 15.5]) screw(k, s * 160 + dx, 67.2, ROD_Z + dz, 'y', 2.6);
      k.add(ring(9.5, 4, 22, 28, 1), 'alu', s * 160, 80, ROD_Z); screw(k, s * 160, 76, ROD_Z + 9, 'z', 1.7, 'dark'); screw(k, s * 160, 85, ROD_Z + 9, 'z', 1.7, 'dark');
      k.add(cyl(5, 318, 32), 'chrome', s * 184, 226, ROD_Z);
      k.add(shapeGeo(rrect(-26, -20, 26, 22, 4), [circ(s * 11, 0, 5.2), circ(s * -13, 0, 5)], 14, 1), 'petg', s * 173, 384, ROD_Z, -PI / 2);
      k.add(rbox(48, 26, 12, 3), 'petg', s * 172, 382, Fz + 10); screw(k, s * 160, 386, Fz + 16, 'z'); screw(k, s * 184, 386, Fz + 16, 'z');
    }
    // PSU, right rear; control box, left rear
    k.add(rbox(52, 212, 96, 3), 'powder', 178, 118, Fz - 54);
    for (let r = 0; r < 11; r++) for (let c = 0; c < 6; c++) k.add(cyl(3.2, .4, 6), 'dark', 204.1, 50 + r * 13 + (c & 1) * 6.5, Fz - 90 + c * 13, 0, 0, PI / 2);
    k.add(rbox(40, 150, 122, 4), 'blackp', -170, 150, Fz - 66); for (let i = 0; i < 9; i++) k.add(rbox(.6, 3, 70, .25), 'dark', -190.2, 110 + i * 9, Fz - 70);
    for (const y of [84, 216]) for (const z of [-20, -112]) screw(k, -190, y, Fz + z, '-x', 2.6);
    k.add(rbox(1, 12, 20, .4), 'steel', -149.5, 130, Fz - 26);
    // frame label
    this.statics = k.build(this.M, this.root);
    const lab = canvasTex(1024, 128, (c, w, h) => { c.fillStyle = '#fff'; c.font = '600 92px "Barlow Condensed",sans-serif'; c.letterSpacing = '26px'; c.textBaseline = 'middle'; c.fillText('KESTREL', 8, 68); c.fillStyle = '#23b8ae'; c.fillText('i3', 640, 68); });
    const lm = new THREE.Mesh(new THREE.PlaneGeometry(150, 18.75), new THREE.MeshStandardMaterial({ map: lab, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, color: 0xbdbdbd })); lm.position.set(-46, 373, Fz + 4.15); this.root.add(lm);
    const warn = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#e8b51c'; c.beginPath(); c.roundRect(6, 6, 244, 244, 14); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 14; c.lineJoin = 'round'; c.beginPath(); c.moveTo(128, 46); c.lineTo(212, 196); c.lineTo(44, 196); c.closePath(); c.stroke(); for (const x of [92, 128, 164]) { c.beginPath(); c.lineWidth = 9; c.moveTo(x, 182); c.bezierCurveTo(x - 18, 160, x + 18, 142, x, 116); c.stroke(); } c.fillStyle = '#ddd'; c.beginPath(); c.roundRect(6, 262, 244, 244, 14); c.fill(); c.fillStyle = '#222'; c.font = '600 40px "Barlow Condensed"'; ['HOT SURFACE', 'Nozzle 300 °C', 'Bed 120 °C', 'Moving parts'].forEach((t, i) => c.fillText(t, 24, 316 + i * 52)); });
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(22, 44), new THREE.MeshStandardMaterial({ map: warn, roughness: .4 })); wm.position.set(140, 306, Fz + 4.2); this.root.add(wm);
    // lead screws rotate
    for (const s of [-1, 1]) { const g = cyl(4, 300, 28); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(.9), 1)); const m = new THREE.Mesh(g, this.M.thread); m.position.set(s * 160, 222, ROD_Z); m.castShadow = m.receiveShadow = true; hookNormalMatrix(m); this.root.add(m); }
  }
  makeBed(tex) {
    const k = new Kit(), B = -BED_Y; // group origin sits on the print surface
    // butterfly carriage
    k.add(shapeGeo(poly([[-104, -96], [-60, -96], [-34, -40], [34, -40], [60, -96], [104, -96], [104, -84], [58, 0], [104, 84], [104, 96], [60, 96], [34, 40], [-34, 40], [-60, 96], [-104, 96], [-104, 84], [-58, 0], [-104, -84]]), [], 6, .8), 'powder', 0, 73 + B, 0, PI / 2);
    for (const [x, z] of [[-86, 46], [-86, -46], [86, 0]]) { k.add(bcyl(7.5, 24, .6), 'steel', x, 66 + B, z, PI / 2); k.add(rbox(20, 5, 14, 1.5), 'blackp', x, 60.6 + B, z); }
    for (const x of [-104, 0, 104]) for (const z of [-92, 0, 92]) { if (!x && !z) continue; k.add(cyl(2.9, 6, 14), 'alu', x * .96, 79 + B, z * .96); }
    k.add(rbox(16, 22, 30, 2.5), 'petg', 12, 56 + B, 0);
    // heated bed with exposed fiberglass edge, steel sheet
    k.add(shapeGeo(rrect(-126, -121, 126, 119, 4), [], 3, .2), 'fr4', 0, 84.6 + B, 0, PI / 2);
    k.add(shapeGeo(rrect(-124.6, -119.6, 124.6, 117.6, 4), [], .5, .1), 'pcb', 0, 86.3 + B, 0, PI / 2);
    for (const s of [-1, 1]) k.add(rbox(3, 1.6, 9, .5), 'steel', s * 117, 87.2 + B, -114);
    // bed cable
    k.add(rbox(34, 9, 20, 2), 'blackp', -8, 80 + B, -126); screw(k, -18, 84.4 + B, -128, 'y', 2.4); screw(k, 2, 84.4 + B, -128, 'y', 2.4);
    this.bedParts = k.build(this.M, this.bed);
    this.makeSheet(tex, 'KESTREL i3', true);
  }
  makeSheet(tex, label) {
    // removable spring steel sheet, bendable in the shader
    const SW = this.SW, SD = this.SD, g = new THREE.PlaneGeometry(SW, SD, 90, 60); g.rotateX(-PI / 2); this.sheet = new THREE.Group(); this.bed.add(this.sheet);
    const rim = [], N = g.attributes.position.count; g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(N).fill(1), 1));
    this.sheetU = { uBend: { value: 0 }, uSmudge: { value: null }, uMB: { value: 0 }, uClean: { value: 0 }, uPlate: { value: 0 } };
    const BENDV = 'uniform float uBend; vec3 bendP(vec3 p){ if(abs(uBend)<1e-5) return p; float R=1./uBend; float a=p.x*uBend; return vec3(sin(a)*(R-p.y), R-cos(a)*(R-p.y), p.z); }';
    this.BENDV = BENDV;
    const draw = (c, w, h, kind) => {
      const P = PRINT[kind], name = P?.[0] || label;
      c.clearRect(0, 0, w, h); const s = w / SW, D = SD; c.strokeStyle = 'rgba(205,200,185,.62)'; c.lineWidth = 2.1; c.setLineDash([14, 9]);
      if (!P?.[2])      for (let x = (SW % 50) / 2 || 25; x < SW; x += 50) { c.beginPath(); c.moveTo(x * s, 11 * s); c.lineTo(x * s, (D - 11) * s); c.stroke(); } for (let y = 16; y < D; y += 50) { c.beginPath(); c.moveTo(0, y * s); c.lineTo(w, y * s); c.stroke(); } c.setLineDash([]);
      if (P?.[2]) { c.fillStyle = 'rgba(16,17,19,1)'; c.fillRect(0, (D - 13) * s, w, 13 * s); } c.fillStyle = P?.[2] ? '#e9e6dc' : 'rgba(214,209,196,.85)'; c.font = `600 ${7.4 * s}px "Barlow Condensed"`; c.letterSpacing = '6px'; c.fillText(name, 8 * s, (D - 4.6) * s); c.letterSpacing = '2px'; c.font = `500 ${4.6 * s}px "Barlow Condensed"`; if (SW > 200) c.fillText(P?.[1] || `TEXTURED PEI  ${SW} × ${SD - 22} mm   DO NOT USE ACETONE`, (SW > 250 ? 86 : P ? 74 : 58) * s, (D - 5) * s);
      c.lineWidth = 3; c.strokeStyle = c.fillStyle; for (let i = 0; i < 3; i++) { const x = (SW - 34 + i * 9) * s, y = (D - 5) * s; c.beginPath(); c.moveTo(x, y - 5.4 * s); c.lineTo(x + 3.4 * s, y + .4 * s); c.lineTo(x - 3.4 * s, y + .4 * s); c.closePath(); c.stroke(); c.fillRect(x - 1.5, y - 3.6 * s, 3.5, 2.2 * s); }
    }, print = canvasTex(2048, round(2048 * SD / SW), (c, w, h) => draw(c, w, h, ''));
    this.plateLabel = kind => { if (kind === this.plateK) return; this.plateK = kind; draw(print.image.getContext('2d'), print.image.width, print.image.height, kind); print.needsUpdate = true; }; this.plateK = '';
    // oily fingerprints the player wipes away
    this.smC = document.createElement('canvas'); this.smC.width = 512; this.smC.height = 476; this.smudge = new THREE.CanvasTexture(this.smC); this.sheetU.uSmudge.value = this.smudge; this.sheetU.uPrint = { value: print };
    const m = material({ map: tex.pei.map, normalMap: tex.pei.normalMap, normalStrength: .75, gammaMap: true, roughness: 1, metalness: .1 }); m.side = THREE.DoubleSide;
    m.userData = { ...m.userData, key: 'sheet', uniforms: this.sheetU, vpars: BENDV, vmain: 'transformed = bendP(transformed);', fpars: 'uniform sampler2D uSmudge, uPrint; uniform float uMB, uPlate;' + PLATEGL, fcol: 'vec2 suv=vec2(vObj.x/' + SW + '.+.5, .5-vObj.z/' + SD + '.); vec4 pr=texture2D(uPrint,suv,uMB*.7); vec3 pv=normalize((vec4(normalize(vViewPosition),0.)*viewMatrix).xyz); if(uPlate>1.5) diffuseColor.rgb=mix(vec3(.10,.10,.12),holoCol(vObj.xz,pv.xzy),.46); else if(uPlate>.5) diffuseColor.rgb=vec3(.115,.12,.13)*(.25+1.7*cfWeave(vObj.xz,pv.xzy)); diffuseColor.rgb=mix(diffuseColor.rgb,pr.rgb*(uPlate>.5?.9:.55),pr.a*(uPlate>.5?.94:.8)); vec4 sm=texture2D(uSmudge,suv); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.23,.22),sm.r*.62);', };
    const b0 = m.onBeforeCompile; m.onBeforeCompile = s => { b0(s); for (const [c, n] of [['normal_fragment_maps', 'normalMap, vNormalMapUv'], ['map_fragment', 'map, vMapUv']]) s.fragmentShader = s.fragmentShader.replace(`#include <${c}>`, THREE.ShaderChunk[c]).replace(`texture2D( ${n} )`, `texture2D( ${n}, uMB )`); s.fragmentShader = s.fragmentShader.replace('float opx = length(fwidth(vObj));', 'float opx = length(fwidth(vObj)); if(uPlate>.5) { roughnessFactor=.3; normal=normalize(mix(normal,vNormal*faceDirection,.85)); } roughnessFactor=mix(roughnessFactor,.22,sm.r*.75); normal=normalize(mix(normal,vNormal*faceDirection,sm.r*.7));'); };
    g.attributes.uv.array.forEach((v, i, a) => { a[i] = v * 2; });
    this.sheetTop = new THREE.Mesh(g, m); this.sheetTop.receiveShadow = true; this.keepMap = tex.pei.map; hookNormalMatrix(this.sheetTop); this.sheet.add(this.sheetTop);
    // edge of the sheet
    const eg = new THREE.BoxGeometry(SW, .7, SD, 90, 1, 1); eg.translate(0, -.36, 0); eg.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(eg.attributes.position.count).fill(.8), 1));
    const em = material({ color: 0x55534e, roughness: .4, metalness: .9 }); em.userData = { ...em.userData, key: 'edge', uniforms: this.sheetU, vpars: BENDV, vmain: 'transformed = bendP(transformed);' };
    this.sheetEdge = new THREE.Mesh(eg, em); this.sheetEdge.castShadow = true; hookNormalMatrix(this.sheetEdge); this.sheet.add(this.sheetEdge);
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = s => { s.uniforms.uBend = this.sheetU.uBend; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + BENDV).replace('#include <begin_vertex>', 'vec3 transformed = bendP(position);'); }; this.sheetEdge.customDepthMaterial = dm;
    this.part = new THREE.Group(); this.sheet.add(this.part);
  }
  dirty(L = []) { // draws the marks in L, see grime.js. Nothing = spotless
    const c = this.smC.getContext('2d', { willReadFrequently: true }), w = 512, h = 476; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const [t, X, Y, sd, k, bw, bh] of L || []) {
      let s = sd * 131 + 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, x = (X + .5) * w, y = (Y + .5) * h, a = r() * 6; r(); c.globalAlpha = min(1, k);
      if (t === 0) { const n = 1 + floor(r() * 3.6); for (let f = 0; f < n; f++) { const o = f - (n - 1) / 2; c.save(); c.translate(x + cos(a) * o * 34, y + sin(a) * o * 34 + r() * 14); c.rotate(a + r()); c.scale(1, 1.38); const g = c.createRadialGradient(0, 0, 3, 0, 0, 16); g.addColorStop(0, 'rgba(190,190,190,.75)'); g.addColorStop(1, 'rgba(120,120,120,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fill(); c.lineWidth = .9; for (let q = 1; q < 14; q += 2) { c.strokeStyle = `rgba(255,255,255,${.85 - q * .03})`; c.beginPath(); c.ellipse(r() * .6, r() * .6 + q * .12, q, q * .9, 0, r() * .8, 5 + r() * 1.2); c.stroke(); } c.restore(); } }
      else if (t === 1) { const l = 60 + r() * 110, b = (r() - .5) * 120; c.strokeStyle = 'rgba(140,140,140,.26)'; for (let f = 0; f < 3; f++) { c.lineWidth = 34 - f * 10; c.beginPath(); c.moveTo(x - cos(a) * l, y - sin(a) * l); c.quadraticCurveTo(x - sin(a) * b, y + cos(a) * b, x + cos(a) * l, y + sin(a) * l); c.stroke(); } }
      else if (t === 2) { const W = bw * w + 12, H = bh * h + 12; c.fillStyle = 'rgba(150,150,150,.22)'; c.beginPath(); c.roundRect ? c.roundRect(x - W / 2, y - H / 2, W, H, min(W, H) * .3) : c.rect(x - W / 2, y - H / 2, W, H); c.fill(); c.lineWidth = 1.6; c.strokeStyle = 'rgba(210,210,210,.5)'; c.stroke(); }
      else for (let f = 0; f < 34; f++) { c.fillStyle = `rgba(220,220,220,${.35 + r() * .5})`; c.beginPath(); c.arc(x + (r() + r() - 1) * 120, y + (r() + r() - 1) * 110, .8 + r() * 1.7, 0, 7); c.fill(); }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; this.smudge.needsUpdate = true; this.dirt0 = this.dirtLeft();
  }
  dirtAt(X, Y) { const d = this.smC.getContext('2d').getImageData(Math.round((X + .5) * 512) - 14, Math.round((Y + .5) * 476) - 14, 28, 28).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s / 784; }
  film(b, a) { // a coat of adhesive under the part, b = part bounds in mm
    const c = this.smC.getContext('2d'), u = v => (v / this.SW + .5) * 512, w = v => (v / this.SD + .5) * 476, x0 = u(b[0] - 9), x1 = u(b[1] + 9), y0 = w(-b[3] - 9), y1 = w(-b[2] + 9); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineWidth = 15; let k = 0;
    for (let y = y0 + 6; y < y1; y += 12, k++) { c.strokeStyle = `rgba(235,235,235,${a * (.8 + .4 * ((k * 7) % 5) / 5)})`; c.beginPath(); c.moveTo(x0 + (k * 5) % 9, y); c.lineTo(x1 - (k * 11) % 10, y + (k % 2 ? 3 : -3)); c.stroke(); } c.restore(); this.smudge.needsUpdate = true;
  }
  fadeDirt(a) { const c = this.smC.getContext('2d'); c.fillStyle = `rgba(0,0,0,${a})`; c.fillRect(0, 0, 512, 476); this.smudge.needsUpdate = true; } // 1 = spotless
  dirtLeft() { const d = this.smC.getContext('2d').getImageData(0, 0, 512, 476).data; let s = 0; for (let i = 0; i < d.length; i += 20) s += max(0, d[i] - 10); return s; }
  wipe(x, z, px, pz) { const c = this.smC.getContext('2d'); const u = v => (v / this.SW + .5) * 512, w = v => (v / this.SD + .5) * 476; c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = 78 * 250 / this.SW; c.lineCap = 'round'; c.beginPath(); c.moveTo(u(px), w(pz)); c.lineTo(u(x) + .1, w(z)); c.stroke(); this.smudge.needsUpdate = true; }
  makeGantry() {
    const k = new Kit(), g = this.gantry; // origin: nozzle tip height, rods at +38 / +84
    for (const y of [40, 86]) k.add(cyl(4, 344, 28), 'chrome', 0, y, ROD_Z, 0, 0, PI / 2);
    for (const s of [-1, 1]) {
      const X = s * 172;
      k.add(shapeGeo(s < 0 ? poly([[-27, -33], [24, -33], [27, -30], [27, 34], [22, 38], [-27, 38], [-50, 26], [-50, -12], [-34, -33]]) : poly([[-24, -33], [27, -33], [27, 30], [20, 38], [-24, 38], [-27, 34], [-27, -30]]), [], 36, 1.6), 'petg', X, 62, ROD_Z);
      k.add(rbox(30, 7, 22, 2), 'petg', X + s * -12, 101.5, ROD_Z); k.add(ring(10.5, 4.2, 4, 28, .6), 'black', s * 160, 104, ROD_Z); k.add(ring(5.4, 4.1, 12, 24, .5), 'brass', s * 160, 107, ROD_Z);
      k.add(ring(8, 5.05, 76, 28, .8), 'steel', s * 184, 62, ROD_Z);
      k.add(rbox(3.2, 52, 2.4, 1), 'dark', X + s * 1, 62, ROD_Z + 17.6);
      for (const [dx, dy] of [[-20, 30], [19, 30], [-20, -25], [19, -25]]) screw(k, X + dx, 62 + dy, ROD_Z + 18, 'z', 2.8);
    }
    // X motor behind the left end, pulley, idler, belt
    nema(k, -210, 70, ROD_Z - 20, 'z', 38, 24); k.add(ring(6.2, 2, 13, 24), 'alu', -210, 63, ROD_Z + 0, PI / 2); screw(k, -214, 90, ROD_Z + 18, 'z'); screw(k, -214, 50, ROD_Z + 18, 'z');
    k.add(ring(7, 2, 8, 24), 'steel', 187, 63, ROD_Z, PI / 2);
    for (const y of [57, 69]) { k.add(rbox(392, 1.4, 6, .5), 'rubber', -8, y, ROD_Z); }
    this.gParts = k.build(this.M, g);
    // belt teeth on the inner faces, as a texture-free instanced strip
  }
  carriage() {
    const k = new Kit(), c = this.car, Z = ROD_Z;
    // X carriage and bearings
    k.add(shapeGeo(rrect(-33, 26, 33, 100, 5), [], 24, 1.4), 'blackp', 0, 0, Z - 3); for (const y of [40, 86]) k.add(ring(9.5, 4.1, 58, 28, 1), 'blackp', 0, y, Z, 0, 0, PI / 2);
    k.add(rbox(58, 54, 30, 4), 'blackp', 4, 116, Z - 14); k.add(rbox(20, 18, 16, 3), 'blackp', -8, 148, Z - 26);
    // planetary gearbox and motor sandwich
    k.add(shapeGeo(rrect(-21, -21, 21, 21, 4), [circ(0, 0, 17)], 13, .8, 14), 'brass', 6, 108, 9); k.add(rbox(42, 42, 3, 1.4), 'alu', 6, 108, 1); k.add(shapeGeo(rrect(-21, -21, 21, 21, 3), [], 26, .8), 'motor', 6, 108, -14);
    k.add(rbox(42.4, 42.4, 4.4, 1.6), 'black', 6, 108, 17.8);
    for (const dx of [-16.5, 16.5]) for (const dy of [-16.5, 16.5]) screw(k, 6 + dx, 108 + dy, 20, 'z', 2.5);
    // idler lever with springs
    k.add(rbox(11, 40, 15, 2.5), 'petg', -23, 112, 8); k.add(rbox(18, 7, 13, 2), 'petg', -18, 134, 8); for (const y of [118, 127]) { screw(k, -29, y, 6, '-x', 2.7); }
    k.add(cyl(3.1, 8, 20), 'black', -8.5, 136, 8); k.add(ring(3.6, 1.2, 3, 20), 'brass', -8.5, 141, 8);
    // hotend fan
    k.add(shapeGeo(rrect(-20, -20, 20, 20, 3), [circ(0, 0, 18.4)], 11, .6, 20), 'black', 6, 64, 15.5); for (const dx of [-16, 16]) for (const dy of [-16, 16]) screw(k, 6 + dx, 64 + dy, 21, 'z', 2.4);
    for (let i = 0; i < 4; i++) k.add(rbox(14, 1.6, 1.4, .5), 'black', 6 + cos(i * PI / 2 + .7) * 12.5, 64 + sin(i * PI / 2 + .7) * 12.5, 11, 0, 0, i * PI / 2 + .7);
    k.add(shapeGeo(rrect(-18, -20, 18, 20, 2), [], 16, .6), 'blackp', 6, 64, 1);
    // heat break, heater block in its silicone sock, nozzle
    k.add(cyl(3.4, 12, 20), 'alu', 0, 39, 0); k.add(cyl(1.6, 10, 16), 'brass', 0, 27, 0); for (let i = 0; i < 3; i++) k.add(ring(8.5, 3, 1.5, 28, .3), 'alu', 0, 36 + i * 3.4, 0);
    k.add(rbox(23, 12.5, 17, 1.8), 'sock', 2.5, 13.2, 0); k.add(rbox(20, 3, 14, .8), 'alu', 2.5, 20.4, 0);
    k.add(cyl(4.1, 3.0, 6), 'brass', 0, 5.9, 0); k.add(new THREE.LatheGeometry([[0, 0], [.48, 0], [.55, .12], [2.9, 3.4], [3.05, 4.5]].map(p => new THREE.Vector2(...p)), 28), 'brass', 0, 0, 0);
    k.add(tube([[14, 14, 3], [21, 15, 4], [25, 24, 0], [24, 44, -9], [22, 60, -14]], 1.05, 60, 12), 'red', 0, 0, 0); k.add(tube([[14, 12, -3], [22, 12, -3], [27, 23, -5], [25, 44, -11], [22, 60, -14]], 1.05, 60, 12), 'red', 0, 0, 0); k.add(tube([[-9, 15, -5], [-15, 17, -6], [-17, 28, -9], [-15, 46, -12]], .6, 24), 'white', 0, 0, 0);
    // part cooling: side blower with a duct sweeping to the nozzle, open so the print stays visible
    k.add(shapeGeo(poly([[-20, 20], [-20, -8], [-13, -20], [13, -20], [20, -12], [20, 14], [13, 20]]), [circ(0, 1, 13.5)], 13, 1.2, 28), 'blackp', -20.8, 62, 10, 0, -PI / 2, 0); k.add(cyl(14.2, 1.6, 36), 'black', -15.4, 63, 10, 0, 0, PI / 2); for (const [z, y] of [[26, 75], [24.5, 50]]) screw(k, -27.1, y, z, '-x', 2);
    k.add(ring(15.4, 13.1, 1.6, 48, .35), 'petg', -27.3, 63, 10, 0, 0, PI / 2);
    const duct = [[-20.8, 45, 9, 12, 13], [-20.8, 34, 8.6, 11.4, 13], [-19.4, 22, 6.8, 9.4, 14], [-16, 11.5, 4, 5.6, 14], [-11.5, 7.0, 3, 3.6, 13]];
    k.add(loft(duct), 'blackp', 0, 0, 0);
    this.cParts = k.build(this.M, c);
    // spinning fans
    const fan = (r, n, hub, mat) => { const f = new Kit(); f.add(bcyl(hub, 7, 1), mat, 0, 0, 0, PI / 2); for (let i = 0; i < n; i++) { const b = new THREE.BoxGeometry(r - hub, 6.5, .9, 6, 1, 1); const p = b.attributes.position; b.translate((r + hub) / 2 - .4, 0, 0); for (let j = 0; j < p.count; j++) { const t = (p.getX(j) - hub) / (r - hub); const z = p.getZ(j), y = p.getY(j); p.setZ(j, y * .75 + z); p.setY(j, (y * .65) + t * t * 6); } b.computeVertexNormals(); f.add(b, mat, 0, 0, 0, 0, 0, i / n * 2 * PI); } const g = new THREE.Group(); f.build(this.M, g); return g; };
    this.fan1 = fan(17.6, 7, 8, 'black'); this.fan1.position.set(6, 64, 16); c.add(this.fan1);
    this.fan2 = fan(13, 15, 8.8, 'black'); this.fan2.scale.z = .8; const h = new THREE.Group(); h.position.set(-21.6, 63, 10); h.rotation.y = -PI / 2; h.add(this.fan2); c.add(h);
    // badge
    const bt = canvasTex(256, 256, (x, w) => { x.fillStyle = '#101112'; x.fillRect(0, 0, w, w); x.fillStyle = '#e9ecec'; x.font = '700 58px "Barlow Condensed"'; x.fillText('KESTREL', 24, 116); x.fillStyle = '#25c3b8'; x.font = '700 84px "Barlow Condensed"'; x.fillText('i3', 24, 194); x.fillStyle = '#8a9090'; x.font = '500 27px "Barlow Condensed"'; x.fillText('0.4 HF', 150, 192); });
    const b = new THREE.Mesh(new THREE.PlaneGeometry(27, 27), new THREE.MeshStandardMaterial({ map: bt, roughness: .42 })); b.position.set(6, 108, 20.12); c.add(b);
    // LED that lights the print
    this.blob = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35 })); this.blob.scale.set(0, 0, 0); this.blob.position.set(1.6, 3.4, 1.2); c.add(this.blob);
  }
  spoolHolder() {
    const k = new Kit(), Y = 398 + 118, Z = -58; this.spoolY = Y;
    k.add(rbox(40, 12, 30, 3), 'petg', 0, 400, Z); k.add(shapeGeo(poly([[-9, 0], [9, 0], [6, 60], [6, 112], [-6, 112], [-6, 60]]), [], 9, 1), 'blackp', -46, 404, Z, 0, PI / 2); k.add(rbox(56, 9, 18, 2.5), 'blackp', -24, 405, Z);
    k.add(bcyl(11, 100, 2), 'blackp', 2, Y - 14, Z, 0, 0, PI / 2); k.add(ring(16, 10, 5, 32, 1), 'petg', 50, Y - 14, Z, 0, 0, PI / 2);
    screw(k, -12, 406, Z + 8, 'y'); screw(k, 12, 406, Z + 8, 'y');
    this.hParts = k.build(this.M, this.root);
    const s = makeSpool(this.M, 0xff5a1f); this.spoolObj = s; this.spool.add(s.group); this.spool.position.set(6, Y - 14 - 15, Z); s.group.rotation.z = PI / 2;
  }
  screenTex() { this.lc = document.createElement('canvas'); this.lc.width = 480; this.lc.height = 270; this.lt = new THREE.CanvasTexture(this.lc); this.lt.colorSpace = THREE.SRGBColorSpace; this.lt.anisotropy = 4; return new THREE.MeshPhysicalMaterial({ color: 0x050505, emissive: 0xffffff, emissiveMap: this.lt, emissiveIntensity: 1.15, roughness: .16, specularIntensity: .6 }); }
  lcd() {
    const g = new THREE.Group(); g.position.set(0, 43, 238); g.rotation.x = .66; this.root.add(g); const k = new Kit();
    k.add(rbox(150, 13, 64, 5, 4), 'blackp', 0, 0, 0); k.add(rbox(152, 3, 6, 1.4), 'petg', 0, 3.2, 33.2); for (const s of [-1, 1]) k.add(rbox(16, 16, 26, 3), 'petg', s * 60, -9, -20);
    k.add(bcyl(9, 10, 1.4, 36), 'petg', 56, 10, 4); k.add(ring(11.5, 9.5, 2, 36), 'dark', 56, 6.8, 4); k.add(rbox(10, 1.6, 6, .7), 'red', 56, 7, 23);
    k.add(rbox(96, 1.2, 54, .5), 'dark', -14, 6.6, 0);
    this.lParts = k.build(this.M, g); this.lcdG = g;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 50.6), this.screenTex()); m.rotation.x = -PI / 2; m.position.set(-14, 7.35, 0); g.add(m); this.screen = m;
  }
  dynamic() {
    const mk = this.mkTube = (r, n, rad, mat) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 6 }, () => new THREE.Vector3())); const g = new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), n, r, rad); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(.85), 1)); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; hookNormalMatrix(m); this.root.add(m); return { c, m, n, rad, r }; };
    this.cable = mk(5.2, 56, 10, this.M.braid); this.bedCable = mk(4, 40, 8, this.M.braid);
    this.filMat = new THREE.MeshPhysicalMaterial({ color: 0xff5a1f, roughness: .34 }); this.fil = mk(.875, 176, 8, this.filMat);
  }
  // The same curve three.js draws (centripetal Catmull-Rom), without creating anything while it works. Tubes that did not move are left alone.
  bendTube(o, pts) {
    const n = pts.length, K = o.k ||= new Float64Array(60); let far = o.kn !== n; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) if (!(abs(pts[i][j] - K[i * 3 + j]) < 1e-3)) far = true; if (!far) return; o.kn = n; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) K[i * 3 + j] = pts[i][j];
    const S = CO, l = n - 1, at = (i, j) => i < 0 ? K[j] - K[3 + j] + K[j] : i > l ? K[l * 3 + j] - K[l * 3 - 3 + j] + K[l * 3 + j] : K[i * 3 + j];
    const gap = i => { const x = at(i, 0) - at(i + 1, 0), y = at(i, 1) - at(i + 1, 1), z = at(i, 2) - at(i + 1, 2); return Math.pow(x * x + y * y + z * z, .25); };
    for (let s = 0; s < l; s++) {
      let a = gap(s - 1), b = gap(s), c = gap(s + 1); if (b < 1e-4) b = 1; if (a < 1e-4) a = b; if (c < 1e-4) c = b;
      for (let j = 0; j < 3; j++) { const x0 = at(s - 1, j), x1 = at(s, j), x2 = at(s + 1, j), x3 = at(s + 2, j), t0 = ((x1 - x0) / a - (x2 - x0) / (a + b) + (x2 - x1) / b) * b, t1 = ((x2 - x1) / b - (x3 - x1) / (b + c) + (x3 - x2) / c) * b, q = s * 12 + j * 4; S[q] = x1; S[q + 1] = t0; S[q + 2] = -3 * x1 + 3 * x2 - 2 * t0 - t1; S[q + 3] = 2 * x1 - 2 * x2 + t0 + t1; }
    }
    const pt = (t, k) => { const p = l * t; let s = Math.floor(p), w = p - s; if (w === 0 && s === l) { s = l - 1; w = 1; } const w2 = w * w, w3 = w2 * w; for (let j = 0; j < 3; j++) { const q = s * 12 + j * 4; PT[k + j] = S[q] + S[q + 1] * w + S[q + 2] * w2 + S[q + 3] * w3; } };
    const G = o.m.geometry.attributes, P = G.position.array, N = G.normal.array, R = o.rad, r = o.r; if (!o.cs) { o.cs = new Float64Array(R * 2 + 2); for (let j = 0; j <= R; j++) { const a = j / R * 2 * PI; o.cs[j * 2] = cos(a); o.cs[j * 2 + 1] = -sin(a); } } const C = o.cs;
    let ux = .3, uy = .2, uz = .93, v = 0;
    for (let i = 0; i <= o.n; i++) {
      const t = i / o.n; pt(t, 0); pt(max(0, t - 1e-4), 3); pt(min(1, t + 1e-4), 6); let tx = PT[6] - PT[3], ty = PT[7] - PT[4], tz = PT[8] - PT[5], h = 1 / (Math.sqrt(tx * tx + ty * ty + tz * tz) || 1); tx *= h; ty *= h; tz *= h;
      const d = -(ux * tx + uy * ty + uz * tz); ux += tx * d; uy += ty * d; uz += tz * d; h = 1 / (Math.sqrt(ux * ux + uy * uy + uz * uz) || 1); ux *= h; uy *= h; uz *= h; const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux;
      for (let j = 0; j <= R; j++, v += 3) { const c = C[j * 2], s = C[j * 2 + 1], x = ux * c + wx * s, y = uy * c + wy * s, z = uz * c + wz * s; N[v] = x; N[v + 1] = y; N[v + 2] = z; P[v] = PT[0] + x * r; P[v + 1] = PT[1] + y * r; P[v + 2] = PT[2] + z * r; }
    }
    G.position.needsUpdate = G.normal.needsUpdate = true;
  }
  set(x, y, z, sway = 0) {
    this.pos.x = x; this.pos.y = y; this.pos.z = z; this.car.position.x = x; this.bed.position.set(0, BED_Y, y); this.gantry.position.y = BED_Y + z; this.M.thread.userData.uniforms.uRot.value = -z / 2;
    const gy = BED_Y + z, sag = 40 + (x + 120) * .16;
    this.bendTube(this.cable, [[x - 8, gy + 146, ROD_Z - 32], [x - 14, gy + 168, ROD_Z - 58], [x * .72 - 60, gy + 186 - abs(x) * .06, -104], [-140 + x * .12, gy * .6 + 150, -138], [-166, 246, -132], [-168, 222, -124]]);
    this.bendTube(this.bedCable, [[-14, BED_Y - 8, y - 134], [-22, BED_Y - 12, y - 156], [-60 , 60, y * .5 - 190], [-116, 66, -196 + y * .1], [-146, 92, -176], [-152, 108, -150]]);
    this.bendTube(this.fil, this.payout(this.spoolObj, this.spool.position, [x - 8.5, gy + 134, 8], 1, -1, [0, -1, 0], this.taut ? .2 : 1));
  }
  update(dt, st) {
    if (!st.still && !st.dark) { this.fan1.rotation.z += dt * 47; this.fan2.rotation.z += dt * (st.fan ? 39 : 0); }
  }
  allMeshes() { return [this.statics, this.bedParts, this.gParts, this.cParts, this.hParts, this.lParts, ...(this.extra || []), ...(this.modParts || [])].flatMap(o => o ? Object.values(o) : []); }
}

export function loft(sec) {
  // stack of rounded rectangles [x,y,z,w,d]
  const N = 24, pos = [], idx = []; sec.forEach(([x, y, z, w, d], i) => { const a = sec[max(0, i - 1)], b = sec[min(sec.length - 1, i + 1)]; const tx = b[0] - a[0], ty = b[1] - a[1], l = hypot(tx, ty); const nx = -ty / l, ny = tx / l; for (let j = 0; j < N; j++) { const t = j / N * 2 * PI, c = cos(t), s = sin(t), e = .35; const u = Math.sign(c) * Math.pow(abs(c), e) * w / 2, v = Math.sign(s) * Math.pow(abs(s), e) * d / 2; pos.push(x + nx * u, y + ny * u, z + v); } });
  for (let i = 0; i < sec.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const n = g.attributes.normal; let flip = 0; for (let i = 0; i < N; i++) flip += n.getX(i) * (pos[i * 3] - sec[0][0]) + n.getZ(i) * (pos[i * 3 + 2] - sec[0][2]); if (flip < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); g.computeVertexNormals(); } return g;
}

// 1 kg spool, axis along Y. Windings are a lathe with a real helix normal.
const CARD = {}; // cardboard spool, one for all
export function makeSpool(M, color, fill = .82, seed = 0) {
  const g = new THREE.Group(), k = new Kit(), Ro = 100, W = 66, hub = 27.5, r = 46 + 47 * fill;
  const holes = []; for (let i = 0; i < 6; i++) { const a0 = i * PI / 3 + .16, a1 = (i + 1) * PI / 3 - .16; holes.push(p => { p.absarc(0, 0, 76, a0 + .03, a1 - .03, false); p.absarc(0, 0, 48, a1, a0, true); p.closePath(); }); }
  for (const s of [-1, 1]) { k.add(shapeGeo(circ(0, 0, Ro), [circ(0, 0, hub), ...holes], 3.2, .7, 18), 'black', 0, s * (W / 2 - 1.6), 0, PI / 2); k.add(ring(Ro, Ro - 3, 4.4, 72, .8), 'black', 0, s * (W / 2 - 1.8), 0); }
  k.add(new THREE.CylinderGeometry(hub, hub, W - 6, 40, 1, true).scale(-1, 1, 1), 'black', 0, 0, 0); k.add(new THREE.CylinderGeometry(44, 44, W - 6, 48, 1, true), 'black', 0, 0, 0); k.build(M, g); const rim = g.children.filter(e => e.material === M.black);
  const U = spoolUniforms(), m = material({ color, roughness: .36 }); m.userData = { ...m.userData, key: 'wind' };
  const b0 = m.onBeforeCompile; m.onBeforeCompile = s => { b0(s); Object.assign(s.uniforms, U); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SPOOLGL).replace('float opx = length(fwidth(vObj));', `float opx=length(fwidth(vObj)); { float an=atan(vObj.z,vObj.x)/6.2831853; float lay=floor(vObj.y/1.79+an); float w=fract(vObj.y/1.79+an)*2.-1.; float fd=1.-smoothstep(.5,1.6,opx); normal=normalize(normal+normalMatrixF*vec3(0.,1.,0.)*w*1.15*fd); float gr=smoothstep(.55,1.,abs(w)); float rr=length(vObj.xz)*uSq; vec3 vd=normalize(vViewPosition); diffuseColor.rgb=sfx(diffuseColor.rgb,rr,vObj.y,vec2(floor(an*6.2831853*rr/2.4),lay+90.),abs(dot(normalize(normal),vd)),opx,vd); diffuseColor.rgb*=mix(.80,1.-.72*gr,fd)*(.96+.08*hh3(vec3(lay,2.,1.))); roughnessFactor+=.2*(1.-fd); vec3 lp=vObj; float edge=smoothstep(29.6,24.,abs(vObj.y)); diffuseColor.rgb*=.35+.65*edge; }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += sGlow(length(vObj.xz) * uSq / 17.5 + vObj.y / 62.) * .55 * smoothstep(29.6, 22., abs(vObj.y));'); };
  const wg = new THREE.CylinderGeometry(r, r, W - 7, 96, 12, true); { const p = wg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), d = 1 + .006 * sin(y * .32 + seed) + .004 * sin(y * .9 + a * 2) - .01 * Math.pow(abs(y) / 30, 4); p.setX(i, p.getX(i) * d); p.setZ(i, p.getZ(i) * d); } wg.computeVertexNormals(); }
  wg.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(wg.attributes.position.count).fill(.75), 1)); const wm = new THREE.Mesh(wg, m); wm.castShadow = wm.receiveShadow = true; hookNormalMatrix(wm); g.add(wm);
  const cap = new THREE.Mesh(new THREE.RingGeometry(44, r * .995, 72), new THREE.MeshStandardMaterial({ color, roughness: .5 })); for (const s of [-1, 1]) { const c = cap.clone(); c.rotation.x = -s * PI / 2; c.position.y = s * (W / 2 - 3.6); c.receiveShadow = true; g.add(c); }
  cap.material.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRp = position;'); // the side of the roll: every ring is one layer of turns
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRp;\n' + SPOOLGL).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float rr = length(vRp.xy), lay = floor(rr / 1.79), px = length(fwidth(vRp)), w = fract(rr / 1.79) * 2. - 1.; vec3 vd = normalize(vViewPosition); diffuseColor.rgb = sfx(diffuseColor.rgb, rr, 31., vec2(floor(atan(vRp.y, vRp.x) * rr / 2.4), lay), .35 + .55 * sH(vec3(lay, 5., 2.)), px, vd); if (uSx + uSs > 0.) diffuseColor.rgb *= 1. - .5 * smoothstep(.5, 1., abs(w)) * (1. - smoothstep(.5, 1.6, px)); }`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += sGlow(length(vRp.xy) / 17.5 + .5) * .5;'); };
  const o = { group: g, radius: r, mat: m, capMat: cap.material, paint(f) { spoolFx(U, f); for (const e of rim) e.material = f.card ? CARD.m ||= material({ color: 0xb08a5a, roughness: .95 }) : M.black; for (const q of [m, cap.material]) { q.color.set(f.color); q.metalness = f.metal || 0; } m.roughness = f.rough * .8; }, fill(k) { const q = Math.sqrt(47 * 47 + (r * r - 47 * 47) * k) / r; U.uSq.value = q; o.radius = r * q; wm.scale.set(q, 1, q); const p = cap.geometry.attributes.position; for (let i = 0; i < 73; i++) { const a = i / 72 * 2 * PI; p.setXY(73 + i, Math.cos(a) * r * .995 * q, Math.sin(a) * r * .995 * q); } p.needsUpdate = true; } }; return o;
}
