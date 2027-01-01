// Achievements, and sharing them for real: a picture, a short clip or a link.
// Nothing is ever posted by the game. It hands the player a picture and opens the
// site or share sheet they chose, and they press the button there.
import { MODELS } from './models.js';
import { MACHINES, FILAMENTS, hotMat } from './data.js';
const $ = i => document.getElementById(i), { min, max, round, PI } = Math;
import { NY_TAG, NY_REP } from './newyear.js';
import { SETID } from './sets.js';
export const SITE = 'https://3dpgame.com/', TAG = '#PerfectSquish';
const wins = (s, f) => s.fests?.[f] === 1;
// what the shelf remembers: every plastic behind a best print, so older shops get credit too
const used = (s, f) => Object.entries(s.best || {}).some(([k, q]) => [...(k.split(':')[1] || '').split(','), ...String(q.f || '').split('@').map(t => t.split('=').pop())].some(i => { const m = FILAMENTS.find(z => z.id === i); return m && f(m); }));
const did = (s, k, f) => !!s.did?.[k] || used(s, f), SHOP = MACHINES.filter(m => m.id !== 'mag').map(m => m.id);
const kinds = s => new Set(Object.keys(s.best || {}).map(k => k.split(':')[0].replace(/^p_/, '')).filter(k => MODELS[k] && !MODELS[k].part)).size;
const goal = (n, f) => ({ of: n, at: f, ok: s => f(s) >= n });
// id (also the page name under /a/), title, line under it, what a player might write, test on the save file.
// goal(n, f) is for things you count: it shows how far along you are.
export const ACH = [
  { id: 'open', t: 'Open for business', d: 'First print out of the door', say: 'I opened a tiny 3D print shop and shipped my first print.', ok: s => s.n >= 1 },
  { id: 'squish', t: 'The perfect squish', d: '95 or better on a paid order', say: 'I got the perfect squish.', ok: s => s.top >= 95 },
  { id: 'fjord', t: 'Dry spool, wet feet', d: 'Won Fjord Filament Fair', say: 'I won Fjord Filament Fair with perfectly dry filament.', ok: s => wins(s, 'f4') },
  { id: 'mesa', t: 'Heat resistant', d: 'Won Mesa Maker Meet', say: 'I won Mesa Maker Meet. Nothing melted.', ok: s => wins(s, 'f5') },
  { id: 'rescue', t: 'Saved from spaghetti', d: 'Five prints rescued mid-air', say: 'Five prints went wrong. I saved every one from spaghetti.', ...goal(5, s => s.saved || 0) },
  { id: 'five', t: 'Five stars, ten times', d: 'Ten perfect reviews', say: 'Ten five-star reviews for my tiny print shop.', ...goal(10, s => (s.stars || []).filter(x => x === 5).length) },
  { id: 'colour', t: 'No paint needed', d: 'First multi-color print', say: 'Straight off the printer in full color. No paint.', ok: s => s.multi >= 1 },
  { id: 'magpie', t: 'Built, not bought', d: 'A Magpie with its own serial plate', say: 'I built my own printer from a pile of parts, and it has a serial number.', ok: s => !!s.mag?.serial },
  { id: 'design', t: 'Front page designer', d: 'Featured on Thingamabobs', say: 'My 3D model made the front page.', ok: s => s.designs?.some(d => d.feat) },
  { id: 'live', t: 'Chat is watching', d: '100 viewers on one stream', say: '100 people watched my first layer go down. Live.', ...goal(100, s => s.peak || 0) },
  { id: 'makerset', t: 'Spaghetti patrol', d: 'Reported ten failed prints on MakerSet', say: 'Ten strangers’ prints turned to spaghetti on MakerSet. I spotted every one.', ...goal(10, s => s.ms?.saved || 0) },
  { id: 'zednzee', t: 'Zed-n-Zee regular', d: 'Watched four episodes of Zed-n-Zee', say: 'Four episodes of Zed-n-Zee and I still do not know how to pronounce Z offset.', ...goal(4, s => s.zz?.done || 0) },
  { id: 'smasher', t: 'Hammer time', d: 'Won a DeathSmasher fight', say: 'I 3D printed a tiny tank with a rider, took it to a fest, and knocked everybody\u2019s head off.', ok: s => s.ds?.w >= 1 },
  { id: 'blob', t: 'The blob of death', d: 'Lost a hotend to a blob, and carried on', say: 'My printer ate itself. I chipped off the blob of death and printed on.', ok: s => s.blobs >= 1 && !s.nozBad },
  { id: 'coolmakes', t: 'As seen on CoolMakes', d: 'Interviewed on the show', say: 'I got interviewed on CoolMakes about my tiny print shop. I brought the spaghetti.', ok: s => s.cm?.iv >= 1 },
  { id: 'crisps', t: 'Full bag of crisps', d: 'Collected all twelve MakerCrisps', say: 'I swapped my own 3D printed crisps at every fest until I had all twelve.', ...goal(12, s => s.crisp?.c?.length || 0) },
  { id: 'prairie', t: 'Best table in the barn', d: 'Won Prairie RepRap Fest', say: 'I won Prairie RepRap Fest with a table of my own prints.', ok: s => wins(s, 'f1') },
  { id: 'harbour', t: 'Harbor champion', d: 'Won Harbor Layer Jam', say: 'I won Harbor Layer Jam with a table of my own prints.', ok: s => wins(s, 'f2') },
  { id: 'spoolstock', t: 'Guest of honor', d: 'Won Spoolstock', say: 'From a $20 bench to guest of honor at Spoolstock.', ok: s => wins(s, 'f3') },
  { id: 'tour', t: 'Grand tour', d: 'Won all five fests', say: 'Five fests, five first places. I need a bigger trophy shelf. I will print one.', ...goal(5, s => ['f1', 'f2', 'f3', 'f4', 'f5'].filter(f => wins(s, f)).length) },
  // prints
  { id: 'nofix', t: 'Nothing to fix', d: '100 out of 100 on a paid order', say: 'I scored 100 out of 100 on a paid 3D print. There was nothing left to fix.', ok: s => s.top >= 100 },
  { id: 'caliper', t: 'Within tolerance', d: '95 or better on a calibration cube', say: 'I printed a calibration cube so good that I put the calipers away.', ok: s => Object.entries(s.best || {}).some(([k, q]) => k.split(':')[0] === 'cube' && q.s >= 95) },
  { id: 'sampler', t: 'Sampler platter', d: 'Printed 15 different models', say: 'Fifteen different models off one tiny bench.', ...goal(15, kinds) },
  { id: 'century', t: 'A hundred out the door', d: 'Shipped 100 prints', say: 'One hundred prints shipped from my tiny 3D print shop.', ...goal(100, s => s.n || 0) },
  { id: 'bendy', t: 'It bends!', d: 'Printed something in TPU', say: 'I printed squishy TPU and it did not end in a knot.', ok: s => did(s, 'tpu', f => f.mat === 'TPU') },
  { id: 'window', t: 'Open a window', d: 'Printed something in ABS or ASA', say: 'I printed ABS at home. Yes, the window was open.', ok: s => did(s, 'hot', f => hotMat(f.mat)) },
  { id: 'glow', t: 'Lights out', d: 'Printed something that glows in the dark', say: 'I 3D printed my own night light. I am an adult.', ok: s => did(s, 'glow', f => !!f.glow) },
  { id: 'eight', t: 'The whole crayon box', d: 'Eight colors in one print', say: 'Eight colors in one 3D print, and not a drop of paint.', ok: s => !!s.did?.eight || Object.keys(s.best || {}).some(k => new Set((k.split(':')[1] || '').split(',')).size >= 8) },
  { id: 'painted', t: 'Artist in residence', d: 'Painted a model, then printed it', say: 'I painted a model in the slicer, and the printer did the rest.', ok: s => !!s.did?.paint || Object.keys(s.best || {}).some(k => k.startsWith('p_')) },
  { id: 'upload', t: 'Bring your own', d: 'Printed your own STL or 3MF', say: 'I put my own 3D model into Perfect Squish and printed it there.', ok: s => !!s.did?.up || !!s.ups?.some(u => Object.keys(s.best || {}).some(k => [u.id, 'p_' + u.id].includes(k.split(':')[0]))) },
  { id: 'klips', t: 'No loose ends', d: 'Printed a set of K2_Klips', say: 'Every spool on my rack is clipped. No loose ends, no tangles.', ok: s => s.klips?.n >= 1 },
  { id: 'kits', t: 'Some assembly required', d: 'Finished all three show kits', say: 'Headphones, a foam blaster and a pair of speakers, all off my own printer.', ...goal(3, s => ['head', 'blast', 'geo'].filter(k => s.kits?.[k]?.done).length) },
  { id: 'sets', t: 'Box by box', d: 'Finished all 12 Print Sets', say: 'Twelve Print Sets, twelve snacks, and one marble I never found.', ...goal(12, s => SETID.filter(k => s.kits?.[k]?.done).length) },
  // the shop
  { id: 'bench2', t: 'Second shift', d: 'Set up a second bench', say: 'Two printers running at once. My tiny print shop has a night shift now.', ok: s => s.bench >= 1 },
  { id: 'topshelf', t: 'Straight to the top shelf', d: 'Bought the Rattan H3O', say: 'I saved up for a printer with nine tools. Nobody needs nine tools. I love it.', ok: s => !!s.machines?.includes('h3o') },
  { id: 'printers', t: 'One of each, please', d: 'Own every printer in the shop', say: 'I own every printer in the shop. I can stop any time.', ...goal(SHOP.length, s => SHOP.filter(m => s.machines?.includes(m)).length) },
  { id: 'hoarder', t: 'Filament hoarder', d: 'Own 30 rolls at once', say: 'I own 30 rolls of filament and I still need just one more.', ...goal(30, s => s.owned?.length || 0) },
  { id: 'plates', t: 'Look at that bottom layer', d: 'Bought both patterned build plates', say: 'I now turn every print over to show people the bottom layer first.', ...goal(2, s => ['carbon', 'holo'].filter(p => s.plates?.includes(p)).length) },
  { id: 'license', t: 'All above board', d: 'Bought three commercial licenses', say: 'I pay designers for the models I sell. Three commercial licenses and counting.', ...goal(3, s => s.lic?.length || 0) },
  // people, and bad luck
  { id: 'helper', t: 'Have you tried drying it?', d: 'Answered ten questions in #print-help', say: 'Ten people asked for help with their prints. I had opinions about all ten.', ...goal(10, s => s.askI || 0) },
  { id: 'blackout', t: 'Back from the blackout', d: 'Finished a print after a power cut', say: 'The power went out mid-print. I finished it anyway.', ok: s => !!s.did?.power },
];
export const SIZES = { wide: [1200, 630, 'Wide'], square: [1080, 1080, 'Square'], story: [1080, 1920, 'Story'] };
const E = encodeURIComponent;
const NETS = [
  ['X', (t, u) => `https://x.com/intent/post?text=${E(t)}&url=${E(u)}`],
  ['Facebook', (t, u, g = TAG) => `https://www.facebook.com/sharer/sharer.php?u=${E(u)}&hashtag=${E(g)}`],
  ['Bluesky', (t, u) => `https://bsky.app/intent/compose?text=${E(t + ' ' + u)}`],
  ['Threads', (t, u) => `https://www.threads.net/intent/post?text=${E(t)}&url=${E(u)}`],
  ['Reddit', (t, u) => `https://www.reddit.com/submit?url=${E(u)}&title=${E(t)}`],
  ['WhatsApp', (t, u) => `https://wa.me/?text=${E(t + ' ' + u)}`],
];
const wrap = (g, s, w) => { const L = []; let l = ''; for (const q of s.split(' ')) { const n = l ? l + ' ' + q : q; if (g.measureText(n).width > w && l) { L.push(l); l = q; } else l = n; } L.push(l); return L; };

