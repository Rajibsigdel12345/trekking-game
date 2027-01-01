// What the game's own treks share. A trek is written in the kit's trail format (see kit/trails/); this fills in the
// parts that are the same everywhere, so that a trail file only says what is special about its valley.
import {smooth,line,lerp,fbm,zone,clamp} from '../kit/util.js'
import {pathY} from '../kit/terrain.js'
import {roomFor} from '../fallwall.js'
export {smooth,line,lerp,fbm,zone,clamp}

// Length along the path and depth of the houses, as in kit/world.js.
const size={house_a:[8.7,7.4],house_b:[7.1,7],house_c:[10.9,7.6],lodge_blue:[14.6,7.1],lodge_teal:[9.6,7.1],lodge_red:[16.6,7.1],hut_wood:[7.8,4.4],tea_stall:[4,3],stone_lodge:[11,10.4],tin_toilet:[2.4,1.8],
 khangsar_a:[9,7],khangsar_b:[7.5,6.5],khangsar_c:[11.5,7],gumba:[14,8.5],lodge_green:[12.4,5.4],lodge_glass_blue:[16.4,6.6],lodge_glass_pink:[13.4,6.6],lodge_glass_gold:[11.4,6.6],stone_hall:[11.5,4.4]}
// Houses in a row on one side (1 right, -1 left) or both, facing the path. far: how much further back the row stands.
export function street(t0,t1,kinds,{sides=[-1,1],gap=2.2,far=0,free=[]}={}){
 const list=[]
 for(const s of sides){
  let t=t0+(s>0?1.5:0),i=s>0?1:0
  while(true){
   const name=kinds[i++%kinds.length],[long,deep]=size[name];if(t+long>t1)break
   const bar=free.find(([a,b,side])=>(!side||side===s)&&t+long>a&&t<b);if(bar){t=bar[1];continue}
   list.push([name,+(t+long/2).toFixed(1),+(s*(deep/2+4.5+far+(i*7%5)*.12)).toFixed(1)]);t+=long+gap+(i*3%4)*.7
  }
 }
 return list
}
// Whether a place lies in one of these fields, or so near its edge.
const inField=(list,t,d,edge)=>list.some(([from,to,side,near,far])=>t>from-edge&&t<to+edge&&d*side>near-edge&&d*side<far+edge)
// A string of prayer flags over the path, from t to t+long.
export const over=(t,long=20,h=3.7,sag=.8,d=2.4)=>[[t,-d,h],[t+long,d,h-.1],sag]
// Flags along both cables of a hanging bridge.
export const railFlags=(b,h0=1.14,up=.9)=>[-.86,.86].flatMap(s=>[0,1,2,3,4,5].map(k=>{const n=6,a=k/n,c=(k+1)/n,h=u=>h0+up*(2*u-1)**4-4*b.sag*u*(1-u);return [[b.t0+a*b.length+.5,s,h(a)],[b.t0+c*b.length-.5,s,h(c)],.06,0]}))
export const near=(d,k)=>Math.abs(d)<k
const none=()=>0

/* o.swap(t): 0 the valley lies on the left of the path (as in the kit), 1 it lies on the right.
   o.drop(t): how deep the valley floor lies under the path, o.gorge(t): how far away it is, o.rise(t): slope of the hillside.
   o.forest, o.high (alpine meadow), o.scree, o.snow, o.wide (open gravel between houses), o.terrace (stepped village), o.steps (staircase): 0 to 1. */
