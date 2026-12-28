// The tool in your hand while you clean up strings: a pocket torch if you own one, the shop's heat gun if not.
// The tools are real 3D models, pictured once. Flame, hot air, embers and smoke are painted over the view.
import * as THREE from 'three';
import { material, Kit } from './core.js';
import { cyl, rbox } from './printer.js';
import { portrait } from './props.js';

const { PI, sin, cos, min, max, hypot, random, exp, atan2, tan, abs } = Math, $ = id => document.getElementById(id);
const lathe = (pts, n = 40) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), V = 272, DIST = V / (2 * tan(PI / 15)), TIP = 118, BACK = -.42;
function tools(torch) { // axis along y, the business end up at TIP
  const g = new THREE.Group(), t = new THREE.Group(), k = new Kit(), own = {
    steel: material({ color: 0xc9ced2, roughness: .24, metalness: .95 }), burnt: material({ color: 0x8a6f9c, roughness: .3, metalness: .95 }), brass: material({ color: 0xc99a3e, roughness: .3, metalness: .95 }),
    skin: material({ color: torch ? 0x0b7a70 : 0xf0641e, roughness: .42 }), dark: material({ color: 0x1b1d1f, roughness: .6 }), fuel: new THREE.MeshPhysicalMaterial({ color: 0x9fd8ee, roughness: .08, transparent: true, opacity: .62 }), red: material({ color: 0xd0281e, roughness: .4 }) };
  if (torch) {
    k.add(lathe([[4.2, 118], [6.4, 118], [6.8, 114], [6.8, 92], [5, 90]]), 'burnt'); k.add(lathe([[4.2, 118], [4, 100]]).scale(-1, 1, 1), 'dark'); k.add(lathe([[5, 91], [9.5, 86], [9.5, 70], [13, 66], [13, 60]]), 'steel'); for (let i = 0; i < 4; i++) k.add(cyl(1.7, 21, 14), 'dark', 0, 80, 0, 0, i * PI / 4, PI / 2);
    k.add(lathe([[13, 62], [17, 58], [18, 50], [18, -18], [17, -24]]), 'skin'); for (let i = 0; i < 6; i++) k.add(lathe([[18, 40 - i * 7], [19.3, 38.6 - i * 7], [18, 37.2 - i * 7]]), 'dark'); k.add(rbox(13, 22, 8, 3), 'red', 0, 47, 17); k.add(lathe([[18, -10], [20.6, -12], [20.6, -20], [18, -22]]), 'brass');
    k.add(lathe([[16.4, -24], [17.4, -27], [17.4, -92], [14, -99], [0, -100]]), 'fuel'); k.add(cyl(2, 62, 12), 'steel', 3, -60, 0); k.add(lathe([[0, -100], [10, -100], [10, -107], [0, -107]]), 'brass');
  } else {
    k.add(lathe([[9, 118], [11, 118], [11.6, 114], [11.6, 86], [17, 76], [17, 66]]), 'steel'); k.add(lathe([[9, 118], [8.6, 90]]).scale(-1, 1, 1), 'red'); for (let i = 0; i < 3; i++) k.add(rbox(17, .9, 1.6, .3), 'dark', 0, 116.6, 0, 0, i * PI / 3, 0);
    k.add(lathe([[17, 70], [23, 66], [25, 56], [25, 0], [22, -10], [0, -12]]), 'skin'); for (let i = 0; i < 5; i++) k.add(lathe([[25, 54 - i * 5], [25.9, 53 - i * 5], [25, 52 - i * 5]]), 'dark'); k.add(rbox(30, 92, 30, 11), 'skin', 28, -34, 0, 0, 0, .62); k.add(rbox(24, 60, 32, 9), 'dark', 33, -42, 0, 0, 0, .62); k.add(rbox(9, 20, 12, 3), 'red', 0, -20, 8, 0, 0, .62); k.add(cyl(4, 50, 14), 'dark', 60, -88, 0, 0, 0, .8);
  }
  k.build(own, t); t.rotation.x = BACK; t.rotation.y = torch ? .35 : 0; g.add(t); g.userData.own = own; return g;
}
const pics = {};
function pic(G, torch) {
  if (pics[torch]) return pics[torch]; const g = tools(torch), im = new Image(); im.src = portrait(G.st, g, [0, 0, 0], DIST, 460); g.traverse(o => o.geometry?.dispose()); Object.values(g.userData.own).forEach(m => m.dispose());
  const z = TIP * sin(BACK), y = TIP * cos(BACK); im.tip = y * DIST / (DIST - z) / V; return pics[torch] = im; // tip: how far above the middle of the picture the nozzle ends, in picture heights
}
const LEAN = .56; // the tool comes in from the lower right

