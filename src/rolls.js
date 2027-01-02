// Filament is a consumable. Every roll has grams on it, prints use them up as they go,
// and a roll that runs dry stops the printer until something new is loaded.
import { FILAMENTS, hardOnly } from './data.js';
const { min, max, round, ceil } = Math, $ = id => document.getElementById(id);
export const ROLL = 150, START = { orange: 90, white: 60 };
const g1 = v => v >= 10 ? round(v) + ' g' : v.toFixed(1) + ' g';

export const Rolls = {
  left(id) { return this.save.box ? ROLL : this.save.fil?.[id] ?? (this.save.owned.includes(id) ? ROLL : 0); },
  use(id, g) { if (this.save.box) return; (this.save.fil ||= {})[id] = max(0, this.left(id) - g); },
  // the fullest roll of a material, or the wanted one if there is anything on it
  bestRoll(mat, want) { const o = this.save.owned.filter(q => !mat || this.fil(q).mat === mat).filter(q => !hardOnly(this.fil(q)) || this.has('hard')); if (want && o.includes(want) && this.left(want) >= 12) return want; return o.sort((a, b) => this.left(b) - this.left(a))[0]; },
  // printed straight from your rolls? Color orders come with their own plastic, billed by the gram
  ownRoll() { return !this.csel; },
  rollLow() { const R = this.SR; if (R?.sw) return !!this.shortRoll()?.out; return this.ownRoll() && R && this.left(this.fsel.id) < max(1, R.grams * .12); },
  rollLine() {
    const e = $('rollI'); if (!e) return; if (!this.ownRoll()) { e.innerHTML = ''; return; } const S = this.SR?.sw && this.shortRoll(), f = S ? this.fil(S.f) : this.fsel, n = this.left(f.id), R = this.SR, want = S ? S.n : R?.sw ? 0 : R?.grams * (R?.run || 1), short = R && n < want, p = this.price(f), poor = this.save.money < p;
    e.innerHTML = `<div><div class="bar" style="color:${short || n < 20 ? 'var(--bad)' : f.color}"><i style="width:${min(100, n / ROLL * 100)}%"></i></div><p><b>${g1(n)}</b> left ${S ? 'of ' + f.name : 'on this roll'}${short ? `, and this print needs ${g1(want)}` : ''}.</p></div>${short || n < 20 ? poor && this.broke() ? '<button data-a="ends">Ask for scrap ends</button>' : `<button data-a="refill" data-v="${f.id}" ${poor ? 'disabled' : ''}>New roll, $${p}</button>` : ''}`;
    const b = $('bPrint'); if (b && R && !this.gen) b.disabled = this.rollLow() || this.nozHeavy(R) || this.bbSoft();
  },
  refill(id) {
    const f = this.fil(id), p = this.price(f), s = this.save; if (s.money < p) return false; const n = this.left(id); s.money -= p; if (!s.owned.includes(id)) s.owned.push(id); (s.fil ||= {})[id] = n + ROLL; if (f.mat === 'TPU') (s.wet ||= {})[id] = .6; this.store(); this.purse(); this.snd.play('cash'); return true;
  },
  // one roll of Solar, their choice. You find out in the bag
  mystP() { return this.price({ price: 13, mat: 'PLA' }); },
  mystCard() { return `<div class="shop"><h3><i class="dot myst">?</i>Mystery spool</h3><p>Solar Filament. A full roll of something they had left over, usually one you do not own yet. No peeking.</p><button data-a="myst" ${this.mystP() > this.save.money ? 'disabled' : ''}>$${this.mystP()}</button></div>`; },
  mystery() {
    const s = this.save, p = this.mystP(); if (s.money < p) return; const all = FILAMENTS.filter(f => f.brand === 'Solar Filament'), nu = all.filter(f => !s.owned.includes(f.id)), L = nu.length ? nu : all, f = L[Math.random() * L.length | 0]; s.money += this.price(f) - p; if (!this.refill(f.id)) return;
    const y = $('panel').querySelector('.body').scrollTop; this.board('filament'); $('panel').querySelector('.body').scrollTop = y; this.unbag(f.id);
  },
  // nothing to print with and no money for a roll: the community sorts you out
  // a full wall of rolls is a lot of dots to scroll past, so from two dozen on they come sorted by kind
  swKind(i) { const f = this.fil(i); return f.glow ? 'Glow' : f.mat; },
  swList() { const o = this.save.owned; if (o.length < 25) return o; return o.filter(i => this.swKind(i) === (this.swK || this.swKind(this.fsel.id))); },
  swBar() { const o = this.save.owned; if (o.length < 25) return ''; const on = this.swK || this.swKind(this.fsel.id); return `<div class="mats" role="group" aria-label="Kind of plastic">${[...new Set(o.map(i => this.swKind(i)))].map(k => `<button data-a="swf" data-v="${k}" class="${k === on ? 'on' : ''}" aria-pressed="${k === on}">${k}</button>`).join('')}</div>`; },
  matBar() { const N = { '': 'All' }; return `<div class="mats" role="group" aria-label="Kind of plastic">${['', 'PLA', 'Glow', 'Silk', 'PETG', 'TPU', 'ASA', 'ABS'].map(k => `<button data-a="matf" data-v="${k}" class="${(this.matK || '') === k ? 'on' : ''}" aria-pressed="${(this.matK || '') === k}">${N[k] ?? k}</button>`).join('')}</div>${['ASA', 'ABS'].includes(this.matK) ? '<p>Hambrosia, “Filament of the Hogs”, is East3D’s own line, on cardboard spools. Print it with the door shut.</p>' : this.matK === 'PLA' ? '<p>New from Troy, Michigan: Solar Filament. “Prepare for sunburn!” Look for their Old Computer colors.</p>' : this.matK === 'Glow' ? `<p>Luminous rolls are the same color day and night. Glow rolls are pale until the lights go out. ${this.has('hard') ? 'Your hardened nozzle can take it.' : '<b class="need">Needs the hardened steel nozzle, in Parts.</b>'} Look at the finished print under the UV light.</p>` : ''}`; },
  broke() { const s = this.save, pla = FILAMENTS.filter(f => f.mat === 'PLA'); return !s.owned.some(id => this.fil(id).mat === 'PLA' && this.left(id) >= 15) && s.money < min(...pla.map(f => this.price(f))); },
  ends(n = 60) { const s = this.save; if (!s.owned.includes('orange')) s.owned.push('orange'); (s.fil ||= {}).orange = this.left('orange') + n; this.store(); this.snd.play('set'); this.toast(`A box from the Layer Lines server: ${n} g of orange ends, taped together. “Pay it forward.”`, 5); },
  endsCard() { return this.broke() ? '<div class="shop"><h3>Out of plastic, out of money</h3><p>It happens to everybody once. The Layer Lines server keeps a box of roll ends for this.</p><button data-a="ends">Ask</button></div>' : ''; },
  // called while plastic is moving: takes what has been printed so far off the roll
  burn(g) { if (!this.ownRoll()) return; const d = g - (this.used || 0); if (d <= 0) return; this.used = g; this.use(this.curF().id, d); },
  burnTick() {
    if (!this.ownRoll()) return; const R = this.R, g = R.grams * this.pt / R.time; this.burn(g); const n = this.left(this.curF().id), k = ceil(min(1, n / ROLL) * 24); if (k !== this.rollK) { this.rollK = k; this.pr.setRoll?.(k / 24); }
    if (n <= .01 && this.state === 'printing' && !this.nood && !this.fault && !this.pz && R.grams - g > .3) { this.pause(); this.dry = 1; this.runOut(); }
  },
  runOut() {
    const R = this.R, F = this.curF(), id = F.id, p = this.price(F), need = R.grams - (this.used || 0), poor = this.save.money < p; this.hud();
    this.modal(`<h2>The roll is empty</h2><p>The sensor paused the print at layer ${(this.L.layer || 0) + 1} of ${R.layers.length}. It still needs ${g1(need)} of ${F.name}.</p><p>A fresh roll can leave a faint line where it joins.</p><div class="foot" style="padding:0;border:0"><button class="stop" data-a="abort">Stop the print</button>${poor ? '<button class="go" data-a="rollin" data-v="ends">Borrow some from the server</button>' : `<button class="go" data-a="rollin" data-v="${id}">Load a new roll, $${p}</button>`}</div>`);
  },
  rollIn(v) {
    if (!this.dry) return; const id = this.curF().id; if (v === 'ends') { (this.save.fil ||= {})[id] = ceil((this.R.grams - this.used) / 5) * 5 + 5; this.store(); } else if (!this.refill(id)) return; this.dry = 0; $('modal').hidden = true; this.rollK = -1; if (v === 'ends') this.pause(); else this.unbag(id, () => { if (this.pz) this.pause(); });
  },
};
