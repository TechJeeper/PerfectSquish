// New Year's 2027: a party headband that is only in the game until the end of January 1, on the player's own clock.
// Prints flat like the real ones: a black band and backing plate, then the gold numbers on top. The zero is a clock, one minute to midnight.
import { MODELS, ell } from './models.js';
import { thumbAttr } from './props.js';

const { sin, cos, min, max, abs, hypot, atan2, sqrt, PI, round } = Math, D = PI / 180;
export const NY_END = new Date(2027, 0, 2).getTime(), NY_TAG = '#SquishInto2027';
export const NY_REP = 20;
export const nyOn = () => Date.now() < NY_END;

const seg = (x, y, a, b, c, d) => { const vx = c - a, vy = d - b, t = max(0, min(1, ((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy))); return hypot(x - a - vx * t, y - b - vy * t); };
const arc = (x, y, cx, cy, r, a0, a1) => { x -= cx; y -= cy; let a = atan2(y, x); if (a < a0 - PI / 2) a += 2 * PI; return a >= a0 && a <= a1 ? abs(hypot(x, y) - r) : min(hypot(x - r * cos(a0), y - r * sin(a0)), hypot(x - r * cos(a1), y - r * sin(a1))); };
const oval = (x, y, a, b) => ell(x, y, 0, a, b, 1);
const star = (x, y, R) => { const s = PI / 5; let a = atan2(x, y); a = abs(a - round(a / (2 * s)) * 2 * s); const r = hypot(x, y), u = r * sin(a), v = r * cos(a), q = R * .5, px = q * sin(s), py = q * cos(s), ex = px, ey = py - R, l = hypot(ex, ey); return (u * -ey + (v - R) * ex) / l; };
const RB = 52, RD = 70.5, S = 2.75, Z0 = 2.6, Z1 = 4.8, ZB = 6; // band radius, middle of the numbers, half a stroke, backing, numbers, band
const two = (u, v) => min(arc(u, v, 0, 6, 4.8, -38 * D, 172 * D), seg(u, v, 4.8 * cos(38 * D), 6 - 4.8 * sin(38 * D), -4.8, -10.8), seg(u, v, -4.8, -10.8, 5, -10.8)) - S;
const seven = (u, v) => min(seg(u, v, -4.8, 10.8, 4.9, 10.8), seg(u, v, 4.9, 10.8, -1.4, -10.8)) - S;
const CH = [[-23.8, two], [-7.1, null], [9.6, two], [23.8, seven]].map(([a, f]) => [sin(a * D), cos(a * D), f]);
const at = (x, y, a, r) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a) - r];
const out = [0, 0, 0, 0, 0]; // band, backing, gold, white, pink
function parts(x, y, z) {
  const ax = abs(x), r = hypot(x, y); let band, plate = 99, gold = 99, white = 99, pink = 99;
  // the band: half a circle, then legs that lean in and end in round tips
  const t = max(0, min(1, -y / 34)), lean = RB - 7.5 * t * t, w = 1.7 - .35 * t;
  band = y > 0 ? abs(r - RB) - w : max((abs(ax - lean) - w) * .92, -(y + 33)); band = min(band, hypot(ax - (RB - 7.3), y + 33.2) - 2.5);
  if (y > 12 && r < RB) { const a = atan2(x, y) / (5 * D), k = abs(a - round(a)) * 5 * D * r; band = min(band, max(k * .86 + (RB - 1.4 - r) * .5 - 1.1, r - RB, RB - 4.2 - r)); } // little teeth that grip the hair
  if (y > 5 && r > RB - 2) {
    for (const [s, c, f] of CH) { const u = x * c - y * s, v = x * s + y * c - RD; if (abs(u) > 16) continue;
      if (f) { const d = f(u, v); gold = min(gold, d); plate = min(plate, d - 1.7); }
      else { const o = oval(u, v, 10.4, 13.6), h = min(seg(u, v, 0, 0, -.9, 7.6) - .75, seg(u, v, 0, 0, -.55, 4.9) - 1.05, hypot(u, v) - 1.5); let tick = 9; for (const [p, q] of [[0, 9.6], [0, -9.6], [6.4, 0], [-6.4, 0]]) tick = min(tick, hypot(u - p, v - q) - .75); plate = min(plate, o - 1.7); gold = min(gold, max(o, -(o + 2.7)), h, tick); white = min(white, o + 2.4); }
    }
    plate = min(plate, max(abs(r - RB - 3) - 3.2, abs(atan2(x, y)) - 30 * D)); // ties the feet of the numbers to the band
    const [u, v] = at(ax, y, 43.5 * D, 66.5), sd = star(u, v, 9.2); pink = sd + .2; plate = min(plate, sd - 1.3, max(abs(u) - 1.5, abs(v + 8) - 7));
    const [p, q] = at(ax, y, 62.5 * D, 61.5), g = hypot(p, q), a = atan2(p, q), n = PI / 4, e = a - round(a / n) * n, tip = hypot(g * sin(e), g * cos(e) - 6.1) - 1.15, ray = max(abs(g * sin(e)) - .62, g - 6.1); // a firework on a stem
    const b = min(g - 1.9, ray, tip); white = min(white, b); plate = min(plate, b - .35, max(abs(p) - 1.3, q, -q - 11));
  }
  const cap = (d, h) => max(d + max(0, z - h + .4) * .8, z - h);
  out[0] = cap(band, ZB); out[1] = max(plate, z - Z0); out[2] = cap(gold, Z1); out[3] = max(white, z - (gold < 90 ? 3.4 : Z1)); out[4] = cap(pink, Z1); return out;
}
const headband = (x, y, z) => { const o = parts(x, y, z); return max(min(o[0], o[1], o[2], o[3], o[4]) * .95, -z); };
const col = (x, y, z) => { if (z < Z0 + .02) return 0; const o = parts(x, y, z), m = min(o[0], o[1], o[2], o[3], o[4]); return o[0] <= m + .02 ? 0 : o[2] <= m + .12 ? 1 : o[4] <= m + .05 ? 3 : o[3] <= m + .12 ? 2 : 0; };
MODELS.ny27 = { name: '2027 party headband', f: headband, col, colours: ['galaxy', 'syrup', 'white', 'sprinkle'], swapAt: [[Z0, 'the numbers']], b: [-62, 62, -36, 86, ZB], stand: 1, infill: 15, blurb: 'One minute to midnight.' };