export const Heat = {
  heatOn() { return this.state === 'inspect' && this.supN <= 0 && this.hairy && this.strs?.live > 3 && $('modal').hidden; },
  // where the hand is. Returns the spot that gets hot: on a touch screen that is a little above the finger, so you can see it
  heatAt(x, y) {
    const up = this.touchy ? 52 : 0, h = this.hz ||= { bits: [], a: 0, p: 0, vx: 0, t: 0 }; y -= up; if (!h.run) { h.x = x; h.y = y; h.vx = 0; } h.vx += (x - h.x) * .5; h.x = x; h.y = y; h.hold = 1; h.go = min(1, (h.go || 0) + .3); h.torch = this.has('torch') ? 1 : 0; h.im = pic(this, h.torch);
    if (!h.run) { h.run = 1; if (!h.c) { const c = h.c = document.createElement('canvas'); c.id = 'heat'; c.setAttribute('aria-hidden', 'true'); $('marks').after(c); } h.last = performance.now(); requestAnimationFrame(t => this.heatTick(t)); } return y;
  },
  heatOff() { if (this.hz) this.hz.hold = 0; },
  ember(x, y) { const b = this.hz?.bits; if (!b || b.length > 130) return; b.push({ x, y, vx: (random() - .5) * 34, vy: -18 - random() * 46, t: 0, l: .35 + random() * .5, r: 1 + random() * 1.5 }); if (random() < .3) b.push({ x, y, vx: (random() - .5) * 14, vy: -26 - random() * 22, t: 0, l: .9 + random() * .7, r: 3 + random() * 4, s: 1 }); },
  heatTick(now) {
    const h = this.hz, dt = min(.05, max(.001, (now - h.last) / 1000)), c = h.c, D = min(2, devicePixelRatio || 1), W = this.w, H = this.h; h.last = now; h.t += dt; const on = this.heatOn() && h.hold;
    h.a += ((on ? 1 : 0) - h.a) * (1 - exp(-dt * (on ? 16 : 9))); h.go *= exp(-dt * 3.2); h.vx *= exp(-dt * 8); const want = on ? .62 + .38 * h.go : 0; h.p += (want - h.p) * (1 - exp(-dt * 11)); this.cv.classList.toggle('hot', !!on && !this.touchy); this.snd.rub(on ? (h.torch ? .012 : .007) + .022 * h.go : 0);
    if (c.width !== (W * D | 0) || c.height !== (H * D | 0)) { c.width = W * D | 0; c.height = H * D | 0; } const x = c.getContext('2d'); x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H);
    if (h.a < .01 && !h.bits.length) { h.run = 0; h.a = h.p = 0; return; }
    const S = min(330, max(235, min(W, H) * .42)), reach = h.torch ? S * .25 : S * .17, sway = max(-.4, min(.4, h.vx * .008)), ang = -LEAN + sway;
    x.save(); x.globalAlpha = min(1, h.a * 1.2); x.translate(h.x, h.y); x.rotate(ang); x.translate(0, reach * .86 + (1 - h.a) * 70); // now up is where the tool points and 0 is the nozzle
    if (h.im.complete && h.im.naturalWidth) x.drawImage(h.im, -S / 2, -S / 2 + h.im.tip * S, S, S);
    if (h.torch) this.jet(x, h, reach, S); else this.hotWind(x, h, reach, S); x.restore();
    x.save(); for (const b of h.bits) { b.t += dt; const u = b.t / b.l; if (u >= 1) continue; b.x += (b.vx + sin(h.t * 9 + b.r * 9) * 16) * dt; b.y += b.vy * dt; b.vy -= 14 * dt; if (b.s) { x.fillStyle = `rgba(120,120,124,${.20 * (1 - u) * min(1, u * 5)})`; x.beginPath(); x.arc(b.x, b.y, b.r * (1 + u * 2.4), 0, 7); x.fill(); } else { const q = 1 - u; x.fillStyle = `rgba(255,${120 + 110 * q | 0},${30 + 130 * q * q | 0},${q})`; x.shadowColor = '#ff7a1a'; x.shadowBlur = 7; x.beginPath(); x.arc(b.x, b.y, b.r * (.4 + .6 * q), 0, 7); x.fill(); x.shadowBlur = 0; } } x.restore(); h.bits = h.bits.filter(b => b.t < b.l);
    requestAnimationFrame(t => this.heatTick(t));
  },
  jet(x, h, R, S) { // blue premixed flame: a soft outer blade, a bright inner cone, and orange where it finds plastic
    const t = h.t, p = h.p, f = 1 + .05 * sin(t * 41) + .04 * sin(t * 67 + 1) + .03 * (random() - .5), L = R * (.45 + 1.0 * p) * f, w = S * .038 * (.8 + .5 * p), bend = -h.vx * .35 + sin(t * 13) * 1.2; if (p < .03) return;
    const blade = (l, r, k) => { x.beginPath(); x.moveTo(-r * .55, 1); x.bezierCurveTo(-r * 1.25, -l * .28, -r * .75 + bend * k * .4, -l * .66, bend * k, -l); x.bezierCurveTo(r * .75 + bend * k * .4, -l * .66, r * 1.25, -l * .28, r * .55, 1); x.closePath(); }, G = (l, ...s) => { const g = x.createLinearGradient(0, 0, 0, -l); s.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
    const gl = x.createRadialGradient(bend * .6, -L * .75, 0, bend * .6, -L * .75, R * 1.1); gl.addColorStop(0, `rgba(120,175,255,${.30 * p})`); gl.addColorStop(1, 'rgba(90,150,255,0)'); x.fillStyle = gl; x.beginPath(); x.arc(bend * .6, -L * .75, R * 1.1, 0, 7); x.fill();
    if (h.go > .12) { const l = L * (1.18 + .22 * sin(t * 29) * h.go); x.fillStyle = G(l, [0, 'rgba(255,150,40,0)'], [.55, `rgba(255,140,40,${.35 * h.go})`], [.85, `rgba(255,196,84,${.7 * h.go})`], [1, 'rgba(255,220,130,0)']); blade(l, w * 1.5, 1.4); x.fill(); }
    x.fillStyle = G(L, [0, 'rgba(70,110,255,.85)'], [.4, 'rgba(60,120,255,.62)'], [.8, 'rgba(110,130,255,.38)'], [1, 'rgba(150,140,255,0)']); blade(L, w * 1.15, 1); x.fill();
    x.fillStyle = G(L * .72, [0, 'rgba(120,210,255,.95)'], [.6, 'rgba(130,200,255,.7)'], [1, 'rgba(170,215,255,0)']); blade(L * .74, w * .72, .5); x.fill();
    x.fillStyle = G(L * .4, [0, '#ffffff'], [.7, 'rgba(214,244,255,.95)'], [1, 'rgba(190,235,255,.2)']); blade(L * (.38 + .03 * sin(t * 53)), w * .46, .2); x.fill();
  },
  hotWind(x, h, R, S) { // nothing to see in hot air but the shimmer, and a red glow down the nozzle
    const p = h.p, t = h.t; if (p < .03) return; const g = x.createRadialGradient(0, -2, 0, 0, -2, S * .06); g.addColorStop(0, `rgba(255,120,40,${.8 * p})`); g.addColorStop(1, 'rgba(255,90,20,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(0, -2, S * .06, S * .035, 0, 0, 7); x.fill();
    x.lineCap = 'round'; for (let i = 0; i < 7; i++) { const u0 = (t * (1.3 + (i % 3) * .3) + i * .143) % 1, o = (i - 3) / 3, L = R * 1.55; x.beginPath(); for (let k = 0; k <= 9; k++) { const u = u0 * .7 + k / 9 * .42, y = -u * L, q = (o * S * .03) * (1 + u * 1.7) + sin(u * 15 - t * 16 + i * 2) * S * .009 * (.4 + u); k ? x.lineTo(q, y) : x.moveTo(q, y); } const a = p * sin(min(1, u0 * 1.05) * PI); x.lineWidth = S * .012; x.strokeStyle = `rgba(255,${190 + i * 6},${130 + i * 12},${.34 * a})`; x.stroke(); x.lineWidth = S * .004; x.strokeStyle = `rgba(255,255,255,${.6 * a})`; x.stroke(); }
  },
};
