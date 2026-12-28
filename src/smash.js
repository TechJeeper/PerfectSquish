// DeathSmasher: a combat robot sold as a bag of motors and screws. You print the rest of it,
// take it to a fest, and try to bring it home in one piece.
import * as THREE from 'three';
import { MODELS } from './models.js';
import { finishedPrint, thumb } from './props.js';
import { material, Kit, hookNormalMatrix } from './core.js';
import { rbox, cyl, bcyl } from './printer.js';
import { canvasTex } from './textures.js';

const { PI, sin, cos, atan2, min, max, abs, hypot, round, random, exp } = Math, $ = i => document.getElementById(i);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, pick = a => a[random() * a.length | 0];
const box2 = (x, y, a, b, r) => { const p = abs(x) - a + r, q = abs(y) - b + r; return hypot(max(p, 0), max(q, 0)) + min(max(p, q), 0) - r; };

// ---- the printed parts, each in the position it is printed in -----------------------------
function body(x, y, z) { // a tub with axle holes, and a nose that carries the hammer
  x += 15; let d = max(box2(x, y, 31, 21, 5), z - 14); d = max(d, -max(box2(x, y, 28.4, 18.4, 3), 2.4 - z)); for (const s of [-1, 1]) d = max(d, 2.7 - hypot(x - s * 19, z - 7));
  d = min(d, max(box2(x - 43, y, 17, 8, 7), z - 5)); d = min(d, max(hypot(x - 54, y) - 3.1, z - 13)); return max(d, -z);
}
function armor(x, y, z) { // printed on its roof, so the flat side is the one the crowd sees
  const s = (x - 17 - z) * .7071; let d = max(abs(y) - 22, -x - 30, s, z - 13); d = max(d, -max(abs(y) - 19.7, -x - 27.7, s + 2.3, 2.4 - z)); for (let i = 0; i < 3; i++) d = max(d, -max(box2(x + 21 - i * 9, y, 1.6, 11, 1.5), z - 4)); return max(d, -z);
}
function hammer(x, y, z) { let d = min(hypot(x, y) - 9, box2(x, y, 20, 4.6, 1)); for (const s of [-1, 1]) d = min(d, box2(x - s * 17.5, y - s * 3.6, 4.2, 8.2, 1.2)); return max(d, 3.5 - hypot(x, y), z - 8, -z); }
function tire(x, y, z) { const r = hypot(x, y), a = atan2(y, x), k = clamp(sin(a * 13 + (z - 4.5) * .35) * 2.4, -1, 1); return max(r - 11.6 - k * .6, 7.1 - r, z - 9, -z); }
MODELS.smbody = { name: 'Smasher chassis', f: body, b: [-46, 46, -21, 21, 14], infill: 40, part: 1 };
MODELS.smarmor = { name: 'Wedge armor', f: armor, b: [-30, 31, -22, 22, 13], infill: 30, part: 1 };
MODELS.smhammer = { name: 'Spinning hammer', f: hammer, b: [-22, 22, -12, 12, 8], infill: 60, part: 1 };
MODELS.smtire = { name: 'Set of tires', f: (x, y, z) => tire(abs(x) - 14, abs(y) - 14, z), b: [-27, 27, -27, 27, 9], infill: 20, part: 1 };
MODELS.smtire1 = { name: 'Tire', f: tire, b: [-13, 13, -13, 13, 9], infill: 20, part: 1 };
const BITS = [
  ['smbody', 'Chassis', 'Holds the motors. Its score is how many hits you can take.', 'orange'],
  ['smarmor', 'Wedge armor', 'Its score is how little each hit hurts.', 'white'],
  ['smhammer', 'Spinning hammer', 'Its score is how hard you hit.', 'galaxy'],
  ['smtire', 'Tires', 'Grip. Print them in TPU, or you will skate.', 'tpuK'],
];
const HX = 420, HZ = 235, CZ = 55, R0 = 40, ROUND = 32; // arena, half sizes in mm

