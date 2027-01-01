// Plastic with opinions: squishy TPU that has to be dried, color changes by hand at a layer,
// patterned build plates, turning a print over to see its first layer, and the blob of death.
import * as THREE from 'three';
import { MODELS } from './models.js';
import { FILAMENTS, PLATES, swatch } from './data.js';
import { toolGlow } from './filament.js';
import { T } from './slicer.js';
import { ROLL } from './rolls.js';
import { deep, LH } from './peony.js';
import { glows } from './bands.js';
const { PI, min, max, abs, sin, cos, exp, round, floor, hypot, random } = Math, $ = i => document.getElementById(i);
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ease = t => t * t * (3 - 2 * t), esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// plastics that weld to each other and like the same heat. Silk is PLA in a nice suit.
export const family = f => f.mat === 'Silk' ? 'PLA' : f.mat;
// what is worth printing soft. Anything else that is not the player's own file goes floppy.
const SOFT = new Set(['gyroid', 'toadstool', 'tug', 'rocket', 'fisher', 'toasty', 'druid', 'smtire']);
// what has a flat face people actually see
const FACE = { gear: 'the face of the gear', hook: 'the side of the hook', dragon: 'the belly of the dragon', heep: 'the door of the Heep', cube: 'the bottom of the cube', smbody: 'the belly of the car' };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), far = (a, b) => { const p = rgb(a), q = rgb(b); return hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const mixC = (a, b, k) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => round(v + (q[i] - v) * k)).join()})`; };
const lum = h => { const p = rgb(h); return (p[0] * .3 + p[1] * .59 + p[2] * .11) / 255; };
const low = f => f.name.replace(/^(Silk |Glow |Luminous |Gradient Luminous )?(PLA|PETG|ASA|ABS|TPU)( matte)?, /, '');

export const Plastic = {
  // ---- TPU: soft, slow and thirsty ------------------------------------------------------
  soft(k) { const m = MODELS[k]; return SOFT.has(k) || m?.kind === 'critter' || m?.kind === 'tag' ? 1 : this.upOf?.(k) ? 0 : -1; }, // 1 good idea, 0 no opinion, -1 floppy
  wetOf(id) { return this.fil(id)?.mat === 'TPU' && !this.save.box ? this.save.wet?.[id] ?? .6 : 0; },
  damp() { for (const f of FILAMENTS) if (f.mat === 'TPU' && this.save.owned.includes(f.id)) (this.save.wet ||= {})[f.id] = min(1, this.wetOf(f.id) + (this.has('dryer') ? .05 : .14)); },
  dryIt() { const s = this.save, d = this.has('dryer'), id = this.fsel.id; if (!d) s.money = max(0, s.money - 2); (s.wet ||= {})[id] = d ? 0 : .22; this.store(); this.purse(); this.snd.play('hiss'); this.repanel(); this.toast(d ? 'Eight hours in the Sunlounger later: bone dry.' : 'A night on the warm bed under a cardboard box. Mostly dry.', 4); this.checks(); },
  dryLine() { const f = this.fsel; if (f.mat !== 'TPU' || this.csel) return ''; const w = this.wetOf(f.id); return `<div class="roll"><div><div class="bar" style="color:${w > .35 ? 'var(--bad)' : 'var(--teal)'}"><i style="width:${max(4, w * 100)}%"></i></div><p><b>${w > .35 ? 'Damp.' : w > .1 ? 'Nearly dry.' : 'Dry.'}</b> TPU soaks up water from the air. Wet, it pops, bubbles and strings.</p></div>${w > .1 && !(w <= .22 && !this.has('dryer')) ? `<button data-a="dryit">${this.has('dryer') ? 'Dry it' : 'Dry it on the bed, $2'}</button>` : ''}</div>`; },
  meltLimit() { if (this.nz().d === .2) return min(3.5, this.meltMax()); return this.meltMax(); }, // a 0.2 mm hole only lets so much through, whatever the hotend
  meltMax() { const l = this.mc.flow * (this.has('hiflow') ? 1.5 : 1) * (this.fsel.glow ? .9 : 1); return this.fsel.mat === 'TPU' ? min(l, (this.mc.flex ? 21 : this.mc.box ? 7 : 4.5) * (this.has('hiflow') ? 1.4 : 1)) * this.nz().flow : l * this.nz().flow; },
  tune() { const t = this.fsel.mat === 'TPU'; if (t === !!this.tpuOn) return false; this.tpuOn = t; const v = this.spd(), was = this.cfg.speed; this.cfg.speed = v; return v !== was; },
  squeeze() { const q = this.sqz ||= { x: 0, v: 0 }; q.v = min(5.5, q.v + 4.2); this.snd.tone(260, .16, .10, 'triangle', 0, 150); this.snd.tone(170, .22, .10, 'sine', .14, 330); },
  // ---- one kind of plastic per print ----------------------------------------------------
  mixPanel() {
    const M = MODELS[this.job.model], kind = family(this.fil(this.csel[0])), i = this.slotI = min(this.slotI || 0, this.csel.length - 1), was = M.up && M.colours[i], L = [...(was ? [this.fil(was)] : []), ...FILAMENTS.filter(f => !f.fx || f.glow)], need = this.job.need?.mat, now = this.fil(this.csel[i]); if (this.solo && !L.includes(now)) L.unshift(now);
    const all = L.filter(f => family(f) === kind), ok = all.filter(f => !f.glow), lit = all.filter(f => f.glow), no = FILAMENTS.filter(f => !f.fx && family(f) !== kind).slice(0, 5), softOK = this.soft(this.job.model) >= 0 && !need, feeder = !!this.machineOpt().feeder;
    return `${this.solo ? '' : `<div class="tog" role="group" aria-label="Kind of plastic">${['PLA', 'TPU'].map(k => `<button data-a="mat" data-v="${k}" class="${k === kind ? 'on' : ''}" aria-pressed="${k === kind}" ${k !== kind && k === 'TPU' && (!softOK || feeder) ? 'disabled' : ''}>All ${k}</button>`).join('')}</div>`}
      <p class="patT"><b>Tool ${i + 1}: ${now.name}.</b> ${kind} only: Other plastics want other heat, and the joint would be weak.${feeder ? ' A feeder cannot push TPU, it is too soft.' : ''}</p>
      <div class="sw" role="group" aria-label="Color for tool ${i + 1}">${ok.map(f => `<button data-a="slotf" data-v="${f.id}" class="${this.csel[i] === f.id ? 'on' : ''}" style="background:${swatch(f)}" aria-label="${f.name}" title="${f.name}"></button>`).join('')}${no.map(f => `<button disabled class="nomix" style="background:${swatch(f)}" aria-label="${f.name}, cannot be mixed with ${kind}" title="${f.mat} cannot be mixed with ${kind}"></button>`).join('')}</div>${lit.length ? `<p class="patT">Glow in the dark. It mixes with any ${kind}${this.has('hard') ? '' : ', and needs the hardened steel nozzle'}.</p><div class="sw" role="group" aria-label="Glow color for tool ${i + 1}">${lit.map(f => `<button data-a="slotf" data-v="${f.id}" ${glows(f, this.csel[i] === f.id ? ' on' : '')} aria-label="${f.name}" title="${f.name}"></button>`).join('')}</div>` : ''}`;
  },
  setSlot(id) { const f = this.fil(id); if (family(f) !== family(this.fil(this.csel[0])) && this.csel.length > 1) return this.toast('One kind of plastic per print. They want different heat, and the joint is weak.'); this.csel[this.slotI || 0] = id; this.recolor(); },
  setMat(k) {
    const all = FILAMENTS.filter(f => family(f) === k && !f.fx && !f.glow), used = []; if (family(this.fil(this.csel[0])) === k) return; const orig = MODELS[this.job.model].colours;
    this.csel = this.csel.map((id, i) => { if (k === 'PLA' && orig?.[i] && i < this.n0 && family(this.fil(orig[i])) === 'PLA') return orig[i]; const c = this.fil(id).color, o = [...all].sort((a, b) => far(a.color, c) + used.filter(u => u === a.id).length * 160 - far(b.color, c) - used.filter(u => u === b.id).length * 160)[0].id; used.push(o); return o; });
    this.fsel = k === 'TPU' ? this.fil(this.csel[0]) : this.fil('white'); this.cfg.noz = this.fsel.noz; this.cfg.bed = this.fsel.bed; const re = this.tune(); this.recolor(); if (re) this.reslice();
  },
  recolor() { this.bandSync(); this.repanel(); if (this.pvU) { this.csel.forEach((c, k) => this.toolU(this.pvU, k, this.fil(c))); if (this.SR) this.hueU(this.pvU, this.SR); } this.photoN = 0; this.showEst(); },
  repanel() { const s = $('panel').querySelector('.body')?.scrollTop || 0; this.slicePanel(); $('panel').querySelector('.body').scrollTop = s; },
  toolU(U, i, f) { U.uTool.value[i].set(f.color); U.uTool2.value[i].set(f.color2 || f.color); U.uToolX.value[i].set(['rainbow', 'shift', 'sprinkles', 'fade', 'dual'].indexOf(f.fx) + 1, f.sparkle || 0, f.rough ?? .5, f.metal || 0); toolGlow(U, i, f); },

  // ---- filament painting: solid, very thin layers, dark colors first ------------------------
  hueU(U, R) {
    const H = MODELS[this.job?.model]?.hue, ids = this.csel || (R.sw ? [this.fsel.id, ...R.sw.map(s => s.f)] : null); if (!H || !ids) return; U.uHue.value.set(1, R.layers[0].h, R.params.lh, 0);
    const mid = z => { const k = R.layers.findIndex(l => l.z - l.h / 2 >= z); return k < 1 ? 0 : R.layers[k].z - R.layers[k].h; }; ids.forEach((c, i) => { U.uHz.value[i] = i ? R.sw ? R.sw[i - 1].z : mid(H[i]) : 0; U.uHt.value[i] = deep(this.fil(c).color); });
  },
  hueSet() { // the slicer settings it needs, and with one nozzle the color changes as well, from the rolls you own
    const M = MODELS[this.job.model], c = this.cfg; if (M.solid) Object.assign(c, { lh: LH, pat: 'gyroid', infill: 100, top: 8, bot: 8 }); if (!M.hue || this.csel || this.job.need?.mat) return;
    const fam = f => family(this.fil(f)), ok = this.save.owned.filter(i => !this.fil(i).fx && !this.fil(i).glow && !this.fil(i).cf && this.left(i) >= 3), k = ok.some(i => fam(i) === 'PLA') ? 'PLA' : fam(this.fsel.id), L = ok.filter(i => fam(i) === k).sort((a, b) => lum(this.fil(a).color) - lum(this.fil(b).color)); if (L.length < 2) return;
    const near = (id, w) => L.length && L.splice(L.indexOf([...L].sort((a, b) => far(this.fil(a).color, w) - far(this.fil(b).color, w))[0]), 1)[0], lo = L.shift(), hi = L.pop(), C = M.colours.map(i => this.fil(i).color), red = near(0, C[2]), blue = near(0, C[1]), H = M.hue;
    this.fsel = this.fil(lo); c.noz = this.fsel.noz; c.bed = this.fsel.bed; c.sw = blue ? [{ z: H[1], f: blue }, { z: H[2], f: red }, { z: H[3], f: hi }] : red ? [{ z: H[1], f: red }, { z: H[3], f: hi }] : [{ z: H[2], f: hi }];
  },
  hueLoss() { const M = MODELS[this.job.model], n = this.csel ? new Set(this.csel).size : 1 + (this.R?.sw?.length || 0); return M?.hue ? max(0, this.cfg.lh - .085) * 300 + (n < 2 ? 40 : n < 3 ? 6 : 0) : 0; },
  hueNote() { const M = MODELS[this.job.model], R = this.SR; if (!M.hue || !R) return ''; return !this.csel && !R.sw ? 'In one color you only see bumps. Add a color change below to bring out the picture.' : this.cfg.lh > .085 ? 'Layers this thick jump from one shade to the next. Use 0.08 mm.' : ''; },
  solidRow() { const n = this.csel ? 0 : this.cfg.sw.length; return `<label class="row"><span>Infill</span><b>100%</b><small>Solid, so light comes back evenly through every layer${n ? `. ${n} color change${n > 1 ? 's are' : ' is'} set for you` : ''}</small></label>`; },

  // ---- color changes by hand, for printers with one nozzle --------------------------------
  canSwap() { return !(this.csel && MODELS[this.job.model].hue); },
  swapPanel() {
    if (!this.canSwap()) return ''; if (this.auto()) return this.bandPanel(); const c = this.cfg, own = this.save.owned.filter(i => family(this.fil(i)) === family(this.fsel)), R = this.SR, M = MODELS[this.job.model], tip = (M.swapAt || []).filter(q => !c.sw.some(s => abs(s.z - q[0]) < (M.hue ? .05 : .5)));
    return `<div class="cs"><h3>Color changes</h3><p class="patT">${own.length < 2 ? `Pause at a layer and load another color. Buy a second roll of ${family(this.fsel)} to use this.` : c.sw.length ? 'The printer stops there and waits for you to change the roll.' : 'Pause at a layer and load another color. No extra parts needed.'}</p>${c.sw.map((s, i) => `<div class="csr"><p><b>From layer ${R ? this.layerAt(R, s.z) + 1 : '…'}</b> ${s.z.toFixed(M.hue ? 2 : 1)} mm up</p><button data-a="swdel" data-v="${i}" aria-label="Remove this color change">Remove</button><div class="sw">${own.map(f => `<button data-a="swcol" data-v="${i}|${f}" class="${s.f === f ? 'on' : ''}" style="background:${swatch(this.fil(f))}" aria-label="${this.fil(f).name}, ${round(this.left(f))} grams left" title="${this.fil(f).name}"></button>`).join('')}</div></div>`).join('')}
      ${own.length > 1 && c.sw.length < 3 ? `${tip.map(q => `<button data-a="swadd" data-v="${q[0]}">Change color for ${q[1]}</button>`).join('')}<button data-a="swadd" data-v="" id="swB" ${R && this.pl > 1 && this.pl < R.layers.length && !this.swapUsed() ? '' : 'disabled'}>${this.swapWord()}</button>` : ''}</div>`;
  },
  swapUsed() { return !!this.SR && this.cfg.sw.some(s => this.layerAt(this.SR, s.z) === this.pl - 1); },
  swapWord() { return this.swapUsed() ? 'Slide the preview to add another' : this.pl > 1 && this.pl < (this.SR?.layers.length || 0) ? this.auto() ? `Change color from layer ${this.pl}` : `Pause at layer ${this.pl} for a new color` : 'Slide the preview to pick a layer'; },
  swapLabel() { const b = $('swB'); if (b) { b.textContent = this.swapWord(); b.disabled = !this.SR || this.pl < 2 || this.pl >= this.SR.layers.length || this.swapUsed(); } },
  layerAt(R, z) { const k = R.layers.findIndex(l => l.z - l.h / 2 >= z); return k < 1 ? k < 0 ? R.layers.length - 1 : 1 : k; },
  swAct(a, v) {
    if (this.auto()) return this.bandAct(a, v);
    const c = this.cfg, R = this.SR; if (a === 'swdel') c.sw.splice(+v, 1); if (a === 'swcol') { const [i, f] = v.split('|'); c.sw[+i].f = f; }
    if (a === 'swadd') { if (!R) return; const L = R.layers[this.pl - 1], z = v === '' ? L.z - L.h / 2 : +v; if (c.sw.some(s => this.layerAt(R, s.z) === this.layerAt(R, z))) return this.toast('There is already a color change on that layer.'); c.sw.push({ z, f: '' }); c.sw.sort((p, q) => p.z - q.z); const i = c.sw.findIndex(s => !s.f), prev = i ? c.sw[i - 1].f : this.fsel.id, own = this.save.owned.filter(q => q !== prev && family(this.fil(q)) === family(this.fsel)).sort((p, q) => (this.left(q) > 5) - (this.left(p) > 5) || far(this.fil(q).color, this.fil(prev).color) - far(this.fil(p).color, this.fil(prev).color)); c.sw[i].f = own[0]; }
    if (R) { this.swapsOn(R); this.pvShow(R); this.preview(); } this.repanel(); this.showEst();
  },
  // after a slice or a change of color: say which roll prints which layer
  swapsOn(R) {
    if (this.csel) { R.sw = null; return; } const c = this.cfg, L = R.layers, sw = R.sw = []; for (const s of c.sw) { const k = this.layerAt(R, s.z); if (k < L.length && !sw.some(q => q.k === k)) sw.push({ k, f: s.f, z: L[k].z - L[k].h }); }
    const g = sw.map(() => 0); g.unshift(0); let all = 0; for (const q of R.paths) { let t = 0; while (t < sw.length && q.k >= sw[t].k) t++; q.tool = t; let l = 0; for (let i = q.s + 1; i < q.e; i++) l += hypot(R.X[i] - R.X[i - 1], R.Y[i] - R.Y[i - 1]); l *= L[q.k].h; g[t] += l; all += l; } R.part = g.map(v => v / all * R.grams); if (!sw.length) R.sw = null;
  },
  bandId() { const R = this.R; if (this.solo) return this.savedCols()[0]; return this.fsel.id + (R?.sw ? R.sw.map(s => `@${s.z.toFixed(2)}=${s.f}`).join('') : ''); },
  curF() { return this.cf && !this.csel ? this.fil(this.cf) : this.fsel; },
  shortRoll() { const R = this.SR, c = this.cfg; if (!R || this.csel) return null; const need = {}; [this.fsel.id, ...(R.sw || []).map(s => s.f)].forEach((f, i) => { need[f] = (need[f] || 0) + (R.sw ? R.part[i] : R.grams); }); for (const f in need) if (this.left(f) < need[f]) return { f, n: need[f], out: this.left(f) < max(.4, need[f] * .12) }; void c; return null; },
  colorStop(sw) {
    const a = this.curF(), b = this.fil(sw.f); this.pz = { t: 0, sw }; this.pg = { a: 0, on: 0, from: a, to: b, r: lum(b.color) > lum(a.color) + .22 ? .7 : 1.6 }; this.speed0 = this.speed; this.snd.play('beep'); this.pauseView(); this.hud(); this.stopBox();
  },
  stopBox() {
    const q = this.pg, sw = this.pz.sw; this.modal(`<h2>Color change</h2><p>The printer has stopped at layer ${sw.k + 1}. You pull out the ${esc(low(q.from))} and push in the ${esc(low(q.to))}. There is still old plastic in the nozzle, so purge until it runs clean.${q.r < 1 ? ' Light after dark takes longer.' : ''}</p><svg viewBox="0 0 300 120" id="pgS" class="fsq" aria-hidden="true"></svg><button id="pgB" class="hold go">Hold to purge</button><button id="pgO" data-a="swok">Print in ${esc(low(q.to))}</button>`);
    const b = $('pgB'), on = e => { e.preventDefault(); q.on = 1; }, off = () => { q.on = 0; }; b.addEventListener('pointerdown', on); for (const k of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) b.addEventListener(k, off); b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') on(e); }); b.addEventListener('keyup', off); this.purgeDraw();
  },
  purgeTick(dt) { const q = this.pg; if (!q?.on) return; q.a += dt; this.use(q.to.id, dt * .3); if ((q.a * 9 | 0) !== ((q.a - dt) * 9 | 0)) this.snd.burst(3400, 2, .03, .05); this.purgeDraw(); },
  purgeDraw() {
    const e = $('pgS'), q = this.pg; if (!e) return; const seg = []; let d = 'M150 34'; const n = 46, t = q.a * 9; for (let i = 0; i < n; i++) { const s = i / n, age = t - i * .8; if (age < 0) break; const y0 = 34 + min(62, i * 5), w = i > 12 ? 1 : 0, x = w ? 150 + sin(i * .9) * (18 + i * .55) : 150, y = w ? 104 - abs(cos(i * .9)) * 9 : y0, k = 1 - exp(-max(0, (t - i * .8) / 9) * q.r); seg.push([x, y, k]); void s; } void d;
    let h = ''; for (let i = 1; i < seg.length; i++) h += `<path d="M${seg[i - 1][0].toFixed(1)} ${seg[i - 1][1].toFixed(1)}L${seg[i][0].toFixed(1)} ${seg[i][1].toFixed(1)}" stroke="${mixC(q.from.color, q.to.color, seg[i][2])}" stroke-width="7" stroke-linecap="round"/>`;
    e.innerHTML = `<rect y="110" width="300" height="10" fill="#6d6a62"/>${h}<path d="M118 0H182V14L156 34H144L118 14Z" fill="#b98f3b"/><circle cx="150" cy="35" r="5" fill="${mixC(q.from.color, q.to.color, 1 - exp(-q.a * q.r))}"/>`; const ok = exp(-q.a * q.r) <= .12; $('pgO').classList.toggle('go', ok); $('pgB').classList.toggle('go', !ok);
  },
  swok() {
    const q = this.pg, sw = this.pz?.sw; if (!sw) return; const rest = exp(-q.a * q.r); $('modal').hidden = true; this.cf = sw.f; this.swI++; this.pz = null; this.pg = null; this.pr.setFil(q.to); this.pr.setRoll(min(1, this.left(sw.f) / ROLL)); this.rollK = -1; this.strs.mat.uniforms.uCol.value.set(q.to.color).lerp(new THREE.Color(1, 1, 1), .18);
    if (rest > .12) { this.log.bleed = (this.log.bleed || 0) + rest; this.U.uTool.value[this.swI].lerp(new THREE.Color(q.from.color), rest * .5); } this.toast(rest > .5 ? 'That was mostly the old color. It comes out murky.' : rest > .12 ? 'A hint of the old color is still in there.' : 'Clean change. Nobody will find the join.', 4); this.snd.play('set'); this.viewPrint(); this.hud(); this.store();
  },

  // ---- build plates ---------------------------------------------------------------------
  plateN(id = this.cfg?.plate || this.save.plate) { return max(0, PLATES.findIndex(p => p.id === id)); },
  platePanel() { const own = this.save.plates || []; if (!own.length) return ''; return `<div class="glue"><p>Build plate</p><div class="pats trio" role="group" aria-label="Build plate">${PLATES.filter(p => !p.price || own.includes(p.id)).map(p => `<button data-a="plate" data-v="${p.id}" class="${this.cfg.plate === p.id ? 'on' : ''}" aria-pressed="${this.cfg.plate === p.id}">${p.short}</button>`).join('')}</div>${this.cfg.plate !== 'pei' ? `<p class="patT">${FACE[this.job.model] || MODELS[this.job.model].kind === 'tag' ? `Good choice. It shows on ${FACE[this.job.model] || 'the back of the sign'}: +4 points if the first layer is good.` : 'It will press into the bottom, but nobody looks at the bottom of this one.'}${this.glue ? ' Adhesive dulls the pattern.' : ''}</p>` : ''}</div>`; },
  plateCards() { const own = this.save.plates || []; return '<h3>Build plates</h3>' + PLATES.filter(p => p.price).map(p => { const o = own.includes(p.id); return `<div class="shop"><h3>${p.name}</h3><p>${p.text}</p><button data-a="buyP" data-v="${p.id}" ${o || this.price(p) > this.save.money ? 'disabled' : ''}>${o ? 'Owned' : '$' + this.price(p)}</button></div>`; }).join(''); },
  buyPlate(id) { const p = PLATES.find(q => q.id === id), s = this.save; if (!p || s.plates?.includes(id) || s.money < this.price(p)) return; s.money -= this.price(p); (s.plates ||= []).push(id); s.plate = id; this.store(); this.purse(); this.snd.play('cash'); const b = $('panel').querySelector('.body').scrollTop; this.board('parts'); $('panel').querySelector('.body').scrollTop = b; this.toast('It is on the printer. Pick a plate for each print in the slicer.', 4); },
  setPlate() { const n = this.plateN(); this.pr.sheetU.uPlate.value = n; this.pr.plateLabel(n ? PLATES[n].id : this.has('sheet') ? 'sheet' : ''); },
  stamp() { const n = this.plateN(); return !n ? 0 : clamp((this.fq - .35) / .45) * (this.glue ? .35 : 1) * ({ TPU: .75, ASA: .75, ABS: .75 }[this.fsel.mat] || 1); }, // how well the pattern took
  faceOf(k) { return FACE[k] || (MODELS[k].kind === 'tag' ? 'the back of the sign' : ''); },
  // points beyond the usual score: soft where soft is right, patterned where it shows
  extras() {
    const out = [], k = this.job.model; if (this.job.paint && this.csel) out.push([4, 'Hand painted']); if (this.fsel.mat === 'TPU' && this.soft(k) > 0) out.push([4, 'Squishy TPU']); if (this.plateN() && this.faceOf(k) && this.stamp() > .6) out.push([4, `${PLATES[this.plateN()].short} on ${this.faceOf(k)}`]); return out;
  },

  // ---- pick it up and turn it over --------------------------------------------------------
  under() { this.flipTo = this.flipTo ? 0 : 1; this.snd.play('tap'); this.inspPanel(); const b = this.R.bounds, h = this.R.height, lying = MODELS[this.job.model].stand && this.up >= 1.9; if (this.flipTo) this.rig.go({ a: lying ? -.35 : -.2, p: .20, y: this.flipY() + 3, d: 120 + max(b[1] - b[0], b[3] - b[2], h * .6) * 2.0 }); else this.rig.go({ x: this.deskX(), y: (lying ? max(h, b[3] - b[2]) : h) * .45 + 2, z: 170, d: 130 + max(h, b[1] - b[0], lying ? b[3] - b[2] : 0) * 2.1, a: -.55, p: .30 }); },
  flipY() { const b = this.R.bounds, h = this.R.height; return MODELS[this.job.model].fold && this.up >= 1.9 ? 37 : MODELS[this.job.model].stand && this.up >= 1.9 ? (b[3] - b[2]) / 2 : max(h / 2, (b[3] - b[2]) / 2 + 9); },
  underText() { const q = this.fq, n = this.plateN(), s = this.stamp(); if (this.R?.params.bot === 0) return `<p><b>No floor. The walls and the infill are what held on.</b> First layer: ${round(q * 100)} of 100.</p>`; return `<p><b>${q > .9 ? 'Flat, fused, no gaps.' : q > .6 ? 'Mostly fused, with a few gaps.' : this.dzAvg > 0 ? 'You can count the lines. The nozzle was too high.' : 'Ridged and rough. The nozzle was too low.'}</b> First layer: ${round(q * 100)} of 100.${n ? ` ${s > .6 ? `The ${PLATES[n].short.toLowerCase()} pattern came out crisp.` : s > .2 ? `The ${PLATES[n].short.toLowerCase()} pattern is faint.${this.glue ? ' The adhesive filled it in.' : this.fq > .85 ? ' This plastic only picks up part of it.' : ' More squish would press it in.'}` : 'The pattern did not take.'}` : ''}</p>`; },
  flipTick(dt) {
    const g = this.flipG; if (!g) return; const o = this.flip, to = this.flipTo; if (o !== to) { this.flip = to > o ? min(to, o + dt * 1.5) : max(to, o - dt * 1.5); this.photoN = 0; } const e = ease(this.flip), h = this.R.height, stand = MODELS[this.job.model].stand && this.up >= 1.9;
    if (stand) { g.rotation.set(0, PI * e, 0); g.position.set(0, 14 * sin(PI * e), 0); } else { const y = h / 2, up = this.flipY() - y, a = -(PI / 2 + .22) * e; g.rotation.set(a, 0, 0); g.position.set(0, y + up * e + 6 * sin(PI * e) - y * cos(a), -y * sin(a)); }
    const q = this.sqz; if (q && (abs(q.x) > 5e-4 || abs(q.v) > 5e-3)) { const n = 4; for (let i = 0; i < n; i++) { q.v += (-190 * q.x - 9 * q.v) * dt / n; q.x += q.v * dt / n; } const x = clamp(q.x, -.22, .42); this.tipG.scale.set(1 + x * .42, 1 - x, 1 + x * .42); this.photoN = 0; } else if (q) { q.x = q.v = 0; this.tipG.scale.setScalar(1); }
  },

  // ---- the blob of death ------------------------------------------------------------------
  nozPrice() { return this.has('hiflow') ? 25 : 12; },
  blobShow(k, color) {
    let m = this.dBlob; const host = this.pr.blob?.parent; if (!host) return; if (!m || m.parent !== host) { m?.removeFromParent(); const g = new THREE.IcosahedronGeometry(1, 12), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = sin(v.x * 3.1 + v.y * 2) * .16 + sin(v.z * 4.3 - v.x * 2.2) * .12 + sin(v.y * 9 + v.x * 3) * .05 + sin(v.z * 13 + v.y * 7) * .03; v.multiplyScalar(1 + n); if (v.y < -.55) v.y = -.55 - (v.y + .55) * .3 - .25 * abs(sin(v.x * 5 + v.z * 3)); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); m = this.dBlob = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ roughness: .3, clearcoat: .4 })); m.castShadow = m.receiveShadow = true; m.position.set(2.5, 11.5, 1.5); host.add(m); }
    m.visible = k > .01; m.scale.set(4 + 15 * k, 3 + 11 * k, 4 + 14 * k); m.position.y = 5 + 8 * k; if (color) m.material.color.set(color);
  },
  blobTick(f, dt) { // nobody pressed stop: the loose print can stick to the nozzle and bury it
    if (f.dead === undefined) f.dead = this.save.n >= 2 && !f.auto && random() < .6 ? 8 + random() * 6 : 1e9; if (f.age < f.dead) return; if (!f.bl) { f.bl = 1; this.toast('It has stuck to the nozzle, and it is still pumping. Stop it!', 5); this.snd.play('bad'); this.rig.go(this.pr.faultView('loose')); } f.bk = min(1, (f.bk || 0) + dt / 9); this.blobShow(f.bk, this.curF().color);
  },
  blobCheck(f) { if (!f?.bl || (f.bk || 0) < .25) { if (f?.bl) this.blobShow(0); return false; } const s = this.save; this.blobG = 6 + 16 * f.bk; this.use(this.cf || this.fsel.id, this.blobG); s.nozBad = this.curF().color; s.blobs = (s.blobs || 0) + 1; this.store(); return true; },
  blobText(g) { return `<h2>The blob of death</h2><p>The print came loose, nobody pressed stop, and ${(g + this.blobG).toFixed(0)} g of plastic wrapped itself around the hotend. The nozzle is somewhere in there. It is not coming back.</p><p>Every printer owner meets it once.</p>`; },
  nozBox() { const p = this.nozPrice(), poor = this.save.money < p; this.modal(`<h2>The nozzle is buried</h2><p>The blob of death has the hotend. Nothing prints until you chip it off and fit a new nozzle.</p><div class="foot" style="padding:0;border:0"><button data-a="close">Not yet</button><button class="go" data-a="newnoz">${poor ? 'Ask the server for an old one' : `New nozzle, $${p}`}</button></div>`); },
  nozCard() { return this.save.nozBad ? `<div class="shop"><h3>The blob of death</h3><p>The hotend is buried in plastic. <b class="need">No printing until it has a new nozzle.</b></p><button class="go" data-a="newnoz">${this.save.money < this.nozPrice() ? 'Ask for help' : '$' + this.nozPrice()}</button></div>` : ''; },
  newNoz() { const s = this.save, p = this.nozPrice(), poor = s.money < p; if (!s.nozBad) return; if (!poor) s.money -= p; s.nozBad = ''; this.store(); this.purse(); this.blobShow(0); this.snd.play('crack'); setTimeout(() => this.snd.play('set'), 250); $('modal').hidden = true; this.toast(poor ? 'Somebody on the Layer Lines server mailed you a used brass one. Pay it forward.' : 'Blob off, new nozzle in, tightened while hot.', 4); if (this.state === 'failed') { this.clearPart(); this.take(this.job); } else if (this.state === 'board') this.board('orders'); },
};
void T;
