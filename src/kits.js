// Kits from East3D: the shop sends the hardware, you print the rest. Finish one for reputation and show it at a fest.
// Headamommy is a parody of the Head(amame) headphones, OutOfParts of Out of Darts and its foam blaster kits,
// the DesperationSound Geoid of the Deposition Sound FDMGeo speakers, and the Vintage Bluetooth Speaker in vintage.js.
import * as THREE from 'three';
import { MODELS } from './models.js';
import { grow, kitPart, thumbAttr, portrait } from './props.js';
import { MACHINES } from './data.js';
import { material, Kit } from './core.js';
import { rbox, cyl } from './printer.js';
import { PARTS } from './build.js';
import { BPARTS } from './bubble.js';
import { VINT, buildVint } from './vintage.js';
import { SETS, SETID, SETBUILD, allKits } from './sets.js';

const { PI, sin, cos, min, max, abs, hypot, round, sqrt } = Math, $ = i => document.getElementById(i);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const box2 = (x, y, a, b, r = 0) => { const p = abs(x) - a + r, q = abs(y) - b + r; return hypot(max(p, 0), max(q, 0)) + min(max(p, q), 0) - r; };
const poly = (px, py, v) => { let d = 1e9, s = 1; for (let i = 0, n = v.length, j = n - 2; i < n; j = i, i += 2) { const ex = v[j] - v[i], ey = v[j + 1] - v[i + 1], wx = px - v[i], wy = py - v[i + 1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey)), bx = wx - ex * t, by = wy - ey * t; d = min(d, bx * bx + by * by); const a = py >= v[i + 1], b = py < v[j + 1], c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s; } return s * sqrt(d); };
const slab = (d, z, h, c = 1) => max(d, z - h, (d + z - h + c) * .7071, -z); // a flat shape with a soft top edge

