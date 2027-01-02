// Renderer, lights, reflections and quality tiers.
import * as THREE from 'three';
import { installShadows, Pipeline, bakeAO, SH, frameU, material, hookNormalMatrix } from './core.js';
import { bake } from './textures.js';
import { Printer, makeMaterials } from './printer.js';
import { BoxPrinter } from './machines.js';
import { MiniPrinter, FlyPrinter } from './machines2.js';
import { BeltPrinter } from './belt.js';
import { buildRoom } from './room.js';

export const TIERS = {
  low: { name: 'low', dpr: 1.25, msaa: 2, sm: 1024, taps: 8, block: 6, dof: 18, tex: .5, ao: 72, max: 1.0e6 },
  mid: { name: 'mid', dpr: 1.5, msaa: 4, sm: 2048, taps: 14, block: 8, dof: 30, tex: 1, ao: 128, max: 2.0e6 },
  high: { name: 'high', dpr: 2, msaa: 4, sm: 2048, taps: 22, block: 12, dof: 44, tex: 1, ao: 160, max: 3.7e6 },
};
export function pickTier() {
  const u = new URLSearchParams(location.search).get('q'); if (TIERS[u]) return TIERS[u];
  const touch = matchMedia('(pointer: coarse)').matches, mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 4;
  if (touch) return mem >= 6 && cores >= 8 ? TIERS.mid : TIERS.low;
  return TIERS.high;
}
export class Stage {
  constructor(canvas, q) {
    // privacy settings can hide these numbers, or the format every picture here is drawn in
    const P = window.WebGL2RenderingContext?.prototype, f = P?.getShaderPrecisionFormat; if (f && !f.ok) (P.getShaderPrecisionFormat = function (...a) { return f.apply(this, a) || { precision: 23, rangeMin: 127, rangeMax: 127 }; }).ok = 1;
    this.q = q; const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.BasicShadowMap; r.info.autoReset = false; r.debug.checkShaderErrors = /shaders/.test(location.search); // asking the driver for its report makes it stop and wait on every material
    const gl = r.getContext(); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('No float color buffers');
    installShadows(q.taps, q.block);
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x0b0d0e); this.cam = new THREE.PerspectiveCamera(30, 1, 20, 6000); this.pipe = new Pipeline(r, q); this.scale = 1;
  }
  *build(opt) {
    const r = this.r, q = this.q, s = q.tex, S = n => Math.round(n * s); const tex = {};
    yield 'Sanding the bench'; tex.wood = bake(r, 'wood', 1400, 700, S(4096), S(2048), .7);
    yield 'Painting the wall'; tex.wall = bake(r, 'wall', 500, 500, S(1024), S(1024), .8); tex.peg = bake(r, 'peg', 254, 254, S(1024), S(1024), 1); tex.cloth = bake(r, 'cloth', 50, 50, 512, 512, .8);
    tex.mat = bake(r, 'mat', 420, 290, S(2048), S(1448), 1); tex.pei = bake(r, 'pei', 125, 116, S(2048), S(2048), .55);
    yield 'Bolting the frame together'; const M = this.M = makeMaterials(tex, q); this.tex = tex; this.makePrinter(opt);
    yield 'Tidying the workshop'; this.room = buildRoom(M, tex, q); this.scene.add(this.room.root); this.lights();
    yield 'Baking the light'; this.printer.set(0, 0, 58); this.scene.updateMatrixWorld(true);
    this.bake(this.room.bakeList);
    yield 'Polishing the rods'; this.environment();
  }
  makePrinter(opt) { this.printer = new (opt.kind === 'k3' ? Printer : opt.kind === 'mini' ? MiniPrinter : opt.kind === 'sv' ? FlyPrinter : opt.kind === 'belt' ? BeltPrinter : BoxPrinter)(this.r, this.M, this.tex, this.q, opt); this.printer.addMods(u => opt.mods.includes(u)); this.scene.add(this.printer.root); }
  bake(extra = []) {
    const p = this.printer, hide = [p.fil.m, p.sheetTop, p.part, ...this.room.spools.map(o => o.group), ...(this.room.dryer ? [this.room.dryer] : [])]; this.scene.updateMatrixWorld(true); p.root.traverse(o => { if (o.isMesh && [].concat(o.material)[0].transparent) hide.push(o); }); const was = hide.map(o => o.visible); hide.forEach(o => o.visible = false);
    bakeAO(this.r, this.scene, [...extra, ...p.allMeshes()], { dirs: extra.length ? this.q.ao : Math.min(96, this.q.ao), radius: 760, center: new THREE.Vector3(60, 260, 0) }); hide.forEach((o, i) => o.visible = was[i]);
  }
  hangLight() { const p = this.printer, w = this.work; if (p.o) { p.root.add(w); w.position.set(-130, 392, 110); w.intensity = 62000; w.distance = 760; } else { p.car.add(w); w.position.set(p.mini ? -34 : 30, 34, 40); w.intensity = 5200; w.distance = 150; } }
  swapPrinter(opt) { this.work.removeFromParent(); this.printer.dispose(); this.makePrinter(opt); this.printer.set(0, 0, 58); this.bake(); this.hangLight(); return this.printer; }
  lights() {
    const L = (c, i, x, y, z, tx, ty, tz, ang, size, sm) => { const l = new THREE.SpotLight(c, i, 0, ang, .55, 0); l.position.set(x, y, z); l.target.position.set(tx, ty, tz); l.castShadow = true; l.shadow.mapSize.set(sm, sm); l.shadow.camera.near = SH.near; l.shadow.camera.far = SH.far; l.shadow.bias = 0; l.shadow.normalBias = sm < 2000 ? 2.4 : 1.5; l.shadow.radius = size / (2 * Math.tan(ang)); this.scene.add(l, l.target); return l; };
    this.key = L(0xffe2bd, 4.7, -330, 900, 640, 40, 90, 10, .56, 120, this.q.sm);
    this.rim = L(0x9fc4ff, 2.1, 980, 760, 420, 0, 120, -20, .46, 210, this.q.sm / 2);
    this.work = new THREE.PointLight(0xfff4e6, 5200, 150, 2); this.hangLight();
  }
  environment() {
    const r = this.r, s = new THREE.Scene(), B = (c, i, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); return m; };
    const g = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; void main(){ vec3 n=normalize(d); vec3 up=vec3(.50,.47,.43),mid=vec3(.20,.205,.205),dn=vec3(.20,.125,.07); vec3 c=n.y>0.?mix(mid,up,pow(n.y,.7)):mix(mid,dn,pow(-n.y,.35)); c*=1.+.35*n.z; c+=vec3(.05,.08,.12)*max(0.,n.x); gl_FragColor=vec4(c*.92,1.); }` })); s.add(g);
    B(0xffe6c4, 13, 520, 300, -700, 1500, 900); B(0xffe6c4, 9, 1300, 90, 200, 1700, 300); B(0xb9d4ff, 8.5, 620, 900, 1900, 700, 500); B(0x000000, 0, 30, 900, 1840, 680, 490); B(0x000000, 0, 620, 26, 1840, 690, 480); B(0xb9d4ff, 1.6, 240, 700, -1900, 500, 700); B(0x050505, 1, 500, 1300, -300, 200, 1900); B(0xffd2a0, 2.2, 160, 160, 900, 200, 1800);
    const p = new THREE.PMREMGenerator(r); this.env = p.fromScene(s, 0.012, 1, 6000); this.scene.environment = this.env.texture; this.scene.environmentIntensity = .62; p.dispose();
  }
  resize(w, h) {
    let d = Math.min(devicePixelRatio || 1, this.q.dpr) * this.scale; const px = w * h * d * d; if (px > this.q.max) d *= Math.sqrt(this.q.max / px);
    const W = Math.max(2, Math.round(w * d)), H = Math.max(2, Math.round(h * d)); if (this.r.domElement.width !== W || this.r.domElement.height !== H) this.r.setSize(W, H, false); this.pipe.size(W, H); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }
}
