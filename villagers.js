// The people who live along the path. Before the houses of every village an old man turns his prayer wheel, a woman
// cleans grain on a flat basket, and the keeper of a lodge calls the trekker in for tea. They have the bodies and the
// clothes of the other people (people.js) but stay where they are, so three of them do for all villages of a trek:
// they are always in the one the trekker is near to. At night and in rain or snow they are indoors.
import * as T from 'three'
import {person,wicker,blossoms} from './people.js'
import {motion,gait} from './locomotion.js'
import * as words from './stories.js'

const {clamp,smoothstep}=T.MathUtils,kinds=['Didi','Hajurba','Aama']
const solid=(g,o)=>{const m=new T.Mesh(g,new T.MeshStandardMaterial(o));m.castShadow=m.receiveShadow=true;return m}
const turned=(points,parts=28)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),parts)

const cane=(a,b)=>{const t=wicker();t.repeat.set(a,b);return t}
// A round stool of cane.
function stool(){
 const m=solid(turned([[0,.285],[.165,.285],[.18,.27],[.172,.235],[.135,.15],[.165,.05],[.185,.0],[0,0]]),{map:cane(12,5),roughness:.9});m.position.set(0,0,.05);return m
}
// The wheel turns on its stick and pulls a small weight round with it.
function prayerWheel(){
 const g=new T.Group(),drum=new T.Group(),brass={color:'#b98a3c',metalness:.75,roughness:.38},copper={color:'#8d4a2a',metalness:.6,roughness:.45}
 const stick=solid(new T.CylinderGeometry(.0085,.0095,.24,10),{color:'#4a2c1a',roughness:.7});stick.position.y=-.02;g.add(stick)
 drum.position.y=.14;g.add(drum);drum.add(solid(new T.CylinderGeometry(.041,.041,.066,24),copper))
 for(const y of [-.033,-.011,.011,.033]){const r=solid(new T.TorusGeometry(.0415,.0028,8,26),brass);r.rotation.x=Math.PI/2;r.position.y=y;drum.add(r)}
 const top=solid(turned([[.043,0],[.038,.012],[.014,.02],[.008,.034],[0,.038]],20),brass);top.position.y=.034;drum.add(top)
 const cord=solid(new T.CylinderGeometry(.0014,.0014,.05,5),brass);cord.rotation.z=Math.PI/2;cord.position.set(.066,-.004,0);drum.add(cord)
 const ball=solid(new T.SphereGeometry(.0085,10,8),brass);ball.position.set(.094,-.006,0);drum.add(ball)
 return {object:g,drum}
}
// The flat basket, with grain that flies up and falls back on it.
function basket(light){
 const g=new T.Group(),dish=solid(turned([[0,0],[.24,0],[.29,.035],[.305,.05],[.297,.052],[.236,.012],[0,.012]],36),{map:cane(20,7),roughness:.92,side:T.DoubleSide});g.add(dish)
 const heap=solid(new T.SphereGeometry(1,24,8,0,Math.PI*2,0,Math.PI/2),{color:'#c9a456',roughness:1});heap.scale.set(.17,.022,.15);heap.position.set(0,.011,.03);g.add(heap)
 const n=light?0:70,at=new Float32Array(n*3),seeds=Array.from({length:n},()=>[Math.random(),Math.random(),Math.random(),Math.random()]),cloud=new T.BufferGeometry();cloud.setAttribute('position',new T.BufferAttribute(at,3))
 const grain=new T.Points(cloud,new T.PointsMaterial({color:'#dcbb70',size:.007,sizeAttenuation:true}));grain.frustumCulled=false;if(n)g.add(grain)
 return {object:g,heap,toss(phase){
  // phase: 0 to 1 through one throw; the grain leaves at the start and is back at .6.
  const k=clamp(phase/.6,0,1),up=4*k*(1-k);heap.scale.y=.022-.012*up
  seeds.forEach(([a,b,c,d],i)=>{const q=a*6.283,r=Math.sqrt(b)*.16;at[i*3]=r*Math.cos(q)*(1+up*.35);at[i*3+1]=.03+up*(.05+.17*c);at[i*3+2]=.03+r*Math.sin(q)*.85-up*.05*d});cloud.attributes.position.needsUpdate=n>0
 }}
}
// Cloth that hangs from the waist to the ankles: how wide it is at each height, and its folds. front is towards -z.
function hanging(high,low,wide,more,color){
 const rows=14,cols=Math.round(wide*11),at=[],uv=[],index=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const y=high+(low-high)*j/rows,k=clamp((.99-y)/.85,0,1),a=(i/cols-.5)*wide,r=.158+.062*smoothstep(k,0,.2)+.036*k+more+(.004+.013*k)*Math.sin(a*9+1.3*Math.sin(a*2))*(wide>6?1:.55)
  at.push(r*Math.sin(a),y,-r*Math.cos(a)*(.84+.08*k)-.004);uv.push(i/cols,1-j/rows)
  if(i<cols&&j<rows){const q=j*(cols+1)+i;index.push(q,q+1,q+cols+1,q+1,q+cols+2,q+cols+1)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(at,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals()
 return solid(g,{...color,roughness:.95,side:T.DoubleSide})
}
function skirt(color,print){
 const map=print?blossoms(color):null;map?.repeat.set(9,6);const g=new T.Group(),m=hanging(1.0,.135,Math.PI*2,0,map?{map}:{color});g.add(m)
 // A woven band at the hem and a long sash round the waist.
 const hem=hanging(.19,.13,Math.PI*2,.0035,{color:'#8d6b35'});g.add(hem)
 const sash=solid(new T.TorusGeometry(1,.17,10,40),{color:'#b9843f',roughness:1});sash.scale.set(.172,.145,.20);sash.rotation.x=Math.PI/2;sash.position.y=.985;g.add(sash);return g
}
// The striped apron of the mountain women.
function apron(){
 const c=document.createElement('canvas'),n=c.width=c.height=128,g=c.getContext('2d'),ink=['#8c2f3a','#d8b04a','#2f5d62','#e6dcc6','#3f6b3a','#b5602e','#4a3560','#c98aa0']
 for(let y=0,i=0;y<n;i++){const h=3+(i*7)%5;g.fillStyle=ink[(i*5)%8];g.fillRect(0,y,n,h);y+=h}
 g.fillStyle='rgba(20,14,12,.55)';g.fillRect(41,0,2,n);g.fillRect(85,0,2,n);for(let i=0;i<900;i++){g.fillStyle='rgba(0,0,0,.10)';g.fillRect(Math.random()*n,Math.random()*n,2,1)}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return hanging(.975,.36,1.75,.012,{map})
}

// sites: [{x,s}], the villages. places(site): where somebody could stand or sit there, [{x,s,yaw,off,shelter}]: off is the distance
// to the path, shelter how well a wall covers the back. talk: the stage of folk.js. others: everybody the trekker must walk round.
export function villagers(scene,hero,{sites,places,surface,others,talk,you,trek,light=false}){
 const goal=words.goals[trek]??words.goals.classic,used=new Map(),found=new Map(),called=new Map()
 const cast=kinds.map(kind=>{const m=person(scene,hero,kind);m.kind=kind;m.here=false;m.far=1e9;others.push(m.body);return m}),[didi,old,aama]=cast
 const reach=light?60:100;let time=0,site=null,look=0
 const pick=list=>{const lines=[...list].sort((a,b)=>(used.get(a)??0)-(used.get(b)??0))[0];used.set(lines,time+1);return lines.map(([who,ne,en])=>[who,ne.replace('{goal}',goal[0]),en.replace('{goal}',goal[1])])}
 // Each of them has something to do.
 const seat=stool(),wheel=prayerWheel(),tray=basket(light);old.root.add(seat,wheel.object);aama.root.add(tray.object)
 {const a=apron();for(const [m,...worn] of [[didi,skirt('#3a2030'),a],[aama,skirt('#2f4a3c',true)]]){m.root.add(...worn);m.root.updateMatrixWorld(true);for(const w of worn)m.waist(w)}}
 old.seat={high:.435,lean:.16}
 let turnedBy=0,waving=0
 old.task=({body,spot,dir,t,dt,k})=>{
  const down=old.feet??[0,0]
  for(const i of [0,1]){const s=i?1:-1;body.step(i,spot(s*.15,.121+down[i],i?-.43:-.36),dir(s*.16,0,-1),dir(s*.34,.9,-1))}
  const knee=body.legs[0].lower.o.getWorldPosition(new T.Vector3());old.root.worldToLocal(knee)
  body.hold(0,spot(knee.x+.01,knee.y+.075,knee.z-.03),dir(.1,-.3,-1),dir(0,-1,.35),dir(-.8,-.35,.7),.3,.07,.02)
  // The hand hardly moves; the weight keeps the drum going.
  turnedBy-=dt*4.6*(1-.75*k);const a=turnedBy,x=.20+.010*Math.cos(a),y=.80+.05*k,z=-.31+.010*Math.sin(a)
  body.hold(1,spot(x,y,z),dir(-.45,.25,-1),dir(-1,0,.3),dir(.65,-1,.45),1,.075,.024)
  wheel.object.position.set(x,y+.03,z);wheel.object.rotation.set(-.10+.05*Math.sin(a),0,.06+.05*Math.cos(a));wheel.drum.rotation.y=a
 }
 aama.task=({body,spot,dir,t,k,say})=>{
  // Three throws, then a look at what is left.
  const c=(t*.78)%4,busy=c<3&&k<.05&&say<.4?1:0;aama.work=(aama.work??0)+(busy-(aama.work??0))*.08
  const p=c%1,w=aama.work,lift=w*(.055*Math.sin(p*6.283)-.02*Math.sin(p*12.566)),tip=.12+w*.26*Math.sin(p*6.283+.7),y=1.0+lift-.05*k,z=-.40
  tray.object.position.set(0,y,z);tray.object.rotation.set(-tip,0,.03*Math.sin(t*1.3));tray.toss(busy?p:1)
  for(const i of [0,1]){const s=i?1:-1;body.hold(i,spot(s*.283,y+.03,z+.06),dir(-s*.12,.18,-1),dir(-s,.25,0),dir(s*.55,-1,.35),.72,.07,.022)}
 }
 didi.task=({body,spot,dir,t,dt,k,say})=>{
  waving=clamp(waving+(didi.wave>0?dt:-dt)*2.6,0,1);didi.wave=Math.max(0,(didi.wave??0)-dt);const w=smoothstep(waving,0,1)*(1-k);if(w<.004)return
  const parts=[body.arms[1].upper.o,body.arms[1].lower.o,body.arms[1].hand.o,...body.arms[1].fingers.map(f=>f.o)],keep=parts.map(o=>o.quaternion.clone()),s=Math.sin(t*8.5)
  body.hold(1,spot(.33+.05*s,1.60,-.17),dir(.05+.32*s,1,-.12),dir(0,.1,-1),dir(1,-.7,.25),.08,.07,.02);parts.forEach((o,i)=>o.quaternion.slerpQuaternions(keep[i],o.quaternion.clone(),w))
 }
 function settle(at){
  site=at;const list=found.get(at)??places(at);found.set(at,list)
  // The best place, with a wall behind, is the old man's; the keeper stands nearest to the path.
  let free=[...list];const take=by=>{const q=free.length?free.reduce((a,b)=>by(b)<by(a)?b:a):null;free=free.filter(a=>Math.hypot(a.x-q.x,a.s-q.s)>3.4);return q}
  const got=[take(q=>q.off),take(q=>-q.shelter),light?null:take(q=>q.off)]
  cast.forEach((m,i)=>{
   const q=got[i];m.home=q;m.here=false;m.root.visible=false;m.body.r=0;if(!q)return
   m.x=q.x;m.s=q.s;m.yaw=q.yaw;m.m=motion();gait(m.m,1/60,m,m.yaw,0,0,false,surface,m.size)
   const y=surface(q.x,q.s),c=Math.cos(q.yaw),n=Math.sin(q.yaw),foot=(x,z)=>clamp((surface(q.x+m.size*(x*c-z*n),q.s+m.size*(-x*n-z*c))-y)/m.size,-.16,.2)
   m.feet=[foot(-.15,-.36),foot(.15,-.43)]
  })
 }
 return {cast,
  near(x,s,limit=3.8){return cast.filter(m=>m.here).map(m=>({m,far:Math.hypot(m.x-x,m.s-s)})).filter(q=>q.far<limit).sort((a,b)=>a.far-b.far)[0]},
  // The player speaks to somebody. tea() is called when the keeper has poured a cup.
  ask(x,s,tea){const q=this.near(x,s)?.m;if(!q||talk.rank>2)return false;return talk.play(pick(words.home[q.kind]),{a:q,you},3,q===didi?tea:undefined)},
  get people(){return cast.filter(m=>m.here&&m.root.visible)},
  // o: {x,s,out,speed}; out: is it a time to be outside?
  step(dt,o,camera){
   if(!dt)return;time+=dt
   if((look-=dt)<0){look=.6
    const next=sites.map(q=>({q,far:Math.hypot(q.x-o.x,q.s-o.s)})).sort((a,b)=>a.far-b.far)[0]
    // On to the next village once it is clearly nearer and nobody of the last one is in sight.
    if(next&&next.q!==site&&next.far<reach*1.6&&(!site||next.far<Math.hypot(site.x-o.x,site.s-o.s)-8)&&!cast.some(m=>m.here&&m.far<reach&&sees(m,camera)))settle(next.q)
   }
   for(const m of cast){
    if(!m.home)continue
    m.far=Math.hypot(m.x-o.x,m.s-o.s);const out=o.out&&m.far<reach*1.3
    // They come out and go in while nobody looks, or so far off that nobody notices.
    if(m.here!==out&&(m.far>(out?45:reach)||!sees(m,camera)))m.here=!m.here
    m.root.visible=m.here&&m.far<reach;m.body.x=m.x;m.body.s=m.s;m.body.r=m.here?.45:0
    if(!m.root.visible)continue
    const speaking=talk.speaker===m,hello=speaking&&/^नमस्ते/.test(talk.text??'')
    if(m===didi&&m.far<15&&m.far>3&&o.speed<4&&!talk.busy&&talk.quiet>3&&time-(called.get(site)??-1e9)>240){called.set(site,time);if(talk.play(pick(words.home.call),{a:m,you},1))m.wave=2.6}
    gait(m.m,dt,m,m.yaw,0,0,false,surface,m.size)
    m.pose(dt,{watch:speaking||m.far<(m===didi?13:5.5)?you.head():null,greeting:hello&&m.far<7?1:0,talking:speaking?1:0})
   }
  }}
}
const eye=new T.Vector3(),ahead=new T.Vector3()
const sees=(m,camera)=>eye.set(m.x-camera.position.x,0,-m.s-camera.position.z).dot(camera.getWorldDirection(ahead))>0
