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
  const h=edge<=0?terrain(x,s):samples[k]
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