export const NewYear = {
  // the first share of a headband earns reputation. The game only knows the share was opened, not what got posted
  nyDue() { return this.sh?.o.tag === NY_TAG && nyOn() && !this.save.ny27; },
  nyShared() { if (!this.nyDue()) return false; this.save.ny27 = 1; this.addRep(NY_REP); this.snd.play('done'); const e = document.getElementById('shNY'); if (e) e.textContent = `${NY_REP} bonus reputation is yours.`; return true; },
  nyCard() { return nyOn() ? `<div class="shop ny"><h3>2027 party headband</h3><div class="nyr"><img class="lt" alt="" ${thumbAttr(this.st, 'ny27', MODELS.ny27.colours.map(c => this.fil(c)))}><p>Free to print until the end of January 1, then it is gone. Any you print are yours to keep. ${this.save.ny27 ? `Share yours with <b>${NY_TAG}</b>.` : `Share yours with <b>${NY_TAG}</b> for <b>${NY_REP} bonus reputation</b>.`}</p></div><button class="go" data-a="nyprint">Print the headband</button></div>` : ''; },
  nyPrint() { // one nozzle: dark roll first, then the lighter one for the numbers, with the change already set
    if (!nyOn()) return this.board('models'); this.ownJob('ny27', { tip: '' }); let b; if (!this.csel) { const lum = i => { const c = parseInt(this.fil(i).color.slice(1), 16); return (c >> 16) * .3 + (c >> 8 & 255) * .59 + (c & 255) * .11; }, p = this.crPair().sort((q, w) => lum(q) - lum(w)); b = p[1]; if (b) { this.fsel = this.fil(p[0]); this.cfg.noz = this.fsel.noz; this.cfg.bed = this.fsel.bed; this.cfg.sw = [{ z: Z0, f: b }]; } }
    this.job.tip = `It prints flat, so there is nothing to support, and stands up when it is done. ${this.csel ? 'Black, gold, white and pink, all in one go.' : b ? 'A color change is already set where the numbers start. The printer stops there and you swap the roll.' : 'With a second roll of the same plastic you could print the numbers in another color.'}`; this.slicePanel(); this.reslice();
  },
};
