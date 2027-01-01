// Glow in the dark: the UV light over a finished print, and the nozzle the glowing powder needs.
import * as THREE from 'three';
import { UPGRADES, hardOnly } from './data.js';
import { glowK } from './filament.js';

const { min, max } = Math, $ = id => document.getElementById(id), VIOLET = new THREE.Color(0x3a10ff), LOOK = { inspect: 1, report: 1, kit: 1 };
export const Uv = {
  // every roll that goes into this print
  rollsIn() { const c = this.csel || [this.fsel.id, ...((this.SR || this.R)?.sw || []).map(s => s.f)]; return c.map(i => this.fil(i)); },
  gritty() { return this.rollsIn().some(hardOnly); },
  hardBox() {
    const p = this.price(UPGRADES.find(u => u.id === 'hard')), poor = this.save.money < p;
    this.modal(`<h2>This needs a hardened nozzle</h2><p>${this.rollsIn().some(f => f?.cf) ? 'This filament is full of chopped carbon fiber, and it cuts into brass.' : 'What glows in this filament is a ground-up mineral, and it is harder than brass.'} It would sand your nozzle wide open in a few prints. Hardened steel shrugs it off.</p>${poor ? `<p class="need"><b>$${p - this.save.money} to go.</b> Until then, any other roll will do.</p>` : ''}<div class="foot" style="padding:0;border:0"><button data-a="close">Not yet</button><button class="go" data-a="hardbuy" ${poor ? 'disabled' : ''}>Fit one, $${p}</button></div>`);
  },
  hardBuy() {
    const s = this.save, p = this.price(UPGRADES.find(u => u.id === 'hard')); if (this.has('hard') || s.money < p) return; s.money -= p; s.up.push('hard'); this.store(); this.purse(); $('modal').hidden = true;
    this.snd.play('crack', .4); setTimeout(() => this.snd.play('set'), 250); this.toast('Hardened steel, fitted. Ready to glow.', 4); if (this.state === 'slice') { this.repanel(); this.showEst(); }
  },
  // only for prints with something in them that glows
  uvBtn() { return !this.lit().length ? '' : `<button data-a="uv" class="${this.uv ? 'on' : ''}" aria-pressed="${!!this.uv}">${this.uv ? 'Room light' : 'UV light'}</button>`; },
  uvNote() { return !this.lit().length ? '' : `<p class="uvT" ${this.uv ? '' : 'hidden'}>${this.csel || this.R?.sw ? 'Only the glow colors light up. The rest stays dark.' : 'A UV light charges it in seconds.'}</p>`; },
  lit() { if (this.state === 'kit') return this.kitRolls().filter(f => f?.glow); const c = this.cols || [this.cf ? this.fil(this.cf) : this.fsel, ...(this.R?.sw || []).map(s => this.fil(s.f))]; if (!c.some(f => f?.glow)) return []; const on = this.cols && this.R ? new Set(this.R.paths.map(p => p.tool)) : null; return c.filter((f, i) => f?.glow && (!on || on.has(i))); },
  uvFlip() {
    if (!LOOK[this.state] || !this.uv && !this.lit().length) return; this.uv = this.uv ? 0 : 1; this.snd.play('click'); this.photoN = 0;
    for (const b of document.querySelectorAll('[data-a="uv"]')) b.outerHTML = this.uvBtn(); for (const e of document.querySelectorAll('.uvT')) e.hidden = !this.uv; document.querySelector('#panel [data-a="uv"]')?.focus({ preventScroll: true });
  },
  uvTick(dt) {
    let o = this.uvS; if (!this.uv && !o) return; const st = this.st, gone = !LOOK[this.state]; if (gone) this.uv = 0;
    if (!o) { // remember the room as it was
      const lamps = []; st.scene.traverse(m => { for (const q of [].concat(m.material || [])) if (q.emissiveIntensity > 2 && !lamps.some(l => l[0] === q)) lamps.push([q, q.emissiveIntensity]); });
      const L = this.lit(), c = new THREE.Color(0, 0, 0); for (const f of L) c.add(new THREE.Color(f.glow === 'rainbow' ? '#8fffd0' : f.glow)); if (L.length) c.multiplyScalar(1 / L.length);
      o = this.uvS = { bl: st.pipe.mOut.uniforms.uBloom.value, k: 0, g: 0, key: st.key.intensity, kc: st.key.color.clone(), rim: st.rim.intensity, env: st.scene.environmentIntensity, wc: st.work.color.clone(), wi: st.work.intensity, lamps, c, n: L.length ? max(...L.map(f => f.gk || 1)) : 0 };
    }
    const to = this.uv ? 1 : 0, k = gone ? 0 : to ? min(1, o.k + dt * 2.4) : max(0, o.k - dt * 2.4), g = gone ? 0 : to ? min(1, o.g + dt * k * .8) : max(0, o.g - dt * 3);
    if (k === o.k && g === o.g && !gone) return; o.k = k; o.g = g; this.photoN = 0; const e = k * k * (3 - 2 * k), glow = g * (2 - g), dim = 1 - e, w = st.work;
    st.key.intensity = o.key * (dim + .3 * e); st.key.color.copy(o.kc).lerp(VIOLET, e); st.rim.intensity = o.rim * dim; st.scene.environmentIntensity = o.env * (dim + .022 * e); for (const [m, i] of o.lamps) m.emissiveIntensity = i * (dim + .02 * e); glowK.value = glow; st.pipe.mOut.uniforms.uBloom.value = o.bl * (1 + 2.4 * glow * e);
    if (k < .5) { if (o.moved) { o.moved = 0; st.hangLight(); o.wi = w.intensity; w.color.copy(o.wc); } w.intensity = o.wi * max(0, 1 - 2 * k); }
    else { if (!o.moved) { o.moved = 1; w.removeFromParent(); st.scene.add(w); w.position.set(400, max(16, (this.kitG ? this.kitG.userData.h : this.R.height) * .55), 170); w.distance = 520; w.color.copy(o.c); } w.intensity = 1900 * o.n * glow * (2 * k - 1); }
    if (!k && !g && !this.uv) { st.key.intensity = o.key; st.key.color.copy(o.kc); st.rim.intensity = o.rim; st.scene.environmentIntensity = o.env; for (const [m, i] of o.lamps) m.emissiveIntensity = i; w.intensity = o.wi; w.color.copy(o.wc); glowK.value = 0; st.pipe.mOut.uniforms.uBloom.value = o.bl; this.uvS = null; }
  },
};
