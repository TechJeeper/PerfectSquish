// The order book: the hand-written jobs first, then regulars who come back with a twist.
// Everything is seeded from the number of orders shipped, so the board stays put until one goes out.
import { JOBS, MACHINES } from './data.js';
import { MODELS } from './models.js';
import { register, LIB } from './studio.js';
const { round, max, min } = Math;
const seeded = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return (s >>> 8) / 16777216; };
// default print time in minutes and weight in grams on the Kestrel i3, measured with the slicer
export const BASE = { cube: [11, 3.2], tug: [27, 7], hook: [14, 3.3], vase: [37, 10], toadstool: [39, 8], gear: [54, 12], gyroid: [40, 8], rocket: [26, 6], fisher: [48, 6], dragon: [40, 9], pod: [91, 28.5], heep: [61, 15.9], wacky: [91, 25], vase7: [35, 10], rigid: [90, 26], toasty: [32, 10] };
const WHO = ['Imani, school makerspace', 'Tomas, model harbor', 'Bea, corner café', 'Noor, florist', 'Pip, puppet theater', 'Ruth, clock repair', 'Leo, math teacher', 'Ada, age nine', 'Wren, river trust', 'Gus, community garden', 'Marit, night bus driver', 'Oskar, chess club', 'Fern, vet', 'Dev, quiz host', 'Sister Agnes, bell ringer', 'Yusuf, bike workshop', 'Hattie, retired welder', 'Kofi, radio station', 'Lena, escape room', 'Bram, cheese stall'];
const lc = s => /^([A-Z]{2}|Rope|Rigid|Wacky|Vase 0|Toasty)/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
// k: kind, from: reputation at which it starts turning up, m: models, x: pay factor, t: words, n: the hard requirement
const TWIST = [
  { k: 'mat', from: 25, m: ['hook', 'gear', 'tug', 'vase', 'vase7', 'rigid'], x: 1.4, n: { mat: 'PETG' }, t: m => `The PLA ${m} drooped on a sunny windowsill. Same again in PETG, please.` },
  { k: 'fine', from: 15, m: ['tug', 'vase', 'vase7', 'rocket', 'toadstool', 'fisher', 'dragon', 'heep', 'toasty'], x: 1.4, n: { lh: .16 }, t: m => `This ${m} goes in a lit display case. 0.16 mm layers or finer.` },
  { k: 'rush', from: 0, m: ['cube', 'hook', 'tug', 'rocket', 'gear'], x: 1.35, rush: .74, t: m => `I need a ${m} before the shop shuts. Fast beats pretty.` },
  { k: 'strong', from: 0, m: ['hook', 'gear', 'cube'], x: 1.25, n: { walls: 3 }, t: m => `Somebody will drop this ${m}. Three walls at least.` },
  { k: 'batch', from: 5, m: ['cube', 'hook', 'rocket', 'tug'], x: 2.3, n: { copies: 3 }, t: m => `Three of the ${m}, all alike. Same plate, same day, please. They are raffle prizes.` },
  { k: 'cut', from: 20, m: ['cube', 'gear', 'hook'], x: 1.3, n: { pat: 'gyroid', inf: 15 }, t: m => `I am sawing this ${m} in half for class. Gyroid inside, please, 15% or more, so there is something to see.` },
  { k: 'cubic', from: 50, m: ['hook', 'gear'], x: 1.35, n: { pat: 'cubic', inf: 30 }, t: m => `This ${m} gets pulled in every direction. Cubic infill, 30% or more.` },
  { k: 'prop', from: 30, m: ['tug', 'rocket', 'toadstool'], x: 1.25, n: { pat: 'lightning' }, t: m => `The ${m} sits on a stage and nobody touches it. Lightning infill, no wasted plastic.` },
  { k: 'light', from: 40, m: ['rocket', 'tug', 'toadstool'], x: 1.4, light: .84, t: (m, g) => `It hangs from a balloon, so the ${m} cannot weigh more than ${g} g.` },
  { k: 'colour', from: 10, m: ['cube', 'hook', 'tug', 'gear', 'rocket', 'gyroid', 'dragon', 'heep', 'wacky', 'vase7', 'rigid', 'toasty'], x: 1.2, colour: 1, t: (m, g, c) => `A ${m}, and it has to be ${c}. Club rules.` },
  { k: 'pair', from: 60, m: ['gear', 'hook', 'cube'], x: 1.55, n: { score: 85 }, t: m => `It has to match a ${m} I already own. 85 points or better, or it goes back.` },
  { k: 'asa', from: 110, m: ['hook', 'gear', 'cube'], x: 1.9, n: { mat: 'ASA' }, t: m => `This ${m} lives on a dashboard in July. ASA, please.` },
];
const TAGS = [['BISCUIT', 'Fern, vet', 'A tag for a very large dog. He answers to BISCUIT, sometimes.'], ['QUIZ', 'Dev, quiz host', 'A sign for the table. QUIZ, big letters, no wobble.'], ['BELL 4', 'Sister Agnes, bell ringer', 'The rope labels fell off again. BELL 4 is the urgent one.'], ['EXIT?', 'Lena, escape room', 'A sign that says EXIT? and nothing more. It will drive them crazy.'], ['GOUDA', 'Bram, cheese stall', 'GOUDA, so people stop asking.'], ['ON AIR', 'Kofi, radio station', 'ON AIR, for the studio door. The last one was a napkin.'], ['PLOT 9', 'Gus, community garden', 'PLOT 9 needs a sign before the marrow show.'], ['N7', 'Marit, night bus driver', 'N7 for my dashboard. I like to know which bus I am in.'], ['CHECK', 'Oskar, chess club', 'CHECK. We take turns holding it up.'], ['SPARES', 'Yusuf, bike workshop', 'SPARES. Then maybe I will find them.']];
const POTS = [['Hattie, retired welder', 'A planter for a cactus I have kept alive since 1991. It deserves better than a mug.'], ['Noor, florist', 'A ribbed planter for the window. Matching the last one is not needed, good walls are.'], ['Gus, community garden', 'Prize for best seedling. A planter that looks like a prize.'], ['Marit, night bus driver', 'A small planter with a twist in it, for the driver’s canteen.']];
const PETS = [['Ada, age nine', 'A creature with horns. It guards my desk. Any color except boring.'], ['Dev, quiz host', 'A trophy for last place. It should look proud anyway.'], ['Lena, escape room', 'A small monster for the last room. Somebody will steal it, so make it nice.'], ['Leo, math teacher', 'The class voted for a mascot. The result was this. I am sorry.']];

