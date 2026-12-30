import {buildHorse} from './horse-mesh.mjs'
import fs from 'node:fs'
const gltf={asset:{version:'2.0'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],textures:[{source:0}],materials:[
 {name:'Bay',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:.75}},
 {name:'Mane',pbrMetallicRoughness:{baseColorFactor:[.014,.011,.012,1],metallicFactor:0}}]}
let length=0
const data=[]
function store(a){
 const index=gltf.bufferViews.push({buffer:0,byteOffset:length,byteLength:a.byteLength})-1
 const pad=(4-a.byteLength%4)%4
 data.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.alloc(pad))
 length+=a.byteLength+pad
 return index
}
function attribute(a,type,extra={}){
 return gltf.accessors.push({bufferView:store(a.array),componentType:a.array instanceof Float32Array?5126:5123,count:a.count,type,...extra})-1
}
for(const {name,geo,paint} of buildHorse()){
 geo.computeBoundingBox()
 const {min,max}=geo.boundingBox,{position,normal,uv}=geo.attributes
 const attributes={POSITION:attribute(position,'VEC3',{min:min.toArray(),max:max.toArray()}),NORMAL:attribute(normal,'VEC3'),TEXCOORD_0:attribute(uv,'VEC2')}
 const mesh=gltf.meshes.push({name,primitives:[{attributes,indices:attribute(geo.index,'SCALAR'),material:Number(paint==='hair')}]})-1
 gltf.scenes[0].nodes.push(gltf.nodes.push({name,mesh})-1)
}
gltf.images=[{bufferView:store(fs.readFileSync('4_sided_image_of_horse_7c6cc895.jpg')),mimeType:'image/jpeg'}]
gltf.buffers=[{byteLength:length}]
const json=JSON.stringify(gltf),size=Math.ceil(json.length/4)*4
const words=(...a)=>Buffer.from(new Uint32Array(a).buffer)
fs.writeFileSync('public/trail-horse.glb',Buffer.concat([words(0x46546c67,2,size+length+28,size,0x4e4f534a),Buffer.from(json.padEnd(size)),words(length,0x004e4942),...data]))
