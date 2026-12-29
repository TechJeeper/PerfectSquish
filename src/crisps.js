// MakerCrisps: poker-chip sized calling cards you print, put out at a fest and swap. A parody of K2_Kevin's MakerChips,
// so they keep the real size: 40 mm across and just over 3 mm thick.
import * as THREE from 'three';
import { MODELS } from './models.js';
import { finishedPrint, dropGeometry } from './props.js';
import { material, Kit, hookNormalMatrix } from './core.js';
import { canvasTex } from './textures.js';
import { rbox } from './printer.js';
import { special } from './data.js';

const { PI, sin, cos, min, max, abs, hypot, round, sqrt, ceil, atan2, random } = Math, $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mix = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- the printed crisp: a disc, and everything above 2.4 mm in the second color ---------------------------
const RAD = 20, T0 = 2.4, TOP = 3.2, K = 9, FW = 27, FH = 17, field = {};
function letters(t) { // distance to the outline of the letters, in mm, on a grid
  if (field[t]) return field[t]; const w = FW * K, h = FH * K, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), f = n => { x.font = `700 ${n}px "Barlow Condensed"`; }; f(100);
  const m = x.measureText(t), tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, k = min(23.5 * K / wide, 12.5 * K / tall); f(100 * k); x.fillText(t, w / 2 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2 * k, h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 * k);
  const D = x.getImageData(0, 0, w, h).data, B = new Uint8Array(w * h), O = new Float32Array(w * h), M = K + 1; for (let i = 0; i < B.length; i++) B[i] = D[i * 4 + 3] > 127;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = B[j * w + i]; let s = M * M; for (let b = max(0, j - M); b <= min(h - 1, j + M); b++) { const dy = (b - j) ** 2; if (dy >= s) continue; for (let a = max(0, i - M); a <= min(w - 1, i + M); a++) if (B[b * w + a] !== v) { const e = dy + (a - i) ** 2; if (e < s) s = e; } } O[j * w + i] = (v ? -1 : 1) * (sqrt(s) - .5) / K; }
  return field[t] = (X, Y) => { const i = (X + FW / 2) * K, j = (FH / 2 - Y) * K; if (i < 1 || j < 1 || i > w - 2 || j > h - 2) return 1; const a = i | 0, b = j | 0, u = i - a, v = j - b, p = b * w + a; return (O[p] * (1 - u) + O[p + 1] * u) * (1 - v) + (O[p + w] * (1 - u) + O[p + w + 1] * u) * v; };
}
function build(t) {
  const L = letters(t), Q = PI / 4;
  return (x, y, z) => { const r = hypot(x, y); let d = max(r - RAD, z - T0); if (z > T0 - 1 && r < RAD + 1) { const a = atan2(y, x), o = (a - round(a / Q) * Q) * r, rim = max(abs(r - 17.9) - 1.5, abs(o) - 4.3); d = min(d, max(min(rim, L(x, y)), z - TOP, T0 - .6 - z)); } return max(d, -z); };
}
MODELS.crisp = { name: 'MakerCrisps', f: (x, y, z) => max(hypot(x, y) - RAD, z - TOP, -z), col: (x, y, z) => z > T0 + .02 ? 1 : 0, colours: ['teal', 'orange'], swapAt: [[T0, 'the letters']], b: [-RAD, RAD, -RAD, RAD, TOP], infill: 40, part: 1 };

