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

// Shared by both terrain grids and the raised stair treads.
const glaciers=new T.DataTexture(new Uint8Array(1),1,1,T.RedFormat)
glaciers.needsUpdate=true
fetch('/glacier.bin').then(r=>r.arrayBuffer()).then(data=>{
 if(data.byteLength!==1051*1251)throw Error('Incomplete glacier mask')
 glaciers.image={data:new Uint8Array(data),width:1051,height:1251}
 glaciers.magFilter=glaciers.minFilter=T.LinearFilter
 glaciers.needsUpdate=true
}).catch(console.warn)
const snowfall={value:0}
export function updateSnow(weather,dt){
 const target=weather===7?1:weather===6?.82:0
 snowfall.value+=(target-snowfall.value)*(1-Math.exp(-dt*(target?2.5:.13)))
}

// Continuous world-space rock, vegetation and snow masks across both DEM levels.
export function terrainMaterial(){
 const material=new T.MeshStandardMaterial({roughness:.92})
 material.onBeforeCompile=shader=>{
  for(const [name,texture] of Object.entries({stoneTex:'rock_face_03',soilTex:'forest_ground_04',pathTex:'rocky_trail',iceTex:'snow_02'})){
   shader.uniforms[name]={value:maps(texture).map}
  }
  shader.uniforms.snowfall=snowfall
  shader.uniforms.glaciers={value:glaciers}
  const vary='varying vec3 landPos,landNormal; varying float trailDistance;\n'
  shader.vertexShader=vary+'attribute float offsetTrail;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   landPos=position;
   landNormal=normal;
   trailDistance=offsetTrail;
  `)
  shader.fragmentShader=vary+`
   uniform float snowfall;
   uniform sampler2D glaciers; uniform sampler2D stoneTex,soilTex,pathTex,iceTex;
   vec3 landscapeColor(){
    vec3 p=landPos;
    vec3 n=abs(normalize(landNormal));
    vec3 w=pow(n,vec3(4.));
    w/=dot(w,vec3(1.));

    vec2 uv=p.xz;
    float detail=texture2D(stoneTex,(p.xy+p.zy*.43)*.013).g;
    detail+=.42*(texture2D(stoneTex,(p.zy-p.xy*.33)*.042).g-.22);
    float ridge=texture2D(stoneTex,uv*.003+p.y*.001).g;
    float h=2160.+8.*p.y;
    float band=h+230.*(detail+ridge-.43);
    vec3 stone=texture2D(stoneTex,p.zy*.122).rgb*w.x+
     texture2D(stoneTex,p.xz*.122).rgb*w.y+texture2D(stoneTex,p.xy*.122).rgb*w.z;
    float grey=dot(stone,vec3(.33));
    stone=mix(stone,vec3(grey),.69)*mix(vec3(.93,1.,1.08),vec3(.39,.58,.81),smoothstep(3600.,5000.,h));
    vec3 soil=texture2D(soilTex,uv*.21).rgb;
    float growth=clamp(soil.g*3.+ridge*.45,.18,1.);
    vec3 green=mix(vec3(.065,.143,.048),vec3(.147,.221,.058),smoothstep(2800.,3900.,band));
    float farm=(1.-smoothstep(52.,83.,abs(p.x)))*(1.-smoothstep(96.,138.,-p.z))*smoothstep(-18.,5.,-p.z);
    farm*=smoothstep(.67,.91,n.y)*smoothstep(.02,.29,ridge);
    green=mix(green,mix(vec3(.17,.27,.065),vec3(.42,.39,.1),.5+.5*sin(floor(h/9.+.5+detail*.3)*3.74)),farm);
    vec3 grass=green*growth*(.78+ridge);
    float cliff=1.-smoothstep(.48,.84,n.y+detail*.2);
    vec3 base=mix(grass,stone,max(cliff,smoothstep(4050.,4520.,band)));
    vec3 snow=texture2D(iceTex,uv*.17).rgb;
    float cover=smoothstep(4460.,5040.,band+350.*(n.y-.8));
    float alpine=smoothstep(4750.,6300.,h);
    float grooves=texture2D(stoneTex,vec2(p.x+p.z*.62,p.y*.31)*.039).g;
    cover*=smoothstep(.52,.84,n.y+detail*.65+ridge*.24+grooves*.55-.27+.16*alpine);
    base=mix(base,(snow*.5+vec3(.39,.43,.5))*(.78+1.42*detail),cover);
    float ice=texture2D(glaciers,(vec2(p.x,-p.z)+1602.)/vec2(4204.,5004.)).r;
    vec3 moraine=mix(stone,vec3(.38,.55,.68)+snow*.45,smoothstep(.09,.34,grooves+.12*ridge));
    base=mix(base,moraine,ice*smoothstep(.32,.73,n.y)*smoothstep(2.,6.,trailDistance));
    vec3 face=normalize(cross(dFdx(p),dFdy(p)));
    float sunward=dot(normalize(mix(normalize(landNormal),face,.38)),normalize(vec3(-.86,.45,.3)));
    base*=mix(vec3(1.),mix(vec3(.38,.54,.82),vec3(1.55,1.48,1.37),smoothstep(-.23,.64,sunward)),smoothstep(3900.,5100.,h));
    vec3 path=texture2D(pathTex,uv*.28).rgb;
    path=mix(path*.79,stone*1.35,smoothstep(2850.,3850.,band));
    float edge=trailDistance+.49*(soil.g-.23)+.15*sin(p.z*3.3+p.x);
    base*=.78+ridge*.68+.31*detail;
    float verge=smoothstep(.58,1.24,edge);
    float settled=smoothstep(.36,.84,n.y+.22*(ridge-.2));
    float depth=snowfall*settled*mix(.74,1.,verge);
    vec3 powder=(snow*.48+vec3(.42,.47,.54))*(.84+.55*detail);
    return mix(mix(path,base,verge),powder,depth);
   }
  `+shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb *= landscapeColor();')
 }
 return material
}

// Use desaturated stone for the paving, keeping the cut joints visible.
export function paving(){
 const m=surface('rock_face_03',.45)
 m.onBeforeCompile=shader=>{
  shader.uniforms.snowfall=snowfall
  shader.fragmentShader='uniform float snowfall;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float value=dot(diffuseColor.rgb,vec3(.42));
   float moss=smoothstep(.31,.49,max(abs(vMapUv.x-.5),abs(vMapUv.y-.5)));
   diffuseColor.rgb=mix(vec3(.78,.86,.9)*(.036+value),vec3(.12,.19,.035)*(.34+value),moss*smoothstep(.065,.21,value));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.73,.81)*(.8+value),snowfall*(.7+.23*moss));
  `)
 }
 return m
}
export function whitewater(){
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,side:T.DoubleSide})
 const time={value:0}
 m.onBeforeCompile=shader=>{
  shader.uniforms.stone={value:maps('rock_face_03').map}
  shader.uniforms.t=time
  shader.vertexShader='varying vec3 riverPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','riverPos=position;\n#include <begin_vertex>')
  shader.fragmentShader='varying vec3 riverPos; uniform float t; uniform sampler2D stone;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 uv=riverPos.xz*.36;
   float foam=texture2D(stone,uv+vec2(.12,-.2)*t).g+texture2D(stone,uv*.56+vec2(.11,-.12)*t).g;
   diffuseColor.rgb=mix(diffuseColor.rgb*(.52+foam),vec3(.88,.95,.97),smoothstep(.54,.8,foam));
  `)
 }
 m.onBeforeRender=()=>{time.value=performance.now()*.001}
 return m
}
