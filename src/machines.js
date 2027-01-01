// The enclosed machines: CoreXY motion, a bed that drops as the part grows,
// and on two of them a row of docked tools for clean multi-color work.
import * as THREE from 'three';
import { Kit } from './core.js';
import { canvasTex } from './textures.js';
import { Printer, rbox, cyl, bcyl, ring, tube, shapeGeo, rrect, circ, poly, screw, nema, loft, makeSpool, tint, ROD_Z } from './printer.js';

const { PI, sin, cos, max, min, abs } = Math;
export const W = 196, D = 190, H = 458, NOZ = 318;
export const lerp = (a, b, t) => a + (b - a) * t, sm = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * t * (t * (6 * t - 15) + 10); };
export const label = (w, h, fn, mw, mh) => { const t = canvasTex(w, h, (c, a, b) => { c.clearRect(0, 0, a, b); c.fillStyle = '#e4e6e4'; c.textBaseline = 'middle'; fn(c, a, b); }); return new THREE.Mesh(new THREE.PlaneGeometry(mw, mh), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })); };
export const F = (w, s) => `${w} ${s}px "Barlow Condensed",sans-serif`;

export class BoxPrinter extends Printer {
  constructor(renderer, M, tex, q, opt) { BoxPrinter.o = opt; super(renderer, M, tex, q); }
  assemble(tex) {
    const o = this.o = BoxPrinter.o; this.st = { r1: { fr: 'shell', in: 'inside', name: 'RATTAN  R1', acc: '#9fd8c9' }, cube: { fr: 'coat', in: 'inside', name: 'KESTREL CUBE', acc: '#23b8ae' }, q4: { fr: 'shellW', in: 'shell', name: 'Clackmaker Q4', acc: '#e6ab08' }, mag: { fr: 'blackp', in: 'inside', name: 'MAGPIE', acc: o.accent }, smooth: { fr: 'shell', in: 'inside', name: 'SMOOTHIE', acc: '#5aa9ff', tag: 'CARBON', c: 0x3a4350, trim: 0x2f7fe0 }, cutie: { fr: 'shell', in: 'inside', name: 'CUTIE PLUS', acc: '#ff8a3d', tag: 'PLUS', c: 0x17181a, trim: 0xf0702a }, cubep: { fr: 'coat', in: 'inside', name: 'KESTREL CUBE+', acc: '#23b8ae' }, h3o: { fr: 'shell', in: 'inside', name: 'RATTAN  H3O', acc: '#46d39a', c: 0x9aa2a6, trim: 0x2fbf86 } }[o.kind]; this.v = o.kind; this.h3 = o.kind === 'h3o'; this.kind = o.kind === 'mag' || o.kind === 'cubep' || this.h3 ? 'cube' : this.st.c ? 'r1' : o.kind; this.isMag = o.kind === 'mag';
    if (this.st.c) this.M = { ...this.M, shell: tint(this.M, 'shell', this.st.c), orange: tint(this.M, 'orange', this.st.trim) };
    if (this.h3) this.M = { ...this.M, coat: tint(this.M, 'shell', 0x5b6266), petg: tint(this.M, 'orange', 0x2fbf86) };
    if (o.kind === 'cubep') this.M = { ...this.M, coat: tint(this.M, 'coat', 0xd9dcd8) };
    if (this.isMag) { const b = this.M.petg, m = b.clone(); m.onBeforeCompile = b.onBeforeCompile; m.customProgramCacheKey = b.customProgramCacheKey; m.userData = { ...b.userData }; m.color.set(o.accent); this.M = { ...this.M, petg: m, coat: this.M.blackp, shell: this.M.blackp }; } this.extra = []; this.ports = [];
    this.tools = o.tools || 1; this.dockY = 146; this.mt = this.tools > 1; this.rz = !this.mt ? ROD_Z : this.kind === 'q4' ? 24 : 22; // a tool changer carries its beam and carriage in front of the tool, so it can reach the row at the back without crossing it
    this.doorA = 1.9; this.doorT = 1.9;
    this.shell(); this.bedBox(tex); this.beam(); this.heads(); this.spools(); this.front(); this.dynamicBox();
    this.mount = { touch: [this.root, o.kind === 'q4' ? 118 : -118, H + 40, D - 24, o.kind === 'q4' ? -.12 : .12, 1], jet: [this.car, 26, 58, 8], claw: [this.car, this.kind === 'cube' && !this.isMag && this.tools < 2 ? 6 : 0, this.kind === 'cube' && !this.isMag && this.tools < 2 ? 108 : 74, this.kind === 'cube' && !this.isMag && this.tools < 2 ? 25 : 32], bar: [this.root, 0, H - 48, D - 32, 270], barI: 26000, halo: [this.root, 0, 36, D + 5, 210], breath: [this.root, -112, 96, -164] };
    if (this.mt && o.kind === 'q4') { this.mount.jets = this.tg.map(g => [g, 22, 54, -9]); this.mount.claw = [this.car, -9, 60, 37, .72]; } else if (this.mt) { this.mount.jet = [this.car, 20, 58, 47, -1.15]; this.mount.claw = [this.car, 8, 62, 43]; } else if ((this.kind !== 'cube' || this.isMag) && !(this.isMag && this.tools > 1)) { this.mount.jets = [[this.tg[0], 28, 56, 8]]; this.mount.claws = [[this.tg[0], 0, 74, 33.5, .8]]; }
  }
  shell() {
    const k = new Kit(), s = this.st, q4 = this.kind === 'q4', cube = this.kind === 'cube' && !this.h3, mg = this.isMag, A = s.fr, sm_ = this.v === 'smooth', cu = this.v === 'cutie', r = cube ? 4 : sm_ ? 34 : q4 ? 26 : 12;
    const out = cube || cu ? poly([[-W, 34], [-W + 20, 12], [W - 20, 12], [W, 34], [W, H - 24], [W - 24, H], [-W + 24, H], [-W, H - 24]]) : rrect(-W, 12, W, H, r);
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
    this.scr = [[-150, 128], [150, 128], [0, -150]]; for (const [x, z] of this.scr) { k.add(ring(11, 4.4, 16, 28, 1.4), 'alu', x, 54, z); }
    { // rods and screws end just above the bed's highest point, below the beam and the docked nozzles
      for (const x of [-1, 1]) { k.add(rbox(28, 4, 44, 1), s.in, x * 170, 319, 116); for (const z of [104, 128]) k.add(ring(5.5, 3.9, 4, 24, .5), 'alu', x * 150, 319, z); } k.add(rbox(66, 4, 17, 1), s.in, 0, 319, -166.5); for (const [x, z] of [[-26, -152], [0, -150], [26, -152]]) k.add(ring(5.5, 3.9, 4, 24, .5), 'alu', x, 319, z); }
    for (const [x, z] of [[-150, 104], [150, 104], [-26, -152], [26, -152]]) { const L = 268; k.add(cyl(4, L, 24), 'chrome', x, 52 + L / 2, z); k.add(ring(8, 4, 8, 24, .8), 'black', x, 52, z); }
    // CoreXY drive: two motors at the back, belts down both sides, idlers in front
    for (const x of [-1, 1]) {
      nema(k, x * 158, NOZ + 78, -160, '-y', 40, 26); k.add(rbox(52, 5, this.mt ? 44 : 52, 2), 'alu', x * 158, NOZ + 80, this.mt ? -163 : -160);
      for (const dx of [-15.5, 15.5]) for (const dz of [-15.5, 15.5]) screw(k, x * 158 + dx, NOZ + 77, -160 + dz, '-y', 2.6);
      for (const y of [56, 66]) { k.add(rbox(1.4, 6, 326, .5), 'rubber', x * 179, NOZ + y, 2); k.add(rbox(1.4, 6, 326, .5), 'rubber', x * 165.6, NOZ + y, 2); k.add(ring(6.6, 2, 7.4, 24, .7), 'alu', x * 172.4, NOZ + y, 166); }
      k.add(rbox(24, 40, 18, 3), 'black', x * 171, NOZ + 61, 173); screw(k, x * 172.4, NOZ + 82, 166, 'y', 2.8); k.add(ring(6.6, 2, 18, 24, .7), 'alu', x * 158, NOZ + 61, -160);
      if (cube) { k.add(rbox(12, 8, 330, 1), 'steel', x * 172, NOZ + 36, 0); for (let i = 0; i < 12; i++) k.add(cyl(1.6, .5, 10), 'dark', x * 172, NOZ + 40.1, -150 + i * 27); } else k.add(cyl(5, 344, 28), 'chrome', x * 172, NOZ + 36, 0, PI / 2);
    }
    if (sm_) { // the big side fan everybody hears, behind a round grille, and a blue stripe down the front
      for (let i = 0; i < 5; i++) k.add(ring(54 - i * 10, 51.4 - i * 10, 3, 48, .6), 'black', -W - 1.5, 176, 60, 0, 0, PI / 2); for (let i = 0; i < 3; i++) k.add(rbox(2.4, 108, 3.4, 1), 'black', -W - 1.5, 176, 60, i * PI / 3, 0, 0);
      k.add(ring(60, 53, 9, 56, 2), 'blackp', -W + 1, 176, 60, 0, 0, PI / 2); const f = this.bigFan = this.makeFan(50, 'shell'); f.position.set(-W + 6, 176, 60); f.rotation.order = 'YXZ'; f.rotation.y = PI / 2; this.root.add(f); this.fans0 = [f];
      k.add(rbox(4, H - 96, 2, .8), 'orange', -W + 11, H / 2 + 4, D + 1);
    }
    if (cu) { // orange trim round the door and vents above the heater
      k.add(shapeGeo(rrect(-167, 53, 167, oy1 + 9, 12), [rrect(-163.6, 56.4, 163.6, oy1 + 5.6, 10)], 2, .5, 10), 'orange', 0, 0, D + 1.4); for (let i = 0; i < 6; i++) k.add(rbox(26, 3, 1.4, .6), 'black', -W + 34, 24 + i * 5, D + 1);
    }
    if (this.v === 'cubep') { this.vent = []; for (const x of [-1, 1]) for (let i = 0; i < 4; i++) { const v = new THREE.Group(), q = new Kit(); q.add(rbox(2.4, 9, 220, 1), 'petg', 0, -4.5, 0); v.position.set(x * (W + 1), H - 14 - i * 10.5, 0); v.userData.s = x; this.root.add(v); this.extra.push(q.build(this.M, v)); this.vent.push(v); } }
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
    dk.add(shapeGeo(rrect(-326, 52, 0, oy1 + 8, 11), [rrect(-314, 64, -12, oy1 - 4, 6)], 5, 1, 8), 'black', 0, 0, 0); dk.add(rbox(8, sm_ ? 190 : 70, 14, 3), s.fr === 'coat' ? 'petg' : s.c ? 'orange' : s.fr, -318, (oy1 + 60) / 2, 7); for (const y of [100, oy1 - 40]) dk.add(bcyl(5, 34, 1), 'steel', 2, y, -2);
    if (cube) dk.add(rbox(20, dh - 10, 2.2, .8), 'petg', -14, (oy1 + 60) / 2, 3.4);
    this.extra.push(dk.build(this.M, d)); pane(rbox(306, dh - 8, 2.4, .8), -163, (oy1 + 60) / 2, 0, 0, d);
    // lights inside
    const lm = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xfff0dc, emissiveIntensity: 4.2 }); const lb = new THREE.Mesh(rbox(6, 6, 150, 1.5), lm); lb.position.set(-W + 24, NOZ + 100, 40); this.root.add(lb); this.ledBar = lm;
  }
  frame(k, oy1) { // slotted aluminum extrusion, printed joints and a honeycomb skirt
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
    if (this.v === 'cubep') { k.add(rbox(44, 9, 8, 2), 'petg', 92, -3, -129); for (let i = 0; i < 7; i++) k.add(cyl(1.5, 6, 10), 'white', 77 + i * 5, 4, -129); } // the nozzle wiper
    this.bedParts = k.build(this.M, this.bed); this.makeSheet(tex, this.st.name);
    for (const [x, z] of this.scr) { const L = 268, g = cyl(4, L, 24); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(.8), 1)); const m = new THREE.Mesh(g, this.M.thread); m.position.set(x, 52 + L / 2, z); m.castShadow = m.receiveShadow = true; this.root.add(m); (this.threads = this.threads || []).push(m); }
  }
  beam() { // the X beam, riding on the side rails
    const k = new Kit(), cube = this.kind === 'cube', rod = cube ? 'chrome' : 'carbon', Z = this.rz, mt = this.mt, B = mt ? 0 : -28, dz0 = mt ? 8 : 13, px = mt ? 154 : 164, P = mt ? Z : Z - 22;
    for (const y of [40, 86]) k.add(cyl(rod === 'carbon' ? 4.6 : 4, 330, 28), rod, 0, y, Z, 0, 0, PI / 2);
    for (const x of [-1, 1]) { k.add(rbox(mt ? 26 : 28, mt ? 62 : 66, mt ? 24 : 40, 4), cube ? 'petg' : this.kind === 'q4' ? 'shell' : 'black', x * (mt ? 169 : 170), mt ? 62 : 63, Z); k.add(rbox(20, 18, 52, 3), 'alu', x * 172, 36, Z); for (const dy of [-14, 24]) for (const dz of [-dz0, dz0]) screw(k, x * (mt ? 182 : 184), 63 + dy, Z + dz, x > 0 ? 'x' : '-x', 2.4); k.add(ring(6.4, 2, 7, 24, .7), 'alu', x * px, 56, P); k.add(ring(6.4, 2, 7, 24, .7), 'alu', x * px, 66, P); }
    for (const y of [56, 66]) k.add(rbox(mt ? 306 : 326, 6, 1.4, .5), 'rubber', 0, y, Z + B); this.gParts = k.build(this.M, this.gantry);
  }
  nozzleKit(k, sock = 'black') { k.add(cyl(4.1, 3, 6), 'brass', 0, 5.9, 0); k.add(new THREE.LatheGeometry([[0, 0], [.48, 0], [.55, .12], [2.9, 3.4], [3.05, 4.5]].map(p => new THREE.Vector2(...p)), 28), 'brass', 0, 0, 0); k.add(rbox(16, 10, 14, 2), sock, 0, 12.4, 0); k.add(rbox(14, 3, 12, 1), 'alu', 0, 18.4, 0); }
  makeFan(r, mat = 'black') { const f = new Kit(), hub = r * .42; f.add(bcyl(hub, 5, 1), mat, 0, 0, 0, PI / 2); for (let i = 0; i < 9; i++) { const b = new THREE.BoxGeometry(r - hub, 4.4, .8, 5, 1, 1); b.translate((r + hub) / 2, 0, 0); b.rotateX(.6); f.add(b, mat, 0, 0, 0, 0, 0, i / 9 * 2 * PI); } const g = new THREE.Group(); this.extra.push(f.build(this.M, g)); return g; }
  heads() {
    const c = this.car, kind = this.kind; this.tg = []; this.fans = [...(this.fans0 || [])]; this.dockX = [];
    this.blob = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35 })); this.blob.scale.set(0, 0, 0); this.blob.position.set(1.6, 3.4, 1.2); c.add(this.blob);
    if (kind === 'cube' && this.tools < 2 && !this.isMag) { const b = this.blob; this.carriage(); c.remove(b); const g = new THREE.Group(); this.root.add(g); this.tg.push(g); return; }
    const cover = (k, mat, w = 46, z = 8, dep = 38) => { const s = w / 46; k.add(shapeGeo(poly([[-23, 98], [23, 98], [25, 92], [25, 42], [12, 21], [8, 17.5], [-8, 17.5], [-12, 21], [-25, 42], [-25, 92]].map(p => [p[0] * s, p[1]])), [], dep, 2.6), mat, 0, 0, z); };
    if (kind === 'r1' || this.isMag && this.tools < 2) { const mg = this.isMag;
      const g = new THREE.Group(), k = new Kit(); this.root.add(g); this.nozzleKit(k, 'black'); cover(k, mg ? 'petg' : 'shell', 48, 4, 44); if (mg) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.add(rbox(9, 2.4, 3, 1), 'black', s * (19 - i * .5), 88 - i * 5.4, 33.5, 0, 0, -s * .5);
      k.add(shapeGeo(poly([[-18, 90], [18, 90], [20, 84], [20, 45], [11, 29], [-11, 29], [-20, 45], [-20, 84]]), [circ(0, 56, 13.6)], 6, 1.2, 20), 'black', 0, 0, 27); k.add(ring(14.4, 13.2, 1.6, 40, .3), 'alu', 0, 56, 30.4, PI / 2); k.add(loft([[-30, 46, 10, 15, 12], [-26, 32, 9, 14, 13], [-19, 20, 7, 10, 14], [-12, 11, 5, 5.5, 14], [-7.5, 7.4, 3.5, 3.2, 13]]), 'black'); if (!mg) k.add(rbox(8, 26, 14, 2.5), 'orange', -28, 74, 4);
      k.add(ring(5, 2.2, 9, 24, .8), 'alu', 6, 101, 0); k.add(rbox(20, 9, 26, 3), 'black', -10, 101, -4); this.extra.push(k.build(this.M, g)); const f = this.makeFan(12.8); f.position.set(0, 56, 26.6); g.add(f); this.fans.push(f); const l = label(256, 96, x => { x.font = F(700, 64); if (mg) return; if (this.st.tag) { x.fillStyle = this.st.acc; x.textAlign = 'center'; x.fillText(this.st.tag, 128, 50); return; } x.fillText('R1', 18, 50); x.fillStyle = '#9fd8c9'; x.fillRect(104, 28, 120, 9); x.fillRect(104, 52, 74, 9); }, 21, 8); l.position.set(2, 80, 30.3); g.add(l); this.tg.push(g);
    }
    if (kind === 'q4') {
      // Tools hang on two pins at the back and show their coupling to the front: three steel balls for the carriage to seat on.
      this.dockX = [-105, -35, 35, 105]; this.dockX.forEach((dx, i) => { const g = new THREE.Group(), k = new Kit(); this.root.add(g); this.nozzleKit(k, 'black'); cover(k, 'black', 44, -8, 30);
        k.add(shapeGeo(rrect(-14, 48, 14, 76, 4), [circ(0, 62, 11.8)], 4, .8, 18), 'shell', 0, 0, 7.4); for (const x of [-1, 1]) k.add(rbox(3, 30, 3, 1), 'yel', x * 19, 62, 6.6); k.add(rbox(32, 17, 24, 3), 'shell', 0, 105, -6); k.add(ring(4.6, 2.2, 8, 20, .7), 'yel', 0, 117, -8);
        for (const [x, y] of [[-15, 87], [15, 87], [0, 36]]) { k.add(ring(5, 2.6, 3, 24, .6), 'alu', x, y, 7.6, PI / 2); k.add(new THREE.SphereGeometry(3.2, 18, 12), 'steel', x, y, 9.4); } this.extra.push(k.build(this.M, g)); const f = this.makeFan(11); f.position.set(0, 62, 6.6); g.add(f); this.fans.push(f); const l = label(128, 128, x => { x.font = F(700, 112); x.textAlign = 'center'; x.fillText(i + 1, 64, 68); }, 15, 15); l.position.set(0, 105, 6.2); g.add(l); this.tg.push(g); void dx; });
      const k = new Kit(), z = this.rz; k.add(shapeGeo(poly([[-20, 27], [20, 27], [25, 33], [25, 90], [21, 94], [-21, 94], [-25, 90], [-25, 33]]), [], 19, 1.6), 'shell', 0, 0, z); for (const y of [40, 86]) k.add(ring(7.9, 4.7, 54, 28, 1), 'alu', 0, y, z, 0, 0, PI / 2);
      k.add(shapeGeo(rrect(-21, 47, 21, 79, 4), [], 3, .8), 'black', 0, 0, z + 10); for (const x of [-1, 1]) { screw(k, x * 20.5, 86, z + 9.4, 'z', 2.2); screw(k, x * 17, 34, z + 9.4, 'z', 2.2); } k.add(ring(7, 3, 3, 28, .6), 'alu', 12, 63, z + 12.4, PI / 2);
      const l = label(256, 128, x => { x.fillStyle = '#e6ab08'; x.font = F(700, 110); x.textAlign = 'center'; x.fillText('Q4', 128, 70); }, 20, 10); l.position.set(-8, 63, z + 11.8); c.add(l); this.lever(12, 63, z + 15, 17, 'yel'); this.cParts = k.build(this.M, c);
    }
    if (kind === 'cube' && this.tools > 1) { // induction head with slim passive tools
      const N = this.tools; this.dockX = Array.from({ length: N }, (_, i) => (i - (N - 1) / 2) * (N > 8 ? 27 : 31)); this.dockX.forEach((dx, i) => { const g = new THREE.Group(), k = new Kit(); this.root.add(g); k.add(cyl(3.6, 3, 6), 'brass', 0, 5.4, 0); k.add(new THREE.LatheGeometry([[0, 0], [.48, 0], [.55, .12], [2.6, 3.2], [2.8, 4]].map(p => new THREE.Vector2(...p)), 24), 'brass'); k.add(cyl(2.7, 15, 18), 'steel', 0, 14, 0); k.add(cyl(1.7, 10, 14), 'alu', 0, 25, 0); for (let j = 0; j < 4; j++) k.add(ring(6, 1.6, 1.4, 24, .3), 'alu', 0, 31 + j * 3.2, 0);
        k.add(rbox(i > 7 ? 20 : 17, 48, 11, 3), i > 7 ? 'petg' : 'blackp', 0, 70, 2); k.add(rbox(11, 10, 12, 2), 'blackp', 0, 43, 1); k.add(rbox(13, 4, 12, 1.4), 'petg', 0, 91, 2); k.add(ring(4, 2.1, 12, 20, .7), 'black', 0, 98, 1); this.extra.push(k.build(this.M, g)); const l = label(96, 96, x => { x.fillStyle = i > 7 ? '#fff' : this.st.acc; x.font = F(700, 84); x.textAlign = 'center'; x.fillText(i + 1, 48, 52); }, 10, 10); l.position.set(0, 74, 7.7); g.add(l); this.tg.push(g); });
      const k = new Kit(), z = this.rz; k.add(shapeGeo(rrect(-27, 24, 27, 97, 5), [], 18, 1.4), 'blackp', 0, 0, z); for (const y of [40, 86]) k.add(ring(8.6, 4.1, 58, 28, 1), 'blackp', 0, y, z, 0, 0, PI / 2);
      for (const s of [-1, 1]) k.add(shapeGeo(poly([[10, 48], [20, 48], [21, 52], [21, 86], [18, 90], [10, 90]].map(p => [p[0] * s, p[1]])), [], 18, 1), 'white', 0, 0, 5); // cheeks that guide the tool in
      k.add(shapeGeo(poly([[-1, 34], [22, 34], [25, 39], [25, 90], [21, 94], [-1, 94]]), [], 8, 1.4), 'white', 0, 0, z + 11.5); for (const [x, y] of [[12, 80], [12, 55]]) { k.add(ring(8.4, 2, 6, 30, .8), 'brass', x, y, z + 18, PI / 2); k.add(bcyl(2.6, 9, .6), 'steel', x, y, z + 18, PI / 2); } k.add(rbox(15, 34, 5, 2), 'dark', -14, 70, z + 10); this.lever(-14, 45, z + 13, 14, 'orange');
      for (const s of [-1, 1]) k.add(rbox(4, 17, 12, 1.5), 'white', s * 11.8, 23, 9); for (let i = 0; i < 4; i++) { const g = new THREE.TorusGeometry(7.6, 1.15, 10, 36, 2 * PI - 1.6); g.rotateZ(-PI / 2 + .8); k.add(g, 'coil', 0, 10.6 + i * 2.7, 0, PI / 2); } for (const s of [-1, 1]) k.add(tube([[s * 5.4, 11.6 + (s > 0 ? 7 : 0), 5.4], [s * 7, 20, 9], [s * 7, 30, 14]], 1.1, 16, 8), 'coil'); // the coil is open at the back, where the tool comes in
      const coil = this.coil = this.M.brass.clone(); coil.onBeforeCompile = this.M.brass.onBeforeCompile; coil.customProgramCacheKey = this.M.brass.customProgramCacheKey; coil.userData = { ...this.M.brass.userData }; coil.color.set(0xb8683a); coil.emissive.set(0xff5a14); coil.emissiveIntensity = 0; this.cParts = k.build({ ...this.M, coil }, c);
    }
    if (this.dockX.length) { // dock rail across the back
      const k = new Kit(), q4 = this.kind === 'q4', back = -this.dockY - (q4 ? 30 : 24), y0 = NOZ + 68, y1 = H - 8; k.add(rbox(q4 ? 264 : 252, y1 - y0, 6, 2), q4 ? 'shell' : 'coat', 0, (y0 + y1) / 2, back);
      this.dockX.forEach(x => { if (q4) for (const s of [-14, 14]) { k.add(cyl(2.4, 22, 18), 'steel', x + s, NOZ + 82, back + 12, PI / 2); k.add(ring(5, 2.4, 3, 24, .6), 'yel', x + s, NOZ + 82, back + 4, PI / 2); } else { k.add(rbox(13, 14, 14.5, 2), 'petg', x, NOZ + 80, back + 9.8); } screw(k, x, NOZ + (q4 ? 96 : 95), back + 3, 'z', 2.4); });
      this.extra.push(k.build(this.M, this.root)); this.home(0);
    }
  }
  home(i) { this.active = i; this.tg.forEach((g, j) => { if (j !== i) this.dock(j); }); }
  dock(j) { if (this.dockX.length) this.tg[j].position.set(this.dockX[j], NOZ, -this.dockY); }
  lever(x, y, z, len, mat) { const g = this.latch = new THREE.Group(), k = new Kit(); g.position.set(x, y, z); this.car.add(g); k.add(bcyl(4.2, 4, .8), 'steel', 0, 0, 0, PI / 2); k.add(rbox(5, len, 3, 1.4), mat, 0, len / 2, .4); this.extra.push(k.build(this.M, g)); } // upright is locked, sideways is open
  spools() {
    const k = new Kit(), n = this.o.spools || 1; this.slots = []; this.lines = [];
    const at = n === 1 ? [[this.v === 'cutie' ? -1 : 1, 268, 14]] : n > 4 ? [-1, 1].flatMap(s => [[s, 330, 96], [s, 126, 96], [s, 330, -112], [s, 126, -112]]) : [[-1, 330, 30], [-1, 126, 30], [1, 330, 30], [1, 126, 30]];
    if (this.h3) { // nine spools, five in front and four behind, in a sealed box on top
      const Y = H + 4.5, z0 = 38, fk = new Kit(); fk.add(rbox(384, 46, 314, 14, 4), 'shell', 0, Y + 24, z0); fk.add(rbox(354, 5, 290, 3), 'dark', 0, Y + 47, z0); fk.add(rbox(352, 4, 2, .8), 'orange', 0, Y + 12, z0 + 157.4); for (const x of [-1, 1]) for (const z of [-130, 130]) fk.add(cyl(9, 7, 20), 'rubber', x * 178, H + 2.5, z0 + z);
      for (let i = 0; i < 9; i++) { const f = i < 5, g = new THREE.Group(), s = makeSpool(this.M, 0x888888, .8, i); s.group.rotation.z = PI / 2; g.add(s.group); g.scale.setScalar(.72); g.position.set(f ? -140 + i * 70 : -105 + (i - 5) * 70, Y + 110, z0 + (f ? 74 : -74)); this.root.add(g); this.slots.push(s); this.lines.push(null); if (!i) this.spool.position.copy(g.position); fk.add(rbox(58, 14, 92, 3), 'black', g.position.x, Y + 54, g.position.z); fk.add(cyl(2.2, 6, 12), i > 7 ? 'orange' : 'white', -140 + i * 35, Y + 28, z0 + 157, PI / 2); }
      for (const x of [-1, 1]) for (const z of [-1, 1]) fk.add(rbox(8, 146, 8, 3), 'shell', x * 186, Y + 118, z0 + z * 151); fk.add(shapeGeo(rrect(-190, -155, 190, 155, 12), [rrect(-176, -142, 176, 142, 8)], 8, 1.4, 8), 'shell', 0, Y + 190, z0, -PI / 2); this.extra.push(fk.build(this.M, this.root));
      const sm9 = new THREE.MeshPhysicalMaterial({ color: 0x20262a, roughness: .06, transparent: true, opacity: .16, depthWrite: false }); for (const [w, h, d, x, y, z] of [[364, 142, 2, 0, 118, 152], [364, 142, 2, 0, 118, -152], [2, 142, 296, -188, 118, 0], [2, 142, 296, 188, 118, 0], [354, 2, 286, 0, 192, 0]]) { const p = new THREE.Mesh(rbox(w, h, d, .8), sm9); p.position.set(x, Y + y, z0 + z); p.renderOrder = 5; this.root.add(p); }
      this.spoolObj = this.slots[0]; this.hParts = null; return;
    }
    if (this.o.feeder) { // four spools standing in an open tray, each on two rollers, under a clear lid that clears them
      const Y = H + 8, Z = -14, T = Y + 93, R = 122, S = Y + 109, fk = new Kit(); fk.add(shapeGeo(rrect(-187, -130, 187, 130, 16), [rrect(-177, -119, 177, 119, 8)], 92, 2, 8), 'shell', 0, Y + 47, Z, -PI / 2); fk.add(rbox(356, 5, 240, 1), 'dark', 0, Y + 3.5, Z);
      for (const x of [-84, 0, 84]) fk.add(rbox(7, 66, 236, 2), 'dark', x, Y + 38, Z);
      for (let i = 0; i < 4; i++) { const x = -126 + i * 84; for (const s of [-1, 1]) fk.add(cyl(7, 70, 24), 'rubber', x, S - Math.sqrt(107 * 107 - 3600), Z + s * 60, 0, 0, PI / 2); fk.add(rbox(60, 18, 14, 4), 'black', x, Y + 46, Z + 131); fk.add(cyl(2.2, 8, 12), 'white', x, Y + 46, Z + 136, PI / 2); }
      for (const x of [-1, 1]) { fk.add(shapeGeo(p => { p.absarc(0, 0, R + 2, 0, PI, false); p.absarc(0, 0, R - 15, PI, 0, true); p.closePath(); }, [], 7, 1.2, 40).rotateY(PI / 2), 'shell', x * 180, T + 3, Z); for (const z of [-96, 96]) fk.add(cyl(9, 10, 20), 'rubber', x * 176, Y - 3.5, Z + z); fk.add(rbox(367, 9, 8, 2), 'shell', 0, T + 4.5, Z + x * R); } fk.add(rbox(70, 9, 10, 3), 'black', 0, T + 7, Z + R + 4); this.extra.push(fk.build(this.M, this.root));
      for (let i = 0; i < 4; i++) { const s = makeSpool(this.M, 0x888888, .8, i); s.group.rotation.z = PI / 2; const g = new THREE.Group(); g.add(s.group); g.position.set(-126 + i * 84, S, Z); this.root.add(g); this.slots.push(s); this.lines.push(null); if (!i) this.spool.position.copy(g.position); }
      const lm = new THREE.MeshPhysicalMaterial({ color: 0x20262a, roughness: .06, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide }), cg = new THREE.CylinderGeometry(R, R, 360, 56, 1, true, -PI / 2, PI).rotateZ(PI / 2).rotateX(-PI / 2), lid = new THREE.Mesh(cg, lm); lid.position.set(0, T + 3, Z); lid.renderOrder = 5; this.root.add(lid); for (const x of [-180, 180]) { const e = new THREE.Mesh(new THREE.CircleGeometry(R, 56, 0, PI).rotateY(PI / 2), lm); e.position.x = x; e.renderOrder = 5; lid.add(e); }
      this.feedLid = lid; this.lid.visible = false; this.spoolObj = this.slots[0]; this.hParts = null; return;
    }
    at.slice(0, n).forEach(([s, y, z], i) => { const x = s * (W + 46); k.add(bcyl(12, 84, 2), 'blackp', s * (W + 40), y, z, 0, 0, PI / 2); k.add(ring(17, 10, 6, 32, 1), this.kind === 'q4' ? 'yel' : this.kind === 'cube' ? 'petg' : this.st.c ? 'orange' : 'shell', s * (W + 84), y, z, 0, 0, PI / 2); k.add(rbox(8, 44, 44, 4), 'blackp', s * (W + 3), y, z);
      const o = makeSpool(this.M, 0x888888, [.86, .7, .78, .6][i % 4], i); o.group.rotation.z = PI / 2; const g = i ? new THREE.Group() : this.spool; if (i) this.root.add(g); g.add(o.group); g.position.set(x, y - 14, z); this.slots.push(o);
      const m = new THREE.MeshPhysicalMaterial({ color: 0x888888, roughness: .35 }), top = this.kind === 'cube' && this.tools > 1 ? [[s * 200, H + 6, -60], [s * 176, H + 84, -60], [s * 130, H + 70, -50]] : [[s * (W + 20), H - 60, -130], [s * (W + 4), H - 40, -D - 12], [s * 130, H - 30, -D - 14]];
      // up the back of the roll, over to the wall while still below the roll above, then along the wall to the tube
      const c = { x, y: y - 14, z }, side = top[0][2] > z && n > 4 ? 1 : -1; if (n > 1 && y + 88 < top[0][1]) this.layLine(o, c, [s * (W + 9), y + 88, z + side * 74], side, 1, [0, 1, 0], top, m, i); else this.layLine(o, c, top[0], side, 1, [0, .8, -.6], top.slice(1), m, i); });
    this.spoolObj = this.slots[0]; this.hParts = k.build(this.M, this.root);
  }
  front() {
    const g = this.lcdG = new THREE.Group(), kind = this.h3 ? 'r1' : this.kind, k = new Kit(); this.root.add(g); const scr = new THREE.Mesh(new THREE.PlaneGeometry(kind === 'cube' ? 52 : 60, kind === 'cube' ? 29.2 : 33.75), this.screenTex()); this.screen = scr;
    if (kind === 'r1') { const c = this.v === 'cutie'; g.position.set(c ? 112 : -126, H - 21, D + 1); k.add(rbox(c ? 78 : 70, 39, 4, 3), 'dark', 0, 0, 0); scr.position.z = 2.3; } else if (kind === 'q4') { g.position.set(122, H - 32, D + 1); k.add(rbox(70, 42, 4, 4), 'dark', 0, 0, 0); scr.position.z = 2.3; }
    else { g.position.set(0, 34, D + 12); g.rotation.x = -.42; k.add(rbox(110, 42, 20, 5), 'black', 0, 0, 0); k.add(bcyl(8, 9, 1.2, 32), 'petg', 41, 0, 12, PI / 2); k.add(rbox(3, 28, 1.4, .6), 'petg', -48, 0, 10); scr.position.set(-9, 0, 10.3); }
    g.add(scr); this.lParts = k.build(this.M, g);
    const s = this.st, l = label(1024, 128, (c) => { c.fillStyle = kind === 'q4' || this.h3 || this.v === 'cubep' ? '#2a2d2f' : '#d7dad8'; c.letterSpacing = kind === 'q4' ? '1px' : '16px'; c.font = F(kind === 'q4' ? 700 : 600, 88); c.fillText(s.name, 6, 68); if (this.v === 'smooth') { c.fillStyle = s.acc; c.fillText('CARBON', 470, 68); } if (this.v === 'cutie') { const x = 590; c.fillStyle = s.acc; c.beginPath(); c.moveTo(x, 104); c.bezierCurveTo(x - 74, 58, x - 42, 6, x, 40); c.bezierCurveTo(x + 42, 6, x + 74, 58, x, 104); c.fill(); } }, 128, 16); if (kind === 'cube') l.position.set(-84, H - 23, D + (this.isMag ? 13.4 : 1.1)); if (this.isMag && this.o.serial) { const p = label(256, 72, (c) => { c.fillStyle = '#b9bcbd'; c.beginPath(); c.roundRect(2, 2, 252, 68, 10); c.fill(); c.fillStyle = '#1a1c1e'; c.font = F(700, 50); c.textAlign = 'center'; c.fillText(this.o.serial, 128, 38); for (const x of [14, 242]) { c.beginPath(); c.arc(x, 36, 5, 0, 7); c.fill(); } }, 50, 14); p.position.set(118, H - 23, D + 13.5); this.root.add(p); } if (kind === 'cube') void 0; else if (kind === 'r1') l.position.set(this.v === 'cutie' ? -92 : 6, H - 21, D + 1.1); else l.position.set(-104, H - 32, D + 1.1); this.root.add(l);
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
    const t = this.ptfe[i]; if (!t || !this.tg[i]) return; const p = this.tg[i].position, q4 = this.kind === 'q4', ty = p.y + (q4 ? 119 : this.kind === 'cube' && this.tools < 2 ? 142 : 103);
    if (this.h3) { this.bendTube(t, [[p.x, ty, p.z + 1], [p.x, ty + 14, p.z - 3], [p.x * .92, H - 11, lerp(p.z, -168, .5)], [p.x * .84, H - 17, -172], [p.x * .8, H - 46, -181]]); return; }
    if (this.kind === 'cube' && this.tools > 1) { const s = i < 4 ? -1 : 1, e = i < 4 ? i : 7 - i; this.bendTube(t, [[p.x, ty, p.z + 1], [p.x, ty + 34, p.z], [lerp(p.x, s * 80, .4), H + 62 + e * 7, p.z * .5 - 20], [s * 118, H + 88 - e * 5, -58], [s * 152, H + 66 - e * 9, -64], [s * 190, H + 30, -60 - e * 6]]); return; }
    if (q4) { const ax = this.dockX[i], far = abs(p.z + this.dockY); this.bendTube(t, [[p.x, ty, p.z - 8], [p.x, ty + 30, p.z - 8], [lerp(p.x, ax, .5), H + 112 - far * .16, lerp(p.z, -140, .55)], [ax + 18, H + 60, -152], [ax + 26, H - 6, -160]]); return; }
    this.bendTube(t, [[p.x + 6, ty, p.z], [p.x + 6, ty + 14, p.z - 6], [p.x * .5 + 40, min(H - 8, ty + 22), lerp(p.z, -160, .55)], [120, H - 34, -168], [130, H - 48, -180]]);
  }
  set(x, y, z, sway = 0) {
    this.pos.x = x; this.pos.y = y; this.pos.z = z; this.car.position.x = x; this.gantry.position.set(0, NOZ, -y); this.bed.position.set(0, NOZ - z, 0); this.M.thread.userData.uniforms.uRot.value = 0; if (this.threads) for (const t of this.threads) t.rotation.y = z / 8 * 2 * PI;
    if (this.active >= 0 && this.tg[this.active]) this.tg[this.active].position.set(x, NOZ, -y); if (!this.ptfe) return;
    this.tubeFor(this.active >= 0 ? this.active : 0);
    if (this.kind !== 'q4') { const y0 = NOZ + (this.kind === 'cube' && this.tools < 2 ? 146 : 100), top = this.kind === 'cube' && this.tools > 1 && !this.h3 ? H + 40 : min(H - 12, y0 + 30); const cz = this.mt ? this.rz : -26; this.bendTube(this.cable, [[x - 12, y0 - (this.mt ? 5 : 0), -y + cz], [x - 14, y0 + 16, -y + cz - 8], [x * .6 - 20, top, lerp(-y, -170, .55)], [-60, top - 6, -168], [-70, H - 60, -178]]); }
    void sway;
  }
  // full tool change, driven by the print clock so scrubbing and fast forward stay in step
  swapTo(u, from, to, px, py) {
    if (!this.dockX.length) { // one nozzle: go to the chute, purge the old color, wipe, return
      const cx = -128, cy = 118; let x = px, y = py; if (u < .06) { const t = sm(u / .06); x = lerp(px, cx, t); y = lerp(py, cy, t); } else if (u < .94) { x = cx + (u > .8 ? 9 * sin(u * 260) * (1 - abs(u - .87) / .07) : 0); y = cy; } else { const t = sm((u - .94) / .06); x = lerp(cx, px, t); y = lerp(cy, py, t); }
      const b = u > .3 && u < .8 ? (u - .3) * 2 * 6 % 1 : 0; this.blob.scale.set(b * 4.2, b * 3.4, b * 4.2); return { x, y, ev: u < .3 ? 0 : u < .8 ? 1 : 2 };
    }
    const f = this.dockX[from], t = this.dockX[to], A = 92, B = this.dockY, K = [[0, px, py], [.16, f, A], [.28, f, B], [.35, f, B], [.44, f, A], [.55, t, A], [.65, t, B], [.72, t, B], [.83, t, A], [1, px, py]]; let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], v = sm((u - a[0]) / (b[0] - a[0])); const act = u < .315 ? from : u < .685 ? -1 : to;
    if (act !== this.active) { const old = this.active; this.active = act; if (old >= 0) { this.dock(old); this.tubeFor(old); } }
    if (this.latch) this.latch.rotation.z = -PI / 2 * (u < .5 ? sm((u - .285) / .03) : 1 - sm((u - .685) / .03));
    if (this.coil) this.coil.emissiveIntensity = u > .685 ? 2.6 * Math.exp(-90 * (u - .8) * (u - .8)) : 0;
    return { x: lerp(a[1], b[1], v), y: lerp(a[2], b[2], v), ev: act === from ? 0 : act < 0 ? 1 : 2 };
  }
  setTool(i) { if (this.latch) this.latch.rotation.z = 0; if (!this.dockX.length || this.active === i || !this.tg[i]) return; const o = this.active; this.active = i; if (o >= 0) { this.dock(o); this.tubeFor(o); } }
  door(open) { this.doorT = open ? 1.9 : 0; }
  update(dt, st) { if (!st.dark) for (const f of this.fans) if (f !== st.stuck) f.rotation.z += dt * (st.fan ? 44 : 18); if (this.fan1 && !st.dark) { this.fan1.rotation.z += dt * 47; this.fan2.rotation.z += dt * (st.fan ? 39 : 0); } this.doorA += (this.doorT - this.doorA) * (1 - Math.exp(-dt * 3)); this.doorG.rotation.y = this.doorA; if (this.vent) { this.ventA = (this.ventA ?? 0) + ((this.ventT ?? 1) - (this.ventA ?? 0)) * (1 - Math.exp(-dt * 2)); for (const v of this.vent) v.rotation.z = v.userData.s * .95 * this.ventA; } }
  surf() { return NOZ - this.pos.z; }
  plateZ() { return 0; }
  tip(v) { return v.set(this.pos.x, NOZ, -this.pos.y); }
  views() { return { menu: { x: -120, y: 262, z: 0, d: 1120, a: -.36, p: .15, f: 30 }, board: { x: 20, y: 268, z: 0, d: 1230, a: -.34, p: .15, f: 30 }, wipe: { x: 0, y: 176, z: 10, d: 560, a: -.10, p: .50, f: 30 }, heat: { x: -20, y: 292, z: 20, d: 520, a: -.34, p: .10, f: 30 } }; }
  wide(h) { return { x: 0, y: NOZ - 6 - h * .34, z: 0, d: 340 + h * 1.8, a: -.20, p: .13, f: 30 }; }
  park(h) { return { x: -118, y: this.mt ? 90 : 98, z: h }; }
  popPose(e, v) { return v.set(0, 24 * e, 350 * e); }
  popView(h) { return { x: 0, y: this.surf() + 30, z: 360, d: 520 + h, a: -.14, p: .22, f: 30 }; }
  poses() { const y = this.mt ? 92 : 112; return { idle: { x: -104, y: min(y, 100), z: 110 }, wipe: { x: -112, y, z: 176 }, heat: { x: -110, y: -92, z: 32 }, cool: h => ({ x: -112, y, z: min(250, h + 90) }) }; }
  spot(t, v, b) { return t === 'tangle' ? v.set(this.spool.position.x + (this.o.feeder || this.h3 ? 0 : 36), this.spool.position.y + 10, this.spool.position.z + 70) : t === 'blob' ? v.set(this.pos.x + 2, NOZ + 5, -this.pos.y + 4) : t === 'belt' ? v.set(-172, NOZ + 60, 120) : v.set(b[0], this.surf() + 1, -b[2]); }
  faultView(t) { const s = this.spool.position; return { tangle: { x: s.x * .8, y: s.y, z: s.z, d: 560, a: s.x > 50 ? .55 : -.4, p: .14 }, blob: { d: 130, a: -.2, p: .08 }, belt: { x: -130, y: NOZ + 40, z: 90, d: 400, a: -.22, p: .16 }, lift: { d: 170, a: .4, p: .16 }, loose: { x: 0, y: NOZ - 20, z: 0, d: 380, a: -.3, p: .16 } }[t]; }
  motorSpeeds(vx, vy) { return [vx + vy, vx - vy]; } // CoreXY: both motors share every move
}
