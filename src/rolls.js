// Filament is a consumable. Every roll has grams on it, prints use them up as they go,
// and a roll that runs dry stops the printer until something new is loaded.
import { FILAMENTS, hardOnly } from './data.js';
const { min, max, round, ceil } = Math, $ = id => document.getElementById(id);
export const ROLL = 150, START = { orange: 90, white: 60 };
const g1 = v => v >= 10 ? round(v) + ' g' : v.toFixed(1) + ' g';

// Two camps, equal odds, strong feelings. Reputation on the left.
const BAG = {
  stab: [[3, 'Pssssht. You posted the hiss. It has been looped four thousand times.'], [2, 'One clean stab. The Layer Lines server salutes you.'], [0, 'Pssht. Nobody saw it. It was still the best part of the day.'], [-1, 'That was a reusable bag. Somebody in the comments noticed.'], [-2, 'You nicked the top winding. The photo is going round.']],
  open: [[3, 'You kept the bag and put a half roll in it. Your storage post got pinned.'], [2, 'Bag saved, desiccant saved. The dry-box people nod slowly.'], [0, 'Zip. Nothing happened. Very responsible.'], [-1, 'You filmed it and did not stab. The top comment just says “coward”.'], [-2, 'Scissors. Slowly. On stream. Eleven people left.']],
};
const bagArt = (c, how) => `<svg class="bag ${how || ''}" viewBox="0 0 240 150" aria-hidden="true"><path class="bg" d="${how ? 'M34 24C80 10 160 10 206 24C222 60 222 96 206 132C160 144 80 144 34 132C18 96 18 60 34 24Z' : 'M44 18L196 18L186 40Q178 75 188 112L198 134L42 134L52 112Q62 75 54 40Z'}"/><circle cx="120" cy="77" r="${how ? 45 : 47}" fill="#1b1d1f"/><circle cx="120" cy="77" r="38" fill="${c}"/><g fill="none" stroke="#0003" stroke-width="1.5"><circle cx="120" cy="77" r="33"/><circle cx="120" cy="77" r="28"/><circle cx="120" cy="77" r="23"/></g><circle cx="120" cy="77" r="17" fill="#1b1d1f"/><circle cx="120" cy="77" r="9" fill="#efeee9"/>${how ? '' : '<path class="cr" d="M60 30L84 48M180 30L158 47M62 122L86 106M178 122L156 107M58 76L73 77M182 76L167 77"/>'}<path class="zip" d="M${how === 'open' ? '30 16L206 6' : how ? '36 27Q120 14 204 27' : '46 24L194 24'}"/>${how === 'stab' ? '<path class="gash" d="M176 44L196 66"/><path class="puff" d="M200 52l22-14M204 60l28-4M202 68l22 10"/>' : ''}</svg>`;

export const Rolls = {
  // every new roll comes vacuum packed, and how you get in is a matter of public record
  unbag(id, then) {
    this.bag = { id, then }; const f = this.fil(id);
    this.modal(`<h2>Stab or no stab?</h2>${bagArt(f.color)}<p>${f.name}, vacuum packed and hard as a brick. The community has opinions about what you do next.</p><div class="foot" style="padding:0;border:0"><button data-a="bag" data-v="open">Open it neatly</button><button class="go" data-a="bag" data-v="stab">Stab it</button></div>`);
  },
  bagDone(v) {
    const B = this.bag; if (!B) return; if (v === 'load') { this.bag = null; $('modal').hidden = true; B.then?.(); return; } if (B.how || !BAG[v]) return; B.how = v;
    const [n, t] = BAG[v][Math.random() * 5 | 0], r0 = this.save.rep; this.snd.play(v === 'stab' ? 'stab' : 'zip'); if (n) this.addRep(n); const d = this.save.rep - r0;
    this.modal(`<h2>${v === 'stab' ? 'Stabbed' : 'Opened'}</h2>${bagArt(this.fil(B.id).color, v)}<p>${t}</p><p class="${d > 0 ? 'good' : d < 0 ? 'warn' : ''}"><b>${d ? `${d > 0 ? '+' : '−'}${Math.abs(d)} reputation` : 'No change in reputation'}</b></p><button class="go" data-a="bag" data-v="load">Load the roll</button>`);
  },
  left(id) { return this.save.fil?.[id] ?? (this.save.owned.includes(id) ? ROLL : 0); },
  use(id, g) { (this.save.fil ||= {})[id] = max(0, this.left(id) - g); },
  // the fullest roll of a material, or the wanted one if there is anything on it
  bestRoll(mat, want) { const o = this.save.owned.filter(q => !mat || this.fil(q).mat === mat).filter(q => !hardOnly(this.fil(q)) || this.has('hard')); if (want && o.includes(want) && this.left(want) >= 12) return want; return o.sort((a, b) => this.left(b) - this.left(a))[0]; },
  // printed straight from your rolls? Color orders come with their own plastic, billed by the gram
  ownRoll() { return !this.csel; },
  rollLow() { const R = this.SR; if (R?.sw) return !!this.shortRoll()?.out; return this.ownRoll() && R && this.left(this.fsel.id) < max(1, R.grams * .12); },
  rollLine() {
    const e = $('rollI'); if (!e) return; if (!this.ownRoll()) { e.innerHTML = ''; return; } const S = this.SR?.sw && this.shortRoll(), f = S ? this.fil(S.f) : this.fsel, n = this.left(f.id), R = this.SR, want = S ? S.n : R?.sw ? 0 : R?.grams, short = R && n < want, p = this.price(f), poor = this.save.money < p;
    e.innerHTML = `<div><div class="bar" style="color:${short || n < 20 ? 'var(--bad)' : f.color}"><i style="width:${min(100, n / ROLL * 100)}%"></i></div><p><b>${g1(n)}</b> left ${S ? 'of ' + f.name : 'on this roll'}${short ? `, and this print needs ${g1(want)}` : ''}.</p></div>${short || n < 20 ? poor && this.broke() ? '<button data-a="ends">Ask for scrap ends</button>' : `<button data-a="refill" data-v="${f.id}" ${poor ? 'disabled' : ''}>New roll, $${p}</button>` : ''}`;
    const b = $('bPrint'); if (b && R && !this.gen) b.disabled = this.rollLow();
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