// ---- the crisps other makers bring. w: 0 swaps for any crisp, 1 wants a special one, 2 is rare ------------
const P = (x, d, f, o) => { const p = new Path2D(d); if (f) { x.fillStyle = f; x.fill(p); } if (o) { x.lineWidth = o[1]; x.strokeStyle = o[0]; x.lineCap = x.lineJoin = 'round'; x.stroke(p); } };
const O = (x, X, Y, r, f, b = r) => { x.beginPath(); x.ellipse(X, Y, r, b, 0, 0, PI * 2); x.fillStyle = f; x.fill(); };
const W = (x, s, Y, n, f) => { x.font = `700 ${n}px "Barlow Condensed"`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = f; x.fillText(s, 0, Y); };
export const CRISPS = [
  { id: 'k2', by: 'K2_Heaven', c: '#23282c', i: '#ff7a2b', say: 'Exactly 40 millimeters. I checked. Twice.', d(x, i, c) { P(x, 'M0-58 50-29V29L0 58-50 29V-29Z', i); O(x, 0, 0, 15, c); for (let k = 0; k < 3; k++) { x.save(); x.rotate(k * PI * 2 / 3); O(x, 0, 36, 10, c); x.fillStyle = c; x.fillRect(-4, 36, 8, 26); x.restore(); } } },
  { id: 'verrari', by: 'Verrari3d', c: '#c2281f', i: '#f3efe6', say: 'It has its own drawer. Naturally.', d(x, i, c) { P(x, 'M-46-50H46V50H-46Z', i); for (const y of [-42, -13, 16]) { x.fillStyle = c; x.fillRect(-38, y, 76, 25); x.fillStyle = i; x.fillRect(-14, y + 9, 28, 7); } } },
  { id: 'hamster', by: 'ZombieHamster', c: '#5a2f6e', i: '#a5dd4a', say: 'He only bites on Tuesdays.', d(x, i, c) { O(x, -34, -36, 17, i); O(x, 34, -36, 17, i); O(x, -34, -36, 8, c); O(x, 34, -36, 8, c); O(x, 0, 4, 52, i, 47); O(x, -19, -8, 13, '#f6f3ea'); O(x, 21, -8, 9, '#f6f3ea'); O(x, -17, -7, 5, c); O(x, 21, -7, 4, c); O(x, 0, 11, 6, c, 4); P(x, 'M-20 26 -10 22 0 27 10 22 20 26', 0, [c, 5]); P(x, 'M-6 27V37H6V27Z', '#f6f3ea'); P(x, 'M22-36 38-22M27-24 34-34', 0, [c, 4]); } },
  { id: 'karen', by: 'KarenWowDesigns', c: '#e2568a', i: '#ffd23d', say: 'Quack. Sorry, that is the duck.', d(x, i, c) { O(x, 0, 12, 40, i, 38); P(x, 'M-42-6C-42-62 42-62 42-6Z', '#c2281f'); x.fillStyle = '#f6f3ea'; x.beginPath(); x.roundRect(-47, -13, 94, 15, 7); x.fill(); O(x, 0, -52, 11, '#f6f3ea'); O(x, -16, 14, 6, '#22262a'); O(x, 16, 14, 6, '#22262a'); O(x, 0, 29, 20, '#f07a1c', 9); P(x, 'M-17 30Q0 35 17 30', 0, ['#a84c0a', 3]); } },
  { id: 'stubble', by: 'StubblePrinter', c: '#e9e4d8', i: '#54331f', say: 'Shaken by ringing, not stirred.', w: 1, d(x, i) { P(x, 'M-46-34C-44 34-22 58 0 58S44 34 46-34C38-10 24-8 14-8 6-8 2-12 0-12S-6-8-14-8C-24-8-38-10-46-34Z', i); P(x, 'M-15 10Q0 18 15 10', 0, ['#e9e4d8', 6]); for (const [a, b] of [[-26, -22], [-12, -26], [2, -27], [16, -25], [28, -21], [-18, -38], [-3, -40], [13, -38]]) O(x, a, b, 3, i); } },
  { id: 'bot', by: 'Built_under_Bot', c: '#0f7f78', i: '#f3efe6', say: 'Fourteen pieces. This one is just the one.', d(x, i, c) { P(x, 'M-6 6C-6-12 22-10 22 10 22 38-34 40-38 4-42-40 18-58 44-30', 0, [i, 17]); for (let k = 0; k < 9; k++) { const a = -.1 + k * .55; O(x, -8 + cos(a) * 32, 6 + sin(a) * 30, 2.6, c); } P(x, 'M30-46 60-34 52-14 36-16Z', i); O(x, 47, -31, 4, c); P(x, 'M34-44 28-60 42-48Z', i); } },
  { id: 'wreck', by: 'Wreckemdude', c: '#1d5fa8', i: '#f3efe6', say: 'It has been upside down in a creek.', d(x, i, c) { P(x, 'M-52-26Q-50-40-38-40H38Q50-40 52-26L48 20H-48Z', i); O(x, -36, -16, 12, c); O(x, 36, -16, 12, c); O(x, -36, -16, 6, '#ffd23d'); O(x, 36, -16, 6, '#ffd23d'); for (let k = -2; k < 3; k++) { x.fillStyle = c; x.beginPath(); x.roundRect(k * 9 - 3, -30, 6, 34, 3); x.fill(); } P(x, 'M-58 26H58V40H-58Z', i); P(x, 'M-56 42H-34V58H-56ZM34 42H56V58H34Z', '#17191b'); } },
  { id: 'wrek', by: 'Wrekster', c: '#3f5f36', i: '#e8d8b4', say: 'The antlers snapped twice. Third time, brim.', w: 1, d(x, i, c) { P(x, 'M-20-34C-34-44-36-52-34-64M-30-48-46-54M20-34C34-44 36-52 34-64M30-48 46-54', 0, [i, 7]); P(x, 'M0-50C34-46 42-8 38 30L-38 30C-42-8-34-46 0-50Z', '#7d4a26'); O(x, 0, -8, 23, i, 25); P(x, 'M-24-2C-22 40-8 58 0 62 8 58 22 40 24-2 12 8-12 8-24-2Z', '#f6f3ea'); O(x, -9, -12, 3.6, '#22262a'); O(x, 9, -12, 3.6, '#22262a'); O(x, 0, -3, 5, '#c98d62'); void c; } },
  { id: 'cool', by: 'CoolMakes', c: '#8fd0ee', i: '#ffffff', say: 'From Cal, Jose and Tim. Keep refrigerated.', d(x, i) { P(x, 'M-52-14C-40-8-34-4-26-4-10-6 2-22 10-40 18-54 36-52 38-36 42-8 40 34 2 36-30 38-50 16-52-14Z', i); P(x, 'M12-44Q10-58 18-54 22-66 28-55 36-62 35-48Z', '#d8372b'); P(x, 'M38-38 52-32 38-28Z', '#f0a01c'); O(x, 28, -38, 3.6, '#22262a'); P(x, 'M-24 8Q-6 26 12 8', 0, ['#8fc4de', 5]); P(x, 'M-8 36V54M12 36V54M-14 55H-2M6 55H18', 0, ['#f0a01c', 5]); P(x, 'M-46-10V6L-40-6M-14 34V46L-8 34', '#5fb4dc'); } },
  { id: 'zz', by: 'Zed-n-Zee', c: '#f2a01e', i: '#1d2023', say: 'Say it however you like. We argue about it anyway.', w: 1, d(x, i) { P(x, 'M-54-30H-6V-16L-34 16H-6V30H-54V16L-26-16H-54Z', i); P(x, 'M6-30H54V-16L26 16H54V30H6V16L34-16H6Z', '#f6f3ea'); P(x, 'M-46 46H46', 0, [i, 6]); P(x, 'M-46-46H46', 0, ['#f6f3ea', 6]); } },
  { id: 'sam', by: 'UnrealSam', c: '#7c1420', i: '#f0c14a', say: 'LADIES AND GENTLEMEN, A CRISP.', w: 2, d(x, i) { x.save(); x.rotate(.6); P(x, 'M-34-52H34V-18H-34Z', i); P(x, 'M-44-46H-34V-24H-44ZM34-46H44V-24H34Z', '#f6f3ea'); P(x, 'M-7-18H7V58H-7Z', '#f6f3ea'); x.restore(); P(x, 'M-52 14-40 20M-46 34-34 32M30 48 38 58M48 26 58 32', 0, [i, 5]); } },
  { id: 'tj', by: 'TechJeeper', c: '#15181a', i: '#e9b94a', say: 'So you found me. How is the squish?', w: 2, d(x, i) { P(x, 'M-24-56H24V-34H15L5-14H-5L-15-34H-24Z', i); P(x, 'M-52-6H52', 0, ['#ff7a2b', 11]); x.letterSpacing = '4px'; W(x, 'TJ', 31, 56, '#f6f3ea'); x.letterSpacing = '0px'; } },
];
function face(x, q) { // one crisp drawn at -100..100, the way it would print: a base color with raised blocks and a picture
  O(x, 0, 0, 98, q.c); for (let k = 0; k < 8; k++) { x.save(); x.rotate(k * PI / 4); for (const [o, f] of [[2.2, 'rgba(0,0,0,.28)'], [0, q.i]]) { x.beginPath(); x.arc(0, 0, 95, -.24, .24); x.arc(0, 0, 80, .24, -.24, true); x.closePath(); x.save(); x.rotate(-k * PI / 4); x.restore(); x.translate(o, o); x.fillStyle = f; x.fill(); x.translate(-o, -o); } x.restore(); }
  x.lineWidth = 2; x.strokeStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.arc(0, 0, 76, 0, PI * 2); x.stroke(); if (q.w === 2) { x.lineWidth = 4; x.strokeStyle = q.i; x.beginPath(); x.arc(0, 0, 74, 0, PI * 2); x.stroke(); }
  x.save(); x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowOffsetX = x.shadowOffsetY = 2; x.shadowBlur = 2; q.d(x, q.i, q.c); x.restore();
}
const pics = {}, pic = q => { if (pics[q.id]) return pics[q.id]; const c = document.createElement('canvas'); c.width = c.height = 176; const x = c.getContext('2d'); x.translate(88, 88); x.scale(.88, .88); face(x, q); return pics[q.id] = c.toDataURL(); };

