// The BubbleBelt Pro in the shop: buy the kit, print its body, tension the belt. Then printing on a belt: which way round a part goes,
// how well it suits a slanted layer, and doing the same part again and again until somebody stops it or the roll is empty.
import * as THREE from 'three';
import { MODELS, poly2 } from './models.js';
import { thumbAttr, finishedPrint } from './props.js';
import { FilamentMesh, Strings, makeFilamentUniforms, makeFilamentMaterial, defaultState } from './filament.js';
import { slice, beltOk, beltFit, BELT } from './slicer.js';
import { islU } from './pops.js';
import { BOX } from './mode.js';

const { min, max, abs, hypot, round, random, sqrt, exp, PI } = Math, $ = id => document.getElementById(id), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const box2 = (x, y, a, b, r) => { const p = abs(x) - a + r, q = abs(y) - b + r; return hypot(max(p, 0), max(q, 0)) + min(max(p, q), 0) - r; }, R2 = Math.SQRT1_2;

// ---- the three parts you print
const SIDE = [-88, -42, -84, -30, -38, 40, 88, 40, 88, -42], DOTS = [[30, 4, 15], [56, 18, 9], [58, -8, 6.5], [70, 2, 4.5]];
function chas(x, y, z) { // one side of the body, with the slope for the screen
  const o = poly2(x, y, SIDE); let hole = min(box2(x + 24, y + 14, 14, 8, 1.5), hypot(x + 56, y + 20) - 9, hypot(x + 46, y - 8) - 5); for (const [a, b, r] of DOTS) hole = min(hole, abs(hypot(x - a, y - b) - r) - 1.1);
  let d = max(o, z - 3.4); d = min(d, max(o, -(o + 4), z - 9)); for (const a of [-4, 84]) d = min(d, max(abs(x - a) - 2, o, z - 7)); for (const [a, b] of [[-76, -32], [0, 32], [80, 32], [80, -34], [-4, -34]]) d = max(min(d, max(hypot(x - a, y - b) - 5, z - 9)), 1.7 - hypot(x - a, y - b)); return max(d, -hole, -z);
}
function mastP(x, y, z) { // the leaning arm the head climbs
  let d = max(box2(x, abs(y) - 20, 70, 4.5, 1.5), z - 14); d = min(d, max(box2(x - 61, y, 13, 26, 6), z - 16), max(box2(x + 57, y, 18, 27, 4), z - 12), max(box2(x - 12, y, 3, 18, .5), z - 5)); d = max(d, 11.4 - hypot(x + 57, y), 7 - hypot(x - 61, y)); for (const a of [-1, 1]) for (const b of [-1, 1]) d = max(d, 1.7 - hypot(x + 57 - a * 13, y - b * 13 * 1.19)); return max(d, -z);
}
function underbed(x, y, z) { // sits right under the heater, so it has to take the heat
  const o = box2(x, y, 52, 64, 4); let d = max(o, z - 2.6); d = min(d, max(o, -(o + 4), z - 9), max(o, abs(abs(x) - 17) - 1.5, z - 8), max(o, abs(abs(y) - 21) - 1.5, z - 8)); for (const a of [-1, 1]) for (const b of [-1, 1]) d = max(min(d, max(hypot(x - a * 43, y - b * 55) - 6, z - 9)), 1.8 - hypot(x - a * 43, y - b * 55)); d = max(d, -(box2(x, y, 9, 13, 3))); return max(d, -z);
}
export const BPARTS = [
  ['bchas', 'Body sides', 'The long wedge with the slope for the screen. Its color is the color of your machine.'],
  ['bmast', 'Leaning mast', 'Holds the head at exactly 45 degrees. Extra walls keep it stiff.'],
  ['bbed', 'Underbed', 'Sits under the heater. PLA would go soft there, so it has to be PETG, ASA or ABS.'],
];
MODELS.bchas = { name: 'Body sides', f: chas, b: [-88.5, 88.5, -42.5, 40.5, 9], infill: 15, part: 1 }; MODELS.bmast = { name: 'Leaning mast', f: mastP, b: [-75.5, 74.5, -27.5, 27.5, 16], infill: 20, part: 1 }; MODELS.bbed = { name: 'Underbed', f: underbed, b: [-52.5, 52.5, -64.5, 64.5, 9], infill: 20, part: 1 };
const PRICE = 160, DIRS = ['Right', 'Rear', 'Left', 'Front'];

