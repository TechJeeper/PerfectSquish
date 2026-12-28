// Reading people's own STL and 3MF files, and turning a bag of triangles into a solid the slicer can ask questions of.
// No imports: the same code runs in a worker, on the page and in the tests. Nothing here ever touches the network.
const { min, max, abs, sqrt, ceil, floor, hypot } = Math;
export class Bad extends Error { } // something the player can be told in plain words

// ---- zip ----------------------------------------------------------------------
const CAP = 260e6; // refuse to unpack more than this, whatever the file claims
function unzip(buf) {
  const v = new DataView(buf), n = buf.byteLength; let e = n - 22; const stop = max(0, n - 66000); while (e >= stop && v.getUint32(e, true) !== 0x06054b50) e--; if (e < stop || e < 0) throw new Bad('That 3MF file is damaged or incomplete.');
  const cnt = v.getUint16(e + 10, true), td = new TextDecoder(), F = new Map(); let p = v.getUint32(e + 16, true), used = 0;
  for (let i = 0; i < cnt; i++) {
    if (p + 46 > n || v.getUint32(p, true) !== 0x02014b50) throw new Bad('That 3MF file is damaged or incomplete.');
    const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), a = v.getUint16(p + 28, true), b = v.getUint16(p + 30, true), c = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true), flag = v.getUint16(p + 8, true);
    F.set(td.decode(new Uint8Array(buf, p + 46, a)).replace(/^\/+/, '').toLowerCase(), { m, cs, o, flag }); p += 46 + a + b + c;
  }
  const read = async name => {
    const f = F.get(name.replace(/^\/+/, '').toLowerCase()); if (!f) return null; if (f.flag & 1) throw new Bad('That 3MF file is locked with a password.'); if (f.o + 30 > n) throw new Bad('That 3MF file is damaged or incomplete.');
    const s = f.o + 30 + v.getUint16(f.o + 26, true) + v.getUint16(f.o + 28, true); if (s + f.cs > n) throw new Bad('That 3MF file is damaged or incomplete.'); const raw = new Uint8Array(buf, s, f.cs);
    if (f.m === 0) { used += raw.length; return td.decode(raw); } if (f.m !== 8) throw new Bad('That 3MF file is packed in a way the game cannot read.');
    if (typeof DecompressionStream === 'undefined') throw new Bad('This browser is too old to unpack 3MF files. An STL will work.');
    const r = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), d = new TextDecoder(), out = [];
    try { for (; ;) { const q = await r.read(); if (q.done) break; used += q.value.length; if (used > CAP) { r.cancel(); throw new Bad('That model is too detailed for the game. Try a simpler version of it.'); } out.push(d.decode(q.value, { stream: true })); } } catch (e) { throw e instanceof Bad ? e : new Bad('That 3MF file is damaged or incomplete.'); }
    return out.join('');
  };
  return { names: [...F.keys()], read };
}