// one robot, put together from the real prints
function robot(G, f, flag) {
  const g = new THREE.Group(), M = G.st.M, up = new THREE.Group(); g.add(up); const b = finishedPrint('smbody', f[0], .8); b.position.set(15, 5, 0); up.add(b);
  const lid = finishedPrint('smarmor', f[1], .8), lidG = new THREE.Group(); lid.rotation.x = PI; lidG.add(lid); lidG.position.set(0, 30, 0); up.add(lidG);
  const ham = finishedPrint('smhammer', f[2], .8), hamG = new THREE.Group(); hamG.add(ham); hamG.position.set(54, 10.4, 0); up.add(hamG);
  const own = material({ color: 0x9aa0a4, roughness: .35, metalness: .9 }), dark = material({ color: 0x16181a, roughness: .6 }), fl = material({ color: flag, roughness: .8 }), wheels = [];
  for (const x of [-19, 19]) for (const s of [-1, 1]) { const w = new THREE.Group(), t = finishedPrint('smtire1', f[3], .7); t.rotation.x = PI / 2; t.position.z = -4.5; w.add(t); const k = new Kit(); k.add(cyl(7, 7, 24), 'own', 0, 0, 0, PI / 2); for (let i = 0; i < 5; i++) k.add(cyl(1.3, 7.6, 8), 'dark', cos(i * 1.257) * 4.4, sin(i * 1.257) * 4.4, 0, PI / 2); k.build({ own, dark }, w); w.position.set(x, 12, s * 27.4); up.add(w); wheels.push(w); }
  const k = new Kit(); k.add(cyl(.7, 46, 8), 'own', -24, 52, -14); k.add(new THREE.PlaneGeometry(17, 11), 'fl', -15, 69, -14); k.add(new THREE.PlaneGeometry(17, 11), 'fl', -15, 69, -14, 0, PI, 0); k.add(rbox(8, 3, 8, 1), 'dark', 54, 20, 0); k.build({ own, dark, fl }, up);
  { const q = new Kit(), bat = material({ color: 0x2f6fd0, roughness: .5 }), can = material({ color: 0xc9ced1, roughness: .3, metalness: .9 }), wr = material({ color: 0xc9342a, roughness: .5 }); q.add(rbox(26, 9, 15, 2), 'bat', -13, 13, 7); for (const e of [-1, 1]) q.add(cyl(5, 15, 18), 'can', 12, 13.5, e * 9, PI / 2); q.add(rbox(16, 3, 12, 1), 'dark', -14, 10, -9); q.add(cyl(.8, 26, 8), 'wr', 0, 18.6, 1, 0, 0, PI / 2 - .1); q.build({ bat, can, wr, dark }, up); own.userData.more = [bat, can, wr]; }
  g.scale.setScalar(1.12); void M; return { g, up, lidG, hamG, wheels, mats: [own, dark, fl, ...[b, lid, ham, ...wheels.map(w => w.children[0])].map(m => m.material)] };
}

