// Rendering core: soft shadows, material patches, baked ambient occlusion,
// and the camera pipeline (HDR + MSAA, bloom, depth of field, tone mapping).
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';

export const SH = { near: 260, far: 2400 };
export const frameU = { uFrame: { value: 0 } };
// patterns of the special build plates, used by the plate and by the bottom of what was printed on it. p in mm, v towards the eye
export const PLATEGL = `
float cfWeave(vec2 p, vec3 v){ vec2 q=p/1.7, c=floor(q), f=fract(q); float over=step(mod(c.x-c.y,4.),1.5); float w=max(length(fwidth(q)),1e-4), fade=1.-smoothstep(.35,1.1,w);
  float a=mix(sin(3.1416*f.y),sin(3.1416*f.x),over); float lit=over>.5?.30+.70*pow(abs(v.x)*.5+.5,2.):.95-.70*pow(abs(v.x)*.5+.5,2.); float th=.92+.08*sin((over>.5?f.x:f.y)*31.); return mix(.52,(.35+.65*a)*lit*th*1.35,fade); }
vec3 holoCol(vec2 p, vec3 v){ vec2 q=p/17.; q.x+=.5*mod(floor(q.y),2.); vec2 c=floor(q), f=fract(q)-.5; float h=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453); float r=length(f), a=atan(f.y,f.x), w=length(fwidth(p/17.)), fade=1.-smoothstep(.25,.8,w);
  float t=dot(v.xy,vec2(1.7,2.3))+p.x*.0065-p.y*.0045+(h*.16+r*.75)*fade; vec3 col=.5+.5*cos(6.2832*(t+vec3(0.,.33,.67))); col=mix(vec3(dot(col,vec3(.333))),col,.78);
  float ray=pow(abs(cos(a*4.+v.x*3.+h*.6)),5.)*smoothstep(.5,.12,r); return col*mix(.62,.38+.95*ray+.22*smoothstep(.05,.0,abs(r-.40)),fade); }`;

// --- contact hardening shadows (PCSS) replacing the stock lookup ------------
export function installShadows(taps, block) {
  const key = 'shadowmap_pars_fragment', src = THREE.ShaderChunk[key];
  const a = src.lastIndexOf('float getShadow('), end = src.indexOf('#endif', src.indexOf('return mix( 1.0, shadow, shadowIntensity )', a));
  if (a < 0 || end < 0) { console.warn('shadow chunk changed'); return; }
  const pcss = `
  float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
  vec2 vog(int i,int n,float f){ float r=sqrt((float(i)+.5)/float(n)); float t=float(i)*2.399963+f; return vec2(cos(t),sin(t))*r; }
  float linZ(float z){ return ${(SH.near * SH.far).toFixed(1)}/(${SH.far.toFixed(1)}-z*${(SH.far - SH.near).toFixed(1)}); }
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 sc ) {
    sc.xyz/=sc.w; if(sc.x<0.||sc.x>1.||sc.y<0.||sc.y>1.||sc.z>1.) return 1.;
    float zr=linZ(sc.z); float phi=ign(gl_FragCoord.xy+vec2(SHADOW_JIT*5.588,SHADOW_JIT*3.17))*6.2831853; float b=0.,c=0.; float bias=1.1;
    float sr=clamp(shadowRadius/zr*.42,2.5/shadowMapSize.x,.045);
    for(int i=0;i<${block};i++){ float d=linZ(textureLod(shadowMap,sc.xy+vog(i,${block},phi)*sr,0.).r); if(d<zr-bias-1.2-sr*zr*.5){ b+=d; c+=1.; } }
    if(c<.5) return 1.;
    b/=c; float pr=clamp(shadowRadius*(zr-b)/(b*zr),1.35/shadowMapSize.x,.05); float s=0.;
    float bb=bias+pr*zr*.9;
    for(int i=0;i<${taps};i++){ float d=linZ(textureLod(shadowMap,sc.xy+vog(i,${taps},phi)*pr,0.).r); s+=clamp((d-zr+bb)*1.1+.5,0.,1.); }
    return mix(1.,s/${taps}.,shadowIntensity);
  }
  `;
  THREE.ShaderChunk[key] = src.slice(0, a) + pcss + src.slice(end);
  THREE.ShaderChunk.common = 'uniform float uFrame;\n#define SHADOW_JIT uFrame\n' + THREE.ShaderChunk.common;
  // every lit material receives the frame counter used by photo mode
  for (const k of ['standard', 'physical', 'lambert', 'phong', 'basic', 'depth']) if (THREE.ShaderLib[k]) THREE.ShaderLib[k].uniforms.uFrame = frameU.uFrame;
}

