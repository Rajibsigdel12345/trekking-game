// Ground shape and ground material for the trail.
// The path runs along -z: t = distance along the trail in metres, world z = -t. d = metres to the side (right is +).
// Everything that differs between trails lives in src/trails/. Call useTrail('south'), useTrail('north') or useTrail('tilicho') before building.
import * as THREE from 'three';
import { clamp, smooth, lerp, spline, fbm, noise } from './util.js';
export { smooth, fbm, noise };

const TRAILS = { south: () => import('./trails/south.js'), north: () => import('./trails/north.js'), tilicho: () => import('./trails/tilicho.js') };
export const addTrail = (id, load) => { TRAILS[id] = load; };   // added for the game: its own treks in trails/
export let trail = null, pathX, pathY, START, END, BRIDGES = [];
export const pads = [];   // flat platforms for buildings: {x, z, w, l, y, rot}
let HEIGHT, H16;
export async function useTrail(id = 'south') {
  if (trail?.id === id) { pads.length = 0; return trail; }
  const T = (await TRAILS[id]()).default; HEIGHT = T.HEIGHT; H16 = new Uint16Array(Uint8Array.from(atob(HEIGHT.data), c => c.charCodeAt(0)).buffer);
  pathY = spline(T.PATH.t, T.PATH.y); pathX = spline(T.PATH.xt, T.PATH.x); START = T.START; END = T.END; BRIDGES = T.BRIDGES; pads.length = 0; trail = T; return T;
}
export const bridgeAt = (t, pad = 0) => BRIDGES.find(b => t > b.t0 - pad && t < b.t0 + b.length + pad);        // the bridge at this point, or undefined
export const bridgeY = t => { const b = bridgeAt(t, .3); if (!b) return pathY(t); const u = clamp((t - b.t0) / b.length); return pathY(b.t0) - 4 * b.sag * u * (1 - u); };   // deck height

// Surrounding mountains
export function massif(x, z) {
  const n = HEIGHT.size, u = clamp((x - HEIGHT.x0) / HEIGHT.span * n - .5, 0, n - 1.001), v = clamp((z - HEIGHT.z0) / HEIGHT.span * n - .5, 0, n - 1.001);
  const i = u | 0, j = v | 0, a = u - i, b = v - j, k = (HEIGHT.max - HEIGHT.min) / 65535;
  const y = HEIGHT.min + k * lerp(lerp(H16[j * n + i], H16[j * n + i + 1], a), lerp(H16[(j + 1) * n + i], H16[(j + 1) * n + i + 1], a), b);
  return y > 260 ? 260 + (y - 260) * (trail.stretch ?? 1.34) : y;   // summits stretched a little so they tower over the short trail
}


export function rawHeight(x, z) {
  const T = trail, t = -z, d = x - pathX(t), ad = Math.abs(d), base = pathY(t);
  if (ad > 135) return massif(x, z);
  const r = Math.max(d - 1.15, 0), l = Math.max(-d - 1.2, 0);
  let y = r * T.rise(t) + .4 * (1 - Math.exp(-r * 1.8)) * T.kerb(t);
  const gw = T.gorge(t), dep = T.dropAt ? T.dropAt(t) : base - T.riverY(t); y -= dep * smooth(0, gw, l); y += Math.max(l - gw - 9, 0) * T.farBank(t);
  const village = T.villageAt(t) * smooth(3, 7, ad);
  if (village > 0) { const q = y / 1.75, f = q - Math.floor(q); y = lerp(y, 1.75 * (Math.floor(q) + smooth(.74, 1, f)), village * smooth(22, 14, l)); }   // terraces
  const rough = smooth(1.2, 5, ad) * T.bumps(t) * (1 - village * .75);
  y += (fbm(x * .11, z * .11, 5) * 2.6 + fbm(x * .5, z * .5, 3) * .55) * rough + fbm(x * .8, z * .8, 3) * .06;
  y = T.carve(y, { t, d, ad, l, r, gw, x, z }) + base;
  return lerp(y, massif(x, z), smooth(d < 0 ? Math.max(gw + 23, T.keepLeft?.(t) ?? 0) : T.keepRight?.(t) ?? 48, 133, ad));
}
// Building sites near a place, looked up by stretches of 16 m instead of going through all of them every time.
let sites = new Map(), counted = -1, firstPad = null;
function padsBy(z) {
  if (counted !== pads.length || firstPad !== pads[0]) { sites = new Map(); counted = pads.length; firstPad = pads[0]; }
  const k = Math.floor(z / 16); let l = sites.get(k); if (!l) sites.set(k, l = pads.filter(p => Math.abs(p.z - (k + .5) * 16) < 33)); return l;
}
export function height(x, z) {
  let y = rawHeight(x, z);
  const ad = Math.abs(x - pathX(-z));
  for (const p of padsBy(z)) {
    const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) + Math.abs(dz) > 24) continue;
    const c = Math.cos(p.rot), s = Math.sin(p.rot), u = Math.abs(dx * c - dz * s) - p.w / 2, v = Math.abs(dx * s + dz * c) - p.l / 2;
    const k = smooth(3.2, .5, Math.max(u, v)) * smooth(1.2, 2.4, ad); y = lerp(y, p.y, k);
  }
  return y;
}

