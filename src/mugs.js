// The coffee mug on the desk, and the prints it can wear. Tap it to swap, or pick one in Settings.
import * as THREE from 'three';

const { PI, sin, cos } = Math, INK = '#17191b';
const W = 2048, H = 600, C = W / 2; // the print goes all the way round, C faces the camera
const F = (n, w = 700) => `${w} ${n}px "Barlow Condensed"`;
const poly = (x, pts, fill) => { x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } };
const at = (x, X, Y, r, s, f) => { x.save(); x.translate(X, Y); x.rotate(r); x.scale(s, s); f(); x.restore(); };
const grad = (x, y0, y1, ...c) => { const g = x.createLinearGradient(0, y0, 0, y1); c.forEach((q, i) => g.addColorStop(i / (c.length - 1), q)); return g; };
const ell = (x, X, Y, a, b, fill, line = 0, r = 0) => { x.beginPath(); x.ellipse(X, Y, a, b, r, 0, PI * 2); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.lineWidth = line; x.strokeStyle = INK; x.stroke(); } };
const rr = (x, X, Y, w, h, r, fill, line = 0) => { x.beginPath(); x.roundRect(X, Y, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.lineWidth = line; x.strokeStyle = INK; x.stroke(); } };
const word = (x, s, X, Y, n, fill, edge = 0, col = INK) => { x.font = F(n); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; if (edge) { x.lineWidth = edge; x.strokeStyle = col; x.strokeText(s, X, Y); } x.fillStyle = fill; x.fillText(s, X, Y); };

function spool(x, col) { // a roll of filament lying down, about 260 wide
  ell(x, 0, 44, 130, 52, '#2b2e31', 8); x.beginPath(); x.moveTo(-112, 0); x.lineTo(-112, 40); x.ellipse(0, 40, 112, 44, 0, PI, 0, true); x.lineTo(112, 0); x.closePath(); x.fillStyle = col; x.fill(); x.lineWidth = 7; x.strokeStyle = INK; x.stroke();
  x.lineWidth = 3; for (let i = 1; i < 4; i++) { x.beginPath(); x.ellipse(0, i * 10, 112, 44, 0, .12, PI - .12); x.stroke(); } ell(x, 0, -6, 130, 52, '#3a3e42', 8); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; x.lineWidth = 5; x.beginPath(); x.moveTo(cos(a) * 50, -6 + sin(a) * 20); x.lineTo(cos(a) * 112, -6 + sin(a) * 44); x.stroke(); } ell(x, 0, -6, 42, 17, '#101213', 6);
}
function bag(x) { x.beginPath(); x.moveTo(-160, -120); x.lineTo(160, -120); x.quadraticCurveTo(150, 0, 172, 118); x.quadraticCurveTo(0, 138, -172, 118); x.quadraticCurveTo(-150, 0, -160, -120); x.closePath(); x.fillStyle = 'rgba(196,222,236,.62)'; x.fill(); x.lineWidth = 8; x.strokeStyle = INK; x.stroke(); x.lineWidth = 5; x.beginPath(); x.moveTo(-157, -98); x.lineTo(157, -98); x.stroke(); }
function shine(x) { x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 8; x.lineCap = 'round'; for (const [a, b, c, d] of [[-128, -70, -138, 20], [-104, -74, -110, -34], [132, 40, 140, 92]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); } }
function printer(x) { // a little i3
  rr(x, -92, 74, 184, 30, 6, '#33383b', 7); rr(x, -84, -104, 18, 180, 3, '#aeb7bc', 6); rr(x, 66, -104, 18, 180, 3, '#aeb7bc', 6); rr(x, -92, -120, 184, 20, 5, '#5a6166', 7); rr(x, -108, -58, 216, 18, 4, '#8b9499', 6); rr(x, -58, -84, 44, 58, 7, '#ff7425', 7); poly(x, [[-48, -26], [-24, -26], [-32, -10], [-40, -10]], '#d9a130'); x.lineWidth = 5; x.stroke(); rr(x, -72, 60, 144, 14, 3, '#5a6166', 6);
}