const FANS = [ // whoever came over for the bowl
  { who: 'Someone with a very full crisp case', q: 'Mine have to fit in here. How big are yours?', o: [['40 mm across and about 3 thick, like a poker chip', 3], ['Big. People remember big', 1], ['I never measured', 0]] },
  { who: 'Kid with one hand in your bowl', q: 'How did you make two colors? Do you have two nozzles?', o: [['One is enough. Change color at one layer, and everything above it is the new one', 3], ['You need four nozzles for that', 1], ['A steady hand and a marker', 0]] },
  { who: 'Somebody holding your crisp up to the light', q: 'These letters are so sharp. Which way up did you print it?', o: [['Letters up, so they go on last and nothing squashes them', 3], ['Letters down, on supports', 1], ['However it lands', 0]] },
];
const WANT = ['Swaps for any crisp.', 'Wants a special one: two colors, glitter, silk or glow.', 'Rare. Wants a special one that scored 85 or better.'];
const fits = (b, w) => b.n > 0 && (!w || b.sp) && (w < 2 || b.s >= 85);

export const Crisps = {
  // save.crisp: t the letters, b batches in the bowl { c: filaments, n, sp: special, s: score }, c crisps collected
  crS() { return this.save.crisp ||= { b: [], c: [] }; },
  crN(w = 0) { return (this.save.crisp?.b || []).reduce((a, b) => a + (fits(b, w) ? b.n : 0), 0); },
  crText() {
    const t = this.save.crisp?.t; if (t) return t; const n = (this.save.name || '').trim(), up = n.replace(/[^\p{Lu}]/gu, ''), w = n.split(/[\s_.-]+/).filter(Boolean), a = w.length > 1 ? w.map(q => q[0]).join('') : up.length > 1 && up.length < 4 ? up : n.length < 5 ? n : n.slice(0, 3);
    return a.toUpperCase().replace(/[^\p{L}\p{N}]/gu, '').slice(0, 4) || 'PS';
  },
  crMake() { const t = this.crText(); if (this.crT === t) return; this.crT = t; MODELS.crisp.f = build(t); dropGeometry('crisp'); this.crK = this.crCK = ''; },
  crFils(b) { return b.c.map(i => this.fil(i)); },
  crTake(w) { const b = this.crS().b.filter(q => fits(q, w)).sort((a, b) => a.sp - b.sp || a.s - b.s)[0]; if (!b) return null; b.n--; this.save.crisp.b = this.save.crisp.b.filter(q => q.n > 0); this.store(); return b; },
  // ---- in Models
  crLib() {
    this.crMake(); const s = this.save.crisp, n = this.crN(), sp = this.crN(1), last = s?.b?.at(-1), F = last ? this.crFils(last) : [this.fil(this.save.owned[0]), this.fil(this.save.owned[1] || 'white')], t = this.crText(), c = F[0].color, i = (F[1] || F[0]).color, me = pic({ id: ['me', t, c, i].join(), c, i, d: x => { x.font = '700 100px "Barlow Condensed"'; W(x, t, 6, min(78, 10200 / x.measureText(t).width), i); } });
    return `<h3 id="crispH">MakerCrisps</h3><div class="job crc" style="cursor:default"><img alt="" src="${me}"><h3>${n ? `${n} in your bowl` : 'Your own calling card'}</h3><span>By K2_Heaven. The size of a poker chip, with your letters on it. Take some to a fest: the bowl brings one more visitor to your table, and other makers swap theirs for yours.${n ? ` ${sp ? `${sp === n ? 'All' : sp} of them special.` : 'None of them special yet. Two colors, glitter, silk or glow get the best swaps.'}` : ''}</span><div class="prow"><button data-a="crisp">Print a plate</button><button data-a="crname">Letters: ${esc(this.crText())}</button><button data-a="crcase">Collection, ${s?.c.length || 0} of ${CRISPS.length}</button></div></div>`;
  },
  crPrint() { this.crMake(); this.ownJob('crisp', { crisp: 1, many: 6, wants: { surface: 4, first: 3, clean: 2 }, tip: 'Handouts for the next fest. Add a color change at the letters for two colors, or use glitter, silk or glow. Those get the best swaps.' }); },
  crName() { this.modal(`<h2>Letters on your crisps</h2><p>Up to four. Crisps already in the bowl get the new letters too.</p><input id="crI" maxlength="4" value="${esc(this.crText())}" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Letters"><div class="foot" style="padding:0;border:0"><button data-a="close">Cancel</button><button class="go" data-a="crnameok">Use these</button></div>`); $('crI').addEventListener('keydown', e => { if (e.key === 'Enter') this.act('crnameok'); }); if (!('ontouchstart' in window)) $('crI').select(); },
  crNameOk() { const t = $('crI').value.toUpperCase().replace(/[^\p{L}\p{N}&!?+]/gu, '').slice(0, 4); this.crS().t = t; if (!t) delete this.save.crisp.t; this.store(); $('modal').hidden = true; this.crMake(); this.crBench(); const y = document.querySelector('#panel .body').scrollTop; this.board('models'); document.querySelector('#panel .body').scrollTop = y; },
  crCase() {
    const C = this.save.crisp?.c || []; this.modal(`<h2>${C.length === CRISPS.length ? 'The full set' : 'Crisp collection'}</h2><p>${C.length === CRISPS.length ? 'All twelve. People come to your table just to see the case.' : C.length ? `${C.length} of ${CRISPS.length}. The case hangs under the shelf.` : 'Swap crisps at a fest to start a collection. Bring your own to give away.'}</p><div class="crg">${CRISPS.map(q => { const on = C.includes(q.id); return `<div class="${on ? '' : 'no'}">${on ? `<img alt="" src="${pic(q)}">` : `<i>${q.w === 2 ? 'Rare' : '?'}</i>`}<span>${q.by.replace(/([a-z])([A-Z])|(m)(?=dude)/g, (m, a, b) => a ? a + '<wbr>' + b : m + '<wbr>')}</span></div>`; }).join('')}</div><button class="go" data-a="close">Done</button>`);
  },
  crShip(j, g) {
    if (!j.crisp) return ''; if (g.stars < 2) return '<div class="news"><p>Too rough to hand out. These go in the scrap box.</p></div>';
    const s = this.crS(), n = this.R.copies || 1, c = this.csel ? [...this.csel].slice(0, 2) : [...new Set([this.fsel.id, ...(this.R.sw ? this.cfg.sw.map(q => q.f) : [])])].slice(0, 2), sp = c.length > 1 || c.some(i => special(this.fil(i))) ? 1 : 0, old = s.b.find(b => b.c.join() === c.join()); if (old) { old.s = round((old.s * old.n + g.tot * n) / (old.n + n)); old.n += n; s.b.push(s.b.splice(s.b.indexOf(old), 1)[0]); } else s.b.push({ c, n, sp, s: g.tot });
    this.crBench(); const N = this.crN(); return `<div class="news"><p><b>${n > 1 ? `${n} crisps` : 'One crisp'} in the bowl${N > n ? `, ${N} in all` : ''}.</b> ${sp ? g.tot >= 85 ? 'Special and well printed, so even the rare ones will swap.' : 'Special ones, so more makers will swap. The rare ones want 85 or better.' : 'Any maker likes a crisp, but two colors, glitter, silk or glow get better swaps.'} Take them to a fest.</p></div>`;
  },
  // ---- the bowl: up to fourteen crisps in rings of three, and one leaning on the front to show the letters
  crBowl() {
    this.crMake(); const g = new THREE.Group(), k = new Kit(); k.add(new THREE.LatheGeometry([[0, 0], [43, 0], [46, 2], [60, 25], [60.5, 27], [58.5, 27], [56.5, 25.5], [46.5, 7], [45, 3.2], [0, 3]].map(p => new THREE.Vector2(...p)), 64), 'b', 0, 0, 0); k.build({ b: material({ color: 0x2c3238, roughness: .5, layers: .2 }) }, g);
    const B = this.crS().b.filter(b => b.n > 0).slice(-3), kind = B.map(b => { const F = this.crFils(b); return finishedPrint('crisp', F.length > 1 ? F : F[0], .6); }), N = this.crN(), pickK = []; B.forEach((b, i) => { for (let q = 0; q < b.n; q++) pickK.push(i); }); const n = min(14, max(0, N - 1)), put = i => { const m = kind[i], q = new THREE.Mesh(m.geometry, m.material); q.castShadow = q.receiveShadow = true; hookNormalMatrix(q); g.add(q); return q; };
    for (let i = 0; i < n; i++) { const L = i / 3 | 0, a = L * .62 + i % 3 * PI * 2 / 3, last = n - (L * 3) < 3, m = put(pickK[(i * 7 + 1) % pickK.length]), r = last && n % 3 === 1 ? 0 : 23.3; m.position.set(cos(a) * r, 3.4 + L * 3.3, sin(a) * r); m.rotation.y = i * 1.9; }
    if (kind.length) { const h = new THREE.Group(), m = put(kind.length - 1); m.position.set(0, 0, 0); h.add(m); m.position.y = -1.6; h.rotation.x = 1.08; h.position.set(0, 19.2, 64); g.add(h); } return g;
  },
  crBench() {
    const s = this.save.crisp, k = JSON.stringify([s?.b, this.crText()]); if (this.crK !== k) { this.crK = k; this.crG?.removeFromParent(); this.crG = null; if (this.crN()) { const g = this.crG = this.crBowl(); g.position.set(...(this.crAt || [350, 3, 40])); g.rotation.y = -.25; this.st.scene.add(g); } }
    const C = JSON.stringify(s?.c || []); if (this.crCK === C) return; this.crCK = C; this.caseG?.removeFromParent(); this.caseG = null; if (!s?.c?.length) return; const g = this.caseG = new THREE.Group(), kit = new Kit(), w = 198, h = 152, M = { wood: material({ color: 0x4a2c1d, roughness: .55 }), felt: material({ color: 0x1b2a33, roughness: .95 }) };
    kit.add(rbox(w, h, 6, 1), 'felt', 0, 0, 0); for (const q of [-1, 1]) { kit.add(rbox(9, h + 9, 16, 1.5), 'wood', q * w / 2, 0, 3); kit.add(rbox(w - 8, 9, 16, 1.5), 'wood', 0, q * h / 2, 3); }
    const X = i => (i % 4 - 1.5) * 45.5, Y = i => (1 - (i / 4 | 0)) * 46, t = canvasTex(1024, 768, x => { CRISPS.forEach((q, i) => { x.save(); x.translate(128 + i % 4 * 256, 128 + (i / 4 | 0) * 256); x.fillStyle = q.c; x.fillRect(-128, -128, 256, 256); x.scale(1.27, 1.27); face(x, q); x.restore(); }); }), F = new THREE.MeshStandardMaterial({ map: t, roughness: .55 });
    CRISPS.forEach((q, i) => { if (!s.c.includes(q.id)) { const e = new THREE.RingGeometry(18.6, 19.8, 40); kit.add(e, 'wood', X(i), Y(i), 3.2); return; } kit.add(new THREE.CylinderGeometry(20, 20, 3.2, 48), M[q.c] ? q.c : (M[q.c] = material({ color: q.c, roughness: .55 }), q.c), X(i), Y(i), 4.6, PI / 2); const c = new THREE.CircleGeometry(19.8, 48), u = c.attributes.uv; for (let j = 0; j < u.count; j++) u.setXY(j, (i % 4 + .5 + (u.getX(j) - .5) * .985) / 4, 1 - ((i / 4 | 0) + .5 - (u.getY(j) - .5) * .985) / 3); const m = new THREE.Mesh(c, F); m.position.set(X(i), Y(i), 6.3); m.receiveShadow = true; g.add(m); });
    kit.build(M, g); g.position.set(495, 206, -316); this.st.scene.add(g);
  },
  // ---- at a fest
  crFest() { const n = this.crN(); return n ? `<p class="good">Your crisp bowl is out with ${n} in it. It brings a fourth visitor, and only your best three answers count.</p>` : '<p>No crisps to hand out this time. You can print some under Models. They bring one more visitor to your table.</p>'; },
  crFan() { return FANS[random() * FANS.length | 0]; },
  crSwap(id) { // three makers with something you do not have yet
    const F = this.fp, s = this.crS(), f = ['f1', 'f4', 'f2', 'f5', 'f3'].indexOf(this.ff.id); F.crL ??= 2; if (id && F.crL > 0) { const q = CRISPS.find(o => o.id === id), b = this.crTake(q.w || 0); if (b) { F.crL--; s.c.push(id); this.addRep(q.w === 2 ? 3 : 1); this.store(); this.snd.play('set'); F.crNote = `<p class="good">${q.by}: “${q.say}”</p>`; } }
    if (!F.of) { const left = CRISPS.filter(q => !s.c.includes(q.id)), easy = mix(left.filter(q => !q.w)), odd = mix(left.filter(q => q.w === 1)), rare = mix(left.filter(q => q.w === 2)); F.of = [...(f > 1 || left.length < 5 ? rare.splice(0, 1) : []), ...odd.splice(0, 1)]; F.of = [...easy.slice(0, 3 - F.of.length), ...F.of]; for (const q of [...easy, ...odd, ...rare]) if (F.of.length < 3 && !F.of.includes(q)) F.of.push(q); }
    if (!F.of.length || !id && !this.crN()) return false; this.festPrints(); this.rig.go(this.crView()); const n = this.crN(), got = q => s.c.includes(q.id);
    this.panel(`${id ? F.crNote : F.note || ''}<h2>Crisp swap</h2><p>${!F.crL ? 'Two swaps, and the hall is filling up.' : n ? `${F.crL > 1 ? 'Makers stop at your bowl. You have time for two swaps' : 'Time for one more swap'}, and ${n} crisp${n > 1 ? 's' : ''} left${this.crN(1) ? `, ${this.crN(1) === n ? n > 1 ? 'all special' : 'a special one' : this.crN(1) + ' special'}` : ''}.` : 'Your bowl is empty.'} Your collection has ${s.c.length} of ${CRISPS.length}.</p>${F.of.map(q => `<div class="job crw ${got(q) ? 'sel' : ''}" style="cursor:default"><img alt="" src="${pic(q)}"><h3>${q.by}</h3><span>${got(q) ? 'Yours. It goes in the case at home.' : WANT[q.w || 0]}</span>${got(q) || !F.crL ? '' : `<div class="prow"><button data-a="crswap" data-v="${q.id}" ${this.crN(q.w || 0) ? '' : 'disabled'}>${this.crN(q.w || 0) ? 'Swap' : n ? 'You have none like that' : 'None left'}</button></div>`}</div>`).join('')}`, '<button class="go" data-a="crdone">Carry on</button>', 'tall'); return true;
  },
  crDone() { this.fp.note = ''; this.festBooth(); },
  crView() { return { x: 60, y: 60, z: 240, d: 560, a: -.2, p: .5 }; },
};
