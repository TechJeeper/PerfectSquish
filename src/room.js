// The workbench around the printer.
import { mugWrap } from './mugs.js';
import * as THREE from 'three';
import { Kit, material, hookNormalMatrix } from './core.js';
import { rbox, cyl, bcyl, ring, tube, shapeGeo, rrect, circ, screw, makeSpool } from './printer.js';
import { canvasTex } from './textures.js';
const { PI, sin, cos, abs, hypot, max, min } = Math;
const V2 = (...p) => p.map(q => new THREE.Vector2(...q));
const aoAttr = (g, v = 1) => { g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };

export function buildRoom(M, tex, q) {
  const root = new THREE.Group(), bakeList = [];
  const plane = (w, h, sx, sy, mat) => { const g = aoAttr(new THREE.PlaneGeometry(w, h, sx, sy)); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; hookNormalMatrix(m); return m; };
  const surf = (t, o = {}) => material({ map: t.map, normalMap: t.normalMap, gammaMap: true, roughness: 1, ...o });
  // bench top
  const wood = surf(tex.wood, { normalStrength: .55 });
  const top = plane(1900, 800, 230, 100, wood); top.rotation.x = -PI / 2; top.position.set(60, 0, 65); { const uv = top.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1900 / 1400, uv.getY(i) * 800 / 700); } root.add(top); bakeList.push(top);
  const lip = plane(1900, 42, 60, 2, surf(tex.wood, { normalStrength: .5, color: 0xd8c8b8 })); lip.position.set(60, -21, 465); lip.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = i & 1 ? v * .06 : v * 1.35; }); root.add(lip); bakeList.push(lip);
  // wall and pegboard
  const wall = plane(3000, 1500, 90, 50, surf(tex.wall, { normalStrength: .6 })); wall.position.set(0, 600, -352); { const uv = wall.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 3); } root.add(wall); bakeList.push(wall);
  const PW = 25.4 * 46, PH = 25.4 * 24; const peg = plane(PW, PH, 140, 74, surf(tex.peg, { normalStrength: .9 })); peg.position.set(40, 455, -330); { const uv = peg.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - .5) * 46 / 10 + .5, (uv.getY(i) - .5) * 24 / 10 + .5); } root.add(peg); bakeList.push(peg);

  const mats = { ...M,
    walnut: material({ color: 0x4a2d1b, roughness: .5 }), grey: material({ color: 0x5c6163, roughness: .5 }), teal: M.petg,
    blade: material({ color: 0xc7cacd, roughness: .24, metalness: 1, smudge: .15 }), gripR: material({ color: 0xb5271d, roughness: .42 }), gripY: material({ color: 0xd99a12, roughness: .42 }), gripB: material({ color: 0x1d4f86, roughness: .45 }),
    paper: material({ color: 0xd8d2c2, roughness: .85 }), ceramic: material({ color: 0xd6d2c6, roughness: .22 }), coffee: material({ color: 0x170b05, roughness: .08 }), frameW: material({ color: 0x2a2b2c, roughness: .55 }) };
  const k = new Kit();
  // pegboard frame
  for (const s of [-1, 1]) { k.add(rbox(16, PH + 32, 20, 2), 'walnut', 40 + s * (PW / 2 + 8), 455, -330); k.add(rbox(PW, 16, 20, 2), 'walnut', 40, 455 + s * (PH / 2 + 8), -330); }
  const hookP = (x, y, l = 34) => { k.add(tube([[x, y + 12, -330], [x, y + 11, -322], [x, y, -318], [x, y - 2, -318 + l * .7], [x, y + 5, -318 + l]], 2, 18, 8), 'steel'); };
  // long-nose pliers, flush cutters
  const plier = (x, y, grip, nose) => { const z = -306; for (const s of [-1, 1]) {
      k.add(tube([[x + s * 5, y - 6, z], [x + s * 15, y - 32, z], [x + s * 17, y - 70, z], [x + s * 9, y - 112, z]], 6.2, 26, 12), grip);
      k.add(shapeGeo(p => { p.moveTo(s * .4, -10); p.lineTo(s * 13, -6); p.lineTo(s * 12, 12); p.lineTo(s * (nose > 40 ? 5.5 : 10), 24); p.lineTo(s * 1.8, nose); p.lineTo(s * .4, nose); p.closePath(); }, [], 9, 1), 'blade', x, y, z); }
    k.add(bcyl(7, 12, 1.2), 'steel', x, y, z, PI / 2); hookP(x, y - 14, 20); };
  plier(-392, 420, 'gripR', 58); plier(-316, 420, 'gripB', 30); plier(-240, 420, 'gripY', 44);
  // hex drivers in a rack
  k.add(rbox(196, 10, 34, 3), 'walnut', 330, 500, -308); ['gripR', 'gripY', 'gripB', 'orange', 'petg'].forEach((g, i) => { const x = 248 + i * 33; k.add(bcyl(9.5 - i * .6, 66, 3, 24), g, x, 540, -306); for (let r = 0; r < 6; r++) k.add(cyl(1.3, 46, 8), 'black', x + cos(r * PI / 3) * (9.2 - i * .6), 538, -306 + sin(r * PI / 3) * (9.2 - i * .6)); k.add(cyl(2.7 - i * .3, 100, 12), 'steel', x, 460, -306); });
  // steel rule and square
  k.add(rbox(26, 310, 1.2, .5), 'blade', -458, 340, -322); for (let i = 0; i < 60; i++) k.add(rbox(i % 10 ? (i % 5 ? 4 : 7) : 11, .5, .3, .1), 'dark', -445 - (i % 10 ? (i % 5 ? 2 : 3.5) : 5.5), 200 + i * 5, -321.2);
  k.add(shapeGeo(p => { p.moveTo(0, 0); p.lineTo(110, 0); p.lineTo(110, 22); p.lineTo(22, 22); p.lineTo(22, 160); p.lineTo(0, 160); p.closePath(); }, [], 3, .5), 'blade', 474, 410, -318); hookP(488, 562, 16);
  // spare nozzles tray & scraper
  k.add(rbox(3, 74, 60, 1), 'blade', 436, 550, -300, 0, PI / 2, 0); k.add(bcyl(13, 92, 6), 'walnut', 436, 460, -302);
  k.add(shapeGeo(p => { p.moveTo(-30, 0); p.lineTo(30, 0); p.lineTo(14, -46); p.lineTo(-14, -46); p.closePath(); }, [], 1.4, .3), 'blade', 436, 548, -302);
  // the spool rack along the top: printed brackets, two rails, and every roll sits on its rims between them
  const spools = []; const addSpool = (c, x, y, z, rx, ry, rz, fill, s) => { const o = makeSpool(M, c, fill, s); o.group.position.set(x, y, z); o.group.rotation.set(rx, ry, rz); root.add(o.group); spools.push(o); return o; };
  const RY = 695, RZ = -214, BAY = 5, PITCH = 72, X0 = 40 - (BAY * PITCH * 3 + 14 * 4) / 2, slots = [];
  for (const s of [-1, 1]) { k.add(bcyl(8, PW - 14, 1.5), 'steel', 40, RY - 83, RZ + s * 69, 0, 0, PI / 2); }
  for (let i = 0; i < 4; i++) { const x = X0 + 7 + i * (BAY * PITCH + 14), y = RY - 83;
    k.add(shapeGeo(p => { p.moveTo(0, y + 146); p.lineTo(13, y + 146); p.quadraticCurveTo(16, y + 24, 44, y + 17); p.lineTo(176, y + 14); p.quadraticCurveTo(200, y + 13, 200, y); p.quadraticCurveTo(200, y - 13, 180, y - 15); p.quadraticCurveTo(60, y - 20, 13, y - 66); p.lineTo(0, y - 66); p.closePath(); }, [], 11, 1.6), 'petg', x + 5.5, 0, -328, 0, -PI / 2, 0);
    for (const s of [-1, 1]) k.add(bcyl(12.5, 13.5, 1.5, 28), 'blackp', x, y, RZ + s * 69, 0, 0, PI / 2); for (const h of [y + 128, y - 50]) k.add(bcyl(4.2, 3, 1, 16), 'steel', x, h, -313, PI / 2);
    if (i < 3) for (let j = 0; j < BAY; j++) slots.push(x + 7 + (j + .5) * PITCH); }
  const rack = i => { const o = addSpool(0xffffff, slots[i], RY, RZ, 0, 0, PI / 2, .9, i + 1); return o; }; // hung when there is a roll to put there
  // shelf for finished prints
  k.add(rbox(470, 18, 120, 3), 'walnut', 400, 330, -268); for (const x of [190, 610]) { k.add(shapeGeo(p => { p.moveTo(0, 0); p.lineTo(96, 0); p.lineTo(96, -8); p.quadraticCurveTo(12, -12, 8, -84); p.lineTo(0, -84); p.closePath(); }, [], 6, .8), 'powder', x, 320, -328, 0, -PI / 2, 0); }
  // bench clutter, right side: cutting mat
  const matG = plane(420, 290, 60, 42, surf(tex.mat, { normalStrength: .5 })); matG.rotation.x = -PI / 2; matG.rotation.z = -.035; matG.position.set(420, 3.1, 170); root.add(matG); bakeList.push(matG);
  k.add(rbox(420, 3, 290, 1.2), 'rubber', 420, 1.5, 170, 0, -.035 * -1 * -1, 0);
  // digital calipers
  { const g = new THREE.Matrix4().compose(new THREE.Vector3(560, 6, 262), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, .30, 0)), new THREE.Vector3(1, 1, 1)); const t = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => k.add(geo, m, g.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))));
    t(rbox(220, 3.4, 16, .5), 'blade', 20, 0, 0); for (let i = 0; i < 75; i++) t(rbox(.35, .2, i % 5 ? 3 : 5.5, .05), 'dark', -60 + i * 2, 1.8, i % 5 ? 6 : 4.8);
    const jaw = s => { const j = shapeGeo(p => { p.moveTo(0, 8); p.lineTo(s * 24, 8); p.lineTo(s * 24, 2); p.lineTo(s * 9, -20); p.lineTo(s * 1.5, -46); p.lineTo(0, -46); p.closePath(); }, [], 3.6, .4); j.rotateX(-PI / 2); return j; };
    t(jaw(-1), 'blade', -68, 0, 8 + 8); t(jaw(1), 'blade', -56, .1, 16); t(rbox(66, 11, 36, 3), 'blackp', -18, 3.5, 0); t(rbox(40, .8, 15, .4), 'dark', -20, 9.2, -4); t(cyl(4, 4, 24), 'steel', 16, 3, 15);
    const lc = canvasTex(256, 96, (c, w, h) => { c.fillStyle = '#9aa595'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b201a'; c.font = '600 76px "Barlow Condensed"'; c.textAlign = 'right'; c.fillText('20.02', 196, 74); c.font = '600 28px "Barlow Condensed"'; c.fillText('mm', 246, 74); }); const lm = new THREE.Mesh(new THREE.PlaneGeometry(37, 13), new THREE.MeshStandardMaterial({ map: lc, roughness: .3 })); lm.rotation.x = -PI / 2; const gg = new THREE.Group(); gg.applyMatrix4(g); lm.position.set(-20, 9.7, -4); gg.add(lm); root.add(gg); }
  // flush cutters lying down, scraper, glue stick
  { const g = new THREE.Matrix4().compose(new THREE.Vector3(300, 8, 330), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -.5, 0)), new THREE.Vector3(1, 1, 1)); const t = (geo, m) => k.add(geo, m, g); for (const s of [-1, 1]) { t(tube([[4, 0, s * 4], [30, 0, s * 13], [66, 0, s * 15], [100, 0, s * 9]], 5, 26, 12), 'gripR'); const h = shapeGeo(p => { p.moveTo(8, s * -2); p.lineTo(8, s * 9); p.lineTo(-10, s * 9); p.lineTo(-24, s * .6); p.lineTo(-24, 0); p.lineTo(-8, 0); p.closePath(); }, [], 8, .8); h.rotateX(PI / 2); t(h, 'blade'); } const p = bcyl(5.5, 10, 1); t(p, 'steel'); }
  const stick = new THREE.Group(); { const q = new Kit(); q.add(bcyl(13, 74, 2.5, 36), 'white', 232, 38, 268); q.add(bcyl(13.6, 26, 2, 36), 'orange', 232, 88, 268); stick.build = () => q.build(mats, stick); stick.visible = false; root.add(stick); } // only on the bench while you own bed adhesive
  // isopropyl spray bottle
  k.add(new THREE.LatheGeometry(V2([0, 0], [31, 0], [34, 3], [34, 104], [31, 118], [20, 132], [14, 138], [14, 146], [0, 146]), 40), 'bottle', -392, 0, -96); k.add(new THREE.LatheGeometry(V2([0, 2], [32, 2], [32, 78], [0, 78]), 36), 'liquid', -392, 0, -96);
  k.add(bcyl(16, 20, 1.5, 32), 'gripB', -392, 152, -96); k.add(rbox(22, 26, 22, 5), 'white', -390, 174, -96); k.add(rbox(58, 15, 19, 5), 'white', -373, 188, -96); k.add(cyl(5, 9, 18), 'gripB', -340, 188, -96, 0, 0, PI / 2); k.add(tube([[-364, 184, -96], [-359, 170, -96], [-363, 152, -96], [-371, 142, -96]], 3.6, 18, 8), 'gripB'); k.add(cyl(1.7, 126, 10), 'white', -392, 72, -96);
  mats.bottle = new THREE.MeshPhysicalMaterial({ color: 0xe8eef0, roughness: .22, transparent: true, opacity: .30, depthWrite: false, specularIntensity: 1 }); mats.liquid = new THREE.MeshPhysicalMaterial({ color: 0xa9cfe0, roughness: .1, transparent: true, opacity: .34, depthWrite: false });
  // folded microfibre cloth: a height field that drapes over itself
  { const g = new THREE.PlaneGeometry(128, 100, 70, 56); g.rotateX(-PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const e = min(64 - abs(x), 50 - abs(z)); const a = hypot(x * .8 + 14, z); let y = 10 * (1 - Math.exp(-e / 5)) + 2.6 * sin(x * .09 + z * .04) * sin(z * .07 - 1) + 1.6 * sin(x * .05 - z * .13); y += (x > 8 + z * .1 ? 5.5 : 0) * min(1, max(0, (x - 8 - z * .1) / 3)); if (e < .1) y = .4; p.setXYZ(i, x + 3 * sin(z * .06), max(.4, y), z + 2.4 * sin(x * .07)); void a; } g.computeVertexNormals(); aoAttr(g); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.6, uv.getY(i) * 2); const m = new THREE.Mesh(g, surf(tex.cloth, { normalStrength: 1 })); m.position.set(-300, 0, 215); m.rotation.y = .4; m.castShadow = m.receiveShadow = true; hookNormalMatrix(m); root.add(m); bakeList.push(m); root.userData.cloth = m; }
  // mug
  k.add(new THREE.LatheGeometry(V2([0, 0], [34, 0], [38, 3], [40, 10], [41, 88], [40.2, 90.4], [38.2, 90.4], [37.4, 88], [36.5, 10], [0, 7]), 56), 'mugT', 480, 0, -120); k.add(new THREE.CylinderGeometry(41.2, 40.25, 76, 112, 6, true), 'mugB', 480, 47.5, -120); k.add(new THREE.CircleGeometry(37.3, 40), 'coffee', 480, 72, -120, -PI / 2); k.add(tube([[520, 74, -120], [542, 72, -118], [548, 48, -116], [538, 26, -117], [518, 22, -120]], 5, 36, 14), 'mugT'); mats.mugT = material({ color: 0x111111, roughness: .22 }); mats.mugB = material({ color: 0x1b1a1a, roughness: .24, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mug = mugWrap(); mug.trim = mats.mugT; mug.body = mats.mugB; mug.wrap = new THREE.Mesh(mug.g, material({ map: mug.map, transparent: true, roughness: .24, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); mug.wrap.position.set(480, 47.5, -120); mug.wrap.rotation.y = -.36 - PI; mug.wrap.receiveShadow = true; hookNormalMatrix(mug.wrap); root.add(mug.wrap); bakeList.push(mug.wrap);
  // scrap curls: purge lines and brims
  mats.scrapA = material({ color: 0xff5a1f, roughness: .4 }); mats.scrapB = material({ color: 0x168c86, roughness: .4 });
  let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 9; i++) { const x = 175 + r() * 60, z = 120 + r() * 190, a = r() * 6, R = 5 + r() * 12, pts = []; for (let j = 0; j < 16; j++) { const t = a + j * (.35 + r() * .1); pts.push([x + cos(t) * R * (1 + j * .04), .5 + abs(sin(j * .7 + a)) * 5 * (j / 16), z + sin(t) * R]); } k.add(tube(pts, .34, 60, 5), i % 3 ? 'scrapA' : 'scrapB'); }
  const spare = addSpool(0x178c86, 640, 33, 20, 0, .4, 0, .7, 4);
  const parts = k.build(mats, root); stick.build();
  if (parts.bottle) { parts.bottle.castShadow = false; parts.bottle.renderOrder = 2; } if (parts.liquid) { parts.liquid.castShadow = false; parts.liquid.renderOrder = 1; }
  const lab = canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#efeee8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d4f86'; c.fillRect(0, 0, w, 120); c.fillStyle = '#fff'; c.font = '700 84px "Barlow Condensed"'; c.fillText('IPA 99%', 34, 90); c.fillStyle = '#222'; c.font = '600 46px "Barlow Condensed"'; c.fillText('Isopropyl alcohol', 34, 196); c.font = '500 34px "Barlow Condensed"'; ['Wipe plate before every print.', 'Highly flammable.', 'Keep away from hot nozzles.'].forEach((t, i) => c.fillText(t, 34, 262 + i * 46)); c.fillStyle = '#c22'; c.save(); c.translate(420, 440); c.rotate(PI / 4); c.lineWidth = 8; c.strokeStyle = '#c22'; c.strokeRect(-38, -38, 76, 76); c.restore(); });
  const lb = new THREE.Mesh(new THREE.CylinderGeometry(34.3, 34.3, 66, 40, 1, true, -.95, 1.9), new THREE.MeshStandardMaterial({ map: lab, roughness: .5 })); lb.position.set(-392, 56, -96); lb.rotation.y = .1; root.add(lb);
  bakeList.push(...Object.entries(parts).filter(([n]) => !['bottle', 'liquid'].includes(n)).map(e => e[1]));
  return { root, wall, peg, bakeList, spools, spare, rack, slots, shelf: { x0: 230, x1: 575, y: 339, z: -268 }, mat: matG, mug, stick };
}
