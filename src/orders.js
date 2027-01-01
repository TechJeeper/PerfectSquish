// The order book: the hand-written jobs first, then regulars who come back with a twist.
// Everything is seeded from the number of orders shipped, so the board stays put until one goes out.
import { JOBS, MACHINES, hardOnly } from './data.js';
import { MODELS } from './models.js';
import { register, LIB } from './studio.js';
const { round, max, min, abs } = Math;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return (s >>> 8) / 16777216; };
// default print time in minutes and weight in grams on the Kestrel i3, measured with the slicer
export const BASE = { cube: [11, 3.2], tug: [27, 7], hook: [14, 3.3], vase: [37, 10], toadstool: [39, 8], gear: [54, 12], gyroid: [40, 8], rocket: [26, 6], fisher: [48, 6], dragon: [40, 9], pod: [91, 28.5], heep: [61, 15.9], wacky: [91, 25], vase7: [35, 10], rigid: [90, 26], toasty: [32, 10], peony: [65, 8.4], druid: [38, 10.8], phone: [47, 14.8] };
const WHO = ['Imani, school makerspace', 'Tomas, model harbor', 'Bea, corner café', 'Noor, florist', 'Pip, puppet theater', 'Ruth, clock repair', 'Leo, math teacher', 'Ada, age nine', 'Wren, river trust', 'Gus, community garden', 'Marit, night bus driver', 'Oskar, chess club', 'Fern, vet', 'Dev, quiz host', 'Sister Agnes, bell ringer', 'Yusuf, bike workshop', 'Hattie, retired welder', 'Kofi, radio station', 'Lena, escape room', 'Bram, cheese stall'];
const lc = s => /^([A-Z]{2}|Rope|Rigid|Wacky|Vase 0|Toasty|Mini D)/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
// k: kind, from: reputation at which it starts turning up, m: models, x: pay factor, t: words, n: the hard requirement
const TWIST = [
  { k: 'mat', from: 25, m: ['hook', 'gear', 'tug', 'vase', 'vase7', 'rigid', 'phone'], x: 1.4, n: { mat: 'PETG' }, t: m => `The PLA ${m} drooped on a sunny windowsill. Same again in PETG, please.` },
  { k: 'fine', from: 15, m: ['tug', 'vase', 'vase7', 'rocket', 'toadstool', 'fisher', 'dragon', 'heep', 'toasty', 'druid'], x: 1.4, n: { lh: .16 }, t: m => `This ${m} goes in a lit display case. 0.16 mm layers or finer.` },
  { k: 'tiny', from: 35, m: ['fisher', 'dragon', 'druid', 'rocket', 'toasty', 'cube', 'tug'], x: 1.9, n: { dia: .2 }, t: m => `This ${m} goes under a magnifying glass at the miniatures club. 0.2 mm nozzle, please.` },
  { k: 'fat', from: 25, m: ['vase', 'vase7', 'gear', 'hook', 'wacky'], x: 1.4, n: { dia: .6 }, t: m => `A ${m} with big, chunky lines you can see from across the room. 0.6 mm nozzle or bigger.` },
  { k: 'rush', from: 0, m: ['cube', 'hook', 'tug', 'rocket', 'gear'], x: 1.35, rush: .74, t: m => `I need a ${m} before the shop shuts. Fast beats pretty.` },
  { k: 'strong', from: 0, m: ['hook', 'gear', 'cube'], x: 1.25, n: { walls: 3 }, t: m => `Somebody will drop this ${m}. Three walls at least.` },
  { k: 'batch', from: 5, m: ['cube', 'hook', 'rocket', 'tug'], x: 2.3, n: { copies: 3 }, t: m => `Three of the ${m}, all alike. Same plate, same day, please. They are raffle prizes.` },
  { k: 'cut', from: 20, m: ['cube', 'gear', 'hook'], x: 1.3, n: { pat: 'gyroid', inf: 15 }, t: m => `I am sawing this ${m} in half for class. Gyroid inside, please, 15% or more, so there is something to see.` },
  { k: 'cubic', from: 50, m: ['hook', 'gear'], x: 1.35, n: { pat: 'cubic', inf: 30 }, t: m => `This ${m} gets pulled in every direction. Cubic infill, 30% or more.` },
  { k: 'open', from: 20, m: ['gear', 'cube'], x: 1.3, n: { pat: 'gyroid', top: 0 }, t: m => `I want to see the gyroid inside this ${m}. No top layers, please. It is for my desk.` },
  { k: 'prop', from: 30, m: ['tug', 'rocket', 'toadstool'], x: 1.25, n: { pat: 'lightning' }, t: m => `The ${m} sits on a stage and nobody touches it. Lightning infill, no wasted plastic.` },
  { k: 'light', from: 40, m: ['rocket', 'tug', 'toadstool'], x: 1.4, light: .84, t: (m, g) => `It hangs from a balloon, so the ${m} cannot weigh more than ${g} g.` },
  { k: 'colour', from: 10, m: ['cube', 'hook', 'tug', 'gear', 'rocket', 'gyroid', 'dragon', 'heep', 'wacky', 'vase7', 'rigid', 'toasty', 'druid', 'phone'], x: 1.2, colour: 1, t: (m, g, c) => `A ${m}, and it has to be ${c}. Club rules.` },
  { k: 'pair', from: 60, m: ['gear', 'hook', 'cube'], x: 1.55, n: { score: 85 }, t: m => `It has to match a ${m} I already own. 85 points or better, or it goes back.` },
  { k: 'tpu', from: 30, m: ['toadstool', 'tug', 'gyroid', 'toasty', 'rocket', 'fisher'], x: 1.7, n: { mat: 'TPU' }, t: m => `A squishy ${m}, please. TPU, so it survives being dropped, sat on and thrown.` },
  { k: 'plate', from: 20, own: 'carbon', m: ['gear', 'hook', 'heep', 'dragon', 'cube'], x: 1.35, n: { plate: 'carbon' }, t: m => `A ${m} with that carbon fiber look on the flat side. It is not carbon fiber. It is the look.` },
  { k: 'plate', from: 20, own: 'holo', m: ['gear', 'hook', 'dragon', 'cube'], x: 1.4, n: { plate: 'holo' }, t: m => `A ${m} with a holographic bottom, please. I want people to turn it over and gasp.` },
  { k: 'asa', from: 110, m: ['hook', 'gear', 'cube', 'phone'], x: 1.9, n: { mat: 'ASA' }, t: m => `This ${m} lives on a dashboard in July. ASA, please.` },
  { k: 'abs', from: 90, m: ['gear', 'hook'], x: 1.8, n: { mat: 'ABS' }, t: m => `The last ${m} snapped, so this one has to be tough. ABS, please. It stays indoors.` },
];
const TAGS = [['BISCUIT', 'Fern, vet', 'A tag for a very large dog. He answers to BISCUIT, sometimes.'], ['QUIZ', 'Dev, quiz host', 'A sign for the table. QUIZ, big letters, no wobble.'], ['BELL 4', 'Sister Agnes, bell ringer', 'The rope labels fell off again. BELL 4 is the urgent one.'], ['EXIT?', 'Lena, escape room', 'A sign that says EXIT? and nothing more. It will drive them crazy.'], ['GOUDA', 'Bram, cheese stall', 'GOUDA, so people stop asking.'], ['ON AIR', 'Kofi, radio station', 'ON AIR, for the studio door. The last one was a napkin.'], ['PLOT 9', 'Gus, community garden', 'PLOT 9 needs a sign before the marrow show.'], ['N7', 'Marit, night bus driver', 'N7 for my dashboard. I like to know which bus I am in.'], ['CHECK', 'Oskar, chess club', 'CHECK. We take turns holding it up.'], ['SPARES', 'Yusuf, bike workshop', 'SPARES. Then maybe I will find them.']];
const POTS = [['Hattie, retired welder', 'A planter for a cactus I have kept alive since 1991. It deserves better than a mug.'], ['Noor, florist', 'A ribbed planter for the window. Matching the last one is not needed, good walls are.'], ['Gus, community garden', 'Prize for best seedling. A planter that looks like a prize.'], ['Marit, night bus driver', 'A small planter with a twist in it, for the driver’s canteen.']];
const PETS = [['Ada, age nine', 'A creature with horns. It guards my desk. Any color except boring.'], ['Dev, quiz host', 'A trophy for last place. It should look proud anyway.'], ['Lena, escape room', 'A small monster for the last room. Somebody will steal it, so make it nice.'], ['Leo, math teacher', 'The class voted for a mascot. The result was this. I am sorry.']];

