// Buildings and flag lines from the kit's trail that the mapped data lacks.
import {Vector3} from 'three'
import {point,nearest,bearing} from './geography.js'
import mapped from './data/sites.json' with {type:'json'}
import {matrix,foundation} from './kit-models.js'

// Kit order through Chhomrong: model, metres along the kit's trail, metres to the side, width scale, half width.
const houses=[['house_a',14,8.2,.9,4.2],['house_b',35,-7.8,1,3.8],['house_c',57,8.6,.75,4.3],['lodge_blue',84,-8.2,.58,4.4],['house_a',106,8.2,.9,4.2],['house_b',143,8,1,3.8],['lodge_teal',160,-8,.85,4.3],
 ['house_c',26,21,.8,4.6],['house_a',50,22,.95,4.4],['house_b',78,-21,1,3.8],['house_a',98,23,.95,4.4],['house_b',124,21,1,3.8]]
export function street({ground,box,put,flags,objects,added}){
 const spot=(at,d)=>{const p=point(at),a=bearing(point(at-8),point(at+8));return {x:p.x+d*Math.cos(a),s:p.s-d*Math.sin(a)}}
 const free=(x,s,r,gap)=>nearest(x,s).distance>r+gap&&![...objects,...added].some(o=>(o.house||o.r>1)&&Math.hypot(o.x-x,o.s-s)<o.r+r+.4)
 for(const [name,t,side,wide,r] of houses)for(const shift of [0,24,-24,48,-48]){
  const at=(t-4)*5.6+shift
  if(at<96)continue
  const {x,s}=spot(at,side),p=nearest(x,s)
  if(!free(x,s,r,2.9))continue
  const level=ground(p.x,p.s),here=ground(x,s)
  if(Math.abs(here-level)>(Math.abs(side)>12?9:3.4))continue
  const y=Math.max(here,Math.min(level-.3,here+1.6)),turn=Math.atan2(p.x-x,s-p.s)
  put(name,matrix(x,y+.05,s,turn,wide,1,1),700)
  foundation(ground,box,x,y-.1,s,r*1.9,6.7,turn)
  added.push({x,s,r,house:true,kit:true})
  break
 }
 // A chorten beside the lower village path.
 for(const at of [690,720,660,750,630,780]){
  const {x,s}=spot(at,-4.7),p=nearest(x,s)
  if(!free(x,s,1.6,2.4))continue
  const y=Math.max(ground(x,s),ground(p.x,p.s)-.2)
  put('chorten',matrix(x,y,s,Math.atan2(p.x-x,s-p.s)),700)
  foundation(ground,box,x,y-.1,s,2.9,2.9,Math.atan2(p.x-x,s-p.s))
  added.push({x,s,r:1.6,kit:true})
  line([at,-4.7,y+4.1],[at-60,2.2],.5);line([at,-4.7,y+4.1],[at+72,2.2],.5)
  break
 }
 function pole(at,d,h=3.5){
  const {x,s}=spot(at,d),y=ground(x,s)
  box('timber',x,y+h/2-.2,s,.09,h+.5,.09)
  return new Vector3(x,y+h,-s)
 }
 function line(a,b,sag){
  const end=([at,d,y])=>{if(y===undefined)return pole(at,d);const {x,s}=spot(at,d);return new Vector3(x,y,-s)}
  flags.strand(end(a),end(b),sag)
 }
 // Flag lines across the path, where the kit hangs them.
 for(const [a,b] of [[130,225],[395,515]])line([a,2.2],[b,-2.5],.8)
 const temple=mapped.sites[1237496868].at
 line([temple-62,2.3],[temple-20,-2.4],.4);line([temple-20,-2.4],[temple+74,2.3],.6)
 line([17500,2.3],[17660,-2.5],.8)
 for(const at of [19700,20300])line([at,2.2],[at+130,-2.4],.8)
 // Full-size shrine and overhang need their real footprints.
 const shrine=mapped.sites[1237496868]
 added.push({x:shrine.x,s:shrine.s,r:3.1,kit:true})
}
