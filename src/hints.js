// A nudge for tabs the player has never opened. One at a time, tied to what just happened, easy to wave off.
const SHOP = { // the weakest part of the last print, and the cheapest thing that helps
  first: 'The first layer held that print back. The shop has glue from $4 and a sheet that grips.',
  clean: 'Those strings cost you points. The shop has a pocket torch that burns them off in one pass.',
  surface: 'Parts that cool the plastic or steady the printer make smoother walls. Look under Shop, Parts.',
  accuracy: 'Corners a bit off? The shop has parts that keep the printer steady.',
  time: 'Cutting it close on time? The shop has faster nozzles and faster printers.',
};
const LOW = 80; // a part of the score under this is worth a tip

export const Hints = {
  seenS() { // shops from before this existed: work out where they have been
    const s = this.save; return s.seen ||= { shop: s.up?.length || s.machines?.length > 1 || s.owned?.length > 2 || s.plates?.length || Object.keys(s.glue || {}).length ? 1 : 0, community: s.askI || Object.keys(s.fests || {}).length || s.zz?.done ? 1 : 0 };
  },
  sawTab(tab) { const k = ['printers', 'parts', 'filament', 'kits'].includes(tab) ? 'shop' : tab, q = this.seenS(); if (k in q && !q[k]) { q[k] = 1; this.store(); } },
  newTab(k) { const s = this.save, q = this.seenS(); return k === 'printers' ? s.n >= 1 && !q.shop : k === 'community' ? s.n >= 2 && !q.community : false; },
  hint(g) { // [tab, button, text] or nothing
    const s = this.save, q = this.seenS(); if (s.n < (s.hintN || 0)) return null; const v = g?.v || {}, low = Object.keys(v).filter(k => v[k] < LOW && SHOP[k]).sort((a, b) => v[a] - v[b])[0];
    if (!q.shop && s.n >= 1 && (low || s.n >= 2)) return ['parts', 'See the shop', low ? SHOP[low] : `You have $${s.money} to spend. The shop sells glue, tools and filament that make the next print easier.`];
    if (!q.community && s.n >= 2) return s.asks ? ['community', 'Open Community', 'Somebody in the Community is stuck on a bad print. Help them out for 3 reputation. You need reputation to get into the fests.'] : ['community', 'Open Community', 'The fests, the live shows and your own stream are under Community. That is where you earn reputation between orders.'];
    if (this.setDot()) return ['kits', 'See Print Sets', 'New in the shop: Print Sets. Print two or three parts, put them together, and you have a thing that works.'];
    return null;
  },
  hintCard(g) { const h = this.save.box ? null : this.hint(g); return h ? `<div class="hint"><p>${h[2]}</p><div><button data-a="hintgo" data-v="${h[0]}">${h[1]}</button><button class="lnk" data-a="hintno">Later</button></div></div>` : ''; },
  hintGo(v) { this.act('board'); this.board(v); },
  hintNo() { this.save.hintN = this.save.n + 2; this.store(); document.querySelector('#panel .hint')?.remove(); },
};