export const Orders = {
  reg(n, i) { // one generated order, always the same one for the same shop
    const s = this.save, R = seeded(n * 7919 + i * 104729 + 17), rp = s.rep, pick = a => a[R() * a.length | 0], up = 1 + min(rp, 600) / 2400, id = `g${n}_${i}`, r = R();
    const own = s.owned.map(f => this.fil(f)).filter(f => f.mat === 'PLA' && (!hardOnly(f) || this.has('hard')));
    if (n > 3 && r < .34) { // things nobody has a file for: the player's own design tools make them
      const k = r < .15 ? 'tag' : r < .25 ? 'pot' : 'critter', S = k === 'tag' ? pick(TAGS) : k === 'pot' ? ['', ...pick(POTS)] : ['', ...pick(PETS)], rr = (a, b, st = 1) => +(a + Math.round(R() * (b - a) / st) * st).toFixed(2);
      const p = k === 'tag' ? { s: 12, t: 2.4, r: 4, up: 1.2 } : k === 'pot' ? { h: rr(40, 66), r: rr(14, 20), belly: rr(2, 9), lip: rr(0, 7), n: rr(5, 14), dep: rr(.6, 1.8, .2), tw: rr(-2, 2, .2) } : { h: rr(32, 46), fat: rr(.85, 1.15, .05), eyes: rr(1, 3), horn: rr(3, 8), arm: rr(.4, .9, .1), spike: rr(0, 5) };
      const multi = this.tools() > 1 && k !== 'pot'; if (!MODELS[id]) register(id, { kind: k, p, text: S[0], name: k === 'tag' ? `Sign, ${S[0]}` : k === 'pot' ? 'Planter' : 'Desk critter', cols: k === 'tag' ? ['ocean', 'white'] : [pick(['teal', 'red', 'ocean', 'macaw']), 'white', 'white', 'galaxy'] });
      const two = k === 'tag' && !multi && s.owned.map(f => this.fil(f)).filter(f => f.mat === 'PLA' || f.mat === 'Silk').length > 1 && R() < .65;
      return { id, gen: 1, model: id, multi: multi ? 1 : 0, fil: 'any', ...(two ? { need: { swap: p.t } } : {}), who: S[1], text: S[2] + (two ? ' Letters in a second color, please.' : ''), pay: round((k === 'tag' ? two ? 28 : 20 : k === 'pot' ? 36 : 34) * (multi ? 1.45 : 1) * up), wants: k === 'tag' ? { first: 4, surface: 4, clean: 1 } : k === 'pot' ? { surface: 5, first: 2, strength: 1 } : { surface: 4, clean: 3, first: 2 }, mins: multi ? 170 : k === 'tag' ? 45 : 110, tip: two ? 'One nozzle, two colors: add a color change where the letters start, and swap the roll when it pauses.' : k === 'tag' ? 'Flat and wide. The first layer is most of what they see.' : k === 'pot' ? 'Thin walls all the way up. Slow and steady.' : 'Eyes and horns are tiny. Give them time to cool.' };
    }
    if (this.tools() > 1 && r > .72 && n % 3 === 0) { const j = pick(JOBS.filter(q => q.multi)); return { ...j, id, pay: round(j.pay * (1.1 + .2 * R()) * up), who: j.who.split(',')[0] + ', repeat order', rep: 1 }; }
    const T = pick(TWIST.filter(t => t.from <= rp && (!t.own || s.plates?.includes(t.own)))), m = pick(T.m), J = JOBS.find(j => j.model === m && !j.multi) || JOBS.find(j => j.model === m), [min0, g0] = BASE[m], c = T.colour ? pick(own) : null, g = Math.ceil(g0 * (T.light || 1) * 2) / 2, name = lc(MODELS[m].name);
    return { id, rep: 1, model: m, fil: c ? c.id : 'any', who: m === 'phone' ? 'Josh' : pick(WHO), // the phone stand is always for Josh
      text: T.t(name, g, c && lc(c.name.replace(/^PLA( matte)?, /, ''))), pay: round(J.pay * T.x * up), wants: T.k === 'rush' ? { time: 5, first: 2, strength: 1 } : { ...J.wants }, mins: T.n?.copies ? round(J.mins * 3.1) : T.rush ? max(10, round(min0 * T.rush)) : T.k === 'mat' || T.k === 'asa' ? J.mins * 2 : T.k === 'tpu' ? round(J.mins * 2.8) : T.k === 'tiny' ? round(max(J.mins * 2, min0 * 5)) : T.k === 'fine' ? round(J.mins * 1.45) : J.mins, needs: J.needs, tip: T.k === 'open' ? 'Gyroid infill, and Top layers at 0. The infill is the show.' : m === 'cube' && T.n && !T.n.mat && !T.n.plate ? 'Set what they asked for first. Then nail the first layer.' : T.k === 'tpu' ? 'TPU is slow and thirsty. Dry the roll first, and do not rush it.' + (J.needs ? ' ' + J.tip : '') : T.k === 'plate' ? 'Pick the plate in the slicer. The pattern only takes if the first layer is squished well, and glue fills it in.' : T.rush ? 'Thicker layers and fewer walls save the most time. A faster printer saves more.' : T.light ? 'One wall less, less infill, or lightning infill. Weigh it in the slicer first.' : J.tip, need: { ...T.n, ...(T.light ? { g } : {}), ...(c ? { col: c.id } : {}) } };
  },
  offers() {
    const s = this.save, can = this.tools() > 1, open = JOBS.filter(j => !s.done[j.id] && (!j.hard || this.has('hard'))), one = open.filter(j => !j.multi), mu = open.filter(j => j.multi), n = s.n, out = [];
    if (n < 3) return one.slice(0, 3).map(j => this.due(j)); if (can) out.push(...mu.slice(0, 1)); out.push(...one.slice(0, 1)); for (let i = 0; out.length < 4 && i < 12; i++) { const q = this.reg(n, i); if (!out.some(o => o.model === q.model)) out.push(q); } if (!can && n % 3 === 0 && mu[0]) out[3] = mu[0]; const ok = j => !this.needMat(j) && !this.needNoz(j) && !(j.multi && !can); for (let i = 12; out.filter(ok).length < min(out.length, 2 + (s.bench || 0)) && i < 60; i++) { const q = this.reg(n, i), k = out.findLastIndex(j => !ok(j)); if (ok(q) && k >= 0) out[k] = q; } return out.map(j => this.due(j));
  },
  // people who know you own a fast printer expect it sooner
  due(j) {
    if (j.gen) return j; const M = this.mc; if (MODELS[j.model].hue) return this.tools() > 1 ? { ...j, multi: 1 } : j; if (j.multi) return { ...j, mins: round(({ toadstool: 42, rocket: 42, tug: 37, fisher: 68, dragon: 62, pod: 92, heep: 90, wacky: 92, rigid: 92, toasty: 75, druid: 102 }[j.model] || j.mins) * (M.swapT > 30 ? 2.9 : M.swapT < 7 ? 1 : 1.3)) };
    return M.box || M.fast ? { ...j, mins: max(9, round(j.mins * .55)) } : j;
  },
  // ---- a second bench: spare printers that work while you do
  benchName(i) { return ['Second', 'Third'][i] + ' bench'; },
  pname(m) { return MACHINES.find(q => q.id === m).name; },
  benchCard() {
    const s = this.save, b = s.bench || 0, p = [900, 1200][b], more = s.machines.length >= b + 2; if (s.machines.length < 2) return '';
    const buy = !p ? '' : !more ? `<div class="shop"><h3>${this.benchName(b)}</h3><p>It needs one more printer to stand on it. You own ${s.machines.length}, and each has a bench already.</p><button disabled>$${p}</button></div>` : `<div class="shop"><h3>${this.benchName(b)}</h3><p>${b ? 'Room for one more printer.' : 'A place for a printer you are not using.'} Give it an order and it prints by itself while you work.${s.money < p ? ` <b class="need">$${p - s.money} to go.</b>` : ''}</p><button data-a="bench" ${s.money < p ? 'disabled' : ''}>$${p}</button></div>`;
    return '<h3>Extra benches</h3>' + this.spots().map((m, i) => this.spotCard(m, i)).join('') + buy;
  },
  spotCard(m, i) { // which printer stands on this bench
    const L = this.save.machines.filter(q => q !== this.save.machine && (q === m || !this.spots().includes(q))), q = this.jobOn(m); if (!m) return '';
    return `<div class="spot"><h3>${this.benchName(i)}: ${this.pname(m)}</h3><p>${q ? `Printing the ${q.name} for ${esc(q.who)}. Ready when your next print is done.` : 'Empty. Open an order and choose this printer.' + (L.length > 1 ? ' You can also put another printer here:' : '')}</p>${!q && L.length > 1 ? `<div class="shB" role="group" aria-label="Printer on the ${this.benchName(i).toLowerCase()}">${L.map(k => `<button data-a="spot" data-v="${i}:${k}" class="${k === m ? 'on' : ''}" aria-pressed="${k === m}">${this.pname(k)}</button>`).join('')}</div>` : ''}</div>`;
  },
  buyBench() { const s = this.save, b = s.bench || 0, p = [900, 1200][b]; if (!p || s.money < p || s.machines.length < b + 2) return; s.money -= p; s.bench = b + 1; this.store(); this.purse(); this.snd.play('cash'); this.board('printers'); this.toast(`The ${this.pname(this.spots()[b])} moved to the ${this.benchName(b).toLowerCase()}. Open an order, then pick where to print it.`, 6); },
  jobOn(m) { return this.save.jobs?.find(q => q.m === m); },
  // the printer on each extra bench. The one you work at is never among them, and a printer at work stays put
  spots() {
    const s = this.save, n = s.bench || 0, ok = m => s.machines.includes(m) && m !== s.machine, L = []; for (let i = 0; i < n; i++) { const m = s.spot?.[i]; L.push(m && ok(m) && !L.includes(m) ? m : null); }
    const rest = [...(s.jobs || []).map(q => q.m), ...s.machines].filter((m, i, A) => ok(m) && !L.includes(m) && A.indexOf(m) === i); for (let i = 0; i < n; i++) if (!L[i]) L[i] = rest.shift() || null; return s.spot = L;
  },
  setSpot(v) { const [i, m] = v.split(':'), L = this.spots(); if (this.jobOn(L[i]) || this.jobOn(m) || m === this.save.machine || !this.save.machines.includes(m)) return; L[i] = m; this.store(); this.snd.play('set'); this.board('printers'); },
  // the machine you work at changes places with the one you pick
  swapMain(m) { const s = this.save, L = this.spots(), i = L.indexOf(m), was = s.machine; s.machine = m; if (i >= 0) L[i] = was; this.spots(); },
  freeSpots() { return this.spots().map((m, i) => [m, i]).filter(([m]) => m && !this.jobOn(m)); },
  // why an order has to stay on the bench you work at
  benchNo(j) { return j.multi ? 'more than one color' : j.need?.swap || MODELS[j.model].hue ? 'a color change' : j.need?.dia ? `a ${j.need.dia} mm nozzle` : j.need?.plate ? 'a special build plate' : ''; },
  benchPay(j) { return round(j.pay * .85); },
  benchJobs() { const h = this.spots().map((m, i) => { const q = this.jobOn(m); return m ? `<p><b>${this.benchName(i)}, ${this.pname(m)}:</b> ${q ? `printing the ${q.name} for ${esc(q.who)}. Ready when your next print is done.` : 'free. Open an order and choose this printer.'}</p>` : ''; }).join(''); return h && `<div class="spotL">${h}</div>`; },
  // in the slicer: where should this order print?
  wherePanel() {
    const j = this.job, s = this.save; if (!s.bench || !this.spots()[0]) return ''; if (j.own) return '<p class="spotO">Your own prints run on your bench. The extra benches take orders.</p>'; if (!j.who || j.sent || j.got > 0) return this.at = ''; const no = this.benchNo(j), L = this.spots().map((m, i) => [m, i]).filter(q => q[0]); if (!L.length) return '';
    if (no || !this.freeSpots().some(q => q[0] === this.at)) this.at = '';
    return `<div class="where"><h3>Print on</h3><div class="pats" role="group" aria-label="Printer"><button data-a="at" data-v="" class="${this.at ? '' : 'on'}" aria-pressed="${!this.at}">${this.mc.name}<small>your bench</small></button>${L.map(([m, i]) => `<button data-a="at" data-v="${m}" class="${this.at === m ? 'on' : ''}" aria-pressed="${this.at === m}" ${no || this.jobOn(m) ? 'disabled' : ''}>${this.pname(m)}<small>${this.jobOn(m) ? 'busy' : this.benchName(i).toLowerCase()}</small></button>`).join('')}</div>${no ? `<p>This order needs ${no}, so it has to print on your bench.</p>` : ''}</div>`;
  },
  farPanel() { // it runs by itself, so there is nothing to slice
    const j = this.job, i = this.spots().indexOf(this.at), [odds, why] = this.farOdds(j), g = this.farGrams(j), r = this.farRoll(j);
    this.panel(`<div><h2>${MODELS[j.model].name}</h2><p>${esc(j.text || j.tip)}</p></div>${this.wherePanel()}<div class="est"><div><b>$${this.benchPay(j)}</b>pay, instead of $${j.pay}</div><div><b>${round(g)} g</b>plastic</div><div><b>${round((1 - odds) * 100)}%</b>chance it works</div></div>${r && this.left(r) >= g ? `<p>It uses your <b>${this.fil(r).name}</b>.${this.cfg.sw.length ? ' Your color change will not be used.' : ''}</p>` : `<p class="warn">${r ? `It needs ${round(g)} g, and your ${this.fil(r).name} has ${round(this.left(r))} g.` : 'You have no filament for this.'} New rolls are in the shop.</p>`}${why ? `<p>${why}</p>` : ''}<p>The ${this.pname(this.at)} prints this by itself on the ${this.benchName(i).toLowerCase()}, with safe settings. It is ready when your next print is done.</p><p>Nobody is watching it, so it pays a little less and can turn into spaghetti.${this.camOn() ? '' : this.has('cam') ? ' Your camera is off. Turning it on, in the shop under Parts, makes that rarer.' : ' A camera makes that rarer. It is in the shop, under Parts.'}</p>`,
      `<button data-a="board">Back</button><button class="go" data-a="farm" ${r && this.left(r) >= g ? '' : 'disabled'}>Start it there</button>`, 'tall');
  },
  farGrams(j) { return (BASE[j.model]?.[1] || this.SR?.one?.grams || (this.SR && this.SR.grams / (this.SR.copies || 1)) || 8) * (j.need?.copies || 1); },
  farRoll(j) { const F = this.fsel, q = j.need || {}; if (this.state === 'slice' && this.save.owned.includes(F.id) && (q.col ? q.col === F.id : q.mat ? F.mat === q.mat || F.mat === q.or : F.mat === 'PLA' || F.mat === 'PETG') && (!hardOnly(F) || this.has('hard')) && this.left(F.id) >= this.farGrams(j)) return F.id; const own = m => m && this.bestRoll(m); return j.need?.col || (j.need?.mat ? own(j.need.mat) || own(j.need.or) : own('PLA')); },
  // the chance that an unwatched print fails, and the one thing worth saying about it. It depends on the printer, the plastic and how fussy the order is
  farOdds(j) {
    const m = MACHINES.find(q => q.id === this.at), q = j.need || {}, r = this.farRoll(j), mat = r ? this.fil(r).mat : 'PLA', n = this.pname(this.at), new1 = m.tune && (this.save.ran?.[m.id] || 0) < m.tune; let o = .16 - max(0, .8 - m.err) * .24, why = o < .13 ? `The ${n} is precise, so it fails less often.` : `The ${n} is a plain, honest printer. A more precise one would fail less often.`;
    const fussy = ['dia', 'lh', 'walls', 'pat', 'g', 'score'].filter(k => q[k] !== undefined).length + (j.needs ? 1 : 0); if (fussy) { o += .09 * fussy; why = 'This customer is particular, and nobody is there to check.'; } if (new1) { o += .12; why = `The ${n} has not settled in yet. Print on it a few times first.`; }
    if (mat === 'TPU') { o += .08; why = 'TPU likes somebody nearby.'; } if (mat === 'ASA' || mat === 'ABS') { o += m.hot ? 0 : m.box ? .1 : .4; why = m.hot ? `The heated chamber of the ${n} keeps ${mat} flat.` : m.box ? `${mat} warps a little, even in the closed ${n}.` : `${mat} warps badly on the open ${n}. A closed printer does much better.`; }
    return [min(.85, max(.03, o * (this.camOn() ? .4 : 1))), why];
  },
  farm() {
    const s = this.save, j = this.job, m = this.at, g = this.farGrams(j), roll = this.farRoll(j); if (!j || !m || this.state !== 'slice' || this.benchNo(j) || !this.freeSpots().some(q => q[0] === m)) return; if (!roll || this.left(roll) < g) return;
    const where = this.benchName(this.spots().indexOf(m)).toLowerCase(); this.use(roll, g); (s.jobs ||= []).push({ id: j.id, model: j.model, name: MODELS[j.model].name, who: j.who.split(',')[0], pay: j.pay, m, g, f: roll, once: !j.rep && !j.gen, odds: this.farOdds(j)[0] }); this.at = ''; this.store(); this.snd.play('set'); this.board(); this.toast(`The ${this.pname(m)} started on the ${where}. Your own bench is free for the next order.`, 6);
  },
  benchDone() { // unattended prints: usually fine, sometimes a nest
    const s = this.save, J = s.jobs || []; if (!J.length) return ''; s.jobs = []; return J.map(q => { const bad = Math.random() < (q.odds ?? .16), at = `${this.benchName(max(0, this.spots().indexOf(q.m)))}, ${this.pname(q.m)}`; if (bad) { const back = this.camOn() ? .7 : 0; if (q.g && q.f) (s.fil ||= {})[q.f] = this.left(q.f) + q.g * back; const c = max(1, round((q.g || 8) * (1 - back))); return `<div class="news"><p><b>${at}: spaghetti.</b> The ${q.name.toLowerCase()} for ${q.who} came loose while you were busy. ${c} g of plastic gone. ${q.once && !q.id.startsWith('fan') ? 'No pay, but the order is back on your list.' : 'No pay. The customer went elsewhere.'}</p></div>`; } const p = round(q.pay * .85); s.money += p; s.rep += 2; if (q.once) s.done[q.id] = max(80, s.done[q.id] || 0); return `<div class="news"><p><b>${at}: +$${p}.</b> ${q.who} collected the ${q.name.toLowerCase()}. +2 reputation.</p></div>`; }).join('');
  },
  // what the customer insisted on and is not getting
  unmet(j, tot) {
    const q = j.need, c = this.cfg, R = this.SR || this.R; if (!q) return ''; if (q.mat && this.fsel.mat !== q.mat && this.fsel.mat !== q.or) return `They asked for ${q.mat}, and this is ${this.fsel.mat}.${q.mat === 'ASA' && this.fsel.mat === 'ABS' ? ' The sun turns ABS yellow and brittle.' : ''}`; if (q.swap && !c.sw?.some(z => abs(z.z - q.swap) < .35 && z.f !== this.fsel.id)) return 'They asked for the letters in a second color. Add a color change.'; if (q.plate && c.plate !== q.plate) return `They asked for the ${q.plate === 'holo' ? 'holographic' : 'carbon fiber'} look. Pick that plate.`; if (!this.nozFits(j, [this.nz().d])) return `They asked for ${this.nozWant(j)}.`; if (q.lh && c.lh > q.lh + .001) return `They asked for ${q.lh} mm layers or finer.`; if (q.walls && c.walls < q.walls) return `They asked for ${q.walls} walls.`; if (q.pat && (c.pat !== q.pat || !c.infill)) return `They asked for ${q.pat} infill.`; if (q.top === 0 && c.top) return 'They want to see the infill. Set Top layers to 0.'; if (q.inf && c.infill < q.inf) return `They asked for ${q.inf}% infill or more.`; if (q.copies && (R?.copies || 1) < q.copies) return `They asked for ${q.copies} of these. Set Copies to ${q.copies}.`; if (q.col && this.fsel.id !== q.col) return 'They asked for a different color.'; if (q.g && R && R.grams / (R.copies || 1) > q.g + .04) return `It weighs ${R.grams.toFixed(1)} g, and ${q.g} g is the limit.`; if (q.score && tot !== undefined && tot < q.score) return `They needed ${q.score} points.`; return '';
  },
  needMat(j) { const m = j.need?.mat; return m && !this.save.owned.some(f => (this.fil(f).mat === m || this.fil(f).mat === j.need.or) && this.left(f) >= 12) ? m : ''; },
  licNote(j) { return !j.own && LIB[j.model]?.lic === 'nc' ? '<span class="lic">Commercial license included.</span>' : ''; },
  // ---- looking after the machine
  serviceCard() { const w = this.save.wear || 0; return this.save.n < 2 ? '' : `<div class="shop"><h3>Service the printer</h3><p>${w ? `${w} print${w > 1 ? 's' : ''} since the belts were checked and the nozzle brushed.${w > 4 ? ' <b class="need">Faults are getting likely.</b>' : ''}` : 'Belts checked, nozzle brushed. Ready.'}</p><button data-a="service" ${w && this.save.money >= 4 ? '' : 'disabled'}>Service, $4</button></div>`; },
  service() { if (this.save.money < 4) return; this.save.money -= 4; this.save.wear = 0; this.store(); this.snd.play('set'); this.board(); this.toast('Belts tight, nozzle clean, rods wiped.'); },
};
