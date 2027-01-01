// The model side of the hobby: a sharing site with real license terms, a small
// stall for selling prints, and a design tool whose shapes go through the slicer.
import * as THREE from 'three';
import { MODELS, smin, ell } from './models.js';
import { finishedPrint, thumbAttr, sdfGeometry, dropGeometry } from './props.js';

const { PI, sin, cos, min, max, abs, hypot, round, sqrt, atan2, random } = Math;
const $ = id => document.getElementById(id), clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, pick = a => a[random() * a.length | 0];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// lic: pd public domain, by credit the designer, nc personal use only unless you buy a license
export const LIB = {
  cube: { by: 'calib_ration', lic: 'pd', price: 4 }, hook: { by: 'hangry_hanna', lic: 'by', price: 6 }, gear: { by: 'toothfully_yours', lic: 'by', price: 8 },
  tug: { by: 'dry_dock_dana', lic: 'by', price: 9 }, rocket: { by: 'ada_and_dad', lic: 'by', price: 10 }, gyroid: { by: 'minimal_surface', lic: 'by', price: 12 },
  vase: { by: 'cinder.and.slip', lic: 'nc', fee: 30, price: 14 }, toadstool: { by: 'mossworks', lic: 'nc', fee: 45, price: 16 }, fisher: { by: 'studio_halcyon', lic: 'nc', fee: 80, price: 26 },
  dragon: { by: 'Built_under_Bot', lic: 'nc', fee: 60, price: 22 }, pod: { by: 'Verrari3d', lic: 'by', price: 24 }, heep: { by: 'Wreckemdude', lic: 'nc', fee: 55, price: 20 },
  wacky: { by: 'ZombieHamster', lic: 'nc', fee: 60, price: 24 }, vase7: { by: 'StubblePrinter', lic: 'nc', fee: 35, price: 15 }, rigid: { by: 'K2_Heaven', lic: 'nc', fee: 60, price: 24 },
  phone: { by: 'prop_it_up', lic: 'by', price: 16 }, toasty: { by: 'KarenWowDesigns', lic: 'nc', fee: 50, price: 20 }, druid: { by: 'Wrekster', lic: 'nc', fee: 55, price: 22 }, peony: { by: 'BizLiz', lic: 'nc', fee: 50, price: 20 },
};
const LIC = { pd: 'Public domain. Sell away.', by: 'Free to sell if you credit the designer.', nc: 'Free for personal use. Selling needs a commercial license.' };
const TERMS = {
  by: ['Free for everyone', 'Most downloads and reputation. Anyone may sell prints.', 1, 0], nc: ['Free, no selling', 'Shops buy a commercial license from you.', .7, .035], paid: ['Paid download', 'Fewer downloads, $3 each.', .06, 3],
};
// ---- parametric shapes -------------------------------------------------------
const R = (id, n, a, b, s, v) => ({ id, n, a, b, s, v });
export const KINDS = {
  critter: { name: 'Desk critter', colours: ['teal', 'white', 'white', 'galaxy'], slots: ['Body', 'Belly', 'Eyes', 'Pupils'], infill: 10, price: 14,
    P: [R('h', 'Height', 28, 58, 1, 42), R('fat', 'Roundness', .7, 1.25, .05, 1), R('eyes', 'Eyes', 1, 4, 1, 2), R('horn', 'Horn length', 0, 12, 1, 6), R('arm', 'Arms, down to up', -1, 1, .1, .4), R('spike', 'Back spikes', 0, 6, 1, 4)] },
  pot: { name: 'Planter', colours: null, slots: ['Color'], infill: 0, price: 12,
    P: [R('h', 'Height', 30, 80, 1, 56), R('r', 'Base radius', 13, 24, 1, 18), R('belly', 'Belly', -4, 11, 1, 6), R('lip', 'Lip', -5, 14, 1, 3), R('n', 'Ribs', 0, 18, 1, 9), R('dep', 'Rib depth', 0, 2.4, .2, 1.2), R('tw', 'Twist', -3, 3, .2, 1)] },
  tag: { name: 'Name tag', colours: ['ocean', 'white'], slots: ['Plate', 'Letters'], infill: 20, price: 6, text: 1,
    P: [R('s', 'Letter height', 8, 18, 1, 12), R('t', 'Thickness', 1.6, 4, .2, 2.4), R('r', 'Corner radius', 1, 8, .5, 4), R('up', 'Raise letters', .6, 2, .2, 1.2)] },
};
function critter(q) {
  const h = q.h, a = h * .27 * q.fat, zc = h * .43, c = h * .57, H = h, ze = h * .70, re = h * (q.eyes === 1 ? .125 : q.eyes === 2 ? .098 : .078), rho = z => a * sqrt(max(.02, 1 - ((z - zc) / c) ** 2));
  const eyes = []; for (let i = 0; i < q.eyes; i++) { const t = (i - (q.eyes - 1) / 2) * re * 2.15 / rho(ze), z = ze + (q.eyes > 2 && i % 2 ? re * .5 : 0), r = rho(z) - re * .3; eyes.push([sin(t) * r, -cos(t) * r, z, sin(t), -cos(t)]); }
  const an = q.arm * 1.15, ax = a * .86, L = h * .22, ra = h * .055, az = h * .44, bx = ax + cos(an) * L * .8, bz = az + sin(an) * L, hl = q.horn, hr = h * .058, hz = zc + c * sqrt(1 - .30), hx = a * .50, spikes = []; for (let i = 0; i < q.spike; i++) { const z = h * (.30 + .58 * i / max(1, q.spike - 1)); spikes.push([rho(z), z]); }
  const body = (x, y, z) => ell(x, y, z - zc, a, a, c), cone = (x, y, z, r, l) => { const t = clamp(z / l); return max((hypot(x, y) - r * (1 - t) - .35) * .9, -z - 3, z - l); };
  const horn = (x, y, z) => { const X = abs(x) - hx, Z = z - hz + 1.5, k = .30; return cone(X * cos(k) - Z * sin(k), y, X * sin(k) + Z * cos(k), hr + .8, hl + 3); };
  const cap = (x, y, z) => { const X = abs(x) - ax * .9, Z = z - az, vx = bx - ax * .9, vz = bz - az, t = clamp((X * vx + Z * vz) / (vx * vx + vz * vz)); return sqrt((X - vx * t) ** 2 + y * y + (Z - vz * t) ** 2) - ra; };
  const sp = (x, y, z) => { let d = 9; for (const [r, s] of spikes) { const Y = y - r + 1.2, Z = z - s, u = Y * .62 + Z * .78, v = -Y * .78 + Z * .62; d = min(d, cone(x, v, u, h * .05, h * .11)); } return d; };
  const mw = h * .10, mz = h * .53, f = (x, y, z) => {
    let d = smin(body(x, y, z), cap(x, y, z), 1.6); d = smin(d, ell(abs(x) - a * .5, y + a * .42, z - .8, h * .115, h * .15, h * .09), 1.4); if (hl) d = smin(d, horn(x, y, z), .8); if (q.spike) d = smin(d, sp(x, y, z), .6);
    if (y < 0 && abs(x) < mw + 2) { const m = mz + x * x * .22 / (h * .1) - 1; d = max(d, -max(hypot(z - m, max(0, abs(x) - mw)) - .75, -1.3 - body(x, y, z))); }
    for (const e of eyes) d = min(d, sqrt((x - e[0]) ** 2 + (y - e[1]) ** 2 + (z - e[2]) ** 2) - re); return max(d, -z);
  };
  const col = (x, y, z) => { for (const e of eyes) { const X = x - e[0], Y = y - e[1], Z = z - e[2], r = sqrt(X * X + Y * Y + Z * Z); if (r < re + .25) return (X * e[3] + Y * e[4]) / (r || 1) > .80 && r > re * .5 ? 3 : 2; } if (hl && z > hz + .6 && horn(x, y, z) < .3) return 1; if (q.spike && y > rho(z) * .9 && sp(x, y, z) < .3 && body(x, y, z) > .35) return 1; if (y < 0 && abs(x) < mw + .6 && abs(z - mz - x * x * .22 / (h * .1) + 1) < .9) return 3; return y < -a * .35 && (x / (a * .62)) ** 2 + ((z - h * .27) / (h * .19)) ** 2 < 1 ? 1 : 0; };
  const w = max(a + 1.5, bx + ra + 1), top = max(zc + c, hl ? hz + hl * .96 + 2 : 0, ze + re); void H; return { f, col, b: [-w, w, -a - re - 3, a + h * .12 + 2, top + .5] };
}
function pot(q) {
  const { h, r, belly, lip, n, dep, tw } = q, Rz = t => r + belly * sin(t * PI) + lip * t * t, m = max(...[0, .25, .5, .75, 1].map(Rz)) + dep + 1.5, sl = 1 / sqrt(1 + (PI * abs(belly) / h + 2 * max(0, lip) / h) ** 2 + (n ? (dep * n / (2 * r)) ** 2 : 0));
  return { f: (x, y, z) => { const t = clamp(z / h), a = atan2(y, x) + t * tw, o = (hypot(x, y) - Rz(t) - (n ? dep * cos(a * n) : 0)) * sl; return max(min(max(o, -(o + 1.5)), max(o, z - 1.8)), -z, z - h); }, b: [-m, m, -m, m, h] };
}
const fields = {};
function tag(q, text) {
  const T = (text || 'HELLO').slice(0, 10), K = 9, key = T + q.s; let F = fields[key];
  if (!F) { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), font = `700 ${q.s * 1.38 * K}px "Barlow Condensed"`; x.font = font; const w = Math.ceil(x.measureText(T).width) + 4 * K, h = Math.ceil((q.s + 4) * K); c.width = w; c.height = h; x.font = font; x.textBaseline = 'alphabetic'; x.fillText(T, 2 * K, h - 2 * K); const D = x.getImageData(0, 0, w, h).data, B = new Uint8Array(w * h), O = new Float32Array(w * h); for (let i = 0; i < B.length; i++) B[i] = D[i * 4 + 3] > 127; const M = K + 1 | 0;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = B[j * w + i]; let best = M * M; for (let b = max(0, j - M); b <= min(h - 1, j + M); b++) { const dy = (b - j) ** 2; if (dy >= best) continue; for (let a = max(0, i - M); a <= min(w - 1, i + M); a++) if (B[b * w + a] !== v) { const e = dy + (a - i) ** 2; if (e < best) best = e; } } O[j * w + i] = (v ? -1 : 1) * (sqrt(best) - .5) / K; } F = fields[key] = { O, w, h }; }
  const W = F.w / K, Hh = q.s + 4, hx = W / 2 + 5, hy = Hh / 2 + 1, t = q.t, r = min(q.r, hy - .5), txt = (x, y) => { const i = (x + W / 2 - 4 + 1) * K, j = (Hh / 2 - y) * K; if (i < 1 || j < 1 || i > F.w - 2 || j > F.h - 2) return 1; const a = i | 0, b = j | 0, u = i - a, v = j - b, p = b * F.w + a; return (F.O[p] * (1 - u) + F.O[p + 1] * u) * (1 - v) + (F.O[p + F.w] * (1 - u) + F.O[p + F.w + 1] * u) * v; };
  return { f: (x, y, z) => { const qx = abs(x) - hx + r, qy = abs(y) - hy + r, p = hypot(max(qx, 0), max(qy, 0)) + min(max(qx, qy), 0) - r, hole = hypot(x + hx - 5, y) - 2.4; let d = max(p, -hole, z - t); if (z > t - 1) d = min(d, max(txt(x, y), z - t - q.up, t - .5 - z)); return max(d, -z); }, col: (x, y, z) => z > t + .02 ? 1 : 0, b: [-hx, hx, -hy, hy, t + q.up] };
}
const BUILD = { critter, pot, tag };
export function register(id, d) { const K = KINDS[d.kind], m = BUILD[d.kind](d.p, d.text); MODELS[id] = { name: String(d.name || 'Untitled').replace(/[<>]/g, ''), infill: K.infill, kind: d.kind, thin: d.kind === 'pot', ...(d.kind === 'tag' ? { swapAt: [[d.p.t, 'the letters']] } : {}), blurb: '', mine: 1, supports: !!d.sup, ...m, ...(K.colours ? { colours: d.cols } : { col: undefined }) }; return MODELS[id]; }
// what a printer would say about the shape: area that starts in mid air, contact with the plate
export function analyse(id) {
  const g = sdfGeometry(id, 1.1), p = g.attributes.position, n = g.attributes.normal, I = g.index.array; let ov = 0; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < I.length; i += 3) { const [q, r, s] = [I[i], I[i + 1], I[i + 2]], y = (n.getY(q) + n.getY(r) + n.getY(s)) / 3; if (y > -.80 || p.getY(q) < 1.6) continue; a.fromBufferAttribute(p, q); b.fromBufferAttribute(p, r).sub(a); c.fromBufferAttribute(p, s).sub(a); ov += b.cross(c).length() / 2; }
  // walk up the shape in coarse slices and look for pieces that begin with nothing under them
  const m = MODELS[id], B = m.b, h = .6, nx = Math.ceil((B[1] - B[0]) / h) + 2, ny = Math.ceil((B[3] - B[2]) / h) + 2; let foot = 0, isl = 0, low = 0, was = null, st = [];
  for (let z = .2; z < B[4]; z += .4) { const c = new Uint8Array(nx * ny); for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) if (m.f(B[0] + i * h, B[2] + j * h, z) < 0) c[j * nx + i] = 1; if (was) { const s = new Uint8Array(c.length); for (let q = 0; q < c.length; q++) if (c[q] && !s[q]) { let held = 0; st.push(q); s[q] = 1; while (st.length) { const a = st.pop(); if (was[a]) held = 1; for (const o of [1, -1, nx, -nx]) if (c[a + o] && !s[a + o]) { s[a + o] = 1; st.push(a + o); } } if (!held) { isl++; low ||= z; } } } was = c; } for (let x = B[0]; x < B[1]; x += .8) for (let y = B[2]; y < B[3]; y += .8) if (m.f(x, y, .2) < 0) foot += .64; return { ov, isl, low, foot };
}
const NAMES = { critter: ['Grumbo', 'Little Moss', 'Count Purge', 'Bogbert', 'Nubbin', 'Sir Warps-a-lot'], pot: ['Driftwood pot', 'Seedling', 'Tidepool', 'Ripple pot'], tag: ['Name tag'] };
const TAGS = ['printed at 0.12, beautiful', 'my daughter named hers Gerald', 'no supports needed, thank you', 'made six for the office', 'remixed it with a hat', 'first try on a ten year old printer'];

