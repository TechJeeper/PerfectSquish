// CoolMakes: the community's favorite show. Send in a print, see it on the next episode,
// and get good enough at it and they will want to talk to you.
import { MODELS } from './models.js';
import { thumb } from './props.js';
import { FILAMENTS } from './data.js';
const { min, max, random, round } = Math, $ = id => document.getElementById(id);
const pick = a => a[random() * a.length | 0];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const HOSTS = ['Cal', 'Jose', 'Tim'], host = i => HOSTS[i % 3]; // who speaks first moves on by one every episode
// other people's prints on the same episode: model, filament, maker, line
const GUESTS = [
  ['gyroid', 'galaxy', 'minimal_surface', 'It holds nothing, it does nothing, and I need four of them.'], ['vase', 'teal', 'cinder.and.slip', 'No supports, no seam that I can find, and no flowers either.'],
  ['toadstool', 'red', 'mossworks', 'Printed upright. In one go. Without crying, apparently.'], ['tug', 'ocean', 'dry_dock_dana', 'It does not float. We checked. We are sorry, Dana.'],
  ['gear', 'white', 'toothfully_yours', 'Sixty hours of design work, so it can go round.'], ['rocket', 'macaw', 'ada_and_dad', 'Ada is nine, and her layer lines are better than yours.'],
  ['hook', 'teal', 'hangry_hanna', 'It is a hook. It is a very, very good hook.'], ['cube', 'orange', 'calib_ration', 'Twenty point zero zero. Somebody check on this person.'],
  ['dragon', 'teal', 'Built_under_Bot', 'It is a dragon. It is made of rope. We have eleven on order.'], ['pod', 'orange', 'Verrari3d', 'It started as one drawer. We can no longer see the wall.'], ['heep', 'ocean', 'Wreckemdude', 'It rolled off the plate, off the desk, and under the fridge. Five stars.'],
  ['druid', 'teal', 'Wrekster', 'He has been judging us since the cold open. We think he is right.'],
  ['toasty', 'macaw', 'KarenWowDesigns', 'It brought its own toast. That is more than any other guest has done.'],
  ['peony', 'red', 'BizLiz', 'It is two millimeters thick, and it still has more depth than any of us.'],
  ['rigid', 'orange', 'K2_Heaven', 'We dropped it down the studio stairs. The stairs have asked for a day off.'],
  ['vase7', 'berry', 'StubblePrinter', 'The name is Vase. Spiral Vase. It expects you to dust.'],
  ['wacky', 'red', 'ZombieHamster', 'Eleven bins, and every one of them already has a single mystery screw in it.'],
];
const LOVE = ['Look at those walls. I would like to live in there.', 'Pause it. Zoom in. No, further. There is nothing wrong with it.', 'I held this for eleven minutes and missed a meeting.', 'My own version of this is in the bin. Next to my dignity.'], LIKE = ['A lovely one. There is a string on the back, and we forgive it.', 'Good print. Honest print. A print you could take home to your parents.'];
// q: question, o: [answer, points, what the hosts say]
const TALK = [
  { q: s => `You have shipped ${s.n} orders from one bench. What is the secret?`, o: [['Clean plate, dry filament, and watching the first layer', 3, 'Write that on a mug.'], ['Expensive printers', 1, 'Our sponsors love this answer.'], ['I do not sleep', 2, 'Neither do we. It shows.']] },
  { q: s => s.saved ? `We heard you have rescued ${s.saved} print${s.saved > 1 ? 's' : ''} in mid-air. What goes through your head?` : 'What goes through your head when a print starts to fail?', o: [['Pause, breathe, find the cause, then fix it', 3, 'I usually go straight to screaming.'], ['Hit it', 0, 'Our lawyer would like a word.'], ['Mostly the word “no”', 2, 'Relatable. Clip that.']] },
  { q: () => 'Show us your worst failure. Everybody has one.', o: [['Hold up the spaghetti, proudly', 3, 'It is beautiful. Is it for sale?'], ['Say you have never had one', 0, 'The chat is typing. The whole chat.'], ['Blame the cat', 2, 'The cat has declined to comment.']] },
  { q: () => 'Somebody at home just opened their first printer. What do you tell them?', o: [['Print something small, and print it twice', 3, 'Somebody at home is nodding.'], ['Buy a second one', 2, 'This is how it starts.'], ['Send it back', 0, 'We are going to lose the sponsor.']] },
  { q: () => 'Quick one. Glue stick, yes or no?', o: [['Only when the plastic needs it', 3, 'Diplomatic. And correct.'], ['Yes. On everything. On toast', 2, 'We have found our next host.'], ['No comment', 1, 'Coward. Lovely print, though.']] },
  { q: () => 'You can only keep one infill for the rest of your life. Go.', o: [['Gyroid', 3, 'The people’s infill.'], ['100% solid', 1, 'See you in nine days.'], ['Grid, and I like the clicking', 2, 'You need help, and also a podcast.']] },
];
const views = n => n >= 1000 ? (n / 1000).toFixed(n < 1e4 ? 1 : 0) + 'K' : '' + n;
const NEED = 75, IVREP = 60, IVFEAT = 2, GAP = 8;

