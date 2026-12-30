import {terrainMaterial} from './materials.js'
import * as T from 'three'
import {route,scale} from './game.js'
import {terrain} from './geography.js'

// Tilezen DEM, WGS84 projected onto the same east/north grid as the OSM route.
// Leave the high-resolution walking corridor open and match its boundary exactly.
export async function massif(scene){
 const response=await fetch('/annapurna-heights.bin')
 const samples=new Int16Array(await response.arrayBuffer())
 const cols=526,rows=626
 if(samples.length!==cols*rows)throw Error('Incomplete Annapurna elevation grid')
 const geo=new T.BufferGeometry()
 const xyz=new Float32Array(samples.length*3),indices=[]
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const k=j*cols+i,x=i*8-1600,s=j*8-1600
  const edge=Math.max(-312-x,x-1504,-312-s,s-1632)
  let h=edge<=0?terrain(x,s):samples[k]
  if(edge>0&&h>4350){
   // Restore high-frequency relief lost in the 64 m elevation samples.
   const weight=T.MathUtils.smoothstep(h,4350,5650)*T.MathUtils.smoothstep(edge,0,48)
   const ribs=Math.sin(.17*x+.06*s+.014*h)*Math.cos(.12*s-.07*x)
   h+=weight*(16*ribs+24*(Math.sin(i*127.1+j*311.7)*43758.54%1))
   // Resolve the Fishtail saddle and summit tips within the DEM crest.
   const d=Math.hypot(x-1568,s-1104)
   h-=190*Math.exp(-((s-1080)**2/125+(x-1564)**2/1400))
   h=Math.max(h,6993-14*d,6890-13*Math.hypot(x-1560,s-1056),
    8091-11*Math.hypot(x-112,s-2464),7219-11*Math.hypot(x+144,s-1384))
  }
  xyz.set([x,(h-route.start)/scale,-s],k*3)
  if(i===cols-1||j===rows-1||x>=-312&&x<1504&&s>=-312&&s<1632)continue
  indices.push(k,k+1,k+cols,k+1,k+cols+1,k+cols)
 }
 geo.setIndex(indices)
 geo.setAttribute('position',new T.BufferAttribute(xyz,3))
 geo.computeVertexNormals()
 geo.setAttribute('offsetTrail',new T.BufferAttribute(new Float32Array(samples.length).fill(8),1))
 scene.add(new T.Mesh(geo,terrainMaterial()))
}
