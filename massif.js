import {terrainMaterial} from './materials.js'
import * as T from 'three'
import {route,scale} from './game.js'
import {chunks} from './chunks.js'

export async function massif(scene){
 const mat=terrainMaterial()
 // Southern foothills use the coarser grid. Load the northern skyline first.
 for(const band of [3,4,2,1,0]){
  let step=band>=2?4:8,cols=4200/step+1,rows=1000/step+1
  const url=step===4?'/ridge-'+band+'.bin':'/foothills.bin'
  let samples
  try{
   const response=await fetch(url)
   samples=new Int16Array(await response.arrayBuffer())
   if(!response.ok||samples.length!==cols*(step===4?rows:251))throw Error('Incomplete '+url)
  }catch(error){
   console.warn(error)
   const fallback=await fetch('/annapurna-heights.bin')
   if(!fallback.ok)continue
   step=8;cols=526;rows=126
   samples=new Int16Array(await fallback.arrayBuffer())
   if(samples.length!==526*626)continue
  }
  const geo=new T.BufferGeometry(),xyz=new Float32Array(cols*rows*3),indices=[]
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const k=j*cols+i,x=i*step-1600,s=band*1000+j*step-1600
   const index=k+(step===8?band*125*cols:0)
   let h=samples[index]
   if(step===4){
    if(i%2&&(s===400||s===1632&&x>-312&&x<1504))h=(samples[index-1]+samples[index+1])/2
    if(j%2&&(x===-312||x===1504)&&s<1632)h=(samples[index-cols]+samples[index+cols])/2
   }
   xyz.set([x,(h-route.start)/scale,-s],k*3)
   if(i===cols-1||j===rows-1||x>=-312&&x<1504&&s>=-312&&s<1632)continue
   indices.push(k,k+1,k+cols,k+1,k+cols+1,k+cols)
  }
  geo.setIndex(indices)
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.computeVertexNormals()
  geo.setAttribute('offsetTrail',new T.BufferAttribute(new Float32Array(cols*rows).fill(8),1))
  chunks(scene,geo,mat)
  await new Promise(resolve=>setTimeout(resolve,16))
 }
}