export const Orders = {
  reg(n, i) { // one generated order, always the same one for the same shop
    const s = this.save, R = seeded(n * 7919 + i * 104729 + 17), rp = s.rep, pick = a => a[R() * a.length | 0], up = 1 + min(rp, 600) / 2400, id = `g${n}_${i}`, r = R();
    const own = s.owned.map(f => this.fil(f)).filter(f => f.mat === 'PLA');
    if (n > 3 && r < .34) { // things nobody has a file for: the player's own design tools make them
      const k = r < .15 ? 'tag' : r < .25 ? 'pot' : 'critter', S = k === 'tag' ? pick(TAGS) : k === 'pot' ? ['', ...pick(POTS)] : ['', ...pick(PETS)], rr = (a, b, st = 1) => +(a + Math.round(R() * (b - a) / st) * st).toFixed(2);
      const p = k === 'tag' ? { s: 12, t: 2.4, r: 4, up: 1.2 } : k === 'pot' ? { h: rr(40, 66), r: rr(14, 20), belly: rr(2, 9), lip: rr(0, 7), n: rr(5, 14), dep: rr(.6, 1.8, .2), tw: rr(-2, 2, .2) } : { h: rr(32, 46), fat: rr(.85, 1.15, .05), eyes: rr(1, 3), horn: rr(3, 8), arm: rr(.4, .9, .1), spike: rr(0, 5) };
      const multi = this.tools() > 1 && k !== 'pot'; if (!MODELS[id]) register(id, { kind: k, p, text: S[0], name: k === 'tag' ? `Sign, ${S[0]}` : k === 'pot' ? 'Planter' : 'Desk critter', cols: k === 'tag' ? ['ocean', 'white'] : [pick(['teal', 'red', 'ocean', 'macaw']), 'white', 'white', 'galaxy'] });
      return { id, gen: 1, model: id, multi: multi ? 1 : 0, fil: 'any', who: S[1], text: S[2], pay: round((k === 'tag' ? 20 : k === 'pot' ? 36 : 34) * (multi ? 1.45 : 1) * up), wants: k === 'tag' ? { first: 4, surface: 4, clean: 1 } : k === 'pot' ? { surface: 5, first: 2, strength: 1 } : { surface: 4, clean: 3, first: 2 }, mins: multi ? 170 : k === 'tag' ? 45 : 110, tip: k === 'tag' ? 'Flat and wide. The first layer is most of what they see.' : k === 'pot' ? 'Thin walls all the way up. Slow and steady.' : 'Eyes and horns are tiny. Give them time to cool.' };
    }
    if (this.tools() > 1 && r > .72 && n % 3 === 0) { const j = pick(JOBS.filter(q => q.multi)); return { ...j, id, pay: round(j.pay * (1.1 + .2 * R()) * up), who: j.who.split(',')[0] + ', repeat order', rep: 1 }; }
    const T = pick(TWIST.filter(t => t.from <= rp)), m = pick(T.m), J = JOBS.find(j => j.model === m && !j.multi) || JOBS.find(j => j.model === m), [min0, g0] = BASE[m], c = T.colour ? pick(own) : null, g = Math.ceil(g0 * (T.light || 1) * 2) / 2, name = lc(MODELS[m].name);
    return { id, rep: 1, model: m, fil: c ? c.id : 'any', who: pick(WHO), text: T.t(name, g, c && lc(c.name.replace(/^PLA( matte)?, /, ''))), pay: round(J.pay * T.x * up), wants: T.k === 'rush' ? { time: 5, first: 2, strength: 1 } : { ...J.wants }, mins: T.n?.copies ? round(J.mins * 3.1) : T.rush ? max(10, round(min0 * T.rush)) : T.k === 'mat' || T.k === 'asa' ? J.mins * 2 : T.k === 'fine' ? round(J.mins * 1.45) : J.mins, needs: J.needs, tip: T.rush ? 'Thicker layers and fewer walls save the most time. A faster printer saves more.' : T.light ? 'One wall less, less infill, or lightning infill. Weigh it in the slicer first.' : J.tip, need: { ...T.n, ...(T.light ? { g } : {}), ...(c ? { col: c.id } : {}) } };
  },
  offers() {
    const s = this.save, can = this.tools() > 1, open = JOBS.filter(j => !s.done[j.id]), one = open.filter(j => !j.multi), mu = open.filter(j => j.multi), n = s.n, out = [];
    if (n < 3) return one.slice(0, 3).map(j => this.due(j)); if (can) out.push(...mu.slice(0, 1)); out.push(...one.slice(0, 1)); for (let i = 0; out.length < 4 && i < 12; i++) { const q = this.reg(n, i); if (!out.some(o => o.model === q.model)) out.push(q); } if (!can && n % 3 === 0 && mu[0]) out[3] = mu[0]; const ok = j => !this.needMat(j) && !(j.multi && !can); for (let i = 12; out.filter(ok).length < 2 && i < 40; i++) { const q = this.reg(n, i), k = out.findLastIndex(j => !ok(j)); if (ok(q) && k >= 0) out[k] = q; } return out.map(j => this.due(j));
  },
  // people who know you own a fast printer expect it sooner
  due(j) {
    if (j.gen) return j; const M = this.mc; if (j.multi) return { ...j, mins: round(({ toadstool: 42, rocket: 42, tug: 37, fisher: 68, dragon: 62, pod: 92, heep: 90, wacky: 92, rigid: 92, toasty: 75 }[j.model] || j.mins) * (M.id === 'r1' ? 2.9 : M.id === 'q4' ? 1 : 1.3)) };
    return M.box ? { ...j, mins: max(9, round(j.mins * .55)) } : j;
  },
  // ---- a second bench: spare printers that work while you do
  benchCard() { const s = this.save, b = s.bench || 0, p = [900, 1500][b]; if (!p || s.machines.length < b + 2) return s.machines.length < 2 || b ? '' : ''; return `<div class="shop"><h3>${b ? 'Third' : 'Second'} bench</h3><p>${b ? 'Room for one more.' : 'A spare printer earns while you work on another.'} Give it an order and it is ready when you ship your next one.${s.money < p ? ` <b class="need">$${p - s.money} to go.</b>` : ''}</p><button data-a="bench" ${s.money < p ? 'disabled' : ''}>$${p}</button></div>`; },
  buyBench() { const s = this.save, p = [900, 1500][s.bench || 0]; if (!p || s.money < p) return; s.money -= p; s.bench = (s.bench || 0) + 1; this.store(); this.purse(); this.snd.play('cash'); this.board('orders'); this.toast('The new bench is up. Pick an order for it below the board.', 5); },
  spares() { const s = this.save; return s.machines.filter(m => m !== s.machine && !s.jobs?.some(q => q.m === m)); },
  benchJobs() {
    const s = this.save, J = s.jobs || [], nm = m => MACHINES.find(q => q.id === m).name; if (!s.bench) return ''; const sp = this.spares(), free = s.bench - J.length;
    const run = J.map(q => `<div class="shop"><h3>${q.name}</h3><p>Printing on the ${nm(q.m)}. Ready when you ship your next order.</p></div>`).join(''); if (free < 1 || !sp.length) return run ? `<h3>Second bench</h3>${run}` : '';
    const L = this.off.map((j, i) => [j, i]).filter(([j]) => !j.multi && !this.needMat(j) && j.id); return `<h3>Second bench</h3>${run}${L.length ? `<p>The ${nm(sp[0])} is free. Leave it something simple: nobody will be watching.</p><div class="shB">${L.map(([j, i]) => `<button data-a="farm" data-v="${i}">${MODELS[j.model].name}, $${j.pay}</button>`).join('')}</div>` : '<p>Nothing on the board for the spare printer today.</p>'}`;
  },
  farm(i) { const s = this.save, j = this.off[i], m = this.spares()[0]; if (!j || !m || (s.jobs?.length || 0) >= (s.bench || 0)) return; const gr = (BASE[j.model]?.[1] || 8) * (j.need?.copies || 1), roll = j.need?.col || this.bestRoll(j.need?.mat || 'PLA'); if (!roll || this.left(roll) < gr) return this.toast(`That needs ${round(gr)} g, and there is not enough on the roll. New ones are in the shop.`, 4); this.use(roll, gr); (s.jobs ||= []).push({ id: j.id, model: j.model, name: MODELS[j.model].name, who: j.who.split(',')[0], pay: j.pay, m, g: gr, f: roll, once: !j.rep && !j.gen, hard: j.needs || j.need?.score ? 1 : 0 }); this.store(); this.snd.play('set'); this.board(); },
  benchDone() { // unattended prints: usually fine, sometimes a nest
    const s = this.save, J = s.jobs || []; if (!J.length) return ''; s.jobs = []; return J.map(q => { const bad = Math.random() < (this.has('cam') ? .05 : .16) + q.hard * .14; if (bad) { const back = this.has('cam') ? .7 : 0; if (q.g && q.f) (s.fil ||= {})[q.f] = this.left(q.f) + q.g * back; const c = max(1, round((q.g || 8) * (1 - back))); return `<div class="news"><p><b>Second bench: spaghetti.</b> The ${q.name.toLowerCase()} for ${q.who} came loose while you were busy. ${c} g of plastic gone.</p></div>`; } const p = round(q.pay * .85); s.money += p; s.rep += 2; if (q.once) s.done[q.id] = 80; return `<div class="news"><p><b>Second bench: +$${p}.</b> ${q.who} collected the ${q.name.toLowerCase()}. +2 reputation.</p></div>`; }).join('');
  },
  // what the customer insisted on and is not getting
  unmet(j, tot) {
    const q = j.need, c = this.cfg, R = this.SR || this.R; if (!q) return ''; if (q.mat && this.fsel.mat !== q.mat) return `They asked for ${q.mat}, and this is ${this.fsel.mat}.`; if (q.lh && c.lh > q.lh + .001) return `They asked for ${q.lh} mm layers or finer.`; if (q.walls && c.walls < q.walls) return `They asked for ${q.walls} walls.`; if (q.pat && (c.pat !== q.pat || !c.infill)) return `They asked for ${q.pat} infill.`; if (q.inf && c.infill < q.inf) return `They asked for ${q.inf}% infill or more.`; if (q.copies && (R?.copies || 1) < q.copies) return `They asked for ${q.copies} of these. Set Copies to ${q.copies}.`; if (q.col && this.fsel.id !== q.col) return 'They asked for a different color.'; if (q.g && R && R.grams / (R.copies || 1) > q.g + .04) return `It weighs ${R.grams.toFixed(1)} g, and ${q.g} g is the limit.`; if (q.score && tot !== undefined && tot < q.score) return `They needed ${q.score} points.`; return '';
  },
  needMat(j) { const m = j.need?.mat; return m && !this.save.owned.some(f => this.fil(f).mat === m && this.left(f) >= 12) ? m : ''; },
  licNote(j) { return !j.own && LIB[j.model]?.lic === 'nc' ? '<span class="lic">Commercial license included.</span>' : ''; },
  // ---- looking after the machine
  serviceCard() { const w = this.save.wear || 0; return this.save.n < 2 ? '' : `<div class="shop"><h3>Service the printer</h3><p>${w ? `${w} print${w > 1 ? 's' : ''} since the belts were checked and the nozzle brushed.${w > 4 ? ' <b class="need">Faults are getting likely.</b>' : ''}` : 'Belts checked, nozzle brushed. Ready.'}</p><button data-a="service" ${w && this.save.money >= 4 ? '' : 'disabled'}>Service, $4</button></div>`; },
  service() { if (this.save.money < 4) return; this.save.money -= 4; this.save.wear = 0; this.store(); this.snd.play('set'); this.board(); this.toast('Belts tight, nozzle clean, rods wiped.'); },
};
