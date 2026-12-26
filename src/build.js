// The self-build path: source a kit, print its parts on the machine you have,
// square it, tune it, then ask the Rookery for a serial number.
import { MODELS, poly2 } from './models.js';
import { thumb } from './props.js';

const { min, max, abs, hypot, round, sin, cos, sqrt, floor, random, PI } = Math;
const $ = id => document.getElementById(id), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const box2 = (x, y, a, b, r) => { const p = abs(x) - a + r, q = abs(y) - b + r; return hypot(max(p, 0), max(q, 0)) + min(max(p, q), 0) - r; };
const hexD = (x, y, r) => { x = abs(x); y = abs(y); return max(x * .866 + y * .5, y) - r; };
// toolhead cowl, printed on its face: fan window with a guard, vents, room for the hotend
const COWL = [-24, 27, 24, 27, 26, 20, 26, -16, 13, -30, -13, -30, -26, -16, -26, 20];
function cowl(x, y, z) {
  const o = poly2(x, y, COWL), r = hypot(x, y + 1), wall = max(o, -(o + 2.2)), face = max(o, z - 2.4); let hole = r - 15.5; for (const a of [.3, .3 + PI / 3, .3 + PI * 2 / 3]) hole = max(hole, 1.1 - abs(x * cos(a) + (y + 1) * sin(a))); hole = max(hole, 1 - abs(r - 9));
  let vent = 9; for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const u = x * s - 20.2 + i * .4, v = y - 13 + i * 5.2; vent = min(vent, box2(u * .94 + v * .34, v * .94 - u * .34, 2.6, 1.0, .9)); }
  let d = min(wall, max(face, -hole, -vent)); d = max(d, -max(abs(x) - 7, abs(z - 17) - 8, y + 24)); for (const s of [-1, 1]) d = min(d, max(hypot(x - s * 20, y - 21.4) - 4, -(hypot(x - s * 20, y - 21.4) - 1.6)) + (z > 27 ? 0 : 0)); return max(d, -z, z - 28);
}
// corner joint for the gantry: two pockets, a bearing seat and a web between them
function joint(x, y, z) {
  const a = box2(x - 6, y + 15, 27, 11, 3), b = box2(x + 15, y - 6, 11, 27, 3), web = max(poly2(x, y, [-8, -8, 28, -8, -8, 28]), z - 6); let d = max(min(a, b), z - 22); d = min(d, max(web, -(hexD(x - 4, y - 4, 5)))); d = max(d, -(hypot(x + 15, y + 15) - 8.1) + (z < 3 ? -3.4 : 0));
  for (const q of [[4, -15], [22, -15], [-15, 4], [-15, 22]]) d = max(d, 1.7 - hypot(x - q[0], y - q[1]), z > 17 ? 3.1 - hypot(x - q[0], y - q[1]) : -9); return max(d, -z);
}
// honeycomb skirt panel
function skirt(x, y, z) {
  const o = box2(x, y, 45, 19, 5), P = 9.6, Q = P * .866; let j = round(y / Q), best = 9; for (let k = j - 1; k <= j + 1; k++) { const s = (k & 1) * P / 2, i = round((x - s) / P); for (let n = i - 1; n <= i + 1; n++) { const cx = n * P + s, cy = k * Q; if (abs(cx) < 37 && abs(cy) < 12.5) { const u = abs(y - cy), v = abs(x - cx); best = min(best, max(u * .866 + v * .5, v) - 3.9); } } }
  let d = max(o, z - 3, -best); d = min(d, max(o, -(o + 2), z - 6)); return max(d, -z);
}
export const PARTS = [
  ['mjoint', 'Gantry joints', 'Four of these hold the motion system square. Walls matter here.'],
  ['mcowl', 'Toolhead cowl', 'The face of the machine. Everyone will look at this one.'],
  ['mskirt', 'Honeycomb skirt', 'Lets the electronics breathe, and looks the business.'],
];
MODELS.mjoint = { name: 'Gantry joint', f: joint, b: [-27, 34, -27, 34, 22], infill: 40, part: 1 }; MODELS.mcowl = { name: 'Toolhead cowl', f: cowl, b: [-27, 27, -31, 28, 28], infill: 20, part: 1 }; MODELS.mskirt = { name: 'Honeycomb skirt', f: skirt, b: [-46, 46, -20, 20, 6], infill: 20, part: 1 };

