// Ground, cracked roads, river, and the ink-outline pass that ties the picture together.
import * as THREE from 'three';
import { riverDist, BASES, SWARM, DEPOTS, DRAGON, TITAN, CAMPS } from '/shared/map.js';
import { Kit, toon, NOISE, shared, rng } from './kit.js';

const EXT = 170;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const groundY = (x, z) => -1.05 * smooth(1.6, -3.2, riverDist(x, z));
export const WATER_Y = -0.4;

const LANE = [[98, -98], [43, -97], [-33, -97], [-88, -98], [-97, -90], [-98, -48], [-98, 20], [-98, 98]];
export const ROADS = [LANE, LANE.map(([x, z]) => [-x, -z]), [[98, -98], [69, -64], [29, -28], [-29, 28], [-69, 64], [-98, 98]]];
const SEGS = ROADS.flatMap((R) => R.slice(1).map((b, i) => [R[i], b]));
const roadDist = (x, z) => {
  let m = 1e9;
  for (const R of ROADS) for (let i = 0; i < R.length - 1; i++) {
    const [ax, az] = R[i], dx = R[i + 1][0] - ax, dz = R[i + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return m - 4.4;
};
const DUST = [...DEPOTS.map((p) => [...p, 6]), [SWARM.x, SWARM.z, 15], [DRAGON.x, DRAGON.z, 9], [TITAN.x, TITAN.z, 11], ...CAMPS.map(([, x, z]) => [x, z, 6])];

function dataTexture() {
  const N = 512, d = new Uint8Array(N * N * 4), enc = (v, k) => Math.max(0, Math.min(255, 127.5 + v / k * 127.5));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / N * 2 * EXT - EXT, z = (j + 0.5) / N * 2 * EXT - EXT, o = (j * N + i) * 4;
    let plaza = 1e9, dust = 1e9;
    for (const b of BASES) plaza = Math.min(plaza, Math.hypot(b.x - x, b.z - z) - (b.type === 'main' ? 17 : b.type === 'mid' ? 5.5 : b.type === 'farm' ? 8 : 13.5));
    for (const [a, b, r] of DUST) dust = Math.min(dust, Math.hypot(a - x, b - z) - r);
    d[o] = enc(roadDist(x, z), 10); d[o + 1] = enc(riverDist(x, z), 14); d[o + 2] = enc(plaza, 10); d[o + 3] = enc(dust, 14);
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function buildGround(scene) {
  const data = dataTexture();
  const g = new THREE.PlaneGeometry(EXT * 2, EXT * 2, 220, 220); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, groundY(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const m = toon({ vc: false, flat: true, ground: 1 }).clone();
  m.onBeforeCompile = (s) => {
    s.uniforms.uData = { value: data }; s.uniforms.uSeg = { value: SEGS.map(([a, b]) => new THREE.Vector4(a[0], a[1], b[0], b[1])) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWP; uniform sampler2D uData; uniform vec4 uSeg[${SEGS.length}]; ${NOISE}
      vec2 slab(vec2 p){ vec2 n=floor(p), f=fract(p); float a=8.,b=8.; float id=0.; // distance to crack, stone id
        for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j); vec2 o=vec2(h21(n+g),h21(n+g+37.))*.62+.19; float d=length(g+o-f); if(d<a){ b=a; a=d; id=h21(n+g+9.); } else if(d<b) b=d; }
        return vec2(b-a,id); }`)
      .replace('#include <color_fragment>', `
      { vec2 p=vWP.xz; vec4 t=texture2D(uData,p/${(2 * EXT).toFixed(1)}+.5)*2.-1.;
        float n=fbm(p*.05), f=fbm(p*.18+30.);
        // exact distance to the road centre line, and how far along that road this point is
        float rc=1e9, al=0.; for(int i=0;i<${SEGS.length};i++){ vec4 s=uSeg[i]; vec2 d=s.zw-s.xy; float L2=dot(d,d), h=clamp(dot(p-s.xy,d)/L2,0.,1.), q=length(p-s.xy-d*h); if(q<rc){ rc=q; al=h*sqrt(L2); } }
        float road=rc-4.4, river=t.g*14.+(f-.5)*1.2, plaza=t.b*10.+(f-.5)*.6, dust=t.a*14.+(n-.5)*5.;
        // grass: two soft greens in broad patches, gently lit, nothing that flickers
        vec3 c=mix(vec3(.56,.665,.30),vec3(.50,.615,.27),smoothstep(.38,.62,fbm(p*.05+40.)));
        c=mix(c,vec3(.63,.71,.355),smoothstep(.52,.78,fbm(p*.09+70.))*.55); c*=.975+.05*fbm(p*.45);
        // worn earth
        vec3 e=mix(vec3(.84,.725,.535),vec3(.79,.665,.475),smoothstep(.35,.7,fbm(p*.16+3.)));
        float bare=max(smoothstep(.47,.55,fbm(p*.06+4.)+(f-.5)*.12), 1.-smoothstep(-1.6,1.6,dust)); c=mix(c,e,bare);
        // smooth asphalt with a light curb, a soft verge shadow, faded patches and yellow centre dashes
        vec3 asp=mix(vec3(.45,.455,.47),vec3(.50,.50,.505),smoothstep(.3,.7,fbm(p*.12+50.)));
        asp=mix(asp,vec3(.405,.41,.425),smoothstep(.6,.72,fbm(p*.2+17.))*.6);
        vec2 s1=slab(p*.2); asp=mix(asp,asp*.86,(1.-smoothstep(.0,.035,s1.x))*.5*smoothstep(.56,.7,fbm(p*.25+9.)));
        float curb=smoothstep(-1.,-.75,road)*(1.-smoothstep(-.15,.05,road)); asp=mix(asp,vec3(.80,.775,.71),curb);
        float dash=(1.-smoothstep(.16,.21,rc))*(1.-smoothstep(.19,.23,abs(fract(al/6.)-.5)))*smoothstep(2.,4.,river)*(1.-smoothstep(-.5,.5,-plaza));
        asp=mix(asp,vec3(.93,.79,.33),dash*.92);
        c=mix(c,c*.8,(1.-smoothstep(0.,1.4,road))); c=mix(c,asp,1.-smoothstep(-.06,.06,road));
        // calm paved plazas under the bases: big slabs, soft joints
        vec2 tp=p*.24+vec2(0.,.5*step(1.,mod(floor(p.x*.24),2.))); vec2 g2=abs(fract(tp)-.5); float grout=smoothstep(.465,.492,max(g2.x,g2.y));
        vec3 pl=mix(vec3(.79,.755,.675),vec3(.835,.80,.72),h21(floor(tp))); pl=mix(pl,vec3(.74,.70,.62),smoothstep(.6,.75,fbm(p*.2+9.))*.6); pl=mix(pl,vec3(.64,.605,.53),grout*.75);
        float pm=1.-smoothstep(-.2,.2,plaza); c=mix(c,c*.78,(1.-smoothstep(0.,1.,plaza))*(1.-pm)*.6); c=mix(c,pl,pm);
        // river bank, wet sand, riverbed
        c=mix(c,mix(vec3(.82,.72,.53),vec3(.76,.645,.46),smoothstep(.4,.6,f)),1.-smoothstep(1.4,1.8,river)); c=mix(c,vec3(.52,.49,.38),1.-smoothstep(.1,.5,river)); c=mix(c,vec3(.22,.44,.43),1.-smoothstep(-2.4,-1.6,river));
        float edge=max(abs(p.x),abs(p.y)); c*=mix(1.,.84,smoothstep(116.,150.,edge));
        diffuseColor.rgb=pow(c,vec3(2.0)); }`);
  };
  m.customProgramCacheKey = () => 'ground2';
  const ground = new THREE.Mesh(g, m); ground.receiveShadow = true; scene.add(ground);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(EXT * 2, EXT * 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, uniforms: { uTime: shared.time, uData: { value: data } },
    vertexShader: 'varying vec3 vWP; void main(){ vWP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.); }',
    fragmentShader: `varying vec3 vWP; uniform sampler2D uData; uniform float uTime; ${NOISE}
      void main(){ vec2 p=vWP.xz; float d=(texture2D(uData,p/${(2 * EXT).toFixed(1)}+.5).g*2.-1.)*14.; if(d>1.4) discard;
        vec2 u=vec2((p.x+p.y)*.7071-uTime*1.5,(p.x-p.y)*.7071); float n=fbm(u*vec2(.22,.55)), k=fbm(u*vec2(.5,1.5)+vec2(uTime*.25,0.));
        vec3 c=mix(vec3(.10,.40,.42),vec3(.16,.53,.51),smoothstep(-5.,-1.5,d+(n-.5)*5.)); c=mix(c,vec3(.24,.63,.57),step(.57,n)*.55);
        c=mix(c,vec3(.80,.95,.90),step(.685,k)*.8); // glints run with the current
        float ring=sin(d*2.4+uTime*1.6+(n-.5)*7.); c=mix(c,vec3(.88,.97,.92),step(.80,ring)*smoothstep(-3.2,-.6,d)*.85);
        gl_FragColor=vec4(c,mix(.93,.72,smoothstep(-3.,0.,d)));
        #include <colorspace_fragment>
      }` }));
  water.position.y = WATER_Y; scene.add(water);
}

// Faded road paint: lane dashes, crosswalks and faction rings.
function markings(scene) {
  const k = new Kit(), r = rng(4), white = '#e9e2d0';
  const quad = (x, z, w, l, a, c) => k.add(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), c, x, 0.03, z, 0, a, 0, 1, 0);
  for (const R of ROADS) for (let i = 0; i < R.length - 1; i++) {
    const [ax, az] = R[i], dx = R[i + 1][0] - ax, dz = R[i + 1][1] - az, L = Math.hypot(dx, dz), a = Math.atan2(dx, dz);
    for (let s = 4; s < L - 4; s += 5) {
      const x = ax + dx * s / L, z = az + dz * s / L; if (riverDist(x, z) < 2 || r() < 0.3 || BASES.some((b) => Math.hypot(b.x - x, b.z - z) < 15)) continue;
      quad(x, z, 0.28, r(1.2, 2.4), a, white);
    }
    if (L > 40) for (const s of [0.36, 0.62]) { const x = ax + dx * s, z = az + dz * s; if (riverDist(x, z) > 5 && !BASES.some((b) => Math.hypot(b.x - x, b.z - z) < 19)) for (let j = -3; j <= 3; j++) if (r() < 0.8) quad(x + dz / L * j * 1.15, z - dx / L * j * 1.15, 0.6, r(2, 3), a, white); }
  }
  const m = k.mesh(toon({ rust: 0 }), false); m.material = toon({ paint: 1 }); m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; m.material.polygonOffsetUnits = -2; scene.add(m);
}

// ---------- ink pass ----------
export class Ink {
  constructor(renderer) {
    this.r = renderer;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.FloatType) });
    this.mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, uniforms: { tC: { value: this.rt.texture }, tD: { value: this.rt.depthTexture }, px: { value: new THREE.Vector2() }, uW: { value: 1 }, near: { value: 1 }, far: { value: 100 }, uGrey: { value: 0 }, uHurt: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 vUv; uniform sampler2D tC,tD; uniform vec2 px; uniform float near,far,uGrey,uHurt,uW;
        float iz(vec2 o){ float d=texture2D(tD,vUv+o*px*uW).r; return (1./near)-d*(1./near-1./far); } // 1/z is linear on flat surfaces
        void main(){ vec3 c=texture2D(tC,vUv).rgb; float m=iz(vec2(0.));
          float a=iz(vec2(1,0))+iz(vec2(-1,0))-2.*m, b=iz(vec2(0,1))+iz(vec2(0,-1))-2.*m, d=iz(vec2(.7,.7))+iz(vec2(-.7,-.7))-2.*m, e=iz(vec2(.7,-.7))+iz(vec2(-.7,.7))-2.*m;
          float z=1./max(m,1e-5), k=max(max(abs(a),abs(b)),max(abs(d),abs(e)))*z;
          float ink=smoothstep(.0013,.0068,k)*(1.-smoothstep(48.,95.,z)*.8);
          c=mix(c,c*vec3(.25,.19,.20)+vec3(.010,.005,.010),ink*.82);
          c=c*1.06; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.1); c+=vec3(.012,.010,.028)*(1.-smoothstep(0.,.25,l)); // cool shadows
          vec2 q=vUv-.5; c*=1.-dot(q,q)*.38;
          c=mix(c,vec3(l)*vec3(.62,.66,.74),uGrey); c=mix(c,vec3(.75,.06,.03),uHurt*smoothstep(.12,.5,dot(q,q)));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }` });
    this.scene = new THREE.Scene(); this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat)); this.scene.children[0].frustumCulled = false; this.cam = new THREE.Camera();
  }
  size(w, h) { this.rt.setSize(w, h); this.mat.uniforms.px.value.set(1 / w, 1 / h); this.mat.uniforms.uW.value = Math.max(0.8, h / 1100); }
  render(scene, cam) {
    const u = this.mat.uniforms; u.near.value = cam.near; u.far.value = cam.far;
    this.r.setRenderTarget(this.rt); this.r.render(scene, cam); this.r.setRenderTarget(null); this.r.render(this.scene, this.cam);
  }
}