export const Bubble = {
  // ---- the kit
  bbState() { return this.save.bb ||= { step: 0, parts: {}, belt: 0 }; },
  bbDone() { return this.save.machines.includes('belt'); },
  bbSpec(m) { const b = this.save.bb, P = b ? Object.values(b.parts) : [], s = P.length ? (P.reduce((a, p) => a + p.s, 0) / P.length * .5 + (b.belt || 80) * .5) / 100 : .85; return { ...m, err: 1.1 - .4 * s, ring0: 100 + 50 * s, q: round(s * 100) }; },
  bbCard() {
    const b = this.bbState(), n = BPARTS.filter(p => b.parts[p[0]]).length, on = this.save.machine === 'belt', busy = this.jobOn('belt');
    if (this.bbDone()) return `<div class="shop"><h3>BubbleBelt Pro</h3><p><b>Built by you, quality ${this.bbSpec({}).q}.</b> The bed is a belt, so it can print the same part over and over and drop each one in a bin.</p><button data-a="useM" data-v="belt" ${on ? 'disabled' : ''}>${on ? 'Your bench' : busy ? 'Busy' : 'Use'}</button></div>`;
    return `<div class="shop"><h3>BubbleBelt Pro kit</h3><p><b>East3D. Belt printer, you print the body.</b> ${b.step ? `The kit is here. ${n} of 3 printed parts done.` : 'The bed is a moving belt and the layers lean at 45 degrees. It keeps printing the same part as long as you feed it filament. Not every model likes it.'}</p><button data-a="bb">${b.step ? 'Workbench' : `Look, $${this.price({ price: PRICE })}`}</button></div>`;
  },
  bb() {
    const b = this.bbState(), s = this.save, $$ = this.price({ price: PRICE }); if (this.bbDone()) return this.board('printers');
    if (!b.step) return this.modal(`<h2>BubbleBelt Pro kit</h2><p>East3D sends the motors, rails, screen, hotend and a handmade cloth belt. Your own printer makes the body.</p><p><b>Good at:</b> the same small part again and again. Each one rolls off the end into a bin, and the next one starts by itself.</p><p><b>Bad at:</b> anything that hangs out over its front end, because that starts in mid air. Tall thin things wobble. Nothing wider or taller than 100 mm fits, and no TPU.</p><div class="foot" style="padding:0;border:0"><button data-a="close">Not yet</button><button class="go" data-a="bbkit" ${s.money < $$ ? 'disabled' : ''}>Buy the kit, $${$$}</button></div>${s.money < $$ ? `<p class="need">$${$$ - s.money} to go.</p>` : ''}`);
    if (b.step === 1) return this.modal(`<h2>Print the body</h2><p>Three parts, on the printer you have now. The body sides give the machine its color.</p>${BPARTS.map(([k, n, t]) => { const p = b.parts[k], hot = k === 'bbed'; return `<div class="job" style="cursor:default"><img alt="" ${thumbAttr(this.st, k, this.fil(p?.f || (hot ? s.owned.find(i => ['PETG', 'ASA', 'ABS'].includes(this.fil(i).mat)) : '') || s.owned[0]))}><h3>${n}</h3><span>${t}</span><div class="prow">${p ? `<b>Scored ${p.s}</b>` : ''}${!p && hot ? `<button data-a="bbpif" ${s.money < 15 ? 'disabled' : ''}>Have one printed, $15</button>` : ''}<button data-a="bbpart" data-v="${k}">${p ? 'Reprint' : 'Print it'}</button></div></div>`; }).join('')}<div class="foot" style="padding:0;border:0"><button data-a="close">Back</button><button class="go" data-a="bbstep" ${BPARTS.every(p => b.parts[p[0]]) ? '' : 'disabled'}>Put it together</button></div>`);
    this.bt = { t: 12, k: 24 + random() * 16 }; this.modal(`<h2>Tension the belt</h2><p>The belt is the fussy part. Turn the thumb knobs until it gives <b>about 2 mm</b> when you press the middle. Loose belts slip, and tight ones stall the motor.</p><svg viewBox="0 0 300 120" id="bbS" class="fsq" aria-hidden="true"></svg><p class="say" id="bbT" role="status"></p><label class="row"><span>Thumb knobs</span><input type="range" id="bbR" min="0" max="100" step="1" value="12" style="--p:12%"></label><button class="go" data-a="bbdone">Lock the knobs</button>`);
    $('bbR').addEventListener('input', e => { e.target.style.setProperty('--p', e.target.value + '%'); this.bt.t = +e.target.value; this.bbDraw(); }); this.bbDraw();
  },
  bbN() { return BPARTS.filter(p => this.save.bb?.parts[p[0]]).length; },
  beltAct(k, v) { ({ bb: () => this.bb(), bbkit: () => this.bbkit(), bbpif: () => this.bbpif(), bbpart: () => this.bbpart(v), bbdone: () => this.bbdone(), bmore: () => this.bmore(v), broll: () => this.broll(), bout: () => this.beltOut(), bkeep: () => this.beltKeep(), blast: () => this.beltLast() })[k](); },
  bbSag() { return 11 * exp(-this.bt.t / this.bt.k); },
  bbDraw() {
    const s = this.bbSag(), y = 46 + s * 3.4, c = '#' + new THREE.Color(this.bbColor()).getHexString(), e = $('bbS'); if (!e) return; const ok = abs(s - 2) < .5;
    e.innerHTML = `<path d="M26 92 L52 62 H262 L270 92Z" fill="${c}"/><circle cx="60" cy="60" r="14" fill="#8b9092"/><circle cx="250" cy="60" r="14" fill="#8b9092"/><path d="M60 46 Q155 ${46 + s * 6.8} 250 46 A14 14 0 0 1 250 74 Q155 ${74 + s * 2.5} 60 74 A14 14 0 0 1 60 46Z" fill="none" stroke="#17191a" stroke-width="5"/><path d="M155 8 V${y - 9} M148 ${y - 17} L155 ${y - 9} L162 ${y - 17}" fill="none" stroke="#c4510f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><text x="170" y="26" fill="#17191a" font-size="22" font-family="Barlow Condensed" font-weight="700">${s.toFixed(1)} mm</text>`;
    const t = $('bbT'); t.textContent = s > 4 ? 'Loose. It would slip on the rollers.' : s > 2.5 ? 'Nearly. A little tighter.' : ok ? 'Just right. It turns freely and does not slip.' : 'Too tight. The motor would stall.'; t.style.color = ok ? 'var(--ok)' : 'var(--ink)';
  },
  bbColor() { return this.fil(this.save.bb?.parts.bchas?.f)?.color || '#35c6c9'; },
  bbkit() { const b = this.bbState(), p = this.price({ price: PRICE }); if (b.step || this.save.money < p) return; this.save.money -= p; b.step = 1; this.store(); this.purse(); this.snd.play('cash'); this.board('printers'); this.bb(); },
  bbpif() { if (this.save.money < 15) return; this.save.money -= 15; this.bbState().parts.bbed = { s: 84, f: this.save.owned.find(i => this.fil(i).mat === 'PETG') || 'asaO', pif: 1 }; this.store(); this.purse(); this.snd.play('cash'); this.toast('Somebody on the server had PETG loaded anyway.', 4); this.bb(); },
  bbpart(k) { if (!this.bedOk(k)) return; $('modal').hidden = true; this.ownJob(k, { bb: 1, tip: BPARTS.find(p => p[0] === k)[2], ...(k === 'bbed' ? { need: { mat: 'PETG', or: 'ASA', alt: 'ABS' } } : {}), wants: { strength: 4, first: 2, surface: 2 }, mins: 9999 }); },
  async bbdone() {
    const b = this.bbState(), s = this.bbSag(); b.belt = round(clamp(1.06 - abs(s - 2) / 4, .3) * 100); b.step = 3; this.snd.play(b.belt > 80 ? 'set' : 'knob'); if (!this.bbDone()) this.save.machines.push('belt'); this.swapMain('belt'); this.addRep(10); this.store(); await this.refit('First turn of the belt', 'printers'); this.toast(`Your BubbleBelt Pro is alive. Build quality ${this.bbSpec({}).q}.`, 5);
  },
  bbShip(j, g) { const b = this.save.bb; if (!j.bb || !b) return ''; if (g.stars < 2) return '<div class="news"><p>Too rough to build with. Print that one again.</p></div>'; b.parts[j.model] = { s: g.tot, f: this.fsel.id }; return `<div class="news"><p>${BPARTS.filter(p => b.parts[p[0]]).length} of 3 BubbleBelt Pro parts printed.</p></div>`; },

  // ---- does it suit the belt?
  onBelt() { return this.mc.id === 'belt'; },
  beltNo() { // reasons it cannot be printed here at all
    if (!this.onBelt() || !this.job) return ''; const M = MODELS[this.job.model]; if (M.hue) return 'This picture is made of flat color layers. On a belt the layers lean, so it needs a printer with a flat bed.'; if (M.fold) return 'Its hinges only work when they are printed lying flat, so it needs a printer with a flat bed.';
    if (![0, 1, 2, 3].some(r => beltOk(M.b, r))) return `Too big for the belt. It takes parts up to ${BELT.w} mm wide and ${BELT.h} mm tall.`; if (this.fsel?.mat === 'TPU') return 'The BubbleBelt Pro cannot push TPU. Pick another filament.'; return '';
  },
  // mid: mm² that start with nothing under them. steep: mm² that reach far past the layer before, but hang on to it. fly: the share of the plastic laid on top of something that floats
  suits(R) { return R.belt ? { ...R.belt, footprint: R.footprint, height: R.height } : R; },
  beltAir(R) { const q = this.suits(R); return this.cfg.supports ? 0 : q.fly > .02 ? .6 : q.steep > 150 ? .35 : q.mid > 9 ? .12 : 0; }, // how much of it is printed on nothing, for the score
  beltRough(R) { const q = this.suits(R); return this.cfg.supports || this.beltAir(R) > .3 ? 0 : clamp((q.steep - 12) / 100); },
  lean(R) { return R.height / sqrt(max(30, R.footprint)); }, // tall on a small foot
  beltShake() { return this.pr.belt && this.R?.belt ? clamp((this.lean(this.R) - 3.3) * .07, 0, .24) : 0; },
  beltRate(R) {
    const q = this.suits(R), a = this.beltAir(R), l = this.lean(q); if (a > .5) return [0, 'Poor', 'Parts of it start in mid air and stay there. It will not finish like this.']; if (a > .3) return [0, 'Poor', 'Its front side hangs out over nothing.'];
    if (l > 4.2) return [1, 'Tricky', 'Tall, on a small foot. The moving belt can shake it loose.']; if (a) return [1, 'Tricky', 'Small bits of it start in mid air.']; if (this.beltRough(R) > .18) return [1, 'Tricky', 'Steep on its front side, so it will look rough there.']; if (q.footprint < 140) return [1, 'Tricky', 'Very little of it touches the belt.'];
    return [2, 'Good', R.hasSup ? 'The supports hold up its front side.' : 'Every layer rests on the belt or on the layer before it.'];
  },
  beltMaybe() { // the other three ways round are worked out quietly, one after the other, while you read
    if (this.gen || this.state !== 'slice' || !this.onBelt() || !this.SR?.belt) { this.rgen = null; return; } const K = this.job.model, D = this.bdir ||= {};
    if (this.rgen?.k.startsWith(K + ':') === false) this.rgen = null; if (!this.rgen) { const r = [0, 1, 2, 3].find(r => !D[K + r] && beltOk(MODELS[K].b, r)); if (r === undefined) return; this.rgen = { k: K + ':' + r, r, g: slice(K, { ...this.SR.params, supports: false, belt: { r }, rate: 1 }) }; }
    const t0 = performance.now(), G = this.rgen; while (performance.now() - t0 < 9) { const s = G.g.next(); if (s.value?.suits) D[K + G.r] = s.value.suits; if (s.done || s.value?.suits) { this.rgen = null; D[K + G.r] ||= { mid: 0, steep: 0, fly: 0, footprint: 999, height: 1 }; this.beltRedo(); break; } }
  },
  beltRedo() { const e = $('bQ'); if (e) { e.closest('.beltq').outerHTML = this.beltRow(); if (this.SR && !this.gen) this.checks(); } },
  beltRow() {
    if (!this.onBelt()) return ''; const no = this.beltNo(); if (no) return `<div class="beltq"><p class="warn">${no}</p></div>`; const M = MODELS[this.job.model], K = this.job.model, D = this.bdir ||= {};
    return `<div class="beltq"><p id="bQ" role="status">${this.beltSay()}</p><p>Which side goes first?</p><div class="pats four" role="group" aria-label="Which side goes first">${DIRS.map((n, r) => { const q = D[K + r], ok = beltOk(M.b, r); return `<button data-a="bdir" data-v="${r}" class="${this.cfg.dir === r ? 'on' : ''}" aria-pressed="${this.cfg.dir === r}" ${ok ? '' : 'disabled'}>${n}<small>${ok ? q ? this.beltRate(q)[1] : '…' : 'too wide'}</small></button>`; }).join('')}</div>${!this.cfg.supports && this.SR?.belt && (this.beltAir(this.SR) || this.beltRough(this.SR) > .18) ? '<button data-a="tog" data-v="supports">Turn supports on</button>' : ''}</div>`;
  },
  beltSay() { const R = this.SR; if (!R?.belt) return 'Checking how it suits the belt…'; const [l, n, t] = this.beltRate(R); return `<b class="b${l}">${n} on the belt.</b> ${t}`; },
  bdirPick(r) { this.cfg.dir = r; this.repanel(); this.reslice(); },
  beltTake() { const c = this.cfg, j = this.job; if (!this.onBelt()) return; c.dir = [0, 1, 2, 3].find(r => beltOk(MODELS[j.model].b, r)) ?? 0; c.sw = []; c.brim = false; c.glue = ''; c.plate = 'pei'; c.copies = min(20, j.runN || j.need?.copies || (j.many ? 5 : 1)); },
  beltSliced(R) { // the slicer is done
    if (!R.belt) return; R.run = this.cfg.copies; (this.bdir ||= {})[this.job.model + R.belt.r] = { ...R.belt, footprint: R.footprint, height: R.height }; this.beltRedo();
  },
  beltPose(g, b) { g.rotation.set(PI / 4, -PI / 2, 0, 'YXZ'); g.position.set(b.W0 * R2, -b.W0 * R2, 0); return g; }, // from slanted layers back to how the part really stands, its first end to the right

  bbSoft() { return !!this.job?.bb && !!this.job.need && !['PETG', 'ASA', 'ABS'].includes(this.fsel.mat); }, // the underbed would sag in anything else
  beltTip(R) { // the best other way round that has been tried, or supports
    const D = this.bdir || {}, K = this.job.model, me = this.beltRate(R)[0], g = [0, 1, 2, 3].map(r => [r, D[K + r] ? this.beltRate(D[K + r])[0] : -1]).filter(q => q[0] !== R.belt.r && q[1] > me).sort((a, b) => b[1] - a[1])[0]?.[0]; return g !== undefined ? `Sending the ${DIRS[g].toLowerCase()} side first works better.` : [0, 1, 2, 3].every(r => D[K + r] || !beltOk(MODELS[K].b, r)) ? (me ? 'It is the same from every side. Supports would fix it.' : 'No side works without supports.') : 'Send another side first, or turn supports on.';
  },
  beltShow(R, g) { // in the slicer: the way it rides on the belt, first end to the right, with an arrow for where it goes
    this.bArr?.removeFromParent(); this.bArr = null; if (!R.belt) return; const b = R.belt; this.beltPose(g, b).position.x -= (b.s0 + b.s1) / 2;
    const s = new THREE.Shape([[0, -2], [16, -2], [16, -7], [28, 0], [16, 7], [16, 2], [0, 2]].map(p => new THREE.Vector2(...p))), a = this.bArr = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ color: 0xe9ecea })); a.rotation.x = -PI / 2; a.position.set((b.s1 - b.s0) / 2 + 22 + (R.hasSup ? b.H : 0), .1, 0); this.ssG.add(a);
  },
  beltFar(m, j) { const M = MODELS[j.model]; return m === 'belt' && (!!M.hue || !!M.fold || ![0, 1, 2, 3].some(r => beltOk(M.b, r)) || j.need?.mat === 'TPU'); },
  beltMidPos(o, t) { const b = this.R.belt, p = this.pr, x0 = p.bed.position.x - p.W0 * R2, a = x0 + b.s1, n = p.gantry.position.x; return o.set((a + Math.max(n, x0 + b.s0)) / 2, p.surf() + Math.min(b.H, 30) * t, (b.u0 + b.u1) / 2); }, // the middle of what is printed so far
  beltRun() { const R = this.R; if (R.belt) this.job.runN = this.cfg.copies; this.run = R.belt ? { n: 0, logs: [], want: this.cfg.copies, S: { ...this.S }, col: this.strs.mat.uniforms.uCol.value.clone() } : null; },
  beltPiv() { const p = this.pr, v = -(this.nk.z - p.W0); this.bPiv = new THREE.Vector3((this.R.belt.u0 + this.R.belt.u1) / 2, this.nk.z, -v); },
  beltFall(g, e) { const c = this.bPiv; g.rotation.set(-.42 * e, .1 * e, .2 * e); g.position.copy(c).sub(this.v3.copy(c).applyEuler(g.rotation)); g.position.y += 2 * e; g.position.z -= 2 * e; },
  beltPile(x, z) { const b = this.R.belt, c = (b.u0 + b.u1) / 2; return abs(z - c) < (b.u1 - b.u0) / 2 && x > this.pr.tp.x - 4 && x < this.pr.tp.x + b.s1 - b.s0 ? min(b.H, 24) * .5 : 0; },
  beltStop() {
    const r = this.run, more = r.want > r.n + 1; this.modal(`<h2>Stop printing?</h2><p>${r.n ? `${r.n === 1 ? 'One is' : r.n + ' are'} finished and safe in the bin.` : 'None are finished yet.'}</p><div class="opts">${more ? '<button data-a="blast"><b>Finish this one, then stop</b></button>' : ''}${r.n ? '<button data-a="bkeep"><b>Stop now</b><br>Throw this one away and keep the finished ones</button>' : '<button class="stop" data-a="abort"><b>Stop now</b><br>This one is thrown away</button>'}</div><button class="go whole" data-a="close">Keep printing</button>`);
  },
  beltSaved() { const n = this.run.n, f = document.querySelector('#panel .foot'); f.innerHTML = `<button data-a="retry">Throw all away, start over</button><button class="go" data-a="bkeep">Keep the ${n === 1 ? 'one that is' : n + ' that are'} done</button>`; },

  // ---- over and over
  beltDemo() { // the tugboat on the title screen has to be sliced for the machine it is shown on
    const b = this.onBelt(), K = b ? 'demoB' : 'demoF', m = b ? 'cube' : 'tug'; if (this.demo && !!this.demo.belt === b) return; if (this.demo) this[b ? 'demoF' : 'demoB'] = this.demo; if (!this[K]) for (const s of slice(m, { lh: .2, infill: 15, walls: 2, speed: 80, accel: 2500, ...(b ? { belt: { r: 1 } } : {}) })) if (s.result) this[K] = s.result; this.demo = this[K];
  },
  ghost(fm, a, b) { // the same strands again, as a finished thing: no second copy in memory
    const r = this.run, G = new THREE.Group(); if (!r.mat) { const U = r.U = makeFilamentUniforms(); r.mat = makeFilamentMaterial(this.fsel, U); U.uLh.value = this.U.uLh.value; U.uCell.value = this.U.uCell.value; U.uTopY.value = 1e4; U.uNow.value = 1e9; }
    fm.lists.forEach((l, i) => { if (i === 1 && this.cfg.top) return; const A = i ? l.pre[a] : l.pre[a], n = l.pre[b] - A; if (n <= 0) return; const o = l.mesh.geometry, g = new THREE.BufferGeometry(); for (const k in o.attributes) g.setAttribute(k, o.attributes[k]); g.setIndex(o.index); g.boundingSphere = o.boundingSphere; g.setDrawRange(A, n); const m = new THREE.Mesh(g, r.mat); m.customDepthMaterial = l.mesh.customDepthMaterial; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; G.add(m); }); return G;
  },
  beltLand(r) { // a pile of parts with every strand drawn is too much for a phone: from the fourth on the older ones are plain
    const p = this.pr, L = p.binned, M = MODELS[this.job?.model]; if (!this.run || !M || M.stand) return; const q = L[L.length - 4]; if (!q || q.plain) return; q.plain = 1; const m = finishedPrint(this.job.model, this.fsel, this.cfg.lh), b = q.b; m.rotation.y = -b.r * PI / 2; m.position.set(-(b.s0 + b.s1) / 2, 0, -(b.u0 + b.u1) / 2); q.i.removeFromParent(); q.g.add(m); q.end = () => { m.material.dispose(); }; void r;
  },
  beltNext() { // one is done
    const p = this.pr, R = this.R, r = this.run, i0 = R.paths[R.layers[R.lead].s].s; this.burn(R.grams); this.fm.deposit(R.n - 1, this.S); this.fm.setHead({ travel: true }, this.S); r.n++; this.store(); { const l = this.log, slip = l.missed.includes('belt'); r.logs.push(l); r.bad = (r.bad || 0) + slip; r.slip = slip; if (!r.A) r.A = this.fm; else if (r.sh && !slip) { r.B = this.fm; r.sh = 0; } if (r.n === 1) r.sh = slip; this.log = { fixed: l.fixed, missed: [], ...(l.power ? { power: l.power } : {}) }; } const from = r.slip ? this.fm === r.A ? r.A : r.B || r.A : r.B || r.A; this.snd.play('pop');
    if (!r.strip) { r.strip = 1; const b = R.belt; p.ride(this.ghost(from, 0, i0), { ...b, s0: b.s1 + 2, s1: b.s1 + 8, u0: -42, u1: 42 }).strip = 1; } p.ride(this.ghost(from, i0, R.n), R.belt).land = q => this.beltLand(q); this.fm.group.visible = this.strs.mesh.visible = false;
    if (r.n < r.want) { if (this.save.box || this.left(this.curF().id) >= R.grams) { this.hypeUp('done', 5, 1); return this.beltStart(); } r.low = 1; }
    this.state = 'cool'; this.hideAll(); this.follow = false; this.hypeUp('done', 8, 2); this.snd.play('done'); this.pp = p.poses().cool(); p.carry = 20; this.rig.min = 90; this.rig.go({ x: 110, y: 112, z: 0, d: 560, a: -.42, p: .34, f: 30 }); this.toast(r.n > 1 ? 'The belt brings the last one.' : 'Done. The belt carries it to the bin.', 4);
  },
  beltStart() { // the same again, right behind the last one. No practice strip this time
    const p = this.pr, R = this.R, r = this.run, q0 = R.layers[R.lead].s, U = this.U, l0 = p.lz; if (this.fm !== r.A && this.fm !== r.B) this.fm.dispose(); else this.fm.group.removeFromParent(); this.strs?.dispose(); R.at0 = R.layers[R.lead].z; p.load(R); R.at0 = 0; p.carry = 0; p.gap += 12; r.low = 0;
    this.S = Object.assign(defaultState(), r.S); this.fm = new FilamentMesh(R, this.fmat, U); this.fm.nextPath = q0; this.fm.nextPt = R.paths[q0].s; p.part.add(this.fm.group); this.strs = new Strings(this.q.name === 'low' ? 700 : 1600); this.strs.mat.uniforms.uCol.value.copy(r.col); for (const k in islU()) this.strs.mat.uniforms[k] = U[k]; p.part.add(this.strs.mesh); this.strP = q0;
    this.pt = R.layers[R.lead].t0 + .01; this.used = R.grams * this.pt / R.time; this.fed = R.metres * 1000 * this.pt / R.time; this.L.layer = R.lead; this.heal = 0; this.lk = -1; this.warp = 0; p.bind(1); this.slide = { x: p.pos.x, y: p.pos.y + l0 - p.lz, z: p.pos.z - l0 + p.lz, t: 0, lz: p.lz }; this.state = 'printing'; this.planFaults(); if (!this.faults.some(f => f.t === 'loose') && random() > .28) this.faults = []; this.pwrK = 0; this.hud();
  },
  beltCool() { if (this.pr.riders.length) return; this.beltPanel(); },
  beltPanel() {
    const r = this.run, R = this.R, f = this.curF(), have = this.left(f.id), one = R.grams, can = Math.floor(have / one), cost = this.price(f); this.state = 'bin'; this.pr.carry = 0; this.hideAll(); this.rig.go({ x: 214, y: 76, z: 0, d: 420, a: -.4, p: .52, f: 30 });
    this.panel(`<h2>${r.n === 1 ? 'One' : r.n} in the bin</h2><p>${r.bad ? `${r.bad === 1 ? 'One is a reject' : `${r.bad} are rejects`}, because the belt slipped. ` : ''}${r.low ? 'The roll is too short for another one. ' : ''}${BOX ? '' : `One takes ${one.toFixed(1)} g, and there ${can ? `is enough on the roll for <b>${can} more</b>` : `are ${have.toFixed(1)} g left on the roll`}. `}${can ? 'The belt is clear, so the same part can start again right away.' : 'With a new roll, the same part can start again right away.'}</p><div class="bbm">${can ? `<button data-a="bmore" data-v="1">Print one more</button><button data-a="bmore" data-v="all">${BOX ? 'Keep going until I stop it' : 'Keep going until the roll is empty'}</button>` : `<button data-a="broll" ${this.save.money < cost ? 'disabled' : ''}>Load a new roll, $${cost}</button>`}</div>`, `<button class="go" data-a="bout">${r.n === 1 ? 'Take it out' : 'Take them out'}</button>`, 'short');
  },
  broll() { if (this.state !== 'bin') return; const id = this.curF().id; if (this.refill(id)) (this.run.low = 0, this.unbag(id, () => this.beltPanel())); },
  bmore(v) { if (this.state !== 'bin') return; const r = this.run; r.want = v === 'all' ? Infinity : r.n + 1; this.hideAll(); this.beltStart(); this.speed = 0; this.viewPrint(); this.hud(); },
  beltLast() { $('modal').hidden = true; this.run.want = this.run.n + 1; this.toast('This is the last one.', 3); this.hud(); },
  beltKeep() { // give up on the one being printed, keep the ones that are done
    const r = this.run; if (!r?.n) return; $('modal').hidden = true; this.clearFault(); this.mark?.remove(); this.mark = null; this.fault = null; this.pz = null; this.dry = 0; this.nood?.dispose(); this.nood = null; if (this.skM) { this.skM.removeFromParent(); this.skM = null; } this.beltOut();
  },
  beltOut() { // carry them to the desk and look at one
    const r = this.run, R = this.R, b = MODELS[this.job.model].b, p = this.pr; p.carry = 0; const good = r.n - (r.bad || 0), F = r.B || r.A; if (this.fm !== F) { if (this.fm !== r.A) this.fm.dispose(); else this.fm.group.removeFromParent(); this.fm = F; }
    { const L = r.logs.filter(l => good ? !l.missed.includes('belt') : 1).sort((a, b) => a.missed.length + (a.line || 0) - b.missed.length - (b.line || 0)); this.log = L[L.length >> 1]; } // rejects stay out of it, and the one in the middle stands for the rest
 this.temp.tn = this.temp.tb = 0; this.pp = p.poses().idle; this.skip0 = this.fm.lists[0].pre[R.paths[R.layers[R.lead].s].s]; this.R = { ...R, copies: good || r.n, run: good || r.n, one: [b[1] - b[0], b[3] - b[2]], bounds: b.slice(0, 4), grams: R.grams * r.n, time: R.time * min(r.n, this.job.need?.copies || 1) }; if (good && r.bad) this.toast(`${r.bad === 1 ? 'One reject' : r.bad + ' rejects'} thrown out. The belt slipped on ${r.bad === 1 ? 'it' : 'them'}.`, 5); this.used = this.R.grams; this.pt = this.R.time; this.nC = 1; this.fm.group.visible = this.strs.mesh.visible = true; this.inspect(); p.clearRiders();
  },
  beltDesk(tip) { // stand it up straight, turned the way the model was drawn
    const b = this.R.belt, g = new THREE.Group(); for (const o of [this.fm.group, this.strs.mesh]) { this.beltPose(o, b); o.position.x -= (b.s0 + b.s1) / 2; o.position.z -= (b.u0 + b.u1) / 2; g.add(o); } g.rotation.y = b.r * PI / 2; tip.add(g);
  },
  runEnd() { const r = this.run; this.run = null; this.pr?.clearRiders?.(); if (r) { for (const f of [r.A, r.B]) if (f && f !== this.fm) f.dispose(); r.mat?.dispose(); } },
  beltLine() { const r = this.run; return !r || !this.R?.belt || this.state === 'first' || r.want < 2 && !r.n ? '' : r.want < 1e6 ? ` · ${r.n + 1} of ${r.want}` : ` · no. ${r.n + 1}`; },
};
void beltFit;
