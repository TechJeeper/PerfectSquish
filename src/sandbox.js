// Sandbox: everything unlocked, nothing counted. It is a separate shop with its own storage, so the real one cannot be touched from here.
import { FILAMENTS, MACHINES, UPGRADES, GLUES, PLATES } from './data.js';
import { KITS } from './kits.js';
import { NOZ } from './nozzle.js';
import { count } from './stats.js';
import { MODELS } from './models.js';
import { thumbAttr } from './props.js';
import { LIB } from './studio.js';
import { SHOP, MODE, BOX, get } from './mode.js';
import { PARTS } from './build.js';
import { BPARTS } from './bubble.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const Sandbox = {
  // run on every load and every save, so new things are unlocked here too and nothing runs out
  boxFill(s) {
    if (!BOX) return s; if (!s.box) { Object.assign(s, { box: 1, calm: 1, machine: 'cubep', n: 50 }); try { const r = JSON.parse(get(SHOP) || '{}'); for (const k of ['name', 'mute', 'tier', 'mug', 'mugKeep']) if (r[k] !== undefined) s[k] = r[k]; } catch { } }
    const all = L => L.map(q => q.id); s.met = 1; s.money = 1e6; s.rep = 0; s.wear = 0; s.nozBad = ''; s.stars = []; s.fil = {}; s.wet = {}; s.jobs = []; s.stock = {}; s.bench = 0; s.sponsor = ''; s.seen = { shop: 1, community: 1 };
    s.owned = all(FILAMENTS); s.machines = all(MACHINES); s.up = all(UPGRADES); s.plates = all(PLATES.filter(p => p.price)); s.glue = Object.fromEntries(GLUES.map(g => [g.id, 99])); s.nz = NOZ.filter(n => n.price).map(n => n.d);
    for (const k of Object.keys(KITS)) ((s.kits ||= {})[k] ||= { kit: 1, parts: {}, done: 1 }).kit = 1; (s.ds ||= { kit: 1, parts: {}, w: 0, n: 0 }).kit = 1;
    s.mag = { step: 3, wait: 0, sq: 95, tune: 95, serial: 'MP.BOX', first: 1, parts: {}, ...s.mag }; for (const [k] of PARTS) s.mag.parts[k] ||= { s: 95, f: 'orange' }; s.bb = { step: 3, belt: 95, parts: {}, ...s.bb }; for (const [k] of BPARTS) s.bb.parts[k] ||= { s: 95, f: k === 'bbed' ? 'asaO' : 'teal' }; return s;
  },
  boxGo(on) { // the two shops never share a page: store this one, then open the other from scratch
    this.store(); try { if (on) localStorage.setItem(MODE, 'box'); else localStorage.removeItem(MODE); if ((get(MODE) === 'box') !== !!on) throw 0; } catch { return this.toast('This browser will not store anything, so the sandbox cannot open.', 5); }
    if (on) count('sandbox-open'); this.frozen = 1; this.modal(`<h2>${on ? 'Opening the sandbox' : 'Back to your shop'}</h2><p>One moment.</p>`); setTimeout(() => location.reload(), 250);
  },
  boxAsk() { this.modal(`<h2>Sandbox</h2><p>Every printer, filament, part and kit, unlocked. Print whatever you like. Nothing runs out.</p><p>There is no money and there are no orders. <b>Prints in here earn no achievements and no reputation.</b></p><p>Your shop stays exactly as it is, and you can go back at any time.${['prep', 'heat', 'first', 'printing', 'cool', 'pop', 'inspect'].includes(this.state) ? ' <b>The print you are making now will be lost.</b>' : ''}</p><div class="foot" style="padding:0;border:0"><button data-a="close">Not now</button><button class="go" data-a="boxon">Open the sandbox</button></div>`); },
  boxRow() { return BOX ? '<div class="bk"><h3>Sandbox</h3><p>You are in the sandbox. Your shop is waiting just as you left it.</p><div class="tog"><button data-a="boxoff">Back to my shop</button></div></div>' : '<div class="bk"><h3>Sandbox</h3><p>Everything unlocked, no money, no orders. Prints in there earn no achievements.</p><div class="tog"><button data-a="boxask">Open the sandbox</button></div></div>'; },
  boxCard() { const c = this.save.calm; return `<div class="shop boxc"><h3>Sandbox</h3><p>Everything is unlocked and nothing runs out. No money, no orders, no achievements.</p><div class="prow"><button data-a="calm" aria-pressed="${!c}">Printer problems: ${c ? 'off' : 'on'}</button><button data-a="boxoff">Back to my shop</button></div></div>`; },
  boxModels() { // the same library, without the shopkeeping
    const s = this.save, row = (k, by, a, extra = '') => `<div class="shop"><h3>${esc(MODELS[k].name)}</h3><p><img class="lt" alt="" ${thumbAttr(this.st, k, this.filsOf(k))}>${by}</p><button data-a="${a}" data-v="${k}" aria-label="Print ${esc(MODELS[k].name)}">Print</button>${extra}</div>`;
    return `${this.boxCard()}<h3>Library</h3>${Object.entries(LIB).filter(([k]) => MODELS[k]).map(([k, l]) => row(k, `by ${l.by}. ${MODELS[k].blurb || ''}`, 'mine')).join('')}<h3>Your designs</h3>${s.designs.map(d => row(d.id, d.s ? `Best score ${d.s}.` : 'Not printed yet.', 'mine', `<button class="sub" data-a="design" data-v="${d.id}">Edit design</button>`)).join('')}<button data-a="kinds">Design something new</button>${this.upsCard()}${this.kitTab()}`;
  },
  boxCalm() { const s = this.save; s.calm = s.calm ? 0 : 1; this.store(); this.snd.play('set'); const b = document.querySelector('#panel .body'), y = b.scrollTop; this.board('models'); document.querySelector('#panel .body').scrollTop = y; this.toast(s.calm ? 'Nothing will go wrong while it prints.' : 'Tangles, clogs and blobs are back. Good luck.', 4); },
};
