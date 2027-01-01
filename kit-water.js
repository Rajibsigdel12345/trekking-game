// Water for the kit treks and for the game's own ones in trails/ (these may list several rivers, on either side of the
// path: rivers:[{from,to,width,side:1}], side 1 is right). A trail says where a river, a side stream or a fall is; this finds the valley floor it
// runs on, cuts a bed that never climbs, and hands the lines to stream.js. Any new trek with the same lists
// (river, sideStreams, falls, cascade, bigFall, lakes) gets its water from here.
import {MathUtils} from 'three'
import {streams,pour,tumble,flooded} from './stream.js'
import {shore} from './shore.js'
import {fallWall} from './fallwall.js'
import {matrix,scenery} from './kit-models.js'

const {smoothstep,lerp}=MathUtils
// Gullies under the hanging bridges that the kit leaves dry. Every one has its stream.
const gullies={south:[{t0:216,t1:244,from:58,to:-62,width:2.7}],north:[{t0:74,t1:90,from:52,to:-40,width:2.2},{t0:568,t1:584,from:56,to:-40,width:2.4}],tilicho:[{t0:394,t1:410,from:54,to:-40,width:2.8}]}
export function kitWater(scene,world,trail,{height,pathX,pathY}){
 // The ground as it is drawn: one row of vertices to a metre, 59 across, closest together at the path.
 const rows=new Map(),across=59
 world.scene.traverse(o=>{
  const g=o.geometry;if(!g?.attributes.wb||g.attributes.position.count!==41*across)return
  for(let r=0;r<=40;r++){const t=Math.round(-g.attributes.position.getZ(r*across));if(!rows.has(t))rows.set(t,[]);rows.get(t).push([g,r*across])}
 })
 const first=Math.min(...rows.keys()),last=Math.max(...rows.keys())
 const column=(t,c)=>{const [g,k]=rows.get(t)[0],p=g.attributes.position;return [p.getX(k+c),p.getY(k+c)]}
 function onRow(t,x){
  const [g,k]=rows.get(Math.max(first,Math.min(last,t)))[0],p=g.attributes.position;let a=0,b=across-1
  while(b-a>1){const m=a+b>>1;if(p.getX(k+m)<=x)a=m;else b=m}
  const x0=p.getX(k+a),x1=p.getX(k+b);return lerp(p.getY(k+a),p.getY(k+b),Math.max(0,Math.min(1,(x-x0)/(x1-x0))))
 }
 const ground=(x,s)=>{const t=Math.floor(s),f=s-t;return lerp(onRow(t,x),onRow(t+1,x),f)}
 // The same ground before any bed was cut.
 const old=new Map([...rows.keys()].map(t=>[t,Float32Array.from({length:across},(_,c)=>column(t,c)[1])]))
 const oldRow=(t,x)=>{const v=old.get(Math.max(first,Math.min(last,t))),d=x-pathX(t);let c=0;while(c<across-2&&side[c+1]<=d)c++;return lerp(v[c],v[c+1],Math.max(0,Math.min(1,(d-side[c])/(side[c+1]-side[c]))))}
 const before=(x,s)=>{const t=Math.floor(s),f=s-t;return lerp(oldRow(t,x),oldRow(t+1,x),f)}
 const side=Array.from({length:across},(_,c)=>column(first,c)[0]-pathX(first))
 const soften=(list,n)=>{for(;n--;)list=list.map((v,i)=>i&&i<list.length-1?(list[i-1]+2*v+list[i+1])/4:v);return list}

 // The river: the lowest line of the gorge, smoothed. Where the valley floor humps it is cut by up to a metre
 // and a half; in front of a hump that is still too high, the valley fills with gravel.
 const rivers=(trail.rivers??[trail.river]).map(river=>{
  const from=Math.max(first,Math.ceil(river.from??trail.T_MIN)),to=Math.min(last,Math.ceil(river.to)),width=t=>typeof river.width==='function'?river.width(t):river.width,hand=river.side??-1
  if(to-from<20)return null
  // How far beside the path the water runs: less than nothing is left.
  let middle=[]
  for(let t=from;t<=to;t++){let best=1e9,at=0;for(let l=trail.gorge(t)-3;l<trail.gorge(t)+14;l+=.5){const y=height(pathX(t)+hand*l,-t);if(y<best){best=y;at=hand*l}}middle.push(at)}
  middle=soften(middle,30)
  const floor=middle.map((d,i)=>Math.min(...[-2,-1,0,1,2].map(k=>height(pathX(from+i)+d+k,-(from+i))))),half=middle.map((_,i)=>width(from+i)*.6)
  let up=-1e9;const filled=floor.map(y=>up=Math.max(up+.004,y));let down=1e9;const lowest=floor.slice();for(let i=floor.length;i--;)lowest[i]=down=Math.min(down,floor[i])
  const surface=soften(filled.map((y,i)=>Math.max(lowest[i],y-1.5)),4).map(y=>y+.25)
  return {from,to,middle,surface,half,silt:river.silt??.75,points:middle.map((d,i)=>({x:pathX(from+i)+d,s:from+i,y:surface[i],half:half[i]})).reverse(),most:1.7,rapid:.5}
 }).filter(Boolean)
 const riverAt=t=>rivers.find(r=>t>=r.from&&t<=r.to)??rivers.reduce((a,b)=>!a||Math.min(Math.abs(t-b.from),Math.abs(t-b.to))<Math.min(Math.abs(t-a.from),Math.abs(t-a.to))?b:a,null)
 const level=t=>{const r=riverAt(t);if(!r)return null;const i=Math.max(0,Math.min(r.middle.length-1,Math.round(t)-r.from));return {y:r.surface[i],d:r.middle[i],half:r.half[i]}}
 const courses=[...rivers]

 // Side streams, and the brook that tumbles through a gully: across the slope, down to the river.
 const cross=(start,end,find,wide,lift)=>{
  const list=[],way=start>end?-1:1;for(let d=start;(end-d)*way>0;d+=.8*way)list.push([d,find(d)])
  const t=soften(list.map(q=>q[1]),6);let low=1e9
  const points=list.map(([d],i)=>{const x=pathX(t[i])+d;return {x,s:t[i],y:low=Math.min(low-.004,ground(x,t[i])+lift),half:wide*(.9+.14*Math.sin(d*.6))}})
  // It ends in the river, wherever that is by now.
  const tail=points.at(-1),q=level(tail.s),rx=q&&pathX(tail.s)+q.d
  if(q&&(rx-tail.x)*way>0&&Math.abs(tail.x-rx)<26){const n=Math.ceil(Math.abs(tail.x-rx)/.8);for(let i=1;i<=n;i++){const x=lerp(tail.x,rx,i/n);points.push({x,s:tail.s,y:low=Math.max(q.y,Math.min(low-.004,ground(x,tail.s)+lift)),half:tail.half})}}
  return points
 }
 for(const S of [...trail.sideStreams??[],...gullies[trail.id]??trail.gullies??[]]){
  const lowest=d=>{let best=1e9,at=0;for(let t=S.t0;t<S.t1;t+=.5){const y=height(pathX(t)+d,-t);if(y<best){best=y;at=t}}return at}
  courses.push({silt:.12,points:cross(S.from,S.to,lowest,S.width*.75,.2),most:2.6})
 }
 if(trail.cascade){const C=trail.cascade;courses.push({silt:.12,points:cross(C.from,C.to,d=>C.t-Math.sin(d*.16)*1.5*smoothstep(Math.abs(d),4,14),1.25,.3),most:2.4})}
 const aside=(x,s)=>Math.abs(x-pathX(s))
 // Below a bridge the water runs on; elsewhere the strip people walk on is left alone.
 const high=s=>trail.BRIDGES.some(b=>s>b.t0+5&&s<b.t0+b.length-5),low=s=>(trail.brooks??[]).some(t=>Math.abs(s-t)<3.3),under=s=>high(s)||low(s)
 for(const c of courses)Object.assign(c,tumble(c.points,{calm:q=>aside(q.x,q.s)<3&&!high(q.s),most:c.most,rapid:c.rapid}),{given:c.points})

 // No trail is trodden on the ground under a bridge.
 for(const [t,parts] of rows)if(trail.BRIDGES.some(b=>t>b.t0+1&&t<b.t0+b.length-1)||low(t))for(const [g,k] of parts)for(let c=0;c<across;c++)if(Math.abs(side[c])<3.1){
  let from=c;while(Math.abs(side[from])<3.1)from+=side[c]<0?-1:1
  for(const w of [g.attributes.wa,g.attributes.wb])for(let m=0;m<4;m++)w.array[(k+c)*4+m]=w.array[(k+from)*4+m]
  g.attributes.wa.needsUpdate=g.attributes.wb.needsUpdate=true
 }
 // Cut the beds into the drawn ground.
 const beds=new Map(),key=(x,s)=>Math.floor(x/2)+8192*Math.floor(s/2)
 courses.slice(rivers.length).forEach(c=>c.given.forEach((q,i)=>{for(let a=-2;a<3;a++)for(let b=-2;b<3;b++){const k=key(q.x+a*2,q.s+b*2);if(!beds.has(k))beds.set(k,[]);beds.get(k).push([q,c.bed[i],c.level[i]])}}))
 // What the water makes of height h at a place: new height, and how far it is washed down to gravel.
 function washed(x,s,h){
  let y=h,bare=0
  const shape=(dist,bed,top,half,fill,keep)=>{
   const deep=.35+half*.13,bowl=bed-deep*(1-smoothstep(dist,half*.4,half+.25))
   let v=dist<half+.25?Math.min(y,bowl):Math.min(y,bed+.05+(dist-half)*1.15)
   const bank=dist<half+.25?bowl:top+.16+.12*Math.sin(x*1.3+s*.9)-Math.max(0,dist-half-fill)*.7
   v=Math.max(v,bank);y=lerp(y,v,keep);bare=Math.max(bare,keep*(1-smoothstep(dist,half+.6,half+2.6)),v>h+.4?keep*.9:0)
  }
  const keep=under(s)?1:smoothstep(aside(x,s),2.6,4.6)
  if(keep)for(const r of rivers){const i=Math.round(s)-r.from;if(i<0||i>=r.middle.length)continue;const k=r.given.length-1-i,dist=Math.abs(x-r.given[k].x);if(dist<44)shape(dist,r.bed[k],r.level[k],r.half[i],40,keep)}
  let near=null,least=6
  for(const [q,bed,top] of beds.get(key(x,s))??[]){const d=Math.hypot(q.x-x,q.s-s);if(d<least){least=d;near=[q,bed,top]}}
  if(keep&&near&&least<near[0].half+2.2)shape(least,near[1],near[2],near[0].half,.5,keep)
  return [y,bare]
 }
 const changed=new Set()
 let lane=0,runs=null
 for(const [t,parts] of rows){
  const r=rivers.find(r=>t>=r.from&&t<=r.to),i=r&&t-r.from,has=!!r;if(r!==runs){runs=r;lane=0}
  // Slide the five vertices nearest to the river onto its bed and banks, so that the coarse grid follows it.
  const xs=side.map(d=>pathX(t)+d)
  if(has){
   const c=r.middle[i];if(!lane||Math.abs(side[lane]-c)>Math.abs(side[lane+1]-side[lane-1])*.45)lane=side.reduce((b,d,k)=>Math.abs(d-c)<Math.abs(side[b]-c)?k:b,3)
   const h=r.half[i],spots=[-h-1.7,-h*.55,0,h*.55,h+1.7]
   if(side[lane+3]>c+spots[4]+.3&&side[lane-3]<c+spots[0]-.3)spots.forEach((d,k)=>{xs[lane-2+k]=pathX(t)+c+d})
  }
  for(const [g,k] of parts){
   const p=g.attributes.position,wa=g.attributes.wa,wb=g.attributes.wb
   for(let c=0;c<across;c++){
    const x=xs[c],moved=Math.abs(x-p.getX(k+c))>.001,h=moved?height(x,-t):p.getY(k+c),[y,bare]=washed(x,t,h)
    if(!moved&&Math.abs(y-h)<.001&&!bare)continue
    p.setX(k+c,x);p.setY(k+c,y);changed.add(g);g.userData.wet=true
    if(bare){for(const w of [wa,wb])for(let m=0;m<4;m++)w.array[(k+c)*4+m]*=1-bare;wa.array[(k+c)*4+3]+=bare}
   }
  }
 }
 // Light on the new banks. Neighbouring pieces of ground share a row, so both see the same neighbours.
 for(const [t,parts] of rows)for(const [g,k] of parts)if(changed.has(g)){
  const n=g.attributes.normal,wa=g.attributes.wa,wb=g.attributes.wb,a=rows.has(t-1)?t-1:t,b=rows.has(t+1)?t+1:t
  for(let c=1;c<across-1;c++){
   const [x0,y0]=column(t,c-1),[x1,y1]=column(t,c+1),[x,y]=column(t,c)
   if(Math.abs(y-height(x,-t))<.02&&Math.abs(y0-height(x0,-t))<.02&&Math.abs(y1-height(x1,-t))<.02)continue
   const gx=(y1-y0)/(x1-x0),gz=-(onRow(b,x)-onRow(a,x))/(b-a||1),l=Math.hypot(gx,1,gz);n.setXYZ(k+c,-gx/l,1/l,-gz/l)
   // Gravel does not cling to a wall: there the rock shows.
   const wall=smoothstep(1/l,.72,.5),pebbles=wa.array[(k+c)*4+3];wa.array[(k+c)*4+3]=pebbles*(1-wall);wb.array[(k+c)*4]+=pebbles*wall
  }
 }
 for(const g of changed){for(const a of ['position','normal','wa','wb'])g.attributes[a].needsUpdate=true;g.computeBoundingSphere()}
 // Whatever stood there moves with the ground; what would stand in the water goes.
 for(const {G} of world.chunks)G.traverse(o=>{
  if(!o.isInstancedMesh)return
  const m=o.instanceMatrix.array;let any=false
  for(let i=0;i<o.count;i++){
   const x=m[i*16+12],s=-m[i*16+14];if(aside(x,s)<2.6&&!under(s))continue
   const h=height(x,-s),bare=washed(x,s,h)[1],move=ground(x,s)-before(x,s);if(Math.abs(move)<.03&&!bare)continue
   m[i*16+13]+=move;any=true
   if(bare>.75&&!/boulder|crag|hoodoo/.test(o.parent.name))for(let k=0;k<11;k++)m[i*16+k]=0
  }
  // Big stones rest on the lowest ground under them.
  if(/^boulder/.test(o.parent.name))for(let i=0;i<o.count;i++){
   const k=i*16,x=m[k+12],s=-m[k+14],size=Math.hypot(m[k],m[k+1],m[k+2]);if(size<.7)continue
   const r=size*.45,low=Math.min(...[[r,0],[-r,0],[0,r],[0,-r]].map(([a,b])=>ground(x+a,s+b)))+size*.12;if(low<m[k+13]){m[k+13]=low;any=true}
  }
  if(any){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()}
 })

 const lines=courses.map(({silt,points})=>({silt,points,free:true}))
 const cliffs=[]
 // Falls down a cliff end in the river below them.
 for(const [t,w,top,wob,end=33,s=-1] of trail.falls??[]){
  const points=[],q=level(t),down=q&&q.d*s>0,stop=down?Math.abs(q.d):end;let low=1e9
  for(let l=top;l>stop;l-=.8){const tt=t+(Math.sin(l*.13+wob)*1.6+Math.sin(l*.41+wob*3)*.5),x=pathX(tt)+s*l;points.push({x,s:tt,y:low=Math.min(low-.01,ground(x,tt)+.22),half:w*(.6+.4*(top-l)/(top-stop))})}
  const {points:line,drops}=tumble(points,{proud:true,most:7})
  if(down)for(const p of line)p.y=Math.max(p.y,q.y)
  lines.push({silt:.1,points:line,free:true});cliffs.push(drops)
 }
 if(trail.wall){
  const [[skin]]=rows.values(),{mesh,lines:falls}=fallWall(world.scene.children.find(o=>o.geometry===skin[0])?.material??world.chunks[0].G.children.find(o=>o.geometry?.attributes.wb).material,trail.wall,{pathX,pathY,ground:(x,s)=>{const q=level(s),y=ground(x,s);return q&&Math.abs(x-pathX(s)-q.d)<q.half+3?Math.max(y,q.y):y}})
  world.scene.add(mesh);lines.push(...falls)
 }
 if(trail.bigFall)lines.push(...cliffFall(trail.bigFall,trail,{pathX,pathY}))
 streams(scene,lines);pour(scene)

 // Lakes are drawn by lake.js; feet only need to know how high they stand beside the path.
 for(const L of trail.lakes??[]){
  const top=pathY(L.t)-L.drop,k=L.box?1:1.3
  for(let s=Math.max(first,L.t-L.rt*k);s<Math.min(last,L.t+L.rt*k);s+=.45)for(let d=Math.max(-20,L.d-L.rd*k);d<Math.min(20,L.d+L.rd*k);d+=.45){
   if(L.shore?L.shore(s,d)>1.13:!L.box&&Math.hypot((s-L.t)/L.rt,(d-L.d)/L.rd)>1.3)continue
   const x=pathX(L.t)+d;if(height(x,-s)<top)flooded(x,s,top)
  }
 }
 let seed=6151;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,props=scenery(scene)
 const pale=!!trail.boulders,kinds=pale?['boulder_pale_a','boulder_pale_b','boulder_a']:['boulder_a','boulder_b','boulder_c']
 courses.forEach((c,i)=>shore(props.put,ground,c,rnd,{free:aside,kinds,ledge:pale?'boulder_pale_a':'boulder_big',far:i>=rivers.length?120:200,least:i>=rivers.length?0:.9}))
 // Rock ledges that carry the falls out from the cliff.
 for(const drops of cliffs)for(const {x,s,y,dx,ds,half} of drops){
  const turn=Math.atan2(dx,-ds),wide=half*2.6+1
  props.put('boulder_big',matrix(x-dx*1.5,y-1.1,s-ds*1.5,turn+rnd()*.5,wide*.8,1.5+rnd()*.6,2.6),300)
  for(const k of [-1,1])props.put('boulder_'+'abc'[Math.floor(rnd()*3)],matrix(x+ds*k*half*1.7-dx*.8,y-.35,s-dx*k*half*1.7-ds*.8,rnd()*6.28,1+rnd()*.8,.9+rnd()*.6,1.1+rnd()*.6),220)
 }
 props.finish()
 return {props,ground,courses}
}
// The kit's great fall stands in front of a rock model: a thin fall high up, then the heavy one over its lip.
function cliffFall(F,trail,{pathX,pathY}){
 const ox=pathX(F.t)+F.d,oy=pathY(F.t)+F.base,at=(right,up,out,half)=>({x:ox-out,s:F.t-right,y:oy+up,half}),[a,b,thin]=F.upper,lip=12.05,w=F.width
 const upper=[],lower=[]
 for(let i=0;i<=26;i++){const u=i/26;upper.push(at(lerp(a[0],b[0],u),a[1]+(b[1]-a[1])*u*u,lerp(a[2],b[2],u)+.25*Math.sqrt(u),thin*(.75+.35*u)))}
 for(let i=0;i<5;i++)lower.push(at(-.12+.07*i/5,lip+.14-i*.01,lerp(-5.2,-2.7,i/5),w*(.85+.3*i/5)))
 for(let i=0;i<=44;i++){const u=i/44;lower.push(at(lerp(-.05,-.5,u),lip+.1-(lip+.25)*u*u,-2.7+3.7*u,w*(1.15+.5*u)))}
 for(let i=1;i<5;i++)lower.push(at(-.5,-.15-i*.02,1+i*.45,w*1.65))
 return [{silt:.05,points:upper,free:true,heavy:true},{silt:.05,points:lower,free:true,heavy:true}]
}
