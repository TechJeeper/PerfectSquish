// Does the heavy part of loading somebody's model away from the page, so the game keeps moving.
import { readFile, solidify, shrink, field, Bad } from './mesh.js';
const pack = async a => { if (!a) return null; const u = new Uint8Array(a.buffer); if (typeof CompressionStream === 'undefined') return { z: 0, b: u }; return { z: 1, b: new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()) }; };
const open = () => new Bad('That model is not a closed solid, so the slicer cannot tell inside from outside. Try repairing it in your slicer first, then export it again.');
// For every triangle: 1 faces out, -1 is wound the wrong way, 0 is buried where two parts join. A rough solid is enough to tell.
function sides(r) {
  const P = r.pos, g = solidify(P, r.col, 8e5, false), f = field(g), e = g.h * 1.1, S = new Int8Array(P.length / 9); if (g.bad > .45) throw open();
  for (let i = 0; i < P.length; i += 9) { const ax = P[i + 3] - P[i], ay = P[i + 4] - P[i + 1], az = P[i + 5] - P[i + 2], bx = P[i + 6] - P[i], by = P[i + 7] - P[i + 1], bz = P[i + 8] - P[i + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, k = e / Math.hypot(x, y, z), X = (P[i] + P[i + 3] + P[i + 6]) / 3, Y = (P[i + 1] + P[i + 4] + P[i + 7]) / 3, Z = (P[i + 2] + P[i + 5] + P[i + 8]) / 3, a = f(X + x * k, Y + y * k, Z + z * k) < 0, b = f(X - x * k, Y - y * k, Z - z * k) < 0; S[i / 9] = a && b ? 0 : a ? -1 : 1; } return S;
}
export async function run(q) {
  try {
    if (q.cmd === 'read') { const r = await readFile(await q.file.arrayBuffer(), q.file.name, q.lim); r.side = sides(r); return { ok: r, move: [r.pos.buffer, r.col.buffer, r.item.buffer, r.side.buffer] }; }
    const g = solidify(q.pos, q.col, q.cells, q.many); if (g.bad > .3 || !g.vol) throw open();
    const low = shrink(g), { d, c, ...head } = g; return { ok: { g, low, disk: { head, d: await pack(d), c: await pack(c) } }, move: [d.buffer, low.d.buffer, ...(c ? [c.buffer, low.c.buffer] : [])] };
  } catch (e) { return { bad: e instanceof Bad ? e.message : e instanceof RangeError || /memory|allocation/i.test(e.message) ? 'That model needs more memory than this device can spare. Try a smaller size or a simpler version.' : 'The game could not read that file.', why: String(e.message) }; }
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) { self.onmessage = async e => { const r = await run(e.data), { move, ...m } = r; self.postMessage(m, move || []); }; self.postMessage('up'); }
