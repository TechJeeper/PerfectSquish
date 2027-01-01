import { BOX } from './mode.js';
// Anonymous play counts through GoatCounter. Only the fixed labels below are ever sent:
// never a player's name, anything they typed, or what they called a design.
const Q = []; let on = 0, tries = 0;
const flush = () => {
  const g = window.goatcounter; if (!g?.count) { if (++tries < 40) return void setTimeout(flush, 1500); Q.length = 0; on = 0; return; } // blocked or offline: forget it
  const e = Q.shift(); if (!e) { on = 0; return; } try { g.count({ path: e, title: e.replace(/-/g, ' '), event: true }); } catch { } setTimeout(flush, 350);
};
export const count = e => { if (BOX) { if (e === 'print-shipped') e = 'sandbox-print'; else if (!e.startsWith('sandbox')) return; } if (Q.length > 30) return; Q.push(e); if (!on) { on = 1; tries = 0; setTimeout(flush, 50); } };

const MODEL = new Set(['cube', 'tug', 'hook', 'vase', 'toadstool', 'gear', 'gyroid', 'rocket', 'fisher', 'dragon', 'pod', 'heep', 'wacky', 'vase7', 'rigid', 'toasty', 'druid', 'peony', 'ny27', 'phone']), NET = ['x', 'facebook', 'bluesky', 'threads', 'reddit', 'whatsapp'];
const kind = j => j?.own ? 'own-print' : MODEL.has(j?.model) ? j.model + (j.multi ? '-colour' : '') : 'custom';
export function watch(P) {
  const after = (n, f) => { const o = P[n]; if (!o) return; P[n] = function (...a) { const live = this.live, fault = this.fault, r = o.apply(this, a); try { f.call(this, a, { live, fault }); } catch { } return r; }; };
  after('act', function ([a, v]) {
    if (a === 'open') count('play-open-shop'); else if (a === 'take') count('order-' + kind(this.job)); else if (a === 'retry' || a === 'redo') count('print-try-again');
    else if (a === 'print' && this.state !== 'slice') { count('print-start-' + kind(this.job)); count('printer-' + this.mc.id); if (this.cfg.infill) count('infill-' + this.cfg.pat); if (this.R?.copies > 1) count('copies-' + this.R.copies); if (this.glue) count('adhesive-' + this.cfg.glue); if (this.cfg.dia && this.cfg.dia !== .4) count('nozzle-' + this.cfg.dia); }
    else if (a === 'shnet') count('share-' + NET[+v]); else if (['shnat', 'shcopy', 'shsave', 'shclip', 'shlink'].includes(a)) count('share-' + { shnat: 'phone-menu', shcopy: 'copy-picture', shsave: 'save-picture', shclip: 'clip', shlink: 'copy-link' }[a]);
    else if (a === 'deco') count('decorate-open'); else if (a === 'dbuy') count('decorate-buy-' + this.dSpot); else if (a === 'buyN' && this.save.nz?.includes(+v)) count('buy-nozzle-' + v); else if (a === 'buyG' && this.save.glue?.[v]) count('buy-adhesive-' + v); else if (a === 'pause') count(this.pz ? 'print-pause' : 'print-resume'); else if (a === 'install') count('app-install-prompt'); else if (a === 'apptipno') count('app-tip-dismissed'); else if (a === 'reply') count('chat-help-answer');
  });
  after('ship', function () { const t = this.lastG?.tot || 0; count('print-shipped'); count(`score-${t >= 92 ? 5 : t >= 80 ? 4 : t >= 66 ? 3 : t >= 50 ? 2 : 1}-stars`); });
  after('failed', () => count('print-spaghetti'));
  after('endFault', function ([ok], b) { if (b.fault) count(`fault-${b.fault.t}-${ok ? 'fixed' : 'missed'}`); });
  after('golive', function (a, b) { if (!b.live && this.live) count('stream-start'); });
  after('cmSend', () => count('coolmakes-send')); after('cmShip', function () { if (this.cmHit) count('coolmakes-featured'); }); after('cmTalk', function () { if (this.cmCanTalk()) count('coolmakes-interview'); });
  after('refill', function ([id]) { if (this.left(id) > 149) count('buy-roll-' + id); }); after('bagDone', function ([v]) { if (v === 'open' || v === 'stab') count('bag-' + v); }); after('runOut', () => count('print-roll-empty'));
  after('msOpen', () => count('makerset-watch')); after('msFix', () => count('makerset-spaghetti')); after('msAns', ([i]) => count(`makerset-answer-${i ? 'wrong' : 'right'}`));
  after('zzOpen', () => count('zednzee-watch')); after('zzEnd', () => count('zednzee-finished')); after('evPick', ([k]) => count('fest-event-' + k)); after('dsBuy', function () { if (this.ds().kit) count('buy-deathsmasher'); }); after('dsPrint', () => count('deathsmasher-part')); after('kitBuy', function ([k]) { if (this.kitS(k).kit) count('buy-kit-' + k); });
  after('swok', () => count('color-swap')); after('buyPlate', ([k]) => count('buy-plate-' + k)); after('newNoz', () => count('blob-of-death')); after('under', () => count('look-underneath'));
  after('publish', () => count('design-publish'));
  after('festTable', function () { if (this.fcount !== this.fp) { this.fcount = this.fp; count('fest-enter-' + this.ff.id); } });
  after('festEnd', function () { count(`fest-${this.ff.id}-${this.save.fests[this.ff.id] === 1 ? 'won' : 'finished'}`); });
  // anything newly owned or earned shows up when the shop is saved
  let seen = null; const KEYS = { machines: 'buy-printer-', up: 'buy-part-', owned: 'buy-filament-', ach: 'achievement-' }, snap = s => Object.fromEntries(Object.keys(KEYS).map(k => [k, [...(s[k] || [])]]));
  const boot = P.menu; P.menu = function (...a) { seen ||= snap(this.save); return boot.apply(this, a); };
  after('store', function () { if (seen) for (const k in KEYS) for (const id of this.save[k] || []) if (!seen[k].includes(id)) count(KEYS[k] + id); if (seen) seen = snap(this.save); });
  addEventListener('click', e => { const q = e.target.closest?.('.sup a'); if (q) count(q.className === 'mer' ? 'link-merch' : 'link-coffee'); });
  addEventListener('appinstalled', () => count('app-installed'));
}
