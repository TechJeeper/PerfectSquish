// The plate remembers. Every print leaves fingers, a ghost of the part or a haze of glue behind, each plate of each
// printer keeps its own, and only the cloth takes it off. Below SKIP there is nothing worth wiping.

const { min, max, random } = Math, r2 = v => Math.round(v * 1e3) / 1e3, rr = (a, b) => a + random() * (b - a), sd = () => 1 + Math.floor(random() * 1e6);
const SKIP = .2, SOME = .4, LOTS = .76;
const OLD = { PLA: .12, PETG: .16, TPU: .16, ASA: .15, ABS: .16 };
// marks: [kind, x, y, seed, strength, w, h], with x and y from -.5 to .5 across the plate. 0 fingers, 1 a smear, 2 the ghost of a part, 3 dust
const finger = k => { const e = random(); return e < .45 ? [0, r2((random() < .5 ? -1 : 1) * rr(.3, .43)), r2(rr(-.35, .4)), sd(), r2(k)] : e < .75 ? [0, r2(rr(-.36, .36)), r2(rr(.24, .4)), sd(), r2(k)] : [0, r2(rr(-.26, .26)), r2(rr(-.26, .26)), sd(), r2(k)]; };
const smear = k => [1, r2(rr(-.34, .34)), r2(rr(-.34, .34)), sd(), r2(k)], dust = k => [3, r2(rr(-.3, .3)), r2(rr(-.3, .3)), sd(), r2(k)];

export const Grime = {
  grimeKey() { return this.save.machine + (this.plateN() ? '-' + this.plateN() : ''); },
  grime() { // a plate you have never used comes out of the box with the packer's hands all over it
    const a = this.save.grime ||= {}, k = this.grimeKey(); return a[k] ||= { d: .78, m: [finger(1), finger(1), finger(.9), finger(.9), smear(1), smear(.8), dust(.8)] };
  },
  grimeShow() { this.pr.dirty(this.grime().m); },
  grimeStart() { const g = this.grime(); this.grimeShow(); this.gr0 = g.m.map(m => this.pr.dirtAt(m[1], m[2])); this.clean = 1 - g.d; this.wiped = 0; return g.d < SKIP; },
  grimeText() {
    const d = this.grime().d, n = this.save.n; if (d < SOME) return ['A few smudges', 'It would hold a print like this, but it gets worse with every one. Give it a rub, or leave it for later.', 'Print anyway'];
    if (d < LOTS || !n) return ['Wipe the plate', 'Skin oil is the number one reason prints let go. Drag the cloth back and forth over the plate until the bar is full.', 'Good enough'];
    return ['This plate is filthy', 'Fingerprints, smears and the ghosts of your last prints. Hardly anything sticks to that. Drag the cloth back and forth until the bar is full.', 'Good enough'];
  },
  grimeRub() { // after every stroke. True once the plate is spotless
    const q = 1 - this.pr.dirtLeft() / (this.pr.dirt0 || 1), d = this.grime().d; this.wiped = max(0, min(1, q)); this.clean = 1 - d * (1 - this.wiped); if (this.wiped > .75) this.pr.fadeDirt(.05); return this.wiped > .95;
  },
  grimeKeep() { // the cloth goes down: what it missed stays for next time
    if (!this.gr0) return; const g = this.grime(); if (this.wiped > .95 || this.clean >= 1) { g.d = 0; g.m = []; } else if (this.wiped > .02) { g.d = r2(g.d * (1 - this.wiped)); g.m = g.m.map((m, i) => { const k = this.gr0[i] > 3 ? min(1, this.pr.dirtAt(m[1], m[2]) / this.gr0[i]) : 1; return [...m.slice(0, 4), r2(m[4] * k), ...m.slice(5)]; }).filter(m => m[4] > .1); } this.gr0 = null; this.store();
  },
  soil(bad) { // one more print has been on it. Bad: it came off as spaghetti and had to be scraped
    const g = this.grime(), b = this.R?.bounds, P = this.pr, k = (OLD[this.fsel?.mat] || .12) * rr(.7, 1.45) + (this.glued ? .08 : 0) + (bad ? .1 : 0), s = min(1, .55 + k * 1.6); g.d = r2(min(1, g.d + k));
    g.m.push(finger(s)); if (random() < .55) g.m.push(finger(s * .85)); if (bad || random() < .35) g.m.push(smear(s)); if (random() < .4) g.m.push(dust(s));
    if (b && (random() < .5 || this.glued)) g.m.push([2, r2((b[0] + b[1]) / 2 / P.SW), r2(-(b[2] + b[3]) / 2 / P.SD), sd(), r2(this.glued ? .9 : .5), r2(min(.8, (b[1] - b[0]) / P.SW)), r2(min(.8, (b[3] - b[2]) / P.SD))]);
    if (g.m.length > 26) g.m.splice(0, g.m.length - 26);
  },
};
