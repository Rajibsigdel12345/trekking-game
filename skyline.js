import {cloudBanks} from './wayside.js'
import {flock} from './ranges.js'
import {kitSky} from './kit-sky.js'
import * as T from 'three'

// The kit sky surrounds the camera. Birds and valley cloud keep their places.
export function skyline(scene,renderer,sun){
 const sky=kitSky(scene,renderer,sun),birds=flock(scene),clouds=cloudBanks(scene),tint=new T.Color()
 return (pos,air,time,hour)=>{
  sky(pos,air,hour)
  birds(pos,time,air.night)
  tint.copy(scene.fog.color).lerp(new T.Color(1,1,1),air.night?0:.35)
  clouds(pos,air,time,scene.fog.density>0,tint)
 }
}