const POSTS = [
  ['corvid_kev', 'Day 41. I have run out of M3 washers and patience, in that order.'], ['pinwheel', 'Reminder: square the frame BEFORE you tighten everything. Ask me how I know.'], ['nest_egg', 'She prints! First layer on the left, tears of joy on the right.'],
  ['shiny_things', 'Is it normal to own four machines and only have built five?'], ['beaky', 'Both belts at the same note, people. The same note.'], ['tailfeather', 'My cat chose the accent colour. Orange it is.'],
];
export const Build = {
  magState() { return this.save.mag ||= { step: 0, wait: 0, parts: {}, sq: 0, tune: 0, serial: '' }; },
  magDone() { return this.save.machines.includes('mag'); },
  magSpec(m) { const b = this.save.mag, s = b ? (Object.values(b.parts).reduce((a, p) => a + p.s, 0) / 3 * .4 + b.sq * .3 + b.tune * .3) / 100 : .8; return { ...m, err: .85 - .45 * s, ring0: 250 + 170 * s, q: round(s * 100) }; },
  magCard() {
    const b = this.magState(), n = PARTS.filter(p => b.parts[p[0]]).length, on = this.save.machine === 'mag', T = ['Everything else on this list you buy. This one you build, and your own prints hold it together.', b.wait ? `Parts are in the post. ${b.wait} more order${b.wait > 1 ? 's' : ''} to go.` : `Kit is here. ${n} of 3 printed parts done.`, 'Parts printed. Time to put it together.'][b.step];
    return this.magDone() ? `<div class="shop"><h3>Magpie ${b.serial ? `<small>${b.serial}</small>` : ''}</h3><p><b>Built by you, quality ${this.magSpec({}).q}.</b> 600 mm/s, and it takes the Thumb tool changer.${b.serial ? '' : ' Show it to the Rookery to get its serial number.'}</p><button data-a="useM" data-v="mag" ${on ? 'disabled' : ''}>${on ? 'On bench' : 'Use'}</button></div>` : `<div class="shop"><h3>Magpie</h3><p><b>Open source CoreXY, 600 mm/s.</b> ${T}</p><button data-a="mag">${b.step || b.wait ? 'Workbench' : 'Build it'}</button></div>`;
  },
  mag() {
    const b = this.magState(), s = this.save; if (b.step === 0) return this.modal(`<h2>Build a Magpie</h2><p>An open source printer that nobody sells finished. You find the metal, your printer makes the plastic, and the people at the Rookery help when you drop the tiny spring.</p><div class="opts"><button data-a="magkit" data-v="kit" ${s.money < 240 ? 'disabled' : ''}><b>CD-3D kit, $240</b><br>Every screw, labelled, and two rolls of ASA. Here today.</button><button data-a="magkit" data-v="self" ${s.money < 160 ? 'disabled' : ''}><b>Source it yourself, $160</b><br>Eleven shops, one spreadsheet, two rolls of ASA. Arrives after four more orders.</button></div><button data-a="close">Not yet</button>`);
    if (b.wait) return this.modal(`<h2>Still in the post</h2><p>Ship ${b.wait} more order${b.wait > 1 ? 's' : ''} while the rails, belts and one mystery parcel arrive.</p><button data-a="close">Back to work</button>`);
    if (b.step === 1) return this.modal(`<h2>Print the parts</h2><p>The joints and the cowl sit by the heat, so they need ASA. The skirt can be any PLA. No enclosed printer yet? Someone at the Rookery will print a hot part for you. The colour of the cowl ends up all over the finished machine.</p>${PARTS.map(([k, n, t]) => { const p = b.parts[k]; return `<div class="job" style="cursor:default"><img alt="" src="${thumb(this.st, k, this.fil(p?.f || s.owned[0]))}"><h3>${n}</h3><span>${t}</span><div class="prow">${p ? `<b>Scored ${p.s}</b>` : ''}${!p && k !== 'mskirt' ? `<button data-a="pif" data-v="${k}" ${s.money < 25 ? 'disabled' : ''}>Have one printed, $25</button>` : ''}<button data-a="magpart" data-v="${k}">${p ? 'Reprint' : 'Print it'}</button></div></div>`; }).join('')}<div class="foot" style="padding:0;border:0"><button data-a="close">Back</button><button class="go" data-a="magstep" ${PARTS.every(p => b.parts[p[0]]) ? '' : 'disabled'}>Start assembly</button></div>`);
    this.bw = { r: (random() < .5 ? -1 : 1) * (2 + random() * 2.4), v: 0, n: 0 }; this.magSquare();
  },
  magkit(v) { const b = this.magState(), c = v === 'kit' ? 240 : 160; if (this.save.money < c) return; this.save.money -= c; b.step = 1; for (const q of ['asaO', 'asaG']) if (!this.save.owned.includes(q)) this.save.owned.push(q); b.wait = v === 'kit' ? 0 : 4; this.store(); this.purse(); this.snd.play('cash'); this.board('printers'); this.mag(); },
  pif(k) { // print it forward: members print the hot parts for people who cannot yet
    if (this.save.money < 25) return; this.save.money -= 25; const b = this.magState(); b.parts[k] = { s: 84, f: 'asaO', pif: 1 }; this.store(); this.purse(); this.snd.play('cash'); this.toast('A member had one on the shelf. Pay it back one day.', 4); this.mag();
  },
  magSquare() { this.modal(`<h2>Square the frame</h2><p>Push the corner until both diagonals read the same. Everything the machine ever prints depends on this.</p><svg viewBox="0 0 300 170" id="msq" class="fsq" aria-hidden="true"></svg><label class="row"><span>Push the corner</span><input type="range" data-m="sq" min="-5" max="5" step=".05" value="0" style="--p:50%"></label><button class="go" data-a="magsq">Tighten it down</button>`); this.magInput(); this.magSq(0); },
  magInput() { if (this.mIn) return; this.mIn = 1; $('ui').addEventListener('input', e => { const k = e.target.dataset.m; if (!k) return; const el = e.target, v = +el.value; el.style.setProperty('--p', (v - el.min) / (el.max - el.min) * 100 + '%'); if (k === 'sq') this.magSq(v); else this.bw.t = v; }); },
  magSq(v) { const e = this.bw.v = v + this.bw.r, k = e * 4, a = 500 + e * .7, b = 500 - e * .7, P = `M${70 + k} 20 L${230 + k} 20 L230 150 L70 150Z`, s = $('msq'); if (s) s.innerHTML = `<path d="${P}" fill="none" stroke="#23262b" stroke-width="13" stroke-linejoin="round"/><path d="${P}" fill="none" stroke="#6b7074" stroke-width="2"/><path d="M${70 + k} 20 L230 150" stroke="#0b7d77" stroke-width="2" stroke-dasharray="7 5"/><path d="M${230 + k} 20 L70 150" stroke="#c4510f" stroke-width="2" stroke-dasharray="7 5"/><text x="8" y="90" fill="#07635f" font-size="19" font-family="Barlow Condensed" font-weight="700">${a.toFixed(1)}</text><text x="252" y="90" fill="#a8420a" font-size="19" font-family="Barlow Condensed" font-weight="700">${b.toFixed(1)}</text>`; },
  magsq() { const b = this.magState(); b.sq = round(clamp(1.04 - abs(this.bw.v) / 2.2) * 100); this.snd.play(b.sq > 80 ? 'set' : 'bad'); this.bw.f = 96 + random() * 26; this.bw.t = 50; this.modal(`<h2>${b.sq > 90 ? 'Dead square.' : b.sq > 70 ? 'Close enough to print.' : 'A bit of a lean.'} Now the belts</h2><p>A CoreXY machine runs true when both belts have the same tension. Pluck them and match the notes.</p><div class="pluck"><button data-a="pluck" data-v="0">Pluck belt A</button><button data-a="pluck" data-v="1">Pluck belt B</button></div><svg viewBox="0 0 300 70" id="mbt" class="fsq" aria-hidden="true"></svg><label class="row"><span>Tension on belt B</span><input type="range" data-m="bt" min="0" max="100" step="1" value="50" style="--p:50%"></label><button class="go" data-a="magbt">Lock the tensioners</button>`); this.bw.t = 20 + random() * 60; const e = document.querySelector('[data-m=bt]'); e.value = this.bw.t; this.bw.t = +e.value; e.style.setProperty('--p', this.bw.t + '%'); this.bw.f = 88 + (100 - this.bw.t) * .44 + (random() - .5) * 8; this.bw.w = [0, 0]; this.magWave(); },
  bHz(i) { return i ? 82 + this.bw.t * .56 : this.bw.f; },
  pluck(i) { this.snd.pluck?.(this.bHz(i)); this.bw.w[i] = performance.now(); if (!this.bw.an) { this.bw.an = 1; const go = () => { if (!$('mbt')) { if (this.bw) this.bw.an = 0; return; } this.magWave(); requestAnimationFrame(go); }; go(); } },
  magWave() { const e = $('mbt'); if (!e) return; const n = performance.now(); e.innerHTML = [0, 1].map(i => { const t = this.bw.w[i] ? (n - this.bw.w[i]) / 1000 : 9, A = 13 * Math.exp(-t * 1.6), f = this.bHz(i), y = 20 + i * 32; let p = `M10 ${y}`; for (let x = 0; x <= 56; x++) p += ` L${10 + x * 5} ${(y + A * sin(x / 56 * f * .16 * PI + t * 26) * sin(x / 56 * PI)).toFixed(1)}`; return `<path d="${p}" fill="none" stroke="${i ? '#a8420a' : '#07635f'}" stroke-width="3.4" stroke-linejoin="round"/>`; }).join(''); },
  async magbt() {
    const b = this.magState(), d = abs(this.bHz(0) - this.bHz(1)); b.tune = round(clamp(1.05 - d / 16) * 100); b.step = 3; this.snd.play(b.tune > 80 ? 'set' : 'knob'); this.save.machines.push('mag'); this.save.machine = 'mag'; this.addRep(10); this.store(); await this.refit(`Belts within ${d.toFixed(1)} Hz. First power on`, 'printers'); this.toast(`Your Magpie is alive. Build quality ${this.magSpec({}).q}.`, 5);
  },
  rookery() {
    const b = this.save.mag, s = this.save, i = s.n % POSTS.length; return `<h3>The Rookery</h3><p>Where people who build their own printers compare scars.</p>${[0, 1].map(k => POSTS[(i + k * 2) % POSTS.length]).map(p => `<div class="shop"><p><b style="color:#07635f">${p[0]}</b><br>${p[1]}</p></div>`).join('')}${!this.magDone() ? `<div class="shop"><h3>Magpie build log</h3><p>${b?.step ? 'They keep asking how yours is going.' : 'Free plans, a parts list and a lot of opinions.'}</p><button data-a="mag">${b?.step ? 'Workbench' : 'Look'}</button></div>` : b.serial ? `<div class="shop"><h3>${b.serial}</h3><p>Your serial number. It is riveted to the front of the machine.</p></div>` : `<div class="shop"><h3>Serial request</h3><p>${b.first ? 'Post a photo of your Magpie and the moderators will give it a number.' : 'Print one thing on the Magpie first. No print, no number.'}</p><button data-a="serial" ${b.first && s.machine === 'mag' ? '' : 'disabled'}>Post it</button></div>`}`;
  },
  serialAsk() {
    const b = this.save.mag; for (let i = 0; i < 6; i++) this.draw(); this.draw(); const c = document.createElement('canvas'), v = this.cv, w = min(v.width * .62, v.height * 1.25), h = min(v.height, w * .72); c.width = 640; c.height = 460; c.getContext('2d').drawImage(v, 0, max(0, (v.height - h) * .4), w, h, 0, 0, 640, 460); b.serial = 'MP.' + String(1000 + floor(random() * 8999)); this.addRep(20); this.store(); this.snd.play('done');
    this.modal(`<div class="chatq"><h3>#serial-requests</h3><img alt="Your Magpie" src="${c.toDataURL('image/jpeg', .88)}"><p><b style="color:#07635f">rook_mod</b><br>Belts sound right, the cowl is lovely, and it has clearly eaten a few evenings. Welcome to the flock.</p></div><h2 class="good">${b.serial}</h2><p>+20 reputation</p><button class="go" data-a="serialok">Rivet it on</button>`);
  },
  // called when a print ships
  magShip(j, g) { const b = this.save.mag; if (!b) return ''; if (b.wait && !--b.wait) this.toast('The last Magpie parcel arrived. Time to print its parts.', 5); if (j.part && g.stars >= 2) { b.parts[j.model] = { s: g.tot, f: this.fsel.id }; return `<div class="news"><p>${PARTS.filter(p => b.parts[p[0]]).length} of 3 Magpie parts printed.</p></div>`; } if (this.save.machine === 'mag' && !b.first) { b.first = 1; return '<div class="news"><p>First print from your own machine. The Rookery will want to see it.</p></div>'; } return ''; },
};