export const CoolMakes = {
  cm() { return this.save.cm ||= { ep: 212, feat: 0, sub: '', shown: [], iv: 0, next: 0 }; },
  cmFil(k) { const [, c] = k.split(':'), one = f => this.fil(f) || FILAMENTS[0]; return c ? c.split(',').map(one) : one(this.save.best[k]?.f); },
  cmImg(k) { return this.isKit(k) ? this.showImg(k) : thumb(this.st, k.split(':')[0], this.cmFil(k)); },
  cmCanTalk() { const c = this.cm(), s = this.save; return c.feat >= IVFEAT && s.rep >= IVREP && s.n >= c.next; },
  cmCard() {
    const s = this.save, c = this.cm(), wait = c.sub, talk = this.cmCanTalk(), last = c.last;
    const t = s.n < 2 ? 'The show about prints made by people like you. Ship two orders, then send them one.' : talk ? `Cal, Jose and Tim want you on the show. Bring your worst failure.` : wait ? `They have your ${esc(this.showName(wait) || 'print')}. The next episode airs when you ship your next order.` : `Send in a print and see if it makes the next episode.${c.feat ? ` Featured ${c.feat} time${c.feat > 1 ? 's' : ''}.` : ''}${c.iv ? '' : c.feat < IVFEAT ? ` Two features and ${IVREP} reputation get you an interview.` : s.rep < IVREP ? ` An interview needs ${IVREP} reputation.` : ''}`;
    return `<div class="shop cool"><h3>CoolMakes</h3><p>${t}</p><button data-a="${talk ? 'cmtalk' : 'cmpick'}" class="${talk ? 'go' : ''}" ${talk || s.n >= 2 && !wait ? '' : 'disabled'}>${talk ? 'Go on' : wait ? 'Sent' : 'Send'}</button>${last?.k && this.showName(last.k) ? '<button class="sub" data-a="cmwatch">Watch your last episode</button>' : ''}</div>`;
  },
  cmPick() {
    const c = this.cm(), B = this.showList(), nu = B.filter(([k]) => !c.shown.includes(k));
    this.modal(`<h2>Send a print to CoolMakes</h2><p>They like clean work: ${NEED} points or better has a chance, 85 is as good as in. Each print can only be shown once.</p>${nu.length ? nu.slice(0, 6).map(([k, v]) => `<button class="job" data-a="cmsend" data-v="${esc(k)}"><img alt="" src="${this.cmImg(k)}"><h3>${esc(this.showName(k))}</h3><span class="pay">${v.s}<small>your best score</small></span></button>`).join('') : '<p>They have already shown everything you have made. Print something new.</p>'}<button data-a="close">Not now</button>`);
  },
  cmSend(k) { if (!this.showOf(k)) return; this.cm().sub = k; this.store(); $('modal').hidden = true; this.snd.play('set'); this.toast('In the mail to CoolMakes. The next episode airs when you ship an order.', 4); this.board('community'); },
  // a shipped order is a week on the show's calendar
  cmShip() {
    this.cmHit = 0; const c = this.cm(), k = c.sub, s = this.save; if (!k) return ''; c.sub = ''; c.ep++; const b = this.showOf(k), m = k.split(':')[0]; if (!b || !this.showName(k)) return '';
    const nm = esc(this.showName(k)), ok = b.s >= 85 || b.s >= NEED && random() < .65; if (!ok) return `<div class="news"><p>CoolMakes episode ${c.ep} is out, without your ${nm}. ${b.s < NEED ? `They want ${NEED} points or better.` : 'So close. Send it again.'}</p></div>`;
    this.cmHit = 1; const v = round((900 + s.rep * 45) * (b.s / 80) ** 3 * (.8 + random() * .5)), rep = b.s >= 92 ? 8 : 5; c.feat++; c.shown.push(k); s.rep += rep; c.last = { k, ep: c.ep, s: b.s, v, l: b.s >= 90 ? pick(LOVE) : pick(LIKE), g: [...GUESTS.keys()].filter(i => GUESTS[i][0] !== m).sort(() => random() - .5).slice(0, 2) };
    const q = s.stock[m]; let sold = ''; if (q?.n > 0 && !q.bad) { const n = min(q.n, 3), $$ = n * this.priceOf(m); q.n -= n; s.money += $$; sold = ` Viewers bought ${n} from your stall, $${$$}.`; }
    return `<div class="news"><p><b class="good">Your ${nm} is on CoolMakes.</b> ${views(v)} views, +${rep} reputation.${sold}${this.cmCanTalk() && !c.iv ? ' They want to interview you too. See Community.' : ''}</p><button data-a="cmwatch">Watch the episode</button></div>`;
  },
  cmFrame(img, lower, sub, live) { return `<div class="cms"><b class="cml">COOL<i>MAKES</i></b><span class="cmr">${live}</span>${img}<div class="cmt"><b>${lower}</b><span>${sub}</span></div></div>`; },
  cmWatch(i = 0) {
    const L = this.cm().last; if (!L) return; const A = [...L.g.map(n => { const g = GUESTS[n]; return { img: thumb(this.st, g[0], MODELS[g[0]].hue ? MODELS[g[0]].colours.map(c => this.fil(c)) : FILAMENTS.find(f => f.id === g[1]) || FILAMENTS[0]), t: MODELS[g[0]].name, by: g[2], l: g[3] }; }), { img: this.cmImg(L.k), t: this.showName(L.k) || 'Print', by: this.save.name || 'a tiny print shop', l: L.l, me: 1 }], a = A[i];
    this.modal(`${this.cmFrame(`<img src="${a.img}" alt="${esc(a.t)}">`, esc(a.t), `made by ${esc(a.by)}`, `Episode ${L.ep}`)}<div class="say"><p><b>${host(L.ep + i)}</b><br>${a.l}</p>${a.me ? `<p><b>${host(L.ep + i + 1)}</b><br>${pick(['And that is why we make this show.', 'Can we keep it? I am asking for the shelf behind me.', 'I had notes. I do not need the notes.'])}</p><p><b>${host(L.ep + i + 2)}</b><br>${pick(['Send us more. That is not a request.', 'Right. I am going home to level my bed.', 'Nobody touch it. I said nobody.'])}</p>` : ''}</div>${a.me ? `<p class="good">${views(L.v)} views</p><button class="go" data-a="close">Done</button>` : `<button class="go" data-a="cmwatch" data-v="${i + 1}">Next print</button>`}`); this.snd.play(a.me ? 'done' : 'knob');
  },
  // ---- the interview, with your own bench as the webcam picture
  cmTalk() {
    if (!this.cmCanTalk()) return; const c = this.cm(); this.modal('<p>Connecting your webcam</p>');
    setTimeout(() => { let cam = ''; try { cam = this.shot(640, 360, 6).toDataURL('image/jpeg', .85); } catch { } const o = c.iv ? 1 + (c.iv - 1) * 3 : 0, n = TALK.length; this.iv = { cam, i: 0, pts: 0, q: [0, 1, 2].map(j => TALK[(o + j + (c.iv ? 2 : 0)) % n]), ep: ++c.ep }; this.store(); this.cmAsk(); }, 60);
  },
  cmAsk(note = '') {
    const V = this.iv, Q = V.q[V.i], o = Q.o.map((a, i) => i).sort(() => random() - .5);
    this.modal(`${this.cmFrame(V.cam ? `<img class="cam" src="${V.cam}" alt="Your workbench on the webcam">` : '', this.nm('Our guest'), 'maker, one very busy bench', `Episode ${V.ep}`)}<div class="say">${note}<p><b>${host(V.ep + V.i)}</b><br>${esc(Q.q(this.save))}</p></div><div class="opts">${o.map(i => `<button data-a="cmans" data-v="${i}">${esc(Q.o[i][0])}</button>`).join('')}</div>`);
  },
  cmAns(i) {
    const V = this.iv; if (!V) return; const Q = V.q[V.i], a = Q.o[i]; if (!a) return; V.pts += a[1]; const who = host(V.ep + V.i + 2); V.i++; this.snd.play(a[1] > 1 ? 'set' : 'knob'); const note = `<p><b>${who}</b><br>${esc(a[2])}</p>`; if (V.i < V.q.length) return this.cmAsk(note);
    const s = this.save, c = this.cm(), k = V.pts / (V.q.length * 3), v = round((4000 + s.rep * 90) * (.5 + k)), rep = c.iv ? round(4 + 8 * k) : round(8 + 14 * k), cash = round((c.iv ? 15 : 30) + 50 * k); c.iv++; c.next = s.n + GAP; s.money += cash; this.iv = null; this.addRep(rep); this.store(); this.purse(); this.snd.play('cash');
    this.modal(`${this.cmFrame(V.cam ? `<img class="cam" src="${V.cam}" alt="">` : '', this.nm('Our guest'), `${views(v)} views`, `Episode ${V.ep}`)}<div class="say">${note}</div><h2>${k > .85 ? 'They want you back' : k > .5 ? 'A good episode' : 'The comments are lively'}</h2><p>+${rep} reputation, and $${cash} from people who came to look at your shop.</p><button class="go" data-a="commu">Done</button>`);
  },
};
