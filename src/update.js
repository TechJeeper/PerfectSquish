// The installed game opens from its saved copy. On launch, ask the site whether there is a newer one and move to it before anything is on the bench.
const KEY = 'perfect-squish-upd', wait = ms => new Promise(r => setTimeout(r, ms));
const lately = () => { try { return Date.now() - (+sessionStorage.getItem(KEY) || 0) < 60000; } catch { return true; } }; // never reload twice in a row
const again = () => { if (lately()) return false; try { sessionStorage.setItem(KEY, Date.now()); if (!sessionStorage.getItem(KEY)) return false; } catch { return false; } location.reload(); return true; };
const settled = w => new Promise(ok => { const f = () => { if (w.state === 'activated') ok(true); else if (w.state === 'redundant') ok(false); }; w.addEventListener('statechange', f); f(); });
let last = 0;

export const Update = {
  // true: a new version is in and the page is reloading
  async updateFirst(say) {
    try {
      const S = navigator.serviceWorker; if (!S?.controller || !navigator.onLine || window.claude) return false; last = Date.now();
      const reg = await Promise.race([S.getRegistration(), wait(1000)]); if (!reg) return false;
      reg.addEventListener('updatefound', () => this.fresh ||= settled(reg.installing).then(ok => { this.freshIn = ok; if (!ok) this.fresh = null; if (ok && this.booted) this.updateNow(); return ok; }));
      const up = reg.update().catch(() => { }); await Promise.race([up, wait(2500)]); // a slow connection does not hold up the start
      const w = reg.installing || reg.waiting; if (w && !this.fresh) this.fresh = settled(w).then(ok => this.freshIn = ok);
      if (!this.fresh || lately()) return false;
      say('Getting the new version'); return !!await Promise.race([this.fresh, wait(15000)]) && again();
    } catch (e) { console.warn(e); return false; }
  },
  updateNow() { if (this.freshIn && this.state === 'menu' && $modal().hidden && !document.getElementById('log')?.open) again(); }, // only from the title screen, so a print is never lost
  updateLater() { // an installed game can sit in the background for days, so look again when it comes back
    document.addEventListener('visibilitychange', () => { if (document.hidden || Date.now() - last < 6e5 || !navigator.onLine) return; last = Date.now(); navigator.serviceWorker?.getRegistration().then(r => r?.update()).catch(() => { }); });
  },
};
const $modal = () => document.getElementById('modal');
