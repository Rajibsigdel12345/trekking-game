// Scenery for the mapped trek from Chhomrong.
import {massif,loadGround,groundDetail,weights} from './kit-ground.js'
import {nearest,scale as metres,datum} from './geography.js'
import {route} from './game.js'
import {loadModels,textureSize} from './kit-models.js'
import {landscape,floor,footing,block} from './world.js'
import {onWood,tarns} from './valley.js'
import {outline} from './kit-more.js'
import {lakes} from './lake.js'
import * as T from 'three'

const pixels=scale=>scale<1?512:1024
// How much snow lies here, by the same rule that paints the ground. Less than nothing on a bridge.
function snowCover(x,s){
 if(onWood(x,s))return -1
 const p=nearest(x,s)
 return Math.min(1,weights(x,floor(x,s),s,1,p.at,(p.h-route.start)/metres,p.distance)[7]/1.1)
}
export async function classicScene(scene,scale){
 textureSize(pixels(scale))
 await Promise.all([loadModels(),loadGround(pixels(scale))])
 massif(scene,block,scale<.8?2:1)
 const land=landscape(scene)
 const list=tarns.map(L=>{
  const mesh=new T.Mesh(outline({t:2}),new T.MeshStandardMaterial())
  mesh.scale.set(L.wide,1,L.long);mesh.rotation.y=Math.atan2(-L.ux,L.us);mesh.position.set(L.x,(L.level-datum)/metres,-L.s);mesh.receiveShadow=true;scene.add(mesh)
  return {mesh,rd:L.reach/1.3,rt:L.reach/1.3}
 })
 scene.userData.lakes=lakes({scene},{lakes:list},{},scale>=.8)
 return {...land,floor,footing,snowCover,quality:scale=>{textureSize(pixels(scale));groundDetail(pixels(scale)).catch(error=>console.warn(error))}}
}
