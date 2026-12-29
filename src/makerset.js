// MakerSet: a stream that never ends, with six makers printing at once. Talk in chat, answer
// questions, and be the one who spots the spaghetti. People you help turn up for your own streams.
import * as THREE from 'three';
import { Kit, material, hookNormalMatrix } from './core.js';
import { MODELS } from './models.js';
import { FILAMENTS } from './data.js';
import { finishedPrint, disposeGeo } from './props.js';
import { rbox, cyl, bcyl } from './printer.js';
import { SAY, tint, speak, someone } from './chat.js';

const { PI, sin, cos, min, max, abs, random, round, hypot, floor } = Math, $ = id => document.getElementById(id);
const pick = a => a[random() * a.length | 0], clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a) * k;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const REP = 8, FANS = 60, FAST = 18;

// who is on tonight: name, where the camera is, wall, printer accent, enclosed printer or not
const MAKERS = [
  ['tilly_tolerance', 'a spare room in Leeds', 0x6f8f8a, 0xf4702c, 0], ['garage_greg', 'a cold garage', 0x6b665e, 0x2f7fd0, 1], ['nana_nozzle', 'the good dining table', 0xb79a86, 0xb5271d, 0],
  ['otis_overhang', 'a shed, legally', 0x7a5b40, 0xe8b93c, 0], ['priya_prints', 'a very tidy office', 0xa7b0b5, 0x1fa598, 1], ['bench_ben', 'under the stairs', 0x4b5266, 0x8fd14f, 1],
  ['lena_layers', 'an attic in Bergen', 0x8d7a92, 0xe5679b, 0], ['two_am_tomas', 'a kitchen, at 2 am', 0x3a4152, 0xf0f0ea, 0], ['shopclass_sam', 'a school workshop', 0x8c8a66, 0xd4490f, 1], ['yarn_and_yaw', 'a craft room', 0xa06b6b, 0x5b6ee0, 0],
];
const ON = ['tug', 'hook', 'vase', 'toadstool', 'gear', 'gyroid', 'rocket', 'fisher', 'dragon', 'rigid', 'vase7', 'toasty', 'druid'], TREES = { toadstool: 1, fisher: 1 };
// a: the first answer is right (shuffled on screen)
const ASK = [
  { q: 'my corners keep lifting off the plate. what do I try first?', a: ['Clean the plate and add a brim', 'Print it faster', 'Turn the fan up'], y: 'Clean plate, brim, no drafts. In that order.' },
  { q: 'can I print ABS in my bedroom with the window shut?', a: ['Vent it outside, or pick PLA', 'Yes, it smells of victory', 'Only at night'], y: 'ABS fumes want an extractor and an open window.' },
  { q: 'what is the difference between a brim and a raft?', a: ['A brim goes round it, a raft goes under it', 'They are the same thing', 'A raft floats'], y: 'Brims are a border. Rafts are a whole floor.' },
  { q: 'brand new roll, and it pops and hisses. is it haunted?', a: ['It is wet, dry it', 'Print it hotter', 'It needs oil'], y: 'The popping is water turning to steam in the nozzle.' },
  { q: 'my first layer is see-through between the lines. up or down?', a: ['Nozzle down a touch', 'Nozzle up a touch', 'More infill'], y: 'Gaps mean the lines never got squished together.' },
  { q: 'how do I know if a part needs supports?', a: ['Look for overhangs past about 45°', 'If it is over 10 cm tall', 'Everything needs supports'], y: 'Past 45° each line hangs out over thin air.' },
  { q: 'all my circles come out as eggs. what is loose?', a: ['A belt or a pulley', 'The filament', 'The glass'], y: 'One axis is lagging behind the other. Check the belts.' },
  { q: 'PLA in a hot car. what is the worst that could happen?', a: ['It droops. Use PETG or ASA', 'Nothing, plastic is plastic', 'It gets stronger'], y: 'PLA goes soft at about 60 °C. Dashboards get hotter than that.' },
  { q: 'stringing everywhere. hotter or cooler?', a: ['Cooler, and dry the roll', 'Hotter', 'Slower fans'], y: 'Runny plastic oozes on every hop.' },
  { q: 'what is a purge tower for? it looks like waste', a: ['It clears out the old color', 'It keeps the printer upright', 'It holds up the model'], y: 'It is waste, and it is why your white is not pink.' },
  { q: 'how much infill for a shelf bracket?', a: ['More walls first, then infill', '100% or it is art', '5% is plenty'], y: 'Walls carry most of the load.' },
  { q: 'do I need to level it before every single print?', a: ['No, only if something moved', 'Yes, twice', 'Never, not even once'], y: 'If the first layer still looks good, leave it be.' },
  { q: 'can I put the brass nozzle on glow in the dark filament?', a: ['It wears brass out. Use hardened steel', 'Yes, it polishes it', 'Only in daylight'], y: 'The glow powder is basically sandpaper.' },
  { q: 'the nozzle hits my grid infill and clicks. normal?', a: ['Common with grid. Try gyroid', 'It is counting', 'Lower the bed'], y: 'Grid lines cross in one layer, so they pile up.' },
  { q: 'my layers split apart when I bend the part. why?', a: ['Printed too cold, or too much fan', 'Too many walls', 'The bed is too clean'], y: 'Layers need heat to weld to the one below.' },
  { q: 'when is it safe to pull the print off?', a: ['When the plate has cooled', 'Straight away, with a chisel', 'While it is still printing'], y: 'A cool plate lets go by itself. The chisel lets go of your thumb.' },
];
const IDLE = ['which camera is the relaxing one', 'I have been here since layer one of something', 'six printers and still nothing to eat', 'camera three, move your mug', 'this is just television with better plots', 'whose fan is that', 'I came to ask one question in March', 'the time zones in here are wild', 'somebody is always on layer 40', 'I vote we all print the same boat', 'my partner thinks this is a security feed', 'good morning, good evening, and good infill', 'who is still awake', 'I leave this on for the dog'];
const MINE = ['tea break, nobody touch anything', 'first one of these today, wish me luck', 'I swear it was level this morning', 'that noise is normal. probably', 'I have run out of desk', 'this is the last one tonight. again', 'hello to whoever is new', 'my neighbor just asked what the humming is'];
const HINT = ['um. is that supposed to look like that', 'somebody is making pasta', 'is one of the cameras okay??', 'I do not think that is infill', 'uh oh'];
const THANKS = ['OH NO. stopping it. thank you!!', 'I looked away for ONE minute. you saved my hotend', 'pulling the plug. I owe you a spool', 'nooo. okay. okay. thank you for shouting'];
const FINE = ['that is just how it looks at this stage, promise', 'my heart stopped. it is fine!', 'looks healthy from here, but thanks for watching', 'false alarm, stand down everyone'];

