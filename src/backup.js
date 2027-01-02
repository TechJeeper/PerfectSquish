// Moving a shop to another device: a backup file with everything in it, or a code to paste. Nothing is sent anywhere.
import { FILAMENTS, MACHINES, UPGRADES } from './data.js';
import { VERSION } from './changelog.js';
import { tx } from './uploads.js';

const $ = i => document.getElementById(i), KEY = 'perfect-squish-1', PREV = 'perfect-squish-prev', TRY = 'perfect-squish-try', UNDO = '_undo', S2 = ['low', 'full'], TOUCH = matchMedia('(pointer: coarse)').matches;
const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => localStorage.setItem(k, v), del: k => { try { localStorage.removeItem(k); } catch { } } };
const MAGIC = 'PERFECTSQUISH1', TAG = 'SQUISH1:', enc = new TextEncoder(), dec = new TextDecoder(), ARR = { Uint8Array, Int8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array };
const bad = t => Object.assign(new Error(t), { say: t });

// ---- packing ----------------------------------------------------------------------
const CRC = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; });
const crc = u => { let c = -1; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ c >>> 8; return (c ^ -1) >>> 0; };
const pipe = async (u, s) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
// one byte for how it is packed, four to check that nothing got lost on the way, then the contents
async function seal(u) { const z = typeof CompressionStream === 'undefined' ? 0 : 1, b = z ? await pipe(u, new CompressionStream('deflate-raw')) : u, o = new Uint8Array(b.length + 5); o[0] = z; new DataView(o.buffer).setUint32(1, crc(b)); o.set(b, 5); return o; }
async function unseal(o) {
  if (o.length < 6 || o[0] > 1) throw 0; const b = o.subarray(5); if (crc(b) !== new DataView(o.buffer, o.byteOffset).getUint32(1)) throw 0;
  if (!o[0]) return b; if (typeof DecompressionStream === 'undefined') throw bad('This browser is too old to open it. Update the browser and try again.'); return pipe(b, new DecompressionStream('deflate-raw'));
}
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
// uploaded models are mostly number arrays: they go behind the text, and the text says where
function flat(o) {
  const parts = []; let n = 0; const t = JSON.stringify(o, (k, v) => { if (v instanceof ArrayBuffer) v = new Uint8Array(v); if (!ArrayBuffer.isView(v)) return v; const b = new Uint8Array(v.buffer, v.byteOffset, v.byteLength); parts.push(b); n += b.length; return { $arr: [v.constructor.name, n - b.length, b.length] }; });
  const h = enc.encode(t), out = new Uint8Array(4 + h.length + n); new DataView(out.buffer).setUint32(0, h.length); out.set(h, 4); let at = 4 + h.length; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
function unflat(u) { const n = new DataView(u.buffer, u.byteOffset).getUint32(0), at = 4 + n; return JSON.parse(dec.decode(u.subarray(4, at)), (k, v) => { if (!v?.$arr) return v; const [c, o, l] = v.$arr; if (!Object.hasOwn(ARR, c)) throw 0; return new ARR[c](u.slice(at + o, at + o + l).buffer); }); }

// ---- checking what comes in -------------------------------------------------------
// A code can come from anyone, so no text in it may turn into part of the page, and nothing may be of the wrong kind
const QUOTE = { '<': '‹', '>': '›', '"': '”', '`': '’', '\\': '/' }, COL = /^#[0-9a-f]{3,8}$/i, BANNED = ['__proto__', 'constructor', 'prototype'];
const clean = (v, k = '', d = 0) => {
  if (d > 12) return null; if (typeof v === 'string') return v.slice(0, 4000).replace(/[<>"`\\]/g, c => QUOTE[c]); if (typeof v === 'number') return Number.isFinite(v) ? v : 0; if (v === null || typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.map(q => k === 'pal' ? COL.test(q) ? q : '#888888' : clean(q, k, d + 1)); if (typeof v !== 'object') return null;
  const o = {}; for (const q of Object.keys(v)) if (!BANNED.includes(q)) o[clean(q)] = clean(v[q], q, d + 1); return o;
};
const LISTS = ['owned', 'up', 'machines', 'stars', 'shelf', 'lic', 'designs', 'ups', 'jobs', 'ach', 'plates', 'nz', 'thanks'], MAPS = ['done', 'fil', 'fests', 'best', 'stock', 'grime', 'cm', 'mag', 'ds', 'kits', 'pset', 'glue', 'crisp', 'deco', 'zz', 'ms', 'did', 'bb'], NUMS = ['money', 'rep', 'n', 'asks', 'askI', 'bench', 'xseq', 'dseq', 'camOff'];
export function checkSave(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Number.isFinite(raw.money) || !Array.isArray(raw.owned)) throw 0; const s = clean(raw), ids = L => new Set(L.map(q => q.id));
  for (const k of LISTS) if (k in s && !Array.isArray(s[k])) delete s[k]; for (const k of MAPS) if (k in s && (typeof s[k] !== 'object' || !s[k] || Array.isArray(s[k]))) delete s[k]; for (const k of NUMS) if (k in s && typeof s[k] !== 'number') delete s[k];
  if ('name' in s) s.name = String(s.name ?? '').replace(/['&]/g, '').slice(0, 16); s.money = Math.max(0, Math.min(1e9, s.money));
  const F = ids(FILAMENTS), M = ids(MACHINES), U = ids(UPGRADES); s.owned = s.owned.filter(i => F.has(i)); if (!s.owned.length) s.owned = ['orange', 'white']; if (s.machines) s.machines = s.machines.filter(i => M.has(i)); if (!s.machines?.length) s.machines = ['k3']; if (!s.machines.includes(s.machine)) s.machine = s.machines[0]; if (s.up) s.up = s.up.filter(i => U.has(i));
  return s;
}
const newer = v => { const a = String(v).split('.').map(Number), b = VERSION.split('.').map(Number); for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); return false; };
const checked = p => { if (!p || typeof p !== 'object') throw 0; if (newer(p.v)) throw bad(`It was saved with version ${String(p.v).replace(/[^\d.]/g, '').slice(0, 9)} of the game and this is ${VERSION}. Reload the page to update, then try again.`); return { t: Number.isFinite(p.t) ? p.t : 0, save: checkSave(p.save), low: p.low && typeof p.low === 'object' ? p.low : {}, full: p.full && typeof p.full === 'object' ? p.full : {} }; };
// a code has no room for uploaded models, so nothing in it may point at one
function light(save) {
  const s = JSON.parse(JSON.stringify(save)), gone = new Set((s.ups || []).map(u => u.id)), dead = k => { const m = String(k).split(':')[0]; return gone.has(m) || m.startsWith('p_'); }; s.ups = []; for (const o of [s.best, s.stock]) for (const k of Object.keys(o || {})) if (dead(k)) delete o[k];
  s.shelf = (s.shelf || []).filter(q => !dead(q.m)); if (s.jobs) s.jobs = s.jobs.filter(q => !dead(q.model)); if (s.cm) { if (dead(s.cm.sub || '')) s.cm.sub = ''; if (dead(s.cm.last?.k || '')) s.cm.last = null; } return s;
}
async function files() { const o = { low: {}, full: {} }; for (const S of S2) { const k = await tx([S], 'readonly', s => s.getAllKeys()), v = await tx([S], 'readonly', s => s.getAll()); k.forEach((q, i) => { if (q !== UNDO) o[S][q] = v[i]; }); } return o; }
const putFiles = (o, undo) => tx(S2, 'readwrite', (a, b) => { a.clear(); b.clear(); for (const k in o.low) a.put(o.low[k], k); for (const k in o.full) b.put(o.full[k], k); if (undo) b.put(undo, UNDO); });
export async function makeFile(save) { let f; try { f = await files(); } catch (e) { if (save.ups?.length) throw e; f = { low: {}, full: {} }; } return new Blob([MAGIC, await seal(flat({ v: VERSION, t: Date.now(), save, ...f }))], { type: 'application/octet-stream' }); }
export async function openFile(blob) { const u = new Uint8Array(await blob.arrayBuffer()); if (dec.decode(u.subarray(0, MAGIC.length)) !== MAGIC) throw bad('That is not a Perfect Squish backup. Backup files end in .squish.'); try { return checked(unflat(await unseal(u.slice(MAGIC.length)))); } catch (e) { throw e?.say ? e : bad('That backup file is damaged, so it was not opened. Try saving it again on the other device.'); } }
export const makeCode = async save => TAG + b64(await seal(enc.encode(JSON.stringify({ v: VERSION, t: Date.now(), save: light(save) })))) + ':';
export async function openCode(text) {
  const t = String(text).replace(/\s+/g, ''), i = t.indexOf(TAG), r = i < 0 ? '' : t.slice(i + TAG.length), e = r.indexOf(':'); if (!t) throw bad('Paste a code first.'); if (i < 0) throw bad(`That is not a shop code. They start with ${TAG}`); if (e < 0) throw bad('Part of that code is missing. Copy all of it, right up to the colon at the end.');
  try { const p = checked(JSON.parse(dec.decode(await unseal(Uint8Array.from(atob(r.slice(0, e)), c => c.charCodeAt(0)))))); p.save = light(p.save); return { ...p, low: {}, full: {}, code: 1 }; } catch (x) { throw x?.say ? x : bad('Some of that code got changed or lost on the way. Copy it again, or use a backup file.'); }
}

// ---- the screens ------------------------------------------------------------------
const say = s => { const n = (s.machines || []).length, r = (s.owned || []).length, u = (s.ups || []).length, k = (s.designs || []).length, p = (q, w) => `${q} ${w}${q === 1 ? '' : 's'}`; return `${s.name ? s.name + ': ' : ''}$${Math.round(s.money).toLocaleString('en-US')}, ${Math.round(s.rep || 0).toLocaleString('en-US')} reputation, ${p(s.n || 0, 'order')} shipped, ${p(n, 'printer')}, ${p(r, 'filament')}${k ? `, ${p(k, 'design')}` : ''}${u ? `, ${p(u, 'uploaded model')}` : ''}`; };
export const Backup = {
  backRow() { return `<div class="bk"><h3>Back up or move your shop</h3><p>Your shop lives in this browser only. A file keeps everything. A code is quicker, but leaves out models you uploaded.</p><div class="tog"><button data-a="bkfile">Save a file</button><button data-a="bkcode">Copy a code</button><button data-a="bkload">Load a shop</button></div>${LS.get(PREV) ? '<button data-a="bkundo">Bring back the shop you had before</button>' : ''}</div>`; },
  bkErr(t) { const e = $('bkE'); if (e) { e.textContent = t; e.hidden = false; e.scrollIntoView({ block: 'nearest' }); } else this.modal(`<h2>That did not work</h2><p>${t}</p><div class="tog"><button data-a="bkload">Try again</button><button data-a="settings">Back</button></div>`); },
  async bkFile() {
    if (this.bkB) return; this.bkB = 1; this.store(); let f; try { f = new File([await makeFile(this.save)], `perfect-squish-${new Date().toLocaleDateString('sv')}.squish`, { type: 'application/octet-stream' }); } catch { return this.toast('This browser would not hand over your uploaded models. Reload the page and try again.', 5); } finally { this.bkB = 0; }
    if (TOUCH && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4); this.toast(`Saved as ${f.name}. Look in your downloads.`, 5);
  },
  async bkCode() {
    this.store(); const c = await makeCode(this.save); this.modal(`<h2>Your shop code</h2><p>Send it to yourself, then paste it on the other device under Settings, Load a shop.</p><div class="shT"><textarea id="bkT" rows="5" readonly spellcheck="false" aria-label="Shop code">${c}</textarea></div><p id="bkE" role="status"></p>${this.save.ups?.length ? '<p>Your uploaded models are not in it. Save a file to take those along.</p>' : ''}<div class="foot" style="padding:0;border:0"><button data-a="settings">Back</button><button class="go" data-a="bkcopy">Copy again</button></div>`); this.bkCopy();
  },
  async bkCopy() { const t = $('bkT'); let ok = false; try { await navigator.clipboard.writeText(t.value); ok = true; } catch { t.select(); try { ok = document.execCommand('copy'); } catch { } } const e = $('bkE'); if (e) e.textContent = ok ? `Copied, all ${t.value.length.toLocaleString('en-US')} characters.` : 'This browser would not copy it. Select the text above and copy it yourself.'; },
  bkLoad() { this.modal(`<h2>Load a shop</h2><p>Paste a shop code, or choose a backup file. You will see what is in it first.</p><div class="shT"><textarea id="bkT" rows="4" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Paste a shop code" placeholder="${TAG}…"></textarea></div><p class="need" id="bkE" role="alert" hidden></p><button data-a="bkpick">Choose a backup file</button><div class="foot" style="padding:0;border:0"><button data-a="settings">Back</button><button class="go" data-a="bkread">Open this code</button></div>`); },
  bkPick() { const i = document.createElement('input'); i.type = 'file'; if (!TOUCH) i.accept = '.squish'; i.hidden = true; document.body.append(i); i.addEventListener('change', () => { const f = i.files[0]; i.remove(); if (f) this.bkOpen(() => openFile(f)); }); i.addEventListener('cancel', () => i.remove()); i.click(); },
  bkRead() { const t = $('bkT').value; this.bkOpen(() => openCode(t)); },
  async bkOpen(f) {
    let p; try { p = await f(); } catch (e) { return this.bkErr(e.say || 'That could not be read.'); } this.bkP = p; const d = p.t && p.t < Date.now() + 864e5 ? new Date(p.t).toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
    this.modal(`<h2>Open this shop?</h2><div class="shop"><h3>In the backup</h3><p>${say(p.save)}.${d ? ` Saved ${d}.` : ''}</p></div><div class="shop"><h3>In this browser now</h3><p>${say(this.save)}.</p></div><p>The backup takes the place of the shop you have now.${p.code && this.save.ups?.length ? ' Your uploaded models go with it, because a code has none.' : ''} If you change your mind, Settings can bring the old one back.</p><div class="foot" style="padding:0;border:0"><button data-a="settings">Keep mine</button><button class="go" data-a="bkgo">Open it</button></div>`);
  },
  // the shop you had is packed up and put aside in the same step, so there is always a way back
  async bkGo(p = this.bkP) {
    if (!p || this.bkB) return; this.bkB = 1; const s = p.save, old = LS.get(KEY) || JSON.stringify(this.save); for (const k of ['tier', 'mute']) if (this.save[k] === undefined) delete s[k]; else s[k] = this.save[k]; // these belong to the device
    try { this.store(); await putFiles(p, await makeFile(this.save)); } catch { if (Object.keys(p.low).length || this.save.ups?.length) { this.bkB = 0; return this.bkErr('This device has no room for both shops, so nothing was changed. Remove an uploaded model and try again.'); } }
    this.frozen = 1; try { LS.set(PREV, old); LS.set(KEY, JSON.stringify(s)); LS.set(TRY, '1'); } catch { this.frozen = 0; this.bkB = 0; LS.set(KEY, old); return this.bkErr('This browser would not store it, so your shop was left as it was.'); } location.reload();
  },
  async bkUndo() {
    let p = null; try { const b = await tx(['full'], 'readonly', s => s.get(UNDO)); if (b) p = await openFile(b); } catch { } if (!p) try { p = { t: 0, save: checkSave(JSON.parse(LS.get(PREV))), low: {}, full: {} }; } catch { return this.bkErr('The old shop could not be read.'); } this.bkOpen(async () => p);
  },
  // called while starting up. A loaded shop that never finished opening is swapped back for the old one
  bkGuard() { const t = LS.get(TRY); if (!t) return; if (t === '1') { try { LS.set(TRY, '2'); } catch { } return; } const old = LS.get(PREV); LS.del(TRY); if (!old) return; try { LS.set(KEY, old); LS.del(PREV); this.bkFix = 1; } catch { } },
  async bkFixFiles() { if (this.bkFix) try { const b = await tx(['full'], 'readonly', s => s.get(UNDO)); if (b) await putFiles(await openFile(b)); } catch { } },
  bkDone() { const t = LS.get(TRY); LS.del(TRY); if (this.bkFix) this.toast('The shop you loaded did not finish opening, so your old one is back.', 7); else if (t) this.toast(`Your shop is here${this.save.name ? `, ${this.save.name}` : ''}. Settings can undo this.`, 5); },
  bkWipe() { LS.del(PREV); LS.del(TRY); },
};
