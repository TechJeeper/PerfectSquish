// BubbleBelt: a little printer whose bed is a belt. The mast leans at 45 degrees, every layer is a slanted plane,
// and the belt carries the finished part away and drops it in a bin, so the next one can start.
import * as THREE from 'three';
import { Kit } from './core.js';
import { Printer, rbox, cyl, bcyl, ring, shapeGeo, rrect, circ, poly, screw, nema, makeSpool, tint, tube } from './printer.js';
import { label, F } from './machines.js';
import { canvasTex } from './textures.js';

const { PI, sin, cos, max, min, abs, hypot, exp } = Math, R2 = Math.SQRT1_2, lerp = (a, b, t) => a + (b - a) * t;
// world: the belt travels to the right. BY belt surface, X0 where the nozzle meets it, TX and EX the two rollers, RR their radius
const BY = 104, X0 = -52, TX = -112, EX = 150, RR = 12.5, BW = 112, SPX = 176, SPY = 110, SPZ = -128, FD = { x: -42, y: 74, z: -128 }, O3 = { x: 0, y: 0, z: 0 };
const BIN = { x: 236, w: 116, d: 138, y: 5, h: 50 };
export class BeltPrinter extends Printer {
  constructor(renderer, M, tex, q, opt) {
    BeltPrinter.o = opt; const c = opt.belt || '#35c6c9', d = '#' + new THREE.Color(c).multiplyScalar(.62).getHexString(); super(renderer, { ...M, body: tint(M, 'petg', c), body2: tint(M, 'petg', d), board: tint(M, 'shellW', 0x0f6b45) }, tex, q);
  }
  get SW() { return 300; } get SD() { return 138; } // only used for the grid in the slicer
  assemble() {
    this.belt = 1; this.opt = BeltPrinter.o; this.extra = []; this.riders = []; this.binned = []; this.base = 0; this.lz = 0; this.W0 = 0; this.on = 0; this.gap = 0; this.carry = 0; this.lines = [];
    this.gantry.rotation.z = PI / 4; this.bed.rotation.set(PI / 4, -PI / 2, 0, 'YXZ');
    this.chassis(); this.loop(); this.mast(); this.head(); this.holder(); this.feeder(); this.lcd(); this.bin(); this.dynamic();
    { const m = new THREE.MeshPhysicalMaterial({ color: 0x2b62d6, roughness: .32, transparent: true, opacity: .9 }); this.ptfe = this.mkTube(2, 48, 8, m); this.ptfe2 = this.mkTube(2, 24, 8, m); }
    this.mount = { touch: [this.root, -330, 205, -60, .5], jet: [this.car, 0, 0, 0], claw: [this.car, 0, 0, 0], bar: [this.gantry, 60, 92, 32, 120], barI: 7000, halo: [this.root, 20, 17, 84, 170] };
  }
  addMods(has) { super.addMods(u => !['sheet', 'jet', 'claw', 'pstouch', 'breath'].includes(u) && has(u)); } // no plate to cover, and no room on a head this small
  surf() { return BY; }
  views() { return { menu: { x: 10, y: 150, z: 0, d: 820, a: -.52, p: .24, f: 30 }, board: { x: 20, y: 185, z: 0, d: 1010, a: -.46, p: .22, f: 30 }, wipe: { x: -20, y: 130, z: 0, d: 560, a: -.5, p: .34, f: 30 }, heat: { x: -20, y: 128, z: 0, d: 520, a: -.5, p: .28, f: 30 } }; }
  wide(h) { return { x: 4, y: BY + 22 + h * .2, z: 0, d: 500 + h, a: -.5, p: .27, f: 30 }; }
  firstView() { return { d: 118, a: -.34, p: .24, f: 28 }; }
  park() { return { x: 46, y: this.on ? 128 - this.lz + this.W0 : 128, z: this.lz }; }
  poses() { return { idle: { x: 0, y: 70, z: 0 }, wipe: { x: 46, y: 110, z: 0 }, heat: { x: 40, y: 26, z: 0 }, cool: () => ({ x: 46, y: 128, z: 0 }) }; }
  tip(v) { return v.copy(this.tp); }
  spot(t, v) { const p = this.tp; return t === 'tangle' ? v.set(SPX - 84, SPY - 42, SPZ) : t === 'belt' ? v.set(X0 + 143 * R2, BY + 301 * R2, this.gantry.position.z) : v.set(p.x + 2, p.y + 4, p.z + 4); }
  faultView(t) { return { tangle: { x: 70, y: 84, z: -124, d: 400, a: -1.1, p: .62 }, blob: { d: 130, a: -.45, p: .2 }, belt: { x: 40, y: 300, z: 0, d: 330, a: -.45, p: .1 }, loose: { x: 0, y: 130, z: 0, d: 380, a: -.5, p: .3 } }[t] || { d: 170, a: -.5, p: .25 }; }
  dirty() { } film() { } fadeDirt() { } dirtLeft() { return 0; } dirtAt() { return 0; } wipe() { }

