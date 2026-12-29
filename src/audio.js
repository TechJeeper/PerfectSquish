// All sound is synthesized. Stepper pitch follows the real motion: a 200 step
// motor on a 40 mm belt loop sings at five full steps per millimeter.
export class Sound {
  constructor() { this.on = true; this.vol = 1; }
  start() {
    if (this.c) { this.c.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C();
    this.out = c.createGain(); this.out.gain.value = this.on ? .8 : 0; const cp = c.createDynamicsCompressor(); this.out.connect(cp); cp.connect(c.destination);
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = n;
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = n; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.out); s.start(); return { g, b }; };
    this.fan = loop('bandpass', 620, .7); this.air = loop('lowpass', 240, .3); this.cloth = loop('bandpass', 2600, .8);
    const mot = () => { const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'triangle'; o2.type = 'sawtooth'; const g2 = c.createGain(); g2.gain.value = .10; f.type = 'lowpass'; f.frequency.value = 1500; g.gain.value = 0; o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(this.out); o.start(); o2.start(); return { o, o2, g }; };
    this.mx = mot(); this.my = mot();
  }
  mute(m) { this.on = !m; if (this.c) this.out.gain.setTargetAtTime(m ? 0 : .8, this.c.currentTime, .03); }
  motors(vx, vy, k = 1) { if (!this.c) return; const t = this.c.currentTime; for (const [m, v] of [[this.mx, vx], [this.my, vy]]) { const a = Math.abs(v), f = 38 + Math.min(420, a) * 5; m.o.frequency.setTargetAtTime(f, t, .012); m.o2.frequency.setTargetAtTime(f * 2, t, .012); m.g.gain.setTargetAtTime(a > .4 ? k * .030 * Math.min(1, .35 + a / 90) : 0, t, .015); } }
  fans(a) { if (!this.c) return; const t = this.c.currentTime; this.fan.g.gain.setTargetAtTime(.020 * a, t, .3); this.air.g.gain.setTargetAtTime(.05 * a, t, .3); }
  rub(a) { if (this.c) this.cloth.g.gain.setTargetAtTime(Math.min(.07, a), this.c.currentTime, .04); }
  tone(f, d = .1, v = .1, type = 'sine', at = 0, f2) { if (!this.c) return; const c = this.c, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + d + .02); }
  burst(f, q, d, v, at = 0, type = 'bandpass') { if (!this.c) return; const c = this.c, t = c.currentTime + at, s = c.createBufferSource(); s.buffer = this.nb; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(b); b.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + d + .02); }
  pluck(f) { this.start(); const c = this.c || this.ctx; if (!c || !this.on) return; const t = c.currentTime; for (const [m, a, d] of [[1, .32, 1.5], [2, .14, .9], [3, .07, .5]]) { const o = c.createOscillator(), g = c.createGain(); o.type = m === 1 ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f * 2 * m * 1.02, t); o.frequency.exponentialRampToValueAtTime(f * 2 * m, t + .06); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(this.out || this.master || c.destination); o.start(t); o.stop(t + d); } }
  play(n, a = 1) {
    switch (n) {
      case 'stab': this.burst(420, 1.2, .05, .5); this.burst(5200, .6, .75, .3, .05); this.burst(2600, .8, .4, .16, .07); break;
      case 'zip': for (let i = 0; i < 9; i++) this.burst(2600 + i * 240, 5, .02, .16, i * .032); break;
      case 'tap': this.burst(3200, 2, .025, .16); this.tone(1900, .02, .03); break;
      case 'knob': this.burst(4200, 4, .014, .22); this.burst(1500, 2, .02, .10, .006); break;
      case 'beep': this.tone(2730, .07, .05, 'square'); break;
      case 'done': [1318, 1568, 2093].forEach((f, i) => this.tone(f, .16, .045, 'square', i * .13)); break;
      case 'click': this.burst(900, 3, .03, .5); this.tone(210, .04, .12, 'square'); break;
      case 'crack': this.burst(1900 + Math.random() * 1400, .8, .05, .5 * a); this.burst(500, 1, .09, .4 * a, .008); break;
      case 'pop': this.tone(190, .16, .5 * a, 'sine', 0, 70); this.burst(2400, .7, .06, .5 * a); this.burst(300, 1, .22, .25, .02); break;
      case 'set': this.tone(130, .07, .3, 'sine', 0, 80); this.burst(1100, 1, .04, .25); break;
      case 'snip': this.burst(5200, 1.4, .03, .4); this.burst(3600, 1.2, .03, .3, .05); break;
      case 'snap': this.burst(3400, 1.3, .035, .45); this.burst(1400, 1.1, .05, .35, .01); this.tone(180, .09, .3, 'sine', .01, 75); break;
      case 'cash': this.tone(1760, .09, .07, 'triangle'); this.tone(2637, .28, .08, 'triangle', .08); break;
      case 'bad': this.tone(220, .2, .09, 'square', 0, 150); this.tone(165, .3, .09, 'square', .2, 110); break;
      case 'hiss': this.burst(5200, .6, .4, .12); break;
      case 'shutter': this.burst(3000, 1, .02, .4); this.burst(2100, 1, .03, .4, .07); break;
    }
  }
}