function printventory(x) { // Printventory's own logo
  x.save(); x.translate(C - 268, 10); x.scale(.56, .56); const c = '#35c3dc', y = '#f2e00f', m = '#e63b96', o = '#e9a23b', g = '#a5cd4f';
  for (const [X, Y, s, q] of [[242, 66, 34, o], [296, 39, 34, m], [357, 39, 70, y], [272, 117, 52, g], [353, 139, 34, m], [434, 121, 34, o], [232, 200, 34, c], [292, 210, 60, m], [411, 191, 52, g], [215, 260, 52, c], [342, 296, 76, y]]) { x.fillStyle = q; x.fillRect(X, Y, s, s); }
  poly(x, [[479, 206], [571, 133], [727, 290], [727, 334], [646, 412], [646, 350], [571, 285]], o); poly(x, [[479, 206], [571, 285], [486, 352], [435, 389], [435, 277], [380, 277], [401, 262], [479, 262]], c); poly(x, [[727, 334], [727, 480], [650, 560], [567, 488], [646, 412]], c); poly(x, [[486, 428], [650, 560], [567, 639], [486, 579]], m); poly(x, [[368, 392], [435, 392], [368, 439]], g); poly(x, [[368, 439], [486, 352], [486, 721], [368, 810]], y); x.restore();
  x.letterSpacing = '6px'; word(x, 'PRINTVENTORY', C, 540, 104, '#eceae6'); x.letterSpacing = '0px';
}
function hamster(x) { // ZombieHamster's: one round, green, slightly undead hamster
  at(x, C, 208, 0, 1.02, () => {
    const fur = grad(x, -190, 190, '#c8f06a', '#4fc06a', '#1d8f86', '#3c3f8f'); x.beginPath(); for (let i = 0; i <= 68; i++) { const a = i / 68 * PI * 2 - PI / 2, r = i & 1 ? 1 : .91; x.lineTo(cos(a) * 176 * r, 6 + sin(a) * 184 * r); } x.closePath(); x.fillStyle = fur; x.fill();
    for (const s of [-1, 1]) { ell(x, s * 112, -142, 42, 42, '#3f9f6a'); ell(x, s * 112, -140, 24, 24, '#f58fa6'); } poly(x, [[122, -192], [166, -172], [160, -142], [146, -158], [136, -150]], '#e4e1d8'); ell(x, 0, 44, 122, 104, '#e6f7b4'); for (const s of [-1, 1]) ell(x, s * 84, 32, 50, 42, '#bfe87a');
    ell(x, -62, -38, 38, 40, INK); ell(x, -50, -52, 13, 13, '#fff'); ell(x, 62, -38, 44, 44, '#fbfff0', 9); ell(x, 66, -32, 12, 12, INK); ell(x, 0, 2, 15, 11, '#e0567a'); x.strokeStyle = INK; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(-46, 34); x.lineTo(46, 34); x.stroke(); x.lineWidth = 6; for (const q of [-30, -10, 10, 30]) { x.beginPath(); x.moveTo(q, 23); x.lineTo(q, 45); x.stroke(); }
    x.save(); x.translate(-92, -104); x.rotate(-.5); x.beginPath(); x.moveTo(-38, 0); x.lineTo(38, 0); x.stroke(); for (const q of [-24, 0, 24]) { x.beginPath(); x.moveTo(q, -11); x.lineTo(q, 11); x.stroke(); } x.restore(); for (const s of [-1, 1]) ell(x, s * 40, 108, 24, 17, '#6fcf74', 6, s * .4);
  });
  word(x, 'ZOMBIE HAMSTER', C, 464, 94, grad(x, 420, 510, '#8ddc4e', '#168c86')); at(x, C + 6, 548, -.05, 1, () => { x.font = 'italic ' + F(80); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = INK; x.fillText('MAKES A MESS', 0, 0); });
}
function stab(x) {
  at(x, C, 318, 0, 1.22, () => { bag(x); at(x, 0, 24, 0, 1, () => spool(x, '#ff7425')); shine(x); const n = 14; x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * PI, r = i & 1 ? 26 : 58; x.lineTo(18 + cos(a) * r, 6 + sin(a) * r * .7); } x.closePath(); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); at(x, 18, 8, .62, 1, () => { poly(x, [[0, 0], [-15, -34], [-15, -96], [15, -96], [15, -20]], '#d5dde1'); x.lineWidth = 7; x.stroke(); for (const q of [-50, -72]) { x.lineWidth = 4; x.beginPath(); x.moveTo(-14, q); x.lineTo(14, q - 8); x.stroke(); } rr(x, -23, -196, 46, 106, 13, '#17a398', 8); rr(x, -7, -168, 14, 46, 6, '#0b5f5b'); }); });
  at(x, C, 84, -.05, 1, () => word(x, 'BORN TO', 0, 0, 148, grad(x, -60, 60, '#ffd27a', '#ff7425'), 26)); at(x, C, 522, .03, 1, () => word(x, 'STAB BAGS', 0, 0, 162, grad(x, -66, 66, '#ffd27a', '#ff5a1f'), 26));
}
function gentle(x) {
  at(x, C, 306, 0, 1.2, () => { bag(x); at(x, 0, 62, 0, .82, () => spool(x, '#a77be0')); shine(x); for (const s of [-1, 1]) { ell(x, s * 56, -46, 20, 23, INK); ell(x, s * 56 + 7, -54, 7, 8, '#fff'); x.beginPath(); x.moveTo(s * 72, -22); x.quadraticCurveTo(s * 92, 14, s * 74, 18); x.quadraticCurveTo(s * 56, 14, s * 72, -22); x.fillStyle = '#49b4ee'; x.fill(); } x.strokeStyle = INK; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0, 22, PI * 1.15, PI * 1.85); x.stroke(); at(x, 118, -92, -.5, 1, () => { rr(x, -46, -16, 92, 32, 15, '#f3c79a', 6); rr(x, -16, -16, 32, 32, 2, '#e0a56c'); }); });
  at(x, C, 78, 0, 1, () => word(x, 'BAGS HAVE', 0, 0, 144, grad(x, -60, 60, '#cfe9ff', '#5d8fe0'), 26)); word(x, 'FEELINGS TOO', C, 524, 138, grad(x, 460, 588, '#cfe9ff', '#5d8fe0'), 26);
}
function coolmakes(x) { // the show, chilled
  at(x, C - 4, 204, 0, .95, () => { // just a chicken, and it is freezing
    const line = (w = 8) => { x.lineWidth = w; x.lineJoin = x.lineCap = 'round'; x.strokeStyle = INK; x.stroke(); }, red = '#f0474f', gold = '#ffab2e';
    for (const X of [-8, 42]) { x.beginPath(); x.moveTo(X, 74); x.lineTo(X, 112); for (const t of [-24, 0, 20]) { x.moveTo(X, 110); x.lineTo(X + t - 4, 124); } line(17); x.lineWidth = 8; x.strokeStyle = gold; x.stroke(); }
    for (const [a, b, r, c] of [[118, -72, -.95, '#d5e9f2'], [138, -44, -.5, '#eef8fc'], [140, -10, -.05, '#d5e9f2']]) { ell(x, a, b, 52, 21, c, 8, r); } // tail feathers
    x.beginPath(); x.moveTo(-104, -130); x.bezierCurveTo(-128, -176, -88, -188, -80, -158); x.bezierCurveTo(-84, -204, -36, -200, -44, -156); x.bezierCurveTo(-26, -186, 2, -160, -26, -124); x.closePath(); x.fillStyle = red; x.fill(); line();
    x.beginPath(); x.moveTo(-112, -96); x.bezierCurveTo(-112, -146, -30, -150, -20, -100); x.bezierCurveTo(-12, -52, 30, -46, 116, -46); x.bezierCurveTo(134, 30, 88, 88, 16, 88); x.bezierCurveTo(-66, 90, -116, 44, -112, -96); x.closePath(); x.fillStyle = grad(x, -140, 90, '#f4fcff', '#c9ecf9', '#7fc6e6'); x.fill(); line();
    x.beginPath(); x.moveTo(-26, -8); x.bezierCurveTo(10, -30, 70, -22, 98, -8); x.lineTo(76, 8); x.lineTo(84, 24); x.lineTo(58, 32); x.lineTo(58, 48); x.bezierCurveTo(10, 60, -30, 38, -26, -8); x.closePath(); x.fillStyle = '#a9dcf0'; x.fill(); line(7); // wing
    x.beginPath(); for (const [a, b] of [[-84, -14], [-60, 4], [-80, 26], [-54, 44], [-12, 68]]) { x.moveTo(a - 9, b - 3); x.quadraticCurveTo(a, b + 9, a + 9, b - 3); } x.lineWidth = 5; x.strokeStyle = '#7fbdd6'; x.stroke();
    ell(x, -104, -54, 13, 22, red, 7, .1); poly(x, [[-106, -100], [-106, -66], [-158, -80]], gold); line(7); x.beginPath(); x.moveTo(-108, -82); x.lineTo(-138, -80); line(5);
    ell(x, -72, -104, 15, 17, '#fff', 6); ell(x, -76, -102, 7, 8, INK);
    const ice = '#c4f1ff', drip = (a, b, w, l) => { poly(x, [[a - w, b], [a + w, b], [a, b + l]], ice); line(5); }; drip(-130, -76, 7, 34); drip(-104, -34, 7, 26); for (const [a, b, l] of [[-62, 62, 30], [-34, 80, 24], [18, 88, 34], [70, 74, 26], [94, 52, 22]]) drip(a, b, 9, l); drip(66, 38, 8, 26); drip(158, 8, 8, 28);
    const snow = p => { x.beginPath(); p.forEach((q, i) => i ? x.quadraticCurveTo(...q) : x.moveTo(...q)); x.closePath(); x.fillStyle = '#fff'; x.fill(); line(6); }; snow([[-14, -66], [40, -86, 112, -58], [116, -40, 96, -42], [86, -26, 72, -42], [56, -28, 42, -46], [22, -36, 10, -54], [-8, -52, -14, -66]]); for (const [a, b, w] of [[-100, -164, 14], [-64, -184, 15], [-20, -156, 13]]) ell(x, a, b, w, 8, '#fff', 5);
    x.strokeStyle = ice; x.lineWidth = 8; for (const [a, b, q] of [[-176, -22, -1], [-158, 20, -1], [196, 10, 1], [176, 48, 1]]) { x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + q * 16, b + 13, a, b + 26); x.quadraticCurveTo(a - q * 14, b + 39, a, b + 50); x.stroke(); } // brrr
  });
  x.strokeStyle = '#bfeeff'; x.lineWidth = 8; x.lineCap = 'round'; for (const [X, Y, r] of [[C - 232, 90, 32], [C + 232, 268, 26], [C - 218, 290, 22], [C + 70, 56, 28], [C + 216, 60, 20]]) for (let i = 0; i < 3; i++) { const a = i * PI / 3 + .2; x.beginPath(); x.moveTo(X - cos(a) * r, Y - sin(a) * r); x.lineTo(X + cos(a) * r, Y + sin(a) * r); x.stroke(); }
  const g = grad(x, 330, 590, '#ffffff', '#8fe3ff', '#2f9fe0'); for (let i = 0; i < 11; i++) { const X = C - 160 + i * 32, L = 14 + (i * 37 % 40); poly(x, [[X - 16, 536], [X + 16, 536], [X, 552 + L]], '#bff0ff'); } word(x, 'COOL', C, 398, 142, g, 22, '#0b2c52'); word(x, 'MAKES', C, 504, 142, g, 22, '#0b2c52');
}
function verrari(x) { // a racing badge, with drawers
  at(x, C, 212, 0, 1, () => {
    const sh = k => { x.beginPath(); x.moveTo(-150 * k, -186 * k); x.lineTo(150 * k, -186 * k); x.bezierCurveTo(156 * k, 20 * k, 120 * k, 130 * k, 0, 196 * k); x.bezierCurveTo(-120 * k, 130 * k, -156 * k, 20 * k, -150 * k, -186 * k); x.closePath(); }; sh(1.06); x.fillStyle = INK; x.fill(); sh(1); x.fillStyle = '#ffd21f'; x.fill();
    x.save(); sh(1); x.clip(); ['#1f9d55', '#f4f2ec', '#d8232a'].forEach((c, i) => { x.fillStyle = c; x.fillRect(-150 + i * 100, -190, 100, 34); }); x.restore();
    for (const s of [-1, 1]) { ell(x, s * 58, 84, 26, 26, INK); ell(x, s * 58, 84, 10, 10, '#d5dde1'); } rr(x, -88, -128, 176, 200, 10, '#d8232a', 9); for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) { const o = r === 1 && c === 1; rr(x, -76 + c * 80 + (o ? 12 : 0), -116 + r * 62 + (o ? 6 : 0), 72, 54, 5, o ? '#ff6a5e' : '#f4f2ec', 6); rr(x, -54 + c * 80 + (o ? 12 : 0), -94 + r * 62 + (o ? 6 : 0), 28, 9, 4, INK); }
    x.strokeStyle = INK; x.lineWidth = 9; x.lineCap = 'round'; for (const [y, l] of [[-70, 30], [-24, 46], [22, 30]]) { x.beginPath(); x.moveTo(-104, y); x.lineTo(-104 - l, y); x.stroke(); }
  });
  for (let i = 0; i < W / 32; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) & 1 ? '#f4f2ec' : INK; x.fillRect(i * 32, 542 + j * 28, 32, 28); } x.font = 'italic ' + F(134); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 18; x.strokeStyle = INK; x.strokeText('VERRARI3D', C, 470); x.fillStyle = '#fff'; x.fillText('VERRARI3D', C, 470);
}
function stickers(x) { // a whole community on one mug
  at(x, C - 170, 150, -.08, 1, () => { ell(x, 0, 0, 142, 142, '#c43f1d'); word(x, 'WRECKEM', 0, -34, 66, '#fff'); word(x, 'DUDE', 0, 38, 92, '#fff'); x.strokeStyle = '#fff'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.arc(0, 122, 34, PI * 1.2, PI * 1.8); x.stroke(); });
  at(x, C + 158, 130, -.2, 1, () => { ['#5b52e0', '#e23bd0', '#f58fd6'].forEach((c, i) => word(x, 'SOMEDAY', i * 16, -72 + i * 72, 86, c, 8)); });
  at(x, C - 186, 446, .06, 1, () => { printer(x); word(x, 'UH', -34, 24, 66, grad(x, -10, 60, '#3a3af0', '#f03bd8'), 10); at(x, 36, 30, .3, 1, () => word(x, 'OH', 0, 0, 66, grad(x, -36, 36, '#3a3af0', '#f03bd8'), 10)); });
  at(x, C + 40, 408, -.1, 1, () => { x.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2, r = i & 1 ? 74 : 112; x.lineTo(cos(a) * r, sin(a) * r * .86); } x.closePath(); x.fillStyle = '#8b6cf0'; x.fill(); word(x, '99', 0, -8, 128, grad(x, -60, 50, '#fff3a8', '#f5b52e'), 18); word(x, 'PERCENT', 0, 62, 48, '#fff', 12); });
  at(x, C + 214, 446, 0, 1, () => { ['#f7b84b', '#7fd6c2', '#f59ab8'].forEach((c, i) => { const w = 150 - i * 34, s = i * 22 - 10; rr(x, -w / 2 + s, 62 - i * 52, w, 52, 7, c, 6); x.beginPath(); x.moveTo(-w / 2 + s, 66 - i * 52); for (let k = 0; k <= 6; k++) x.quadraticCurveTo(-w / 2 + s + (k - .5) * w / 6, (k & 1 ? 100 : 86) - i * 52, -w / 2 + s + k * w / 6, 72 - i * 52); x.lineTo(w / 2 + s, 64 - i * 52); x.closePath(); x.fillStyle = '#8b3fd6'; x.fill(); }); for (const q of [22, 44]) { rr(x, q - 4, -82, 9, 40, 3, '#fff', 4); ell(x, q, -94, 7, 12, '#ff9b2f'); } });
  at(x, C - 500, 170, -.12, 1, () => { rr(x, -110, -120, 220, 240, 16, '#2a5fa8'); rr(x, -86, -84, 172, 176, 8, '#fff'); poly(x, [[-14, -84], [14, -84], [6, -56], [-6, -56]], '#2a5fa8'); rr(x, -50, -26, 100, 92, 26, '#c98645'); rr(x, -38, -14, 76, 70, 18, '#f3d9a4'); });
  at(x, C - 490, 446, .08, 1, () => word(x, 'LEVEL ME', 0, 0, 120, '#17a398', 14)); at(x, C + 500, 150, .1, 1, () => { rr(x, -54, 20, 108, 84, 10, '#d9713a', 7); rr(x, -36, -96, 72, 122, 36, '#58b368', 7); rr(x, 30, -58, 44, 30, 15, '#58b368', 7); x.fillStyle = INK; for (const [a, b] of [[-14, -60], [10, -40], [-8, -14], [14, -74]]) x.fillRect(a, b, 5, 12); ell(x, -4, -104, 20, 16, '#f58fa6', 6); }); at(x, C + 480, 440, -.1, 1, () => { word(x, 'IT WAS', 0, -44, 84, '#ff7425', 12); word(x, 'FINE AT', 0, 26, 84, '#ff7425', 12); word(x, 'LAYER 2', 0, 96, 84, '#ff7425', 12); });
}
// name, print, body color, trim color (rim, inside and handle)
export const MUGS = [
  { id: 'pv', name: 'Printventory', draw: printventory, body: 0x1b1a1a, trim: 0x111111 },
  { id: 'cool', name: 'CoolMakes', draw: coolmakes, body: 0x123d6e, trim: 0xbfe9f7 },
  { id: 'verrari', name: 'Verrari3D', draw: verrari, body: 0xb3161c, trim: 0xe8b80f },
  { id: 'hamster', name: 'ZombieHamster', draw: hamster, body: 0xe4e1d8, trim: 0x1c2a5c },
  { id: 'stab', name: 'Born to stab bags', draw: stab, body: 0xe4e1d8, trim: 0xe4e1d8 },
  { id: 'gentle', name: 'Bags have feelings too', draw: gentle, body: 0xe4e1d8, trim: 0xe4e1d8 },
  { id: 'stickers', name: 'Community stickers', draw: stickers, body: 0xe4e1d8, trim: 0xe4e1d8 },
];
const hex = c => '#' + c.toString(16).padStart(6, '0'), pics = {};
function picture(m) { // a small flat drawing for the picker
  if (pics[m.id]) return pics[m.id]; const a = document.createElement('canvas'); a.width = W; a.height = H; m.draw(a.getContext('2d')); const c = document.createElement('canvas'); c.width = 230; c.height = 190; const x = c.getContext('2d'); x.strokeStyle = hex(m.trim); x.lineWidth = 17; x.beginPath(); x.ellipse(170, 96, 42, 46, 0, 0, PI * 2); x.stroke(); x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = 2; x.stroke();
  x.fillStyle = hex(m.trim); x.beginPath(); x.roundRect(10, 8, 164, 174, [6, 6, 16, 16]); x.fill(); x.fillStyle = hex(m.body); x.beginPath(); x.roundRect(10, 16, 164, 166, [0, 0, 16, 16]); x.fill(); for (let i = 0; i < 160; i++) { const u = Math.asin((i + .5 - 80) / 80.5) / PI; x.drawImage(a, C + u * C - 3, 0, 7, H, 12 + i, 28, 1.5, 140); } const g = x.createLinearGradient(10, 0, 174, 0); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(.2, 'rgba(255,255,255,.2)'); g.addColorStop(.4, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); x.fillStyle = g; x.fillRect(10, 16, 164, 160); return pics[m.id] = c.toDataURL();
}