// ---- the printed parts, each in the position it is printed in -----------------------------
function cup(x, y, z) { // an open ear cup. The grille is bare gyroid infill, like the real one: it looks good and lets the sound out
  const r = hypot(x, y); let d = max(r - 33, 30 - r, z - 17); d = min(d, max(box2(x, abs(y) - 33, 4, 3, 1.5), z - 12)); d = min(d, max(r - 7, z - 3));
  if (z < 8 && r < 33) { const k = .62, g = sin(x * k) * cos(y * k) + sin(y * k) * cos(z * k) + sin(z * k) * cos(x * k); d = min(d, max((abs(g) - .42) / (k * 1.6), r - 30.6, z - 5)); }
  return max(d, -z);
}
function yoke(x, y, z) { // the fork that holds one cup
  const r = hypot(x, y); let d = max(abs(r - 39) - 2.6, -y - 2); d = min(d, hypot(abs(x) - 38.5, y) - 5, box2(x, y - 50, 5.5, 10, 2)); d = max(d, 1.8 - hypot(abs(x) - 38.5, y), 1.7 - hypot(x, y - 54)); return slab(d, z, 8);
}
function band(x, y, z) { // the headband, printed on its side so the layers run along the bend
  const r = hypot(x, y); let d = max(abs(r - 62) - 2.1, -y); d = min(d, box2(abs(x) - 62, y + 3, 6, 9, 2)); d = max(d, 1.7 - hypot(abs(x) - 62, y + 5)); const a = Math.atan2(y, x) / PI * 20; if (y > 14) d = max(d, 1.1 - hypot((a - round(a)) * 9.7, abs(z - 6.5) < 3 ? 0 : abs(z - 6.5) - 3) + max(0, 59 - r)); return slab(d, z, 13);
}
function receiver(x, y, z) { // half a shell, with the ejection port and a rail on top
  let d = box2(x, y, 55, 12, 4); const t = x - round(x / 7) * 7; d = min(d, max(box2(x + 6, y - 12.5, 34, 3, .8), y > 13 ? 1.6 - abs(abs(t) - 3.5) - 0 : -9)); d = slab(d, z, 20, 2.4);
  d = max(d, -max(box2(x - 8, y - 3, 15, 4.2, 1.5), 13 - z)); for (const [a, b] of [[-48, 5], [-48, -6], [47, 6], [47, -7], [-18, -7]]) d = max(d, -max(hypot(x - a, y - b) - 2.4, 16 - z)); const g = x + 36 - round(clamp((x + 36) / 4.5, -2, 2)) * 4.5; return max(d, -max(box2(g, y - 1, .9, 7, .8), 17.6 - z), -z);
}
const GRIP = [-46, -8, -25, -8, -33, -39, -36, -42, -50, -40, -53, -37], STOCK = [-57, 9, -100, 11, -105, 8, -105, -26, -101, -29, -95, -28, -86, -7, -57, -8];
function furniture(X, Y, z) { // stock, grip and trigger guard, side by side
  const x = X - 70, y = Y - 15; let d = min(poly(x, y, STOCK) - 1.5, poly(x, y, GRIP) - 1.5); d = max(d, 2.6 - abs(poly(x, y, [-64, 5, -96, 6, -98, -14, -92, -3, -64, -3]) - 1.4) - (poly(x, y, [-64, 5, -96, 6, -98, -14, -92, -3, -64, -3]) < 0 ? 0 : 99)); d = min(d, max(abs(hypot(x + 15, y + 15) - 11) - 1.7, y + 9)); if (z > 11.5) { const g = y - x * .24 - round((y - x * .24) / 4) * 4; if (y < -13 && x < -28) d = max(d, .8 - abs(g)); } return slab(d, z, 14, 1.6);
}
function slide(x, y, z) { // the pump, a sleeve that rides on the magazine tube
  let d = max(box2(y, z - 10, 11, 10, 4), abs(x) - 20); d = max(d, -(hypot(y, z - 10) - 5.4)); const t = x - round(clamp(x / 6, -2, 2)) * 6; return max(d, -max(abs(t) - 1.3, 8.6 - max(abs(y), abs(z - 10) + 1)), -z);
}
const lever = (x, y) => max(hypot(x + 7, y) - 11, 8.4 - hypot(x + 12.4, y), abs(y) - 8.4);
function sear(x, y, z) { // the trigger and the catch that holds the spring back
  let d = lever(x + 14, y); let c = poly(x - 8, y, [-9, -8, 9, -8, 9, 2, 3, 2, -1, 8, -9, 8]) - .5; c = max(c, 2.1 - hypot(x - 4, y + 2)); return slab(min(d, c), z, 7, .8);
}
function muzzle(x, y, z) { const r = hypot(x, y); let d = max(r - 10.5 + max(0, z - 13) * .8, z - 17); d = max(d, 6.2 - r); const a = Math.atan2(y, x), t = (a / PI * 4 - round(a / PI * 4)) * 8; return max(d, -max(hypot(t, max(0, abs(z - 8) - 2.5)) - 1.6, 8.6 - r), -z); }
// the speaker: a cabinet printed on its back, a cut-gem baffle that leans back 5 degrees, and a ring round the woofer
const LEAN = .0875, WY = -10.6, TY = 22.6;
const gem = (x, y) => max(abs(x) + y * .025 - 28.4, abs(y) - 36.2, (abs(x) + abs(y) - 60.4) * .7071);
function cabinet(x, y, z) { // open at the front, an oval room inside, and the bass port grown into the back wall
  const r = hypot(x, y - 17), o = gem(x, y); let d = max(o, (o + 3 - z) * .7071, -z, z - 46 + y * LEAN); const room = (hypot(x / 25.2, y / 32.8) - 1) * 25; d = max(d, -max(room, 3.4 - z)); d = min(d, max(r - 9.4, z - 22)); d = max(d, 6.8 - r + max(0, 3 - z) * -.9, -max(box2(x, y + 20, 9, 5.5, 1.5), z - 1.6)); for (const s of [-1, 1]) d = max(d, 1.5 - hypot(x - s * 4.6, y + 20)); return d;
}
const cut = (A, B, C) => { const u = B.map((v, i) => v - A[i]), w = C.map((v, i) => v - A[i]); let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = hypot(...n) * (n[2] < 0 ? -1 : 1); n = n.map(v => v / l); return [...n, n[0] * A[0] + n[1] * A[1] + n[2] * A[2]]; };
const FACES = [cut([7.4, 31.8, 13], [28.6, 0, 13], [27.6, 34, 3]), cut([-7.4, 31.8, 13], [7.4, 31.8, 13], [0, 36.2, 8]), cut([29, -21, 13], [14.5, -36.2, 13], [29, -36, 6])];
function baffle(x, y, z) {
  const ax = abs(x), w = hypot(x, y - WY), t = hypot(x, y - TY); let d = max(gem(x, y), z - 13, -z); for (const f of FACES) d = max(d, f[0] * ax + f[1] * y + f[2] * z - f[3]);
  d = max(d, 19.4 - w, -max(w - 24.2, 11.4 - z), 5.6 - t, -max(t - 7.8, 11.6 - z)); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; d = max(d, 1 - hypot(x - cos(a) * 21.8, y - WY - sin(a) * 21.8)); } return d;
}
function ring(x, y, z) { const d = abs(hypot(x, y) - 22.2) - 1.9; return max(d, z - 3, (d + z - 2.2) * .7071, -z); }
function posts(x, y, z) { const X = x - (round(clamp(x / 15 + .5, -1, 2)) - .5) * 15, Y = abs(y) - 8, r = hypot(X, Y); return max(min(max(r - 4.4, z - 1.6), max(r - 2.7, z - 14)), 1 - r, -z); }
const two = (f, o) => (x, y, z) => f(abs(x) - o, y, z), M = (k, name, f, b, infill) => { MODELS[k] = { name, f, b, infill, part: 1 }; };
M('hmcup', 'Pair of ear cups', two(cup, 36), [-70, 70, -37, 37, 17], 15); M('hmcup1', 'Ear cup', cup, [-34, 34, -37, 37, 17], 15);
M('hmyoke', 'Pair of yokes', (x, y, z) => min(yoke(x + 26.8, y + 35, z), yoke(26.8 - x, 35 - y, z)), [-71.5, 71.5, -41, 41, 8], 30); // head to tail, so both fit the bed
  M('hmyoke1', 'Yoke', yoke, [-45, 45, -6, 61, 8], 30);
