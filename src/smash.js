// DeathSmasher, a parody of the DeathRacers fought at RepRap fests: a printed tank with a little rider.
// The weapon hangs off the back. Knock a rider's head off and the kill switch in the neck stops the car.
import * as THREE from 'three';
import { MODELS } from './models.js';
import { finishedPrint, thumbAttr, portrait, disposeGeo } from './props.js';
import { material, Kit } from './core.js';
import { rbox, cyl } from './printer.js';
import { canvasTex } from './textures.js';
import { makeZ, poseZ } from './hosts.js';

const { PI, sin, cos, atan2, min, max, abs, hypot, round, random, exp } = Math, $ = i => document.getElementById(i);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, pick = a => a[random() * a.length | 0], wrap = a => atan2(sin(a), cos(a));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const box2 = (x, y, a, b, r) => { const p = abs(x) - a + r, q = abs(y) - b + r; return hypot(max(p, 0), max(q, 0)) + min(max(p, q), 0) - r; };
const limb = (x, y, z, a, b, c, d, e, f, r) => { const u = d - a, v = e - b, w = f - c, t = clamp(((x - a) * u + (y - b) * v + (z - c) * w) / (u * u + v * v + w * w)); return hypot(x - a - u * t, y - b - v * t, z - c - w * t) - r; };

// ---- the printed parts, each in the position it is printed in -----------------------------
function body(x, y, z) { // an open hull with a sloped nose, a seat, and the post that carries the weapon
  let d = max(box2(x, y, 37, 14.5, 4), z - 17, (x + z - 42) * .7071); d = max(d, -max(box2(x, y, 34.6, 12.1, 2.4), 2.4 - z, (x + z - 38.6) * .7071)); for (const s of [-24, 0, 24]) d = max(d, 2.6 - hypot(x - s, z - 7));
  d = min(d, max(box2(x - 1, y, 10, 12.4, 1), z - 10)); return max(min(d, max(box2(x + 28, y, 6.5, 8 - clamp((z - 14) / 22) * 2.6, 2), z - 35)), -z);
}
function torso(x, y, z) { // sitting down, hands on the knees, so nothing starts in mid air
  let d = max(box2(x, y, 6.4, 6.4, 2.4), z - 5); d = min(d, limb(x, y, z, 0, 0, 5, -.6, 0, 15.6, 5.4), limb(x, y, z, 0, 0, 14, 0, 0, 23, 2.3)); for (const s of [-1, 1]) d = min(d, max(box2(x - 8, y - s * 3.6, 7, 2.7, 1.6), z - 7), limb(x, y, z, -.6, s * 6, 17, 3.4, s * 7.2, 11, 2), limb(x, y, z, 3.4, s * 7.2, 11, 10, s * 4, 6.4, 1.9)); return max(d, z - 23, -z);
}
function head(x, y, z) { // a race helmet with a fin
  let d = hypot(x, y, z - 6) - 7.4; d = min(d, max(abs(y) - 1.5, hypot(x + 1, z - 7.4) - 10.4, 5 - z - x * .6, x - 5, (-x - z - 1.4) * .7071)); return max(d, -max(6.1 - x, abs(y) - 5.2, abs(z - 7) - 1.5), -z);
}
function bonk(x, y, z) { // a nozzle on a stick
  const r = hypot(x, y), h = max(abs(x) * .866 + abs(y) * .5, abs(y)); let d = max(h - 8.4, z - 9); d = min(d, max(r - (z < 12 ? 6.6 : 6.6 - (z - 12) * .34), z - 24)); d = min(d, max(r - 8.2 + abs(z - 13) * .9, 8 - z)); return max(d, -max(r - 3.1, z - 14), -z);
}
function loop(x, y, z) { // one rubber track
  const e = max(abs(x) - 24, 0), r = hypot(e, y), u = e ? 24 + atan2(e, abs(y)) * 10.4 : abs(x), k = clamp(sin(u * 1.12) * 2.6, -1, 1); return max(r - 10.9 - k * .75, 8.4 - r, z - 11, -z);
}
MODELS.smbody = { name: 'Smasher chassis', f: body, b: [-38, 38, -16, 16, 35], infill: 30, part: 1 };
MODELS.smarmor = { name: 'Rider and head', f: (x, y, z) => min(torso(x + 14, y, z), head(x - 14, y, z)), b: [-22, 24, -11, 11, 23], infill: 20, part: 1 };
MODELS.smrider1 = { name: 'Rider', f: torso, b: [-8, 16, -11, 11, 23], infill: 20, part: 1 };
MODELS.smhead1 = { name: 'Head', f: head, b: [-12, 8, -8, 8, 18], infill: 20, part: 1 };
MODELS.smhammer = { name: 'Bonker', f: bonk, b: [-10, 10, -10, 10, 24], infill: 50, part: 1 };
MODELS.smtire = { name: 'Pair of tracks', f: (x, y, z) => loop(x, abs(y) - 13.4, z), b: [-36.5, 36.5, -26, 26, 11], infill: 20, part: 1 };
MODELS.smtire1 = { name: 'Track', f: loop, b: [-36.5, 36.5, -12.5, 12.5, 11], infill: 20, part: 1 };
const BITS = [
  ['smbody', 'Chassis', 'Holds two motors and the weapon post. A good one drives faster.', 'orange'],
  ['smarmor', 'Rider and head', 'The kill switch is in the neck. The better the print, the harder a hit it takes.', 'white'],
  ['smhammer', 'Bonker', 'A nozzle on a stick, swung by the big servo. A good one hits harder.', 'galaxy'],
  ['smtire', 'Tracks', 'Print them in TPU for grip. Hard plastic slides.', 'tpuK'],
];
const HX = 390, HZ = 220, CZ = 55, R0 = 31, ROUND = 75, PIV = -28, REACH = 55; // arena half sizes and car sizes, in mm
const RIV = [['red', 'white', 'galaxy', 'tpuK'], ['ocean', 'lime', 'orange', 'tpuK'], ['macaw', 'orange', 'white', 'tpuK'], ['teal', 'red', 'lime', 'tpuK']], EXTRA = ['Zed', 'Zee'];
const SAM = { // UnrealSam runs every fight, and has the final word on everything
  intro: ['Five cars, five heads, one rulebook. And I wrote the rulebook.', 'Welcome to the smash! The grand prize is absolutely nothing. The fest adds a little cash, because they are soft.', 'Keep your fingers inside the barrier. Heads may leave it.'],
  next: ['Heads back on, everybody!', 'Glue is allowed. Crying is allowed. Again!', 'Officials found all the heads. Most of them. Go again!'],
  go: ['SMASH!', 'Off with their heads!', 'Go, go, go!'],
  off: ['{b} has lost their head!', 'Goodnight, {b}! Lovely swing by {a}!', '{a} sends {b} to the parts bin!', 'That is a head! That is {b}\u2019s head!', 'Kill switch! {b} is parked!'],
  mine: ['{a} takes the head off {b}! What a bonk!', 'Clean off! {a}, that was rude!', '{b} did not see that. {b} cannot see anything now!'],
  dead: ['Oh no. {b} is out! Somebody fetch that head!', '{b} has gone to pieces!'],
  wob: ['Ooh, that head is loose!', 'That neck has seen better layers!', 'Hold on to your hat! And your head!', 'Solid hit! Again! Again!', 'One more like that and we need the box!', 'It wobbles! It stays on! Good layer adhesion!', 'Not enough! Swing like you mean it!'],
  bump: ['Mind the paint!', 'That is a bumper, not a weapon!'],
  slow: ['The weapon is on the BACK, people!', 'Somebody hit somebody!', 'I flew in for this!'],
  idle: ['{a}, this is not a parking lot!', 'A parked car! Free head, everybody!'],
  time: ['Time! Officials, count the heads!'], win: ['{a} is the last head standing!', 'We have a winner, and it still has a face!'],
  end: ['Nobody died. Several heads did.', 'Final authority rests with me, and I say that was brilliant.', 'Put your heads together. Literally. They are in that box.'],
};