export function trek(o){
 const {forest=none,high=none,scree=none,snow=none,wide=none,terrace=none,steps=none,swap=none,rise,drop,gorge,farBank=()=>.8,bumps=()=>.8}=o
 const logs=(o.things??[]).filter(q=>q[0]==='log_bridge').map(q=>q[1]),brooks=logs.map(t=>t+3.7)
 const dry=o.dry??0,kerb=o.kerb??(t=>1-wide(t)*.9),lastTree=o.treeEnd??1e9
 const T={
  layers:{snow:'snow'},stretch:1,faceDetail:.35,sunTurn:0,BRIDGES:[],short:{},faceCamp:()=>null,props:[],flags:[],falls:[],sideStreams:[],lakes:[],scatter:[],rows:[],
  rise,gorge,bumps,villageAt:terrace,stairs:steps,road:wide,forestAt:forest,dropAt:drop,kerb,farBank,
  keepRight:t=>swap(t)>.5?gorge(t)+23:48,
  river:o.river??{to:-1e9,width:4},
  carve(y,q){
   const {t,l,r,gw}=q,k=swap(t)
   if(k>0){
    // The same cross-section, mirrored.
    const here=r*rise(t)+.4*(1-Math.exp(-r*1.8))*kerb(t)-drop(t)*smooth(0,gw,l)+Math.max(l-gw-9,0)*farBank(t)
    const there=l*rise(t)+.4*(1-Math.exp(-l*1.8))*kerb(t)-drop(t)*smooth(0,gw,r)+Math.max(r-gw-9,0)*farBank(t)
    y+=(there-here)*k
   }
   if(o.shape)y=o.shape(y,q)
   // A side brook has cut a gully where a log bridge crosses it, so that the water runs well below the boards.
   for(const at of brooks){const a=Math.abs(t-at);if(a<4.4){const [up,down]=k>.5?[l,r]:[r,l];y-=1.75*smooth(4.2,1.5,a)*smooth(13,3,up)*smooth(15,7,down)}}
   // Fields are level across and follow the path along; the slope above and below them turns into a bank.
   for(const [from,to,side,near,far] of o.fields??[]){
    const a=q.d*side;if(t<from-3||t>to+3||a<near-1.5||a>far+3)continue
    const k=smooth(from-3,from-.4,t)*smooth(to+3,to+.4,t)*smooth(near-1.5,near-.2,a)*smooth(far+3,far+.2,a),step=near+(far-near)*.5
    y=lerp(y,side>0?.18+smooth(step-1,step+1,a)*(far-near)*rise(t)*.45:-.12-.02*(a-near),k)
   }
   return o.wall?roomFor(o.wall,t,o.wall.side<0?l:r,y,pathY):y
  },
  cover(q){
   const {t,ad,n,n2}=q,f=forest(t)*(1-.92*wide(t)),h=high(t),s=scree(t),sn=snow(t)
   // Between the houses turf grows wherever feet do not keep the gravel open.
   const turf=smooth(-.42,-.08,n+n2*.5)*smooth(1.1,2.3,ad+n2*.8)*wide(t),w=wide(t)*(1-.85*turf)
   const c={forest:f*(1-s),grass:(1-f)*(1-h)*(1-s)*(1-w*.5)*(1-dry),high:Math.max(h,dry*(1-f)*.7)*(1-s*.8),camp:Math.min(1,s+w*.9),rockAt:lerp(.62,.5,s),bare:0,
    snow:sn>0?smooth(.42,.1,-(n+n2*.15)*.8-(sn-.5)*1.1+.2)*smooth(0,.12,sn):0,snowPath:sn*.55,path:lerp(1,.45,sn)*(1-.9*turf)*(o.pathEnd?smooth(o.pathEnd+4,o.pathEnd,t):1)}
   return o.paint?o.paint(c,q):c
  },
  slabs:[-1e9,1e9],edges:[-1e9,1e9],
  keep:(t,s)=>terrace(t)>.5?s>.1:steps(t)>.5?1:s>.12?.9*(1-high(t)*.55)*(1-snow(t)*.6):forest(t)>.4?.4:.08,
  edgeSkip:t=>wide(t)>.3||terrace(t)>.5?.85:steps(t)>.5?.15:scree(t)>.5?.62:forest(t)>.4?.35:.62,
  walls:t=>terrace(t)>.7,
  highAt:t=>high(t)>.5||scree(t)>.5,grassAt:t=>(1-high(t))*(1-scree(t))*(1-wide(t)*.6)*(1-dry*.8)*(forest(t)<.5?.9:.5),
  rocks:t=>14+scree(t)*80+high(t)*16-wide(t)*8,rockSize:t=>1.6+high(t)*1.1,
  tussockAt:t=>Math.max(high(t),dry*.7)*(1-scree(t)*.85)*(1-snow(t)*.7)*(1-wide(t)*.7),
  shrubThin:t=>Math.min(1,scree(t)+high(t)*.55+wide(t)*.6+snow(t)),shrubEnd:o.shrubEnd??1e9,
  treeThin:t=>1-forest(t)*(1-wide(t)*.75),treeEnd:lastTree,farThin:t=>1-Math.min(1,(o.farForest??forest)(t)),farEnd:o.farEnd??lastTree,plantEnd:o.plantEnd??1e9,cliff:null,
  noTree:()=>false,kinds:(t,pick)=>pick(['pine','fir','pine','rhodo']),
  sound:t=>[.05+.14*Math.max(high(t),scree(t)),o.water?.1*o.water(t):0],
  sideRoom:t=>wide(t)>.6?5.2:terrace(t)>.5?1.6:swap(t)>.5?5:2.4,rightRoom:t=>wide(t)>.6?5.2:terrace(t)>.5?3:swap(t)>.5?2.4:6
 }
 delete o.river
 // River boulders are strewn over a whole gully: none of them on the path, and none on the boards of a bridge.
 if(o.boulders){const {boulderFree}=o;o.boulderFree=(t,d)=>!!boulderFree?.(t,d)||Math.abs(d)<(logs.some(a=>t>a-4&&t<a+11.4)?4.6:3.6)}
 // No steps and no ferns on the boards of a log bridge.
 if(logs.length){const {bare}=o;o.gaps=[...o.gaps??[],...logs.map(t=>[t-1.1,t+8.5])];o.bare=(t,d)=>!!bare?.(t,d)||Math.abs(d)<1.7&&logs.some(a=>t>a-1.1&&t<a+8.5)}
 // Nothing wild grows in a field, a low wall stands in front of it, and nobody walks through the crops.
 if(o.fields){
  const {bare,noTree}=o,left=o.sideRoom??T.sideRoom,right=o.rightRoom??T.rightRoom,room=(t,s,wide)=>o.fields.reduce((m,[a,b,side,near])=>side===s&&t>a-1&&t<b+1?Math.min(m,near-1.35):m,wide)
  o.bare=(t,d)=>!!bare?.(t,d)||inField(o.fields,t,d,.8);o.noTree=(t,d)=>!!noTree?.(t,d)||inField(o.fields,t,d,2.5)
  o.sideRoom=t=>room(t,-1,left(t));o.rightRoom=t=>room(t,1,right(t));o.rows=[...o.rows??[],...o.fields.map(([a,b,side,near])=>['low_wall',a,b,2.05,side*(near-.62)])]
 }
 // The houses on the slope above and below a street stand in the open.
 if(o.town){const {noTree}=o;o.noTree=(t,d)=>!!noTree?.(t,d)||o.town.some(([a,b,near,far])=>t>a-6&&t<b+6&&d>Math.min(near,far)-9&&d<Math.max(near,far)+9)}
 const R=Object.assign(T,{place:t=>{let name=o.places[0][1];for(const [at,n] of o.places)if(t>=at)name=n;return name}},o)
 for(const k of ['forest','high','scree','snow','wide','terrace','steps','swap','drop','shape','paint','water','dry','places','farForest','pathEnd'])if(!['stairs'].includes(k))delete R[k]
 return R
}
