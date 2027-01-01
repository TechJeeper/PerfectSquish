// Color changes at a layer for printers that hold more than one roll. Everything above the layer prints with another tool,
// and the printer changes over by itself. Works on top of a model's own colors, and on top of paint.
import { MODELS } from './models.js';
import { FILAMENTS, swatch } from './data.js';
import { family } from './plastic.js';
const { round, abs, max, hypot } = Math, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), far = (a, b) => hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
const GLOW = FILAMENTS.filter(f => f.glow);
export const inkId = h => h[0] === '#' ? GLOW.find(f => f.color.toLowerCase() === h.toLowerCase())?.id || h : h; // painted in a glow color: it is that roll
export const glows = (f, more = '') => `class="glo${more}" style="background:${swatch(f)};--g:${f.glow === 'rainbow' ? '#7dffc8' : f.glow}"`;

export const Bands = {
  auto() { return this.tools() > 1; },
  bandNo() { return this.fsel.mat === 'TPU' && !this.csel && !!this.machineOpt().feeder; },
  bandNew(near) { // another color of the same plastic that stands out: one of your own rolls first
    const k = family(this.fil((this.csel || [this.fsel.id])[0])), has = new Set(this.csel || [this.fsel.id]), L = FILAMENTS.filter(f => family(f) === k && !f.fx && !f.glow && !f.cf && !has.has(f.id)), own = L.filter(f => this.save.owned.includes(f.id)), c = this.fil(near).color; return [...(own.length ? own : L)].sort((a, b) => far(b.color, c) - far(a.color, c))[0]?.id;
  },
  bandAdd(z, id) { // from height z on in this color, or the closest one loaded when every tool is taken. False if it had to settle for that
    const c = this.cfg; if (!this.csel) { this.csel = [this.fsel.id]; this.n0 = 1; this.solo = 1; } const C = this.csel, below = c.sw.filter(s => s.z < z).at(-1), prev = C[below ? below.t : 0]; let t = id ? C.indexOf(id) : -1, swap = false;
    if (t < 0) { const nu = C.length < this.tools() ? id || this.bandNew(prev) : ''; if (nu) { C.push(nu); t = C.length - 1; } else { const w = this.fil(id || prev).color; t = C.map((q, i) => [far(this.fil(q).color, w) * (id ? -1 : 1), i]).sort((a, b) => b[0] - a[0])[0][1]; swap = !!id; } }
    c.sw.push({ z, t, f: C[t] }); c.sw.sort((a, b) => a.z - b.z); this.slotI = t; return !swap;
  },
  bandTidy() { // tools that were only loaded for a change nobody wants any more
    const C = this.csel, S = this.cfg.sw; if (!C) return; for (let t = C.length - 1; t >= this.n0; t--) if (!S.some(s => s.t === t)) { C.splice(t, 1); for (const s of S) if (s.t > t) s.t--; }
    this.slotI = Math.min(this.slotI || 0, C.length - 1); if (this.solo && !S.length) { this.fsel = this.fil(this.save.owned.includes(C[0]) ? C[0] : this.bestRoll(this.fil(C[0]).mat) || this.bestRoll()); this.csel = null; this.solo = 0; } this.bandSync();
  },
  bandSync() { if (!this.csel) return; for (const s of this.cfg.sw) if (s.t !== undefined) s.f = this.csel[s.t]; if (this.solo) this.fsel = this.fil(this.csel[0]); },
  bandAct(a, v) {
    const c = this.cfg, R = this.SR; if (a === 'swdel') c.sw.splice(+v, 1);
    if (a === 'swcol') { const [i, t] = v.split('|'), s = c.sw[+i]; if (t === '+') { c.sw.splice(+i, 1); this.bandAdd(s.z, this.bandNew(s.f)); } else { s.t = +t; this.slotI = s.t; } }
    if (a === 'swadd') { if (!R) return; const L = R.layers[this.pl - 1], z = v === '' ? L.z - L.h / 2 : +v; if (c.sw.some(s => this.layerAt(R, s.z) === this.layerAt(R, z))) return this.toast('There is already a color change on that layer.'); this.bandAdd(z); }
    this.bandTidy(); this.plK = this.pl; this.repanel(); this.reslice();
  },
  bandPanel() {
    const c = this.cfg, R = this.SR, M = MODELS[this.job.model], C = this.csel || [this.fsel.id], most = max(3, this.tools() - 1), tip = (M.swapAt || []).filter(q => !c.sw.some(s => abs(s.z - q[0]) < .5)), room = C.length < this.tools();
    if (this.bandNo()) return '<div class="cs"><h3>Color changes</h3><p class="patT">A feeder cannot push TPU, so this one prints in a single color.</p></div>';
    return `<div class="cs"><h3>Color changes</h3><p class="patT">${c.sw.length ? 'The printer changes color by itself there. Everything above prints in the new one.' : `Pick a layer, and everything above it prints in another color${this.csel ? ', whatever color it was' : ''}. The printer changes over by itself.`}</p>${c.sw.map((s, i) => `<div class="csr"><p><b>From layer ${R ? this.layerAt(R, s.z) + 1 : '…'}</b> ${s.z.toFixed(1)} mm up</p><button data-a="swdel" data-v="${i}" aria-label="Remove this color change">Remove</button><div class="sw">${C.map((f, t) => `<button data-a="swcol" data-v="${i}|${t}" class="num ${s.t === t ? 'on' : ''}" aria-pressed="${s.t === t}" style="background:${swatch(this.fil(f))}" aria-label="Tool ${t + 1}, ${this.fil(f).name}" title="${this.fil(f).name}"></button>`).join('')}${room ? `<button data-a="swcol" data-v="${i}|+" class="pl" aria-label="Load another color" title="Load another color">+</button>` : ''}</div></div>`).join('')}
      ${c.sw.length < most ? `${tip.map(q => `<button data-a="swadd" data-v="${q[0]}">Change color for ${q[1]}</button>`).join('')}<button data-a="swadd" data-v="" id="swB" ${R && this.pl > 1 && this.pl < R.layers.length && !this.swapUsed() ? '' : 'disabled'}>${this.swapWord()}</button>` : ''}</div>`;
  },
  // the colors a print is remembered by: the model's own, with the changes written behind the first one
  savedCols() { const C = this.csel, S = this.cfg?.sw || []; if (!C) return null; const b = S.filter(s => s.t !== undefined).map(s => `@${s.z.toFixed(2)}=${C[s.t]}`).join(''); return b ? [C[0] + b, ...C.slice(1, this.n0)] : [...C]; },
};