M('hmband', 'Headband', band, [-69, 69, -13, 65, 13], 40);
M('opbody', 'Blaster body', receiver, [-56, 56, -13, 17, 20], 12); M('opgrip', 'Stock and grip', furniture, [-37, 72, -29, 29, 14], 15);
M('oppump', 'Pump slide', slide, [-21, 21, -12, 12, 20], 25); M('opsear', 'Trigger and sear', sear, [-28, 19, -10, 10, 7], 60);
M('optrig1', 'Trigger', (x, y, z) => slab(lever(x, y), z, 7, .8), [-14, 6, -10, 10, 7], 60); M('optip', 'Muzzle', muzzle, [-11, 11, -11, 11, 17], 30);

const GS = .75, gs = f => (x, y, z) => f(x / GS, y / GS, z / GS) * GS; // drawn big, printed at three quarters, so a pair fits a small bed and slices fast
M('gecab', 'Pair of cabinets', two(gs(cabinet), 24), [-46, 46, -28, 28, 37.5], 12); M('gecab1', 'Cabinet', gs(cabinet), [-22.5, 22.5, -28, 28, 37.5], 20); M('gebaf', 'Pair of baffles', two(gs(baffle), 24), [-46, 46, -28, 28, 9.8], 20); M('gebaf1', 'Baffle', gs(baffle), [-22.5, 22.5, -28, 28, 9.8], 20);
M('gering', 'Pair of accent rings', two(gs(ring), 20.5), [-39.5, 39.5, -19, 19, 2.3], 100); M('gering1', 'Accent ring', gs(ring), [-19, 19, -19, 19, 2.3], 100); M('gepost', 'Crossover stand-offs', posts, [-28, 28, -13, 13, 14], 60);

grow(1.35, 'hmcup', 'hmcup1', 'hmyoke', 'hmyoke1', 'hmband'); grow(1.7, 'opbody', 'opgrip', 'oppump', 'opsear', 'optrig1', 'optip'); grow(1.4, 'gecab', 'gecab1', 'gebaf', 'gebaf1', 'gering', 'gering1', 'gepost');

export const KITS = {
  head: { name: 'Headamommy', by: 'Headphone kit', price: 65, rep: 15, box: 'Two drivers, plush ear pads, a leather strap and a cable. You print the rest. The ear grilles are bare gyroid infill, so your infill finally gets seen.', buy: 'Two drivers and a leather strap land on the bench. Now print the headphones.', done: 'You put them on. For a moment, nobody can hear the printer.',
    parts: [['hmcup', 'Ear cups', 'A pair. The grille is thin gyroid with nothing behind it, so go slow and keep it clean.', 'teal'], ['hmyoke', 'Yokes', 'The two forks the cups hang from. Flat and easy.', 'galaxy'], ['hmband', 'Headband', 'It bends every time you put it on. Print it in PETG. PLA slowly goes slack, so it scores less.', 'blue']],
    who: 'Someone wearing earbuds, on purpose', q: 'You printed those? How do they sound?', o: [['Try them. The grille is just gyroid infill', 3], ['Like plastic, mostly', 1], ['Please do not touch them', 0]] },
  blast: { name: 'OutOfParts Preacher', by: 'Foam dart blaster kit', price: 55, rep: 20, box: 'A spring, two steel rods, a barrel, foam darts and a bag of screws that is one screw short. Hence the name. You print everything else.', buy: 'A big spring lands on the bench. So do most of the screws.', done: 'Shuck-shuck. The first foam dart goes straight into the coffee.',
    parts: [['opbody', 'Body', 'Holds the spring and all your fingers in the right places.', 'teal'], ['opgrip', 'Stock and grip', 'The part people hold. Ringing walls get noticed.', 'lime'], ['oppump', 'Pump slide', 'It slides on a steel rod, so a rough print makes a rough pump.', 'white'], ['opsear', 'Trigger and sear', 'Tiny, and it holds back the whole spring. Slow down and print it as solid as you can.', 'red'], ['optip', 'Muzzle', 'Has to be bright orange, so everyone can see it is a toy.', 'orange']],
    who: 'A kid, and a parent who is already sighing', q: 'Does it shoot?', o: [['Foam only. Glasses on, and never at faces', 3], ['It is for display', 1], ['Catch!', 0]] },
  geo: { name: 'DesperationSound Geoid', by: 'Bookshelf speaker kit', price: 90, rep: 25, box: 'Two paper woofers, two soft dome tweeters, two crossovers, wire, and a bag of fluff that is supposed to be there. You print the boxes.', buy: 'Two woofers, two tweeters and a bag of fluff land on the bench. Now print the boxes.', done: 'The first note rattles every nozzle in the drawer. You turn it up.',
    parts: [['gecab', 'Cabinets', 'A pair, printed on their backs. A thin box buzzes along with the music, so use 3 walls or more.', 'galaxy'], ['gebaf', 'Front baffles', 'All those angles, and everyone sits facing them. Nowhere to hide a bad layer.', 'teal'], ['gering', 'Accent rings', 'They go round the woofers. Pick the color you want people to ask about.', 'orange'], ['gepost', 'Crossover stand-offs', 'Eight tiny posts for the crossover boards. Give each layer time to cool.', 'white']],
    who: 'Someone in a band shirt, already reaching for the volume', q: 'Can plastic make a good speaker?', o: [['Yes, if the walls are thick and nothing buzzes', 3], ['It gets loud, anyway', 1], ['What?', 0]] },
};
Object.assign(KITS, { vint: VINT }, SETS); allKits(() => KITS); // the Print Sets work just like the big kits, only smaller
export const KITBOX = [185, 215]; // how wide or tall a finished kit stands, on a fest table and on the bench
const ORANGE = f => ['orange', 'asaO'].includes(f.id), idOf = k => k.startsWith('kit_') ? k.slice(4) : '', pics = {};
const CROWD = { smash: { who: 'A nine year old with a clipboard', q: 'How do you take the head off?', o: [['Swing the back end around, fast', 3], ['We do not talk about it', 0], ['With difficulty', 1]] }, ...Object.fromEntries(Object.entries(KITS).map(([k, K]) => ['kit_' + k, K])) };

