// Scenery for the mapped trek from Chhomrong.
import {massif,loadGround,groundDetail} from './kit-ground.js'
import {loadModels} from './kit-models.js'
import {landscape,floor,footing,block} from './world.js'

const pixels=scale=>scale<1?512:1024
export async function classicScene(scene,scale){
 await Promise.all([loadModels(),loadGround(pixels(scale))])
 massif(scene,block,scale<.8?2:1)
 return {...landscape(scene),floor,footing,quality:scale=>groundDetail(pixels(scale)).catch(error=>console.warn(error))}
}
