// Scenery for the mapped trek from Chhomrong.
import {massif,loadGround,groundDetail,weights} from './kit-ground.js'
import {nearest,scale as metres} from './geography.js'
import {route} from './game.js'
import {loadModels,textureSize} from './kit-models.js'
import {landscape,floor,footing,block} from './world.js'

const pixels=scale=>scale<1?512:1024
// How much snow lies here, by the same rule that paints the ground.
function snowCover(x,s){
 const p=nearest(x,s)
 return Math.min(1,weights(x,floor(x,s),s,1,p.at,(p.h-route.start)/metres,p.distance)[7]/1.1)
}
export async function classicScene(scene,scale){
 textureSize(pixels(scale))
 await Promise.all([loadModels(),loadGround(pixels(scale))])
 massif(scene,block,scale<.8?2:1)
 return {...landscape(scene),floor,footing,snowCover,quality:scale=>{textureSize(pixels(scale));groundDetail(pixels(scale)).catch(error=>console.warn(error))}}
}
