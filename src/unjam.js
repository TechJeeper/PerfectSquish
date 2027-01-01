// The Biscuitcad PB&Unjam. If you own one, a clogged nozzle or a stuck color shows one button at the nozzle, and one click clears it.
import { count } from './stats.js';

export const Unjam = {
  canUnjam(f) { return this.has('unjam') && (f.t === 'clog' || f.t === 'jam'); },
  unjamBtn(f) {
    f.uj = 1; this.follow = true; this.rig.go(this.pr.faultView('blob')); const m = this.mark = document.createElement('button'); m.className = 'mark uj go'; m.dataset.a = 'unjam'; m.textContent = 'Unjam it'; document.getElementById('marks').append(m); this.toast(f.t === 'clog' ? 'The nozzle is clogged.' : 'The old color is stuck in the nozzle.', 4);
  },
  unjam() { if (!this.fault?.uj) return; count('unjam-used'); this.snd.start(); this.snd.play('pop'); this.endFault(true); },
};