// --- shared material: baked AO per vertex, optional texture in mm, layer lines, grain
const NZ = `float hh3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh3(i),hh3(i+vec3(1,0,0)),f.x),mix(hh3(i+vec3(0,1,0)),hh3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh3(i+vec3(0,0,1)),hh3(i+vec3(1,0,1)),f.x),mix(hh3(i+vec3(0,1,1)),hh3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
export function material(o) {
  const phys = o.clearcoat || o.sheen || o.transmission;
  const { grain, grainScale, layers, brushed, thread, gammaMap, normalStrength, smudge, ...rest } = o;
  const m = new (phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(rest);
  if (normalStrength) m.normalScale.set(normalStrength, normalStrength);
  m.onBeforeCompile = s => {
    s.uniforms.uFrame = frameU.uFrame; if (m.userData.uniforms) Object.assign(s.uniforms, m.userData.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float ao; varying float vAO; varying vec3 vObj; varying vec3 vObN;' + (m.userData.vpars || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAO = ao; vObj = position; vObN = normal;' + (m.userData.vmain || ''));
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAO; varying vec3 vObj; varying vec3 vObN;\n' + NZ + (m.userData.fpars || ''));
    if (gammaMap) f = f.replace('#include <map_fragment>', 'vec4 tx = texture2D(map, vMapUv); diffuseColor.rgb *= pow(tx.rgb, vec3(2.2));').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(tx.a * roughness, .05, 1.);');
    let n = '#include <normal_fragment_maps>\n float opx = length(fwidth(vObj));';
    if (grain) n += `{ float g=${(grainScale || 0.8).toFixed(3)}; float fd=1.-smoothstep(.35,1.1,opx/g); if(fd>0.){ vec3 q=vObj/g; float e=.35; float a=n3(q); vec3 gr=vec3(n3(q+vec3(e,0,0))-a,n3(q+vec3(0,e,0))-a,n3(q+vec3(0,0,e))-a); normal=normalize(normal-normalMatrixF*gr*${grain.toFixed(3)}*fd); } }`;
    if (layers) n += `{ float g=${layers.toFixed(3)}; float fd=1.-smoothstep(.22,.85,opx/g); float side=1.-abs(vObN.y); normal=normalize(normal+normalMatrixF*vec3(0.,1.,0.)*sin(vObj.y/g*6.2831853)*.42*fd*side); float ln=floor(vObj.y/g); roughnessFactor=clamp(roughnessFactor+(hh3(vec3(ln,3.,1.))-.5)*.10,.1,1.); diffuseColor.rgb*=1.-.22*fd*side*pow(.5+.5*cos(vObj.y/g*6.2831853),3.); }`;
    if (smudge) n += `roughnessFactor=clamp(roughnessFactor+(n3(vObj*.035)*.6+n3(vObj*.11)*.4-.45)*${smudge.toFixed(3)},.04,1.);`;
    f = f.replace('#include <normal_fragment_maps>', n).replace('#include <common>', '#include <common>\nuniform mat3 normalMatrixF;');
    f = f.replace('#include <aomap_fragment>', `float A = clamp(vAO,0.,1.); reflectedLight.indirectDiffuse *= A; reflectedLight.indirectSpecular *= mix(1., A, mix(.85,.5,metalnessFactor)); reflectedLight.directDiffuse *= mix(1., A, .22);` + (m.userData.fend || ''));
    if (m.userData.fcol) f = f.replace('#include <color_fragment>', '#include <color_fragment>\n' + m.userData.fcol);
    s.fragmentShader = f; s.uniforms.normalMatrixF = { value: new THREE.Matrix3() }; m.userData.nm = s.uniforms.normalMatrixF;
  };
  m.customProgramCacheKey = () => JSON.stringify([grain, grainScale, layers, gammaMap, smudge, m.userData.key, !!m.vertexColors]);
  return m;
}
// object->view normal matrix for the fragment stage
const MV = new THREE.Matrix4();
export function hookNormalMatrix(mesh) { mesh.onBeforeRender = (r, s, c, g, mat) => { const u = mat.userData.nm; if (u) { u.value.getNormalMatrix(MV.multiplyMatrices(c.matrixWorldInverse, mesh.matrixWorld)); mat.uniformsNeedUpdate = true; } }; }

// --- geometry collector ------------------------------------------------------
// Let go of a shape that borrows its points from a print that is still in use. The borrowed points stay.
export function letGo(g) { g.index = null; for (const k of Object.keys(g.attributes)) g.deleteAttribute(k); g.dispose(); }

export class Kit {
  constructor() { this.g = {}; }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k in g.attributes) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); g.clearGroups();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    const m = x instanceof THREE.Matrix4 ? x : new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m); (this.g[mat] ||= []).push(g); return this;
  }
  build(M, parent, opt = {}) {
    const out = {};
    for (const k in this.g) {
      const g = mergeGeometries(this.g[k]); g.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1));
      if (!M[k]) throw new Error('no material ' + k);
      const m = new THREE.Mesh(g, M[k]); m.castShadow = opt.cast !== false; m.receiveShadow = true; m.name = k; hookNormalMatrix(m); parent.add(m); out[k] = m;
    }
    this.g = {}; return out;
  }
}

// --- vertex AO baked on the GPU: many shadow views of the sky dome -----------
export function bakeAO(renderer, scene, meshes, opt = {}) {
  const N = opt.dirs || 160, size = 1024, R = opt.radius || 620, C = opt.center || new THREE.Vector3(0, 170, 0);
  let nv = 0; for (const m of meshes) nv += m.geometry.attributes.position.count;
  const W = 1024, H = Math.ceil(nv / W); const P = new Float32Array(W * H * 4), Nn = new Float32Array(W * H * 4);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(); let q = 0;
  for (const m of meshes) { m.updateWorldMatrix(true, false); nm.getNormalMatrix(m.matrixWorld); const p = m.geometry.attributes.position, n = m.geometry.attributes.normal; for (let i = 0; i < p.count; i++, q += 4) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); P[q] = v.x; P[q + 1] = v.y; P[q + 2] = v.z; v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); Nn[q] = v.x; Nn[q + 1] = v.y; Nn[q + 2] = v.z; } }
  const tex = a => { const t = new THREE.DataTexture(a, W, H, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
  const tp = tex(P), tn = tex(Nn);
  const dep = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const acc = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
  const cam = new THREE.OrthographicCamera(-R, R, R, -R, 1, R * 4), om = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, uniforms: { P: { value: tp }, N: { value: tn }, D: { value: dep.depthTexture }, M: { value: new THREE.Matrix4() }, L: { value: new THREE.Vector3() }, w: { value: 1 }, uFrame: { value: 0 } }, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D P,N,D; uniform mat4 M; uniform vec3 L; uniform float w; void main(){ ivec2 i=ivec2(gl_FragCoord.xy); vec3 p=texelFetch(P,i,0).xyz,n=texelFetch(N,i,0).xyz; float c=max(0.,dot(n,L))*w; vec4 q=M*vec4(p+n*1.6+L*1.2,1.); q.xyz=q.xyz*.5+.5; float v=1.; if(all(greaterThan(q.xy,vec2(0.)))&&all(lessThan(q.xy,vec2(1.)))) v=step(q.z-.0006,texture2D(D,q.xy).r); gl_FragColor=vec4(c*v,c,0.,0.); }' });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
  const old = renderer.getRenderTarget(), ac = renderer.autoClear, sm = renderer.shadowMap.autoUpdate, bg = scene.background; renderer.shadowMap.autoUpdate = false; scene.background = null;
  renderer.setRenderTarget(acc); renderer.setClearColor(0, 0); renderer.clear(); scene.overrideMaterial = om;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + .5) / N * 1.55, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.399963;
    const L = mat.uniforms.L.value.set(Math.cos(a) * r, y, Math.sin(a) * r);
    // brighter from above and from the front left, dim bounce from below
    mat.uniforms.w.value = (y > 0 ? 0.45 + 0.9 * y : 0.22) * (1 + 0.35 * (-L.x * 0.5 + L.z * 0.6)) * 4 / N;
    cam.position.copy(C).addScaledVector(L, R * 2); cam.up.set(Math.abs(y) > .95 ? 1 : 0, Math.abs(y) > .95 ? 0 : 1, 0); cam.lookAt(C); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    renderer.setRenderTarget(dep); renderer.clear(); renderer.render(scene, cam);
    mat.uniforms.M.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    scene.overrideMaterial = null; renderer.autoClear = false; renderer.setRenderTarget(acc); renderer.render(quad, qc); renderer.autoClear = ac; scene.overrideMaterial = om;
  }
  scene.overrideMaterial = null; scene.background = bg; renderer.shadowMap.autoUpdate = sm;
  const out = new Uint16Array(W * H * 4); renderer.readRenderTargetPixels(acc, 0, 0, W, H, out); renderer.setRenderTarget(old);
  q = 0; const hf = THREE.DataUtils.fromHalfFloat;
  // Some browsers scramble or blank what a page reads back, to stop tracking. Then use plain even light instead of noise.
  let bad = 0, seen = 0; for (let i = 0; i < nv; i += 7, seen++) { const a = hf(out[i * 4]), b = hf(out[i * 4 + 1]); if (!(b > 1e-3 && b < 16 && a >= 0 && a <= b * 1.02)) bad++; } const plain = bad > seen * .2; if (plain) console.warn('Light bake could not be read back');
  for (const m of meshes) { const a = m.geometry.attributes.ao; for (let i = 0; i < a.count; i++, q += 4) { const s = hf(out[q]) / Math.max(1e-4, hf(out[q + 1])); a.array[i] = plain ? .72 : 0.06 + 0.94 * Math.min(1, s || 0); } a.needsUpdate = true; }
  for (const t of [tp, tn, dep, acc, mat, om, quad.geometry]) t.dispose();
}

// --- camera pipeline ----------------------------------------------------------
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
export class Pipeline {
  constructor(renderer, q) {
    this.r = renderer; this.q = q; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.focus = 500; this.aperture = 0; this.exposure = 1; this.fade = 1; this.warm = 0;
    const mk = (u, fs) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + fs, depthTest: false, depthWrite: false });
    this.mDown = mk({ T: null, px: new THREE.Vector2(), first: 0 }, `uniform sampler2D T; uniform vec2 px; uniform float first; vec3 s(vec2 o){ vec3 c=min(texture2D(T,vUv+o*px).rgb,vec3(60.)); if(first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.1,3.2,l)/(1.+l*.12); } return c; }
      void main(){ vec3 c=s(vec2(0))*.25; c+=(s(vec2(-1,-1))+s(vec2(1,-1))+s(vec2(-1,1))+s(vec2(1,1)))*.125; c+=(s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,2))+s(vec2(0,-2)))*.0625; gl_FragColor=vec4(c,1.); }`);
    this.mUp = mk({ T: null, B: null, px: new THREE.Vector2(), k: 0.6 }, `uniform sampler2D T,B; uniform vec2 px; uniform float k; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ float w=(2.-abs(float(x)))*(2.-abs(float(y)))/16.; c+=texture2D(T,vUv+vec2(x,y)*px).rgb*w; } gl_FragColor=vec4(texture2D(B,vUv).rgb+c*k,1.); }`);
    // half resolution color + signed circle of confusion
    this.mCoc = mk({ T: null, D: null, nf: new THREE.Vector2(), foc: 500, ap: 0, px: new THREE.Vector2(), H: 500 }, `uniform sampler2D T,D; uniform vec2 nf,px; uniform float foc,ap,H; float lz(vec2 u){ float z=texture2D(D,u).r; return nf.x*nf.y/(nf.y-z*(nf.y-nf.x)); }
      void main(){ vec3 c=vec3(0.); float w=0.; float cz=1e9; for(int i=0;i<4;i++){ vec2 u=vUv+(vec2(i&1,i>>1)-.5)*px; vec3 s=min(texture2D(T,u).rgb,vec3(24.)); float k=1./(1.+max(s.r,max(s.g,s.b))); c+=s*k; w+=k; cz=min(cz,lz(u)); } float coc=clamp(ap*(cz-foc)/cz,-1.,1.); gl_FragColor=vec4(c/w,coc); }`);
    this.mDof = mk({ T: null, px: new THREE.Vector2(), R: 14, jit: 0 }, `uniform sampler2D T; uniform vec2 px; uniform float R,jit; void main(){ vec4 c=texture2D(T,vUv); vec3 a=c.rgb; float wa=1.; float cc=c.a; float n=fract(52.98*fract(dot(gl_FragCoord.xy+jit,vec2(.0671,.00584))))*6.283; float fg=0.;
      for(int i=0;i<${q.dof};i++){ float r=sqrt((float(i)+.5)/${q.dof}.); float t=float(i)*2.39996+n; vec2 o=vec2(cos(t),sin(t))*r; vec4 s=texture2D(T,vUv+o*px*R); float reach=abs(s.a); if(s.a>cc+.02) reach=min(reach,max(abs(cc),0.)); float w=smoothstep(r-.18,r+.02,reach); a+=s.rgb*w; wa+=w; if(s.a<0.) fg+=w; } gl_FragColor=vec4(a/wa, max(abs(cc), min(1.,fg/${q.dof}.*2.2))); }`);
    this.mOut = mk({ T: null, B: null, F: null, uE: 1, uFade: 1, uT: 0, uDof: 0, uRes: new THREE.Vector2(), uBloom: .055, uSharp: .28 }, `uniform sampler2D T,B,F; uniform float uE,uFade,uT,uDof,uBloom,uSharp; uniform vec2 uRes;
      vec3 agx(vec3 v){ mat3 m=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104); v=m*max(v,1e-6); v=clamp(log2(v),-12.47393,4.026069); v=(v+12.47393)/16.5; vec3 x2=v*v,x4=x2*x2; v=15.5*x4*x2-40.14*x4*v+31.96*x4-6.868*x2*v+.4298*x2+.1191*v-.00232;
        float l=dot(v,vec3(.2126,.7152,.0722)); v=l+1.20*(pow(max(v,0.),vec3(1.16))-l*pow(max(l,.0001),.16)); v=max(v,0.); mat3 i=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return clamp(i*v,0.,1.); }
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 c=texture2D(T,vUv).rgb; vec2 e=1./uRes; vec3 nb=min(texture2D(T,vUv+vec2(e.x,0)).rgb,vec3(8.))+min(texture2D(T,vUv-vec2(e.x,0)).rgb,vec3(8.))+min(texture2D(T,vUv+vec2(0,e.y)).rgb,vec3(8.))+min(texture2D(T,vUv-vec2(0,e.y)).rgb,vec3(8.)); vec3 cc=min(c,vec3(8.)); float lm=max(cc.g,.02); c=max(c+clamp((cc-nb*.25),-lm*.35,lm*.35)*uSharp,0.);
        if(uDof>.5){ vec4 f=texture2D(F,vUv); c=mix(c,f.rgb,smoothstep(.055,.17,f.a)); }
        c+=texture2D(B,vUv).rgb*uBloom; vec2 q=(vUv-.5)*vec2(min(1.25,uRes.x/uRes.y),1.); c*=1.-.38*smoothstep(.25,1.05,length(q)*1.35); c=agx(c*uE*uFade); c+=(h(vUv*uRes+uT)-.5)*.010; gl_FragColor=vec4(c,1.); }`);
    this.mAcc = mk({ T: null, k: 1 }, 'uniform sampler2D T; uniform float k; void main(){ gl_FragColor=vec4(min(texture2D(T,vUv).rgb,vec3(80.))*k,k); }');
    this.mAcc.blending = THREE.CustomBlending; this.mAcc.blendSrc = THREE.OneFactor; this.mAcc.blendDst = THREE.OneFactor;
    this.mNorm = mk({ T: null }, 'uniform sampler2D T; void main(){ vec4 c=texture2D(T,vUv); gl_FragColor=vec4(c.rgb/max(c.a,1e-4),1.); }');
  }
  size(w, h) {
    if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.free();
    const f = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(w, h, { ...f, samples: this.q.msaa, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    const hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1);
    this.half = new THREE.WebGLRenderTarget(hw, hh, { ...f, depthBuffer: false }); this.half2 = new THREE.WebGLRenderTarget(hw, hh, { ...f, depthBuffer: false });
    this.mips = []; this.ups = []; let a = hw, b = hh; for (let i = 0; i < 6 && b > 8; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.mips.push(new THREE.WebGLRenderTarget(a, b, { ...f, depthBuffer: false })); this.ups.push(new THREE.WebGLRenderTarget(a, b, { ...f, depthBuffer: false })); }
    this.acc = null;
  }
  free() { for (const t of [this.main, this.half, this.half2, this.acc, this.nrm, ...(this.mips || []), ...(this.ups || [])]) t?.dispose(); this.acc = this.nrm = null; }
  pass(m, t) { this.quad.material = m; this.r.setRenderTarget(t); this.r.render(this.quad, this.cam); }
  render(scene, camera, t = 0) {
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, camera); this.post(this.main.texture, camera, t, this.aperture > 0.01, null);
  }
  post(src, camera, t, dof, target) {
    const u = this.mDown.uniforms; let s = src, w = this.w, h = this.h;
    this.mips.forEach((m, i) => { u.T.value = s; u.px.value.set(1 / w, 1 / h).multiplyScalar(i ? 1 : 2); u.first.value = i ? 0 : 1; this.pass(this.mDown, m); s = m.texture; w = m.width; h = m.height; });
    const p = this.mUp.uniforms; let up = this.mips[this.mips.length - 1].texture;
    for (let i = this.mips.length - 2; i >= 0; i--) { p.T.value = up; p.B.value = this.mips[i].texture; p.px.value.set(1 / this.mips[i + 1].width, 1 / this.mips[i + 1].height); p.k.value = 0.85; this.pass(this.mUp, this.ups[i]); up = this.ups[i].texture; }
    if (dof) {
      const c = this.mCoc.uniforms; c.T.value = src; c.D.value = this.main.depthTexture; c.nf.value.set(camera.near, camera.far); c.foc.value = this.focus; c.ap.value = this.aperture; c.px.value.set(1 / this.w, 1 / this.h); this.pass(this.mCoc, this.half);
      const d = this.mDof.uniforms; d.T.value = this.half.texture; d.px.value.set(1 / this.half.width, 1 / this.half.height); d.R.value = this.half.height * 0.030; this.pass(this.mDof, this.half2);
    }
    const o = this.mOut.uniforms; o.T.value = src; o.B.value = up; o.F.value = this.half2.texture; o.uDof.value = dof ? 1 : 0; o.uE.value = this.exposure; o.uFade.value = this.fade; o.uT.value = (t * 7.13) % 10; o.uRes.value.set(this.w, this.h); this.pass(this.mOut, target);
  }
  // photo mode: accumulate jittered lens, light and pixel samples into one clean frame
  photo(scene, camera, i, n, lights, lens = 1.2) {
    const r = this.r; if (!this.acc) { const f = { type: THREE.HalfFloatType, depthBuffer: false }; this.acc = new THREE.WebGLRenderTarget(this.w, this.h, f); this.nrm = new THREE.WebGLRenderTarget(this.w, this.h, f); }
    if (i === 0) { r.setRenderTarget(this.acc); r.setClearColor(0, 0); r.clear(); }
    const hal = (k, b) => { let f = 1, x = 0; while (k > 0) { f /= b; x += f * (k % b); k = Math.floor(k / b); } return x; };
    const jx = hal(i + 1, 2) - .5, jy = hal(i + 1, 3) - .5, a = 2 * Math.PI * hal(i + 1, 5), q = Math.sqrt(hal(i + 1, 7)) * lens;
    frameU.uFrame.value = i % 64;
    camera.updateMatrixWorld(); const pm = camera.projectionMatrix.clone(), mw = camera.matrixWorld.clone(), mi = camera.matrixWorldInverse.clone(), f = this.focus, lx = Math.cos(a) * q, ly = Math.sin(a) * q;
    const e = camera.projectionMatrix.elements; e[8] += lx / f * e[0] * -1 + jx * 2 / this.w; e[9] += ly / f * e[5] * -1 + jy * 2 / this.h;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const au = camera.matrixAutoUpdate, wa = camera.matrixWorldAutoUpdate; camera.matrixAutoUpdate = false; camera.matrixWorldAutoUpdate = false; camera.matrixWorld.multiply(new THREE.Matrix4().makeTranslation(lx, ly, 0)); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    r.setRenderTarget(this.main); const sa = r.shadowMap.autoUpdate; if (i) r.shadowMap.autoUpdate = false; r.render(scene, camera); r.shadowMap.autoUpdate = sa; this.mAcc.uniforms.T.value = this.main.texture; this.mAcc.uniforms.k.value = 1 / n; const ac = r.autoClear; r.autoClear = false; this.pass(this.mAcc, this.acc); r.autoClear = ac;
    camera.projectionMatrix.copy(pm); camera.projectionMatrixInverse.copy(pm).invert(); camera.matrixWorld.copy(mw); camera.matrixWorldInverse.copy(mi); camera.matrixAutoUpdate = au; camera.matrixWorldAutoUpdate = wa; frameU.uFrame.value = 0;
    this.mNorm.uniforms.T.value = this.acc.texture; this.pass(this.mNorm, this.nrm); this.post(this.nrm.texture, camera, 0, false, null);
  }
}