// ---- the finished things, put together from the real prints -------------------------------
const flat = (k, f, h) => { const g = new THREE.Group(), m = kitPart(k, f, h); m.rotation.x = PI / 2; g.add(m); return g; }; // stands a flat print up: print x and y become across and up
function buildHead(f) {
  const g = new THREE.Group(), up = new THREE.Group(), own = { pad: material({ color: 0x1b1c1f, roughness: .85 }), lea: material({ color: 0x7a4a28, roughness: .7 }), met: material({ color: 0xb9bdc0, roughness: .3, metalness: .9 }), wood: material({ color: 0xb98a55, roughness: .75 }) }, k = new Kit(); g.add(up); up.position.y = 92;
  const b = flat('hmband', f[2], .7); b.position.z = -6.5; up.add(b);
  for (const s of [-1, 1]) {
    const y = flat('hmyoke1', f[1], .7), p = new THREE.Group(); y.rotation.y = s * PI / 2; p.add(y); p.position.set(s * 58, -50, 0); up.add(p);
    const c = kitPart('hmcup1', f[0], .55); c.rotation.z = s * PI / 2; c.position.set(s * 71, -50, 0); up.add(c);
    k.add(cyl(26, 3, 36), 'met', s * 63, -50, 0, 0, 0, PI / 2); k.add(cyl(9, 1, 24), 'pad', s * 65, -50, 0, 0, 0, PI / 2); k.add(new THREE.TorusGeometry(23, 8, 14, 40), 'pad', s * 49, -50, 0, 0, PI / 2);
  }
  k.add(new THREE.TorusGeometry(55, 1.5, 8, 44, PI * .84).scale(1, .96, 6).rotateZ(PI * .08), 'lea', 0, 0, 0);
  k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-62, -84, 0], [-62, -90, 8], [-48, -90.4, 30], [0, -90.4, 40], [40, -90.4, 26], [58, -90.4, 40]].map(p => new THREE.Vector3(...p))), 50, 1.5, 8), 'pad');
  k.add(cyl(5, 142, 20), 'wood', 0, -20, 0); k.add(new THREE.CapsuleGeometry(7, 20, 8, 20), 'wood', 0, 46, 0, PI / 2); k.add(cyl(30, 5, 44), 'wood', 0, -89.5, 0); k.build(own, up); g.scale.setScalar(.62); return g;
}
function buildBlast(f) {
  const g = new THREE.Group(), up = new THREE.Group(), own = { met: material({ color: 0xc3c7ca, roughness: .25, metalness: .95 }), dark: material({ color: 0x232527, roughness: .6 }), foam: material({ color: 0x2f7fd6, roughness: .95 }), tip: material({ color: 0xf08a2c, roughness: .8 }), wood: material({ color: 0xb98a55, roughness: .75 }) }, k = new Kit(); g.add(up); up.position.set(0, 62, 0);
  const body = flat('opbody', f[0], .7); body.position.z = -10; up.add(body); const st = flat('opgrip', f[1], .7); st.position.set(-70, -15, -7); up.add(st); const tr = flat('optrig1', f[3], .5); tr.position.set(-15, -15, -3.5); up.add(tr);
  const p = kitPart('oppump', f[2], .6); p.position.set(76, -17, 0); up.add(p); const m = kitPart('optip', f[4], .5); m.rotation.z = -PI / 2; m.position.set(100, 5, 0); up.add(m);
  k.add(cyl(6, 50, 24), 'met', 79, 5, 0, 0, 0, PI / 2); k.add(cyl(4.9, 52, 24), 'dark', 80, -7, 0, 0, 0, PI / 2); k.add(cyl(5.8, 4, 24), 'met', 107, -7, 0, 0, 0, PI / 2);
  for (const x of [-72, 40]) { k.add(rbox(6, x < 0 ? 52 : 48, 5, 1), 'wood', x, x < 0 ? -36 : -38, 0); k.add(rbox(8, 5, 34, 1.5), 'wood', x, -59.5, 0); } k.add(rbox(112, 4, 6, 1), 'wood', -16, -59, 0);
  for (const [x, z, a] of [[52, 34, .3], [74, 40, -.5], [30, 42, 1.1]]) { k.add(cyl(5.4, 24, 18), 'foam', x, -56.6, z, PI / 2, 0, a); k.add(new THREE.SphereGeometry(5.5, 16, 10), 'tip', x - sin(a) * 13, -56.6, z + cos(a) * 13); }
  k.build(own, up); g.scale.setScalar(.45); return g;
}