// ---- 3MF ----------------------------------------------------------------------
const attrs = s => { const o = {}, r = /(?:[\w.-]+:)?([\w.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g; let m; while ((m = r.exec(s))) o[m[1]] = m[2] ?? m[3]; return o; };
function* tags(x) { const r = /<!--[\s\S]*?-->|<(\/?)(?:[\w.-]+:)?([A-Za-z][\w.-]*)([^<>]*)>/g; let m; while ((m = r.exec(x))) if (m[2]) yield m; }
const hex = s => { const m = /^#?([0-9a-f]{6})/i.exec(String(s || '').trim()); return m ? '#' + m[1].toLowerCase() : null; };
const UNIT = { micron: .001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 };
const mat = s => { const m = s ? s.trim().split(/\s+/).map(Number) : null; return m && m.length === 12 && m.every(Number.isFinite) ? m : [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]; };
const mul = (a, b) => { const r = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j] + (i === 3 ? b[9 + j] : 0)); return r; }; // a first, then b
class Buf { constructor(C, n = 4096) { this.a = new C(n); this.n = 0; } push(v) { if (this.n === this.a.length) { const b = new this.a.constructor(this.n * 2); b.set(this.a); this.a = b; } this.a[this.n++] = v; } }

// Colors brushed on in a slicer. Each painted triangle carries hex digits, read from the last to the first: the low two
// bits say how many sides were cut (none: the next bits name a filament), and the pieces follow, last piece first.
const KIDS = [null, [[0, 1, 3], [3, 2, 0]], [[0, 3, 5], [3, 1, 5], [1, 2, 5]], [[0, 3, 5], [3, 1, 4], [4, 2, 5], [3, 4, 5]]]; // corners 0 1 2, then the middles of the cut sides
function unpaint(code, A, out) { // out(filament, nine numbers); filament 0 is not painted
  if (!/^[0-9A-F]+$/.test(code)) return false; let p = code.length; const next = () => p > 0 ? parseInt(code[--p], 16) : -1;
  const walk = (T, depth) => {
    const c = next(); if (c < 0 || depth > 24) return false; const cut = c & 3; if (!cut) { let s = c >> 2; if (s === 3) { let n = next(); while (n === 15) { s += 15; n = next(); } if (n < 0) return false; s += n; } out(s, T); return true; }
    const k = c >> 2; if (k > 2 || cut === 3 && k) return false; const V = [0, 1, 2].map(i => { const j = (i + k) % 3 * 3; return [T[j], T[j + 1], T[j + 2]]; }), mid = (a, b) => [0, 1, 2].map(i => (V[a][i] + V[b][i]) / 2);
    V[3] = cut === 1 ? mid(1, 2) : mid(0, 1); V[4] = mid(1, 2); V[5] = mid(2, 0); const K = KIDS[cut]; for (let i = K.length - 1; i >= 0; i--) if (!walk(K[i].flatMap(j => V[j]), depth + 1)) return false; return true;
  }; return walk(A, 0);
}
const SPARE = ['#ff8000', '#3ec0ff', '#db5182', '#43a047', '#fbeb7d', '#8e24aa', '#e53935', '#29b2b2']; // for painted files that do not say which filaments they used

function readModel(x, lim) {
  const M = { unit: 1, obj: new Map(), group: new Map(), items: [], painted: 0 }; let o = null, g = null;
  for (const [, end, t, a] of tags(x)) {
    if (end) { if (t === 'object') o = null; else if (t === 'resources') g = null; continue; }
    switch (t) {
      case 'vertex': if (o) { const q = attrs(a); o.v.push(+q.x); o.v.push(+q.y); o.v.push(+q.z); } break;
      case 'triangle': if (o) { const q = attrs(a); o.t.push(+q.v1); o.t.push(+q.v2); o.t.push(+q.v3); if (q.pid !== undefined || q.p1 !== undefined) (o.p ||= new Map()).set(o.t.n / 3 - 1, [q.pid ?? o.pid, q.p1 ?? o.pi]); { const c = q.paint_color || q.mmu_segmentation; if (c) { (o.paint ||= new Map()).set(o.t.n / 3 - 1, c); M.painted = 1; } } if (o.t.n > lim * 3) throw new Bad(`That model has more than ${lim / 1e6} million triangles, which is too many here. Try a simpler version of it.`); } break;
      case 'model': M.unit = UNIT[attrs(a).unit] || 1; break;
      case 'object': { const q = attrs(a); o = { id: q.id, name: q.name || '', type: q.type || 'model', pid: q.pid, pi: q.pindex, v: new Buf(Float32Array), t: new Buf(Uint32Array), p: null, c: [] }; M.obj.set(q.id, o); break; }
      case 'component': if (o) { const q = attrs(a); o.c.push({ id: q.objectid, path: q.path, m: mat(q.transform) }); } break;
      case 'basematerials': case 'colorgroup': case 'texture2dgroup': case 'compositematerials': case 'multiproperties': { const q = attrs(a); g = { t, c: [], q }; M.group.set(q.id, g); break; }
      case 'base': g?.c.push(hex(attrs(a).displaycolor)); break; case 'color': g?.c.push(hex(attrs(a).color)); break;
      case 'composite': { const w = (attrs(a).values || '').trim().split(/\s+/).map(Number), i = w.indexOf(max(...w)); g?.c.push([g.q.matid, (g.q.matindices || '').trim().split(/\s+/)[i]]); break; }
      case 'multi': { const p = (attrs(a).pindices || '').trim().split(/\s+/), d = (g?.q.pids || '').trim().split(/\s+/); g?.c.push(d.map((k, i) => [k, p[i] ?? 0])); break; }
      case 'item': { const q = attrs(a); if (q.printable !== '0') M.items.push({ id: q.objectid, path: q.path, m: mat(q.transform) }); break; }
    }
  }
  const look = (pid, i, d = 0) => { const c = M.group.get(String(pid))?.c[+i || 0]; if (!c || d > 4) return null; if (typeof c === 'string') return c; if (typeof c[0] === 'string') return look(c[0], c[1], d + 1); for (const q of c) { const r = look(q[0], q[1], d + 1); if (r) return r; } return null; };
  M.look = look; return M;
}
// Bambu Studio and Orca, then PrusaSlicer: which filament each part was given, and what color that filament is
async function slicerColours(Z) {
  const S = { fil: [], obj: new Map() }; let x = null; try { x = JSON.parse(await Z.read('Metadata/project_settings.config') || 'null'); } catch (e) { if (e instanceof Bad) throw e; } if (Array.isArray(x?.filament_colour)) S.fil = x.filament_colour.map(hex);
  x = await Z.read('Metadata/model_settings.config'); let o = null, p = null;
  if (x) for (const [, end, t, a] of tags(x)) {
    if (end) { if (t === 'part') p = null; else if (t === 'object') o = null; continue; } const q = attrs(a);
    if (t === 'object') S.obj.set(q.id, o = { e: 0, part: new Map(), vol: [] }); else if (t === 'part' && o) o.part.set(q.id, p = { e: 0, skip: q.subtype && q.subtype !== 'normal_part' }); else if (t === 'metadata' && q.key === 'extruder') { if (p) p.e = +q.value || 0; else if (o) o.e = +q.value || 0; }
  }
  x = await Z.read('Metadata/Slic3r_PE_model.config'); o = p = null;
  if (x) for (const [, end, t, a] of tags(x)) {
    if (end) { if (t === 'volume') p = null; else if (t === 'object') o = null; continue; } const q = attrs(a);
    if (t === 'object') S.obj.set(q.id, o = { e: 0, part: new Map(), vol: [] }); else if (t === 'volume' && o) o.vol.push(p = { a: +q.firstid, b: +q.lastid, e: 0, skip: false }); else if (t === 'metadata') { if (q.key === 'extruder') { if (p) p.e = +q.value || 0; else if (o) o.e = +q.value || 0; } if (p && (q.key === 'volume_type' && q.value !== 'ModelPart' || q.key === 'modifier' && q.value === '1')) p.skip = true; }
  }
  x = await Z.read('Metadata/Slic3r_PE.config'); if (x) for (const k of ['extruder_colour', 'filament_colour']) { const m = new RegExp(`^;?\\s*${k}\\s*=\\s*(.*)$`, 'm').exec(x), c = m ? m[1].split(';').map(q => hex(q.replace(/"/g, ''))) : []; c.forEach((q, i) => { S.fil[i] ||= q; }); }
  return S;
}
async function read3mf(buf, lim) {
  const Z = unzip(buf), rel = await Z.read('_rels/.rels'); let root = null; if (rel) for (const [, , t, a] of tags(rel)) if (t === 'Relationship') { const q = attrs(a); if (/3dmodel$/.test(q.Type || '')) root = q.Target; } root ||= Z.names.find(n => n.endsWith('.model')); const text = root && await Z.read(root); if (!text) throw new Bad('There is no model inside that 3MF file.');
  const mods = new Map(), key = p => p.replace(/^\/+/, '').toLowerCase(), R = readModel(text, lim); mods.set(key(root), R); const get = async p => { const k = key(p); if (!mods.has(k)) { const x = await Z.read(p); if (!x) throw new Bad('That 3MF file points at a part that is missing.'); mods.set(k, readModel(x, lim)); } return mods.get(k); };
  const S = await slicerColours(Z), P = new Buf(Float32Array, 65536), C = new Buf(Uint8Array, 8192), I = new Buf(Uint16Array, 8192), pal = [], names = [], skip = { n: 0 };
  const colour = h => { let i = pal.indexOf(h); if (i < 0) { if (pal.length < 255) i = pal.push(h) - 1; else { let b = 1e9; pal.forEach((q, j) => { const d = far(q || PLAIN, h || PLAIN); if (d < b) { b = d; i = j; } }); } } return i; };
  const walk = async (M, id, m, set, item, depth, leaf) => {
    const o = M.obj.get(id); if (!o || depth > 12) return; if (o.type === 'support' || o.type === 'solidsupport') return; const part = set?.part.get(leaf ?? id); if (part?.skip) { skip.n++; return; }
    if (o.t.n) {
      const e = part?.e || set?.e || (set || o.paint ? 1 : 0), ink = n => S.fil[n - 1] || (o.paint && n ? SPARE[(n - 1) % 8] : null), base = ink(e), nv = o.v.n / 3, V = o.v.a, T = o.t.a, own = o.pid !== undefined ? M.look(o.pid, o.pi) : null, k = colour(own || base), byVol = new Map();
      if (P.n / 9 + o.t.n / 3 > lim) throw new Bad(`That model has more than ${lim / 1e6} million triangles, which is too many here. Try a simpler version of it.`);
      for (let i = 0; i < o.t.n; i += 3) {
        const n = i / 3; let c = k; const q = o.p?.get(n), h = q && M.look(q[0], q[1]); if (h) c = colour(h);
        else if (set?.vol.length) { let w = byVol.get('l'); if (!w || n < w.a || n > w.b) { w = set.vol.find(v => n >= v.a && n <= v.b); byVol.set('l', w); } if (w?.skip) continue; if (w && !own) c = colour(ink(w.e || set.e || 1)); }
        if (T[i] >= nv || T[i + 1] >= nv || T[i + 2] >= nv) continue; const A = []; for (let j = 0; j < 3; j++) { const s = T[i + j] * 3, x = V[s], y = V[s + 1], z = V[s + 2]; A.push((x * m[0] + y * m[3] + z * m[6] + m[9]) * M.unit, (x * m[1] + y * m[4] + z * m[7] + m[10]) * M.unit, (x * m[2] + y * m[5] + z * m[8] + m[11]) * M.unit); }
        const add = (t, c) => { for (const v of t) P.push(v); C.push(c); I.push(item); }, code = o.paint?.get(n); if (!code) { add(A, c); continue; }
        const L = [], fine = unpaint(code, A, (f, t) => L.push([f ? colour(ink(f)) : c, t])); if (!fine) add(A, c); else if (L.every(q => q[0] === L[0][0])) add(A, L[0][0]); else if (P.n / 9 + L.length + (o.t.n - i) / 3 <= lim) for (const [f, t] of L) add(t, f);
        else { const w = new Map(); for (const [f, t] of L) w.set(f, (w.get(f) || 0) + area(t, 0)); add(A, [...w].sort((a, b) => b[1] - a[1])[0][0]); } // too many pieces for this device: the color covering most of it wins
      }
    }
    for (const c of o.c) await walk(c.path ? await get(c.path) : M, c.id, mul(c.m, m), set, item, depth + 1, c.id);
  };
  const items = R.items.length ? R.items : [...R.obj.keys()].map(id => ({ id, m: mat() })); let n = 0;
  for (const it of items) { const s = P.n; await walk(it.path ? await get(it.path) : R, it.id, it.m, S.obj.get(it.id), n, 0); if (P.n > s) { names.push(R.obj.get(it.id)?.name || ''); n++; } if (n > 200) break; }
  const known = pal.some(Boolean), painted = [...mods.values()].some(m => m.painted);
  return { pos: P.a.slice(0, P.n), col: C.a.slice(0, C.n), item: I.a.slice(0, I.n), pal: known ? pal.map(q => q || PLAIN) : [PLAIN], known, names, painted, skipped: skip.n };
}
const PLAIN = '#dcdad4', rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const far = (a, b) => { const p = rgb(a), q = rgb(b), r = (p[0] + q[0]) / 2; return sqrt((2 + r / 256) * (p[0] - q[0]) ** 2 + 4 * (p[1] - q[1]) ** 2 + (2 + (255 - r) / 256) * (p[2] - q[2]) ** 2); };

// ---- STL ----------------------------------------------------------------------
function readStl(buf, lim) {
  const n = buf.byteLength, v = new DataView(buf), many = () => new Bad(`That model has more than ${lim / 1e6} million triangles, which is too many here. Try a simpler version of it.`); if (n < 84) throw new Bad('That STL file is empty or damaged.'); const c = v.getUint32(80, true), head = new TextDecoder('latin1').decode(new Uint8Array(buf, 0, min(n, 2000)));
  let P; if (84 + c * 50 !== n && /^\s*solid/i.test(head) && /facet|endsolid/i.test(head)) {
    const x = new TextDecoder('latin1').decode(buf), r = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi, b = new Buf(Float32Array, 65536); let m; while ((m = r.exec(x))) { b.push(+m[1]); b.push(+m[2]); b.push(+m[3]); if (b.n > lim * 9) throw many(); } P = b.a.slice(0, b.n - b.n % 9);
  } else { if (c > lim) throw 84 + c * 50 <= n ? many() : new Bad('That does not look like an STL file.'); if (!c || 84 + c * 50 > n) throw new Bad('That STL file is empty or damaged.'); P = new Float32Array(c * 9); for (let i = 0, o = 96; i < c; i++, o += 50) for (let j = 0; j < 9; j++) P[i * 9 + j] = v.getFloat32(o + j * 4, true); }
  return { pos: P, col: new Uint8Array(P.length / 9), item: new Uint16Array(P.length / 9), pal: [PLAIN], known: false, names: [''], painted: false, skipped: 0 };
}

export async function readFile(buf, name, lim) {
  const s = new Uint8Array(buf, 0, min(4, buf.byteLength)), zip = s[0] === 0x50 && s[1] === 0x4b; if (!zip && /\.3mf$/i.test(name)) throw new Bad('That 3MF file is damaged or incomplete.');
  const r = zip ? await read3mf(buf, lim) : readStl(buf, lim), P = r.pos; let k = 0; // drop slivers with no area and anything that is not a number
  for (let i = 0; i < P.length; i += 9) { const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], a = hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx); if (!(a > 0 && a < Infinity)) continue; if (k !== i) { P.copyWithin(k, i, i + 9); r.col[k / 9] = r.col[i / 9]; r.item[k / 9] = r.item[i / 9]; } k += 9; }
  if (k < 36) throw new Bad('There is no solid shape in that file.'); r.pos = P.slice(0, k); r.col = r.col.slice(0, k / 9); r.item = r.item.slice(0, k / 9);
  const w = new Float64Array(r.pal.length); for (let i = 0; i < k; i += 9) w[r.col[i / 9]] += area(r.pos, i); const f = fold(r.pal, w, 8); for (let i = 0; i < r.col.length; i++) r.col[i] = f.map[r.col[i]]; r.merged = r.pal.filter((_, i) => w[i] > 0).length > f.pal.length; r.pal = f.pal; r.w = f.w; return r;
}
const area = (P, i) => { const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2]; return hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) / 2; };
// bring a palette down to n colors: the pair that would be missed least is merged, and the color covering more wins
export function fold(pal, w, n) {
  const g = pal.map((c, i) => ({ c, w: w[i], m: [i] })).filter(q => q.w > 0); if (!g.length) g.push({ c: pal[0], w: 1, m: [0] });
  for (; ;) { let b = 1e99, x = 0, y = 0; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const d = far(g[i].c, g[j].c), s = d < 12 ? d * 1e-6 : d * sqrt(min(g[i].w, g[j].w)); if (s < b) { b = s; x = i; y = j; } } if (g.length <= n && !(b < 1e-4 && g.length > 1)) break; const [p, q] = g[x].w >= g[y].w ? [x, y] : [y, x]; g[p].w += g[q].w; g[p].m.push(...g[q].m); g.splice(q, 1); }
  g.sort((a, b) => b.w - a.w); const map = new Uint8Array(max(pal.length, 1)); g.forEach((q, i) => q.m.forEach(j => { map[j] = i; })); return { pal: g.map(q => q.c), w: g.map(q => q.w), map };
}

