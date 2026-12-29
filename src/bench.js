// What stands around the printer: the rolls you own, the clips on them, the filament dryer, and your best prints.
import * as THREE from 'three';
import { MODELS } from './models.js';
import { rbox, cyl, bcyl, tube, shapeGeo } from './printer.js';
import { Kit, material, hookNormalMatrix } from './core.js';
import { canvasTex } from './textures.js';
import { finishedPrint, thumbAttr, disposeGeo } from './props.js';
import { ROLL } from './rolls.js';
const { max, min, abs, hypot, round, sqrt, PI } = Math, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, $ = id => document.getElementById(id);

// ---- K2_Klips: a small hexagon. The end goes through the hole and presses into a slot in the edge ------
const hex = (u, v, r) => max(abs(v), abs(u) * .866 + abs(v) * .5) - r, C = -.5, S = .866, HEX = 8.4;
function klip(x, y, z) {
  let d = max(hex(x, y, HEX), hypot(x, y) - 9.4); d = max(d, 1.5 - hypot(x, y));
  for (let k = 0; k < 3; k++) { const u = k ? C * x + (k > 1 ? S : -S) * y : x, v = k ? (k > 1 ? -S : S) * x + C * y : y; d = max(d, -hex(u, v - 5.1, 1.75), .95 - hypot(u, v + 4.6), -max(abs(u) - .62, v + 4.6)); if (!k) d = max(d, -max(abs(u) - .5, 5.1 - v)); }
  return max(d, z - 6, -z);
}
const near1 = v => clamp(round(v), -1, 1);
MODELS.klips = { name: 'K2_Klips', f: (x, y, z) => klip(x - 22 * near1(x / 22), y - 20 * near1(y / 20), z), b: [-31.6, 31.6, -28.6, 28.6, 6], infill: 40, part: 1 };
MODELS.klip1 = { name: 'K2_Klip', f: klip, b: [-9.7, 9.7, -8.6, 8.6, 6], infill: 40, part: 1 };
export const KLIPS = 9;
const MID = 6; // the rack fills from around this slot, over the printer

