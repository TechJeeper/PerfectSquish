// Procedural surfaces, painted on the GPU once at load.
import * as THREE from 'three';

const NOISE = `
precision highp float; varying vec2 vUv;
float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
`;
// Each surface gives colour (rgb), roughness and height at a point in mm.
const SURF = {
  wood: `void surf(vec2 p,out vec3 c,out float r,out float h){
    float w=62.; float row=floor(p.y/w); float ro=h21(vec2(row,3.1)); float len=420.+ro*260.; float u=p.x+ro*900.; float col=floor(u/len);
    float id=h21(vec2(row,col)); vec2 q=vec2(u,p.y)+id*vec2(731.,377.);
    float bend=(fbm(vec2(q.x*.0035,q.y*.016))-.5)*46.; float g=(q.y+bend)*(.11+.09*id)+id*20.;
    float ring=fbm(vec2(q.x*.0016,g*1.0)); float line=pow(abs(sin(g*3.14159*.55+ring*4.)),2.2);
    float fine=fbm(vec2(q.x*.02,q.y*1.25+bend*1.2)); float pore=smoothstep(.70,.86,vn(vec2(q.x*.055,q.y*3.1+bend*2.6)))*smoothstep(.25,.75,line+.2);
    vec3 a=vec3(.335,.185,.088),b=vec3(.545,.345,.180); float tone=h21(vec2(col*7.+1.,row*3.+2.));
    c=mix(b,a,line*.42+fine*.38); c*=.80+.36*tone; c=mix(c,c*vec3(1.05,.95,.86),h21(vec2(row,col+9.))); c*=1.-.42*pore; c*=.93+.14*fbm(q*.09);
    float ey=abs(fract(p.y/w)-.5)*w; float ex=abs(fract(u/len)-.5)*len; float gap=max(smoothstep(w*.5-.55,w*.5-.05,ey),smoothstep(len*.5-.6,len*.5-.1,ex)); c*=1.-.62*gap;
    float wear=fbm(p*.012+4.); r=.46+.10*fine+.14*pore+.10*(wear-.5); h=-pore*.5-gap*1.2+fine*.16-line*.06; }`,
  wall: `void surf(vec2 p,out vec3 c,out float r,out float h){ float n=fbm(p*.045)*.6+fbm(p*.16)*.4; float roll=fbm(p*vec2(.35,.30)); c=vec3(.205,.232,.232)*(.93+.10*fbm(p*.004)+.03*n); r=.86; h=roll*.75+n*.3; }`,
  peg: `void surf(vec2 p,out vec3 c,out float r,out float h){ vec2 g=(fract(p/25.4)-.5)*25.4; float d=length(g); float hole=smoothstep(3.05,2.75,d); float rim=smoothstep(3.9,3.0,d)-hole;
    float f=fbm(p*vec2(.9,.9)); c=vec3(.60,.585,.545)*(.95+.07*f)*(.97+.05*fbm(p*.01)); c*=1.-.10*rim; float lo=.5+.5*clamp(g.y/2.8,-1.,1.); c=mix(c,vec3(.012)+vec3(.05)*smoothstep(.55,1.,1.-lo),hole); r=mix(.52+.1*f,.95,hole); h=f*.10-rim*.35-hole*1.5; }`,
  mat: `void surf(vec2 p,out vec3 c,out float r,out float h){ vec2 a=abs(fract(p/10.+.5)-.5)*10.; float m=min(a.x,a.y); vec2 b=abs(fract(p/50.+.5)-.5)*50.; float M=min(b.x,b.y);
    float L=max(smoothstep(.28,.12,m)*.34,smoothstep(.42,.22,M)*.85); float cut=0.; for(int i=0;i<9;i++){ float t=h21(vec2(float(i),2.))*3.14; vec2 o=vec2(h21(vec2(float(i),5.))*420.-210.,h21(vec2(float(i),8.))*280.-140.); vec2 q=p-o; float s=abs(q.x*sin(t)-q.y*cos(t)); float l=abs(q.x*cos(t)+q.y*sin(t)); cut=max(cut,smoothstep(.22,.06,s)*smoothstep(46.,40.,l)); }
    float f=fbm(p*1.6); c=mix(vec3(.022,.050,.062),vec3(.42,.56,.56),L)*(.92+.16*f); c=mix(c,vec3(.10,.15,.16),cut*.6); r=.66+.12*f-L*.05; h=f*.30-cut*.8+L*.1; }`,
  pei: `void surf(vec2 p,out vec3 c,out float r,out float h){ vec2 q=p*3.4; vec2 i=floor(q); float m=9.,m2=9.; vec2 id; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); vec2 z=o+vec2(h21(i+o),h21(i+o+7.7))-fract(q); float d=dot(z,z); if(d<m){m2=m;m=d;id=i+o;}else m2=min(m2,d); }
    float g=h21(id+3.); float bump=smoothstep(.75,.0,sqrt(m)); c=mix(vec3(.052,.047,.040),vec3(.105,.088,.060),g*g)*(.8+.45*bump); c+=vec3(.20,.15,.07)*step(.965,g)*bump; r=.60-.12*g; h=bump*1.0*(.5+g); }`,
  cork: `void surf(vec2 p,out vec3 c,out float r,out float h){ float f=fbm(p*.6),g=fbm(p*1.7+9.); c=mix(vec3(.42,.26,.14),vec3(.60,.41,.24),smoothstep(.3,.7,f)); c*=mix(.45,1.,smoothstep(.28,.42,g)); r=.9; h=f*.6+g*.5; }`,
  brick: `void surf(vec2 p,out vec3 c,out float r,out float h){ float R=62.5,L=125.; vec2 q=p+250.; float row=floor(q.y/R); float x=mod(q.x+mod(row,2.)*L*.5,500.); float col=floor(x/L); vec2 f=vec2(mod(x,L),mod(q.y,R)); vec2 e=min(f,vec2(L,R)-f); float n=fbm(vec2(x,q.y)*.09+vec2(col,row)*7.); float d=min(e.x,e.y)-5.2+(n-.5)*3.; float b=smoothstep(0.,2.6,d); float id=h21(vec2(col,row+3.));
    c=mix(vec3(.40,.375,.33)*(.85+.25*n),mix(vec3(.30,.095,.060),vec3(.43,.165,.095),id)*(.72+.55*n),b); r=.92; h=b*2.2+n*.9; }`,
  boards: `void surf(vec2 p,out vec3 c,out float r,out float h){ float R=125.; vec2 q=p+250.; float row=floor(q.y/R); float x=mod(q.x+mod(row,2.)*250.+row*61.,500.); float y=mod(q.y,R); vec2 z=vec2(x,y)+row*vec2(311.,97.); float b=(fbm(vec2(z.x*.006,z.y*.03))-.5)*34.; float g=fbm(vec2(z.x*.010,(z.y+b)*.33)); float fine=fbm(vec2(z.x*.03,(z.y+b)*1.5)); float id=h21(vec2(row,9.));
    c=mix(vec3(.43,.255,.125),vec3(.235,.125,.058),smoothstep(.25,.75,g)*.8+fine*.2)*(.82+.34*id); float e=min(min(y,R-y),min(x,500.-x)); float gap=1.-smoothstep(.8,2.6,e); c*=1.-.8*gap; r=.6+.12*fine; h=fine*.35-gap*2.6; }`,
  cloth: `void surf(vec2 p,out vec3 c,out float r,out float h){ vec2 q=p*1.5; float w=sin(q.x*3.14)*sin(q.y*3.14); float f=fbm(p*2.5); c=vec3(.035,.13,.25)*(.72+.30*f+.18*w); r=.97; h=w*.5+f*.7; }`,
};
let quad, cam;
export function bake(renderer, name, wmm, hmm, W, H, bump = 1) {
  quad ||= new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); cam ||= new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const mk = (srgb) => { const t = new THREE.WebGLRenderTarget(W, H, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace }); t.texture.wrapS = t.texture.wrapT = THREE.RepeatWrapping; t.texture.anisotropy = 8; return t; };
  const run = (body, tgt) => { quad.material = new THREE.ShaderMaterial({ uniforms: { S: { value: new THREE.Vector2(wmm, hmm) } }, vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: NOISE + 'uniform vec2 S;' + SURF[name] + body }); const o = renderer.getRenderTarget(); renderer.setRenderTarget(tgt); renderer.render(quad, cam); renderer.setRenderTarget(o); quad.material.dispose(); };
  const a = mk(false), n = mk(false);
  // color is stored gamma-encoded so 8 bits are enough, and decoded in the material
  run('void main(){ vec3 c;float r,h; surf((vUv-.5)*S,c,r,h); gl_FragColor=vec4(pow(c,vec3(1./2.2)),r); }', a);
  run(`void main(){ vec3 c;float r,h,hx,hy; vec2 p=(vUv-.5)*S; vec2 e=S/vec2(${W}.,${H}.); surf(p,c,r,h); surf(p+vec2(e.x,0.),c,r,hx); surf(p+vec2(0.,e.y),c,r,hy); vec3 n=normalize(vec3((h-hx)/e.x*${bump.toFixed(2)}*.3,(h-hy)/e.y*${bump.toFixed(2)}*.3,1.)); gl_FragColor=vec4(n*.5+.5,1.); }`, n);
  return { map: a.texture, normalMap: n.texture };
}
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