// photo plus words. The same function makes the pictures the link previews use.
export function drawCard(g, W, H, src, o) {
  const k = min(W, H * 1.2) / 1080, sw = src.width, sh = src.height, z = max(W / sw, H / sh), pw = sw * z, ph = sh * z; g.drawImage(src, (W - pw) / 2, (H - ph) / 2, pw, ph);
  const tall = H > W * 1.3, m = 56 * k, F = (n, w = 700) => { g.font = `${w} ${round(n * k)}px "Barlow Condensed"`; };
  F(tall ? 128 : 112); const T = wrap(g, o.t, W - m * 2 - (o.score ? 190 * k : 0)), lh = (tall ? 122 : 106) * k, foot = 74 * k, th = T.length * lh + 64 * k + foot + m, G = g.createLinearGradient(0, H - th * 1.55, 0, H); G.addColorStop(0, 'rgba(12,14,15,0)'); G.addColorStop(.42, 'rgba(12,14,15,.66)'); G.addColorStop(1, 'rgba(12,14,15,.93)'); g.fillStyle = G; g.fillRect(0, H - th * 1.55, W, th * 1.55);
  g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = '#f7f6f2'; let y = H - m - foot - 58 * k - (T.length - 1) * lh; for (const l of T) { g.fillText(l, m, y); y += lh; } F(46, 500); g.fillStyle = '#d6d8d5'; g.fillText(o.by ? `${o.d}, by ${o.by}` : o.d, m, H - m - foot + 4 * k);
  g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(m, H - m - foot + 34 * k, W - m * 2, 2 * k); F(38, 600); g.fillStyle = '#f7f6f2'; g.fillText(o.tag || TAG, m, H - m + 6 * k); g.textAlign = 'right'; g.fillStyle = '#5fd0c4'; g.fillText('Play free at 3dpgame.com', W - m, H - m + 6 * k);
  if (o.score) { F(168); g.fillStyle = '#f7f6f2'; g.fillText(o.score, W - m, H - m - foot - 34 * k); F(34, 500); g.fillStyle = '#d6d8d5'; g.fillText('out of 100', W - m, H - m - foot + 4 * k); } g.textAlign = 'left';
}