// when there are too many colors, the ones somebody brushed on are the last to go
export function keepInk(u, w) { const all = w.reduce((a, b) => a + b, 0); u.pal.forEach((c, i) => { if (w[i] > 0 && u.brush?.includes(c)) w[i] += all; }); }

// ---- triangles to solid ---------------------------------------------------------
// Rays along all three axes count how often they enter and leave the surface, then vote. A hole spoils a few rays in
// one direction, and the other two directions outvote it. Overlapping parts simply join.
const FAR = 4, Q = 256; // distances are kept to a quarter of a hundredth of a millimeter, and stop growing at 4 mm
export function solidify(P, col, cells, many) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const a = i % 3; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i]; }
  const D = hi.map((v, i) => v - lo[i]); let h = max(.2, Math.cbrt(D[0] * D[1] * D[2] / cells)), nx, ny, nz; for (; ;) { [nx, ny, nz] = D.map(d => ceil(d / h) + 6); if (nx * ny * nz <= cells) break; h *= 1.02; }
  const N = [nx, ny, nz], X0 = lo.map(v => v - 2.4637 * h), st = [1, nx, nx * ny], NN = nx * ny * nz, vote = new Int8Array(NN), diff = new Int8Array(NN), n = P.length; let bad = 0, hit = 0;
  const T = new Float32Array(n); for (let i = 0; i < n; i++) T[i] = (P[i] - X0[i % 3]) / h; // grid units
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, v = (a + 2) % 3, sa = st[a], su = st[u], sv = st[v], Na = N[a]; diff.fill(0);
    for (let i = 0; i < n; i += 9) {
      const U = [T[i + u], T[i + 3 + u], T[i + 6 + u]], V = [T[i + v], T[i + 3 + v], T[i + 6 + v]], W = [T[i + a], T[i + 3 + a], T[i + 6 + a]], det = (U[1] - U[0]) * (V[2] - V[0]) - (U[2] - U[0]) * (V[1] - V[0]); if (det === 0) continue;
      const s = det > 0 ? -1 : 1, gu = ((W[1] - W[0]) * (V[2] - V[0]) - (W[2] - W[0]) * (V[1] - V[0])) / det, gv = ((U[1] - U[0]) * (W[2] - W[0]) - (U[2] - U[0]) * (W[1] - W[0])) / det, w0 = min(...W), w1 = max(...W);
      const j1 = ceil(max(...V)); for (let j = ceil(min(...V)); j < j1; j++) {
        let c = [], k = 0; for (let e = 0; e < 3; e++) { let p = e, q = (e + 1) % 3; if (V[p] > V[q] || V[p] === V[q] && U[p] > U[q]) { const t = p; p = q; q = t; } if (V[p] <= j && j < V[q]) c[k++] = U[p] + (U[q] - U[p]) * ((j - V[p]) / (V[q] - V[p])); } // each edge always the same way round, so neighbors agree
        if (k < 2) continue; const a0 = ceil(min(c[0], c[1])), a1 = ceil(max(c[0], c[1])); for (let q = a0; q < a1; q++) { const w = max(w0, min(w1, W[0] + gu * (q - U[0]) + gv * (j - V[0]))), z = min(Na - 1, ceil(w)); diff[q * su + j * sv + z * sa] += s; }
      }
    }
    for (let j = 0; j < N[v]; j++) for (let i = 0; i < N[u]; i++) {
      const o = i * su + j * sv; let c = 0, any = 0; for (let k = 0, q = o; k < Na; k++, q += sa) if (diff[q]) { c += diff[q]; any = 1; } if (!any) { for (let k = 0, q = o; k < Na; k++, q += sa) vote[q]--; continue; } hit++; if (c & 1) { bad++; continue; }
      const par = c !== 0; let w = 0; if (par) bad += .5; for (let k = 0, q = o; k < Na; k++, q += sa) { w += diff[q]; vote[q] += (par ? w & 1 : w !== 0) ? 1 : -1; }
    }
  }
  // true distance to the triangles, close to the surface only
  const R = new Float32Array(NN).fill(1e9), C = many ? new Uint8Array(NN) : null, I = many ? new Float32Array(NN).fill(1e9) : null, B = 1.75;
  for (let i = 0; i < n; i += 9) {
    const ax = T[i], ay = T[i + 1], az = T[i + 2], bx = T[i + 3], by = T[i + 4], bz = T[i + 5], cx = T[i + 6], cy = T[i + 7], cz = T[i + 8]; const m = [(by - ay) * (cz - az) - (bz - az) * (cy - ay), (bz - az) * (cx - ax) - (bx - ax) * (cz - az), (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)];
    const a = abs(m[0]) >= abs(m[1]) && abs(m[0]) >= abs(m[2]) ? 0 : abs(m[1]) >= abs(m[2]) ? 1 : 2; if (!m[a]) continue; const u = (a + 1) % 3, v = (a + 2) % 3, gu = -m[u] / m[a], gv = -m[v] / m[a], r = B * sqrt(1 + gu * gu + gv * gv), k = many ? col[i / 9] : 0, q = [0, 0, 0];
    let ink = !!C; if (ink) { const l = B * 1.2 / hypot(m[0], m[1], m[2]), at = z => { const o = [0, 1, 2].map(e => Math.round((T[i + e] + T[i + 3 + e] + T[i + 6 + e]) / 3 + m[e] * l * z)); return vote[max(0, min(nx - 1, o[0])) + max(0, min(ny - 1, o[1])) * nx + max(0, min(nz - 1, o[2])) * st[2]] > 0; }; ink = !(at(1) && at(-1)); } // a face buried in the solid never shows, so its color must not either
    const L = [0, 1, 2].map(e => max(0, ceil(min(T[i + e], T[i + 3 + e], T[i + 6 + e]) - B))), H = [0, 1, 2].map(e => min(N[e] - 1, floor(max(T[i + e], T[i + 3 + e], T[i + 6 + e]) + B)));
    for (q[v] = L[v]; q[v] <= H[v]; q[v]++) for (q[u] = L[u]; q[u] <= H[u]; q[u]++) { const w = T[i + a] + gu * (q[u] - T[i + u]) + gv * (q[v] - T[i + v]), e = min(H[a], floor(w + r)); for (q[a] = max(L[a], ceil(w - r)); q[a] <= e; q[a]++) { const s = q[0] + q[1] * nx + q[2] * st[2], d = near(q[0], q[1], q[2], ax, ay, az, bx, by, bz, cx, cy, cz); if (d < R[s]) R[s] = d; if (ink && d < I[s]) { I[s] = d; C[s] = k; } } }
  }
  // keep that distance only where inside meets outside: surfaces buried in the solid do not count
  const keep = diff.fill(0); let vol = 0;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) { let s = k * st[2] + j * nx; for (let i = 0; i < nx - 1; i++, s++) { const a = vote[s] > 0; if (a) vol++; if ((vote[s + 1] > 0) !== a || (vote[s + nx] > 0) !== a || (vote[s + nx + 1] > 0) !== a || (vote[s + st[2]] > 0) !== a || (vote[s + st[2] + 1] > 0) !== a || (vote[s + st[2] + nx] > 0) !== a || (vote[s + st[2] + nx + 1] > 0) !== a) { const t = s + st[2]; keep[s] = keep[s + 1] = keep[s + nx] = keep[s + nx + 1] = keep[t] = keep[t + 1] = keep[t + nx] = keep[t + nx + 1] = 1; } } }
  if (C) { // tidy the edges between colors: each surface cell goes with most of its neighbors
    const was = C.slice(), n = new Uint8Array(256); for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1, s = k * st[2] + j * nx + 1; i < nx - 1; i++, s++) { if (!keep[s]) continue; let b = was[s], same = 1; for (const o of [1, -1, nx, -nx, st[2], -st[2]]) if (keep[s + o] && was[s + o] !== b) same = 0; if (same) continue; n.fill(0, 0, 9); n[b] = 1; for (let z = -1; z < 2; z++) for (let y = -1; y < 2; y++) for (let x = -1; x < 2; x++) { const t = s + x + y * nx + z * st[2]; if (keep[t] && I[t] < 1e8) n[was[t]]++; } for (let q = 0; q < 8; q++) if (n[q] > n[b]) b = q; C[s] = b; }
  }
  for (let s = 0; s < NN; s++) R[s] = keep[s] ? R[s] < 1e8 ? sqrt(R[s]) : 1 : 1e9; const near1 = []; for (let k = -1; k < 1; k++) for (let j = -1; j < (k ? 2 : 1); j++) for (let i = -1; i < 2; i++) if (k || j || i < 0) if (k < 0 || j < 0 || !j && i < 0) near1.push([i + j * nx + k * st[2], hypot(i, j, k)]);
  const no = near1.map(q => q[0]), nd = near1.map(q => q[1]), K = no.length; for (const dir of [1, -1]) for (let kk = 1; kk < nz - 1; kk++) for (let jj = 1; jj < ny - 1; jj++) { const k = dir > 0 ? kk : nz - 1 - kk, j = dir > 0 ? jj : ny - 1 - jj, o = k * st[2] + j * nx; for (let ii = 1; ii < nx - 1; ii++) { const s = o + (dir > 0 ? ii : nx - 1 - ii); if (keep[s]) continue; let d = R[s], c = -1; for (let e = 0; e < K; e++) { const t = s + dir * no[e], g = R[t] + nd[e]; if (g < d) { d = g; c = t; } } if (c >= 0) { R[s] = d; if (C) C[s] = C[c]; } } }
  const d = new Int16Array(NN); for (let s = 0; s < NN; s++) { let v = min(FAR, R[s] * h); if (v > 1.5) v = Math.round(v * 16) / 16; d[s] = Math.round((vote[s] > 0 ? -v : v) * Q); }
  return { h, nx, ny, nz, x0: X0[0], y0: X0[1], z0: X0[2], d, c: C, vol: vol * h ** 3, bad: hit ? bad / hit : 1 };
}
function near(px, py, pz, ax, ay, az, bx, by, bz, cx, cy, cz) { // squared distance from a point to a triangle
  const abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) return apx * apx + apy * apy + apz * apz;
  const bqx = px - bx, bqy = py - by, bqz = pz - bz, d3 = abx * bqx + aby * bqy + abz * bqz, d4 = acx * bqx + acy * bqy + acz * bqz; if (d3 >= 0 && d4 <= d3) return bqx * bqx + bqy * bqy + bqz * bqz; const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return (apx - v * abx) ** 2 + (apy - v * aby) ** 2 + (apz - v * abz) ** 2; }
  const cqx = px - cx, cqy = py - cy, cqz = pz - cz, d5 = abx * cqx + aby * cqy + abz * cqz, d6 = acx * cqx + acy * cqy + acz * cqz; if (d6 >= 0 && d5 <= d6) return cqx * cqx + cqy * cqy + cqz * cqz; const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return (apx - w * acx) ** 2 + (apy - w * acy) ** 2 + (apz - w * acz) ** 2; }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return (bqx - w * (cx - bx)) ** 2 + (bqy - w * (cy - by)) ** 2 + (bqz - w * (cz - bz)) ** 2; }
  const m = 1 / (va + vb + vc), v = vb * m, w = vc * m; return (apx - v * abx - w * acx) ** 2 + (apy - v * aby - w * acy) ** 2 + (apz - v * abz - w * acz) ** 2;
}
// a small copy for shelves and pictures, light enough to keep in memory for every upload
export function shrink(g, cells = 26e4) {
  const f = field(g), k = colours(g), W = [g.nx, g.ny, g.nz].map(n => (n - 1) * g.h), h = max(g.h, .7, Math.cbrt(W[0] * W[1] * W[2] / cells)), [nx, ny, nz] = W.map(w => ceil(w / h) + 1), d = new Int16Array(nx * ny * nz), c = g.c ? new Uint8Array(d.length) : null;
  for (let z = 0, q = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, q++) { const X = g.x0 + x * h, Y = g.y0 + y * h, Z = g.z0 + z * h; d[q] = Math.round(f(X, Y, Z) * Q); if (c) c[q] = k(X, Y, Z); } return { h, nx, ny, nz, x0: g.x0, y0: g.y0, z0: g.z0, d, c };
}
export function field(g) {
  const { h, nx, ny, nz, x0, y0, z0, d } = g, sz = nx * ny, ih = 1 / h, X = nx - 1.001, Y = ny - 1.001, Z = nz - 1.001;
  return (x, y, z) => {
    let u = (x - x0) * ih, v = (y - y0) * ih, w = (z - z0) * ih, out = 0; if (u < 0) { out = -u; u = 0; } else if (u > X) { out = u - X; u = X; } if (v < 0) { out = max(out, -v); v = 0; } else if (v > Y) { out = max(out, v - Y); v = Y; } if (w < 0) { out = max(out, -w); w = 0; } else if (w > Z) { out = max(out, w - Z); w = Z; }
    const i = u | 0, j = v | 0, k = w | 0, q = k * sz + j * nx + i; u -= i; v -= j; w -= k; const r = q + sz;
    const a = (d[q] * (1 - u) + d[q + 1] * u) * (1 - v) + (d[q + nx] * (1 - u) + d[q + nx + 1] * u) * v, b = (d[r] * (1 - u) + d[r + 1] * u) * (1 - v) + (d[r + nx] * (1 - u) + d[r + nx + 1] * u) * v; return (a * (1 - w) + b * w) / Q + out * h;
  };
}
export function colours(g) { const { h, nx, ny, nz, x0, y0, z0, c } = g, ih = 1 / h; return c ? (x, y, z) => { const i = (x - x0) * ih + .5 | 0, j = (y - y0) * ih + .5 | 0, k = (z - z0) * ih + .5 | 0; return c[(k < 0 ? 0 : k >= nz ? nz - 1 : k) * nx * ny + (j < 0 ? 0 : j >= ny ? ny - 1 : j) * nx + (i < 0 ? 0 : i >= nx ? nx - 1 : i)]; } : () => 0; }
