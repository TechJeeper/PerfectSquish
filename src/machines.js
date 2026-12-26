// The enclosed machines: CoreXY motion, a bed that drops as the part grows,
// and on two of them a row of docked tools for clean multi-colour work.
import * as THREE from 'three';
import { Kit } from './core.js';
import { canvasTex } from './textures.js';
import { Printer, rbox, cyl, bcyl, ring, tube, shapeGeo, rrect, circ, poly, screw, nema, loft, makeSpool, ROD_Z } from './printer.js';

const { PI, sin, cos, max, min, abs } = Math;
const W = 196, D = 190, H = 458, NOZ = 318;
const lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * t * (t * (6 * t - 15) + 10); };
const label = (w, h, fn, mw, mh) => { const t = canvasTex(w, h, (c, a, b) => { c.clearRect(0, 0, a, b); c.fillStyle = '#e4e6e4'; c.textBaseline = 'middle'; fn(c, a, b); }); return new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); };
const F = (w, s) => `${w} ${s}px "Barlow Condensed",sans-serif`;

export class BoxPrinter extends Printer {
  constructor(renderer, M, tex, q, opt) { BoxPrinter.o = opt; super(renderer, M, tex, q); }
  assemble(tex) {
    const o = this.o = BoxPrinter.o; this.st = { r1: { fr: 'shell', in: 'inside', name: 'RATTAN  R1', acc: '#9fd8c9' }, cube: { fr: 'coat', in: 'inside', name: 'KESTREL CUBE', acc: '#23b8ae' }, q4: { fr: 'shellW', in: 'shell', name: 'Clackmaker Q4', acc: '#e6ab08' }, mag: { fr: 'blackp', in: 'inside', name: 'MAGPIE', acc: o.accent } }[o.kind]; this.kind = o.kind === 'mag' ? 'cube' : o.kind; this.isMag = o.kind === 'mag';
    if (this.isMag) { const b = this.M.petg, m = b.clone(); m.onBeforeCompile = b.onBeforeCompile; m.customProgramCacheKey = b.customProgramCacheKey; m.userData = { ...b.userData }; m.color.set(o.accent); this.M = { ...this.M, petg: m, coat: this.M.blackp, shell: this.M.blackp }; } this.extra = []; this.ports = [];
    this.tools = o.tools || 1; this.dockY = 146; this.doorA = 1.9; this.doorT = 1.9;
    this.shell(); this.bedBox(tex); this.beam(); this.heads(); this.spools(); this.front(); this.dynamicBox();
    this.mount = { touch: [this.root, o.kind === 'q4' ? 118 : -118, H + 40, D - 24, o.kind === 'q4' ? -.12 : .12, 1], jet: [this.car, 26, 58, 8], claw: [this.car, o.kind === 'cube' && this.tools < 2 ? 6 : 0, o.kind === 'cube' && this.tools < 2 ? 108 : 74, o.kind === 'cube' && this.tools < 2 ? 25 : 32], bar: [this.root, 0, H - 48, D - 32, 270], barI: 26000, halo: [this.root, 0, 36, D + 5, 210], breath: [this.root, -112, 96, -164] };
    if (this.tg.length > 1 && o.kind === 'q4') { this.mount.jets = this.tg.map(g => [g, 22, 54, 10]); this.mount.claws = this.tg.map(g => [g, 0, 74, 33, .72]); } else if (o.kind !== 'cube' && !(this.isMag && this.tools > 1)) { this.mount.jets = [[this.tg[0], 28, 56, 8]]; this.mount.claws = [[this.tg[0], 0, 74, 33.5, .8]]; }
  }
  shell() {
    const k = new Kit(), s = this.st, q4 = this.kind === 'q4', cube = this.kind === 'cube', mg = this.isMag, A = s.fr, r = cube ? 4 : q4 ? 26 : 12;
    const out = cube ? poly([[-W, 34], [-W + 20, 12], [W - 20, 12], [W, 34], [W, H - 24], [W - 24, H], [-W + 24, H], [-W, H - 24]]) : rrect(-W, 12, W, H, r);
    const oy1 = H - (q4 ? 62 : 44); this.oy1 = oy1;
    if (mg) this.frame(k, oy1); else k.add(shapeGeo(out, [rrect(-158, 62, 158, oy1, q4 ? 16 : 9)], 13, 2, 10), A, 0, 0, D - 6); k.add(shapeGeo(rrect(-162, 58, 162, oy1 + 4, 11), [rrect(-157, 63, 157, oy1 - 1, 8)], 8, .8, 10), 'black', 0, 0, D - 12);
    if (!mg) k.add(shapeGeo(out, [], 6, 1, 8), A, 0, 0, -D + 3); k.add(rbox(2 * W - 30, H - 60, 2, .5), s.in, 0, H / 2 + 14, -D + 8);
    for (const x of [-1, 1]) {
      if (!mg) k.add(shapeGeo(rrect(-D + 4, 14, D - 8, H - 2, 4), [rrect(-150, 74, 150, oy1, 10)], 7, 1, 8), A, x * (W - 5), 0, 0, 0, PI / 2, 0);
      k.add(rbox(3, 60, 2 * D - 20, 1), s.in, x * (W - 12), 44, 0); k.add(rbox(3, 40, 2 * D - 20, 1), s.in, x * (W - 12), H - 26, 0);
      if (!mg) for (const z of [-D + 16, D - 18]) k.add(rbox(18, H - 34, 18, 3), s.in, x * (W - 18), H / 2 + 8, z);
      if (q4) for (const z of [-D + 5, D - 5]) k.add(cyl(9, H - 50, 24), A, x * (W - 8), H / 2 + 8, z);
      for (const z of [-140, 140]) k.add(bcyl(17, 12, 2), 'rubber', x * 150, 6, z);
      for (const [y, z] of [[40, 150], [40, -150], [H - 20, 150], [H - 20, -150]]) screw(k, x * (W - 1.5), y, z, x > 0 ? 'x' : '-x', 2.8);
    }
    k.add(rbox(2 * W - 20, 30, 2 * D - 24, 3), s.in, 0, 30, 0);
    k.add(shapeGeo(rrect(-W + 4, -D + 2, W - 4, D - 2, q4 ? 22 : 8), [rrect(-162, -168, 162, 164, 10)], 9, 1.4, 8), A, 0, H - 4.5, 0, -PI / 2);
    // back wall furniture: filter grille, chute, wiring cover
    k.add(rbox(110, 74, 6, 3), 'black', 88, 150, -D + 12); for (let i = 0; i < 9; i++) k.add(rbox(94, 3.2, 2, .8), 'dark', 88, 120 + i * 7.4, -D + 15.4);
    k.add(rbox(60, 180, 10, 3), 'blackp', -8, 200, -D + 12); for (const y of [120, 280]) for (const x of [-30, 14]) screw(k, x, y, -D + 17, 'z', 2.2);
    // Z: three lead screws and four rods, motors under the floor
    this.scr = [[-150, 128], [150, 128], [0, -150]]; for (const [x, z] of this.scr) { k.add(ring(11, 4.4, 16, 28, 1.4), 'alu', x, 54, z); k.add(rbox(30, 10, 30, 3), s.in, x, H - 62, z); }
    for (const [x, z] of [[-150, 104], [150, 104], [-26, -152], [26, -152]]) { k.add(cyl(4, 340, 24), 'chrome', x, 222, z); k.add(ring(8, 4, 8, 24, .8), 'black', x, 52, z); }
    // CoreXY drive: two motors at the back, belts down both sides, idlers in front
    for (const x of [-1, 1]) {
      nema(k, x * 158, NOZ + 78, -160, '-y', 40, 26); k.add(rbox(52, 5, 52, 2), 'alu', x * 158, NOZ + 80, -160);
      for (const dx of [-15.5, 15.5]) for (const dz of [-15.5, 15.5]) screw(k, x * 158 + dx, NOZ + 77, -160 + dz, '-y', 2.6);
      for (const y of [56, 66]) { k.add(rbox(1.4, 6, 326, .5), 'rubber', x * 179, NOZ + y, 2); k.add(rbox(1.4, 6, 326, .5), 'rubber', x * 165.6, NOZ + y, 2); k.add(ring(6.6, 2, 7.4, 24, .7), 'alu', x * 172.4, NOZ + y, 166); }
      k.add(rbox(24, 40, 18, 3), 'black', x * 171, NOZ + 61, 173); screw(k, x * 172.4, NOZ + 82, 166, 'y', 2.8); k.add(ring(6.6, 2, 18, 24, .7), 'alu', x * 158, NOZ + 61, -160);
      if (cube) { k.add(rbox(12, 8, 330, 1), 'steel', x * 172, NOZ + 36, 0); for (let i = 0; i < 12; i++) k.add(cyl(1.6, .5, 10), 'dark', x * 172, NOZ + 40.1, -150 + i * 27); } else k.add(cyl(5, 344, 28), 'chrome', x * 172, NOZ + 36, 0, PI / 2);
    }
    // glass
    const gm = this.glass = new THREE.MeshPhysicalMaterial({ color: q4 ? 0x3b4146 : 0x6d7a80, roughness: .05, transparent: true, opacity: q4 ? .10 : .07, depthWrite: false, specularIntensity: 1, envMapIntensity: 1.3 });
    const pane = (g, x, y, z, ry = 0, p = this.root) => { const m = new THREE.Mesh(g, gm); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 4; p.add(m); return m; };
    for (const x of [-1, 1]) pane(rbox(2 * 152, oy1 - 72, 2.4, .8), x * (W - 5), (74 + oy1) / 2, 0, PI / 2);
    this.lid = new THREE.Group(); this.root.add(this.lid);
    if (!q4 && !(cube && this.tools > 1)) { pane(rbox(338, 3, 344, 1), 0, H + 2.6, -2, 0, this.lid); const l = new Kit(); for (const x of [-1, 1]) l.add(rbox(10, 5, 346, 2), 'black', x * 170, H + 3, -2); for (const z of [-1, 1]) l.add(rbox(346, 5, 10, 2), 'black', 0, H + 3, -2 + z * 170); l.add(rbox(60, 6, 9, 2.5), s.fr, 0, H + 7, 150); this.extra.push(l.build(this.M, this.lid)); }
    if (cube && this.tools > 1) this.chimney(k);
    this.statics = k.build(this.M, this.root);
    // door, hinged on the right
    const d = this.doorG = new THREE.Group(); d.position.set(163, 0, D + 3); this.root.add(d); const dh = oy1 - 52, dk = new Kit();
    dk.add(shapeGeo(rrect(-326, 52, 0, oy1 + 8, 11), [rrect(-314, 64, -12, oy1 - 4, 6)], 5, 1, 8), 'black', 0, 0, 0); dk.add(rbox(8, 70, 14, 3), s.fr === 'coat' ? 'petg' : s.fr, -318, (oy1 + 60) / 2, 7); for (const y of [100, oy1 - 40]) dk.add(bcyl(5, 34, 1), 'steel', 2, y, -2);
    if (cube) dk.add(rbox(20, dh - 10, 2.2, .8), 'petg', -14, (oy1 + 60) / 2, 3.4);
    this.extra.push(dk.build(this.M, d)); pane(rbox(306, dh - 8, 2.4, .8), -163, (oy1 + 60) / 2, 0, 0, d);
    // lights inside
    const lm = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff0dc, emissiveIntensity: 4.2 }); const lb = new THREE.Mesh(rbox(6, 6, 150, 1.5), lm); lb.position.set(-W + 24, NOZ + 100, 40); this.root.add(lb); this.ledBar = lm;
  }
  frame(k, oy1) { // slotted aluminium extrusion, printed joints and a honeycomb skirt
    const ext = (len, ax, x, y, z) => { const r = ax === 'x' ? [0, 0, PI / 2] : ax === 'z' ? [PI / 2, 0, 0] : [0, 0, 0]; k.add(rbox(20, len, 20, 1.6), 'black', x, y, z, ...r); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = rbox(a ? .5 : 6.2, len - 2, a ? 6.2 : .5, .2); g.translate(a * 10, 0, b * 10); k.add(g, 'dark', x, y, z, ...r); } };
    const X = W - 10, Z = D - 2; for (const x of [-X, X]) { for (const z of [-Z, Z]) ext(H - 14, 'y', x, H / 2 + 7, z); for (const y of [54, H - 10]) ext(2 * Z - 20, 'z', x, y, 0); } for (const z of [-Z, Z]) for (const y of [54, H - 10]) ext(2 * X - 20, 'x', 0, y, z); ext(2 * X - 20, 'x', 0, oy1 + 6, Z);
    k.add(rbox(2 * W - 44, H - 72, 3, .6), 'inside', 0, H / 2 + 22, -Z - 9);
    for (const x of [-1, 1]) for (const z of [-Z, Z]) for (const y of [54, H - 10]) { const s = z > 0 ? 1 : -1, g = shapeGeo(poly([[-13, -13], [25, -13], [25, -3], [6, 6], [-3, 25], [-13, 25]]), [circ(14, -5, 2.6), circ(-5, 14, 2.6)], 5, 1); if (x > 0) g.scale(-1, 1, 1); if (y > 100) g.scale(1, -1, 1); if ((x > 0) !== (y > 100)) { const i = g.index; if (i) for (let q = 0; q < i.count; q += 3) { const a = i.getX(q); i.setX(q, i.getX(q + 2)); i.setX(q + 2, a); } else { const P = g.attributes; for (const nm in P) { const A = P[nm], n = A.itemSize, v = A.array; for (let q = 0; q < A.count; q += 3) for (let c = 0; c < n; c++) { const t = v[q * n + c]; v[q * n + c] = v[(q + 2) * n + c]; v[(q + 2) * n + c] = t; } } } } k.add(g, 'petg', x * X, y, z + s * 12.6); if (s > 0) { screw(k, x * (X - 14), y + (y > 100 ? 5 : -5), z + 15.4, 'z', 2.6); } }
    const hex = (x, y, r) => p => { for (let i = 0; i <= 6; i++) { const a = -i * PI / 3 + PI / 6, X2 = x + r * cos(a), Y2 = y + r * sin(a); i ? p.lineTo(X2, Y2) : p.moveTo(X2, Y2); } };
    const comb = (w) => { const h = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 40; i++) { const x = -w + 11 + i * 9.4 + (j & 1) * 4.7, y = 19 + j * 8.2; if (x > w - 9 || w > 160 && abs(x) < 66) continue; h.push(hex(x, y, 3.9)); } return shapeGeo(rrect(-w, 11, w, 44, 4), h, 4, .5, 4); };
    k.add(comb(W - 4), 'petg', 0, 0, Z + 9); for (const x of [-1, 1]) k.add(comb(150), 'petg', x * (W + 1), 0, 0, 0, PI / 2, 0);
    for (const x of [-1, 1]) for (const z of [-130, -45, 45, 130]) for (const y of [80, H - 34]) k.add(rbox(4, 16, 20, 1.6), 'petg', x * (W + .5), y, z);
  }
  chimney(k) { // tall vented cover that gives eight filament tubes room to bend
    const z0 = -30, h0 = H, h1 = H + 118, mat = 'coat'; const side = poly([[-150, h0], [150, h0], [96, h1], [-120, h1]]);
    for (const x of [-1, 1]) k.add(shapeGeo(side, [], 5, 1), mat, x * 150, 0, z0, 0, PI / 2, 0);
    k.add(rbox(300, 5, 218, 2), mat, 0, h1 - 1, z0 + 12); const a = Math.atan2(54, 118), L = Math.hypot(54, 118);
    k.add(shapeGeo(rrect(-150, 0, 150, L, 3), Array.from({ length: 14 }, (_, i) => rrect(-126 + i * 18.4, 30, -116 + i * 18.4, 60, 4)).concat(Array.from({ length: 14 }, (_, i) => rrect(-126 + i * 18.4, 72, -116 + i * 18.4, 102, 4))), 5, 1), mat, 0, h0, z0 - 150 + 12, 0, 0, 0);
    // front slope faces the player: smoked window so the tubes stay visible
    const g = new THREE.Mesh(rbox(296, L, 3, 1), new THREE.MeshPhysicalMaterial({ color: 0x30383c, roughness: .08, transparent: true, opacity: .32, depthWrite: false })); g.position.set(0, (h0 + h1) / 2, z0 + 124); g.rotation.x = -a; g.renderOrder = 4; this.root.add(g);
    for (const x of [-1, 1]) { k.add(rbox(70, 12, 40, 3), 'blackp', x * 200, H - 6, -60); }
    void sin; void cos;
  }
  bedBox(tex) {
    const k = new Kit(), s = this.st; // origin on the print surface
    k.add(shapeGeo(rrect(-127, -121, 127, 121, 6), [], 5, .6), 'alu', 0, -4.2, 0, PI / 2); k.add(shapeGeo(rrect(-122, -116, 122, 116, 4), [], 3, .3), 'pcb', 0, -8, 0, PI / 2);
    k.add(shapeGeo(rrect(-132, -126, 132, 126, 9), [rrect(-92, -96, 92, 96, 12)], 9, 1.4), s.fr === 'shellW' ? 'shell' : 'coat', 0, -21, 0, PI / 2);
    for (const [x, z] of [[-112, -104], [112, -104], [-112, 104], [112, 104]]) { k.add(cyl(3, 10, 14), 'steel', x, -13, z); k.add(bcyl(8, 7, 1), 'black', x, -28, z); }
    for (const x of [-1, 1]) { k.add(rbox(34, 14, 62, 3), 'alu', x * 144, -21, 116); k.add(ring(10, 4.4, 24, 28, 1), 'brass', x * 150, -16, 128); k.add(ring(9.4, 4.3, 30, 28, 1), 'steel', x * 150, -16, 104); k.add(ring(9.4, 4.3, 30, 28, 1), 'steel', x * 26, -16, -152); }
    k.add(rbox(78, 14, 36, 3), 'alu', 0, -21, -140); k.add(ring(10, 4.4, 24, 28, 1), 'brass', 0, -16, -150); k.add(rbox(38, 10, 16, 3), 'blackp', 70, -18, -130);
    for (const x of [-1, 1]) k.add(rbox(4, 3, 8, .8), 'steel', x * 60, 1.2, -118);
    this.bedParts = k.build(this.M, this.bed); this.makeSheet(tex, this.st.name);
    for (const [x, z] of this.scr) { const g = cyl(4, 340, 24); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(.8), 1)); const m = new THREE.Mesh(g, this.M.thread); m.position.set(x, 222, z); m.castShadow = m.receiveShadow = true; this.root.add(m); (this.threads = this.threads || []).push(m); }
  }
  beam() { // the X beam, riding on the side rails
    const k = new Kit(), cube = this.kind === 'cube', rod = cube ? 'chrome' : 'carbon';
    for (const y of [40, 86]) k.add(cyl(rod === 'carbon' ? 4.6 : 4, 330, 28), rod, 0, y, ROD_Z, 0, 0, PI / 2);
    for (const x of [-1, 1]) { k.add(rbox(28, 66, 40, 4), cube ? 'petg' : this.kind === 'q4' ? 'shell' : 'black', x * 170, 63, ROD_Z); k.add(rbox(20, 18, 52, 3), 'alu', x * 172, 36, ROD_Z); for (const dy of [-14, 24]) for (const dz of [-13, 13]) screw(k, x * 184, 63 + dy, ROD_Z + dz, x > 0 ? 'x' : '-x', 2.4); k.add(ring(6.4, 2, 7, 24, .7), 'alu', x * 164, 56, ROD_Z - 22); k.add(ring(6.4, 2, 7, 24, .7), 'alu', x * 164, 66, ROD_Z - 22); }
    for (const y of [56, 66]) k.add(rbox(326, 6, 1.4, .5), 'rubber', 0, y, ROD_Z - 28); this.gParts = k.build(this.M, this.gantry);
  }
  nozzleKit(k, sock = 'black') { k.add(cyl(4.1, 3, 6), 'brass', 0, 5.9, 0); k.add(new THREE.LatheGeometry([[0, 0], [.48, 0], [.55, .12], [2.9, 3.4], [3.05, 4.5]].map(p => new THREE.Vector2(...p)), 28), 'brass', 0, 0, 0); k.add(rbox(16, 10, 14, 2), sock, 0, 12.4, 0); k.add(rbox(14, 3, 12, 1), 'alu', 0, 18.4, 0); }
  makeFan(r, mat = 'black') { const f = new Kit(), hub = r * .42; f.add(bcyl(hub, 5, 1), mat, 0, 0, 0, PI / 2); for (let i = 0; i < 9; i++) { const b = new THREE.BoxGeometry(r - hub, 4.4, .8, 5, 1, 1); b.translate((r + hub) / 2, 0, 0); b.rotateX(.6); f.add(b, mat, 0, 0, 0, 0, 0, i / 9 * 2 * PI); } const g = new THREE.Group(); this.extra.push(f.build(this.M, g)); return g; }
  heads() {
    const c = this.car, kind = this.kind; this.tg = []; this.fans = []; this.dockX = [];
    this.blob = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35 })); this.blob.scale.set(0, 0, 0); this.blob.position.set(1.6, 3.4, 1.2); c.add(this.blob);
    if (kind === 'cube' && this.tools < 2 && !this.isMag) { const b = this.blob; this.carriage(); c.remove(b); const g = new THREE.Group(); this.root.add(g); this.tg.push(g); return; }
    const cover = (k, mat, w = 46, z = 8, dep = 38) => { const s = w / 46; k.add(shapeGeo(poly([[-23, 98], [23, 98], [25, 92], [25, 42], [12, 21], [8, 17.5], [-8, 17.5], [-12, 21], [-25, 42], [-25, 92]].map(p => [p[0] * s, p[1]])), [], dep, 2.6), mat, 0, 0, z); };
    if (kind === 'r1' || this.isMag && this.tools < 2) { const mg = this.isMag;
      const g = new THREE.Group(), k = new Kit(); this.root.add(g); this.nozzleKit(k, 'black'); cover(k, mg ? 'petg' : 'shell', 48, 4, 44); if (mg) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.add(rbox(9, 2.4, 3, 1), 'black', s * (19 - i * .5), 88 - i * 5.4, 33.5, 0, 0, -s * .5);
      k.add(shapeGeo(poly([[-18, 90], [18, 90], [20, 84], [20, 45], [11, 29], [-11, 29], [-20, 45], [-20, 84]]), [circ(0, 56, 13.6)], 6, 1.2, 20), 'black', 0, 0, 27); k.add(ring(14.4, 13.2, 1.6, 40, .3), 'alu', 0, 56, 30.4, PI / 2); k.add(loft([[-30, 46, 10, 15, 12], [-26, 32, 9, 14, 13], [-19, 20, 7, 10, 14], [-12, 11, 5, 5.5, 14], [-7.5, 7.4, 3.5, 3.2, 13]]), 'black'); if (!mg) k.add(rbox(8, 26, 14, 2.5), 'orange', -28, 74, 4);
      k.add(ring(5, 2.2, 9, 24, .8), 'alu', 6, 101, 0); k.add(rbox(20, 9, 26, 3), 'black', -10, 101, -4); this.extra.push(k.build(this.M, g)); const f = this.makeFan(12.8); f.position.set(0, 56, 26.6); g.add(f); this.fans.push(f); const l = label(256, 96, x => { x.font = F(700, 64); if (mg) return; x.fillText('R1', 18, 50); x.fillStyle = '#9fd8c9'; x.fillRect(104, 28, 120, 9); x.fillRect(104, 52, 74, 9); }, 21, 8); l.position.set(2, 80, 30.3); g.add(l); this.tg.push(g);
    }
    if (kind === 'q4') {
      this.dockX = [-105, -35, 35, 105]; this.dockX.forEach((dx, i) => { const g = new THREE.Group(), k = new Kit(); this.root.add(g); this.nozzleKit(k, 'black'); cover(k, 'black', 44, 11, 36);
        k.add(shapeGeo(rrect(-14, 34, 14, 62, 4), [circ(0, 48, 11.8)], 4, .8, 18), 'shell', 0, 0, 30); k.add(rbox(12, 7, 5, 2), 'yel', 0, 94, 30); k.add(rbox(4, 40, 3, 1), 'yel', -20, 62, 28.6); k.add(rbox(28, 12, 24, 3), 'shell', 0, 102, 6); k.add(ring(4.6, 2.2, 8, 20, .7), 'yel', 6, 111, 4);
        for (const [x, y] of [[-14, 92], [14, 92], [0, 26]]) k.add(new THREE.SphereGeometry(3.2, 18, 12), 'steel', x, y, -8.4); this.extra.push(k.build(this.M, g)); const f = this.makeFan(11); f.position.set(0, 48, 29.4); g.add(f); this.fans.push(f); const l = label(128, 128, x => { x.font = F(700, 104); x.textAlign = 'center'; x.fillText(i + 1, 64, 68); }, 13, 13); l.position.set(0, 76, 29.7); g.add(l); this.tg.push(g); void dx; });
      const k = new Kit(); k.add(shapeGeo(rrect(-25, 26, 25, 98, 5), [circ(-14, 92, 3.4), circ(14, 92, 3.4)], 20, 1.4), 'shell', 0, 0, -21); for (const y of [40, 86]) k.add(ring(10, 4.7, 50, 28, 1), 'alu', 0, y, ROD_Z, 0, 0, PI / 2); k.add(rbox(20, 12, 18, 3), 'yel', 0, 104, -20); this.cParts = k.build(this.M, c);
    }
    if (kind === 'cube' && this.tools > 1) { // induction head with slim passive tools
      this.dockX = Array.from({ length: 8 }, (_, i) => (i - 3.5) * 33 + (i > 3 ? 7 : -7)); this.dockX.forEach((dx, i) => { const g = new THREE.Group(), k = new Kit(); this.root.add(g); k.add(cyl(3.6, 3, 6), 'brass', 0, 5.4, 0); k.add(new THREE.LatheGeometry([[0, 0], [.48, 0], [.55, .12], [2.6, 3.2], [2.8, 4]].map(p => new THREE.Vector2(...p)), 24), 'brass'); k.add(cyl(2.7, 15, 18), 'steel', 0, 14, 0); k.add(cyl(1.7, 10, 14), 'alu', 0, 25, 0); for (let j = 0; j < 4; j++) k.add(ring(6, 1.6, 1.4, 24, .3), 'alu', 0, 31 + j * 3.2, 0);
        k.add(rbox(17, 48, 11, 3), 'blackp', 0, 70, 2); k.add(rbox(11, 10, 12, 2), 'blackp', 0, 43, 1); k.add(rbox(13, 4, 12, 1.4), 'petg', 0, 91, 2); k.add(ring(4, 2.1, 12, 20, .7), 'black', 0, 98, 1); this.extra.push(k.build(this.M, g)); const l = label(96, 96, x => { x.fillStyle = '#25c3b8'; x.font = F(700, 84); x.textAlign = 'center'; x.fillText(i + 1, 48, 52); }, 10, 10); l.position.set(0, 74, 7.7); g.add(l); this.tg.push(g); });
      const k = new Kit(); k.add(shapeGeo(rrect(-27, 22, 27, 100, 5), [], 20, 1.4), 'blackp', 0, 0, -20); for (const y of [40, 86]) k.add(ring(9.5, 4.1, 54, 28, 1), 'blackp', 0, y, ROD_Z, 0, 0, PI / 2);
      k.add(shapeGeo(poly([[10, 28], [27, 28], [30, 34], [30, 92], [25, 98], [10, 98]]), [], 26, 1.4), 'white', 0, 0, 3); k.add(shapeGeo(poly([[-10, 40], [-24, 40], [-27, 46], [-27, 84], [-23, 90], [-10, 90]]), [], 22, 1.4), 'white', 0, 0, 1); for (const [x, y] of [[20, 80], [20, 54]]) { k.add(ring(8.4, 2, 6, 30, .8), 'brass', x, y, 18, PI / 2); k.add(bcyl(2.6, 9, .6), 'steel', x, y, 18, PI / 2); } k.add(rbox(8, 30, 9, 2.5), 'orange', -22, 62, 14);
      for (const s of [-1, 1]) k.add(rbox(4, 17, 6, 1.5), 'white', s * 11.6, 23, -4); for (let i = 0; i < 4; i++) k.add(new THREE.TorusGeometry(7.6, 1.15, 10, 40), 'coil', 0, 10.6 + i * 2.7, 0, PI / 2); for (const s of [-1, 1]) k.add(tube([[s * 5.4, 11.6 + (s > 0 ? 7 : 0), -5.4], [s * 7, 20, -9], [s * 7, 30, -11]], 1.1, 16, 8), 'coil');
      const coil = this.coil = this.M.brass.clone(); coil.onBeforeCompile = this.M.brass.onBeforeCompile; coil.customProgramCacheKey = this.M.brass.customProgramCacheKey; coil.userData = { ...this.M.brass.userData }; coil.color.set(0xb8683a); coil.emissive.set(0xff5a14); coil.emissiveIntensity = 0; this.cParts = k.build({ ...this.M, coil }, c);
    }
    if (this.dockX.length) { // dock rail across the back
      const k = new Kit(), z = -this.dockY, y = NOZ, n = this.dockX.length; k.add(rbox(300, 46, 6, 2), this.kind === 'q4' ? 'shell' : 'coat', 0, y + 122, z - 26); k.add(rbox(300, 8, 40, 2), this.kind === 'q4' ? 'shell' : 'coat', 0, y + 116, z - 10);
      this.dockX.forEach(x => { k.add(rbox(n > 4 ? 14 : 30, 6, 20, 1.5), this.kind === 'q4' ? 'yel' : 'petg', x, y + 111, z + 2); screw(k, x, y + 134, z - 23, 'z', 2.4); screw(k, x, y + 124, z - 23, 'z', 2.4); });
      this.extra.push(k.build(this.M, this.root)); this.home(0);
    }
  }
  home(i) { this.active = i; this.tg.forEach((g, j) => { if (j !== i) this.dock(j); }); }
  dock(j) { if (this.dockX.length) this.tg[j].position.set(this.dockX[j], NOZ + (this.kind === 'q4' ? 0 : 6), -this.dockY); }
  spools() {
    const k = new Kit(), n = this.o.spools || 1; this.slots = []; this.lines = [];
    const at = n === 1 ? [[1, 268, 14]] : [[-1, 330, 30], [-1, 126, 30], [1, 330, 30], [1, 126, 30]];
    if (this.o.feeder) { // four spools under a smoked lid on top
      const Y = H + 8, fk = new Kit(); fk.add(rbox(372, 62, 236, 14, 4), 'shell', 0, Y + 32, -30); fk.add(rbox(340, 6, 206, 3), 'dark', 0, Y + 62, -30); for (let i = 0; i < 4; i++) { fk.add(rbox(60, 18, 14, 4), 'black', -126 + i * 84, Y + 34, 92); fk.add(cyl(2.2, 8, 12), 'white', -126 + i * 84, Y + 34, 100, PI / 2); } this.extra.push(fk.build(this.M, this.root));
      for (let i = 0; i < 4; i++) { const s = makeSpool(this.M, 0x888888, .8, i); s.group.rotation.z = PI / 2; const g = new THREE.Group(); g.add(s.group); g.position.set(-126 + i * 84, Y + 116, -30); this.root.add(g); this.slots.push(s); this.lines.push(null); if (!i) this.spool.position.copy(g.position); }
      const lm = new THREE.MeshPhysicalMaterial({ color: 0x20262a, roughness: .06, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }); const cg = new THREE.CylinderGeometry(116, 116, 364, 56, 1, true, -PI / 2, PI); cg.rotateZ(PI / 2); cg.rotateX(-PI / 2 * 0); const lid = new THREE.Mesh(cg, lm); lid.position.set(0, Y + 62, -30); lid.rotation.x = 0; lid.renderOrder = 5; this.root.add(lid); this.feedLid = lid; this.lid.visible = false; this.spoolObj = this.slots[0]; this.hParts = null; return;
    }
    at.slice(0, n).forEach(([s, y, z], i) => { const x = s * (W + 46); k.add(bcyl(12, 84, 2), 'blackp', s * (W + 40), y, z, 0, 0, PI / 2); k.add(ring(17, 10, 6, 32, 1), this.kind === 'q4' ? 'yel' : this.kind === 'cube' ? 'petg' : 'shell', s * (W + 84), y, z, 0, 0, PI / 2); k.add(rbox(8, 44, 44, 4), 'blackp', s * (W + 3), y, z);
      const o = makeSpool(this.M, 0x888888, [.86, .7, .78, .6][i], i); o.group.rotation.z = PI / 2; const g = i ? new THREE.Group() : this.spool; if (i) this.root.add(g); g.add(o.group); g.position.set(x, y - 14, z); this.slots.push(o);
      const m = new THREE.MeshPhysicalMaterial({ color: 0x888888, roughness: .35 }), top = this.kind === 'cube' && this.tools > 1 ? [[s * 200, H + 6, -60], [s * 176, H + 84, -60], [s * 130, H + 70, -50]] : [[s * (W + 20), H - 60, -130], [s * (W + 4), H - 40, -D - 12], [s * 130, H - 30, -D - 14]];
      const t = new THREE.Mesh(tube([[x, y - 14 + o.radius * .5, z - o.radius * .86], [x, max(y + o.radius * .8, y + 60), z - o.radius * 1.02], ...top], .95, 80, 8), m); t.castShadow = true; this.root.add(t); this.lines.push(m); });
    this.spoolObj = this.slots[0]; this.hParts = k.build(this.M, this.root);
  }
  front() {
    const g = this.lcdG = new THREE.Group(), kind = this.kind, k = new Kit(); this.root.add(g); const scr = new THREE.Mesh(new THREE.PlaneGeometry(kind === 'cube' ? 52 : 60, kind === 'cube' ? 29.2 : 33.75), this.screenTex()); this.screen = scr;
    if (kind === 'r1') { g.position.set(-126, H - 21, D + 1); k.add(rbox(70, 39, 4, 3), 'dark', 0, 0, 0); scr.position.z = 2.3; } else if (kind === 'q4') { g.position.set(122, H - 32, D + 1); k.add(rbox(70, 42, 4, 4), 'dark', 0, 0, 0); scr.position.z = 2.3; }
    else { g.position.set(0, 34, D + 12); g.rotation.x = -.42; k.add(rbox(110, 42, 20, 5), 'black', 0, 0, 0); k.add(bcyl(8, 9, 1.2, 32), 'petg', 41, 0, 12, PI / 2); k.add(rbox(3, 28, 1.4, .6), 'petg', -48, 0, 10); scr.position.set(-9, 0, 10.3); }
    g.add(scr); this.lParts = k.build(this.M, g);
    const s = this.st, l = label(1024, 128, (c) => { c.fillStyle = kind === 'q4' ? '#2a2d2f' : '#d7dad8'; c.letterSpacing = kind === 'q4' ? '1px' : '16px'; c.font = F(kind === 'q4' ? 700 : 600, 88); c.fillText(s.name, 6, 68); }, 128, 16); if (kind === 'cube') l.position.set(-84, H - 23, D + (this.isMag ? 13.4 : 1.1)); if (this.isMag && this.o.serial) { const p = label(256, 72, (c) => { c.fillStyle = '#b9bcbd'; c.beginPath(); c.roundRect(2, 2, 252, 68, 10); c.fill(); c.fillStyle = '#1a1c1e'; c.font = F(700, 50); c.textAlign = 'center'; c.fillText(this.o.serial, 128, 38); for (const x of [14, 242]) { c.beginPath(); c.arc(x, 36, 5, 0, 7); c.fill(); } }, 50, 14); p.position.set(118, H - 23, D + 13.5); this.root.add(p); } if (kind === 'cube') void 0; else if (kind === 'r1') l.position.set(6, H - 21, D + 1.1); else l.position.set(-104, H - 32, D + 1.1); this.root.add(l);
  }
  dynamicBox() {
    this.dynamic(); this.bedCable.m.visible = false; this.fil.m.visible = false; const n = this.tg.length; this.ptfe = [];
    const pm = this.M.ptfe || (this.M.ptfe = new THREE.MeshPhysicalMaterial({ color: 0xd8dcda, roughness: .35, transparent: true, opacity: .62 }));
    if (this.kind === 'q4') { this.cable.m.visible = false; const mk = this.mkTube; for (let i = 0; i < n; i++) this.ptfe.push({ ...mk(4.2, 40, 10, this.M.braid), i }); }
    else if (n > 1) { for (let i = 0; i < n; i++) this.ptfe.push({ ...this.mkTube(2, 40, 8, pm), i }); }
    else this.ptfe.push({ ...this.mkTube(2, 40, 8, pm), i: 0 });
    this.set(0, 0, 40); for (let i = 0; i < n; i++) this.tubeFor(i);
  }
  tubeFor(i) {
    const t = this.ptfe[i]; if (!t || !this.tg[i]) return; const p = this.tg[i].position, q4 = this.kind === 'q4', ty = p.y + (q4 ? 108 : this.kind === 'cube' && this.tools < 2 ? 142 : 103);
    if (this.kind === 'cube' && this.tools > 1) { const s = i < 4 ? -1 : 1, e = i < 4 ? i : 7 - i; this.bendTube(t, [[p.x, ty, p.z + 1], [p.x, ty + 34, p.z], [lerp(p.x, s * 80, .4), H + 62 + e * 7, p.z * .5 - 20], [s * 118, H + 88 - e * 5, -58], [s * 152, H + 66 - e * 9, -64], [s * 190, H + 30, -60 - e * 6]]); return; }
    if (q4) { const ax = this.dockX[i], far = abs(p.z + this.dockY); this.bendTube(t, [[p.x + 2, ty, p.z + 4], [p.x + 2, ty + 34, p.z + 2], [lerp(p.x, ax, .5), H + 112 - far * .16, lerp(p.z, -150, .55)], [ax, H + 60, -164], [ax, NOZ + 140, -168]]); return; }
    this.bendTube(t, [[p.x + 6, ty, p.z], [p.x + 6, ty + 14, p.z - 6], [p.x * .5 + 40, min(H - 8, ty + 22), lerp(p.z, -160, .55)], [120, H - 34, -168], [130, H - 48, -180]]);
  }
  set(x, y, z, sway = 0) {
    this.pos.x = x; this.pos.y = y; this.pos.z = z; this.car.position.x = x; this.gantry.position.set(0, NOZ, -y); this.bed.position.set(0, NOZ - z, 0); this.M.thread.userData.uniforms.uRot.value = 0; if (this.threads) for (const t of this.threads) t.rotation.y = z / 8 * 2 * PI;
    if (this.active >= 0 && this.tg[this.active]) this.tg[this.active].position.set(x, NOZ, -y); if (!this.ptfe) return;
    this.tubeFor(this.active >= 0 ? this.active : 0);
    if (this.kind !== 'q4') { const y0 = NOZ + (this.kind === 'cube' && this.tools < 2 ? 146 : 100), top = this.kind === 'cube' && this.tools > 1 ? H + 40 : min(H - 12, y0 + 30); this.bendTube(this.cable, [[x - 12, y0, -y - 26], [x - 14, y0 + 16, -y - 34], [x * .6 - 20, top, lerp(-y, -170, .55)], [-60, top - 6, -168], [-70, H - 60, -178]]); }
    void sway;
  }
  // full tool change, driven by the print clock so scrubbing and fast forward stay in step
  swapTo(u, from, to, px, py) {
    if (!this.dockX.length) { // one nozzle: go to the chute, purge the old colour, wipe, return
      const cx = -128, cy = 118; let x = px, y = py; if (u < .06) { const t = sm(u / .06); x = lerp(px, cx, t); y = lerp(py, cy, t); } else if (u < .94) { x = cx + (u > .8 ? 9 * sin(u * 260) * (1 - abs(u - .87) / .07) : 0); y = cy; } else { const t = sm((u - .94) / .06); x = lerp(cx, px, t); y = lerp(cy, py, t); }
      const b = u > .3 && u < .8 ? (u - .3) * 2 * 6 % 1 : 0; this.blob.scale.set(b * 4.2, b * 3.4, b * 4.2); return { x, y, ev: u < .3 ? 0 : u < .8 ? 1 : 2 };
    }
    const f = this.dockX[from], t = this.dockX[to], A = 92, B = this.dockY, K = [[0, px, py], [.16, f, A], [.28, f, B], [.35, f, B], [.44, f, A], [.55, t, A], [.65, t, B], [.72, t, B], [.83, t, A], [1, px, py]]; let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], v = sm((u - a[0]) / (b[0] - a[0])); const act = u < .315 ? from : u < .685 ? -1 : to;
    if (act !== this.active) { const old = this.active; this.active = act; if (old >= 0) { this.dock(old); this.tubeFor(old); } }
    if (this.coil) this.coil.emissiveIntensity = u > .685 ? 2.6 * Math.exp(-90 * (u - .8) * (u - .8)) : 0;
    return { x: lerp(a[1], b[1], v), y: lerp(a[2], b[2], v), ev: act === from ? 0 : act < 0 ? 1 : 2 };
  }
  setTool(i) { if (!this.dockX.length || this.active === i || !this.tg[i]) return; const o = this.active; this.active = i; if (o >= 0) { this.dock(o); this.tubeFor(o); } }
  door(open) { this.doorT = open ? 1.9 : 0; }
  update(dt, st) { for (const f of this.fans) f.rotation.z += dt * (st.fan ? 44 : 18); if (this.fan1) { this.fan1.rotation.z += dt * 47; this.fan2.rotation.z += dt * (st.fan ? 39 : 0); } this.doorA += (this.doorT - this.doorA) * (1 - Math.exp(-dt * 3)); this.doorG.rotation.y = this.doorA; }
  surf() { return NOZ - this.pos.z; }
  plateZ() { return 0; }
  tip(v) { return v.set(this.pos.x, NOZ, -this.pos.y); }
  views() { return { menu: { x: -120, y: 262, z: 0, d: 1120, a: -.36, p: .15, f: 30 }, board: { x: 20, y: 268, z: 0, d: 1230, a: -.34, p: .15, f: 30 }, wipe: { x: 0, y: 176, z: 10, d: 560, a: -.10, p: .50, f: 30 }, heat: { x: -20, y: 292, z: 20, d: 520, a: -.34, p: .10, f: 30 } }; }
  wide(h) { return { x: 0, y: NOZ - 6 - h * .34, z: 0, d: 340 + h * 1.8, a: -.20, p: .13, f: 30 }; }
  park(h) { return { x: -118, y: 98, z: h }; }
  popPose(e, v) { return v.set(0, 24 * e, 350 * e); }
  popView(h) { return { x: 0, y: this.surf() + 30, z: 360, d: 520 + h, a: -.14, p: .22, f: 30 }; }
  poses() { return { idle: { x: -104, y: 100, z: 110 }, wipe: { x: -112, y: 112, z: 176 }, heat: { x: -110, y: -92, z: 32 }, cool: h => ({ x: -112, y: 112, z: min(250, h + 90) }) }; }
  spot(t, v, b) { return t === 'tangle' ? v.set(this.spool.position.x + (this.o.feeder ? 0 : 36), this.spool.position.y + 10, this.spool.position.z + 70) : t === 'blob' ? v.set(this.pos.x + 2, NOZ + 5, -this.pos.y + 4) : t === 'belt' ? v.set(-172, NOZ + 60, 120) : v.set(b[0], this.surf() + 1, -b[2]); }
  faultView(t) { const s = this.spool.position; return { tangle: { x: s.x * .8, y: s.y, z: s.z, d: 560, a: s.x > 50 ? .55 : -.4, p: .14 }, blob: { d: 130, a: -.2, p: .08 }, belt: { x: -130, y: NOZ + 40, z: 90, d: 400, a: -.22, p: .16 }, lift: { d: 170, a: .4, p: .16 }, loose: { x: 0, y: NOZ - 20, z: 0, d: 380, a: -.3, p: .16 } }[t]; }
  motorSpeeds(vx, vy) { return [vx + vy, vx - vy]; } // CoreXY: both motors share every move
}