// ---- material: eight ground surfaces blended by vertex weights
const LAYERS = ['forest_floor', 'grass', 'meadow', 'moraine', 'rock', 'dirt', 'paving', 'snow'], SIZE = [4, 3, 3, 4, 4, 3, 3, 4];
const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = THREE.DefaultLoadingManager.resolveURL(src); });
async function layerArray(base, suffix, px, srgb, flat) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d', { willReadFrequently: true });
  const data = new Uint8Array(px * px * 4 * LAYERS.length);
  await Promise.all(LAYERS.map(async (n, i) => {
    let img = null; const file = trail.layers?.[n] ?? (n === 'snow' ? null : n); if (file) img = await loadImage(`${base}textures/${file}${suffix}.jpg`);
    if (img) g.drawImage(img, 0, 0, px, px); else { g.fillStyle = flat; g.fillRect(0, 0, px, px); }
    data.set(g.getImageData(0, 0, px, px).data, i * px * px * 4);
  }));
  const t = new THREE.DataArrayTexture(data, px, px, LAYERS.length);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
export async function groundMaterial(base, px, far) {
  const [col, nor] = await Promise.all([layerArray(base, '', px, true, '#eef2f7'), layerArray(base, '_n', px, false, 'rgb(128,128,255)')]);
  const m = new THREE.MeshStandardMaterial({ roughness: .95 }); m.userData.textures = [col, nor];
  m.onBeforeCompile = s => {
    s.uniforms.gCol = { value: col }; s.uniforms.gNor = { value: nor }; s.uniforms.gS = { value: SIZE }; s.uniforms.gFar = { value: far }; s.uniforms.gBox = { value: new THREE.Vector3(HEIGHT.x0, HEIGHT.z0, HEIGHT.span) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 wa;attribute vec4 wb;varying vec4 vA;varying vec4 vB;varying vec3 vW;varying vec3 vN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvA=wa;vB=wb;vW=(modelMatrix*vec4(position,1.)).xyz;vN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray gCol,gNor; uniform float gS[8]; uniform sampler2D gFar; uniform vec3 gBox; varying vec4 vA;varying vec4 vB;varying vec3 vW;varying vec3 vN; vec3 gN;`)
      .replace('#include <map_fragment>', `
      float w[8]; w[0]=vA.x;w[1]=vA.y;w[2]=vA.z;w[3]=vA.w;w[4]=vB.x;w[5]=vB.y;w[6]=vB.z;w[7]=vB.w;
      vec3 cSum=vec3(0.),nSum=vec3(0.); float tot=0.; vec3 an=abs(vN); vec2 xz=vW.xz; vec2 side=an.x>an.z?vec2(vW.z,-vW.y):vec2(vW.x,-vW.y);
      vec3 T=vec3(1.,0.,0.),B=vec3(0.,0.,-1.); vec3 Ts=an.x>an.z?vec3(0.,0.,1.):vec3(1.,0.,0.),Bs=vec3(0.,1.,0.);
      vec2 dx=dFdx(xz),dy=dFdy(xz),sx=dFdx(side),sy=dFdy(side); float steep=smoothstep(.78,.6,an.y);
      for(int i=0;i<8;i++){ if(w[i]<.02) continue; float k=1./gS[i]; bool wall=(i==4)&&steep>.5;
        vec2 p=(wall?side:xz)*k, px_=(wall?sx:dx)*k, py_=(wall?sy:dy)*k;
        vec3 c=textureGrad(gCol,vec3(p,float(i)),px_,py_).rgb; vec3 c2=textureGrad(gCol,vec3(p*.21+.37,float(i)),px_*.21,py_*.21).rgb;
        float l=dot(c,vec3(.33)); c=mix(c,c2*(.5+l/(dot(c2,vec3(.33))+.02)*.5),.4);
        vec3 n=textureGrad(gNor,vec3(p,float(i)),px_,py_).xyz*2.-1.;
        float a=w[i]*(.35+l*1.6); a*=a; tot+=a; cSum+=c*a; nSum+=((wall?Ts:T)*n.x+(wall?Bs:B)*n.y)*a; }
      tot=max(tot,1e-4); float macro=.86+.28*texture(gCol,vec3(vW.xz*.013,4.)).g*2.; vec3 nearC=cSum/tot*macro*1.15; float dist=length(vW-cameraPosition);
      vec2 fu=(vW.xz-gBox.xy)/gBox.z; vec3 farC=texture(gFar,vec2(fu.x,1.-fu.y)).rgb*(.75+.5*dot(nearC,vec3(.9)));
      float path=w[5]+w[6]+w[7]; diffuseColor.rgb*=mix(nearC,farC,smoothstep(28.,120.,dist)*(1.-min(path+w[4]*.75,1.))*.85); gN=nSum/tot*(1.-.6*smoothstep(40.,160.,dist));`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(normalize(normalize(vN)+gN*1.15),0.)).xyz);');
  };
  return m;
}

const side = [0, .35, .7, 1.05, 1.45, 2, 2.7, 3.6, 4.7, 6, 7.6, 9.5, 11.8, 14.5, 17.7, 21.5, 26, 31, 36, 42, 50, 60, 72, 87, 105, 128, 160, 205, 270, 350];
const COLS = [...side.slice(1).reverse().map(v => -v), ...side];
export const CHUNK = 40;

// How much of each ground surface to use at a point
function weights(x, y, z, ny) {
  const T = trail, t = -z, d = x - pathX(t), ad = Math.abs(d), n = fbm(x * .07 + 5, z * .07, 4), n2 = fbm(x * .45, z * .45, 3), vill = T.villageAt(t), rd = T.road(t);
  const w = [0, 0, 0, 0, 0, 0, 0, 0], c = T.cover({ t, d, ad, n, n2, dy: y - pathY(t) }), { forest, high, camp } = c;
  w[0] = forest; w[1] = c.grass + forest * smooth(.1, .5, n) * .5; w[2] = high * (1 - camp * .62); w[3] = camp * .75 + high * smooth(.05, .4, n2) * .5;
  const rock = Math.max(smooth(c.rockAt, .46, ny + n2 * .16), c.bare); w[4] = rock * 1.6; for (let i = 0; i < 4; i++) w[i] *= 1 - rock;
  const snow = c.snow * smooth(.62, .8, ny) * Math.max(smooth(1.0, 3.2, ad), c.snowPath || 0); w[7] = snow * 1.5; for (let i = 0; i < 5; i++) w[i] *= 1 - snow * .9;
  const core = smooth(1.25 + rd * 1.5, .75 + rd * 1.3, ad + n2 * .45) * c.path; for (let i = 0; i < 8; i++) w[i] *= 1 - core; w[5] += core * (1 - vill); w[6] += core * vill;
  for (const p of padsBy(z)) { const dx = x - p.x, dz = z - p.z; if (Math.abs(dx) + Math.abs(dz) > 20) continue; const c = Math.cos(p.rot), s = Math.sin(p.rot), k = smooth(1.6, .4, Math.max(Math.abs(dx * c - dz * s) - p.w / 2, Math.abs(dx * s + dz * c) - p.l / 2)) * (vill > .3 || p.paved ? 1 : .0); for (let i = 0; i < 8; i++) w[i] *= 1 - k; w[6] += k; }
  return w;
}
export function groundChunk(t0, mat) {
  const rows = 40, nc = COLS.length, pos = [], wa = [], wb = [], idx = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c < nc; c++) { const z = -(t0 + r / rows * CHUNK), x = pathX(-z) + COLS[c]; pos.push(x, height(x, z), z); }
  for (let r = 0; r < rows; r++) for (let c = 0; c < nc - 1; c++) { const a = r * nc + c; idx.push(a, a + 1, a + nc + 1, a, a + nc + 1, a + nc); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const nor = new Float32Array(pos.length), v = new THREE.Vector3();
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], z = pos[i + 2], e = Math.max(.35, Math.abs(x - pathX(-z)) * .05);
    v.set(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize(); nor[i] = v.x; nor[i + 1] = v.y; nor[i + 2] = v.z;
    const w = weights(x, pos[i + 1], z, v.y); wa.push(w[0], w[1], w[2], w[3]); wb.push(w[4], w[5], w[6], w[7]);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('wa', new THREE.Float32BufferAttribute(wa, 4)); g.setAttribute('wb', new THREE.Float32BufferAttribute(wb, 4));
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
export async function massifMesh(base, step = 1) {
  const L = new THREE.TextureLoader(), [map, nm, rock] = await Promise.all([...trail.far, 'rock'].map(n => L.loadAsync(`${base}textures/${n}.jpg`)));
  rock.wrapS = rock.wrapT = THREE.RepeatWrapping; rock.anisotropy = 4;
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = nm.anisotropy = 4;
  const n = Math.floor(HEIGHT.size / step), pos = [], uv = [], idx = [], cs = HEIGHT.span / (n - 1);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = HEIGHT.x0 + i * cs, z = HEIGHT.z0 + j * cs, t = -z; let y = massif(x, z);
    if (t > trail.T_MIN - 10 && t < trail.T_MAX + 10) { const ad = Math.abs(x - pathX(t)); y -= 45 * smooth(300, 150, ad) + 4 * smooth(370, 330, ad); }
    pos.push(x, y, z); uv.push(i / (n - 1), 1 - j / (n - 1));
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ map, normalMap: nm, normalMapType: THREE.ObjectSpaceNormalMap, roughness: .95 });
  mat.onBeforeCompile = s => {   // fine rock grain so the big faces stay sharp up close
    s.uniforms.uRock = { value: rock };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uRock;').replace('#include <map_fragment>', `#include <map_fragment>
      float gr=texture(uRock,vMapUv*52.).g*.55+texture(uRock,vMapUv.yx*173.).g*.45; diffuseColor.rgb*=mix(clamp(.35+gr*4.6,.45,1.5),1.,smoothstep(.55,.9,diffuseColor.g)*.75);${trail.faceDetail ? `float g2=texture(uRock,vMapUv*vec2(150.,41.)).g*.5+texture(uRock,vMapUv*vec2(330.,97.)+.3).g*.5;diffuseColor.rgb*=1.+(g2*2.6-.95)*${trail.faceDetail.toFixed(2)}*vec3(1.,.95,.88);` : ''}`);
  };
  mat.customProgramCacheKey = () => 'massif' + (trail.faceDetail || 0);
  return new THREE.Mesh(g, mat);
}

// Steep grooved moraine wall standing behind a lake: its own fine mesh, because the ground grid is too coarse out there
export function moraineMesh(mat, M) {
  const step = .9, nt = Math.round((M.t1 - M.t0) / step), nv = 34, pos = [], wa = [], wb = [], idx = [];
  for (let i = 0; i <= nt; i++) {
    const t = M.t0 + i * step, u = i / nt, env = Math.pow(Math.sin(Math.PI * clamp(u, .001, .999)), .55), crest = M.height * env * (.82 + .22 * fbm(t * .018 + 3, 1.7, 3) + .10 * Math.sin(t * .045)) + fbm(t * .4, 9, 3) * 1.4, y0 = pathY(t) - 6;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv; let off, y;
      if (v < .74) { const k = v / .74, g = Math.pow(1 - Math.abs(fbm(t * .16, k * .5, 3)) * 2, 2) * .8 + Math.pow(1 - Math.abs(fbm(t * .42 + 7, k * .8, 2)) * 1.8, 2) * .35; off = 2 + (k < .22 ? k * 40 : 8.8 + (k - .22) * 15) + g * 3.4 * smooth(.1, .4, k) * (1.15 - k * .45); y = crest * (k < .22 ? k * .62 : .136 + (k - .22) * 1.108) + fbm(t * .5, k * 20, 3) * .5; }
      else { const k = (v - .74) / .26; off = 22 + k * 62; y = crest * (1 - k * .75) + fbm(t * .06, k * 4, 3) * 5 * k; }
      const x = pathX(t) + M.d - off; pos.push(x, y0 + y, -t);
      const top = v > .7 ? 1 : 0, drift = smooth(.56, .74, v + fbm(t * .5, v * 3, 3) * .28), snow = top ? smooth(-.25, .1, fbm(t * .1, v * 9, 3) + .1) : drift * .9; wa.push(0, 0, 0, (1 - snow) * (top ? .8 : .55)); wb.push((1 - snow) * .5, (1 - snow) * .55, 0, snow * 1.6);
    }
  }
  for (let i = 0; i < nt; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('wa', new THREE.Float32BufferAttribute(wa, 4)); g.setAttribute('wb', new THREE.Float32BufferAttribute(wb, 4)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}
