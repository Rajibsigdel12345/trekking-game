import * as T from 'three'

const loader = new T.TextureLoader()
const cache = new Map()

// Poly Haven ARM packs occlusion in red, roughness in green and metalness in blue.
function maps(name) {
  if (!cache.has(name)) {
    const load = suffix => {
      const map = loader.load('/pbr/' + name + '_' + suffix + '_1k.jpg')
      map.wrapS = map.wrapT = T.RepeatWrapping
      map.anisotropy = 4
      if (suffix === 'diff') map.colorSpace = T.SRGBColorSpace
      return map
    }
    const arm = load('arm')
    cache.set(name, {map:load('diff'), normalMap:load('nor_gl'), aoMap:arm, roughnessMap:arm, metalnessMap:arm})
  }
  return cache.get(name)
}

export function surface(name, strength, options = {}) {
  return new T.MeshPhysicalMaterial({
    clearcoat:.07, clearcoatRoughness:.28, clearcoatNormalMap:maps(name).normalMap,
    ...maps(name), metalness:1, roughness:1, aoMapIntensity:.78,
    normalScale:new T.Vector2(strength,strength), ...options
  })
}

// Project in metres so curved paths share continuous UVs across adjacent triangles.
export function groundMesh(positions, colors, name, metres, strength) {
  const geo = new T.BufferGeometry()
  const uv = new Float32Array(positions.length / 3 * 2)
  for (let i=0,j=0; i<positions.length; i+=3) {
    uv[j++] = positions[i]/metres
    uv[j++] = -positions[i+2]/metres
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo,surface(name,strength,{vertexColors:true}))
  mesh.receiveShadow = true
  return mesh
}