  chassis() {
    const k = new Kit(), side = p => { p.moveTo(-254, 8); p.lineTo(-250, 24); p.lineTo(-196, 84); p.lineTo(-126, 84); p.lineTo(-121, BY - 5); p.lineTo(138, BY - 5); p.quadraticCurveTo(160, BY - 7, 160, BY - 22); p.quadraticCurveTo(146, 46, 172, 8); p.closePath(); };
    for (const s of [-1, 1]) {
      k.add(shapeGeo(side, [], 8, 1.4, 14), 'body', 0, 0, s * 78); for (const x of [-226, 140]) k.add(bcyl(10, 8, 1.2), 'rubber', x, 4, s * 66);
      k.add(rbox(232, 16, 12, 2), 'body', 16, BY - 13, s * 68); // belt guides along the edges
      // tensioners: a long screw with a thumb knob on each side pushes the tail roller back
      k.add(rbox(20, 22, 18, 3), 'body', -80, 78, s * 90); k.add(rbox(20, 22, 18, 3), 'body', -14, 78, s * 90); k.add(cyl(3.6, 74, 20), 'dark', -50, 78, s * 92, 0, 0, PI / 2); k.add(new THREE.CylinderGeometry(9, 9, 12, 8), 'black', 4, 78, s * 92, 0, 0, PI / 2); k.add(new THREE.CylinderGeometry(7, 7, 9, 6), 'steel', -29, 78, s * 92, 0, 0, PI / 2);
      k.add(bcyl(7, 5, .8), 'dark', EX, BY - RR - 1, s * 83, PI / 2); for (const [x, y] of [[-236, 24], [-150, 30], [-60, 22], [40, 22], [130, 24], [40, 70], [110, 70]]) screw(k, x, y, s * 82, s > 0 ? 'z' : '-z', 2.8, 'dark');
      for (const x of [TX, EX]) k.add(ring(10, 4, 5, 28, .6), 'steel', x, BY - RR - 1, s * 62, PI / 2);
    }
    k.add(rbox(400, 6, 150, 2), 'body2', -42, 11, 0); k.add(rbox(8, 60, 150, 2), 'body', 158, 40, 0); k.add(rbox(68, 6, 150, 2), 'body', -160, 76, 0);
    { const w = hypot(54, 60); k.add(rbox(w, 7, 150, 2), 'body', -223, 53, 0, 0, 0, Math.atan2(60, 54)); } // the slope the screen sits on
    // ports, power switch and the rotary switch on the side you look at
    for (let i = 0; i < 2; i++) { k.add(rbox(15, 16, 1.6, .8), 'steel', -116 + i * 18, 44, 82); k.add(rbox(11, 4.4, 1, .4), 'dark', -116 + i * 18, 48, 82.8); k.add(rbox(11, 4.4, 1, .4), 'dark', -116 + i * 18, 40, 82.8); } k.add(rbox(17, 15, 1.6, .8), 'steel', -79, 44, 82); k.add(rbox(12, 9, 1, .4), 'dark', -79, 43, 82.8);
    k.add(bcyl(12, 6, 1, 32), 'black', -182, 38, 84, PI / 2); k.add(rbox(11, 15, 4, 1.4), 'dark', -182, 38, 87, .16); k.add(rbox(5, 1.4, .6, .2), 'red', -182, 42, 89.2); k.add(bcyl(8, 9, 1, 24), 'black', -182, 66, 85, PI / 2); k.add(rbox(3, 13, 6, 1), 'black', -182, 66, 91);
    // heated slab under the belt, rollers, and the two rails the mast rides on
    k.add(rbox(212, 7, 106, 1.5), 'alu', 18, BY - 5.6, 0); k.add(rbox(212, 8, 100, 2), 'body2', 18, BY - 13, 0); for (const x of [TX, EX]) { k.add(cyl(RR - 1, 118, 40), 'alu', x, BY - RR - 1, 0, PI / 2); k.add(cyl(4, 150, 20), 'steel', x, BY - RR - 1, 0, PI / 2); }
    for (const x of [-140, -174]) { k.add(rbox(9, 7, 148, .8), 'steel', x, 83, 0); for (let i = 0; i < 7; i++) k.add(cyl(2.2, .5, 12), 'dark', x, 86.7, -63 + i * 21); } k.add(rbox(5, 1.4, 148, .4), 'rubber', -157, 84, 0); for (const s of [-1, 1]) k.add(ring(7, 2.4, 9, 24, .6), 'alu', -157, 82, s * 70);
    this.statics = k.build(this.M, this.root);
    const l = label(1024, 200, c => { c.fillStyle = '#ffffff'; c.font = F(700, 132); c.letterSpacing = '4px'; c.fillText('BubbleBelt Pro', 12, 128); c.lineWidth = 7; c.strokeStyle = '#ffffff'; for (const [x, y, r] of [[886, 120, 34], [948, 76, 22], [996, 124, 15], [1008, 84, 9]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); } }, 148, 28.9); l.position.set(76, 46, 82.4); this.root.add(l);
  }
  loop() { // the belt itself: one ribbon around two rollers. Its cloth slides along as it turns
    const P = [], n = 14, L = EX - TX, A = PI * RR, add = (x, y, nx, ny, s) => P.push([x, y, nx, ny, s]); for (let i = 0; i <= 20; i++) add(TX + L * i / 20, BY, 0, 1, L * i / 20);
    for (let i = 1; i <= n; i++) { const a = PI * i / n; add(EX + sin(a) * RR, BY - RR + cos(a) * RR, sin(a), cos(a), L + A * i / n); } for (let i = 1; i <= 20; i++) add(EX - L * i / 20, BY - 2 * RR, 0, -1, L + A + L * i / 20); for (let i = 1; i <= n; i++) { const a = PI + PI * i / n; add(TX + sin(a) * RR, BY - RR + cos(a) * RR, sin(a), cos(a), 2 * L + A + A * i / n); }
    const pos = [], nor = [], uv = [], idx = []; P.forEach(([x, y, a, b, s], i) => { for (const z of [-1, 1]) { pos.push(x, y, z * BW / 2); nor.push(a, b, 0); uv.push(s / 224, .5 - z / 2); } if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q - 1, q + 1, q); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const t = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#1b1c1f'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 8) { const v = ((x * 7 + y * 13) * 2654435761 >>> 0) % 97 / 97; c.fillStyle = `rgba(${150 + v * 60 | 0},${152 + v * 60 | 0},${160 + v * 60 | 0},${.05 + .09 * v})`; c.fillRect(x + (y / 4 & 1) * 4, y, 4, 3); } c.fillStyle = 'rgba(235,238,240,.13)'; for (const y of [0, h - 9]) c.fillRect(0, y, w, 9); c.fillStyle = 'rgba(225,232,234,.36)'; c.font = '600 46px "Barlow Condensed",sans-serif'; c.letterSpacing = '6px'; c.fillText('BUBBLEBELT PRO', 40, h - 34); c.strokeStyle = 'rgba(225,232,234,.30)'; c.lineWidth = 4; c.beginPath(); c.moveTo(560, h - 50); c.lineTo(610, h - 50); c.moveTo(596, h - 64); c.lineTo(610, h - 50); c.lineTo(596, h - 36); c.stroke(); });
    t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; this.cloth = t; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .92, side: THREE.DoubleSide })); m.receiveShadow = m.castShadow = true; this.root.add(m); this.sheetTop = m;
    this.sheet = new THREE.Group(); this.bed.add(this.sheet); this.part = new THREE.Group(); this.sheet.add(this.part); this.sheetU = { uBend: { value: 0 }, uSmudge: { value: null }, uMB: { value: 0 }, uClean: { value: 0 }, uPlate: { value: 0 } }; this.smudge = { dispose() { } }; this.plateLabel = () => { }; this.flat = new THREE.Group(); this.flat.position.y = BY; this.root.add(this.flat);
  }
  // the mast, in its own leaning frame: x runs up the slope, y points away from the print
  mast() {
    const k = new Kit(), at = (dx, dy) => [(dx + dy) * R2, (dy - dx) * R2], g = this.gantry;
    for (const z of [-20, 20]) k.add(rbox(250, 15, 9, 2), 'body', 56, 80, z); k.add(rbox(232, 7, 9, .8), 'steel', 62, 69.5, -20); for (let i = 0; i < 11; i++) k.add(cyl(1.9, .5, 10), 'dark', -44 + i * 21, 65.8, -20);
    for (const y of [75, 86]) k.add(rbox(244, 1.4, 6, .4), 'rubber', 60, y, 2); for (const x of [-60, 184]) k.add(ring(6, 2, 8, 24, .6), 'alu', x, 80.5, 2, PI / 2);
    k.add(shapeGeo(poly([[-20, -26], [8, -26], [26, -15], [26, 15], [8, 26], [-20, 26]]), [], 30, 2), 'body', 184, 79, 0, PI / 2); k.add(new THREE.CylinderGeometry(13, 15, 17, 14), 'body', 218, 79, 0, 0, 0, -PI / 2); k.add(new THREE.CylinderGeometry(9, 13, 4, 14), 'body', 228, 79, 0, 0, 0, -PI / 2); for (const z of [-16, 16]) screw(k, 190, 63.4, z, '-y', 2.6, 'dark');
    k.add(rbox(42, 34, 58, 4), 'body', -62, 80, 0); // foot
    { const [x, y] = at(-105, -9); k.add(rbox(58, 13, 62, 3), 'body', x, y, 0, 0, 0, -PI / 4); for (const d of [-88, -122]) { const [a, b] = at(d, -15.5); k.add(rbox(20, 9, 40, 1.4), 'steel', a, b, 0, 0, 0, -PI / 4); } }
    for (const z of [-1, 1]) nema(k, -56, 119, z * 6, z > 0 ? '-z' : 'z', 32, 5); k.add(rbox(46, 6, 74, 2), 'body', -58, 97, 0);
    for (let i = 0; i < 4; i++) k.add(tube([[-62 + i * 2, 131, 36], [-80, 126 + i * 2, 41], [-92, 108 + i * 2, 36], [-96, 92, 22 - i * 3]], 1, 24, 6), ['red', 'dark', 'sock', 'board'][i]);
    this.gParts = k.build(this.M, g);
  }
  head() { // small on purpose: at 45 degrees anything wide would hit the belt
    const k = new Kit(), c = this.car; k.add(new THREE.LatheGeometry([[0, 0], [.48, 0], [.55, .12], [2.5, 3.1], [2.7, 4.4]].map(p => new THREE.Vector2(...p)), 28), 'brass'); k.add(cyl(3.2, 3, 6), 'brass', 0, 5.6, 0); k.add(rbox(15, 9, 13, 2), 'sock', 2.5, 11.6, 0); k.add(cyl(2.4, 6, 16), 'steel', 1, 18.5, 0);
    for (let i = 0; i < 6; i++) k.add(cyl(8.4, 1.7, 28), 'alu', 2, 22.5 + i * 3.4, 0); k.add(cyl(5, 22, 20), 'alu', 2, 31, 0);
    k.add(rbox(38, 20, 42, 4), 'body', 12, 52, 2); k.add(rbox(34, 7, 48, 2), 'body2', 12, 62.6, 0); k.add(rbox(28, 8, 14, 1), 'steel', 12, 64, -20);
    k.add(shapeGeo(rrect(-14, -14, 14, 14, 3), [circ(0, 0, 12)], 9, .8, 20), 'black', 6, 31, -17); k.add(rbox(6, 26, 30, 2), 'body', 23, 30, 2); // hotend fan, and the part fan higher up
    k.add(shapeGeo(rrect(-15, -15, 15, 15, 3), [circ(0, 0, 12.8)], 10, .8, 20), 'black', 42, 36, 2, 0, PI / 2); k.add(shapeGeo(poly([[34, 50], [34, 24], [15, 6.4], [13.5, 8.6], [25, 26], [26, 50]]), [], 20, 1), 'body', 0, 0, 2);
    k.add(rbox(20, 40, 16, 2), 'body2', 12, 84, 2); k.add(rbox(40, 2, 32, .5), 'board', 12, 105, 2); for (const [x, z, w] of [[0, -8, 10], [14, -9, 8], [26, 8, 9]]) k.add(rbox(w, 6, 6, .8), 'white', x, 109, z); k.add(rbox(9, 3, 9, .6), 'dark', 8, 107, 8); k.add(ring(3.6, 2, 9, 20, .5), 'black', 24, 110, -4);
    this.cParts = k.build(this.M, c); this.fan1 = this.blades(6, 31, -17, PI); this.fan2 = this.blades(42, 36, 2, PI / 2);
    this.blob = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35 })); this.blob.scale.set(0, 0, 0); this.blob.position.set(1.4, 3.2, 1); c.add(this.blob);
  }
  blades(x, y, z, ry) { const f = new Kit(), o = new THREE.Group(), g = new THREE.Group(); f.add(bcyl(5, 5, 1), 'black', 0, 0, 0, PI / 2); for (let i = 0; i < 9; i++) { const b = new THREE.BoxGeometry(7, 4.2, .8, 4, 1, 1); b.translate(8, 0, 0); b.rotateX(.6); f.add(b, 'black', 0, 0, 0, 0, 0, i / 9 * 2 * PI); } this.extra.push(f.build(this.M, g)); o.position.set(x, y, z); o.rotation.y = ry; o.add(g); this.car.add(o); return g; }
  holder() { // the roll stands sideways on two rollers behind the machine, so the strand runs straight along the back to the extruder
    const k = new Kit(), x = SPX, z = SPZ; k.add(rbox(168, 7, 88, 3), 'body', x, 4, z); for (const s of [-1, 1]) { k.add(shapeGeo(poly([[-82, 0], [82, 0], [78, 24], [58, 32], [34, 12], [-34, 12], [-58, 32], [-78, 24]]), [], 5, 1), 'body', x, 5, z + s * 40); k.add(cyl(8, 74, 28), 'body2', x + s * 62, 22, z, PI / 2); for (const q of [-1, 1]) k.add(cyl(3, 4, 16), 'steel', x + s * 62, 22, z + q * 43.4, PI / 2); }
    this.hParts = k.build(this.M, this.root); const s = makeSpool(this.M, 0xff5a1f); s.group.rotation.z = PI / 2; this.spool.add(s.group); this.spool.position.set(x, SPY, z); this.spool.rotation.y = PI / 2; this.slots = [s]; this.spoolObj = s; s.side = -1; s.up = s.dir = 1; s.a0 = -.75; // it leaves at the bottom, toward the screen end
  }
  feeder() { // the extruder is a box with its own motor, bolted to the back. It pulls the strand off the roll and pushes it through a tube that joins the wires on their way to the head
    const k = new Kit(), { x, y, z } = FD; k.add(rbox(40, 34, 7, 2), 'body', x, 45, -85); k.add(rbox(40, 7, 62, 2), 'body', x, y - 23, z + 12); k.add(shapeGeo(poly([[0, 0], [34, 0], [0, -24]]), [], 5, .8), 'body', x - 2, y - 26, -88, 0, PI / 2); for (const d of [-13, 13]) screw(k, x + d, 38, -88.4, '-z', 2.6, 'dark');
    k.add(rbox(44, 38, 40, 4), 'black', x, y, z); k.add(rbox(36, 30, 3, 1.2), 'dark', x, y, z - 20); for (const [a, b] of [[-15, -12], [15, -12], [-15, 12], [15, 12]]) screw(k, x + a, y + b, z - 21.4, '-z', 2.3, 'steel');
    k.add(new THREE.CylinderGeometry(3.6, 9, 15, 24), 'black', x + 29, y, z, 0, 0, -PI / 2); k.add(ring(3.2, 1.3, 3, 20, .4), 'steel', x + 37, y, z, 0, 0, PI / 2); k.add(bcyl(6, 9, 1, 20), 'body2', x - 26, y, z, 0, 0, PI / 2); k.add(rbox(24, 9, 5, 1.5), 'body', x + 4, y + 7, z + 21.5, 0, 0, .12); // where it goes in, where it comes out, and the lever that opens it
    nema(k, x, y + 19, z, '-y', 36, 5); k.add(rbox(12, 7, 8, 1), 'white', x + 4, y + 47, z + 23); for (let i = 0; i < 4; i++) k.add(tube([[x + 8 - i * 3, y + 47, z + 26], [x + 10 - i * 2, y + 40, z + 36], [x + 20 - i, y + 6, z + 34], [x + 26 - i, y - 28, z + 36], [x + 26 - i, y - 34, z + 44]], 1, 30, 6), ['red', 'dark', 'sock', 'board'][i]);
    k.add(ring(12, 7, 8, 28, 1), 'black', -172, 50, -84, PI / 2); k.add(ring(10.5, 7.6, 9, 28, 1), 'body2', -196, 66, -113, 0, .5, PI / 2 - .7); // the way out for the wires, and the clip where the tube joins them
    this.extra.push(k.build(this.M, this.root)); const f = new Kit(), g = this.cog = new THREE.Group(); f.add(shapeGeo(poly(Array.from({ length: 64 }, (_, i) => { const a = i / 64 * 2 * PI, r = i % 4 < 2 ? 15 : 13.4; return [cos(a) * r, sin(a) * r]; })), [circ(0, 0, 2.4), ...[0, 1, 2].map(i => circ(cos(i * 2.094) * 8, sin(i * 2.094) * 8, 3))], 5, .5), 'body', 0, 0, 0, PI / 2); this.extra.push(f.build(this.M, g)); g.position.set(x, y + 59, z); this.root.add(g);
  }
  feed(mm, i) { super.feed(mm, i); if (!this.taut) this.cog.rotation.y += mm / 11; }
  strand() { // the same sum as for every other roll, worked out as if it hung the usual way round and then turned a quarter
    const P = this.payout(this.spoolObj, O3, [0, FD.y - SPY, FD.x + 38 - SPX], -1, 1, [0, 0, -1], this.taut ? .1 : .45), Q = this.stP ||= P.map(() => [0, 0, 0]); P.forEach((a, i) => { Q[i][0] = SPX + a[2]; Q[i][1] = SPY + a[1]; Q[i][2] = SPZ - a[0]; }); return Q;
  }
  lcd() {
    const g = this.lcdG = new THREE.Group(), k = new Kit(); g.position.set(-226, 56, 0); g.rotation.set(-.733, -PI / 2, 0, 'YXZ'); this.root.add(g);
    k.add(rbox(104, 62, 4, 1.6), 'body2', -12, 0, 3); k.add(rbox(98, 56, 2, .8), 'dark', -12, 0, 5); k.add(ring(12, 8, 3, 30, .6), 'body2', 56, -10, 5, PI / 2); k.add(new THREE.CylinderGeometry(9, 9.6, 11, 26), 'black', 56, -10, 10, PI / 2); k.add(rbox(1.2, 6, .6, .2), 'white', 56, -5, 15.6); k.add(cyl(1.8, 1, 14), 'dark', 56, 16, 4, PI / 2); this.lParts = k.build(this.M, g);
    const m = this.screen = new THREE.Mesh(new THREE.PlaneGeometry(94, 52.9), this.screenTex()); m.position.set(-12, 0, 6.2); g.add(m);
  }
  bin() { // catches what comes off the end
    const k = new Kit(), { x, w, d, y, h } = BIN; k.add(rbox(w, 4, d, 1.5), 'body2', x, y - 2, 0); for (const s of [-1, 1]) { k.add(shapeGeo(rrect(-w / 2, 0, w / 2, h, 5), [rrect(-22, h - 17, 22, h - 7, 4)], 4, .8), 'body2', x, y - 3, s * (d / 2 - 2)); k.add(rbox(4, s < 0 ? h - 6 : h, d - 4, 1.5), 'body2', x + s * (w / 2 - 2), y - 3 + (s < 0 ? h - 6 : h) / 2, 0); } k.add(rbox(w + 5, 4, 5, 1.6), 'body2', x, y + h - 4, d / 2); k.add(rbox(w + 5, 4, 5, 1.6), 'body2', x, y + h - 4, -d / 2); k.add(rbox(5, 4, d + 4, 1.6), 'body2', x + w / 2, y + h - 4, 0);
    this.extra.push(k.build(this.M, this.root));
  }
  // ---- moving
  load(R) { const b = R.belt; this.base += this.lz / R2; this.W0 = b ? b.W0 : 0; this.lz = b && R.at0 ? R.at0 : 0; this.base -= this.lz / R2; } // a new job: the belt stays where it is
  bind(on) { on = on ? 1 : 0; if (on === this.on) return; this.pos.y += (on ? -1 : 1) * (this.lz - this.W0); this.on = on; }
  get travel() { return this.base + this.lz / R2; }
  set(x, y, z, sway = 0) {
    this.pos.x = x; this.pos.y = y; this.pos.z = z; if (!this.fil) return; const u = max(-50, min(50, x)), q = max(0, min(150, this.on ? y + this.lz - this.W0 : y)), up = this.on ? z - this.lz : 0; void sway;
    this.gantry.position.set(X0, BY, u); this.car.position.set(q, up, 0); const tp = this.tp ||= new THREE.Vector3(); tp.set(X0 + (q - up) * R2, BY + (q + up) * R2, u);
    this.bed.position.set(X0 + (this.lz * 2 - this.W0) * R2, BY - this.W0 * R2, 0); this.cloth.offset.x = -(this.travel / 224 % 1);
    const L = (a, b, z) => [X0 + (q + a - b) * R2, BY + (q + a + b) * R2, u + z], e = L(24, 122, -4), c = L(4, 116, 6);
    this.bendTube(this.cable, [L(-2, 108, 4), c, [c[0] - 18, c[1] + 26, c[2] + 14], [lerp(c[0], -236, .62), c[1] * .6 + 104, u * .45 - 38], [-244, 158 + q * .15, -92], [-228, 96, -116], [-196, 66, -113], [-174, 51, -96], [-172, 50, -82]]);
    this.bendTube(this.bedCable, [[-150, 60, -70], [-140, 60, -92], [-120, 46, -102], [-90, 32, -96], [-80, 30, -80]]);
    this.bendTube(this.fil, this.strand());
    this.bendTube(this.ptfe, [[FD.x - 29, FD.y, FD.z], [FD.x - 56, FD.y - 1, FD.z], [-136, 68, -126], [-170, 62, -118], [-196, 64, -113], [-214, 78, -116]]); // into the sleeve with the wires
    this.bendTube(this.ptfe2, [L(3, 117, 5), L(7, 127, 3), L(15, 133, -1), L(22, 130, -4), L(24, 121, -4)]); // and out of it again at the head
  }
  // ---- what has been printed rides along, tips over the end and lands in the bin. go is the part exactly as it was printed
  ride(go, b) {
    const g = new THREE.Group(), i = new THREE.Group(), x = X0 + (b.s0 + b.s1) / 2 + (this.lz - this.W0) / R2, z = (b.u0 + b.u1) / 2; i.rotation.copy(this.bed.rotation); i.position.set(this.bed.position.x - x, this.bed.position.y - BY, -z); i.add(go); g.add(i); g.position.set(x, BY, z); this.root.add(g); const r = { g, i, b, x, t0: this.travel, f: 0 }; this.riders.push(r); return r;
  }
  clearRiders() { for (const r of [...this.riders, ...this.binned]) { r.g.removeFromParent(); r.end?.(); } this.riders.length = this.binned.length = 0; this.carry = 0; this.gap = 0; this.nn = 0; }
  nest(b, n) { // where the next one comes to rest. Long ones end up standing on their nose against the wall, the rest lie as they fell
    const W = BIN.w - 14, D = BIN.d - 14, v = (a, s) => { const q = sin(n * 12.9898 + s * 78.233 + a) * 43758.5453; return q - Math.floor(q); }, S = b.s1 - b.s0, V = b.u1 - b.u0, big = max(S, V, b.H), even = min(S, V, b.H) > big * .8, sq = abs(S - V) < big * .2, tall = b.H > 1.25 * max(S, V) || even && v(4, 2) < .55, flip = tall && v(7, 5) < .5, L = tall ? b.H : b.s1 - b.s0, T = tall ? b.s1 - b.s0 : b.H, U = b.u1 - b.u0, c = max(1, Math.floor(W / (L + 3))), d = max(1, Math.floor(D / (U + 3))), i = n % (c * d), k = Math.floor(n / (c * d));
    return { tall, x: (tall ? flip ? b.H / 2 : -b.H / 2 : 0) + BIN.x + (c > 1 ? ((c - 1 - i % c) / (c - 1) - .5) * (W - L - 3) : 0), y: BIN.y + 1 + (tall ? T / 2 : 0) + min(k * T * .92, 110), z: (d > 1 ? (Math.floor(i / c) / (d - 1) - .5) * (D - U - 3) : 0), ry: (v(1, 1) - .5) * (even ? .7 : .3) + (flip ? PI : 0) + (sq && !tall ? Math.floor(v(3, 9) * 4) * PI / 2 : 0), rz: (tall ? -PI / 2 : 0) + (k ? (v(2, 3) - .5) * .22 : 0), hide: k * T > 120 };
  }
  move(dt) {
    if (this.gap > 0) { const d = min(this.gap, dt * 46); this.gap -= d; this.base += d; } if (this.carry) this.base += dt * (this.carry = min(95, this.carry + dt * 120)); let out = 0;
    for (const r of [...this.riders]) {
      const x = r.x + this.travel - r.t0, c = EX + 3; if (!r.f && x < c) { r.g.position.x = x; continue; } if (!r.f) { r.f = 1e-3; r.n = r.strip ? { x: BIN.x - 20, y: BIN.y, z: 0, ry: .5, rz: 0 } : this.nest(r.b, (this.nn = (this.nn || 0) + 1) - 1); }
      r.f += dt * 1.55; const u = min(1, r.f), T = u < .36 ? u / .36 : 1, w = max(0, (u - .36) / .64), n = r.n; // tip over the roller, then fall
      const tip = -1.0 * T * T * (1 - w) * 1.0; r.g.rotation.set(0, n.ry * w, tip + (n.rz) * w - .35 * sin(PI * w) * (1 - w)); r.g.position.set(lerp(c, c + 16, T) + (n.x - c - 16) * w, lerp(BY - 7 * T * T, n.y, w * w), lerp(r.g.position.z, n.z, w * .25));
      if (u >= 1) { r.g.position.set(n.x, n.y, n.z); r.g.rotation.set(0, n.ry, n.rz); this.riders.splice(this.riders.indexOf(r), 1); if (r.strip || n.hide) { r.g.removeFromParent(); r.end?.(); } else { this.binned.push(r); r.land?.(r); } out++; if (!r.strip) this.onLand?.(r); }
    }
    return out;
  }
  update(dt, st) { if (!st.still && !st.dark) { if (st.stuck !== this.fan1) this.fan1.rotation.z += dt * 47; this.fan2.rotation.z += dt * (st.fan ? 39 : 0); } this.move(dt); this.cloth.offset.x = -(this.travel / 224 % 1); }
  dispose() { this.clearRiders(); super.dispose(); }
}
