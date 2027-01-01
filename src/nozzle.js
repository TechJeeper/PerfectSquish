// Nozzle sizes. The slicer really draws lines this wide, so time, weight, strength and looks all follow from it.
import { MODELS } from './models.js';
import { skins } from './slicer.js';
import { hardOnly } from './data.js';
const { min, max, floor } = Math;

// d: size, lw: line width, lh: layer height from, to, step. def: a good layer, flow: how much plastic gets through,
// soft: how much its layer lines count against the surface, since nobody expects fine lines from a fat nozzle
export const NOZ = [
  { d: .2, lw: .22, lh: [.06, .14, .02], def: .1, flow: .3, walls: 4, soft: 1, price: 16, name: 'Fine nozzle', tag: 'tiny detail', text: 'Lines half as wide, so small details come out crisp: +5 to your Surface score. Takes three to four times as long, and it clogs more easily.' },
  { d: .4, lw: .45, lh: [.12, .28, .04], def: .2, flow: 1, walls: 2, soft: 1, tag: 'all-rounder' },
  { d: .6, lw: .65, lh: [.18, .42, .06], def: .3, flow: 1.25, walls: 2, soft: .7, price: 14, name: 'Fat nozzle', tag: 'fast, strong', text: 'Thick lines and thick layers. About a third faster, stronger walls, and it hardly ever clogs. Uses more plastic.' },
  { d: .8, lw: .87, lh: [.24, .56, .08], def: .4, flow: 1.6, walls: 2, soft: .55, price: 18, name: 'Extra fat nozzle', tag: 'big and chunky', text: 'Huge lines you can count from across the room. Great for vases: one line makes the whole wall. Anything thinner than the nozzle is left out, and it strings more.' },
];

export const Nozzle = {
  nz() { return NOZ.find(n => n.d === this.cfg?.dia) || NOZ[1]; },
  nozOwn(d) { return d === .4 || Array.isArray(this.save.nz) && this.save.nz.includes(d); },
  // as fast as this printer likes to go, unless the hotend cannot keep up
  spd() { const n = this.nz(), t = this.fsel.mat === 'TPU'; return n.d === .4 && !t ? this.mc.def : max(t ? 40 : 30, min(this.mc.def, floor(this.meltLimit() * .9 / (n.lw * this.cfg.lh) / 10) * 10)); },
  nozSet(d) {
    if (!this.nozOwn(d) || MODELS[this.job.model].solid) return; const c = this.cfg, n = NOZ.find(q => q.d === d); if (!n) return;
    this.job.dia = d; Object.assign(c, { dia: d, lh: n.def, walls: max(d > .4 && MODELS[this.job.model].thin ? 1 : n.walls, this.job.need?.walls || 0), tb: null }); [c.top, c.bot] = skins(c.lh).map((v, i) => i === 0 && this.job.need?.top === 0 ? 0 : v); c.speed = this.spd();
  },
  nozPick(v) { const n = NOZ.find(q => q.d === +v); if (n && !this.nozOwn(n.d)) return this.toast(`${n.name}: ${n.tag}. $${this.price(n)} in the Shop, under Parts.`, 4); this.nozSet(+v); this.snd.play('set'); this.repanel(); this.reslice(); },
  topMax() { return this.nz().d === .2 ? 14 : 8; },
  // in the slicer, once there is something to choose from
  nozRow() {
    if (MODELS[this.job.model].solid) return ''; const q = this.job.need?.dia; if (!q && !this.save.n && !NOZ.some(n => n.price && this.nozOwn(n.d))) return ''; // the very first print stays simple
    const on = this.nz().d;
    return `<div class="glue"><p>Nozzle size, in mm</p><div class="pats quad" role="group" aria-label="Nozzle size">${NOZ.map(n => `<button data-a="nozd" data-v="${n.d}" class="${n.d === on ? 'on' : ''}" aria-pressed="${n.d === on}" ${this.nozOwn(n.d) ? '' : 'aria-disabled="true"'}>${n.d}<small>${this.nozOwn(n.d) ? n.tag : '$' + this.price(n) + ' in shop'}</small></button>`).join('')}</div></div>`;
  },
  nozCards() { return '<h3 id="nozH">Nozzle sizes</h3><p>The nozzle is the tip the plastic comes out of. A small tip draws fine detail, slowly. A big one draws thick lines, fast. Yours is 0.4 mm. After you take an order, choose the size under Nozzle size, above Print it. Each one fits every printer, and some customers ask for a certain size.</p>' + NOZ.filter(n => n.price).map(n => { const o = this.nozOwn(n.d), p = this.price(n); return `<div class="shop"><h3>${n.name}, ${n.d} mm</h3><p>${n.text}${o ? '' : this.short(n)}</p><button data-a="buyN" data-v="${n.d}" ${o || p > this.save.money ? 'disabled' : ''}>${o ? 'Owned' : '$' + p}</button></div>`; }).join(''); },
  nozBuy(v) { const n = NOZ.find(q => q.d === +v), p = n && this.price(n); if (!n?.price || this.nozOwn(n.d) || this.save.money < p) return; this.save.money -= p; (this.save.nz ||= []).push(n.d); this.store(); this.purse(); this.snd.play('cash'); const s = document.querySelector('#panel .body').scrollTop; this.board('parts'); document.querySelector('#panel .body').scrollTop = s; this.toast(`The ${n.d} mm nozzle is in your drawer. Choose it under Nozzle size, before you print.`, 5); },
  // an order that cannot be done with the nozzles in the drawer
  needNoz(j) { const d = j.need?.dia; return d && !this.nozFits(j, NOZ.filter(n => this.nozOwn(n.d)).map(n => n.d)) ? d : 0; },
  nozFits(j, have) { const d = j.need?.dia; return !d || have.some(h => d < .4 ? h <= d : h >= d); },
  nozWant(j) { const d = j.need.dia; return d < .4 ? `a ${d} mm nozzle` : `a ${d} mm nozzle or bigger`; },
  // what the slicer warns about
  nozWarn(R) {
    const n = this.nz(), w = []; if (n.d === .4) return w;
    if (n.d === .2 && this.rollsIn().some(f => hardOnly(f) || f.sparkle)) w.push('Glitter, glow powder and carbon fiber block a 0.2 mm nozzle. Use 0.4 mm or bigger.');
    if (R && this.lostK(R) > .004) w.push(`Some walls are thinner than a ${n.d} mm nozzle can draw, so they will be missing. Use a smaller nozzle.`);
    if (R && this.nozHeavy(R)) w.push('That is more fine detail than this phone or computer can show. Use thicker layers or a bigger nozzle.'); return w;
  },
  lostK(R) { return (R.lost || 0) * (R.copies || 1) / max(1, R.grams * 806); }, // share of the model that is never drawn
  nozHeavy(R) { return this.nz().d === .2 && R.n > (this.q.name === 'low' ? 45e4 : this.q.name === 'mid' ? 6e5 : 11e5); },
  // small holes block, big ones do not
  nozFaults(F, at) {
    const n = this.nz().d, rr = Math.random; if (n === .4 || F.some(f => f.t === 'loose')) return F; if (n > .4) return F.filter(f => f.t !== 'clog' || rr() > .7);
    if (!F.some(f => f.t === 'clog') && rr() < (this.rollsIn().some(hardOnly) ? .9 : this.rollsIn().some(f => f.sparkle) ? .5 : .14)) F.push({ t: 'clog', k: at(.25, .6) }); return F;
  },
};
