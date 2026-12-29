// Two printers that move differently from the rest: a tiny one with a single arm,
// and a big open one whose bed never moves while the whole gantry climbs.
import * as THREE from 'three';
import { Kit } from './core.js';
import { Printer, rbox, cyl, bcyl, ring, tube, shapeGeo, rrect, circ, poly, screw, nema, loft, makeSpool, tint, BED_Y, ROD_Z } from './printer.js';
import { BoxPrinter, label, F, lerp, sm, W, D, H } from './machines.js';

const { PI, sin, cos, max, min, abs, round } = Math;
const ex = (k, len, ax, x, y, z, s = 24) => { const r = ax === 'x' ? [0, 0, PI / 2] : ax === 'z' ? [PI / 2, 0, 0] : [0, 0, 0]; k.add(rbox(s, len, s, 1.8), 'black', x, y, z, ...r); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = rbox(a ? .5 : 6.6, len - 2, a ? 6.6 : .5, .2); g.translate(a * s / 2, 0, b * s / 2); k.add(g, 'dark', x, y, z, ...r); } };

// ---- Rattan Mini: bed slinger, one tower on the right, arm out over the plate
const TX = 158, AZ = -22; // tower and arm
export class MiniPrinter extends Printer {
  constructor(renderer, M, tex, q, opt) { MiniPrinter.o = opt; super(renderer, { ...M, body: tint(M, 'shellW', 0xc9ccca), mid: tint(M, 'shell', 0x6d7375, { metalness: .1 }), leaf: tint(M, 'orange', 0x2fae74) }, tex, q); }
  get SW() { return 184; } get SD() { return 184; }
  assemble(tex) {
    this.mini = 1; this.opt = MiniPrinter.o; this.lite = this.opt.lite; this.extra = []; this.fans = [];
    this.frame(); this.makeBed(tex); this.makeGantry(); this.carriage(); this.spoolHolder(); this.lcd(); this.dynamic(); this.tubes();
    this.mount = { touch: [this.root, 214, 250, 40, -.35], jet: [this.car, 25, 58, 10], claw: [this.car, 0, 84, 38, .8], bar: [this.gantry, -20, 88, 4, 190], barI: 9000, halo: [this.root, -8, 26, 136.5, 120] };
  }
  views() { return { menu: { x: 40, y: 168, z: 0, d: 760, a: -.42, p: .16, f: 30 }, board: { x: this.lite ? 110 : 40, y: this.lite ? 215 : 245, z: 0, d: this.lite ? 1080 : 1010, a: -.34, p: .17, f: 30 }, wipe: { x: 0, y: 95, z: 60, d: 470, a: -.12, p: .72, f: 30 }, heat: { x: -20, y: 118, z: 30, d: 450, a: -.35, p: .24, f: 30 } }; }
  park(h) { return { x: -112, y: 70, z: h + 14 }; }
  poses() { return { idle: { x: -96, y: 40, z: 60 }, wipe: { x: -112, y: 60, z: 100 }, heat: { x: -112, y: -78, z: 32 }, cool: h => ({ x: -112, y: 78, z: min(150, h + 45) }) }; }
  frame() {
    const k = new Kit();
    // base: a soft tray with the rail down the middle, and a wider foot under the tower
    k.add(shapeGeo(rrect(-108, -134, 200, 134, 26), [], 40, 5, 10), 'body', 0, 34, 0, PI / 2); k.add(shapeGeo(rrect(-100, -126, 192, 126, 22), [], 8, 2, 10), 'mid', 0, 12, 0, PI / 2);
    for (const x of [-84, 172]) for (const z of [-108, 108]) k.add(bcyl(13, 9, 1.4), 'rubber', x, 4.6, z);
    k.add(rbox(66, 7, 250, 3), 'mid', 0, 55, 0); for (const x of [-22, 22]) { k.add(rbox(9, 8, 244, 1), 'steel', x, 61, 0); for (let i = 0; i < 9; i++) k.add(cyl(1.7, .5, 10), 'dark', x, 65.1, -108 + i * 27); }
    k.add(rbox(6, 1.3, 236, .5), 'rubber', 0, 62, 0); for (const z of [-118, 118]) { k.add(rbox(30, 14, 12, 3), 'mid', 0, 63, z); k.add(ring(5.4, 2, 8, 24, .6), 'alu', 0, 63, z, 0, 0, PI / 2); }
    // tower
    k.add(rbox(58, 330, 64, 14, 5), 'body', TX, 214, AZ - 12); k.add(rbox(40, 296, 6, 2), 'mid', TX - 8, 210, AZ + 21); for (const x of [-20, 4]) k.add(cyl(4, 292, 28), 'chrome', TX + x, 210, AZ + 27); k.add(rbox(50, 12, 26, 4), 'body', TX - 6, 370, AZ + 26); k.add(rbox(52, 16, 30, 4), 'body', TX - 6, 62, AZ + 28);
    k.add(rbox(60, 12, 66, 5), 'mid', TX, 380, AZ - 12); for (let i = 0; i < 8; i++) k.add(rbox(1, 3, 40, .4), 'dark', TX + 29.2, 90 + i * 8, AZ - 12);
    // wiper and the little ramp the purged plastic slides down
    k.add(rbox(22, 5, 34, 2), 'mid', -119, 76, 6); k.add(rbox(16, 26, 8, 2), 'mid', -114, 62, 6); k.add(rbox(3, 6, 22, 1), 'white', -110, 81, 6); k.add(shapeGeo(poly([[0, 0], [30, -34], [30, -38], [0, -5]]), [], 30, .6), 'mid', -127, 78, 6, 0, PI, 0);
    this.statics = k.build(this.M, this.root);
    const l = label(1024, 160, c => { c.fillStyle = '#34393a'; c.font = F(700, 118); c.letterSpacing = '6px'; c.fillText('RATTAN', 6, 86); c.fillStyle = '#1f9a62'; c.fillText('mini', 420, 86); }, 92, 14.4); l.position.set(-46, 36, 134.3); this.root.add(l);
    const g = cyl(4, 292, 24); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(.85), 1)); const t = this.thr = new THREE.Mesh(g, this.M.thread); t.position.set(TX - 8, 210, AZ + 27); t.castShadow = t.receiveShadow = true; this.root.add(t);
  }
  makeBed(tex) {
    const k = new Kit(), B = -BED_Y; k.add(shapeGeo(poly([[-70, -66], [-30, -66], [-22, -34], [22, -34], [30, -66], [70, -66], [70, 66], [30, 66], [22, 34], [-22, 34], [-30, 66], [-70, 66]]), [], 6, .8), 'mid', 0, 74 + B, 0, PI / 2);
    for (const x of [-22, 22]) for (const z of [-34, 34]) k.add(rbox(20, 9, 32, 2), 'steel', x, 67 + B, z); for (const x of [-64, 64]) for (const z of [-58, 58]) k.add(cyl(3, 7, 14), 'alu', x, 79 + B, z);
    k.add(shapeGeo(rrect(-93, -93, 93, 93, 8), [], 5, .8), 'mid', 0, 84 + B, 0, PI / 2); for (const s of [-1, 1]) k.add(rbox(3, 1.8, 8, .5), 'steel', s * 40, 87.2 + B, -91.5); k.add(rbox(30, 8, 14, 2), 'blackp', 0, 78 + B, -96);
    this.bedParts = k.build(this.M, this.bed); this.makeSheet(tex, 'RATTAN MINI');
  }
  makeGantry() { // one arm, held only at the tower
    const k = new Kit(); k.add(rbox(288, 26, 24, 5), 'body', TX - 160, 62, AZ - 8); k.add(rbox(280, 9, 7, 1), 'steel', TX - 162, 62, AZ + 6); for (let i = 0; i < 10; i++) k.add(cyl(1.7, .5, 10), 'dark', TX - 292 + i * 28, 62, AZ + 9.7, PI / 2);
    for (const y of [52.6, 71.4]) k.add(rbox(282, 1.3, 6, .4), 'rubber', TX - 160, y, AZ + 7); k.add(rbox(16, 30, 30, 6), 'mid', TX - 304, 62, AZ - 6); k.add(rbox(70, 56, 34, 7), 'mid', TX - 4, 60, AZ + 37); nema(k, TX + 40, 62, AZ + 36, '-x', 30, 6);
    for (const [x, y] of [[-26, 78], [18, 78], [-26, 42], [18, 42]]) screw(k, TX + x, y, AZ + 54.5, 'z', 2.6); this.gParts = k.build(this.M, this.gantry);
  }
  carriage() {
    const k = new Kit(), c = this.car; k.add(cyl(4.1, 3, 6), 'brass', 0, 5.9, 0); k.add(new THREE.LatheGeometry([[0, 0], [.48, 0], [.55, .12], [2.9, 3.4], [3.05, 4.5]].map(p => new THREE.Vector2(...p)), 28), 'brass'); k.add(rbox(16, 10, 14, 2), 'sock', 0, 12.4, 0); k.add(rbox(14, 3, 12, 1), 'alu', 0, 18.4, 0); k.add(cyl(2.2, 8, 16), 'brass', 0, 22, 0);
    k.add(rbox(40, 34, 14, 3), 'mid', 0, 62, AZ + 14); k.add(rbox(44, 72, 34, 9, 5), 'body', 0, 60, 12); k.add(rbox(34, 16, 28, 5), 'body', 0, 25.5, 9); k.add(rbox(36, 15, 28, 5), 'mid', 0, 100, 10);
    k.add(shapeGeo(rrect(-16, -16, 16, 16, 7), [circ(0, 0, 12.6)], 4, 1, 18), 'mid', 0, 52, 29); k.add(rbox(26, 3, 2, .8), 'leaf', 0, 78, 29.2);
    k.add(loft([[-22, 40, 12, 10, 13], [-20, 25, 9, 9, 14], [-14, 12, 5, 6, 14], [-8, 7.4, 3.4, 3.4, 13]]), 'mid'); if (!this.lite) k.add(ring(4.4, 2.2, 8, 20, .7), 'black', 0, 110, 8);
    else { k.add(rbox(40, 14, 26, 5), 'body', 0, 114, 8); for (let i = 0; i < 4; i++) k.add(ring(4, 2.1, 9, 20, .7), 'black', -13.5 + i * 9, 124, 8); }
    this.cParts = k.build(this.M, c);
    const f = new Kit(); f.add(bcyl(5.4, 5, 1), 'black', 0, 0, 0, PI / 2); for (let i = 0; i < 9; i++) { const b = new THREE.BoxGeometry(7, 4.4, .8, 5, 1, 1); b.translate(8.6, 0, 0); b.rotateX(.6); f.add(b, 'black', 0, 0, 0, 0, 0, i / 9 * 2 * PI); } const g = this.fan1 = new THREE.Group(); this.extra.push(f.build(this.M, g)); g.position.set(0, 52, 28); c.add(g);
    this.blob = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35 })); this.blob.scale.set(0, 0, 0); this.blob.position.set(1.6, 3.4, 1.2); c.add(this.blob);
  }
  spoolHolder() {
    const k = new Kit(); this.at = this.lite ? [[-104, 338], [104, 338], [-104, 118], [104, 118]] : null; this.slots = [];
    if (!this.lite) { const Y = 400, x = TX + 6; k.add(rbox(20, 50, 30, 5), 'mid', x, 402, AZ - 12); k.add(bcyl(11, 96, 2), 'mid', x, Y + 50, AZ - 12, 0, 0, PI / 2); k.add(ring(16, 10, 5, 32, 1), 'body', x + 48, Y + 50, AZ - 12, 0, 0, PI / 2); k.add(rbox(16, 48, 18, 4), 'mid', x - 38, Y + 26, AZ - 12); k.add(rbox(50, 12, 18, 4), 'mid', x - 20, Y + 2, AZ - 12);
      const s = makeSpool(this.M, 0xff5a1f); s.group.rotation.z = PI / 2; this.spool.add(s.group); this.spool.position.set(x + 6, Y + 36, AZ - 12); this.slots.push(s); }
    else { // four open spools on a stand of its own
      const X = 330; k.add(rbox(120, 12, 330, 6), 'mid', X - 6, 12, 0); k.add(rbox(22, 400, 40, 8), 'body', X - 54, 214, 0); for (const y of [118, 338]) k.add(rbox(16, 26, 250, 6), 'body', X - 54, y, 0); k.add(rbox(26, 30, 60, 8), 'mid', X - 54, 424, 0); for (const z of [-140, 140]) k.add(bcyl(13, 6, 1), 'rubber', X - 6, 3.4, z);
      this.at.forEach(([z, y], i) => { k.add(bcyl(24, 12, 2, 36), 'mid', X - 43, y, z, 0, 0, PI / 2); k.add(bcyl(20, 78, 3, 36), 'body', X, y, z, 0, 0, PI / 2); k.add(ring(23, 14, 5, 36, 1), 'mid', X + 38, y, z, 0, 0, PI / 2); k.add(cyl(3, 1, 14), 'leaf', X + 41, y, z, 0, 0, PI / 2);
        const s = makeSpool(this.M, 0x888888, [.86, .7, .78, .6][i], i), g = i ? new THREE.Group() : this.spool; s.group.rotation.z = PI / 2; if (i) this.root.add(g); g.add(s.group); g.position.set(X, y - 6, z); this.slots.push(s); });
    }
    this.spoolObj = this.slots[0]; this.hParts = k.build(this.M, this.root);
  }
  lcd() {
    const g = this.lcdG = new THREE.Group(), k = new Kit(); g.position.set(132, 62, 100); g.rotation.x = -.95; this.root.add(g); k.add(rbox(84, 52, 14, 5, 4), 'mid', 0, 0, 0); k.add(rbox(74, 43, 1.4, .6), 'dark', 0, 0, 7); this.lParts = k.build(this.M, g);
    const m = this.screen = new THREE.Mesh(new THREE.PlaneGeometry(70, 39.4), this.screenTex()); m.position.z = 7.9; g.add(m);
  }
  tubes() {
    this.lines = []; this.ptfe = []; this.bedCable.m.visible = true; const M = this.M.ptfe || new THREE.MeshPhysicalMaterial({ color: 0xd8dcda, roughness: .35, transparent: true, opacity: .62 }); this.fil.m.visible = !this.lite;
    if (this.lite) for (let i = 0; i < 4; i++) { this.ptfe.push(this.mkTube(2, 48, 8, M)); const [z, y] = this.at[i], X = 330, R = this.slots[i].radius, m = new THREE.MeshPhysicalMaterial({ color: 0x888888, roughness: .35 }), t = new THREE.Mesh(tube([[X - 6, y - 6 + R * .4, z + (z < 0 ? 1 : -1) * R * .93], [X - 26, y + 40, z * .3], [X - 54 + (i % 2 ? 6 : -6), 404, (i - 1.5) * 9]], .95, 40, 8), m); this.root.add(t); this.lines.push(m); }
    // scraps from every color change, on the desk where they land
    const c = this.crumbs = new THREE.InstancedMesh(tube([[0, 1, 0], [4, 2.4, 2], [2, 4, 6], [-4, 2.6, 5], [-5, 3.4, -1], [0, 5.4, -3], [4, 4.4, 0]], 1.5, 26, 6), new THREE.MeshStandardMaterial({ roughness: .4 }), 90); c.castShadow = c.receiveShadow = true; c.frustumCulled = false; c.count = 0; this.root.add(c);
  }
  // k scraps so far, colors in the order they were flushed
  scraps(n, cols) {
    const c = this.crumbs; n = min(90, n); if (!c || n === c.count) return; const o = new THREE.Object3D(), q = new THREE.Color(), r = (i, s) => { const v = sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
    for (let i = min(c.count, n); i < n; i++) { const a = r(i, 1) * 2 * PI, d = Math.sqrt(r(i, 2)) * (16 + min(i, 60) * .62), h = max(0, min(i, 80) * .34 - d * .5); o.position.set(-168 + cos(a) * d * .9, h, 8 + sin(a) * d); o.rotation.set(r(i, 3) * .7, r(i, 4) * 6.3, r(i, 5) * .7); o.scale.setScalar(.75 + r(i, 6) * .6); o.updateMatrix(); c.setMatrixAt(i, o.matrix); c.setColorAt(i, q.set(cols[i % cols.length])); }
    c.count = n; c.instanceMatrix.needsUpdate = true; if (c.instanceColor) c.instanceColor.needsUpdate = true;
  }
  set(x, y, z, sway = 0) {
    this.pos.x = x; this.pos.y = y; this.pos.z = z; this.car.position.x = x; this.bed.position.set(0, BED_Y, y); this.gantry.position.y = BED_Y + z; this.M.thread.userData.uniforms.uRot.value = -z / 2; if (!this.bedCable) return;
    const gy = BED_Y + z; this.bendTube(this.cable, [[x + 8, gy + 104, -2], [x + 14, gy + 126, -14], [x * .7 + 40, gy + 142 - abs(x) * .1, AZ - 12], [TX - 34, gy * .5 + 190, AZ - 34], [TX - 8, 250, AZ - 48], [TX, 214, AZ - 44]]);
    this.bendTube(this.bedCable, [[0, BED_Y - 10, y - 102], [6, BED_Y - 14, y - 118], [30, 60, y * .5 - 150], [60, 34, -152 + y * .1], [70, 26, -138], [72, 24, -130]]);
    if (this.lite) this.ptfe.forEach((t, i) => this.bendTube(t, [[x - 13.5 + i * 9, gy + 128, 8], [x - 12 + i * 8, gy + 158, 6], [lerp(x, 200, .4), max(gy + 176, 400) + i * 7, 2 + i * 5], [lerp(x, 270, .8), 446 + i * 6, (i - 1.5) * 8], [272 + (i % 2 ? 6 : -6), 452, (i - 1.5) * 9], [276 + (i % 2 ? 6 : -6), 438, (i - 1.5) * 9]]));
    else { const s = this.spool.position, R = this.spoolObj.radius; this.bendTube(this.fil, [[x, gy + 113, 8], [x, gy + 136, 8], [lerp(x, s.x, .45), max(gy + 150, 330) + 24, 12 + sway], [s.x - 24, s.y - R * .7, s.z + R * .8], [s.x, s.y, s.z + R * .97], [s.x, s.y + R * .3, s.z + R * .93]]); }
  }
  // one nozzle: run to the side, push out the old color, wipe, come back
  swapTo(u, from, to, px, py) {
    const cx = -119; let x = px; if (u < .06) x = lerp(px, cx, sm(u / .06)); else if (u < .94) x = cx + (u > .8 ? 8 * sin(u * 260) * (1 - abs(u - .87) / .07) : 0); else x = lerp(cx, px, sm((u - .94) / .06));
    const b = u > .3 && u < .8 ? (u - .3) * 12 % 1 : 0; this.blob.scale.set(b * 4.2, b * 3.4, b * 4.2); return { x, y: py, ev: u < .3 ? 0 : u < .8 ? 1 : 2 };
  }
  update(dt, st) { if (!st.dark && st.stuck !== this.fan1) this.fan1.rotation.z += dt * 47; }
  spot(t, v, b) { const s = this.spool.position, g = BED_Y + this.pos.z; return t === 'tangle' ? v.set(s.x, s.y, s.z + 90) : t === 'belt' ? v.set(-40, g + 62, AZ) : super.spot(t, v, b); }
}