export const Studio = {
  initDesigns() { this.save.designs = this.save.designs.filter(d => d && Object.hasOwn(BUILD, d.kind)); for (const d of this.save.designs) register(d.id, d); if (this.stuOn) return; this.stuOn = 1; $('ui').addEventListener('input', e => { const k = e.target.dataset.p, d = this.draft; if (!k || !d) return; if (k === 'name') d.name = e.target.value.slice(0, 18) || 'Untitled'; else if (k === 'text') { d.text = e.target.value.toUpperCase().replace(/[^A-Z0-9 .!?&+-]/g, '').slice(0, 10); d.name = d.text || 'Name tag'; } else { const el = e.target; d.p[k] = +el.value; el.style.setProperty('--p', (el.value - el.min) / (el.max - el.min) * 100 + '%'); $('p_' + k).textContent = el.value; } if (k !== 'name') this.redraft(); }); },
  mayS(k) { const l = LIB[k]; return MODELS[k]?.mine || l.lic !== 'nc' || this.save.lic.includes(k); },
  filsOf(k) { const m = MODELS[k]; return m.col ? m.colours.map(c => this.fil(c)) : this.fil(this.save.designs.find(d => d.id === k)?.cols?.[0] || this.save.owned[0]); },
  modelsTab() {
    const s = this.save, star = s.designs.find(d => d.feat === 2), F = star ? [star.id, star.name, this.nm('you')] : ['fisher', 'Kingfisher', 'studio_halcyon'], st = Object.entries(s.stock).filter(([k, v]) => v.n > 0 && MODELS[k]);
    if (this.save.box) return this.boxModels(); return `<div class="feat"><img alt="" ${thumbAttr(this.st, F[0], this.filsOf(F[0]))}><div><small>Featured on Thingamabobs</small><h3>${esc(F[1])}</h3><p>by ${F[2]}${star ? `, ${star.dl} downloads` : ''}</p></div></div>
      ${this.nyCard()}<h3>Your designs</h3>${s.designs.map(d => `<div class="shop"><h3>${esc(d.name)}</h3><p>${d.pub ? `${TERMS[d.pub][0]}. ${d.dl} downloads${d.made ? `, $${d.made} earned` : ''}.` : d.s ? `Test print scored ${d.s}. Ready to publish.` : 'Print it once before you publish it.'}</p><button data-a="${d.pub ? 'stock' : d.s ? 'pub' : 'test'}" data-v="${d.id}">${d.pub ? 'Print to sell' : d.s ? 'Publish' : 'Test print'}</button>${d.pub ? '' : `<button class="sub" data-a="design" data-v="${d.id}">Edit design</button>`}</div>`).join('')}<button data-a="kinds">Design something new</button>
      ${this.upsCard()}
      ${st.length ? `<h3>On your stall</h3><p>${st.map(([k, v]) => `${v.n} × ${esc(MODELS[k].name)} at $${this.priceOf(k)}`).join(', ')}. Copies sell while you work.</p>` : ''}
      ${this.kitTab()}
      ${this.crLib()}
      <h3>Library</h3><p>Print any of these for yourself or a fest table. Selling them depends on the license.</p>${this.klipLib()}${Object.entries(LIB).map(([k, l]) => { const ok = this.mayS(k); return `<div class="shop"><h3>${MODELS[k].name}</h3><p><img class="lt" alt="" ${thumbAttr(this.st, k, this.filsOf(k))}>by ${l.by}. ${ok && l.lic === 'nc' ? 'You hold a commercial license.' : LIC[l.lic]} Sells for $${l.price}.</p><button data-a="${ok ? 'stock' : 'mine'}" data-v="${k}" ${ok ? '' : `aria-label="Print ${MODELS[k].name} for yourself"`}>${ok ? 'Print to sell' : 'Print'}</button>${ok ? '' : `<div class="subs"><button class="sub" data-a="lic" data-v="${k}" ${s.money < l.fee ? 'disabled' : ''}>License to sell, $${l.fee}</button><button class="sub" data-a="cheat" data-v="${k}">Sell it without asking</button></div>`}</div>`; }).join('')}`;
  },
  priceOf(k) { const u = this.upOf(k); if (u) return clamp(round(3 + (u.g || 10) * .3), 3, 14); return LIB[k]?.price ?? KINDS[this.save.designs.find(d => d.id === k)?.kind]?.price ?? 8; },
  ownJob(k, o) { const m = MODELS[k], multi = m.col && this.tools() > 1; this.take({ id: 'own-' + k, own: 1, model: k, multi: multi ? 1 : 0, fil: this.save.designs.find(d => d.id === k)?.cols?.[0] || 'any', who: 'Your bench', pay: 0, wants: { surface: 4, clean: 3, first: 2 }, mins: 9999, tip: (o.ds ? '' : o.part && o.need ? 'This part lives next to a hot chamber, so it has to be ASA or ABS. PLA would sag. ' : '') + (m.hue ? 'Filament painting: the plastic is so thin that colors show through each other. ' : m.col && !multi ? m.swapAt ? 'One nozzle, so it prints in one color, unless you add a color change below. ' : 'Your printer runs one color at a time, so this comes out in a single color. ' : '') + (this.save.box ? 'Yours to play with.' : o.mine ? 'For your shelf or a fest table.' : o.ds ? 'A real part of your DeathSmasher. The score decides how well it holds up. ' : o.part ? 'A real part of your next printer. Stronger is better.' : o.test ? 'A test print, to check your design before other people download it.' : 'One good master, then a batch of five for the stall.'), ...o }); },
  licence(k) { const l = LIB[k]; if (this.save.money < l.fee) return; this.save.money -= l.fee; this.save.lic.push(k); this.store(); this.purse(); this.snd.play('cash'); this.toast(`${l.by} says thanks. You can sell ${MODELS[k].name} prints now.`, 4); this.board('models'); },
  kinds() { this.panel(`<h2>New design</h2><p>Every slider changes the real shape, and the slicer has to cope with whatever you make.</p>${Object.entries(KINDS).map(([k, K]) => { if (!MODELS['k_' + k]) register('k_' + k, { kind: k, name: K.name, p: Object.fromEntries(K.P.map(p => [p.id, p.v])), text: 'HELLO', cols: K.colours || ['teal'] }); return `<button class="job" data-a="newd" data-v="${k}"><img alt="" ${thumbAttr(this.st, 'k_' + k, K.colours ? K.colours.map(c => this.fil(c)) : this.fil('teal'))}><h3>${K.name}</h3><span>${{ critter: 'Eyes, horns, arms and spikes. Watch what starts in mid air.', pot: 'A curve, some ribs and a twist.', tag: 'Type anything. Two colors if your printer has them.' }[k]}</span></button>`; }).join('')}`, '<button data-a="tab" data-v="models">Back</button>', 'tall'); },
  design(id, kind) {
    const old = id && this.save.designs.find(d => d.id === id), K = KINDS[old?.kind || kind]; this.draft = old ? structuredClone(old) : { kind, name: pick(NAMES[kind]), text: kind === 'tag' ? 'SQUISH' : '', p: Object.fromEntries(K.P.map(p => [p.id, p.v])), cols: K.colours ? [...K.colours] : ['teal'] }; this.oldId = id || null; this.state = 'design'; this.marks3({ bad: [] }); this.hideAll(); this.rig.amax = 99; this.rig.min = 50; this.rig.go({ x: 0, y: 24, z: 0, d: 190, a: kind === 'tag' || old?.kind === 'tag' ? -.2 : -.45, p: kind === 'tag' || old?.kind === 'tag' ? .85 : .30, f: 30 }, true); this.ssG.clear?.(); this.designPanel(); this.redraft(true);
  },
  designPanel() {
    const d = this.draft, K = KINDS[d.kind]; this.panel(`<h2>${K.name}</h2>${K.text ? `<label class="row txt"><span>Text</span><input data-p="text" maxlength="10" value="${esc(d.text)}" autocomplete="off"></label>` : `<label class="row txt"><span>Name</span><input data-p="name" maxlength="18" value="${esc(d.name)}" autocomplete="off"></label>`}<div id="ana"></div>${K.P.map(p => `<label class="row"><span>${p.n}</span><b id="p_${p.id}">${d.p[p.id]}</b><input type="range" data-p="${p.id}" min="${p.a}" max="${p.b}" step="${p.s}" value="${d.p[p.id]}" style="--p:${(d.p[p.id] - p.a) / (p.b - p.a) * 100}%"></label>`).join('')}<div class="slots">${K.slots.map((n, i) => `<button class="slot" data-a="dcol" data-v="${i}"><i class="dot" style="background:${this.fil(d.cols[i]).color}"></i>${n}</button>`).join('')}</div>`, '<button data-a="dback">Back</button><button data-a="drand">Surprise me</button><button class="go" data-a="dsave">Save design</button>', 'tall');
  },
  redraft(now) { clearTimeout(this.dT); this.dT = setTimeout(() => {
    if (this.state !== 'design') return; const d = this.draft, K = KINDS[d.kind], id = 'draft' + (this.dN = (this.dN || 0) + 1); this.dropDraft(); register(id, d); this.dId = id; const A = this.dA = analyse(id), m = this.dMesh = finishedPrint(id, K.colours ? d.cols.map(c => this.fil(c)) : this.fil(d.cols[0]), 1.1); d.sup = A.isl > 0 || A.ov > 45; this.ssG.add(m); this.photoN = 0; const b = MODELS[id].b; this.rig.go({ y: b[4] * .45, d: 105 + max(b[1] - b[0], b[4]) * 1.75 });
    const w = [`${round(b[1] - b[0])} × ${round(b[3] - b[2])} × ${round(b[4])} mm.`]; const e = $('ana'); if (e) e.innerHTML = `<p>${w[0]}</p>` + (A.isl ? `<p class="warn">${A.isl} part${A.isl > 1 ? 's start' : ' starts'} in mid air, ${round(A.low)} mm up. It will need supports, and people prefer models without.</p>` : A.ov > 45 ? '<p class="warn">Steep ledges underneath. It will need supports.</p>' : A.foot < 130 ? '<p class="warn">Very little touches the plate. Suggest a brim.</p>' : '<p class="good">Prints without supports. People love that.</p>'); }, now ? 0 : 90); },
  dropDraft() { if (this.dMesh) { this.dMesh.removeFromParent(); this.dMesh.geometry.dispose(); this.dMesh.material.dispose(); this.dMesh = null; } if (this.dId) { dropGeometry(this.dId); delete MODELS[this.dId]; this.dId = null; } },
  dact(a, v) {
    const d = this.draft, K = d && KINDS[d.kind], PL = ['orange', 'white', 'teal', 'galaxy', 'red', 'ocean', 'macaw', 'sprinkle'];
    if (a === 'dcol') { const i = +v; d.cols[i] = PL[(PL.indexOf(d.cols[i]) + 1) % PL.length]; } if (a === 'drand') { K.P.forEach(p => { d.p[p.id] = +(p.a + round(random() * (p.b - p.a) / p.s) * p.s).toFixed(2); }); }
    if (a === 'dcol' || a === 'drand') { const b = document.querySelector('#panel .body'), s = b.scrollTop; this.designPanel(); document.querySelector('#panel .body').scrollTop = s; return this.redraft(true); }
    this.dropDraft(); clearTimeout(this.dT); if (a === 'dsave') { const s = this.save; if (this.oldId) { s.designs = s.designs.filter(q => q.id !== this.oldId); for (const k of Object.keys(s.best)) if ([this.oldId, 'p_' + this.oldId].includes(k.split(':')[0])) delete s.best[k]; } d.id = 'u' + (s.dseq = (s.dseq || 0) + 1); d.s = 0; d.dl = 0; d.made = 0; d.ov = this.dA?.ov || 0; s.designs.push(d); register(d.id, d); this.store(); this.snd.play('set'); } this.draft = null; this.board('models');
  },
  publish(id, t) {
    const d = this.save.designs.find(q => q.id === id); if (!t) return this.modal(`<h2>Publish ${esc(d.name)}</h2><p>Pick the license. You can still print and sell your own design whatever you choose.</p><div class="opts">${Object.entries(TERMS).map(([k, q]) => `<button data-a="pub2" data-v="${id}|${k}"><b>${q[0]}</b><br>${q[1]}</button>`).join('')}</div><button data-a="close">Not yet</button>`);
    d.pub = t; d.age = 0; $('modal').hidden = true; this.snd.play('done'); this.addRep(4); this.store(); this.toast(`${d.name} is live on Thingamabobs.`, 4); this.board('models');
  },
  // everything that happens in the background while you ship a print
  trade(j, g) {
    const s = this.save, out = [], d0 = s.designs.find(d => d.id === j.model), up = this.upOf(j.model); if (d0) d0.s = max(d0.s || 0, g.tot); if (up) { up.s = max(up.s || 0, g.tot); up.g = +(this.R.grams / (this.R.copies || 1)).toFixed(1); }
    if (j.stock) { if (g.stars >= 3) { const one = this.R.grams / (this.R.copies || 1), own = this.ownRoll(), more = own ? min(4, Math.floor(this.left(this.fsel.id) / one)) : 4; if (own) this.use(this.fsel.id, one * more); else s.money -= min(s.money, max(1, round(one * .5))); const q = s.stock[j.model] || { n: 0 }; s.stock[j.model] = { n: q.n + more + (this.R.copies || 1), bad: j.bad ? 1 : 0 }; { const N = more + (this.R.copies || 1); out.push(`${N} cop${N > 1 ? 'ies are' : 'y is'} on your stall at $${this.priceOf(j.model)} each.${own && more ? ` The extra ${more} used ${round(one * more)} g.` : ''}${more < 4 ? ' The roll ran out before the batch was done.' : ''}`); }; } else out.push('Not good enough to sell. No copies listed.'); }
    const spare = j.stock || j.klip || j.crisp ? 0 : (this.R.copies || 1) - (j.need?.copies || 1); if (spare > 0 && g.stars >= 3) { const k = j.model, L = LIB[k], ok = MODELS[k] && !j.gen && !j.part && !j.ds && (d0 || up || L && this.mayS(k)); if (ok) { const q = s.stock[k] || { n: 0 }; s.stock[k] = { ...q, n: q.n + spare }; out.push(`${spare} spare${spare > 1 ? 's' : ''} went on your stall at $${this.priceOf(k)} each.`); } else out.push(`${spare} spare${spare > 1 ? 's' : ''} for the shelf. ${j.gen || j.part || j.ds ? 'Nobody else needs one.' : 'You need a license to sell them.'}`); }
    for (const [k, q] of Object.entries(s.stock)) { if (!(q.n > 0) || !MODELS[k] || j.stock && k === j.model) continue; if (q.bad && random() < .6) { delete s.stock[k]; s.rep = max(0, s.rep - 12); out.push(`<span class="warn">${LIB[k].by} found your listing of ${MODELS[k].name}. It was taken down. −12 reputation.</span>`); continue; } const n = min(q.n, 1 + (random() < .55) + (s.rep > 80)), $$ = n * this.priceOf(k); q.n -= n; s.money += $$; out.push(`Your stall sold ${n} × ${esc(MODELS[k].name)}, $${$$}.`); }
    for (const d of s.designs) {
      if (!d.pub) continue; d.age = (d.age || 0) + 1; const T = TERMS[d.pub], ease = d.sup ? .45 : 1; if (d.feat === 2 && d.age > d.featAt + 2) d.feat = 1;
      if (!d.feat && d.s >= 80 && !d.sup && !s.designs.some(q => q.feat === 2) && d.age >= 2) { d.feat = 2; d.featAt = d.age; s.rep += 10; out.unshift(`<b class="good">${esc(d.name)} is featured on the Thingamabobs front page. +10 reputation.</b>`); }
      const n = max(1, round((14 + s.rep * .5) * (d.s / 80) ** 2 * ease * T[2] * (d.feat === 2 ? 5 : 1) * max(.25, 1 - d.age * .05) * (.7 + random() * .6))), $$ = round(n * T[3]); d.dl += n; d.made += $$; s.money += $$; if (d.dl > 400 && !d.big) { d.big = 1; s.rep += 5; } out.push(`${esc(d.name)}: ${n} new download${n > 1 ? 's' : ''}${$$ ? `, $${$$}` : ''}. ${random() < .5 ? `“${pick(TAGS)}”` : ''}`);
    }
    return out.length ? `<div class="news">${out.slice(0, 5).map(t => `<p>${t}</p>`).join('')}</div>` : '';
  },
  fanJob() { const d = this.save.designs.filter(q => q.pub); if (!d.length || this.save.n % 2) return []; const q = d[(this.save.n >> 1) % d.length], m = !!MODELS[q.id].col && this.tools() > 1; return [{ id: 'fan-' + q.id + this.save.n, model: q.id, multi: m ? 1 : 0, fil: q.cols[0], who: 'Someone from your page', text: `${this.save.name ? 'Hi ' + this.save.name + '. ' : ''}I found your ${q.name} on Thingamabobs, but I do not own a printer. Would you make me one?`, pay: m ? 58 : 36, wants: { surface: 4, clean: 3, first: 2 }, mins: 240, tip: 'Your own design, printed by the person who drew it.' }]; },
};
