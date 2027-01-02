// Vintage Bluetooth Speaker by VintageMaker: a parody of RetroMaker, who makes old table radios with a small Bluetooth speaker inside.
// Three hoops round the case, a woven grille, speed lines that run into one big dial, and a name badge.
import * as THREE from 'three';
import { MODELS } from './models.js';
import { kitPart } from './props.js';
import { material, Kit } from './core.js';
import { cyl } from './printer.js';

const { PI, sin, cos, min, max, abs, hypot, round, sqrt, atan2 } = Math;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const box2 = (x, y, a, b, r = 0) => { const p = abs(x) - a + r, q = abs(y) - b + r; return hypot(max(p, 0), max(q, 0)) + min(max(p, q), 0) - r; };
const slab = (d, z, h, c = 1) => max(d, z - h, (d + z - h + c) * .7071, -z);
const W = 64, H = 40, R = 17, DX = 36, DY = 5, KY = -28, LY = -31.5; // the face: half width, half height, corners, where the dial, the knob and the badge sit

// the letters on the badge, as a distance in mm. Read from a drawing the first time somebody needs them
let ink; function letters(x, y) {
  const K = 12, w = 46 * K, h = 9 * K; if (!ink) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.font = 'italic 700 80px "Barlow Condensed"'; const k = min(43.5 * K / g.measureText('VintageMaker').width, 1.1); g.font = `italic 700 ${80 * k}px "Barlow Condensed"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '5px'; g.filter = 'blur(2px)'; g.fillText('VintageMaker', w / 2, h / 2 + 2);
    const D = g.getImageData(0, 0, w, h).data; ink = new Float32Array(w * h); for (let i = 0; i < ink.length; i++) ink[i] = (.5 - D[i * 4 + 3] / 255) * .6;
  }
  const i = (x + 23) * K, j = (4.5 - y) * K; if (i < 1 || j < 1 || i > w - 2 || j > h - 2) return .5; const a = i | 0, b = j | 0, u = i - a, v = j - b, p = b * w + a; return (ink[p] * (1 - u) + ink[p + 1] * u) * (1 - v) + (ink[p + w] * (1 - u) + ink[p + w + 1] * u) * v;
}
const foot = (x, y) => { const X = abs(x) - 40 - (-H - y) * .32; return max(abs(X) - 5 + max(0, -H - y) * .22, y + H - 3, -H - 8.5 - y); }; // leans outward
// ---- the printed parts, each the way it lies on the plate
function vcase(x, y, z) { // on its back: a tub with vents, a hole for the cable, and the back feet
  const o = box2(x, y, W, H, R); let d = max(o, (o + 2.4 - z) * .7071, z - 30); d = max(d, -max(o + 2.8, 3 - z)); d = min(d, max(box2(abs(x) - 30, y + 20, 5, 5, 2), z - 9)); d = max(d, 1.6 - hypot(abs(x) - 30, y + 20) + max(0, 3 - z));
  for (let i = -2; i < 3; i++) d = max(d, -box2(x, y - 6 - i * 7, 30 - abs(i) * 3, 1.5, 1.5)); d = max(d, 4.5 - hypot(x - 46, y + 20));
  return max(min(d, slab(foot(x, y), z, 25, 1.4)), -z);
}
function hoops(x, y, z) { // three round ribs on one band
  const o = box2(x, y, W, H, R), t = z - 2 - clamp(round((z - 2) / 4), 0, 2) * 4; return max(o + .6 - 2.2 * sqrt(max(0, 1 - (t / 2.3) ** 2)), -(o + 3), z - 12, -z);
}
function front(x, y, z) { // face up: the weave lies flat on the plate, so the underside needs no support
  const o = box2(x, y, W, H, R), win = box2(x + 3, y - DY, 51, 24, 9), disc = hypot(x - DX, y - DY) - 23; let d = min(slab(max(o, -win), z, 9, 2.2), slab(foot(x, y), z, 7, 1.4));
  if (win < 1.5) { const a = round(x / 5), b = round(y / 5), s = (a + b) % 2 ? 1 : -1; d = min(d, max(min(max(abs(x - a * 5) - .9, z - 2.1 - s * .45), max(abs(y - b * 5) - .9, z - 2.1 + s * .45)), win - 1.5)); }
  const l = clamp(round((y - DY) / 11), -1, 1) * 11; d = min(d, max(slab(abs(y - DY - l) - 2.3, z, 7.4, 1.6), x - DX, win - 1)); d = min(d, slab(disc, z, 9, 1.4));
  d = max(d, -max(disc + 2.6, 7.2 - z), 3.1 - hypot(x - DX, y - DY), 2.6 - hypot(x - DX, y - KY), 1.5 - hypot(x - 14, y - LY)); return max(d, -max(box2(x + 21, y - LY, 23.3, 4.8, 1.6), 7.8 - z), -z);
}
function dial(x, y, z) { // a big tuning dial: numbers would be too small to print, so it has ticks and one long pointer
  const r = hypot(x, y), a = atan2(y, x), q = a / PI * 12, t = (q - round(q)) * PI / 12 * r; let d = slab(r - 19.2, z, 4, .8); d = min(d, slab(abs(r - 17.8) - 1.4, z, 6.4, .7)); if (y > -8) d = min(d, max(abs(t) - .55, abs(r - 13.4) - (round(q) % 3 ? 1.1 : 2.2), z - 4.9));
  const g = (a / PI * 14 - round(a / PI * 14)) * .9; d = min(d, slab(r - 7.4 + abs(g) * .9, z, 10, 1.2)); return max(min(d, max(box2(x, y - 7, .9, 8, .9), z - 10.7)), -z);
}
function knob(x, y, z) { const r = hypot(x, y), q = atan2(y, x) / PI * 10; let d = slab(r - 6.6 + abs(q - round(q)) * .9, z, 8, 1.2); return max(min(d, max(box2(x, y - 3, .7, 3, .7), z - 8.7)), -z); }
function badge(x, y, z) { const o = box2(x, y, 23, 4.5, 1.5); return max(min(max(o, z - 1.2), max(abs(o + .4) - .4, z - 2.8), max(letters(x, y), o, z - 2.8)), -z); }
const M = (k, name, f, b, infill) => { MODELS[k] = { name, f, b, infill, part: 1 }; };
M('vtcase', 'Radio case', vcase, [-W, W, -H - 8.5, H, 30], 15); M('vthoop', 'Trim hoops', hoops, [-W - 2, W + 2, -H - 2, H + 2, 12], 100); M('vtfront', 'Radio front', front, [-W, W, -H - 8.5, H, 9], 20);
M('vtdial', 'Dial, knob and badge', (x, y, z) => min(dial(x + 8, y - 6, z), knob(x - 19, y - 6, z), badge(x, y + 20.5, z)), [-27.5, 26, -25.5, 25.5, 10.7], 40);
M('vtdial1', 'Dial', dial, [-19.5, 19.5, -19.5, 19.5, 10.7], 40); M('vtknob1', 'Knob', knob, [-7, 7, -7, 7, 8.7], 40); M('vtbadge1', 'Badge', badge, [-23, 23, -4.5, 4.5, 2.8], 100);

export const VINT = { name: 'Vintage Bluetooth Speaker', by: 'By VintageMaker', price: 45, rep: 15, box: 'A small round Bluetooth speaker, a cable and a tiny blue light. You print a table radio from before your grandparents met, and hide the speaker inside.', buy: 'A little Bluetooth speaker lands on the bench and announces that it is ready to pair. Now print it a radio.', done: 'It connects on the first try. Nobody in the room can explain it.',
  parts: [['vtcase', 'Radio case', 'Prints on its back. Those long flat sides pull at the corners, so start with a clean plate.', 'galaxy'], ['vthoop', 'Trim hoops', 'Three ribs that run all the way round. Silk gold is the classic look.', 'syrup'], ['vtfront', 'Front and grille', 'A woven grille with two hundred small holes. Every one is a chance for a string, so keep your filament dry.', 'galaxy'], ['vtdial', 'Dial, knob and badge', 'Small parts with fine detail. Slow down and let each layer cool.', 'syrup']],
  who: 'Someone tapping the dial with one finger', q: 'Is that a real old radio?', o: [['Only the looks. It is printed, with a Bluetooth speaker inside', 3], ['It gets one station', 1], ['Older than you. Hands off', 0]] };

// ---- put together from your prints. Turn it on and it plays a little swing tune, one note at a time
const TUNE = [[0, 392], [1.33, 440], [2, 494], [3.33, 587], [4, 659], [5.33, 587], [6, 494], [8, 440], [9.33, 494], [10, 523], [11.33, 440], [12, 392], [14, 294], [15.33, 330], [16, 392], [17.33, 440], [18, 494], [19.33, 587], [20, 784], [22, 659], [24, 587], [25.33, 494], [26, 440], [27.33, 494], [28, 392], [31.33, 370]], BASS = [98, 123, 147, 165, 110, 131, 147, 123], BEATS = 32;
export function buildVint(f) {
  const g = new THREE.Group(), up = new THREE.Group(), u = g.userData; g.add(up); up.position.set(0, 48.5, -25);
  const put = (k, i, x, y, z, h = .5) => { const q = new THREE.Group(), m = kitPart(k, f[i], h); m.rotation.x = PI / 2; q.add(m); q.position.set(x, y, z); up.add(q); return q; };
  put('vtcase', 0, 0, 0, 0, .7); put('vthoop', 1, 0, 0, 30, .5); put('vtfront', 2, 0, 0, 42, .45); const D = put('vtdial1', 3, DX, DY, 49.3, .4), N = put('vtknob1', 3, DX, KY, 51.1, .4); put('vtbadge1', 3, -21, LY, 49.9, .2);
  const led = material({ color: 0x1c3f8c, roughness: .3, emissive: 0x2f7bff, emissiveIntensity: 0 }), lamp = material({ color: 0x191410, roughness: .9, emissive: 0xff9a3c, emissiveIntensity: 0 }), own = { lamp, led, dark: material({ color: 0x141517, roughness: .75 }), cone: material({ color: 0x2a2d31, roughness: .6 }), met: material({ color: 0x8d9296, roughness: .35, metalness: .9 }) }, k = new Kit();
  k.add(cyl(23, 20, 44), 'dark', -18, DY, 28, PI / 2); k.add(new THREE.TorusGeometry(19.5, 2, 12, 48), 'met', -18, DY, 38); k.add(new THREE.LatheGeometry([[6, -5], [18, 0]].map(p => new THREE.Vector2(...p)), 44), 'cone', -18, DY, 38.4, PI / 2); k.add(new THREE.SphereGeometry(6, 24, 12), 'dark', -18, DY, 34); k.add(new THREE.PlaneGeometry(112, 56), 'lamp', 0, DY, 17); k.add(cyl(1.35, 8, 16), 'led', 14, LY, 47.4, PI / 2); k.build(own, up);
  let on = 0, t = 0, n = 0, b = 0, glow = 0, kick = 0; u.does = ['Turn it on', G => { on = on ? 0 : 1; t = -1.5; n = b = 0; u.does[0] = on ? 'Turn it off' : 'Turn it on'; G.snd.play('knob'); if (on) { G.snd.tone(587, .12, .05, 'sine', .35); G.snd.tone(880, .2, .05, 'sine', .5); } return true; }];
  u.run = (dt, G) => {
    if (on) { const was = t; t += dt * 2.5; // beats
      if (was < 0 && t < 0) { led.emissiveIntensity = sin(t * 14) > 0 ? 3 : .2; } else { led.emissiveIntensity = 2.6;
        while (n < TUNE.length && TUNE[n][0] <= t) { const q = TUNE[n++], e = (TUNE[n]?.[0] ?? BEATS) - q[0]; G.snd.tone(q[1], min(.5, e * .36), .055, 'triangle'); G.snd.tone(q[1] * 2, .12, .012, 'square'); kick = 1; }
        while (b < BEATS && b <= t) { G.snd.tone(BASS[(b >> 2) % 8] * (b % 2 ? 1.5 : 1), .2, .07, 'triangle'); if (b % 2) G.snd.burst?.(5200, 1.5, .03, .05); b++; }
        if (t >= BEATS) { t -= BEATS; n = b = 0; } } } else led.emissiveIntensity = 0;
    glow += ((on && t > 0 ? 1 : 0) - glow) * min(1, dt * 3); kick = max(0, kick - dt * 5); lamp.emissiveIntensity = glow * (.75 + kick * .15); D.rotation.z += ((on ? -.9 + sin(max(0, t) * .2) * .25 : .5) - D.rotation.z) * min(1, dt * 4); N.rotation.z += ((on ? -1.1 : .9) - N.rotation.z) * min(1, dt * 6); up.scale.y = 1 + kick * .006; return on || glow > .01;
  };
  D.rotation.z = .5; N.rotation.z = .9; return g;
}