// one car, put together from the real prints
function car(f) {
  const g = new THREE.Group(), up = new THREE.Group(); g.add(up); const b = finishedPrint('smbody', f[0], .8); b.position.y = 5; up.add(b);
  const rid = finishedPrint('smrider1', f[1], .7); rid.position.set(-1, 15, 0); up.add(rid); const hd = finishedPrint('smhead1', f[2], .6), hdG = new THREE.Group(); hd.position.y = -6; hdG.add(hd); up.add(hdG);
  const own = material({ color: 0x9aa0a4, roughness: .35, metalness: .9 }), dark = material({ color: 0x16181a, roughness: .6 }), bat = material({ color: 0x2f6fd0, roughness: .5 }), wr = material({ color: 0xc9342a, roughness: .5 }), led = new THREE.MeshBasicMaterial({ color: 0x46ff8a }), wheels = [];
  const club = new THREE.Group(), bk = finishedPrint('smhammer', f[2], .7); bk.rotation.z = PI / 2; bk.position.x = -30; club.add(bk); club.position.set(PIV, 43, 0); { const k = new Kit(); k.add(cyl(2.3, 40, 12), 'dark', -22, 0, 0, 0, 0, PI / 2); k.add(cyl(6.5, 6, 20), 'own', 0, 0, 0); k.build({ own, dark }, club); } up.add(club);
  const tr = [-1, 1].map(s => { const t = finishedPrint('smtire1', f[3], .8); t.rotation.x = PI / 2; t.position.set(0, 12.2, s * 22 - 5.5); up.add(t); return t; });
  for (const x of [-24, 0, 24]) for (const s of [-1, 1]) { const w = new THREE.Group(), k = new Kit(); k.add(cyl(7.7, 9, 22), 'own', 0, 0, 0, PI / 2); for (let i = 0; i < 5; i++) k.add(cyl(1.5, 9.8, 8), 'dark', cos(i * 1.257) * 4.6, sin(i * 1.257) * 4.6, 0, PI / 2); k.build({ own, dark }, w); w.position.set(x, 12.2, s * 22); up.add(w); wheels.push(w); }
  const wh = new THREE.Group(); { const k = new Kit(); k.add(new THREE.TorusGeometry(5.6, 1, 8, 22), 'dark', 0, 0, 0, 0, PI / 2); k.add(rbox(1.4, 10, 1.6, .4), 'dark', 0, 0, 0); k.build({ dark }, wh); } wh.position.set(13, 24, 0); wh.rotation.z = -.5; up.add(wh);
  { const k = new Kit(); k.add(rbox(10, 9, 19, 2), 'bat', -15, 13, 0); k.add(rbox(9, 5, 15, 1), 'dark', 19, 11, 0); k.add(cyl(.8, 20, 8), 'wr', -7, 19, 5, 0, 0, PI / 2 - .15); k.add(cyl(1.6, 13, 10), 'dark', 15, 18, 0, 0, 0, .5); k.build({ bat, dark, wr }, up); }
  const lm = new THREE.Mesh(new THREE.SphereGeometry(2, 12, 8), led); lm.position.set(33, 13, 0); up.add(lm);
  g.scale.setScalar(1.1); return { g, up, hdG, club, wheels, wh, led, col: f[0].color, mats: [own, dark, bat, wr, led, ...[b, rid, hd, bk, ...tr].map(m => m.material)] };
}

