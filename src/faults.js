// When something goes wrong you hear and see a symptom, and have to work out what it is before you can fix it.
import { letGo } from './core.js';
import { hotMat } from './data.js';
import * as THREE from 'three';
import { T } from './slicer.js';
import { count } from './stats.js';
const $ = i => document.getElementById(i), pick = a => a[Math.random() * a.length | 0];
const CLUE = {
  tangle: ['Click, click, click from the extruder, and the spool has stopped turning.', 'The walls are going thin, and the filament is pulled tight as a guitar string.', 'The spool jerks, sticks, then jerks again. Hardly any plastic is coming out.', 'The last two layers look like lace, and the spool is not moving.'],
  blob: ['Something dark is riding along on the nozzle and smearing the top layer.', 'It smells burnt, and there are brown flecks in the last few layers.', 'The nozzle leaves a dark, shiny groove every time it crosses the part.', 'Little brown crumbs are baked into the top surface.'],
  belt: ['A low flapping sound every time the head changes direction.', 'The last few layers have crept a hair to the right.', 'Corners that lined up ten layers ago are stepping sideways.', 'Up and down the walls are clean. Left to right they have a step.'],
  lift: ['Tick. The nozzle catches the same corner on every pass.', 'You could slide a sheet of paper under one corner of the part.', 'The base has a shadow under it that was not there before.', 'The part rocks very slightly when the nozzle passes over one end.'],
  ridge: ['Tick, tick, tick, but only while it fills the middle. The walls are silent.', 'The head shudders every time it crosses its own infill lines.', 'There is a small bump wherever two infill lines meet, and the nozzle is clipping them.', 'The walls are perfect. The infill looks rough and torn.'],
  fan: ['It has gone quiet. One of the fans on the print head is not spinning.', 'The fan hum has stopped. New layers stay soft and shiny, and the edges are starting to droop.', 'No breeze under the nozzle. The plastic is not setting before the next layer lands.', 'There is a strand of plastic wound around one of the little fans, and it has stopped.'],
  clog: ['The lines are getting thinner, but the spool is turning freely.', 'The plastic curls to one side as it leaves the nozzle, thin as a hair.', 'Rough, starved walls. The filament moves easily, so the trouble is further down.', 'It is laying down less and less, and nothing is pulling on the spool.'],
  jam: ['The feeder, the box with the spools, whirs, stops and whirs again. The old color is still coming out.', 'That is the wrong color. The swap never finished.', 'The old color never pulled back out, so the next color cannot get in.'],
  support: ['The support, the throwaway plastic holding up the overhang, sways every time the nozzle goes by.', 'Part of the support has cracked loose at the bottom and is leaning out.', 'Creak. The part is solid, but something next to it is about to fall over.'],
};
// for the very first one, said plainly
const SAY1 = { tangle: 'the filament is stuck.', blob: 'the nozzle is dirty.', belt: 'a belt is loose.', lift: 'a corner is coming off the plate.', ridge: 'the infill is going too fast.', fan: 'a strand of plastic has stopped the fan that cools the print.', clog: 'something is stuck inside the nozzle.', jam: 'the old color is stuck in the feeder, so the new one cannot get in.', support: 'a piece of support has come loose.' };
const DO = { tangle: 'Free the spool', blob: 'Wipe the nozzle', belt: 'Tension the belt', lift: 'Glue the corner down', ridge: 'Slow the infill down', fan: 'Clear the obstruction from the fan', clog: 'Unclog the nozzle', jam: 'Reload the color', support: 'Glue the support back down', slow: 'Turn the fan down', temp: 'Make the nozzle 10 °C hotter' };
const NO = { tangle: 'The spool spins freely. Not that.', blob: 'The nozzle is shiny. Not that.', belt: 'The belt is tight as a drum. Not that.', lift: 'Every corner is flat on the plate. Not that.', ridge: 'The infill is lying flat. Not that.', fan: 'The fans are all spinning. Not that.', clog: 'Plastic flows straight through. Not that.', jam: 'The right color is loaded. Not that.', support: 'The supports are solid. Not that.', slow: 'Nothing changes. Not that.', temp: 'The nozzle is hotter, and nothing changed. Not that.' };
const NEW = ['fan', 'clog', 'jam', 'support'], UNFAIR = { clog: ['temp', 'tangle', 'blob'], tangle: ['clog', 'jam'], blob: ['clog'], jam: ['tangle', 'clog'], ridge: ['clog', 'temp', 'tangle'], fan: ['temp', 'slow', 'tangle'], support: ['lift'], lift: ['support'] };
const AS = { ridge: 'blob', clog: 'blob', fan: 'blob', jam: 'tangle', support: 'lift' }; // where on the machine to look
const WON = { tangle: 'Filament is running free again.', blob: 'Nozzle clean.', belt: 'Belt tight. No shift.', lift: 'Stuck back down.', ridge: 'Infill slowed down. The nozzle clears the bumps.', fan: 'The fan is spinning again.', clog: 'The clog shot out. Full flow again.', jam: 'Reloaded. That is the right color.', support: 'The support is standing firm again.' };
const LOST = { tangle: 'It starved for a few layers.', blob: 'The blob dropped onto the print.', belt: 'The belt skipped. Everything above is shifted.', lift: 'The corner stayed up.', ridge: 'The ridges are getting dragged into the top.', fan: 'The fan stopped for a while, so a few layers are soft. It is spinning again, and the print carries on.', clog: 'It printed thin for a few layers, then the clog melted. The print carries on.', jam: 'A few layers came out in the wrong color. The right one is back now.', support: 'The support fell over, so the part above it will sag. You can still finish the print.' };
export const WHY = { tangle: 'The filament got stuck', blob: 'The nozzle got dirty', belt: 'A belt slipped', lift: 'A corner lifted', ridge: 'The nozzle hit the infill', fan: 'The cooling fan stopped', clog: 'The nozzle clogged', jam: 'A color change got stuck', support: 'A support fell over' };
const SIDE = [-.35, -.94]; // supports break off on the side you are looking at (plate x, y)
export const Faults = {
  FIX: { tangle: 'Free the tangle', blob: 'Wipe the nozzle', belt: 'Turn the tensioner', lift: 'Glue it down', ridge: 'Slow the infill', fan: 'Clear the fan', clog: 'Heat it and push', jam: 'Pull it back and reload', support: 'Glue it back down' },
  diagnose(f) {
    if (this.canUnjam(f)) return this.unjamBtn(f);
    f.limit += this.save.saved ? 7 : 20; this.follow = true; this.rig.min = 36; this.rig.go({ d: f.t === 'support' || f.t === 'fan' ? 250 : this.pr.o ? 210 : 190, a: f.t === 'lift' || f.t === 'fan' && this.pr.fan2 ? -.75 : -.45, p: .2, f: 30 });
    // the first of each newer kind says what it is. Wrong answers never include one that would also be fair to try
    const s = this.save, fresh = NEW.includes(f.t) && !(s.seenF ||= []).includes(f.t); if (fresh) { s.seenF.push(f.t); f.limit += 8; } const no = k => k === 'jam' && !this.jamable() || k === 'support' && !this.R.hasSup || (UNFAIR[f.t] || []).includes(k), hint = !s.saved || fresh;
    const o = [f.t, ...Object.keys(DO).filter(k => k !== f.t && !no(k)).sort(() => Math.random() - .5).slice(0, 2)].sort(() => Math.random() - .5);
    $('marks').innerHTML = `<div class="diag" role="alertdialog" aria-label="Something is wrong"><p id="dgT"><b>${pick(CLUE[f.t])}</b></p>${!hint ? '' : `<p class="dgh">${s.saved ? 'You have not seen this one before.' : 'Something is going wrong. That is normal. Tap what you think will fix it. A wrong guess only costs a little time.'} <b>Hint: ${SAY1[f.t]}</b></p>`}<div class="bar"><i id="dgB" style="width:100%"></i></div><div class="dgo">${o.map(k => `<button data-a="diag" data-v="${k}">${DO[k]}</button>`).join('')}</div></div>`; this.layout();
  },
  diagPick(k) {
    const f = this.fault; if (!f || this.mark) return; if (k === f.t) { this.snd.play('set'); $('marks').innerHTML = ''; this.layout(); f.age = Math.min(f.age, f.limit - 5); return this.grip(f); }
    f.age += Math.max(4, (f.limit - f.age) * .4); this.snd.play('bad'); const t = $('dgT'), b = document.querySelector(`.diag [data-v="${k}"]`); if (b) b.disabled = true; if (t && !t.querySelector('span')) t.insertAdjacentHTML('beforeend', '<br><span></span>'); if (t) t.querySelector('span').textContent = NO[k];
  },
  as(t) { return AS[t] || t; }, wonText: t => WON[t], lostText: t => LOST[t],
  jamable() { return this.R?.multi && !!this.machineOpt().feeder; },
  swapFaults(F, n, at) { // some of the old troubles turn out to be a newer kind, so there is more variety without more trouble
    const rr = Math.random; if (n < 3) return F; for (const f of F) { if (f.t === 'tangle') { const j = this.jamable() && rr() < .5 ? this.jamAt(f.k) : 0; if (j) { f.t = 'jam'; f.k = j; } else if (rr() < .45) f.t = 'clog'; } else if (f.t === 'blob' && this.px.hot <= .2 && !hotMat(this.fsel.mat) && rr() < .5) { f.t = 'fan'; f.k = at(.3, .7); } }
    const k = this.supAt(); if (k && !F.some(f => f.t === 'loose') && rr() < .35) { if (F.length) F.splice(rr() * F.length | 0, 1); F.push({ t: 'support', k }); } return F;
  },
  jamAt(k0) { const R = this.R; for (let d = 0; d < R.layers.length; d++) for (const k of [k0 + d, k0 - d]) { const L = R.layers[k]; if (!L || k < 2) continue; for (let q = L.s + 1; q < L.e; q++) if (R.paths[q].tool !== R.paths[L.s].tool) return k; } return 0; },
  supAt() { // while the support stands, and before the biggest overhang lands on it
    const R = this.R; if (R.belt || !R.sagN || (R.copies || 1) > 1) return 0; let big = 0, at = 0, n = 0; R.sagN.need.forEach((N, k) => { if (!N) return; let a = 0; for (let i = 0; i < N.length; i++) a += N[i]; if (a > big) { big = a; at = k; } }); R.layers.forEach((L, k) => { if (k < at) for (let q = L.s; q < L.e; q++) if (R.paths[q].type === T.SUPPORT) { n++; break; } }); return n > 14 && big > 30 ? Math.max(12, Math.round(at * (.55 + Math.random() * .3))) : 0;
  },
  // ---- what each new kind looks like while it is going on ------------------------------------------
  beginFault(f) {
    const S = this.S; if (f.t === 'fan') { this.fanStop = this.partFan(); this.wisp(true); }
    if (f.t === 'jam') { const R = this.R, L = R.layers[this.L.layer], far = -1e9; let out = 0, m = far; for (let q = L.s; q < L.e; q++) { const p = R.paths[q]; if (p.type === T.OUTER) for (let i = p.s; i < p.e; i++) { const v = R.X[i] * SIDE[0] + R.Y[i] * SIDE[1]; if (v > m) { m = v; out = p.tool; } } } /* the color on the side you are looking at */
      let o = out ? 0 : 1; for (let q = L.s; q < L.e; q++) if (R.paths[q].tool !== out) { o = R.paths[q].tool; break; } /* the color that belongs on the outside is the one that never arrives */ S.lock = o; }
    if (f.t === 'support') this.chipSupport();
  },
  showFault(f, dt) {
    const S = this.S, beat = r => (f.age * r | 0) !== ((f.age - dt) * r | 0); if (f.t === 'fan') { S.soft = Math.min(.6, f.age * .06); this.wisp(true); } if (f.t === 'clog') { S.flow = Math.max(.6, 1 - f.age * .035); if (f.press) this.temp.tn = this.cfg.noz + 15; } if (f.t === 'jam' && beat(1.4)) this.snd.burst(700, 4, .16, .06);
    if (f.t === 'support' && this.chip) { const e = Math.min(1, f.age / 3) * (1 - Math.min(1, f.hold)); this.leanChip(.11 * e + .035 * e * Math.sin(f.age * 5)); if (beat(.8)) this.snd.play('crack', .12); }
  },
  settleFault(f, ok) {
    const S = this.S, k = this.L.layer; if (f.t === 'fan') { this.wisp(false); if (ok) this.fanStop = null; S.soft = ok ? 0 : 1.7; if (!ok) this.heal = k + 12; } if (f.t === 'clog') { this.temp.tn = this.cfg.noz; S.flow = ok ? 1 : .6; S.gap = ok ? 0 : .52; if (!ok) this.heal = k + 12; }
    if (f.t === 'jam') { if (ok) S.lock = undefined; else this.heal = k + 9; } if (f.t === 'support') ok ? this.mendSupport() : this.dropSupport();
  },
  healed() { const S = this.S; S.flow = 1; S.hot = this.px.hot; S.soft = S.gap = 0; S.lock = undefined; this.fanStop = null; this.heal = 0; },
  partFan() { const p = this.pr; return p.fan2 || p.fans?.[(p.fans0?.length || 0) + Math.max(0, p.active || 0)] || p.fan1; },
  wisp(on) { // the strand caught in the fan
    if (!on) { if (this.wispM) { this.wispM.removeFromParent(); this.wispM.geometry.dispose(); this.wispM.material.dispose(); this.wispM = null; } return; } const p = this.partFan(); if (!p) return;
    if (!this.wispM) { const c = []; let a = 0; for (let i = 0; i < 26; i++) { a += .8 + Math.random() * .7; const r = 5 + Math.random() * 7; c.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 1 + Math.random() * 4)); } c.push(new THREE.Vector3(9, -16, 7), new THREE.Vector3(5, -27, 8), new THREE.Vector3(8, -34, 6)); this.wispM = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 240, .55, 6), new THREE.MeshStandardMaterial({ color: this.curF().color, roughness: .45 })); this.wispM.castShadow = true; this.st.scene.add(this.wispM); }
    p.getWorldPosition(this.wispM.position); if (p === this.pr.fan2) { this.wispM.rotation.y = -Math.PI / 2; this.wispM.position.x -= 4; } else this.wispM.position.z += 3;
  },
  // ---- supports: the near side cracks off as one piece ---------------------------------------------
  chipSupport() {
    const fm = this.fm, Q = fm.lists[2], P = fm.pos, R = this.R, n = Q.pre[this.L.i] || Q.n; let lo = 1e9, hi = -1e9, y1 = 0; const at = i => P[i * 3] * SIDE[0] - P[i * 3 + 2] * SIDE[1]; for (let i = 0; i < n; i += 6) { const v = at(Q.idx[i]); if (v < lo) lo = v; if (v > hi) hi = v; } if (!(hi > lo)) return;
    const cut = hi - Math.min(16, (hi - lo) * .3), was = Q.idx.slice(0, n), own = []; let cx = 0, cz = 0; for (let i = 0; i < n; i += 3) { const a = Q.idx[i], b = Q.idx[i + 1], c = Q.idx[i + 2]; if (at(a) < cut || at(b) < cut || at(c) < cut) continue; own.push(a, b, c); cx += P[a * 3]; cz += P[a * 3 + 2]; y1 = Math.max(y1, P[a * 3 + 1]); Q.idx[i] = Q.idx[i + 1] = Q.idx[i + 2] = 0; } if (!own.length) return; cx /= own.length / 3; cz /= own.length / 3;
    const fresh = () => { Q.ia.addUpdateRange(0, n); Q.ia.needsUpdate = true; }; fresh(); const o = Q.mesh.geometry, g = new THREE.BufferGeometry(); for (const k in o.attributes) g.setAttribute(k, o.attributes[k]); g.setIndex(own); g.boundingSphere = o.boundingSphere; const m = new THREE.Mesh(g, Q.mesh.material), piv = new THREE.Group(); m.customDepthMaterial = Q.mesh.customDepthMaterial; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    const k = hi - (cx * SIDE[0] - cz * SIDE[1]), x = cx + SIDE[0] * k, z = cz - SIDE[1] * k; piv.position.set(x, 0, z); m.position.set(-x, 0, -z); piv.add(m); this.pr.part.add(piv); void R; this.chip = { piv, g, was, n, cut, fresh, Q, a: 0, y: y1, x: cx, z: cz };
  },
  leanChip(a) { const c = this.chip; c.a = a; c.piv.quaternion.setFromAxisAngle(this.chipX ||= new THREE.Vector3(-SIDE[1], 0, -SIDE[0]).normalize(), a); },
  mendSupport() { const c = this.chip; if (!c) return; c.Q.idx.set(c.was); c.fresh(); this.clearChip(); },
  dropSupport() { const c = this.chip; if (!c) return; c.fall = .001; c.v = .3; this.S.fell = { x: SIDE[0], y: SIDE[1], c: c.cut }; this.snd.play('crack', 1); },
  chipTick(dt) { const c = this.chip; if (!c?.fall || c.down) return; c.v += dt * 7 * Math.sin(Math.max(.15, c.a)); let a = c.a + c.v * dt; if (a > 1.5) { a = 1.5; if (c.v < .5) c.down = 1; else this.snd.play('tap'); c.v *= -.22; } this.leanChip(a); },
  clearChip() { const c = this.chip; if (!c) return; c.piv.removeFromParent(); letGo(c.g); this.chip = null; },
  clearFault() { this.wisp(false); this.clearChip(); this.fanStop = null; this.powerBack(); },
  // ---- the power goes out. About one print in eighty, never early on ---------------------------------
  planPower() { this.pwrK = this.save.n > 5 && !this.faults.some(f => f.t === 'loose') && Math.random() < .0125 ? Math.round(this.R.layers.length * (.2 + Math.random() * .65)) : 0; },
  powerCut() {
    const s = this.st; this.pwrK = 0; this.pwr = { t: 0, ph: 0, back: this.speed, l: [s.key, s.rim, s.work].map(o => [o, o.intensity]), e: s.scene.environmentIntensity, em: this.pr.screen?.material.emissiveIntensity }; this.speed = 1; $('hud').hidden = true; $('toast').classList.remove('on'); this.fm.head.visible = false; this.layout(); this.snd.tone(120, .5, .3, 'sine', 0, 32); this.snd.burst(300, 1, .25, .3); this.temp.tn = this.temp.tb = 0; this.hypeUp('fault', 10, 2); count('power-cut');
  },
  dim(k) { const p = this.pwr; for (const [o, i] of p.l) o.intensity = i * k; this.st.scene.environmentIntensity = p.e * (.07 + .93 * k); },
  powerTick(dt) { // everything stands still. True while the printer is not printing
    const p = this.pwr, P = this.pr; p.t += dt; const a = P.park(this.R.layers[this.L.layer || 0].z), go = () => { const k = 1 - Math.exp(-dt * 3); P.set(P.pos.x + (a.x - P.pos.x) * k, P.pos.y + (a.y - P.pos.y) * k, P.pos.z + (a.z - P.pos.z) * k); };
    if (p.ph === 0) { this.dim(p.t < .5 ? (Math.sin(p.t * 61) > .1 ? .8 : .15) : .02); if (p.t > 2.6 && $('modal').hidden) { p.ph = 1; p.t = 0; this.dim(1); this.snd.play('beep'); this.modal(`<h2>The power went out</h2><p>The lights are back, and the printer remembers where it stopped: layer ${(this.L.layer || 0) + 1} of ${this.R.layers.length}. The bed has cooled too, but the part is still stuck down. Carrying on warms everything up first, and may leave a line in the print. Starting again throws away what is printed so far.</p><div class="foot" style="padding:0;border:0"><button data-a="redo">Start again</button><button class="go" data-a="pwon">Carry on</button></div>`); } return true; }
    if (p.ph === 1) { go(); if (!$('modal').hidden) return true; p.ph = 2; this.temp.tn = this.cfg.noz; this.temp.tb = this.cfg.bed; $('hud').hidden = false; this.hud(); return true; }
    if (this.temp.n < this.cfg.noz - 4 || this.temp.b < this.cfg.bed - 2) { this.temp.b = Math.min(this.cfg.bed, this.temp.b + dt * 9); this.temp.n = Math.min(this.cfg.noz, this.temp.n + dt * 26); go(); return true; }
    const hit = Math.random() < .45; this.speed = p.back; this.pwr = null; this.log.power = 1; this.tl = Math.max(this.tl, .6); this.snd.play('beep'); if (hit) { this.log.line = (this.log.line || 0) + 1; this.S.line = 1; this.lineK = (this.L.layer || 0) + 3; } this.toast(hit ? 'Printing again. You can see a line where it stopped.' : 'Printing again, and you cannot even tell.', 4); this.viewPrint(); this.hud(); return false;
  },
  powerBack() { if (!this.pwr) return; if (this.pwr.ph === 0) this.dim(1); this.pwr = null; },
};
