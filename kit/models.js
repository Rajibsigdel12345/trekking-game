// Loads the GLB models once, shares their materials, and builds instanced copies.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const wind = { value: 0 };
const LEAVES = /branch|spray|frond|tuft|tussock|marigold|bb_/;
export class Models {
  constructor(base, onProgress = () => {}) {
    this.base = base; this.items = {}; this.mats = {}; this.done = 0; this.total = 0; this.onProgress = onProgress;
    this.loader = new GLTFLoader();
    const shared = this.mats;
    this.loader.register(parser => ({ name: 'shared_materials', loadMaterial: i => { const n = parser.json.materials[i].name; return shared[n] ??= parser.loadMaterial(i); } }));
  }
  async load(names) {
    this.total += names.length;
    await Promise.all(names.map(async n => {
      const packed = this.packed?.[n], g = packed ? await this.loader.parseAsync(Uint8Array.from(atob(packed), c => c.charCodeAt(0)).buffer, this.base + 'models/') : await this.loader.loadAsync(`${this.base}models/${n}.glb`), parts = [];
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => { if (o.isMesh) { this.tune(o.material); parts.push({ geometry: o.geometry, material: o.material }); } });
      this.items[n] = parts; this.onProgress(++this.done, this.total);
    }));
  }
  tune(m) {
    if (m.userData.tuned) return; m.userData.tuned = true;
    if (m.map) m.map.anisotropy = 4;
    m.envMapIntensity = 1;
    if (LEAVES.test(m.name)) {
      if (/bamboo/.test(m.name)) m.color.setRGB(.92, 1, .62);
      m.alphaTest = .38; m.side = THREE.DoubleSide; m.roughness = .85; m.color.multiplyScalar(/marigold/.test(m.name) ? 1.15 : /bb_/.test(m.name) ? .74 : /bamboo|frond/.test(m.name) ? .8 : .92);
      const amount = /tuft|tussock|frond|marigold/.test(m.name) ? .07 : /spray/.test(m.name) ? .05 : /bb_/.test(m.name) ? 0 : .06;
      m.onBeforeCompile = s => {
        s.uniforms.uWind = wind;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uWind;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 wo=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
          #else
            vec3 wo=(modelMatrix*vec4(position,1.)).xyz;
          #endif
          float sw=min(length(position.xz)*.35+position.y*.25,1.6)*${amount.toFixed(3)};
          transformed.x+=(sin(uWind*1.7+wo.x*.35+wo.z*.21)+.5*sin(uWind*3.9+wo.x*1.3))*sw; transformed.z+=sin(uWind*1.3+wo.z*.4)*sw*.7;`);
        // light passing through leaves; do not flip normals on the back so foliage stays evenly lit
        s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS>0
            float back=pow(saturate(dot(-geometryViewDir,directionalLights[0].direction)),3.)*.9+.22;
            reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*back*.2;
          #endif`);
      };
      m.customProgramCacheKey = () => 'leaf' + amount;
    }
  }
  one(name, { shadow = true } = {}) {
    const g = new THREE.Group(); g.name = name;
    for (const p of this.items[name]) { const m = new THREE.Mesh(p.geometry, p.material); m.castShadow = shadow; m.receiveShadow = true; g.add(m); }
    return g;
  }
  many(name, matrices, { shadow = false, receive = true } = {}) {
    const g = new THREE.Group(); g.name = name; if (!matrices.length) return g;
    for (const p of this.items[name]) {
      const m = new THREE.InstancedMesh(p.geometry, p.material, matrices.length); matrices.forEach((x, i) => m.setMatrixAt(i, x));
      m.castShadow = shadow; m.receiveShadow = receive; m.computeBoundingSphere(); g.add(m);
    }
    return g;
  }
}