function buildGeo(f) {
  const big = (k, f, h) => { const m = flat(k, f, h); m.scale.setScalar(1 / GS); return m; }, g = new THREE.Group(), own = { cone: material({ color: 0x26282b, roughness: .8 }), rub: material({ color: 0x101113, roughness: .45 }), silk: material({ color: 0x17181b, roughness: .35 }), met: material({ color: 0x3a3d40, roughness: .4, metalness: .7 }), red: material({ color: 0xc22a22, roughness: .4 }) };
  for (const s of [-1, 1]) {
    const box = new THREE.Group(), front = new THREE.Group(), k = new Kit(), kb = new Kit(); g.add(box); box.position.set(s * 36.5, 36.4, 0); box.rotation.y = -s * .1; box.add(big('gecab1', f[0], .6)); front.position.z = 46; front.rotation.x = -LEAN; box.add(front);
    front.add(big('gebaf1', f[1], .55)); const r = big('gering1', f[2], .4); r.position.set(0, WY, 11.4); front.add(r);
    k.add(new THREE.LatheGeometry([[5.6, -5.5], [15.6, 0]].map(p => new THREE.Vector2(...p)), 48), 'cone', 0, WY, 11, PI / 2); k.add(new THREE.LatheGeometry([[15.6, 0], [15.8, -5.6]].map(p => new THREE.Vector2(...p)), 48), 'cone', 0, WY, 10.6, PI / 2); k.add(new THREE.SphereGeometry(6.3, 28, 12, 0, PI * 2, 0, PI / 2).scale(1, .5, 1), 'silk', 0, WY, 5.6, PI / 2);
    k.add(new THREE.TorusGeometry(17.4, 2, 12, 56), 'rub', 0, WY, 11); k.add(cyl(20, 1, 40), 'rub', 0, WY, 4, PI / 2); k.add(new THREE.SphereGeometry(4.2, 24, 12, 0, PI * 2, 0, PI / 2).scale(1, .75, 1), 'silk', 0, TY, 10.6, PI / 2); k.add(new THREE.TorusGeometry(6, 1.5, 10, 40), 'rub', 0, TY, 11.8); k.add(cyl(7, 1, 30), 'met', 0, TY, 10.2, PI / 2); k.build(own, front);
    for (const q of [-1, 1]) kb.add(cyl(1.9, 6, 16), q < 0 ? 'red' : 'rub', q * 4.6, -20, -2, PI / 2); kb.build(own, box);
  }
  g.position.z = -20; const G2 = new THREE.Group(); G2.add(g); G2.scale.setScalar(.72); return G2;
}
const BUILD = { head: buildHead, blast: buildBlast, geo: buildGeo, vint: buildVint, ...SETBUILD };