export const Smash = {
  ds() { return this.save.ds ||= { kit: 0, parts: {}, w: 0, n: 0 }; },
  dsReady() { const d = this.save.ds; return !!d?.kit && BITS.every(b => d.parts[b[0]]?.h > 0); },
  dsWhy() { const d = this.save.ds; if (!d?.kit) return 'The kit is in the shop, under Parts.'; const n = BITS.filter(b => !(d.parts[b[0]]?.h > 0)).map(b => b[1].toLowerCase()); return `Yours still needs: ${n.join(', ')}.`; },
  dsCard() {
    const d = this.ds(), p = this.price({ price: 75 }); if (!d.kit) return `<h3>DeathSmasher</h3><div class="shop"><h3>DeathSmasher kit</h3><p>Motors, battery, radio and a bag of screws. You print the other 95%, then take it to a fest and fight.</p><button data-a="dsbuy" ${this.save.money < p ? 'disabled' : ''}>$${p}</button></div>`;
    return `<h3>DeathSmasher</h3><p>${this.dsReady() ? 'Ready to fight. Pick the DeathSmasher arena at your next fest.' : 'Print these four parts, then take it to a fest.'}${d.n ? ` ${d.n} ${d.n > 1 ? 'fights' : 'fight'}, ${d.w} won.` : ''}</p>${BITS.map(([k, n, t, f]) => { const q = d.parts[k]; return `<div class="job" style="cursor:default"><img alt="" src="${thumb(this.st, k, this.fil(q?.f || f))}"><h3>${n}</h3><span>${t}</span><div class="prow">${q ? `<b class="${q.h > 35 ? '' : 'need'}">${q.h > 0 ? `Scored ${q.s}, ${round(q.h)}% left` : 'Destroyed'}</b>` : ''}<button data-a="dsprint" data-v="${k}">${q ? 'Reprint' : 'Print it'}</button></div></div>`; }).join('')}`;
  },
  dsBuy() { const p = this.price({ price: 75 }), d = this.ds(); if (d.kit || this.save.money < p) return; this.save.money -= p; d.kit = 1; this.store(); this.purse(); this.snd.play('cash'); this.board('parts'); $('panel').querySelector('[data-a=dsprint]')?.scrollIntoView({ block: 'center' }); this.toast('A bag of motors lands on the bench. Now print the robot.', 4); },
  dsPrint(k) { this.ownJob(k, { ds: 1, ...(k === 'smtire' ? { tip: 'TPU grips the arena floor. Tires in hard plastic work, but they slide.' } : {}) }); },
  dsShip(j, g) { if (!j.ds || g.stars < 2) return j.ds ? '<div class="news"><p>That part would not survive the pit lane. Print it again.</p></div>' : ''; const d = this.ds(); d.parts[j.model] = { s: g.tot, f: this.fsel.id, h: 100, tpu: this.fsel.mat === 'TPU' ? 1 : 0 }; this.store(); const n = BITS.filter(b => d.parts[b[0]]?.h > 0).length; return `<div class="news"><p>${n < 4 ? `${n} of 4 DeathSmasher parts ready.` : 'Your DeathSmasher is complete. Take it to a fest.'}</p></div>`; },

  // ---- the arena, on the big table in the hall ----------------------------------------------
  dsBuild() {
    const s = this.hall.scene, root = new THREE.Group(), M = this.st.M, F = this.ff, d = this.ds(); s.add(root); root.position.z = CZ; this.pr.root.visible = false; if (this.festG) this.festG.visible = false;
    const tx = canvasTex(1680, 940, (c, w, h) => { c.fillStyle = '#26292b'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2; for (let x = 0; x <= w; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } for (let i = -20; i < 70; i++) { c.fillStyle = i & 1 ? '#e9b62c' : '#17191a'; for (const y of [0, h - 34]) { c.beginPath(); c.moveTo(i * 34, y + 34); c.lineTo(i * 34 + 34, y + 34); c.lineTo(i * 34 + 68, y); c.lineTo(i * 34 + 34, y); c.fill(); } } c.strokeStyle = '#d4490f'; c.lineWidth = 10; c.beginPath(); c.arc(w / 2, h / 2, 210, 0, 7); c.stroke(); c.fillStyle = 'rgba(240,238,232,.9)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 150px "Barlow Condensed"'; c.fillText('DEATHSMASHER', w / 2, h / 2, w * .8); for (let i = 0; i < 260; i++) { c.strokeStyle = `rgba(${random() < .5 ? '255,255,255' : '0,0,0'},${.05 + random() * .12})`; c.lineWidth = 1 + random() * 2; const x = random() * w, y = random() * h, a = random() * 6; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + cos(a) * 40, y + sin(a) * 40, x + cos(a + .6) * 90, y + sin(a + .6) * 90); c.stroke(); } });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: tx, roughness: .62 })); fl.position.y = 1; fl.receiveShadow = true; root.add(fl);
    const mats = { rail: material({ color: 0xd4490f, roughness: .45 }), post: material({ color: 0x1b1d1f, roughness: .5 }) }, k = new Kit(); for (const q of [-1, 1]) { k.add(rbox(HX * 2 + 24, 14, 12, 3), 'rail', 0, 7, q * (HZ + 6)); k.add(rbox(12, 14, HZ * 2 + 24, 3), 'rail', q * (HX + 6), 7, 0); for (const e of [-1, 1]) k.add(rbox(16, 70, 16, 3), 'post', q * (HX + 6), 35, e * (HZ + 6)); } k.build(mats, root);
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xcfe4ea, transparent: true, opacity: .13, roughness: .08, depthWrite: false }); for (const q of [-1, 1]) { const a = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, 54), glass); a.position.set(0, 40, q * (HZ + 6)); root.add(a); const b = new THREE.Mesh(new THREE.PlaneGeometry(HZ * 2, 54).rotateY(PI / 2), glass); b.position.set(q * (HX + 6), 40, 0); root.add(b); } glass.side = THREE.DoubleSide;
    // the house robot: a very large nozzle
    const nz = new THREE.Group(), prof = [[0, 0], [15, 0], [44, 34], [44, 40], [62, 40], [62, 92], [34, 92], [34, 170], [0, 170]].map(q => new THREE.Vector2(...q)); const br = new THREE.Mesh(new THREE.LatheGeometry(prof, 6 * 6), new THREE.MeshStandardMaterial({ color: 0xc89038, metalness: 1, roughness: .28 })); br.castShadow = true; nz.add(br); nz.position.y = 700; root.add(nz);
    const ring = new THREE.Mesh(new THREE.RingGeometry(50, 58, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xff5a1c, transparent: true, opacity: 0, depthWrite: false })); ring.position.y = 2.4; root.add(ring);
    const mk = (f, flag) => { const r = robot(this, f.map(i => this.fil(i)), flag); root.add(r.g); return r; }, mine = BITS.map(b => d.parts[b[0]]), st = q => clamp((q.s - 40) / 60) * (.65 + .35 * q.h / 100), sk = clamp((F.skill - 50) / 40), riv = [['red', 'galaxy', 'white', 'tpuK'], ['blue', 'lime', 'orange', 'tpuK']];
    const bots = [{ n: this.nm('You'), me: 1, ...mk(mine.map(q => q.f), 0xf4702c), hp0: 70 + 55 * st(mine[0]), arm: st(mine[1]), hit: .6 + .7 * st(mine[2]), grip: (mine[3].tpu ? .72 : .38) + .28 * st(mine[3]), sp: 1 }, ...F.rivals.map((n, i) => ({ n, ...mk(riv[i], i ? 0x3a8fe0 : 0xe04a3a), hp0: 78 + 12 * sk, arm: .35 + .45 * sk, hit: .62 + .15 * sk, grip: .72 + .2 * sk, sp: .74 + .05 * sk, ph: i * 2.6 }))];
    const cG = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 1.6, 3.4), new THREE.MeshStandardMaterial({ roughness: .5 }), 150); cG.castShadow = true; cG.frustumCulled = false; const z0 = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 150; i++) { cG.setMatrixAt(i, z0); cG.setColorAt(i, new THREE.Color(1, 1, 1)); } root.add(cG);
    this.arena = { scene: s, root, bots, nz, ring, tx, cG, chips: [], ci: 0, blots: [], own: [glass, fl.material, br.material, ring.material, cG.material, ...Object.values(mats)], took: 0, m4: new THREE.Matrix4(), q4: new THREE.Quaternion(), e3: new THREE.Euler(), pl: new THREE.Plane(new THREE.Vector3(0, 1, 0), -12), hitP: new THREE.Vector3(), keys: {} };
    if (!this.dsKeys) { this.dsKeys = 1; const kd = (e, on) => { const A = this.arena, k = { ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd', ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r' }[e.key]; if (A && k) { A.keys[k] = on; e.preventDefault(); } }; addEventListener('keydown', e => kd(e, 1)); addEventListener('keyup', e => kd(e, 0)); }
  },
  dsPark() { // start positions, facing the middle
    const A = this.arena, P = [[-300, 120, .4], [300, 120, PI - .4], [0, -165, -PI / 2]]; A.bots.forEach((b, i) => { Object.assign(b, { x: P[i][0], z: P[i][1], a: P[i][2], vx: 0, vz: 0, w: .4, hp: b.hp0, cd: 0, dealt: 0, took: 0, ko: 0, out: 0, tilt: 0 }); b.lidG.visible = true; b.up.rotation.set(0, 0, 0); b.up.position.set(0, 0, 0); }); A.t = 0; A.go = 0; A.nt = 6; A.ns = null; A.nz.position.y = 700; A.ring.material.opacity = 0; A.aim = null; A.end = 0; this.dsPose();
  },
  dsView(far) { const p = this.h > this.w * 1.05; this.rig.amax = 9; this.rig.go({ x: 0, y: 0, z: CZ + (p ? 0 : 14), a: p ? PI / 2 : 0, p: p ? 1.12 : .92, d: (p ? 840 : 960) * (far && !p ? 1.3 : 1), f: 34 }); if (this.arena) this.arena.az = p ? PI / 2 : 0; },
  dsStart() { if (!this.arena) this.dsBuild(); this.dsPark(); this.hideAll(); this.dsView(); this.dsHud(); this.arena.cnt = 3.2; this.snd.play('beep'); },
  dsHud() {
    let e = $('dsH'); if (!e) { e = document.createElement('div'); e.id = 'dsH'; $('ui').append(e); } const A = this.arena; e.innerHTML = `<div class="dsb">${A.bots.map((b, i) => `<div class="b${i}"><span>${b.n}</span><div class="bar"><i></i></div></div>`).join('')}<b id="dsT"></b></div><b id="dsY">You</b><p id="dsM">${this.fp.sq.length ? '' : matchMedia('(hover:hover)').matches ? 'Hold the mouse where you want to go, or use the arrow keys. Hit them from the side or behind.' : 'Touch where you want to go. Hit them from the side or behind.'}</p>`; $('top').hidden = true;
  },
  dsAim(e, down) { const A = this.arena; if (!A) return; if (!e) { A.held = 0; A.aim = null; return; } if (down) A.held = 1; if (!A.held) return; this.v2.set(e.clientX / this.w * 2 - 1, 1 - e.clientY / this.h * 2); this.ray.setFromCamera(this.v2, this.st.cam); if (this.ray.ray.intersectPlane(A.pl, A.hitP)) A.aim = { x: A.hitP.x, z: A.hitP.z - CZ }; },
  dsChip(x, y, z, col, n, v = 150) { const A = this.arena; for (let i = 0; i < n; i++) { const a = random() * 7, s = v * (.3 + random()), k = A.ci++ % 150; A.chips[k] = { k, x, y, z, vx: cos(a) * s, vy: 90 + random() * 210, vz: sin(a) * s, a: random() * 6, b: random() * 6, w: random() * 20 - 10, s: .6 + random() * .9 }; A.cG.setColorAt(k, (this.cc ||= new THREE.Color()).set(col)); } A.cG.instanceColor.needsUpdate = true; },
  dsHurt(b, dmg, by) { // what a hit does
    if (b.out) return; const real = min(b.hp, dmg); b.hp -= dmg; b.took += real; if (by) by.dealt += real; const c = b.mats[4 + (random() * 2 | 0)]?.color; this.dsChip(b.x, 18, b.z, c?.isColor ? c.clone() : 0xffffff, round(4 + dmg * .5), 120 + dmg * 5);
    if (b.hp <= 0) { b.out = 1; b.hp = 0; if (by) by.ko++; this.dsChip(b.x, 20, b.z, b.mats[4].color, 34, 260); b.lidG.visible = false; b.tilt = .28 * (random() < .5 ? -1 : 1); this.snd.play('crack'); this.snd.burst(300, 1, .25, .4); this.dsSay(b.me ? 'You are out!' : `${b.n} is out!`); }
  },
  dsSay(t) { const e = $('dsM'); if (e) { e.textContent = t; clearTimeout(this.dsQ); this.dsQ = setTimeout(() => { if (e.isConnected) e.textContent = ''; }, 2600); } },
  dsBrain(b, A) { // rivals: spin up, look for an open flank, go
    let t = null, bd = 1e9; for (const o of A.bots) if (o !== b && !o.out) { const d = hypot(o.x - b.x, o.z - b.z) * (o.me ? 1.15 : 1); if (d < bd) { bd = d; t = o; } } if (!t) return null; const n = (62 + (this.ff.skill - 62) * .4) / 100; let x, z; if (b.w < .55 && bd < 190) { x = b.x * 2 - t.x + sin(A.t * 1.3 + b.ph) * 120; z = b.z * 2 - t.z + cos(A.t * 1.1 + b.ph) * 120; x = clamp(x, -HX + 70, HX - 70); z = clamp(z, -HZ + 70, HZ - 70); } else { const side = bd > 130 ? 70 * n * (sin(b.ph + A.t * .4) > 0 ? 1 : -1) : 0; x = t.x + t.vx * .25 - sin(t.a) * side + sin(A.t * 2 + b.ph) * 46 * (1.1 - n); z = t.z + t.vz * .25 - cos(t.a) * side + cos(A.t * 1.7 + b.ph) * 46 * (1.1 - n); }
    if (A.ns && hypot(A.ns.x - b.x, A.ns.z - b.z) < 90) { x = b.x + (b.x - A.ns.x || 1) * 3; z = b.z + (b.z - A.ns.z || 1) * 3; } return { x, z };
  },
  dsTick(dt) {
    const A = this.arena; if (!A) return; const steps = max(1, Math.ceil(dt / .02)), h = dt / steps; for (let i = 0; i < steps; i++) this.dsStep(h);
    if (A.cnt > 0) { const a = Math.ceil(A.cnt); A.cnt -= dt; const c = Math.ceil(A.cnt); if (c !== a) this.snd.play(c ? 'tap' : 'beep'); $('dsT').textContent = c > 0 ? c : 'Go'; if (A.cnt <= 0) A.go = 1; } else if (A.go) { A.t += dt; const l = max(0, ROUND - A.t); $('dsT').textContent = `${Math.ceil(l)}`; const alive = A.bots.filter(b => !b.out); if (!A.end && (l <= 0 || alive.length < 2 || A.bots[0].out)) { A.end = 1.6; if (l <= 0) this.dsSay('Time!'); } if (A.end && (A.end -= dt) <= 0) { A.go = 0; this.dsDone(); } }
    document.querySelectorAll('#dsH .bar i').forEach((e, i) => { const b = A.bots[i]; e.style.width = b.hp / b.hp0 * 100 + '%'; }); this.dsPose(dt);
  },
  dsStep(dt) {
    const A = this.arena, B = A.bots; for (const b of B) {
      b.cd -= dt; if (b.out || !A.go) { b.vx *= exp(-dt * 3); b.vz *= exp(-dt * 3); if (A.cnt > 0) b.w = min(.8, b.w + dt * .3); }
      else {
        b.w = min(1, b.w + dt * .62); let g = null; if (b.me) { const K = A.keys, kx = (K.r ? 1 : 0) - (K.l ? 1 : 0), ky = (K.d ? 1 : 0) - (K.u ? 1 : 0); if (kx || ky) { const c = cos(A.az), s = sin(A.az); g = { x: b.x + (kx * c + ky * s) * 160, z: b.z + (-kx * s + ky * c) * 160 }; } else g = A.aim; } else g = this.dsBrain(b, A);
        const fx = cos(b.a), fz = -sin(b.a); if (g) { const dx = g.x - b.x, dz = g.z - b.z, L = hypot(dx, dz); if (L > 14) { let e = atan2(-dz, dx) - b.a; e = atan2(sin(e), cos(e)); const tr = 6.4 * (.45 + .55 * b.grip); b.a += clamp(e, -tr * dt, tr * dt); const th = clamp(cos(e) * 1.2, -.1, 1) * min(1, L / 70) * 1150 * b.sp * (.5 + .5 * b.grip); b.vx += cos(b.a) * th * dt; b.vz += -sin(b.a) * th * dt; } } void fx; void fz;
        const ux = cos(b.a), uz = -sin(b.a), f = b.vx * ux + b.vz * uz, sx = b.vx - f * ux, sz = b.vz - f * uz, kf = exp(-dt * 2.9), ks = exp(-dt * (2.6 + 11 * b.grip)); b.vx = f * kf * ux + sx * ks; b.vz = f * kf * uz + sz * ks;
      }
      b.x += b.vx * dt; b.z += b.vz * dt; const lx = HX - R0, lz = HZ - R0; if (abs(b.x) > lx) { b.x = clamp(b.x, -lx, lx); if (abs(b.vx) > 120) this.snd.burst(500, 2, .04, .1); b.vx *= -.35; } if (abs(b.z) > lz) { b.z = clamp(b.z, -lz, lz); if (abs(b.vz) > 120) this.snd.burst(500, 2, .04, .1); b.vz *= -.35; }
    }
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) { const a = B[i], b = B[j], dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz) || 1, o = R0 * 1.75 - d; if (o > 0) { const nx = dx / d, nz = dz / d; a.x -= nx * o / 2; a.z -= nz * o / 2; b.x += nx * o / 2; b.z += nz * o / 2; const v = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (v < 0) { a.vx += nx * v * .7; a.vz += nz * v * .7; b.vx -= nx * v * .7; b.vz -= nz * v * .7; } } }
    if (A.go && !A.end) for (const a of B) if (!a.out && a.cd <= 0 && a.w > .3) for (const b of B) {
      if (a === b || b.out) continue; const tx = a.x + cos(a.a) * 60, tz = a.z - sin(a.a) * 60; if (hypot(b.x - tx, b.z - tz) > 47) continue; const inc = atan2(-(a.z - b.z), a.x - b.x) - b.a, c = cos(inc), where = c > .6 ? .5 : c < -.5 ? 1.4 : 1.05, D = a.w * a.w * 17 * a.hit * where / (.75 + .6 * b.arm), nx = b.x - a.x, nz = b.z - a.z, L = hypot(nx, nz) || 1, P = 420 * a.w;
      b.vx += nx / L * P; b.vz += nz / L * P; a.vx -= nx / L * P * .45; a.vz -= nz / L * P * .45; b.a += (random() - .5) * 1.1 * a.w; a.w = .12; a.cd = .28; this.dsHurt(b, D, a); if (a.me || b.me) { this.snd.burst(1700, 1.5, .09, .3); this.snd.tone(150, .12, .22, 'square', 0, 60); A.shake = min(1, D / 26); if (a.me && !b.out) this.dsSay(where > 1.2 ? 'From behind!' : where > .9 ? 'Good hit!' : 'Only the armor. Go around.'); } break;
    }
    if (A.go) { // the squish
      if (!A.ns && (A.nt -= dt) < 0) { const q = pick(B.filter(b => !b.out)) || B[0]; A.ns = { x: clamp(q.x + q.vx * .5, -HX + 60, HX - 60), z: clamp(q.z + q.vz * .5, -HZ + 60, HZ - 60), t: 0 }; this.snd.play('hiss'); } const N = A.ns; if (N) { const o = N.t; N.t += dt; if (o < 1.5 && N.t >= 1.5) { for (const b of B) { const d = hypot(b.x - N.x, b.z - N.z); if (d < 74 && !b.out) { this.dsHurt(b, 18 / (.75 + .5 * b.arm), null); b.vx += (b.x - N.x) / (d || 1) * 380; b.vz += (b.z - N.z) / (d || 1) * 380; b.w *= .4; if (b.me) this.dsSay('Squished!'); } } A.shake = .7; this.snd.burst(120, 1, .3, .5); this.dsBlot(N); } if (N.t > 2.6) { A.ns = null; A.nt = 4.5 + random() * 3; } }
    }
    for (const c of A.chips) if (c && !c.still) { c.vy -= 980 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; c.b += c.w * .7 * dt; if (c.y < 2) { c.y = 2; if (abs(c.vy) < 60) { c.still = 1; c.a = 0; } c.vy *= -.35; c.vx *= .55; c.vz *= .55; c.w *= .5; } if (abs(c.x) > HX) { c.x = clamp(c.x, -HX, HX); c.vx *= -.5; } if (abs(c.z) > HZ) { c.z = clamp(c.z, -HZ, HZ); c.vz *= -.5; } c.d = 1; }
  },
  dsBlot(N) { const A = this.arena, m = new THREE.Mesh(new THREE.CylinderGeometry(46, 50, 3, 40), new THREE.MeshStandardMaterial({ color: pick(['#f4702c', '#0fa89c', '#e8e4d8', '#d92f2a']), roughness: .35 })); m.position.set(N.x, 1.8, N.z); m.receiveShadow = true; A.root.add(m); A.blots.push(m); if (A.blots.length > 4) { const o = A.blots.shift(); o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } },
  dsPose(dt = 0) {
    const A = this.arena; for (const b of A.bots) { b.g.position.set(b.x, 1, b.z); b.g.rotation.y = b.a; b.hamG.rotation.y -= dt * (b.out ? 0 : 46 * b.w); const f = b.vx * cos(b.a) - b.vz * sin(b.a); for (const w of b.wheels) w.rotation.z -= f * dt / 13; b.up.rotation.x += ((b.out ? b.tilt : 0) - b.up.rotation.x) * min(1, dt * 7); b.up.rotation.z = b.out ? 0 : clamp(f / 9000, -.03, .03); }
    const y = $('dsY'); if (y) { const b = A.bots[0]; y.hidden = b.out || !(A.cnt > 0 || A.t < 4); if (!y.hidden) { const v = this.v3.set(b.x, 60, b.z).applyMatrix4(A.root.matrixWorld).project(this.st.cam); y.style.transform = `translate(${(v.x + 1) / 2 * this.w}px,${(1 - v.y) / 2 * this.h}px) translate(-50%,-100%)`; } }
    const N = A.ns; A.nz.visible = !!N; if (N) { const t = N.t, y = t < 1.25 ? 330 : t < 1.5 ? 330 * (1 - ((t - 1.25) / .25) ** 2) + 3 : t < 1.9 ? 3 : 3 + 500 * ((t - 1.9) / .7) ** 2; A.nz.position.set(N.x, y, N.z); A.ring.position.set(N.x, 2.4, N.z); A.ring.material.opacity = t < 1.5 ? .5 + .5 * sin(t * 22) : 0; }
    for (const c of A.chips) if (c?.d) { A.e3.set(c.a, c.b, 0); A.m4.compose(this.v3.set(c.x, c.y, c.z), A.q4.setFromEuler(A.e3), (this.v3b ||= new THREE.Vector3()).setScalar(c.s)); A.cG.setMatrixAt(c.k, A.m4); A.cG.instanceMatrix.needsUpdate = true; if (c.still) c.d = 0; }
    if (A.shake > .02) { A.shake *= exp(-dt * 9); this.rig.c.y += (random() - .5) * 12 * A.shake; }
  },
  dsDone() {
    const A = this.arena, sc = b => clamp(.14 + .52 * b.dealt / (b.dealt + b.took + 12) + .17 * b.ko + .17 * b.hp / b.hp0, 0, 1) * 100, me = A.bots[0]; A.took += me.took / me.hp0; $('dsH')?.remove(); this.evEnd(sc(me), me.out ? 'Counted out. The pit crew is already taping it up.' : me.ko > 1 ? 'Last robot standing!' : me.dealt > me.took ? 'You gave more than you got.' : 'Still rolling, just about.', A.bots.slice(1).map(sc));
  },
  dsWear() { // fights cost parts: the armor first
    const A = this.arena, d = this.ds(), k = A.took / 3, L = []; for (const [p, w] of [['smarmor', 62], ['smbody', 34], ['smhammer', 30], ['smtire', 24]]) { const q = d.parts[p]; q.h = max(0, q.h - w * k * (.7 + random() * .6) - 3); if (q.h <= 0) L.push(BITS.find(b => b[0] === p)[1].toLowerCase()); } d.n++; this.store(); return `<p>${L.length ? `The ${L.join(' and the ')} did not make it. Print a new one before the next fight.` : `Your robot is scratched but whole. The armor has ${round(d.parts.smarmor.h)}% left.`}</p>`;
  },
  dsDrop() { const A = this.arena; if (!A) return; $('dsH')?.remove(); A.root.removeFromParent(); A.tx.dispose(); for (const m of [...A.own, ...A.bots.flatMap(b => [...b.mats, ...b.mats[0].userData.more])]) m.dispose(); A.blots.forEach(m => { m.geometry.dispose(); m.material.dispose(); }); this.arena = null; this.pr.root.visible = true; if (this.festG) this.festG.visible = true; $('top').hidden = false; this.rig.amax = .8; },
};
void bcyl; void hookNormalMatrix;