export const Smash = {
  dsAll() { const p = this.save.ds?.parts, L = p ? BITS.map(b => p[b[0]]) : []; return L.length && L.every(Boolean) ? { s: round(L.reduce((a, q) => a + q.s, 0) / 4), f: L[0].f } : null; }, // the whole car, as one thing to show
  dsKey() { return 'smash' + BITS.map(b => this.save.ds.parts[b[0]].f).join(); },
  dsN() { const d = this.ds(); return BITS.filter(b => d.parts[b[0]]?.h > 0).length; },
  dsCar() { const r = car(BITS.map(b => this.fil(this.save.ds.parts[b[0]].f))); r.hdG.position.set(-1, 44, 0); r.club.rotation.y = 1.7; return r; },
  ds() { return this.save.ds ||= { kit: 0, parts: {}, w: 0, n: 0 }; },
  dsReady() { const d = this.save.ds; return !!d?.kit && BITS.every(b => d.parts[b[0]]?.h > 0); },
  dsWhy() { const d = this.save.ds; if (!d?.kit) return 'The kit is in the shop, under Parts.'; const n = BITS.filter(b => !(d.parts[b[0]]?.h > 0)).map(b => b[1].toLowerCase()); return `Yours still needs: ${n.join(', ')}.`; },
  dsCard() {
    const d = this.ds(); return `<p>${this.dsReady() ? 'Ready to fight. Pick the DeathSmasher arena at your next fest.' : 'Print these four parts, then take it to a fest.'}${d.n ? ` ${d.n} ${d.n > 1 ? 'fights' : 'fight'}, ${d.w} won.` : ''}</p>${BITS.map(([k, n, t, f]) => { const q = d.parts[k]; return `<div class="job" style="cursor:default"><img alt="" ${thumbAttr(this.st, k, this.fil(q?.f || f))}><h3>${n}</h3><span>${t}</span><div class="prow">${q ? `<b class="${q.h > 35 ? '' : 'need'}">${q.h > 0 ? `Scored ${q.s}, ${round(q.h)}% left` : 'Destroyed'}</b>` : ''}<button data-a="dsprint" data-v="${k}">${q ? 'Reprint' : 'Print it'}</button></div></div>`; }).join('')}`;
  },
  dsBuy() { const p = this.price({ price: 75 }), d = this.ds(); if (d.kit || this.save.money < p) return; this.save.money -= p; d.kit = 1; this.store(); this.purse(); this.snd.play('cash'); this.kitGo('smash'); this.toast('A bag of motors lands on the bench. Now print the car.', 4); },
  dsPrint(k) { this.ownJob(k, { ds: 1, ...(k === 'smtire' ? { tip: 'TPU grips the concrete. Tracks in hard plastic work, but they slide.' } : {}) }); },
  dsShip(j, g) { if (!j.ds || g.stars < 2) return j.ds ? '<div class="news"><p>UnrealSam would not let that part past inspection. Print it again.</p></div>' : ''; const d = this.ds(); d.parts[j.model] = { s: g.tot, f: this.fsel.id, h: 100, tpu: this.fsel.mat === 'TPU' ? 1 : 0 }; this.store(); const n = BITS.filter(b => d.parts[b[0]]?.h > 0).length; return `<div class="news"><p>${n < 4 ? `${n} of 4 DeathSmasher parts ready.` : 'Your DeathSmasher is complete. Take it to a fest.'}</p></div>`; },

  // ---- the arena, on the big table in the hall ----------------------------------------------
  dsBuild() {
    const s = this.hall.scene, root = new THREE.Group(), F = this.ff, d = this.ds(), own = []; s.add(root); root.position.z = CZ; this.pr.root.visible = false; if (this.festG) this.festG.visible = false;
    const tx = canvasTex(1760, 980, (c, w, h) => { // poured concrete, with last year's tire marks
      c.fillStyle = '#8b8a84'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${random() < .5 ? '255,255,250' : '40,40,38'},${random() * .07})`; const r = 2 + random() * 26; c.beginPath(); c.ellipse(random() * w, random() * h, r, r * (.4 + random() * .6), random() * 3, 0, 7); c.fill(); } c.strokeStyle = 'rgba(40,40,38,.55)'; c.lineWidth = 5; for (const x of [w / 3, w * 2 / 3]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke();
      c.save(); c.globalAlpha = .82; c.fillStyle = '#d4490f'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 190px "Barlow Condensed"'; c.fillText('DEATHSMASHER', w / 2, h / 2 + 6, w * .7); c.restore(); for (let i = 0; i < 26; i++) { const x = random() * w, y = random() * h, a = random() * 6, R = 60 + random() * 190; for (const o of [-22, 22]) { c.strokeStyle = 'rgba(24,24,24,.22)'; c.lineWidth = 15; c.setLineDash([7, 5]); c.beginPath(); c.arc(x, y, R + o, a, a + .6 + random() * 1.7); c.stroke(); } } c.setLineDash([]); });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(HX * 2, HZ * 2).rotateX(-PI / 2), new THREE.MeshStandardMaterial({ map: tx, roughness: .9 })); fl.position.y = 1; fl.receiveShadow = true; root.add(fl); own.push(fl.material);
    const mats = { red: material({ color: 0xd4490f, roughness: .5 }), white: material({ color: 0xece8de, roughness: .5 }), steel: material({ color: 0xa9b0b4, roughness: .35, metalness: .9 }) }, k = new Kit(); own.push(...Object.values(mats)); // race barriers all round, a crowd fence behind them
    const run = (n, w, at) => { for (let i = 0; i < n; i++) at(i, i & 1 ? 'white' : 'red', (i - (n - 1) / 2) * w); }; for (const q of [-1, 1]) { run(10, 80, (i, m, x) => k.add(rbox(79, 20, 15, 5), m, x, 10, q * (HZ + 8))); run(6, 73, (i, m, z) => k.add(rbox(15, 20, 70, 5), m, q * (HX + 9), 10, z)); }
    const fence = (x, z, r, L) => { k.add(cyl(2.4, L, 8), 'steel', x, 92, z, r ? PI / 2 : 0, 0, r ? 0 : PI / 2); k.add(cyl(2.4, L, 8), 'steel', x, 24, z, r ? PI / 2 : 0, 0, r ? 0 : PI / 2); const n = round(L / 26); for (let i = 0; i <= n; i++) { const o = (i / n - .5) * L; k.add(cyl(i % 7 ? 1.1 : 2.6, i % 7 ? 68 : 94, 6), 'steel', x + (r ? 0 : o), i % 7 ? 58 : 47, z + (r ? o : 0)); } }; fence(0, -HZ - 34, 0, HX * 2 + 70); fence(-HX - 35, 0, 1, HZ * 2 + 68); fence(HX + 35, 0, 1, HZ * 2 + 68); k.build(mats, root);
    const sam = makeZ(2, 0, own, this.q.name === 'low'); { const m = new Kit(), mm = { k: material({ color: 0x17191a, roughness: .5 }), s: material({ color: 0xc8cdd0, roughness: .25, metalness: 1 }) }; own.push(...Object.values(mm)); m.add(cyl(6, 420, 14), 's', 74, 188, 185); m.add(new THREE.CapsuleGeometry(26, 34, 8, 22), 's', 74, 400, 178, -.3); m.add(new THREE.TorusGeometry(27, 4, 8, 28), 'k', 74, 396, 179, PI / 2 - .3); m.build(mm, sam.g); } root.add(sam.g);
    const mk = f => { const r = car(f.map(i => this.fil(i))); root.add(r.g); return r; }, mine = BITS.map(b => d.parts[b[0]]), st = q => clamp((q.s - 40) / 60) * (.65 + .35 * q.h / 100), sk = clamp((F.skill - 50) / 40);
    const bots = [{ n: this.nm('You'), me: 1, ...mk(mine.map(q => q.f)), sp: .8 + .25 * st(mine[0]), need: 1660 + 860 * st(mine[1]), om: 9 + 7 * st(mine[2]), grip: (mine[3].tpu ? .72 : .3) + .28 * st(mine[3]) }, ...[...F.rivals, ...EXTRA].map((n, i) => { const k = i < 2 ? sk : sk * .4; return { n, ...mk(RIV[i]), sp: .84 + .08 * k, need: 2440 + 580 * k, om: 8.5 + 3 * k, grip: .74 + .2 * k, wit: i < 2 ? .35 + .45 * k : .3, ph: i * 2.6 }; })];
    const cG = new THREE.InstancedMesh(new THREE.BoxGeometry(5, 1.6, 3.4), new THREE.MeshStandardMaterial({ roughness: .5 }), 150); cG.castShadow = true; cG.frustumCulled = false; own.push(cG.material); const z0 = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 150; i++) { cG.setMatrixAt(i, z0); cG.setColorAt(i, new THREE.Color(1, 1, 1)); } root.add(cG);
    this.arena = { scene: s, root, bots, sam, tx, cG, chips: [], ci: 0, own, took: 0, T: 0, talk: 0, m4: new THREE.Matrix4(), q4: new THREE.Quaternion(), e3: new THREE.Euler(), pl: new THREE.Plane(new THREE.Vector3(0, 1, 0), -12), hitP: new THREE.Vector3(), keys: {} };
    if (!this.dsKeys) { this.dsKeys = 1; const kd = (e, on) => { const A = this.arena, key = e.key.length === 1 ? e.key.toLowerCase() : e.key, k = { ArrowUp: 'u', w: 'u', ArrowDown: 'd', s: 'd', ArrowLeft: 'l', a: 'l', ArrowRight: 'r', d: 'r', ' ': 'x' }[key]; if (!A || !k || k === 'x' && !A.go) return; if (k === 'x') { if (on && !e.repeat) this.dsSwing(A.bots[0]); } else A.keys[k] = on; e.preventDefault(); }; addEventListener('keydown', e => kd(e, 1)); addEventListener('keyup', e => kd(e, 0)); addEventListener('blur', () => { if (this.arena) this.arena.keys = {}; }); }
  },
  dsPark() { // start positions, facing the middle, heads on
    const A = this.arena, P = [[-290, 115], [290, 115], [0, -160], [-290, -115], [290, -115]]; A.bots.forEach((b, i) => { Object.assign(b, { x: P[i][0], z: P[i][1], a: atan2(P[i][1], -P[i][0]), vx: 0, vz: 0, tw: 0, s: 1.7, sd: 1, sc: 0, nk: b.need, cd: 0, ko: 0, out: 0, pl: 0, h: null, m: 0, mt: 0, re: 0, wob: 0, dmg: 0, idle: 0 }); b.up.add(b.hdG); b.hdG.position.set(-1, 44, 0); b.hdG.rotation.set(0, 0, 0); b.led.color.set(0x46ff8a); }); A.t = 0; A.go = 0; A.aim = null; A.end = 0; A.last = 0; A.nag = 0; this.dsPose();
  },
  dsView(far) { // far: a look at UnrealSam across the arena
    const p = this.h > this.w * 1.05, A = this.arena; this.rig.amax = 9; if (far) this.rig.go(p ? { x: 0, y: 150, z: CZ - 60, a: 0, p: .3, d: 1600, f: 34 } : { x: 170, y: 190, z: CZ - 60, a: 0, p: .27, d: 1500, f: 34 }); else this.rig.go({ x: 0, y: 0, z: CZ + (p ? 0 : 6), a: p ? PI / 2 : 0, p: p ? 1.14 : .98, d: p ? 790 : 890, f: 34 });
    if (!A) return; A.az = p ? PI / 2 : 0; const e = p && !far; A.sam.g.position.set(e ? -HX - 370 : 0, 0, e ? 0 : -HZ - (far ? 345 : 370)); A.sam.g.rotation.y = e ? PI / 2 : 0;
  },
  dsStart() { if (!this.arena) this.dsBuild(); this.dsPark(); this.hideAll(); this.dsView(); this.dsHud(); this.arena.cnt = 3.2; this.snd.play('beep'); if (this.fp.sq.length) this.dsSay('next'); },
  dsHud() {
    let e = $('dsH'); if (!e) { e = document.createElement('div'); e.id = 'dsH'; $('ui').append(e); } const A = this.arena, mouse = matchMedia('(hover:hover)').matches; e.innerHTML = `<div class="dsb">${A.bots.map(b => `<div><i style="background:${b.col}"></i><span>${esc(b.n)}</span></div>`).join('')}<b id="dsT"></b></div><b id="dsY">You</b><button id="dsL" class="quiet">Leave</button><p id="dsM">${this.fp.sq.length ? '' : mouse ? 'Your car follows the mouse. The weapon is on the back: point at a car behind you to back into it, then click to swing.' : 'Hold where you want to drive. The weapon is on the back: hold on a car behind you to back into it, then swing.'}</p><button id="dsB" class="go">Swing</button>`; $('top').hidden = true; A.face ||= portrait(this.st, A.sam.g, [0, 470, 0], 820); e.insertAdjacentHTML('beforeend', `<img id="dsF" alt="UnrealSam" src="${A.face}">`); $('dsL').addEventListener('click', () => { const l = $('dsL'); if (l.dataset.s) return this.dsLeave(); l.dataset.s = 1; l.textContent = 'Leave? You lose the match'; setTimeout(() => { if (l.isConnected) { delete l.dataset.s; l.textContent = 'Leave'; } }, 3500); });
    $('dsB').addEventListener('pointerdown', q => { q.preventDefault(); this.dsSwing(A.bots[0]); });
  },
  dsAim(e, down) { // touch: hold to drive. Mouse: the car follows, a click swings
    const A = this.arena; if (!A) return; if (!e) { if (!A.mouse) { A.held = 0; A.aim = null; } return; } A.mouse = e.pointerType === 'mouse'; if (down) { A.held = 1; if (A.mouse) this.dsSwing(A.bots[0]); } if (!A.held && !A.mouse) return; this.v2.set(e.clientX / this.w * 2 - 1, 1 - e.clientY / this.h * 2); this.ray.setFromCamera(this.v2, this.st.cam); if (this.ray.ray.intersectPlane(A.pl, A.hitP)) A.aim = { x: A.hitP.x, z: A.hitP.z - CZ };
  },
  dsChip(x, y, z, col, n, v = 150) { const A = this.arena; for (let i = 0; i < n; i++) { const a = random() * 7, s = v * (.3 + random()), k = A.ci++ % 150; A.chips[k] = { k, x, y, z, vx: cos(a) * s, vy: 90 + random() * 210, vz: sin(a) * s, a: random() * 6, b: random() * 6, w: random() * 20 - 10, s: .6 + random() * .9 }; A.cG.setColorAt(k, (this.cc ||= new THREE.Color()).set(col)); } A.cG.instanceColor.needsUpdate = true; },
  dsSay(k, a, b) { // UnrealSam, on the microphone
    const A = this.arena, L = SAM[k], big = !'wob bump slow'.includes(k); if (!A || !L || !big && A.T < (A.hush || 0)) return; let t = pick(L); if (t === A.lt && L.length > 1) t = L[(L.indexOf(t) + 1) % L.length]; A.lt = t; t = t.replaceAll('{a}', a?.n || '').replaceAll('{b}', b?.n || ''); A.talk = 1 + t.length * .04; A.hush = A.T + (big ? 2.6 : 5); const e = $('dsM'); if (e) { e.innerHTML = `<b>UnrealSam</b> ${esc(t)}`; A.clr = A.T + 3.2; } return t;
  },
  dsSwing(b) { const A = this.arena; if (!A?.go || b.out || b.sc > 0) return; b.sd = -b.sd; b.sc = .62; b.sh = 0; this.snd.burst?.(700, 1.2, .1, b.me ? .16 : .05); },
  dsOff(b, a, v) { // the head comes off, the kill switch opens, the car stops
    const A = this.arena; b.out = 1; b.pl = A.bots.filter(q => q.out).length - 1; if (a) a.ko++; const L = hypot(v.x, v.z) || 1, f = clamp(L * .55, 170, 430); b.h = { x: b.x, y: 46, z: b.z, vx: v.x / L * f, vy: 230 + random() * 120, vz: v.z / L * f, w: 8 + random() * 9, r: 0 }; A.root.attach?.(b.hdG); b.led.color.set(0xff2a1c); A.last = A.t; A.shake = a?.me || b.me ? .8 : .3; this.dsChip(b.x, 44, b.z, b.col, 14, 210); this.snd.play('crack'); this.snd.burst(300, 1, .2, .35); this.dsSay(b.me ? 'dead' : a?.me ? 'mine' : 'off', a, b);
  },
  dsBrain(b, A, dt) { // hunt, spin the tail round, back into them, swing
    let t = null, bd = 1e9; for (const o of A.bots) if (o !== b && !o.out) { const d = hypot(o.x - b.x, o.z - b.z) * (o.me ? o.idle > 2.5 ? .45 : 1.7 : 1) * (o === b.tg ? .8 : 1); if (d < bd) { bd = d; t = o; } } b.tg = t; if (!t) return null; const w = b.wit, dx = t.x - b.x, dz = t.z - b.z, d = hypot(dx, dz) || 1, r = abs(wrap(atan2(-dz, dx) - b.a - PI)); b.mt -= dt;
    if (b.m === 0 && d < 135) { b.m = 1; b.mt = .9; } else if (b.m === 1 && (r < 1 || b.mt < 0)) { b.m = 2; b.mt = 1.1 + random() * .8; } else if (b.m === 2 && (b.mt < 0 || d > 170)) { b.m = 0; }
    const px = b.x + PIV * cos(b.a), pz = b.z - PIV * sin(b.a), q = hypot(t.x - px, t.z - pz); if (q < REACH + 16 && r < 1.7) { b.re += dt; if (b.re > .85 - w * .75 + b.jit) { this.dsSwing(b); b.re = 0; b.jit = random() * .5 * (1 - w); } } else b.re = max(0, b.re - dt); b.jit ||= .2;
    const wv = (1 - w) * 60, sx = sin(A.t * 1.9 + b.ph) * wv, sz = cos(A.t * 1.6 + b.ph) * wv; if (b.m === 1) return { x: clamp(b.x - dx / d * 150 - dz / d * 70, -HX + 50, HX - 50), z: clamp(b.z - dz / d * 150 + dx / d * 70, -HZ + 50, HZ - 50), f: 1 }; return { x: t.x + sx, z: t.z + sz, r: b.m === 2 };
  },
  dsTick(dt) {
    const A = this.arena; if (!A) return; A.T += dt; const steps = max(1, Math.ceil(dt / .0125)), h = dt / steps; for (let i = 0; i < steps; i++) this.dsStep(h);
    if (A.cnt > 0) { const a = Math.ceil(A.cnt); A.cnt -= dt; const c = Math.ceil(A.cnt); if (c !== a) this.snd.play(c ? 'tap' : 'beep'); $('dsT').textContent = c > 0 ? c : 'Go'; if (A.cnt <= 0) { A.go = 1; if (this.fp.sq.length) this.dsSay('go'); else { A.talk = 1; A.clr = A.T + 4; } } }
    else if (A.go) { A.t += dt; const l = max(0, ROUND - A.t), al = A.bots.filter(b => !b.out); $('dsT').textContent = Math.ceil(l); if (A.t - A.last > 9 && !A.end) { A.last = A.t; this.dsSay('slow'); } if (!A.end && (l <= 0 || al.length < 2 || A.bots[0].out)) { A.end = al.length < 2 || l <= 0 ? 2.4 : 1.9; if (l <= 0) this.dsSay('time'); else if (al.length < 2) setTimeout(() => { if (this.arena === A) this.dsSay('win', al[0]); }, 900); } if (A.end && (A.end -= dt) <= 0) { A.go = 0; this.dsDone(); return; } }
    if (A.clr && A.T > A.clr) { A.clr = 0; const e = $('dsM'); if (e) e.textContent = ''; } document.querySelectorAll('#dsH .dsb>div').forEach((e, i) => { const b = A.bots[i]; e.classList.toggle('out', !!b.out); }); $('dsB')?.classList.toggle('wait', A.bots[0].sc > 0 || !!A.bots[0].out); this.dsPose(dt);
  },
  dsStep(dt) {
    const A = this.arena, B = A.bots, n = B.length; for (const b of B) {
      b.idle = A.go && hypot(b.vx, b.vz) < 45 && b.sc <= 0 ? (b.idle || 0) + dt : 0; b.cd -= dt; b.sc -= dt; b.wob *= exp(-dt * 4); const oa = b.a, os = b.s;
      if (b.idle > 6 && b.me && !A.nag) { A.nag = 1; this.dsSay('idle', b); }
      if (b.out || !A.go) { const k = exp(-dt * (b.out ? 7 : 3)); b.vx *= k; b.vz *= k; }
      else {
        let g; if (b.me) { const K = A.keys, kx = (K.r ? 1 : 0) - (K.l ? 1 : 0), ky = (K.d ? 1 : 0) - (K.u ? 1 : 0); if (kx || ky) { const c = cos(A.az || 0), s = sin(A.az || 0); g = { x: b.x + (kx * c + ky * s) * 160, z: b.z + (-kx * s + ky * c) * 160, f: 1 }; } else g = A.aim; } else g = this.dsBrain(b, A, dt);
        if (g) { const dx = g.x - b.x, dz = g.z - b.z, L = hypot(dx, dz); if (L > 16) { // like a tank: turn on the spot, forwards or backwards
          let e = wrap(atan2(-dz, dx) - b.a); if (!g.f) { if (g.r) b.rv = abs(e) > .9; else b.rv = abs(e) > (b.rv ? 1.2 : 1.7) && L < 260 && B.some(o => o !== b && !o.out && hypot(o.x - g.x, o.z - g.z) < 75); } else b.rv = 0; const q = b.rv ? -1 : 1; if (b.rv) e = wrap(e - PI); const tr = 5.6 * (.4 + .6 * b.grip); b.a += clamp(e * 6, -tr, tr) * dt; const th = clamp(cos(e) * 1.2, 0, 1) * min(1, L / 60) * 1150 * b.sp * (.5 + .5 * b.grip) * (b.rv ? .85 : 1) * q; b.vx += cos(b.a) * th * dt; b.vz -= sin(b.a) * th * dt; } }
        const ux = cos(b.a), uz = -sin(b.a), f = b.vx * ux + b.vz * uz, sx = b.vx - f * ux, sz = b.vz - f * uz, kf = exp(-dt * 2.9), ks = exp(-dt * (2 + 13 * b.grip)); b.vx = f * kf * ux + sx * ks; b.vz = f * kf * uz + sz * ks; const w = b.sd * 1.75 - b.s; b.s += clamp(w, -b.om * dt, b.om * dt);
      }
      b.tw = wrap(b.a - oa) / dt; b.ws = b.tw + (b.s - os) / dt; b.x += b.vx * dt; b.z += b.vz * dt; const lx = HX - R0, lz = HZ - R0; for (const [p, v, l] of [['x', 'vx', lx], ['z', 'vz', lz]]) if (abs(b[p]) > l) { b[p] = clamp(b[p], -l, l); if (abs(b[v]) > 120) this.snd.burst(500, 2, .04, .1); b[v] *= -.35; }
      const h = b.h; if (h) { h.vy -= 980 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt; h.r += h.w * dt; if (h.y < 8) { h.y = 8; if (abs(h.vy) > 60) this.snd.burst(900, 2, .04, .12); h.vy = abs(h.vy) > 50 ? h.vy * -.45 : 0; h.vx *= .75; h.vz *= .75; h.w *= .75; } if (abs(h.x) > HX - 8 && h.y < 34) { h.x = clamp(h.x, 8 - HX, HX - 8); h.vx *= -.5; } if (abs(h.z) > HZ - 8 && h.y < 34) { h.z = clamp(h.z, 8 - HZ, HZ - 8); h.vz *= -.5; } h.y > 40 || (h.vx *= exp(-dt * 1.4), h.vz *= exp(-dt * 1.4), h.w *= exp(-dt * 1.4)); }
    }
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = B[i], b = B[j], dx = b.x - a.x, dz = b.z - a.z, d = hypot(dx, dz) || 1, o = R0 * 2 - d; if (o > 0) { const nx = dx / d, nz = dz / d; a.x -= nx * o / 2; a.z -= nz * o / 2; b.x += nx * o / 2; b.z += nz * o / 2; const v = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (v < 0) { a.vx += nx * v * .7; a.vz += nz * v * .7; b.vx -= nx * v * .7; b.vz -= nz * v * .7; if (v < -260 && A.go) { this.snd.burst(420, 1.5, .07, .25); if (a.me || b.me) { A.shake = max(A.shake || 0, .25); this.dsSay('bump'); } } } } }
    if (A.go) for (const a of B) if (!a.out && abs(a.ws) > 3) { // where the weapon is, and how fast it moves
      const w = a.a + a.s, dx = -cos(w), dz = sin(w), px = a.x + PIV * cos(a.a), pz = a.z - PIV * sin(a.a); for (const b of B) if (b !== a && !b.out && b.cd <= 0) { const hx = b.x - px, hz = b.z - pz, t = clamp(hx * dx + hz * dz, 18, REACH), qx = hx - dx * t, qz = hz - dz * t; if (hypot(qx, qz) > 15) continue; const vt = a.ws * max(t, 46), vx = a.vx - b.vx + vt * sin(w), vz = a.vz - b.vz + vt * cos(w), v = hypot(vx, vz); if (v < 120) continue; b.cd = .8; b.sc = max(b.sc, .55); A.last = A.t; b.wob = 1; a.dmg = 1; if (a.me || b.me) A.hits = (A.hits || 0) + 1; if (v >= b.nk) this.dsOff(b, a, { x: vx, z: vz }); else { b.nk = max(200, b.nk - v * .3); b.vx += vx * .12; b.vz += vz * .12; this.dsChip(b.x, 42, b.z, b.col, 3, 100); this.snd.burst(1500, 1.5, .07, .25); if (a.me || b.me) { A.shake = .3; this.dsSay('wob'); } } } }
    for (const c of A.chips) if (c && !c.still) { c.vy -= 980 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; c.a += c.w * dt; c.b += c.w * .7 * dt; if (c.y < 2) { c.y = 2; if (abs(c.vy) < 60) { c.still = 1; c.a = 0; } c.vy *= -.35; c.vx *= .55; c.vz *= .55; c.w *= .5; } if (abs(c.x) > HX) { c.x = clamp(c.x, -HX, HX); c.vx *= -.5; } if (abs(c.z) > HZ) { c.z = clamp(c.z, -HZ, HZ); c.vz *= -.5; } c.d = 1; }
  },
  dsPose(dt = 0) {
    const A = this.arena; for (const b of A.bots) { b.g.position.set(b.x, 1, b.z); b.g.rotation.y = b.a; b.club.rotation.y = b.s; const f = b.vx * cos(b.a) - b.vz * sin(b.a); b.wheels.forEach((w, i) => { w.rotation.z -= (f + (i & 1 ? 1 : -1) * b.tw * 24) * dt / 11; }); b.wh.rotation.x += (clamp(b.tw * .25, -1.3, 1.3) - b.wh.rotation.x) * min(1, dt * 12); const h = b.h; if (h) { b.hdG.position.set(h.x, h.y, h.z); b.hdG.rotation.set(h.r, h.r * .4, h.r * .7); } else { const l = 1 - b.nk / b.need; b.hdG.rotation.set(sin(A.T * 31) * b.wob * .3 + l * .42, 0, cos(A.T * 27) * b.wob * .3 - l * .24); } }
    const y = $('dsY'); if (y) { const b = A.bots[0]; y.hidden = !!b.out; if (!b.out) { const v = this.v3.set(b.x, 66, b.z).applyMatrix4(A.root.matrixWorld).project(this.st.cam); y.style.transform = `translate(${(v.x + 1) / 2 * this.w}px,${(1 - v.y) / 2 * this.h}px) translate(-50%,-100%)`; } }
    { A.talk -= dt; const p = A.sam, T = A.T; poseZ(p, 2, T, max(dt, .001), A.talk > 0 ? 2 : -1, 0); p.arms.forEach((q, j) => { q.a.rotation.x = -p.talk * (.35 + .3 * sin(T * 4 + j * 2)); q.f.rotation.x = -p.talk * (.7 + .4 * sin(T * 5.3 + j)); }); }
    for (const c of A.chips) if (c?.d) { A.e3.set(c.a, c.b, 0); A.m4.compose(this.v3.set(c.x, c.y, c.z), A.q4.setFromEuler(A.e3), (this.v3b ||= new THREE.Vector3()).setScalar(c.s)); A.cG.setMatrixAt(c.k, A.m4); A.cG.instanceMatrix.needsUpdate = true; if (c.still) c.d = 0; }
    if (A.shake > .02) { A.shake *= exp(-dt * 9); this.rig.c.y += (random() - .5) * 12 * A.shake; }
  },
  dsDone() { // last head standing. Heads you took count too
    const A = this.arena, n = A.bots.filter(b => b.out).length, sc = b => clamp(18 + (b.ko || b.dmg ? 14 : 7) * (b.out ? b.pl : n) + 11 * b.ko, 0, 100), me = A.bots[0]; A.took += me.out ? 1 : .35; $('dsH')?.remove(); const t = this.dsSay('end'), h = me.ko ? ` You took ${me.ko} ${me.ko > 1 ? 'heads' : 'head'}.` : ''; this.evEnd(sc(me), `${me.out ? `Your head came off, so you finish ${['fifth', 'fourth', 'third', 'second', 'first'][me.pl]} of five.` : n > 3 ? 'Last head standing!' : 'Time ran out, and your head is still on.'}${h}</p><p>${[...A.bots].sort((a, b) => (b.out ? b.pl : 9) - (a.out ? a.pl : 9)).map((b, i) => `<span style="white-space:nowrap">${i + 1}. ${b.me ? '<b>' + esc(b.n) + '</b>' : esc(b.n)}</span>`).join(' &nbsp; ')}</p><p><b>UnrealSam:</b> ${esc(t || '')}`, A.bots.slice(1, 3).map(sc));
  },
  dsWear() { // the head takes the worst of it
    const A = this.arena, d = this.ds(), k = A.took / 3, L = []; for (const [p, w] of [['smarmor', 52], ['smbody', 24], ['smhammer', 30], ['smtire', 26]]) { const q = d.parts[p]; q.h = max(0, q.h - w * k * (.7 + random() * .6) - 4); if (q.h <= 0) L.push(BITS.find(b => b[0] === p)[1].toLowerCase()); } d.n++; this.store(); return `<p>${L.length ? `The ${L.join(' and the ')} did not make it. Print a new one before the next fight.` : `Your car is scratched but whole. The rider has ${round(d.parts.smarmor.h)}% left.`}</p>`;
  },
  dsLeave() { // the rounds left count as last place
    const F = this.fp; if (!F || !this.arena) return; $('dsH')?.remove(); while (F.sq.length < 3) { F.sq.push(0); this.ff.rivals.forEach((_, i) => { F.rv[i] += clamp(this.ff.skill, 20, 99); }); } if (F.e) F.e.on = 0; this.evDone();
  },
  dsDrop() { const A = this.arena; if (!A) return; $('dsH')?.remove(); A.root.removeFromParent(); A.tx.dispose(); A.root.traverse(o => { disposeGeo(o.geometry); if (o.isInstancedMesh) o.dispose(); }); for (const m of [...A.own, ...A.bots.flatMap(b => b.mats)]) m.dispose(); this.arena = null; this.pr.root.visible = true; if (this.festG) this.festG.visible = true; $('top').hidden = false; this.rig.amax = .8; },
};