export const Kits = {
  kitS(id) { return (this.save.kits ||= {})[id] ||= { kit: 0, parts: {}, done: 0 }; },
  kitReady(id) { const s = this.save.kits?.[id]; return !!s?.kit && KITS[id].parts.every(p => s.parts[p[0]]); },
  kitFils(id) { const s = this.kitS(id); return KITS[id].parts.map(p => this.fil(s.parts[p[0]]?.f || p[3]) || this.fil('orange')); },
  // ---- what you can show off: finished things, never the loose parts of a build
  showOf(k) { if (k === 'smash') return this.dsAll(); const id = idOf(k); if (!id) return this.save.best[k]; if (!KITS[id] || !this.kitReady(id)) return null; const L = KITS[id].parts.map(p => this.save.kits[id].parts[p[0]]); return { s: round(L.reduce((a, q) => a + q.s, 0) / L.length), f: L[0].f }; },
  showName(k) { return k === 'smash' ? 'DeathSmasher' : idOf(k) ? KITS[idOf(k)]?.name : MODELS[k.split(':')[0]]?.name; },
  // lists ask for pictures with kitImg: known ones show at once, the rest are drawn one at a time as they come into view
  kitImg(k) { const id = k === 'smash' ? this.dsKey() : k + this.kitFils(idOf(k)).map(f => f.id).join(); if (pics[id]) return `src="${pics[id]}"`; if (!this.kpT) this.kpT = setTimeout(() => this.kitPump(), 60); return `data-kp="${k}"`; },
  kitPump() { this.kpT = 0; const L = [...document.querySelectorAll('img[data-kp]')]; if (!L.length) return; const e = L.find(q => { const b = q.getBoundingClientRect(); return b.bottom > -60 && b.top < innerHeight + 160; }); if (e) { const k = e.dataset.kp; delete e.dataset.kp; try { e.src = this.showImg(k); } catch (x) { console.warn(x); } } this.kpT = setTimeout(() => this.kitPump(), e ? 40 : 200); },
  showImg(k) { const id = k === 'smash' ? this.dsKey() : k + this.kitFils(idOf(k)).map(f => f.id).join(); if (pics[id]) return pics[id]; let m = this.showMake(k); const it = m; const g = new THREE.Group(), set = SETS[idOf(k)] || k === 'kit_vint'; let h = set ? 50 : k === 'kit_head' ? 56 : k === 'kit_geo' ? 26 : 30; const tilt = new THREE.Group(); if (set) { const b = new THREE.Box3().setFromObject(m, true), s = b.getSize(new THREE.Vector3()), q = 100 / max(s.y * 1.08, hypot(s.x, s.z) * .92), i = new THREE.Group(); m.scale.setScalar(q); m.position.set(-(b.min.x + b.max.x) / 2 * q, -b.min.y * q, -(b.min.z + b.max.z) / 2 * q); i.add(m); m = i; h = s.y * q / 2; } m.position.y = -h; m.rotation.y = { kit_blast: -.3, kit_head: .6, kit_geo: -.42, kit_vint: -.42 }[k] ?? -.75; tilt.add(m); tilt.rotation.x = .24; tilt.position.y = h; g.add(tilt); const u = portrait(this.st, g, [0, h, 0], 330, 280); it.userData.off?.(); g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return pics[id] = u; },
  showMake(k) { if (k === 'smash') return this.dsCar().g; const id = idOf(k); return BUILD[id](this.kitFils(id)); },
  isKit(k) { return k === 'smash' || !!idOf(k); },
  showCrowd() { return this.fp.sel.map(k => CROWD[k]).filter(Boolean); },
  showList() { const L = Object.keys(this.save.best).filter(k => { const m = MODELS[k.split(':')[0]]; return m && !m.part; }).map(k => [k, this.save.best[k]]); if (this.dsReady()) L.push(['smash', this.showOf('smash')]); for (const id in KITS) if (this.kitReady(id)) L.push(['kit_' + id, this.showOf('kit_' + id)]); return L.sort((a, b) => b[1].s - a[1].s); },
  // ---- shop cards, and the folders under Models
  kitShop() {
    const card = (id, K, own, buy, ready) => { const p = this.price(K); return `<div class="shop"><h3>${K.name}</h3><p><b>${K.by}.</b> ${K.box}${own ? ` <b class="good">${ready ? 'Finished.' : 'Yours. The parts are under Models, in Kits.'}</b>` : ''}</p>${own ? `<button data-a="kitgo" data-v="${id}">Open</button>` : `<button data-a="${buy}" data-v="${id}" ${this.save.money < p ? 'disabled' : ''}>$${p}</button>`}</div>`; };
    return `${this.setShop()}<h3>Printer kit</h3>${this.bbCard(1)}<h3>East3D kits</h3><p>They send the hardware, you print the rest. A finished kit draws a crowd on a fest table.</p>${Object.entries(KITS).filter(([, K]) => !K.set).map(([id, K]) => card(id, { ...K, box: `${K.box} Finish it for ${K.rep} reputation.` }, this.kitS(id).kit, 'kitbuy', this.kitReady(id))).join('')}${card('smash', { name: 'DeathSmasher', by: 'Fighting car kit', price: 75, box: 'Two motors, a big servo, a radio and a bag of screws. You print the other 95%: tracks, hull, rider and weapon. Knock heads off at any fest.' }, this.ds().kit, 'dsbuy', this.dsReady())}`;
  },
  kitFold(id, name, note, body) { const o = this.kitO?.[id]; return `<details class="more fold" id="fold_${id}" ${o ? 'open' : ''} ontoggle="(__game.kitO||={})['${id}']=this.open"><summary><span>${name}<small>${note}</small></span></summary><div>${body}</div></details>`; },
  kitTab() { // only what you own. The rest is in the shop
    const n = (a, b) => `${a} of ${b} parts printed`, d = this.ds(), b = this.magState(), mp = PARTS.filter(p => b.parts[p[0]]).length;
    const fold = L => L.filter(([id]) => this.save.kits?.[id]?.kit).map(([id, K]) => { const s = this.kitS(id), c = K.parts.filter(p => s.parts[p[0]]).length, ok = this.kitReady(id); return this.kitFold(id, K.name, ok ? 'Finished' : n(c, K.parts.length), (ok ? `<p>Finished, average score ${this.showOf('kit_' + id).s}. Pick it for your table at the next fest.</p>${this.viewBtn(id)}` : '') + K.parts.map(([k, nm, t, f]) => { const q = s.parts[k]; return `<div class="job" style="cursor:default"><img alt="" ${thumbAttr(this.st, k, this.fil(q?.f || f))}><h3>${nm}</h3><span>${t}</span><div class="prow">${q ? `<b>Scored ${q.s}</b>` : ''}<button data-a="kitprint" data-v="${k}">${q ? 'Reprint' : 'Print it'}</button></div></div>`; }).join('')); }).join(''), all = Object.entries(KITS); let h = fold(all.filter(q => !q[1].set));
    if (d.kit) h += this.kitFold('smash', 'DeathSmasher', this.dsReady() ? 'Ready to fight' : n(this.dsN(), 4), this.dsCard());
    if (this.magDone() || b.step || b.wait) h += this.kitFold('mag', 'Magpie', this.magDone() ? 'Built' : b.wait ? 'Parts are in the mail' : b.step === 1 ? n(mp, 3) : 'On the workbench', this.magCard());
    if (this.bbDone() || this.save.bb?.step) h += this.kitFold('belt', 'BubbleBelt Pro', this.bbDone() ? 'Built' : this.save.bb.step === 1 ? n(this.bbN(), 3) : 'On the workbench', this.bbCard());
    const N = this.setsIn(), F = SETID.filter(i => this.kitReady(i)).length; if (N) h += this.kitFold('sets', 'Print Sets', `${F} finished, ${N} of ${SETID.length} owned`, fold(all.filter(q => q[1].set)));
    return h && `<h3>Your kits</h3><p>Things that take more than one print. Open a folder to see its parts.</p>${h}`;
  },
  viewBtn(id) { return `<button class="go" data-a="kitview" data-v="${id}">${SETS[id] ? 'Put it on the bench' : 'View kit'}</button>`; },
  // ---- the finished thing on your own bench, as big as on a fest table. Drag turns it, so you see it from every side
  kitView(id) {
    const k = id === 'smash' ? id : 'kit_' + id; if (this.state !== 'board' || !this.showOf(k)) return; this.kitDrop(); this.state = 'kit'; this.hideAll();
    const g = this.kitG = new THREE.Group(), m = this.showMake(k), box = new THREE.Box3(), sz = new THREE.Vector3(), c = new THREE.Vector3(); g.add(m); g.updateMatrixWorld(true); box.setFromObject(m, true).getSize(sz); m.scale.multiplyScalar(min(KITBOX[0] / sz.x, KITBOX[1] / sz.y));
    g.updateMatrixWorld(true); box.setFromObject(m, true).getSize(sz); box.getCenter(c); m.position.set(m.position.x - c.x, m.position.y - box.min.y, m.position.z - c.z); g.userData = { id, h: sz.y, it: m }; m.userData.it0 = m; m.userData.open?.(this); this.kitNear = 0; g.position.set(this.deskX(), 3.4, 170); g.rotation.y = -.35; this.st.scene.add(g);
    this.rig.min = 120; this.rig.go({ x: this.deskX(), y: sz.y * .47, z: 170, d: 110 + max(sz.y * 2.35, hypot(sz.x, sz.z) * 1.9), a: -.12, p: .2, f: 28, ...m.userData.view }); g.userData.d = this.rig.g.d; this.kitPanel(); ($('kitdo') || $('panel').querySelector('[data-a="kitback"]'))?.focus({ preventScroll: true });
  },
  kitPanel() {
    const id = this.kitG.userData.id, k = id === 'smash' ? id : 'kit_' + id;
    this.panel(`<h2>${this.showName(k)}</h2><p>${this.kitDoes()?.how ? `${this.kitDoes().how}</p><p>` : ''}Your parts, put together. They scored ${this.showOf(k).s} on average. ${this.kitDoes()?.does ? 'Use the button or tap it. ' : ''}Drag to turn it, scroll or pinch to look closer.${this.kitDoes()?.tip ? ' ' + this.kitDoes().tip : ''}</p>${this.kitDoes()?.does ? `<button class="go wide" id="kitdo" data-a="kitdo">${this.kitDoes().does[0]}</button>` : ''}${this.lit().length ? `<div class="tog">${this.uvBtn()}</div>` : ''}`, `<button class="${this.kitDoes()?.does ? '' : 'go'}" data-a="kitback">Back to your ${SETS[id] ? 'sets' : 'kits'}</button>`, 'short'); this.photoN = 0;
  },
  kitSpin(dx, dy) { this.kitG.rotation.y += dx * .0085; this.rig.drag(0, dy); this.rig.moved = this.photoN = 0; },
  kitRolls() { const id = this.kitG?.userData.id; return !id ? [] : id === 'smash' ? Object.values(this.ds().parts).map(p => this.fil(p.f)) : this.kitFils(id); },
  kitDrop() { const g = this.kitG; if (!g) return; this.kitG = null; g.userData.it?.userData.off?.(); g.removeFromParent(); g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); },
  kitGo(id) { this.kitO = { [id]: true, ...(SETS[id] ? { sets: true } : {}) }; this.board('models'); $('fold_' + id)?.scrollIntoView({ block: 'start' }); },
  kitBuy(id) { const K = KITS[id], s = this.kitS(id), p = this.price(K); if (s.kit || this.save.money < p) return; this.save.money -= p; s.kit = 1; this.save.kitOn = id; this.store(); this.purse(); this.snd.play('cash'); this.kitGo(id); this.toast(K.buy + (K.snack ? ` Snack: ${K.snack}. Now print its ${K.parts.length} parts.` : ''), 5); },
  // the big parts do not fit a small bed. Somebody always has a bigger printer: the one they started with
  bedOk(k) {
    const b = MODELS[k].b, w = b[1] - b[0], h = b[3] - b[2], fits = m => { const [W, H] = m.plate || [196, 156]; return w <= W && h <= H; }; if (fits(this.mc)) return true;
    const o = MACHINES.find(m => this.save.machines.includes(m.id) && fits(m) && !this.save.jobs?.some(q => q.m === m.id)), side = `${round(w)} by ${round(h)} mm`;
    this.modal(`<h2>Too big for this bed</h2><p>${MODELS[k].name}: ${side}. The ${this.mc.name} prints up to ${this.mc.plate[0]} by ${this.mc.plate[1]} mm.</p><p>${o ? `Your ${o.name} has room for it.` : 'Your bigger printer is busy with an order. It is free when you ship your next one.'}</p><div class="foot" style="padding:0;border:0"><button data-a="close" ${o ? '' : 'class="go"'}>${o ? 'Not now' : 'OK'}</button>${o ? `<button class="go" data-a="bigbed" data-v="${o.id}:${k}">Use the ${o.name}</button>` : ''}</div>`); return false;
  },
  async bigBed(v) { const [m, k] = v.split(':'); this.swapMain(m); this.store(); await this.refit(`Moving the ${this.pname(m)} to your bench`, 'models'); k.startsWith('sm') ? this.dsPrint(k) : BPARTS.some(p => p[0] === k) ? this.bbpart(k) : this.kitPrint(k); },
  kitPrint(k) { if (!this.bedOk(k)) return; const id = Object.keys(KITS).find(i => KITS[i].parts.some(p => p[0] === k)), P = KITS[id].parts.find(p => p[0] === k); this.save.kitOn = id; this.ownJob(k, { kitp: id, tip: P[2], ...(k === 'optip' ? { fil: 'orange' } : k === 'hmband' && this.save.owned.some(i => this.fil(i).mat === 'PETG') ? { need: { mat: 'PETG' } } : {}) }); },
  kitShip(j, g) {
    this.kitNew = this.kitNext = 0; const id = j.kitp; if (!id) return ''; this.kitNext = id; const K = KITS[id], s = this.kitS(id), f = this.fsel, say = t => `<div class="news"><p>${t}</p></div>`; if (g.stars < 2) return say('That one does not fit together. Print it again. Everything else you have is safe.');
    if (j.model === 'optip' && !ORANGE(f)) return say('The muzzle has to be bright orange, or no fest will let it in. Print it again in orange.');
    const slack = j.model === 'hmband' && f.mat === 'PLA' ? ' PLA works, but it goes slack, so it counts for less. PETG keeps its spring.' : j.model === 'gecab' && this.cfg.walls < 3 ? ' With walls this thin the boxes buzz on the low notes, so they count for less. Three walls or more keep them quiet.'  : j.model === 'pstank' && this.cfg.walls < 3 ? ' With walls this thin it weeps a little, so it counts for less. Three walls or more hold water.' : ''; s.parts[j.model] = { s: round(g.tot * (slack ? .85 : 1)), f: f.id }; const n = K.parts.filter(p => s.parts[p[0]]).length, sl = slack; if (n < K.parts.length) return say(`${n} of ${K.parts.length} ${K.name} parts done.${sl}`);
    if (s.done) { this.kitNext = 0; this.kitNew = id; return say(`The new part is on your ${K.name}.${sl}`); } s.done = 1; this.kitNew = id; this.kitNext = 0; if (K.set) this.setSoon(); this.save.rep += K.rep; const sets = K.set ? ` That is ${this.setsIn('done')} of ${SETID.length} Print Sets.` : ''; return `<div class="news"><p><b class="good">Your ${K.name} is finished! +${K.rep} reputation.</b> ${K.done}${sl}</p><img class="kitpic" alt="Your finished ${K.name}" src="${this.showImg('kit_' + id)}"><p>Take it to a fest. It draws a crowd.${sets}</p></div>`;
  },
};