export const Bench = {
  clipped(id) { const i = this.save.owned.indexOf(id); return i >= 0 && i < (this.save.klips?.n || 0); },
  klipK(id) { return this.clipped(id) ? this.save.klips.g ? .3 : .5 : 1; }, // how much of the tangle risk is left
  klipCard() {
    const k = this.save.klips, n = this.save.owned.length, on = min(n, k?.n || 0), f = this.fil(k?.f || (this.save.owned.find(i => this.fil(i).mat === 'PETG') || this.save.owned[0]));
    return `<div class="job" style="cursor:default"><img alt="" ${thumbAttr(this.st, 'klips', f)}><h3>K2_Klips</h3><span>By K2_Heaven. A loose end slips under the next loop, and that is how a roll tangles. A clip holds it. Clipped rolls tangle half as often, and even less if the clips are PETG.</span><div class="prow"><b>${k ? on < n ? `${on} of ${n} rolls clipped` : `All ${n} rolls clipped${k.g ? ', in PETG' : ''}` : ''}</b><button data-a="klips">${k ? 'Print 9 more' : 'Print 9 clips'}</button></div></div>`;
  },
  klipLib() { // the same clips, listed with the other models
    const k = this.save.klips, n = this.save.owned.length, on = min(n, k?.n || 0), f = this.fil(k?.f || (this.save.owned.find(i => this.fil(i).mat === 'PETG') || this.save.owned[0]));
    return `<div class="shop"><h3>K2_Klips</h3><p><img class="lt" alt="" ${thumbAttr(this.st, 'klips', f)}>by K2_Heaven. Nine filament clips for your own rolls. Clipped rolls tangle half as often, even less in PETG.${on ? ` <b>${on} of ${n} rolls clipped.</b>` : ''}</p><button data-a="klips">Print for my rolls</button></div>`;
  },
  klipPrint() { this.ownJob('klips', { klip: 1, tip: 'Nine clips on one plate, for your own rolls. PETG is springy and holds best, and PLA works too. The slots are tiny, so watch the first layer.' }); },
  klipShip(j, g) {
    if (!j.klip) return ''; if (g.stars < 2) return '<div class="news"><p>These clips do not close. Print them again.</p></div>';
    const s = this.save, k = s.klips, pet = this.fsel.mat === 'PETG' ? 1 : 0, n = KLIPS * (this.R.copies || 1); s.klips = { n: (k?.n || 0) + n, f: this.fsel.id, g: pet || k?.g || 0 }; const on = min(s.klips.n, s.owned.length); return `<div class="news"><p>${on} of your ${s.owned.length} rolls ${on > 1 ? 'have clips' : 'has a clip'} now. They tangle far less.</p></div>`;
  },

  // ---- rolls and dryer. Only what you own, and what is on the printer is not on the bench as well
  deskView(tab) { // stand back far enough to see the rack, and look up at it while choosing filament
    if (tab === 'filament') { const n = min(15, this.save.owned.length); return { x: -30, y: 640, z: -215, d: 800 + n * 32, a: -.2, p: .05, f: 30 }; }
    const v = this.pr.views().board, o = this.pr.o; return { ...v, y: v.y + (o ? 118 : 172), d: v.d * (o ? 1.24 : 1.55) };
  },
  dressBench() {
    this.crBench();
    const s = this.save, room = this.st.room, on = new Set(this.pr.slots.filter(q => q.group.visible).map(q => q.fil?.id)), rest = s.owned.filter(i => !on.has(i) && this.left(i) >= 1).reverse(), dry = this.has('dryer'), key = JSON.stringify([rest.map(i => [i, round(this.left(i) / 15), this.clipped(i)]), dry, s.klips?.f]);
    if (key === this.benchK) return; this.benchK = key; if (dry && !this.dryG) this.makeDryer(); const spare = room.spare, N = room.slots.length, H = room.hung ||= []; let low = null;
    if (dry && rest.length) low = rest.splice(max(0, rest.findIndex(i => this.fil(i).mat === 'TPU')), 1)[0]; else if (rest.length > N) low = rest.splice(N, 1)[0]; // the dryer takes one roll. Without it, one more than the rack holds stays on the bench
    if (dry && spare.group.parent !== this.dryG) { this.dryG.add(spare.group); spare.group.position.set(0, 119, 0); spare.group.rotation.set(PI / 2, 0, 0); }
    const show = (o, id, a) => { o.group.visible = !!id; if (o.clip) { o.clip.traverse(q => { disposeGeo(q.geometry); if (q.material && q.material !== o.wireM) q.material.dispose(); }); o.clip.removeFromParent(); o.clip = null; } if (!id) return; const f = this.fil(id); o.paint(f); o.fill(max(.04, min(1, this.left(id) / ROLL))); if (a && this.clipped(id)) this.clipOn(o, f, a); };
    show(spare, low, dry ? 0 : 1.75); const n = min(N, rest.length), at = clamp(round(MID - (n - 1) / 2), 0, N - n); for (let i = 0; i < N; i++) { const id = i >= at && i < at + n ? rest[i - at] : null; if (id) H[i] ||= room.rack(i); if (H[i]) show(H[i], id, 1.0); }
  },
  clipOn(o, f, a) { // the bottom slot grips a strand of the winding, the last loop goes through the middle, and its end is pressed into a slot
    const g = o.clip = new THREE.Group(), R = o.radius, m = finishedPrint('klip1', this.fil(this.save.klips.f), .4); m.matrixAutoUpdate = false; m.matrix.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(-1, 0, 0)).setPosition(R + 7, 0, 3); g.add(m);
    const at = z => sqrt(R * R - z * z), wire = pts => { const q = tube(pts, .88, 56, 8); q.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count).fill(1), 1)); const t = new THREE.Mesh(q, o.wireM); hookNormalMatrix(t); t.castShadow = true; g.add(t); }; (o.wireM ||= material({ color: f.color, roughness: .4 })).color.set(f.color);
    wire([[at(38), 0, -38], [at(24) + .5, 0, -24], [R + 1.5, 0, -11], [R + 2.4, 0, -3], [R + 2.4, 0, 3], [R + 1.5, 0, 11], [at(24) + .5, 0, 24], [at(38), 0, 38]]); // held in the bottom slot
    wire([[at(34) + .3, 3.6, -34], [R + 3, 2.4, -17], [R + 7, 0, -4], [R + 7, 0, 5], [R + 8.3, 3, 12], [R + 10.5, 5.6, 11], [R + 9.3, 4, 4], [R + 9.3, 4, -8]]); g.rotation.y = -a; o.group.add(g);
  },
  makeDryer() {
    const g = this.dryG = new THREE.Group(), k = new Kit(), M = { shell: material({ color: 0xe9e7e0, roughness: .5 }), dark: material({ color: 0x24282a, roughness: .5 }), sun: material({ color: 0xf2a32a, roughness: .5 }) };
    const arch = r => p => { p.moveTo(-r, 40); p.lineTo(-r, 119); p.absarc(0, 119, r, PI, 0, true); p.lineTo(r, 40); p.closePath(); }, inner = p => { p.moveTo(-105, 50); p.lineTo(-105, 119); p.absarc(0, 119, 105, PI, 0, true); p.lineTo(105, 50); p.closePath(); };
    k.add(rbox(240, 46, 100, 10), 'shell', 0, 25, 0); for (const z of [-46, 46]) k.add(shapeGeo(arch(114), [inner], 6, 1.4, 28), 'shell', 0, 0, z); for (const x of [-84, 84]) for (const z of [-32, 32]) k.add(bcyl(9, 5, 1), 'dark', x, 2.4, z);
    k.add(rbox(88, 28, 4, 2), 'dark', -62, 24, 49.5); k.add(bcyl(7, 4, 1.2), 'sun', 0, 24, 51, PI / 2); k.build(M, g);
    const lid = new THREE.Mesh(new THREE.ExtrudeGeometry((() => { const p = new THREE.Shape(); arch(111)(p); return p; })(), { depth: 86, bevelEnabled: false, curveSegments: 40 }).translate(0, 0, -43), new THREE.MeshPhysicalMaterial({ color: 0xdfe8ea, roughness: .08, transparent: true, opacity: .06, depthWrite: false })); lid.renderOrder = 3; g.add(lid);
    const pl = (w, h, W, H, x, y, z, d, glow) => { const t = canvasTex(w, h, d), m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .4, ...(glow ? { emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .8 } : {}) })); m.position.set(x, y, z); g.add(m); };
    pl(384, 112, 82, 24, -62, 24, 51.8, (c, w, h) => { c.fillStyle = '#101415'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffc24a'; c.font = '700 84px "Barlow Condensed"'; c.fillText('55°C', 18, 86); c.fillStyle = '#7fd6cf'; c.fillText('5:42', 226, 86); }, 1);
    pl(512, 64, 88, 11, 63, 24, 50.6, (c, w) => { c.clearRect(0, 0, w, 64); c.fillStyle = '#5b5f60'; c.font = '700 50px "Barlow Condensed"'; c.letterSpacing = '8px'; c.textAlign = 'center'; c.fillText('SUNLOUNGER', w / 2, 48); });
    g.position.set(650, 0, 0); g.rotation.y = -.34; this.st.scene.add(g); this.st.room.dryer = g;
  },

  // ---- the shelf: your best prints, one of each, standing side by side
  topPrints() {
    const B = {}; for (const [id, q] of Object.entries(this.save.best || {})) { const [m, c] = id.split(':'); if (MODELS[m] && !MODELS[m].part && !(B[m]?.s >= q.s)) B[m] = { m, s: q.s, f: q.f, c: c?.split(',') }; } return Object.values(B).sort((a, b) => b.s - a.s).slice(0, 6);
  },
  decor() {
    const L = this.topPrints(), key = JSON.stringify(L); if (key === this.shelfK) return; this.shelfK = key; this.shelfG?.traverse(o => { disposeGeo(o.geometry); o.material?.dispose(); }); this.shelfG?.removeFromParent(); const G = this.shelfG = new THREE.Group(), S = this.st.room.shelf; this.st.scene.add(G);
    const Q = L.map((o, i) => {
      const m = finishedPrint(o.m, o.c && MODELS[o.m].col ? o.c.map(q => this.fil(q)) : this.fil(o.f) || this.fil('orange'), 1), g = new THREE.Group(); g.add(m); m.rotation.y = -.3 + (i * 37 % 5) * .11; if (o.m === 'gear') m.rotation.set(PI / 2 - .32, 0, 0); if (o.m === 'pod') m.rotation.set(PI / 2, 0, 0);
      const b = new THREE.Box3().setFromObject(m, true), v = b.getSize(new THREE.Vector3()), k = min(1, 68 / v.x, 104 / v.z, 72 / v.y); m.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale.setScalar(k); G.add(g); return [g, v.x * k];
    });
    const gap = 9; let x = S.x0; for (const [g, w] of Q) { g.position.set(x + w / 2, S.y, S.z); x += w + gap; }
  },
};