const LAST = 'perfect-squish-mug'; // the mug from last time. Its own key, so opening the game does not save the shop
export const Mugs = {
  mugStart() { // the next mug every time the game opens, unless the player keeps one
    if (!this.save.mugKeep) { let l = this.save.mug; try { l = localStorage.getItem(LAST) || l; } catch { } const i = MUGS.findIndex(m => m.id === l); this.save.mug = MUGS[i < 0 ? Math.floor(Math.random() * MUGS.length) : (i + 1) % MUGS.length].id; }
    this.setMug(this.save.mug); try { localStorage.setItem(LAST, this.mug().id); } catch { }
  },
  mugMode(v) { this.save.mugKeep = v === 'keep' ? 1 : 0; this.store(); this.settings(); },
  mug() { return MUGS.find(m => m.id === this.save.mug) || MUGS[0]; },
  setMug(id) { // put a print on the mug on the desk
    const M = this.st.room.mug, m = MUGS.find(q => q.id === id) || MUGS[0], x = M.canvas.getContext('2d'); x.clearRect(0, 0, W, H); m.draw(x); M.map.needsUpdate = true; M.body.color.set(m.body); M.trim.color.set(m.trim); if (id && id !== this.save.mug) { this.save.mug = m.id; this.store(); try { localStorage.setItem(LAST, m.id); } catch { } }
  },
  mugHit(X, Y) { const M = this.st.room.mug; if (!M || this.state === 'slice' || this.zz || this.ms || this.pr.root.parent !== this.st.scene) return false; this.v2.set(X / this.w * 2 - 1, 1 - Y / this.h * 2); this.ray.setFromCamera(this.v2, this.st.cam); const p = M.wrap.position; return this.ray.ray.intersectsSphere(this.mugS ||= new THREE.Sphere(new THREE.Vector3(p.x + 8, p.y, p.z), 50)); },
  nextMug() { const m = MUGS[(MUGS.indexOf(this.mug()) + 1) % MUGS.length]; this.setMug(m.id); this.snd.play('set'); this.toast(`Mug: ${m.name}`, 1.8); },
  mugPick(v) { this.setMug(v); this.snd.play('set'); this.settings(); },
  mugRow() { const n = this.mug(); return `<div><h3>Desk mug</h3><p>${n.name}. You can also tap the mug on the desk.</p><div class="tog"><button data-a="mugmode" data-v="new" class="${this.save.mugKeep ? '' : 'on'}">New one each launch</button><button data-a="mugmode" data-v="keep" class="${this.save.mugKeep ? 'on' : ''}">Keep this one</button></div><div class="mugs">${MUGS.map(m => `<button data-a="mugset" data-v="${m.id}" class="${m === n ? 'on' : ''}" aria-label="${m.name}" title="${m.name}"><img alt="" src="${picture(m)}"></button>`).join('')}</div></div>`; },
};
export function mugWrap() { // the thin sleeve that carries the print
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const g = new THREE.CylinderGeometry(41.38, 40.43, 75.4, 112, 6, true); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); return { canvas, map, g };
}