export const Share = {
  // called when a print ships: remember the things a save file would otherwise forget
  achNote(j) {
    const s = this.save, d = s.did ||= {}, F = (this.csel || [this.fsel.id]).map(i => this.fil(i)).filter(Boolean); if (F.some(f => f.mat === 'TPU')) d.tpu = 1; if (F.some(f => hotMat(f.mat))) d.hot = 1; if (F.some(f => f.glow) || this.lit().length) d.glow = 1;
    if (new Set(this.csel || []).size >= 8) d.eight = 1; if (j.paint) d.paint = 1; if (this.upOf(j.model)) d.up = 1; if (this.log.power) d.power = 1;
  },
  // called from store(): works out what is new. An old save gets its list filled in quietly.
  earn() {
    if (this.save.box) return; // nothing in the sandbox counts
    const s = this.save, old = !s.ach; s.ach ||= []; const nu = ACH.filter(a => !s.ach.includes(a.id) && a.ok(s)); if (!nu.length) return; s.ach.push(...nu.map(a => a.id)); if (old && s.n > 1) return; this.achQ = [...(this.achQ || []), ...(nu.length > 2 ? [{ many: nu.length, t: `${nu.length} achievements` }] : nu)]; clearTimeout(this.achT); this.achT = setTimeout(() => this.achShow(), 900);
  },
  achShow() {
    const a = this.achQ?.[0], e = $('ach'); if (!a) { e.hidden = true; return; } if (this.state === 'deco' || $('toast').classList.contains('on') || !$('modal').hidden && !this.sh || this.busy || this.fp?.e?.on || this.arena?.cnt > 0 || this.arena?.go) { this.achT = setTimeout(() => this.achShow(), 1200); return; }
    e.innerHTML = `<div><small>${a.many ? 'See them in Community' : 'Achievement'}</small><b>${a.t}</b></div>${a.many ? '' : `<button class="go" data-a="share" data-v="${a.id}">Share</button>`}<button data-a="achx" aria-label="Dismiss">Close</button>`; e.hidden = false; this.snd.play('done'); this.achT = setTimeout(() => { this.achQ.shift(); e.hidden = true; this.achT = setTimeout(() => this.achShow(), 600); }, 9000);
  },
  achDrop() { clearTimeout(this.achT); this.achQ?.shift(); $('ach').hidden = true; if (this.achQ?.length) this.achT = setTimeout(() => this.achShow(), 600); },
  achTab() { const s = this.save, n = s.ach?.length || 0; return `<h3>Achievements, ${n} of ${ACH.length}</h3><div class="achs">${[...ACH].sort((a, b) => !!s.ach?.includes(b.id) - !!s.ach?.includes(a.id)).map(a => { const on = s.ach?.includes(a.id); return `<div class="${on ? '' : 'no'}"><p><b>${a.t}</b><br>${a.d}</p>${!on && a.of ? `<span class="num">${min(a.of, a.at(s))} of ${a.of}</span>` : ''}${on ? `<button data-a="share" data-v="${a.id}">Share</button>` : ''}</div>`; }).join('')}</div>`; },

  // a clean photo of whatever is on the bench, at the size asked for, whatever shape the window is
  shot(W, H, n = 16) {
    const st = this.st, rig = this.rig, sc = st.scale, P = { ...rig.pad }, G0 = { ...rig.g }, C0 = { ...rig.c }, pc = { ...rig.pc }, fit = rig.fit, c = document.createElement('canvas'); c.width = W; c.height = H; const r = min(devicePixelRatio || 1, 2), w = round(W / r), h = round(H / r), scene = this.state === 'fest' ? this.hall.scene : st.scene;
    st.scale = 1; st.resize(w, h); Object.assign(rig.pad, { l: 0, r: 0, t: 0, b: h * .24 }); rig.snap = true; for (let i = 0; i < 40; i++) rig.update(.05, w, h); this.shotFrame(W / H); rig.update(0, w, h); st.pipe.focus = rig.dist; for (let i = 0; i < n; i++) st.pipe.photo(scene, st.cam, i, n, null, rig.dist * .0052); c.getContext('2d').drawImage(this.cv, 0, 0, W, H);
    st.scale = sc; Object.assign(rig.pad, P); Object.assign(rig.pc, pc); rig.fit = fit; Object.assign(rig.g, G0); Object.assign(rig.c, C0); st.resize(this.w, this.h); rig.update(0, this.w, this.h); this.photoN = 0; this.last = 0; return c;
  },
  shotFrame(asp) { const r = this.rig; if (this.state === 'report') r.g.d = r.c.d = (this.shD ||= r.g.d) * (asp > 1.4 ? .66 : asp > .8 ? .84 : 1.12) / r.fit; const b = this.R?.bounds; if (this.state === 'report' && b && this.job && MODELS[this.job.model]?.stand && !MODELS[this.job.model].fold && b[3] - b[2] > 100) r.g.d = r.c.d = max(r.c.d, max((b[3] - b[2]) * 3.05, (b[1] - b[0]) * 2.2 / min(1, asp)) / r.fit); },
  share(id) {
    const a = ACH.find(q => q.id === id); this.achDrop(); this.shD = 0; let o; const g = this.lastG, held = this.state === 'report' && g;
    if (a) o = { id, t: a.t, d: a.id === 'magpie' ? `${a.d}, ${this.save.mag.serial}` : a.d, say: a.say }; else { const m = MODELS[g.model].name; o = { id: 'print', t: m, d: `Printed on a ${this.mc.name}`, score: g.tot, say: `I printed ${/s$/.test(m) ? 'these' : 'this'} ${/^[A-Z]{2}/.test(m) ? m : m.toLowerCase()} in Perfect Squish and scored ${g.tot} out of 100.` }; if (g.model === 'ny27') Object.assign(o, { tag: NY_TAG, t: 'Happy New Year!', d: `2027 party headband, printed on a ${this.mc.name}`, say: `Happy New Year! My 2027 party headband is printed and ready to wear. It scored ${g.tot} out of 100 in Perfect Squish.` }); }
    this.sh = { o, size: innerWidth < innerHeight ? 'square' : 'wide', shots: {}, clip: !!held && !!this.fm && !!window.MediaRecorder && !!HTMLCanvasElement.prototype.captureStream }; this.shareUI(); setTimeout(() => this.shareMake(), 40);
  },
  shareURL() { return SITE + (this.sh.o.id === 'print' ? '' : `a/${this.sh.o.id}/`); },
  shareUI() {
    const q = this.sh, native = !!navigator.share; this.modal(`<h2>${q.o.tag ? 'Happy New Year!' : 'Share it'}</h2><div id="shV" class="${q.size}"><p>Taking the photo</p></div><div class="tog">${Object.entries(SIZES).map(([k, v]) => `<button data-a="shsize" data-v="${k}" class="${k === q.size ? 'on' : ''}">${v[2]}</button>`).join('')}</div>${this.save.name ? `<div class="tog"><button data-a="shname" class="${q.by ? 'on' : ''}">${q.by ? 'Name shown' : 'Name hidden'}</button></div>` : ''}<label class="shT">Your words<textarea id="shT" rows="2" maxlength="220"></textarea></label>${this.nyDue() ? `<p id="shNY" class="good">Share this to earn ${NY_REP} bonus reputation.</p>` : ''}${native ? '<button class="go" data-a="shnat">Share picture</button>' : ''}<div class="shB"><button data-a="shcopy">Copy picture</button><button data-a="shsave">Save picture</button>${q.clip ? '<button data-a="shclip">Make a clip</button>' : ''}<button data-a="shlink">Copy link</button></div><div><h3>Post a link</h3><div class="shB" style="margin-top:8px">${NETS.map((n, i) => `<button data-a="shnet" data-v="${i}">${n[0]}</button>`).join('')}</div></div><p id="shM" class="shM">Opens the site in a new tab. You decide what gets posted. To add the picture, paste it into your post.</p><button data-a="shend">Done</button>`);
    const t = $('shT'); t.value = q.words ?? `${q.o.say} ${q.o.tag ? q.o.tag + ' ' : ''}${TAG}`; t.addEventListener('input', () => { q.words = t.value; });
  },
  async shareMake() {
    const q = this.sh; if (!q) return; const [W, H] = SIZES[q.size], k = q.size; if (!q.shots[k]) { await document.fonts.load('700 40px "Barlow Condensed"').catch(() => { }); const p = this.shot(W, H), g = p.getContext('2d'), c = document.createElement('canvas'); c.width = W; c.height = H; drawCard(c.getContext('2d'), W, H, p, q.o); void g; q.shots[k] = { c, blob: await new Promise(r => c.toBlob(r, 'image/png')), jpg: await new Promise(r => c.toBlob(r, 'image/jpeg', .92)) }; }
    if (this.sh !== q || q.size !== k || q.vid) return; const v = $('shV'); if (!v) return; const i = new Image(); i.alt = `${q.o.t}. ${q.o.d}`; if (q.url) URL.revokeObjectURL(q.url); i.src = q.url = URL.createObjectURL(q.shots[k].jpg); v.className = k; v.replaceChildren(i);
  },
  shareSize(k) { if (this.sh.rec) return; Object.assign(this.sh, { size: k, vid: null }); this.shareUI(); setTimeout(() => this.shareMake(), 40); },
  shareName() { const q = this.sh; if (q.rec) return; q.by = !q.by; q.shots = {}; q.vid = null; q.o.by = q.by ? this.save.name : ''; this.shareUI(); setTimeout(() => this.shareMake(), 40); },
  shareSay(m) { const e = $('shM'); if (e) e.textContent = m; },
  shareFile() { const q = this.sh, n = 'perfect-squish-' + q.o.id; return q.vid ? new File([q.vid], n + (/mp4/.test(q.vid.type) ? '.mp4' : '.webm'), { type: q.vid.type.split(';')[0] }) : q.shots[q.size] && new File([q.shots[q.size].jpg], n + '.jpg', { type: 'image/jpeg' }); },
  async shareNative() {
    const f = this.shareFile(), text = $('shT').value, url = this.shareURL(); if (!f) return this.shareSay('One moment, the photo is not ready yet.'); const d = navigator.canShare?.({ files: [f] }) ? { files: [f], text: `${text} ${url}` } : { title: 'Perfect Squish', text, url };
    try { await navigator.share(d); this.nyShared(); this.shareSay('Handed over. Thank you for telling people.'); } catch (e) { if (e.name !== 'AbortError') this.shareSay('This browser would not share it. Save the picture instead.'); }
  },
  async shareCopy() { const q = this.sh, s = q.shots[q.size]; if (!s) return this.shareSay('One moment, the photo is not ready yet.'); try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': s.blob })]); this.shareSay('Picture copied. Paste it into your post.'); } catch { this.shareSay('This browser cannot copy pictures. Use Save picture.'); } },
  shareSave() { const f = this.shareFile(); if (!f) return this.shareSay('One moment, the photo is not ready yet.'); const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 9000); this.shareSay(`Saved as ${f.name}.`); },
  async shareLink() { const u = this.shareURL(); try { await navigator.clipboard.writeText(u); this.shareSay('Link copied. It brings its own picture along.'); } catch { this.shareSay(u); } },
  shareNet(i) { window.open(NETS[i][1]($('shT').value, this.shareURL(), this.sh.o.tag), '_blank', 'noopener'); this.nyShared(); },
  shareEnd() { if (this.sh?.rec) return; if (this.sh?.url) URL.revokeObjectURL(this.sh.url); this.sh = null; $('modal').hidden = true; },

  // six seconds of the print growing layer by layer while it turns, recorded in the browser
  async shareClip() {
    const q = this.sh; if (!q || q.rec || this.state !== 'report') return; const mime = ['video/mp4;codecs=avc1.42E01F', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m)); if (!mime) return this.shareSay('This browser cannot record video.');
    q.rec = true; q.vid = null; const S = q.size === 'story' ? [720, 1280] : [960, 960], c = document.createElement('canvas'); [c.width, c.height] = S; const g = c.getContext('2d'), v = $('shV'); v.className = q.size === 'story' ? 'story' : 'square'; v.replaceChildren(c); this.shareSay('Drawing the clip.');
    const st = this.st, rig = this.rig, R = this.R, sc = st.scale, G0 = { ...rig.g }, C0 = { ...rig.c }, P = { ...rig.pad }, sup = this.fm.lists[2]?.mesh, vis = sup?.visible, r = min(devicePixelRatio || 1, 2), w = S[0] / r, h = S[1] / r, T = 5.6, grow = 4.2; this.busy = true; const chunks = []; let rec;
    try {
      // draw every frame first, as fast as this machine can, then record them played back at an even speed
      st.scale = 1; st.resize(w, h); Object.assign(rig.pad, { l: 0, r: 0, t: 0, b: h * .2 }); if (sup && this.supN <= 0) sup.visible = false;
      let fps = 20, n = T * fps | 0, warm = 0, tw = 0; const pics = [], tick = () => new Promise(r => requestAnimationFrame(r)), alive = () => { if (this.sh !== q || document.hidden) throw new Error('stopped'); };
      for (let f = 0; f < n; f++) {
        alive(); const ts = performance.now(), t = f / fps, u = min(1, t / grow), L = min(R.layers.length - 1, Math.floor(u * u * (3 - 2 * u) * R.layers.length)); this.fm.reveal(R.paths[R.layers[L].e - 1].e - 1, L, true); const m = this.fm.lists[0].mesh.geometry; m.setDrawRange(this.skip0, max(0, m.drawRange.count - this.skip0));
        rig.g.a = G0.a - .5 + t * .34; if (!f && !warm) { Object.assign(rig.c, rig.g); rig.snap = true; for (let i = 0; i < 40; i++) rig.update(.05, w, h); } this.shotFrame(S[0] / S[1]); rig.update(1 / fps, w, h); st.pipe.focus = rig.dist; st.pipe.aperture = .7; st.pipe.render(st.scene, st.cam, this.t += 1 / fps); drawCard(g, ...S, this.cv, q.o);
        const pic = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); if (warm < 5) { if (warm++ > 1) tw += performance.now() - ts; if (warm === 5) { fps = tw / 3 > 200 ? 8 : tw / 3 > 90 ? 12 : 20; n = T * fps | 0; } f = -1; continue; } pics.push(pic); if (f % 3 === 0) { this.shareSay(`Drawing the clip, ${round(f / n * 100)} percent.`); await tick(); }
      }
      this.shareSay('Recording it.'); const play = async f => { const b = await createImageBitmap(pics[f]); g.drawImage(b, 0, 0); b.close(); }; await play(0);
      const str = c.captureStream(30); rec = new MediaRecorder(str, { mimeType: mime, videoBitsPerSecond: 7e6 }); rec.ondataavailable = e => e.data.size && chunks.push(e.data); const done = new Promise(r => { rec.onstop = r; }), live = new Promise(r => { rec.onstart = r; }); rec.start(); await live;
      let t0 = performance.now(), f0 = -1; for (;;) { alive(); const f = Math.floor((performance.now() - t0) / 1000 * fps); if (f >= n + fps * .6) break; if (f !== f0) { f0 = f; await play(min(n - 1, f)); } await tick(); }
      rec.stop(); await done; str.getTracks().forEach(t => t.stop()); q.vid = new Blob(chunks, { type: mime });
      const e = document.createElement('video'); if (q.url) URL.revokeObjectURL(q.url); Object.assign(e, { src: q.url = URL.createObjectURL(q.vid), loop: true, muted: true, autoplay: true, playsInline: true, controls: true }); v.replaceChildren(e); document.querySelector('[data-a=shsave]').textContent = 'Save clip'; const nb = document.querySelector('[data-a=shnat]'); if (nb) nb.textContent = 'Share clip'; this.shareSay('Clip ready. Save it, or share it from here.');
    } catch (e) { try { rec?.state === 'recording' && rec.stop(); } catch { } this.shareSay('The clip stopped early. Keep this tab in front and try again.'); } finally {
      this.fm?.reveal(R.n - 1, R.layers.length - 1, true); this.fm?.lists[0].mesh.geometry.setDrawRange(this.skip0, max(0, this.fm.lists[0].n - this.skip0)); if (sup) sup.visible = vis; st.scale = sc; Object.assign(rig.g, G0); Object.assign(rig.c, C0); Object.assign(rig.pad, P); rig.snap = true; st.resize(this.w, this.h); q.rec = false; this.busy = false; this.last = 0; this.photoN = 0;
    }
  },
};
void PI;
