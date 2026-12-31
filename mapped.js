// Mapped places and lines in game units. The files hold metres / 8, whatever the scale.
import places from './data/sites.json' with {type:'json'}
import lines from './data/valley.json' with {type:'json'}
import {scale} from './geography.js'
const k=8/scale
export const features={...lines,rivers:lines.rivers.map(line=>line.map(([x,s])=>[x*k,s*k]))}
export const mapped={
 buildings:places.buildings.map(([x,s,id])=>[x*k,s*k,id]),
 sites:Object.fromEntries(Object.entries(places.sites).map(([id,p])=>[id,{...p,x:p.x*k,s:p.s*k}]))
}
