// Printing your own files. An STL or 3MF is read on the player's device, turned the right way up, made solid and kept
// in this browser's own storage. It is never sent anywhere.
import { FILES } from './mode.js';
import * as THREE from 'three';
import { MODELS } from './models.js';
import { field, colours, fold, keepInk } from './mesh.js';
import { dropGeometry, thumbAttr } from './props.js';
import { count } from './stats.js';
import { openFile } from './backup.js';

const { min, max, abs, round, hypot, cbrt } = Math, $ = i => document.getElementById(i), TOUCH = matchMedia('(pointer: coarse)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const tidy = s => String(s).replace(/[^\p{L}\p{N} .,+()-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 20).trim();
// what a device can chew through: file size, triangles, cells in the solid, and the box a model may fill in cubic mm
export const LIM = TOUCH ? { mb: 60, tri: 6e5, cells: 5e6, box: 17e4 } : { mb: 120, tri: 2e6, cells: 1e7, box: 32e4 }, SPAN = [150, 130, 110], KEEP = 12;

// ---- the browser's own storage ---------------------------------------------------
let db = null; const open = () => db ||= new Promise((ok, no) => { const r = indexedDB.open(FILES, 1); r.onupgradeneeded = () => { r.result.createObjectStore('low'); r.result.createObjectStore('full'); }; r.onsuccess = () => { r.result.onclose = () => { db = null; }; ok(r.result); }; r.onerror = r.onblocked = () => { db = null; no(r.error); }; });
export const tx = async (S, mode, f) => { const d = await open(); return new Promise((ok, no) => { let t; try { t = d.transaction(S, mode); } catch (e) { db = null; return no(e); } const r = f(...S.map(s => t.objectStore(s))); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };
const unpack = async p => !p ? null : p.z ? new Uint8Array(await new Response(new Blob([p.b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : p.b;

// ---- the worker, with the page itself as a stand-in where workers cannot load modules ------
let W = null; const stopWorker = () => { W?.terminate(); W = null; };
export function work(msg) {
  return new Promise(done => {
    stopWorker(); let up = false; const here = () => { stopWorker(); setTimeout(() => import('./meshworker.js').then(m => m.run(msg)).then(done, () => done({ bad: 'The game could not read that file.' })), 60); };
    try { W = new Worker(new URL('./meshworker.js', import.meta.url), { type: 'module' }); } catch { return here(); }
    W.onerror = () => up ? (stopWorker(), done({ bad: 'That model needs more memory than this device can spare. Try a smaller size or a simpler version.' })) : here();
    W.onmessage = e => { if (e.data === 'up') { up = true; W.postMessage(msg); return; } stopWorker(); done(e.data); };
  });
}

function register(u, g) {
  const folds = {}, F = n => folds[n] ||= fold(u.pal, u.w, n), many = u.pal.length > 1, D = u.size; let raw = colours(g), n = 8;
  const M = MODELS[u.id] = { name: u.name, up: 1, mine: 1, infill: 15, blurb: '', b: [-D[0] / 2, D[0] / 2, -D[1] / 2, D[1] / 2, D[2]], f: field(g), low: g };
  M.swap = q => { raw = colours(q); M.f = field(q); M.full = q === M.low ? null : q; };
  if (many) { M.use = k => { n = max(2, min(8, k)); M.colours = F(n).pal; }; M.colN = k => { const m = F(max(1, min(8, k))).map; return (x, y, z) => m[raw(x, y, z)]; }; M.col = (x, y, z) => F(n).map[raw(x, y, z)]; M.use(8); }
}

export const Uploads = {
  async initUps() {
    await this.bkFixFiles(); this.save.ups ||= []; this.dropZone(); await this.initYours(); await this.initPaint();
  },
  async initYours() {
    if (!this.save.ups.length) return;
    try { for (const u of [...this.save.ups]) { const g = await tx(['low'], 'readonly', s => s.get(u.id)); if (g) register(u, g); else this.forget(u.id); } } catch { for (const u of [...this.save.ups]) if (!MODELS[u.id]) this.forget(u.id, true); }
  },
  upOf(id) { return this.save.ups?.find(u => u.id === id); },
  forget(id, soft) { // soft: storage would not open this time, so keep the entry for the next visit
    const s = this.save, c = s.cm; if (c?.sub?.split(':')[0] === id) c.sub = ''; if (c?.last?.k?.split(':')[0] === id) c.last = null; if (soft) return;
    s.ups = s.ups.filter(u => u.id !== id); delete s.stock[id]; for (const k of Object.keys(s.best)) if ([id, 'p_' + id].includes(k.split(':')[0])) delete s.best[k]; s.shelf = s.shelf.filter(q => q.m !== id); dropGeometry(id); delete MODELS[id];
  },
  async wipeUps() { try { await tx(['low', 'full'], 'readwrite', (a, b) => { a.clear(); b.clear(); }); } catch { } },

  // ---- choosing a file -------------------------------------------------------------
  dropZone() {
    if (this.dzOn) return; this.dzOn = 1; const i = this.upI = document.createElement('input'); i.type = 'file'; i.id = 'upFile'; i.hidden = true; if (!TOUCH) i.accept = '.stl,.3mf'; i.setAttribute('aria-label', 'Choose an STL or 3MF file'); document.body.append(i);
    i.addEventListener('change', () => { const f = i.files[0]; i.value = ''; if (f) this.readUp(f); });
    const has = e => [...(e.dataTransfer?.types || [])].includes('Files'); addEventListener('dragover', e => { if (has(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
    addEventListener('drop', e => { if (!has(e)) return; e.preventDefault(); const f = e.dataTransfer.files[0]; if (!f || !this.booted || this.busy) return; if (/\.squish$/i.test(f.name)) return this.bkOpen(() => openFile(f)); if (!['board', 'upload', 'menu'].includes(this.state) || !this.save.met && !this.save.n) return this.toast('Finish what you are doing first, then drop the file on the order board.'); this.readUp(f); });
    $('ui').addEventListener('input', e => { const k = e.target.dataset.up, u = this.ud; if (!k || !u) return; if (k === 'name') u.name = tidy(e.target.value); else { const v = +e.target.value; e.target.style.setProperty('--p', (v - e.target.min) / (e.target.max - e.target.min) * 100 + '%'); u.len = v; this.sizeUp(); } });
  },
  pickUp() { if (this.save.ups.length >= KEEP) return this.toast(`You can keep ${KEEP} models. Remove one to make room.`); this.upI.click(); },
  waitUp(t, p) { this.modal(`<h2>${t}</h2><p>${p}</p><div class="busy" aria-hidden="true"><i></i></div><button data-a="upstop">Cancel</button>`); },
  noUp(t) { this.modal(`<h2>That one did not work</h2><p>${esc(t)}</p><button class="go" data-a="close">OK</button>`); },
  async readUp(f) {
    const s = this.save; if ((s.ups ||= []).length >= KEEP) return this.toast(`You can keep ${KEEP} models. Remove one to make room.`); if (!/\.(stl|3mf)$/i.test(f.name)) return this.noUp('The game reads STL and 3MF files. Export your model as one of those and try again.'); if (f.size > LIM.mb * 1e6) return this.noUp(`That file is ${Math.ceil(f.size / 1e6)} MB. The limit on this device is ${LIM.mb} MB. Try a simpler version of the model.`);
    const run = this.upRun = (this.upRun || 0) + 1; this.waitUp('Reading your model', 'It stays on this device.'); const r = await work({ cmd: 'read', file: f, lim: LIM.tri }); if (run !== this.upRun) return; $('modal').hidden = true; if (r.bad) return this.noUp(r.bad);
    const q = r.ok, n = q.names.length, D = this.boxOf(q, -1).D, one = q.known ? 0 : 1; this.pnt = null; this.dropUp(); this.ud = { ...q, one, src: /3mf$/i.test(f.name) ? '3mf' : 'stl', name: tidy(f.name.replace(/\.[^.]+$/, '')) || 'My model', pick: n > 1 && (D[0] > SPAN[0] || D[1] > SPAN[1]) ? 0 : -1 }; this.fitUp();
    if (this.state === 'menu') { this.clearPart(); } this.state = 'upload'; this.marks3({ bad: [] }); this.hideAll(); this.pv?.dispose(); this.pv = null; this.gen = null; this.rig.amax = 99; this.rig.min = 50; this.rig.go({ x: 0, y: 24, z: 0, d: 190, a: -.55, p: .36, f: 30 }, true); this.showUp(); this.upPanel();
  },
  stopUp() { this.upRun = (this.upRun || 0) + 1; stopWorker(); $('modal').hidden = true; if (this.state === 'paint' && !this.pnt) this.paintOn(true); },

  // ---- turning and sizing ------------------------------------------------------------
  boxOf(u, pick) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], P = u.pos; for (let i = 0; i < P.length; i += 3) { if (pick >= 0 && u.item[i / 9 | 0] !== pick) continue; for (let a = 0; a < 3; a++) { const v = P[i + a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; } } return { lo, hi, D: hi.map((v, a) => v - lo[a]) }; },
  fitUp(keep) { // the largest size that fits the plate and this device, and a sensible size to start at
    const u = this.ud, B = u.box = this.boxOf(u, u.pick), D = B.D.map(v => max(v, 1e-6)), L = u.long = max(...D); u.max = max(5, Math.floor(L * min(...SPAN.map((s, a) => s / D[a]), cbrt(LIM.box / (D[0] * D[1] * D[2]))))); u.note = '';
    if (keep) { u.len = min(u.len, u.max); return; } u.len = round(L * 10) / 10; if (L > u.max) { u.len = u.max; u.note = 'It was too big to print here, so it has been scaled down.'; } else if (L < 5) { u.len = L * 25.4 >= 5 && L * 25.4 <= u.max ? round(L * 254) / 10 : min(40, u.max); u.note = 'It came in tiny, probably saved in other units, so it has been scaled up.'; }
  },
  turnUp(axis) { const P = this.ud.pos; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (axis === 'x') { P[i + 1] = -z; P[i + 2] = y; } else if (axis === 'y') { P[i] = z; P[i + 2] = -x; } else { P[i] = -y; P[i + 1] = x; } } this.fitUp(true); this.showUp(); this.upPanel(); },
  spinUp(d) { // rotate so that direction d points straight down
    const [x, y, z] = d, P = this.ud.pos, c = -z; let R; if (c < -.9999) R = [1, 0, 0, 0, -1, 0, 0, 0, -1]; else { const vx = -y, vy = x, k = 1 / (1 + c); R = [1 - vy * vy * k, vx * vy * k, vy, vx * vy * k, 1 - vx * vx * k, -vx, -vy, vx, 1 - (vx * vx + vy * vy) * k]; } // around d × (0,0,−1)
    for (let i = 0; i < P.length; i += 3) { const a = P[i], b = P[i + 1], e = P[i + 2]; P[i] = R[0] * a + R[1] * b + R[2] * e; P[i + 1] = R[3] * a + R[4] * b + R[5] * e; P[i + 2] = R[6] * a + R[7] * b + R[8] * e; }
  },
  facesUp() { const u = this.ud, P = u.pos, out = []; for (let i = 0; i < P.length; i += 9) { if (u.pick >= 0 && u.item[i / 9] !== u.pick) continue; const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = hypot(x, y, z), q = u.side[i / 9]; if (l && q) out.push(i, q * x / l, q * y / l, q * z / l, l / 2); } return out; },
  sideUp(F, d, tol) { // what lies flat on the plate, and what hangs over nothing, with direction d down
    const P = this.ud.pos; let lo = -1e9, foot = 0, ov = 0; for (let k = 0; k < F.length; k += 5) for (let j = 0; j < 9; j += 3) { const i = F[k] + j, v = P[i] * d[0] + P[i + 1] * d[1] + P[i + 2] * d[2]; if (v > lo) lo = v; }
    for (let k = 0; k < F.length; k += 5) { const c = F[k + 1] * d[0] + F[k + 2] * d[1] + F[k + 3] * d[2]; if (c < .76) continue; const i = F[k]; let h = 1e9; for (let j = 0; j < 9; j += 3) h = min(h, P[i + j] * d[0] + P[i + j + 1] * d[1] + P[i + j + 2] * d[2]); if (lo - h < tol) foot += F[k + 4]; else ov += F[k + 4]; } return { foot, ov };
  },
  bestUp() {
    const u = this.ud, F = this.facesUp(), bins = new Map(), tol = u.long * .006; for (let k = 0; k < F.length; k += 5) { const key = [1, 2, 3].map(j => round(F[k + j] * 12)).join(), b = bins.get(key) || [0, 0, 0, 0]; for (let j = 0; j < 3; j++) b[j] += F[k + 1 + j] * F[k + 4]; b[3] += F[k + 4]; bins.set(key, b); }
    const C = [[0, 0, -1], [0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], ...[...bins.values()].sort((a, b) => b[3] - a[3]).slice(0, 8).map(b => { const l = hypot(b[0], b[1], b[2]) || 1; return [b[0] / l, b[1] / l, b[2] / l]; })]; let best = null; C.forEach((d, i) => { const s = this.sideUp(F, d, tol), v = s.foot - s.ov * 1.6 + (i ? 0 : u.long ** 2 * .002); if (!best || v > best.v) best = { v, d, i }; });
    if (best.i) { this.spinUp(best.d); this.fitUp(true); this.showUp(); this.upPanel(); } else this.toast('It is already on its best side.');
  },
  dropUp() { const m = this.uM; if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); this.uM = null; } if (this.state !== 'upload' && this.state !== 'paint') this.ud = null; },
  showUp() {
    this.dropUp(); const u = this.ud, P = u.pos, n = u.pick < 0 ? P.length : u.item.reduce((a, v) => a + (v === u.pick ? 9 : 0), 0), Q = new Float32Array(n), C = new Uint8Array(n), B = u.box, cx = (B.lo[0] + B.hi[0]) / 2, cy = (B.lo[1] + B.hi[1]) / 2, k = u.pal.map(h => { const c = new THREE.Color(h); return [c.r, c.g, c.b].map(v => round(v * 255)); }); let o = 0;
    for (let i = 0; i < P.length; i += 9) { if (u.pick >= 0 && u.item[i / 9] !== u.pick) continue; const c = k[u.col[i / 9]]; for (let j = 0; j < 9; j += 3, o += 3) { Q[o] = P[i + j] - cx; Q[o + 1] = P[i + j + 2] - B.lo[2]; Q[o + 2] = cy - P[i + j + 1]; C[o] = c[0]; C[o + 1] = c[1]; C[o + 2] = c[2]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Q, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); g.computeVertexNormals(); const m = this.uM = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide })); this.ssG.add(m); this.sizeUp(true);
  },
  sizeUp(all) {
    const u = this.ud, s = u.s = u.len / u.long, D = u.box.D.map(v => v * s); this.uM.scale.setScalar(s); this.photoN = 0; this.rig.go({ y: D[2] * .45, d: 105 + max(D[0], D[1], D[2]) * 1.8 }); if (all || !u.rest) u.rest = this.sideUp(this.facesUp(), [0, 0, -1], u.long * .006);
    const e = $('upD'); if (!e) return; $('upL').textContent = `${u.len % 1 ? u.len.toFixed(1) : u.len} mm`; const f = u.rest.foot * s * s, o = u.rest.ov * s * s;
    e.innerHTML = `<p>${D.map(v => v < 10 ? v.toFixed(1) : round(v)).join(' × ')} mm.${u.note ? ' ' + u.note : ''}</p>` + (f < 60 ? '<p class="warn">Very little touches the plate. Try another side down, or use a brim.</p>' : o > 25 ? '<p class="warn">Parts of it hang out over nothing. It may need supports, and the slicer will mark where.</p>' : '<p class="good">It sits well on this side.</p>');
  },
  upPanel() {
    const u = this.ud, t = this.tools(), c = u.pal.length, v = min(u.len, u.max), lo = min(5, u.max), opt = u.names.slice(0, 12), old = $('panel').querySelector('.body')?.scrollTop || 0;
    const say = [!u.known ? (u.src === '3mf' ? 'No colors in this file, so it prints in one filament of your choice.' : 'STL files have no colors, so it prints in one filament of your choice.') : c < 2 ? 'One color. You can print it in any filament.' : t < 2 ? `${c} colors. Your printer runs one at a time, so it prints in a single color until you have a multi-color printer.` : c > t ? `${c} colors. Your printer has ${t} tools, so the closest ones are merged when you print.` : `${c} colors, all kept.`]; if (u.merged) say.push('It had more than eight, so the closest ones were merged.'); if (u.skipped) say.push('Modifier and cut-out parts were left out.');
    this.panel(`<h2>Your model</h2><label class="row txt"><span>Name</span><input data-up="name" maxlength="20" value="${esc(u.name)}" autocomplete="off" spellcheck="false"></label>${u.names.length > 1 ? `<div><h3>What to print</h3><div class="slots">${[['-1', 'Everything'], ...opt.map((n, i) => [i, tidy(n) || 'Part ' + (i + 1)])].map(([i, n]) => `<button class="slot ${+i === u.pick ? 'on' : ''}" aria-pressed="${+i === u.pick}" data-a="upitem" data-v="${i}">${esc(n)}</button>`).join('')}</div></div>` : ''}<div id="upD"></div>
      <label class="row"><span>Longest side</span><b id="upL"></b><input type="range" data-up="len" min="${lo}" max="${u.max}" step="${u.max - lo > 20 ? 1 : .5}" value="${v}" style="--p:${(v - lo) / max(.1, u.max - lo) * 100}%"></label><div><h3>Which way up</h3><div class="pats trio"><button data-a="upturn" data-v="x">Tip forward</button><button data-a="upturn" data-v="y">Tip sideways</button><button data-a="upturn" data-v="z">Spin</button></div></div><button data-a="upbest">Find the best side</button>
      <div>${c > 1 ? `<div class="dots" aria-hidden="true">${u.pal.map(h => `<i class="dot" style="background:${h}"></i>`).join('')}</div>` : ''}<p>${say.join(' ')}</p></div>${this.paintRow()}`, '<button data-a="upback">Cancel</button><button class="go" data-a="upsave">Save model</button>', 'tall'); $('panel').querySelector('.body').scrollTop = old; this.sizeUp();
  },
  async saveUp() {
    const u = this.ud, s = this.save, run = this.upRun = (this.upRun || 0) + 1, B = u.box, cx = (B.lo[0] + B.hi[0]) / 2, cy = (B.lo[1] + B.hi[1]) / 2, k = u.len / u.long, n = u.pick < 0 ? u.pos.length : u.item.reduce((a, v) => a + (v === u.pick ? 9 : 0), 0), pos = new Float32Array(n), col = new Uint8Array(n / 9), w = u.pal.map(() => 0); let o = 0;
    this.waitUp('Making it solid', 'The slicer needs to know what is inside and what is outside. Detailed models take a little while.');
    for (let i = 0; i < u.pos.length; i += 9) { if (u.pick >= 0 && u.item[i / 9] !== u.pick) continue; col[o / 9] = u.col[i / 9]; for (let j = 0; j < 9; j += 3, o += 3) { pos[o] = (u.pos[i + j] - cx) * k; pos[o + 1] = (u.pos[i + j + 1] - cy) * k; pos[o + 2] = (u.pos[i + j + 2] - B.lo[2]) * k; } } for (let i = 0; i < pos.length; i += 9) w[col[i / 9]] += hypot((pos[i + 4] - pos[i + 1]) * (pos[i + 8] - pos[i + 2]) - (pos[i + 5] - pos[i + 2]) * (pos[i + 7] - pos[i + 1]), (pos[i + 5] - pos[i + 2]) * (pos[i + 6] - pos[i]) - (pos[i + 3] - pos[i]) * (pos[i + 8] - pos[i + 2]), (pos[i + 3] - pos[i]) * (pos[i + 7] - pos[i + 1]) - (pos[i + 4] - pos[i + 1]) * (pos[i + 6] - pos[i])); // only colors this piece really uses
    keepInk(u, w); const f = fold(u.pal, w, 8); for (let i = 0; i < col.length; i++) col[i] = f.map[col[i]]; const r = await work({ cmd: 'solid', pos, col, many: f.pal.length > 1, cells: LIM.cells }); if (run !== this.upRun) return; if (r.bad) return this.noUp(r.bad);
    const id = 'x' + (s.xseq = (s.xseq || 0) + 1) + '_', m = { id, name: u.name || 'My model', size: B.D.map(v => +(v * k).toFixed(2)), pal: f.pal, w: f.w.map(v => +v.toFixed(1)), src: u.src }; let kept = true; try { await tx(['low', 'full'], 'readwrite', (a, b) => { a.put(r.ok.low, id); b.put(r.ok.disk, id); }); } catch { kept = false; }
    register(m, r.ok.low); this.fullUp(id, r.ok.g); s.ups.unshift(m); this.store(); count('upload-' + u.src); $('modal').hidden = true; this.snd.play('set'); this.board('models'); this.toast(!kept ? 'Ready to print, but this browser would not store it. It will be gone after a reload.' : r.ok.g.bad > .01 ? `${m.name} had gaps in its surface. They have been patched, so check the preview.` : `${m.name} is ready to print.`, 5);
  },
  fullUp(id, g) { for (const u of this.save.ups) { const M = MODELS[u.id]; if (M?.full && u.id !== id) M.swap(M.low); } MODELS[id].swap(g); }, // only one full model in memory at a time
  async printUp(id, stock) {
    const M = MODELS[id]; if (!M) return; if (!M.full) {
      this.waitUp('Fetching your model', 'One moment.'); const run = this.upRun = (this.upRun || 0) + 1; let g = null; try { const q = await tx(['full'], 'readonly', s => s.get(id)); if (q) { const d = await unpack(q.d), c = await unpack(q.c); g = { ...q.head, d: new Int16Array(d.buffer, d.byteOffset, d.byteLength / 2), c }; } } catch { }
      if (run !== this.upRun) return; $('modal').hidden = true; if (!g) return this.noUp('This browser has lost the stored copy of that model. Remove it here and add the file again.'); this.fullUp(id, g);
    }
    this.ownJob(id, stock ? { stock: 1 } : { tip: 'Your own file, printed for yourself. It goes on your shelf, and you can take it to a fest.' + (M.col && this.tools() < 2 ? ' Your printer runs one color at a time, so this comes out in a single color.' : '') });
  },
  delUp(id, sure) { const u = this.upOf(id); if (!u) return; if (!sure) return this.modal(`<h2>Remove ${esc(u.name)}?</h2><p>The model, its scores and any copies on your stall go with it. The file on your device is not touched.</p><div class="tog"><button data-a="close">Keep it</button><button class="stop" data-a="updel2" data-v="${id}">Remove</button></div>`); $('modal').hidden = true; this.forget(id); this.store(); tx(['low', 'full'], 'readwrite', (a, b) => { a.delete(id); b.delete(id); }).catch(() => { }); this.decor(); this.board('models'); },
  upsCard() {
    const L = this.save.ups.filter(u => MODELS[u.id]); return `<h3>Your own files</h3><p>Print any STL or 3MF. Files stay on this device and are never uploaded.${TOUCH ? '' : ' You can also drop one on the page.'}</p>${L.map(u => { const m = MODELS[u.id]; m.use?.(8); return `<div class="shop upc"><h3>${esc(u.name)}</h3><p><img class="lt" alt="" ${thumbAttr(this.st, u.id, this.filsOf(u.id))}>${u.size.map(v => round(v)).join(' × ')} mm${u.pal.length > 1 ? `, ${u.pal.length} colors` : ''}. ${u.s ? `Best score ${u.s}.${this.save.box ? '' : ` Sells for $${this.priceOf(u.id)}.`}` : 'Not printed yet.'}</p><div class="prow"><button class="go" data-a="upprint" data-v="${u.id}">Print it</button>${this.save.box ? '' : `<button data-a="upsell" data-v="${u.id}">Print to sell</button>`}<button data-a="updel" data-v="${u.id}">Remove</button></div></div>`; }).join('')}<button data-a="upload">Add an STL or 3MF</button>${L.length ? '<p>Only sell prints of models you have the rights to.</p>' : ''}`;
  },
  uact(a, v) { ({ upload: () => this.pickUp(), upstop: () => this.stopUp(), upturn: () => this.turnUp(v), upbest: () => this.bestUp(), upitem: () => { this.ud.pick = +v; this.fitUp(); this.showUp(); this.upPanel(); }, upback: () => this.board('models'), upsave: () => this.saveUp(), upprint: () => this.printUp(v), upsell: () => this.printUp(v, 1), updel: () => this.delUp(v), updel2: () => this.delUp(v, 1) })[a]?.(); },
};
// a filament mixed to match a color in somebody's file
export const matched = id => /^#[0-9a-f]{6}$/.test(id) ? { id, brand: 'Color matched', name: `PLA, matched to ${id}`, mat: 'PLA', color: id, rough: .5, trans: .15, noz: 215, bed: 60, price: 15 } : undefined;