// ---- So-Low SV-Ate: fixed bed, four corner motors lift the whole gantry
const BY = 118, QX = 172, QZ = 170;
export class FlyPrinter extends BoxPrinter {
  get SW() { return 296; } get SD() { return 286; }
  assemble(tex) {
    const o = this.o = BoxPrinter.o; this.fly = 1; this.v = o.kind; this.kind = 'r1'; this.isMag = false; this.st = { fr: 'black', in: 'inside', name: 'SO-LOW', acc: '#f2f4f4', tag: 'SV-ATE', c: 1 };
    this.M = { ...this.M, shell: tint(this.M, 'shell', 0x1d1f21), orange: tint(this.M, 'orange', 0xb9bfc2, { metalness: .8, roughness: .35 }) }; this.extra = []; this.ports = []; this.tools = 1; this.dockY = 146; this.mt = false; this.rz = ROD_Z; this.doorA = this.doorT = 0;
    this.shell(); this.fixedBed(tex); this.beam(); this.heads(); this.spools(); this.front(); this.dynamicBox();
    this.mount = { touch: [this.root, -118, H + 34, D - 24, .12, 1], bar: [this.root, 0, H - 26, D - 20, 270], barI: 26000, halo: [this.root, 0, 74, D + 10, 210], breath: null, jet: [this.car, 26, 58, 8], claw: [this.car, 0, 74, 32], jets: [[this.tg[0], 28, 56, 8]], claws: [[this.tg[0], 0, 74, 33.5, .8]] };
  }
  shell() {
    const k = new Kit(), X = W - 8, Z = D + 2; for (const x of [-X, X]) { for (const z of [-Z, Z]) ex(k, H - 12, 'y', x, H / 2 + 8, z); for (const y of [80, H - 6]) ex(k, 2 * Z - 24, 'z', x, y, 0); } for (const z of [-Z, Z]) for (const y of [80, H - 6]) ex(k, 2 * X - 24, 'x', 0, y, z);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { k.add(rbox(34, 34, 34, 7), 'shell', x * X, H + 1, z * Z); k.add(bcyl(17, 12, 2), 'rubber', x * X, 6, z * Z); for (const a of [-1, 1]) { screw(k, x * X + a * 8, H - 22, z * Z + z * 12.4, z > 0 ? 'z' : '-z', 2.8); screw(k, x * X + a * 8, 98, z * Z + z * 12.4, z > 0 ? 'z' : '-z', 2.8); } }
    // electronics tray, with the board fan that never stops
    k.add(rbox(2 * W - 40, 56, 2 * D - 18, 5), 'inside', 0, 44, 0); k.add(rbox(2 * W - 40, 58, 3, 1), 'shell', 0, 44, Z + 6); for (const x of [-1, 1]) { k.add(rbox(3, 58, 2 * D - 24, 1), 'shell', x * (X + 6), 44, 0); for (let i = 0; i < 14; i++) k.add(rbox(1.4, 34, 5, .5), 'dark', x * (X + 7.6), 44, -100 + i * 13); }
    k.add(rbox(2 * W - 50, 5, 2 * D - 26, 2), 'shell', 0, 93, 0);
    // corner belts, their motors below and idlers on top
    for (const x of [-1, 1]) for (const z of [-1, 1]) { for (const d of [-5, 5]) k.add(rbox(1.4, H - 110, 8, .4), 'rubber', x * (X - 19) + d, H / 2 + 44, z * (Z - 22)); k.add(rbox(22, 22, 24, 4), 'shell', x * (X - 19), H - 18, z * (Z - 22)); k.add(ring(6, 2, 10, 24, .7), 'alu', x * (X - 19), 100, z * (Z - 22), PI / 2); k.add(rbox(5, H - 120, 9, 1), 'steel', x * (X - 14), H / 2 + 40, z * (Z - 1)); }
    this.statics = k.build(this.M, this.root); this.lid = new THREE.Group(); this.doorG = new THREE.Group(); this.ledBar = null; this.scr = [];
  }
  fixedBed(tex) {
    const k = new Kit(); k.add(shapeGeo(rrect(-151, -146, 151, 146, 6), [], 9, .8), 'alu', 0, -6, 0, PI / 2); for (const x of [-120, 120]) for (const z of [-116, 116]) { k.add(cyl(5, 14, 16), 'alu', x, -17, z); screw(k, x * 1.2, -1.2, z * 1.2, 'y', 1.2); } k.add(rbox(60, 8, 24, 2), 'blackp', 0, -15, -128);
    for (const x of [-1, 1]) k.add(rbox(4, 3, 8, .8), 'steel', x * 70, 1.2, -144.5); this.bedParts = k.build(this.M, this.bed); this.makeSheet(tex, 'SO-LOW SV-ATE');
    // the climbing frame: a rail down each side and one beam at the back, open at the front
    const f = this.ringG = new THREE.Group(), q = new Kit(); this.root.add(f); ex(q, 2 * QX - 30, 'x', 0, 30, -QZ, 20); for (const x of [-QX, QX]) { ex(q, 2 * QZ, 'z', x, 24, 0, 20); q.add(rbox(9, 7, 320, 1), 'steel', x, 37.5, 0); for (let i = 0; i < 11; i++) q.add(cyl(1.7, .5, 10), 'dark', x, 41.2, -145 + i * 29); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { q.add(rbox(34, 40, 36, 6), 'shell', x * QX, 34, z * QZ); screw(q, x * QX - 9, 34, z * QZ + z * 18.4, z > 0 ? 'z' : '-z', 2.6); screw(q, x * QX + 9, 34, z * QZ + z * 18.4, z > 0 ? 'z' : '-z', 2.6); }
    for (const x of [-1, 1]) { nema(q, x * 150, 78, -QZ + 4, '-y', 34, 14); for (const y of [56, 66]) { q.add(rbox(1.4, 6, 316, .5), 'rubber', x * 179, y, 0); q.add(rbox(1.4, 6, 316, .5), 'rubber', x * 165.6, y, 0); q.add(ring(6.6, 2, 7.4, 24, .7), 'alu', x * 172.4, y, 160); } q.add(rbox(22, 24, 18, 3), 'shell', x * 172, 62, 168); }
    this.extra.push(q.build(this.M, f));
  }
  front() {
    const g = this.lcdG = new THREE.Group(), k = new Kit(); this.root.add(g); g.position.set(104, 56, D + 24); g.rotation.x = -.5; k.add(rbox(104, 46, 16, 5), 'shell', 0, 0, 0); k.add(bcyl(9, 9, 1.2, 32), 'orange', 38, 0, 10, PI / 2); k.add(rbox(66, 38, 1.4, .6), 'dark', -12, 0, 7.8); const scr = this.screen = new THREE.Mesh(new THREE.PlaneGeometry(60, 33.75), this.screenTex()); scr.position.set(-12, 0, 8.7); g.add(scr); this.lParts = k.build(this.M, g);
    const l = label(1024, 128, c => { c.fillStyle = '#e8ebeb'; c.font = F(700, 100); c.letterSpacing = '10px'; c.fillText('SO-LOW', 6, 70); c.fillStyle = '#8d979b'; c.fillText('SV-ATE', 400, 70); }, 144, 18); l.position.set(-92, 46, D + 10.2); this.root.add(l);
  }
  set(x, y, z, sway = 0) {
    this.pos.x = x; this.pos.y = y; this.pos.z = z; const Y = BY + z; this.car.position.x = x; this.gantry.position.set(0, Y, -y); this.bed.position.set(0, BY, 0); if (this.ringG) this.ringG.position.y = Y; this.tg?.[0]?.position.set(x, Y, -y); if (!this.ptfe) return;
    const top = H + 46; this.bendTube(this.cable, [[x - 12, Y + 100, -y - 26], [x - 14, Y + 122, -y - 34], [x * .7 - 14, max(Y + 160, lerp(Y, top, .75)), lerp(-y, -150, .45)], [-26, top, -150], [-34, H + 30, -186], [-36, H - 6, -194]]); this.tubeFor(0); void sway;
  }
  tubeFor() { const t = this.ptfe?.[0], p = this.tg?.[0]?.position; if (!t || !p) return; const top = H + 62; this.bendTube(t, [[p.x + 6, p.y + 105, p.z], [p.x + 6, p.y + 130, p.z - 6], [lerp(p.x, 60, .4), max(p.y + 170, lerp(p.y, top, .8)), lerp(p.z, -120, .5)], [90, top, -140], [150, H + 26, -180], [176, H - 40, -204]]); }
  update(dt, st) { if (!st.dark) for (const f of this.fans) if (f !== st.stuck) f.rotation.z += dt * (st.fan ? 44 : 18); }
  door() { }
  surf() { return BY; }
  tip(v) { return v.set(this.pos.x, BY + this.pos.z, -this.pos.y); }
  views() { return { menu: { x: -100, y: 236, z: 0, d: 1130, a: -.40, p: .19, f: 30 }, board: { x: 20, y: 250, z: 0, d: 1250, a: -.38, p: .19, f: 30 }, wipe: { x: 0, y: 130, z: 20, d: 640, a: -.10, p: .62, f: 30 }, heat: { x: -20, y: 176, z: 20, d: 560, a: -.34, p: .20, f: 30 } }; }
  wide(h) { return { x: 0, y: BY + 24 + h * .4, z: 0, d: 390 + h * 1.9, a: -.24, p: .24, f: 30 }; }
  park(h) { return { x: -126, y: 124, z: h + 14 }; }
  popView(h) { return { x: 0, y: BY + 40, z: 360, d: 540 + h, a: -.14, p: .24, f: 30 }; }
  poses() { return { idle: { x: -110, y: 100, z: 90 }, wipe: { x: -126, y: 126, z: 150 }, heat: { x: -110, y: -104, z: 32 }, cool: h => ({ x: -126, y: 126, z: min(170, h + 60) }) }; }
  spot(t, v, b) { return t === 'tangle' ? v.set(this.spool.position.x + 36, this.spool.position.y + 10, this.spool.position.z + 70) : t === 'blob' ? v.set(this.pos.x + 2, BY + this.pos.z + 5, -this.pos.y + 4) : t === 'belt' ? v.set(-172, BY + this.pos.z + 60, 120) : v.set(b[0], BY + 1, -b[2]); }
}