// ---- the camera picture: one small set, dressed differently for each maker ------------------
class Cams {
  constructor(G) {
    this.G = G; const st = G.st, s = this.s = new THREE.Scene(); s.environment = st.env.texture; s.environmentIntensity = .7; s.background = new THREE.Color(0x0d0f10);
    const M = this.M = { shell: material({ color: 0x1b1d1f, roughness: .5 }), dark: material({ color: 0x0c0d0e, roughness: .6 }), steel: material({ color: 0xb8bcc0, roughness: .25, metalness: 1 }), brass: material({ color: 0xc08a35, roughness: .3, metalness: 1 }), accent: material({ color: 0xffffff, roughness: .45 }), sock: material({ color: 0x2f7fc0, roughness: .7 }), alu: material({ color: 0x6f7477, roughness: .4, metalness: .8 }), wall: material({ color: 0xffffff, roughness: .95 }), desk: material({ color: 0x7b5a3c, roughness: .7 }) };
    const pei = st.tex.pei, ao = g => { g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); return g; };
    M.plate = material({ map: pei.map, normalMap: pei.normalMap, gammaMap: true, roughness: 1, normalStrength: .5 });
    let k = new Kit(); k.add(new THREE.PlaneGeometry(2400, 1300), 'wall', 0, 300, -420); k.add(new THREE.BoxGeometry(2400, 20, 900), 'desk', 0, -92, 0); k.build(M, s);
    const bed = this.bed = new THREE.Group(); s.add(bed); k = new Kit(); k.add(rbox(262, 6, 262, 3), 'dark', 0, -5.6, 0); k.add(rbox(236, 14, 236, 3), 'alu', 0, -17, 0); k.build(M, bed);
    const p = new THREE.Mesh(ao(new THREE.PlaneGeometry(254, 254).rotateX(-PI / 2)), M.plate); p.position.y = -.4; p.scale.y = 1; hookNormalMatrix(p); bed.add(p);
    // two kinds of machine: an open one with a gantry, and one inside a box
    const open = this.open = new THREE.Group(), box = this.box = new THREE.Group(); s.add(open, box);
    k = new Kit(); for (const q of [-1, 1]) { k.add(rbox(34, 520, 34, 5), 'shell', q * 196, 170, -58); k.add(cyl(4, 520, 16), 'steel', q * 166, 170, -40); } k.add(rbox(430, 40, 34, 5), 'shell', 0, 420, -58); k.add(rbox(110, 26, 470, 4), 'dark', 0, -70, 0); k.build(M, open);
    k = new Kit(); k.add(rbox(520, 640, 8, 3), 'shell', 0, 150, -200); for (const q of [-1, 1]) { k.add(rbox(10, 640, 430, 3), 'shell', q * 220, 150, 0); k.add(cyl(5, 520, 16), 'steel', q * 120, 150, -168); } k.add(rbox(440, 14, 430, 3), 'dark', 0, -84, 0); k.build(M, box);
    const beam = this.beam = new THREE.Group(); s.add(beam); k = new Kit(); for (const y of [22, 62]) k.add(cyl(4.2, 400, 18), 'steel', 0, y, -22, 0, 0, PI / 2); for (const q of [-1, 1]) k.add(rbox(38, 70, 44, 5), 'accent', q * 184, 42, -30); k.build(M, beam);
    const head = this.head = new THREE.Group(); s.add(head); k = new Kit(); k.add(bcyl(3.6, 5, .5), 'brass', 0, 5.4, 0); k.add(cyl(.5, 3.2, 14, 3), 'brass', 0, 1.6, 0); k.add(rbox(17, 11, 20, 2), 'sock', 0, 13, 0); k.add(rbox(50, 62, 34, 6), 'shell', 0, 50, 0); k.add(rbox(44, 26, 4, 4), 'accent', 0, 64, 18); k.add(bcyl(13, 5, 1), 'dark', 0, 40, 18, PI / 2); for (const q of [-1, 1]) k.add(rbox(8, 26, 14, 2.5), 'dark', q * 19, 17, 5, 0, 0, q * .28); k.build(M, head); this.fan = new THREE.Group(); k = new Kit(); for (let i = 0; i < 7; i++) { const g = new THREE.BoxGeometry(9, 1, 3); g.translate(6, 0, 0); g.rotateX(.6); k.add(g, 'alu', 0, 0, 0, 0, 0, i / 7 * PI * 2); } k.build(M, this.fan); this.fan.position.set(0, 40, 21.5); head.add(this.fan);
    this.key = new THREE.DirectionalLight(0xffffff, 2.6); this.fill = new THREE.DirectionalLight(0xbcd4ff, .7); this.fill.position.set(1, .6, .5); s.add(this.key, this.fill);
    { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.55, 'rgba(0,0,0,.36)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: this.shT = new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); this.shade.position.y = .1; bed.add(this.shade); }
    // the mess: loops thrown down by a nozzle that is printing on nothing
    const P = []; for (let i = 0; i < 620; i++) { const u = i / 619, a = i * .62 + 2.2 * sin(i * .13), r = 5 + 9 * abs(sin(i * .047)) + 5 * sin(i * .31), cx = 13 * sin(i * .021) + 6 * sin(i * .083), cz = 11 * cos(i * .027) + 5 * sin(i * .061); P.push(new THREE.Vector3(cx + cos(a) * r, .6 + u * 21 * (.25 + .75 * abs(sin(i * .19 + sin(i * .05) * 3))), cz + sin(a) * r)); }
    this.nest = new THREE.Mesh(ao(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 2480, 1, 5)), this.nestM = material({ color: 0xffffff, roughness: .5 })); this.thread = new THREE.Mesh(ao(new THREE.CylinderGeometry(.45, .45, 1, 6).translate(0, -.5, 0)), this.nestM); for (const m of [this.nest, this.thread]) hookNormalMatrix(m); bed.add(this.nest); s.add(this.thread);
    k = new Kit(); const rnd = i => (sin(i * 91.7) * 43758.5 % 1 + 1) % 1; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, h = .6 + .25 * rnd(i); k.add(cyl(.09, h, 9, .045), 'tree', cos(a), h / 2, sin(a), sin(a) * -.12, 0, cos(a) * .12); k.add(cyl(.17, .03, 12), 'tree', cos(a), .015, sin(a)); } M.tree = this.treeM = material({ color: 0xffffff, roughness: .55, layers: .2 }); this.trees = new THREE.Group(); k.build(M, this.trees); bed.add(this.trees);
    this.cam = new THREE.PerspectiveCamera(30, 1, 5, 4000); this.v = new THREE.Vector3(); this.pl = new THREE.Plane();
    this.qs = new THREE.Scene(); this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.qm = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, T: { value: 0 }, off: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `uniform sampler2D t; uniform float T, off; varying vec2 u; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 c=pow(texture2D(t,u).rgb,vec3(.4545)); vec2 d=u-.5; c*=1.-dot(d,d)*.75; c+=(h(floor(u*vec2(320.,240.))+floor(T*9.))-.5)*.035; c*=1.-off*.72; gl_FragColor=vec4(c,1.); }` }); this.qs.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.qm)); this.last = 0;
  }
  // dress a camera with a new print; the shape is the real model
  load(c) {
    this.unload(c); const f = c.fil, m = c.mesh = finishedPrint(c.model, f, 1), b = MODELS[c.model].b; m.material.clippingPlanes = [new THREE.Plane()]; c.H = b[4]; c.R = max(b[1] - b[0], b[3] - b[2]) / 2; c.own = !!([].concat(f)[0].fx);
    c.capM = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { H: { value: 0 }, C: { value: new THREE.Vector3() }, col: { value: new THREE.Color(f.color) }, thin: { value: MODELS[c.model].thin ? 1 : 0 } }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform float H,thin; uniform vec3 C,col; varying vec3 p; void main(){ if(p.y>H) discard; vec3 d=p-C; vec3 q=C+d*((H-C.y)/min(d.y,-1e-3)); vec2 g=abs(fract(vec2(q.x+q.z,q.x-q.z)/9.)-.5); float w=smoothstep(.40,.47,max(g.x,g.y)); vec3 c=col*mix(.16,.62,w)*(1.-thin*.7); gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` }); m.add(new THREE.Mesh(m.geometry, c.capM)); c.ready = 0;
  }
  unload(c) { if (!c.mesh) return; c.mesh.removeFromParent(); c.mesh.material.dispose(); c.capM.dispose(); disposeGeo(c.mesh.geometry); c.mesh = null; }
  shoot(c, dt, size) {
    const r = this.G.st.r, M = this.M, K = c.mk, h = max(.6, c.prog * c.H), [W, H] = size; if (!c.mesh && c.st !== 'clean') this.load(c);
    if (!c.rt || c.rt.width !== W || c.rt.height !== H) { c.rt?.dispose(); c.rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, colorSpace: THREE.SRGBColorSpace }); }
    M.wall.color.set(K[2]); M.accent.color.set(K[3]); this.open.visible = !K[4]; this.box.visible = !!K[4]; this.key.position.set(c.li, 1.5, 1.2); this.key.color.set(c.i % 2 ? 0xe8f0ff : 0xffe9cf);
    this.move(c, dt, h); const N = c.n, idle = c.st === 'clean' || c.st === 'done', y = idle ? h + 40 : h; this.bed.position.set(0, 0, K[4] ? 0 : N.z); this.head.position.set(N.x, y, K[4] ? -N.z : 0); this.beam.position.set(0, y, K[4] ? -N.z : 0); this.fan.rotation.z += 2.3;
    const on = c.st !== 'clean', bad = c.st === 'spag'; if (c.mesh) { c.mesh.visible = on; this.bed.add(c.mesh); c.mesh.rotation.set(0, 0, bad ? -.16 * c.tip : 0); c.mesh.position.set(bad ? 9 * c.tip : 0, bad ? c.R * .15 * c.tip : 0, bad ? 5 * c.tip : 0); }
    const ph = bad ? c.hf : h; this.shade.visible = on; this.shade.scale.set(c.R * 3.1, 1, c.R * 3.1);
    this.trees.visible = on && !!TREES[c.model] && !bad; if (this.trees.visible) { this.trees.scale.set(c.R * .8, min(h, c.H * .55) , c.R * .8); this.treeM.color.set(c.fil.color); }
    this.nest.visible = this.thread.visible = bad; if (bad) { const g = this.nest.geometry, n = g.index.count; g.setDrawRange(0, floor(n * clamp(c.sp / 26, .03, 1) / 30) * 30); const S = clamp(c.R / 20, .8, 1.5); this.nest.scale.set(S, clamp(c.hf / 22, .4, 1), S); this.nest.position.set(-c.R * .35, .3, c.R * .35); this.nestM.color.set(c.fil.color); this.thread.scale.set(1, max(1, y * .7), 1); this.thread.position.set(N.x, y, this.head.position.z); }
    const a = c.va, p = c.vp, asp = W / H, D = (c.R * 2.6 + c.H * .9 + 92) / min(1, asp * .92) * 1.14, ty = c.H * .32 + 8 - D * (H < 300 ? .035 : .01), C = this.cam; C.aspect = asp; C.position.set(sin(a) * cos(p) * D, ty + sin(p) * D, cos(a) * cos(p) * D); C.lookAt(0, ty, 0); C.updateProjectionMatrix(); this.s.updateMatrixWorld(true); C.updateMatrixWorld();
    if (c.mesh) { this.pl.set(this.v.set(0, -1, 0), ph + .01); c.mesh.material.clippingPlanes[0].copy(this.pl).applyMatrix4(c.mesh.matrixWorld); c.capM.uniforms.H.value = ph; c.mesh.worldToLocal(c.capM.uniforms.C.value.copy(C.position)); }
    const en = r.shadowMap.enabled, au = r.shadowMap.autoUpdate, lc = r.localClippingEnabled, ac = r.autoClear; r.shadowMap.autoUpdate = false; r.localClippingEnabled = true; r.autoClear = true; r.setRenderTarget(c.rt); r.clear(); r.render(this.s, C); r.setRenderTarget(null); r.shadowMap.enabled = en; r.shadowMap.autoUpdate = au; r.localClippingEnabled = lc; r.autoClear = ac;
    if (c.mesh) c.mesh.removeFromParent(); c.ready = 1;
  }
  // the nozzle follows the real outline of the layer it is on
  move(c, dt, h) {
    const N = c.n ||= { x: 0, z: 0, x1: 0, z1: 0, row: 0, dir: 1 }; if (c.st === 'clean' || c.st === 'done') { N.x += (-100 - N.x) * min(1, dt * 3); N.z += (90 - N.z) * min(1, dt * 3); return; }
    let go = 150 * dt, n = 0; while (go > 0 && n++ < 40) { const dx = N.x1 - N.x, dz = N.z1 - N.z, d = hypot(dx, dz); if (d <= go) { N.x = N.x1; N.z = N.z1; go -= d; this.next(c, N, h); } else { N.x += dx / d * go; N.z += dz / d * go; go = 0; } }
  }
  next(c, N, h) {
    const { f, b } = MODELS[c.model], w = b[1] - b[0], l = b[3] - b[2], z = clamp(h - .1, .1, c.H - .1); N.dir *= -1; for (let t = 0; t < 8; t++) { N.row = (N.row + (t ? 5.3 : 1.7)) % l; const y = b[2] + N.row; let lo = 9, hi = -9; for (let i = 0; i <= 16; i++) if (f(b[0] + w * i / 16, y, z) < 0) { lo = min(lo, i); hi = max(hi, i); } if (hi < 0) continue; N.x1 = b[0] + w * (N.dir > 0 ? hi : lo) / 16; N.z1 = y; return; } N.x1 = 0; N.z1 = 0;
  }
  // put the pictures on the page, behind the labels
  paint(list, t) {
    const r = this.G.st.r, cv = r.domElement, k = cv.width / this.G.w, ac = r.autoClear; r.setRenderTarget(null); r.setViewport(0, 0, cv.width, cv.height); r.setScissorTest(false); r.setClearColor(0x0e1012, 1); r.clear(); r.autoClear = false;
    for (const [c, q] of list) if (c.rt && c.ready) { this.qm.uniforms.t.value = c.rt.texture; this.qm.uniforms.T.value = t + c.i; this.qm.uniforms.off.value = c.st === 'clean' ? 1 : 0; r.setViewport(round(q.x * k), round((this.G.h - q.y - q.h) * k), round(q.w * k), round(q.h * k)); r.render(this.qs, this.qc); }
    r.setViewport(0, 0, cv.width, cv.height); r.autoClear = ac;
  }
  drop(cams) { for (const c of cams) { this.unload(c); c.rt?.dispose(); } this.s.traverse(o => disposeGeo(o.geometry)); for (const k in this.M) this.M[k].dispose(); this.nestM.dispose(); this.shT.dispose(); this.shade.material.dispose(); this.qm.dispose(); }
}

export const MakerSet = {
  msS() { const m = this.save.ms ||= { n: -1, got: 0, fans: 0, saved: 0 }; if (m.n !== this.save.n) { m.n = this.save.n; m.got = 0; } return m; },
  msCard() { const m = this.msS(); return `<div class="shop"><h3>MakerSet</h3><p>Six makers printing live, day and night. Chat, answer questions and report spaghetti.${m.fans ? ` ${m.fans} of them will join your next stream.` : ' Help out, and they will join your next stream.'}</p><button data-a="msopen">Watch</button></div>`; },
  msOpen() {
    if (this.ms || this.live) return; $('modal').hidden = true; const who = [...MAKERS].sort(() => random() - .5).slice(0, 6), md = [...ON].sort(() => random() - .5);
    const S = this.ms = { t: 0, v: 180 + random() * 160, next: 1.4, bad: 11 + random() * 5, pq: 7, cd: 0, f: -1, turn: 0, hi: 0, rects: [], rt: 0, left: 0, timers: [] };
    S.cams = who.map((mk, i) => ({ i, mk, model: md[i], fil: pick(FILAMENTS), prog: .16 + random() * .55, dur: 170 + random() * 120, st: 'print', sp: 0, tip: 0, li: random() < .5 ? -1.3 : 1.2, va: (random() - .5) * .9 - .1, vp: .24 + random() * .16 })); S.gl = new Cams(this);
    document.body.classList.add('msv'); const e = $('ms'); e.hidden = false;
    e.innerHTML = `<header><b class="msl">Maker<i>Set</i></b><span id="msn"></span><span id="msr"></span><button data-a="msx">Leave</button></header><div id="msw">${S.cams.map((c, i) => `<button class="msc" data-a="mscam" data-v="${i}"><b>${c.mk[0]}</b><span></span></button>`).join('')}<div id="msf" hidden></div></div><aside><div id="msg" role="log" aria-label="MakerSet chat"></div><div id="msq"></div><div id="mst"></div><form id="msi"><input maxlength="90" autocomplete="off" placeholder="Say something" aria-label="Say something in chat"><button type="submit">Send</button></form></aside>`;
    $('msi').addEventListener('submit', k => { k.preventDefault(); const q = $('msi').firstChild, t = q.value.trim(); q.value = ''; if (t) this.msType(t); });
    this.msSay('MakerSet', `Welcome in${this.save.name ? ', ' + this.save.name : ''}. Tap a camera for a closer look. If you see spaghetti, shout.`, 'sys'); this.msLine(); this.msChips(); this.msHead(); this.msRects(); this.snd.play('beep');
  },
  msClose() { const S = this.ms; if (!S) return; S.timers.forEach(clearTimeout); S.gl.drop(S.cams); this.ms = null; $('ms').hidden = true; $('ms').innerHTML = ''; document.body.classList.remove('msv'); this.photoN = 0; this.last = 0; this.store(); this.board('community'); },
  msLater(f, s) { const S = this.ms; S.timers.push(setTimeout(() => { if (this.ms === S) f(); }, s * 1000)); },
  msSay(who, txt, cls = '') { const g = $('msg'); if (!g) return; const p = document.createElement('p'); p.className = cls; p.innerHTML = `<b style="color:${cls === 'me' ? '#ffd76b' : cls === 'sys' ? '#5fd0c4' : tint(who)}">${esc(who)}</b> ${esc(txt)}`; g.append(p); while (g.children.length > 40) g.firstChild.remove(); g.scrollTop = 1e6; },
  msMe(t) { this.msSay(this.save.name || 'you', t, 'me'); },
  msHead() { const S = this.ms, m = this.msS(); $('msn').textContent = `${round(S.v)} watching`; $('msr').textContent = m.fans ? `${m.fans} will join your next stream` : ''; },
  msRects() { const S = this.ms, r = e => { const q = e.getBoundingClientRect(); return { x: q.left, y: q.top, w: q.width, h: q.height }; }; S.rects = [...document.querySelectorAll('.msc')].map(r); S.fr = S.f < 0 ? null : r($('msf').firstElementChild); },
  msGain(rep, fans) {
    const m = this.msS(), g = min(rep, REP - m.got), f = min(FANS - m.fans, fans); m.got += max(0, g); m.fans = max(0, m.fans + f); if (g > 0) this.addRep(g);
    const a = [g > 0 ? `+${g} reputation` : '', f > 0 ? `${f} more for your next stream` : ''].filter(Boolean).join(', '); if (a) this.msSay('MakerSet', a, 'sys'); if (rep > 0 && g <= 0 && !this.ms.full) { this.ms.full = 1; this.msSay('MakerSet', 'You have earned all the reputation you can here for now. Ship an order and come back.', 'sys'); } this.store(); this.msHead();
  },
  // ---- cameras
  msCam(i) { const S = this.ms, c = S?.cams[i]; if (!c) return; S.f = i; const e = $('msf'); e.hidden = false; e.innerHTML = `<div class="msp"><b>${c.mk[0]}</b><span></span></div><p>${esc(this.msAbout(c))}</p><div class="msb"><button data-a="msall">All cameras</button><button class="stop" data-a="msrep">Report spaghetti</button></div>`; this.msRects(); this.msChips(); },
  msAbout(c) { return `${MODELS[c.model].name} in ${c.fil.name}, live from ${c.mk[1]}`; },
  msAll() { const S = this.ms; if (!S) return; S.f = -1; $('msf').hidden = true; this.msRects(); this.msChips(); },
  msReport(i = this.ms?.f) {
    const S = this.ms, c = S?.cams[i], m = this.msS(); if (!c) return; if (S.cd > 0) return this.toast('Give them a moment to check the last one.', 2.5); S.cd = 9; const nm = c.mk[0];
    if (c.st === 'spag') { this.msMe(`${nm} STOP THE PRINT, it is spaghetti!`); const quick = c.sp < FAST; this.msFix(c); m.saved++; this.snd.play('set'); this.msLater(() => { this.msSay(nm, pick(THANKS)); this.msGain(quick ? 2 : 1, quick ? 10 : 6); }, 1); this.msLater(() => this.msSay(someone(), pick(['good eyes!', 'what a save', 'we need you on every shift', 'I was JUST about to say that'])), 2.4); }
    else { this.msMe(`${nm} is that spaghetti?`); this.snd.play('bad'); this.msLater(() => this.msSay(nm, c.st === 'clean' ? 'already on it, scraping the plate now' : TREES[c.model] ? 'those are tree supports. ugly on purpose!' : pick(FINE)), 1.1); if (c.st !== 'clean' && m.fans) { m.fans = max(0, m.fans - 2); this.msHead(); } }
  },
  msFix(c) { c.st = 'clean'; c.t = 0; c.sp = 0; this.ms.bad = 24 + random() * 22; this.ms.gl.unload(c); },
  msNew(c) { const S = this.ms, used = S.cams.map(q => q.model); c.model = pick(ON.filter(m => !used.includes(m))); c.fil = pick(FILAMENTS); c.prog = .01; c.dur = 170 + random() * 120; c.st = 'print'; c.tip = 0; c.n = null; S.gl.unload(c); this.msChips(); if (S.f === c.i) { const p = $('msf').querySelector('p'); if (p) p.textContent = this.msAbout(c); } this.msSay(c.mk[0], `starting a ${MODELS[c.model].name}, ${c.fil.name} this time`); },
  // ---- chat
  msLine() { const S = this.ms, r = random(), c = pick(S.cams), n = MODELS[c.model].name, k = c.mk[0]; if (c.st === 'print' && r < .3) { const [w, t] = pick([[someone(), `that ${n} is coming out lovely, ${k}`], [someone(), `${k} what speed is that?`], [k, `${round(c.prog * 100)}% on the ${n}`], [someone(), `is that ${c.fil.name}? I need it`], [k, pick(MINE)]]); this.msSay(w, t); } else if (r < .7) { const q = speak(IDLE); this.msSay(someone(), q[1]); } else { const q = speak(SAY.idle); this.msSay(q[0] || someone(), q[1]); } },
  msChips() {
    const S = this.ms, c = S.f >= 0 ? S.cams[S.f] : pick(S.cams), k = c.mk[0], n = MODELS[c.model].name; S.chips = [S.hi ? pick([['Who is still awake?', 'any'], ['Loving the vibe in here', 'any'], ['Back to my own printer soon', 'any']]) : ['Hello everyone!', 'hi'], pick([[`That ${n} looks great, ${k}`, 'nice', c.i], [`${k}, how is it going?`, 'how', c.i]]), pick([[`What filament is that, ${k}?`, 'fil', c.i], [`How long left, ${k}?`, 'left', c.i]])];
    $('mst').innerHTML = S.chips.map((q, i) => `<button data-a="mssay" data-v="${i}">${esc(q[0])}</button>`).join('');
  },
  msSend(i) { const q = this.ms?.chips[i]; if (!q) return; this.msMe(q[0]); this.msTalk(q[1], q[2]); this.msChips(); },
  // whatever is typed stays in this page; a few words get a proper answer
  msType(t) {
    const S = this.ms, l = t.toLowerCase(), c = S.cams.find(q => q.mk[0].split('_').some(w => w.length > 3 && l.includes(w)) || l.includes(MODELS[q.model].name.toLowerCase())) || (S.f >= 0 ? S.cams[S.f] : null);
    if (/spag|birds? ?nest|came loose|detach|stop the print|failing|tangled/.test(l)) { if (c) return this.msReport(c.i); this.msMe(t); return this.msLater(() => this.msSay(someone(), 'where?? which camera?'), 1); }
    this.msMe(t); this.msTalk(/\b(hi|hello|hey|morning|evening|yo|hiya)\b/.test(l) ? 'hi' : /filament|colou?r|material|pla\b|petg/.test(l) && c ? 'fil' : /how long|time left|when/.test(l) && c ? 'left' : /nice|great|love|good|cool|beautiful|lovely|awesome/.test(l) && c ? 'nice' : l.includes('?') && c ? 'how' : 'any', c?.i);
  },
  msTalk(k, i) {
    const S = this.ms, c = S.cams[i], nm = c?.mk[0], me = this.save.name || 'friend'; let who = nm || someone(), t;
    if (k === 'hi') { who = someone(); t = pick([`hey ${me}!`, `welcome in ${me}`, `${me}! pull up a chair`]); this.msLater(() => this.msSay(pick(S.cams).mk[0], `hi ${me}, good to see you`), 2.2); }
    else if (k === 'fil') t = `${c.fil.name}. ${pick(['I bought four', 'it was on sale', 'it looks better in person', 'dried it overnight, too'])}`;
    else if (k === 'left') t = c.st === 'spag' ? 'should be nearly there... why does it look like that' : `about ${max(2, round((1 - c.prog) * 55))} minutes, if nothing goes wrong`;
    else if (k === 'nice') t = pick(['thank you!! first try, too', 'aw, thanks. do not look at the back', 'you should have seen the last one']);
    else if (k === 'how') t = c.st === 'spag' ? 'great! I think! I have not looked for a bit' : pick(['so far so good, touching all the wood', 'one tiny wobble at the start, fine now', 'ask me again at 90%']);
    else { who = someone(); t = pick(['ha, same', 'honestly yes', 'this is why I come here', `${me} gets it`, 'put that on a mug', 'can confirm']); }
    this.msLater(() => this.msSay(who, t), 1 + random()); if (k === 'hi' && !S.hi) { S.hi = 1; this.msLater(() => this.msGain(1, 3), 1.4); } else if (S.t > (S.ct || 0)) { S.ct = S.t + 12; this.msGain(0, 1); }
  },
  msAsk() { const S = this.ms, A = ASK.filter(q => !(this.msA ||= []).includes(q)); S.ask = pick(A.length ? A : ASK); this.msA.push(S.ask); if (this.msA.length > 12) this.msA.shift(); S.left = 22; S.who = random() < .4 ? pick(S.cams).mk[0] : someone(); const o = [0, 1, 2].sort(() => random() - .5); $('msq').innerHTML = `<p><b>${esc(S.who)}</b> ${esc(S.ask.q)}</p>${o.map(i => `<button data-a="msans" data-v="${i}">${esc(S.ask.a[i])}</button>`).join('')}`; $('msg').scrollTop = 1e6; },
  msAns(i) { const S = this.ms, A = S?.ask; if (!A) return; const ok = i === 0, w = S.who; this.msSay(w, A.q); this.msMe(A.a[i]); this.msDone(); this.snd.play(ok ? 'set' : 'bad'); this.msLater(() => { this.msSay(ok ? w : someone(), ok ? pick(['that was it, thank you!', 'you are a legend', 'trying it now. it WORKED']) : `not quite. ${A.a[0].toLowerCase()}`); }, 1); this.msLater(() => { this.msSay(someone(), A.y); if (ok) this.msGain(1, 4); else this.msGain(0, 1); }, 2.2); },
  msDone() { const S = this.ms; S.ask = null; S.pq = 16 + random() * 12; $('msq').innerHTML = ''; },
  // ---- time
  msTick(dt) {
    const S = this.ms; if (!S) return; S.t += dt; S.cd -= dt; S.v = clamp(S.v + (random() - .497) * dt * 14, 120, 640);
    if ((S.next -= dt) < 0) { S.next = 2 + random() * 3; const b = S.cams.find(c => c.st === 'spag' && c.sp > 14); b && random() < .45 ? this.msSay(someone(), pick(HINT)) : this.msLine(); }
    if (!S.ask && (S.pq -= dt) < 0) this.msAsk(); else if (S.ask && (S.left -= dt) < 0) { this.msSay(S.who, S.ask.q); this.msSay(someone(), `${S.who} ${S.ask.a[0].toLowerCase()}`); this.msDone(); }
    if (!S.cams.some(c => c.st === 'spag') && (S.bad -= dt) < 0) { const A = S.cams.filter(c => c.st === 'print' && c.prog > .14 && c.prog < .8); if (A.length) { const c = pick(A); c.st = 'spag'; c.sp = 0; c.hf = max(3, c.prog * c.H); } else S.bad = 5; }
    for (const c of S.cams) {
      if (c.st === 'print') { if ((c.prog += dt / c.dur) >= 1) { c.prog = 1; c.st = 'done'; c.t = 0; this.msSay(c.mk[0], `the ${MODELS[c.model].name} is DONE. look at it!`); } }
      else if (c.st === 'spag') { c.sp += dt; c.prog = min(.95, c.prog + dt / c.dur); c.tip = min(1, c.sp / 5); if (c.sp > 48) { this.msSay('grandma_extrudes', `${c.mk[0]} dear, your print has come loose`); this.msLater(() => this.msSay(c.mk[0], 'oh no. how long has it been like that??'), 1.2); this.msFix(c); } }
      else if ((c.t += dt) > (c.st === 'done' ? 14 : 8)) this.msNew(c);
    }
    if ((S.rt -= dt) < 0) { S.rt = .5; this.msHead(); this.msRects(); const st = c => c.st === 'clean' ? 'Cleaning up' : c.st === 'done' ? 'Finished' : `${MODELS[c.model].name}, ${round(c.prog * 100)}%`; document.querySelectorAll('.msc').forEach((e, i) => { const t = st(S.cams[i]), q = e.lastElementChild; if (q.textContent !== t) q.textContent = t; }); if (S.f >= 0) $('msf').querySelector('.msp span').textContent = st(S.cams[S.f]); }
  },
  // one camera is drawn per frame, so the wall looks like webcams and costs less than the workshop
  msDraw() {
    const S = this.ms, low = this.q.name === 'low', k = min(devicePixelRatio || 1, low ? 1.25 : 2), fit = (q, m) => { const s = min(k, m / max(q.w, q.h, 1)); return [max(16, round(q.w * s)), max(16, round(q.h * s))]; }; if (!S.rects.length) return; this.st.r.info.reset();
    const i = S.f >= 0 ? S.f : S.turn = (S.turn + 1) % S.cams.length, c = S.cams[i], q = S.f >= 0 ? S.fr : S.rects[i]; if (q?.w > 4 && (S.f < 0 || !low || (S.odd = !S.odd))) { S.gl.shoot(c, clamp(S.t - (c.lt ?? S.t), 0, .4), fit(q, S.f >= 0 ? low ? 640 : 1100 : low ? 360 : 560)); c.lt = S.t; }
    S.gl.paint(S.f >= 0 ? [[c, S.fr]] : S.cams.map((o, j) => [o, S.rects[j]]), S.t);
  },
};
