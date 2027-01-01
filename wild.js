// Birds one can meet on the ground: danphe pairs at the edge of the forest, and yellow-billed choughs that wait for
// crumbs at the high camps. They peck, step and hop about, and fly up when somebody comes too near.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sweep,ball,build} from './parts.js'
import {loft,tone} from './caravan.js'

const {lerp,clamp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const c=hex=>{const q=new T.Color(hex);return [q.r,q.g,q.b]},mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
const ramp=(z,...list)=>{for(let i=1;i<list.length;i++)if(z<list[i][0])return mix(list[i-1][1],list[i][1],clamp((z-list[i-1][0])/(list[i][0]-list[i-1][0]),0,1));return list.at(-1)[1]}
const grain=(x,y,z)=>{const v=Math.sin(x*812.3+y*417.1+z*633.7)*43758.5453;return v-Math.floor(v)}
// Every bird looks towards -z; sizes in metres of a danphe, a chough is the same bird made slimmer and smaller.
function bird({coat,wing,neck,crest,eye,bill,leg,tail=1,long=1}){
 const body=[tone(loft([[-.175,.315,.02,.03],[-.135,.315,.066,.08],[-.05,.295,.10,.115],[.07,.28,.105,.11],[.19,.27,.075,.075],[.29,.262,.045,.03]],{ring:16,steps:18,lump:.01}),coat)]
 // The tail is a flat fan of feathers.
 body.push(tone(loft([[.20,.272,.05,.035],[.30,.262,.075*tail,.017],[.42*long,.250,.108*tail,.009],[.465*long,.247,.092*tail,.006],[.475*long,.246,.05*tail,.004]],{ring:12,steps:9,lump:.02}),coat))
 // Wings folded along the back.
 for(const k of [-1,1])body.push(tone(sweep([[k*.066,.335,-.10],[k*.096,.315,.04],[k*.072,.29,.20],[k*.030,.28,.32]],t=>[.012,.062*Math.sin(Math.PI*(.18+.80*t))],{steps:14,ring:10,side:[1,0,0]}),wing))
 // Head and neck turn about the breast.
 const o=(x,y,z)=>[x,y-.335,z+.115],head=[tone(sweep([o(0,.312,-.07),o(0,.375,-.140),o(0,.43,-.172),o(0,.468,-.186)],t=>[lerp(.082,.026,smoothstep(t,0,.95)),lerp(.088,.028,smoothstep(t,0,.95))],{steps:12,ring:14}),(x,y)=>neck(y+.335)),
  tone(ball(o(0,.474,-.196),.031,[.86,.92,1.22],14),(x,y)=>neck(y+.335)),
  tone(sweep([o(0,.472,-.224),o(0,.471,-.250),o(0,.456,-.274)],t=>.0115*(1-t)**.6+.002,{steps:8,ring:8}),bill)]
 for(const k of [-1,1]){if(eye)head.push(tone(ball(o(k*.0215,.476,-.206),1,[.0065,.0095,.016],10),eye));head.push(tone(ball(o(k*.0265,.479,-.209),.0038,[1,1,1],8),[.01,.01,.01]))}
 // The crest: thin stalks with little spoons, like on a peacock.
 if(crest)for(let i=0;i<9;i++){const a=(i-4)/4,p=o(a*.012,.499,-.184),q=o(a*.036,.552-.010*a*a,-.118+.018*(i%2));head.push(tone(sweep([p,[(p[0]+q[0])/2,(p[1]+q[1])/2+.014,(p[2]+q[2])/2-.006],q],.0016,{steps:5,ring:4}),crest));head.push(tone(ball(q,1,[.0045,.010,.012],6),crest))}
 const legs=[tone(sweep([[0,.03,0],[0,-.03,.004]],[.026,.03],{ring:8}),coat),tone(sweep([[0,-.02,.004],[0,-.11,.012],[0,-.20,-.002]],.0075,{steps:6,ring:6}),leg)]
 for(const a of [-.45,0,.45])legs.push(tone(sweep([[0,-.198,0],[Math.sin(a)*.055,-.205,-Math.cos(a)*.055]],.005,{ring:5}),leg));legs.push(tone(sweep([[0,-.198,0],[0,-.205,.03]],.0045,{ring:5}),leg))
 // An open wing: broad at the arm, with loose fingers at the end; it hinges at the shoulder.
 const at=[],idx=[],col=[],n=13
 for(let i=0;i<=n;i++){const u=i/n,x=.44*u,front=-.075-.05*Math.sin(u*2.6)+.10*u*u,deep=.215*(1-.42*u**3)*(u>.72&&i%2?.80:1),camber=.03*Math.sin(Math.PI*u);for(const [k,y] of [[0,0],[.4,.016],[1,-.004]]){at.push(x,camber+y,front+deep*k);const q=wing(x,.3+k*.01,front+deep*k);col.push(...mix(q,q.map(v=>v*.35),smoothstep(u,.5,1)*.7+.3*k))}
  if(i<n)for(let j=0;j<2;j++){const e=i*3+j;idx.push(e,e+3,e+1,e+1,e+3,e+4)}}
 const span=build(at,null,at.flatMap((v,i)=>i%3?[]:[v,at[i+2]]),idx);span.setAttribute('color',new T.Float32BufferAttribute(col,3))
 return {body:mergeGeometries(body),head:mergeGeometries(head),leg:mergeGeometries(legs),wing:span}
}
const kinds={
 // The cock shines in copper, green, blue and violet, with a white back and a cinnamon tail.
 cock:()=>bird({tail:1.15,crest:c('#1f8a5c'),eye:c('#4f9be8'),bill:c('#2a2622'),leg:c('#6d6a45'),
  neck:y=>ramp(y,[.35,c('#a8801f')],[.39,c('#b4491a')],[.425,c('#8a5a1c')],[.45,c('#0f6e4a')]),
  coat:(x,y,z)=>{const top=ramp(z,[-.14,c('#a8801f')],[-.07,c('#2f7a4c')],[.03,c('#1d5a86')],[.12,c('#4a3a9c')],[.165,c('#e9e6dc')],[.225,c('#e9e6dc')],[.25,c('#a9581f')],[.46,c('#8a4316')]);return mix(c('#17141b'),top,smoothstep(y,.245,.29))},
  wing:(x,y,z)=>ramp(z,[-.08,c('#2c7f63')],[.04,c('#22599b')],[.15,c('#3f3596')],[.3,c('#2a2147')])}),
 // The hen is brown and streaked, with a pale throat.
 hen:()=>bird({eye:c('#5f93c4'),bill:c('#4b4238'),leg:c('#6d6a45'),
  neck:y=>y>.418&&y<.452?c('#cfc6b2'):mix(c('#5b4530'),c('#7a6146'),.5+.5*Math.sin(y*260)),
  coat:(x,y,z)=>mix(mix(c('#4a3826'),c('#8a7050'),grain(x,y,z)),c('#3a2c1e'),z>.27?.5+.5*Math.sin(z*150):.15),
  wing:(x,y,z)=>mix(c('#4f3b28'),c('#80674a'),.5+.5*Math.sin(z*120+x*40))}),
 chough:()=>bird({tail:.72,long:1.08,bill:c('#e8b416'),leg:c('#c8341a'),neck:()=>c('#121216'),coat:()=>c('#101014'),wing:()=>c('#141419')})
}
let look
const plumage=()=>look??=[.5,0].map(shine=>{
 // Metal colours of feathers change with the angle one sees them from.
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:shine?.42:.6,metalness:shine?.25:0,name:'plumage'})
 m.onBeforeCompile=s=>{
  // Rows of feathers, each with a dark edge; long ones in the tail.
  s.vertexShader='varying vec3 vFeather;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFeather=position;')
  s.fragmentShader='varying vec3 vFeather;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  {vec2 f=vFeather.z>.27?vec2(vFeather.x*62.,vFeather.z*7.):vec2(atan(vFeather.x,vFeather.y-.24)*(vFeather.y>.05&&vFeather.z<.0?5.5:4.),vFeather.z*34.+vFeather.y*14.);
   f.x+=.5*mod(floor(f.y),2.);vec2 e=fract(f)-vec2(.5,.0);float d=length(vec2(e.x*1.5,e.y*.85));diffuseColor.rgb*=mix(1.22,.45,smoothstep(.35,.95,d))*(.94+.12*sin(e.x*42.));}`)
  if(shine)s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {float edge=1.-abs(dot(normal,normalize(vViewPosition)));float metal=smoothstep(.05,.2,max(diffuseColor.g,diffuseColor.b)-diffuseColor.r*.55);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.brg*vec3(.9,.8,1.2)+vec3(0.,.015,.04),edge*edge*.75*metal)*(1.+edge*.5);}`)}
 m.customProgramCacheKey=()=>'plumage'+shine
 return m
})
const habit={
 danphe:{sorts:['cock','hen','hen'],size:1.18,near:7.5,walk:.38,run:3.6,wing:4.6,speed:10,climb:2.7},
 chough:{sorts:['chough','chough','chough','chough','chough'],size:.56,near:4.2,walk:.5,run:1.4,wing:3.4,speed:7,climb:2.6}
}
export function wildlife(scene,{surface,free,spots,light,cue}){
 const R=Math.random,meshes={},events=[],M=new T.Matrix4(),N=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),P=V(),S=V(),one=V(1,1,1)
 let birds=[],place=null,time=0,called=0,asleep=false
 const mesh=sort=>meshes[sort]??=(()=>{
  const g=kinds[sort](),group=new T.Group();group.name='birds';const n=sort==='chough'?5:2,m=plumage()[sort==='cock'?0:1],o={group,n}
  for(const [k,many] of [['body',1],['head',1],['leg',2],['wing',2]]){const q=o[k]=new T.InstancedMesh(g[k],m,n*many);q.frustumCulled=false;q.castShadow=!light;q.receiveShadow=true;q.instanceMatrix.setUsage(T.DynamicDrawUsage);q.count=0;group.add(q)}
  scene.add(group);return o
 })()
 function settle(at){
  place=at;birds=[];if(!at||at.flown)return
  const o=habit[at.kind],n=light?Math.min(3,o.sorts.length):o.sorts.length
  for(let i=0;i<n;i++)for(let k=0;k<20;k++){
   const a=R()*6.283,r=.8+R()*3,x=at.x+Math.cos(a)*r,s=at.s+Math.sin(a)*r;if(!free(x,s)||birds.some(b=>Math.hypot(b.x-x,b.s-s)<.7))continue
   birds.push({kind:at.kind,sort:o.sorts[i],o,x,s,y:surface(x,s),yaw:R()*6.283,v:0,mode:'peck',left:1+R()*4,time:R()*9,step:0,nod:0,look:0,flap:0,tilt:0,size:o.size*(.94+.12*R()),home:at});break
  }
 }
 // Away from the walker and rather down the slope than up.
 function flee(b,o){
  const away=Math.atan2(b.x-o.x,b.s-o.s);let best=away,least=1e9
  for(let i=-3;i<=3;i++){const q=away+i*.3,h=surface(b.x+Math.sin(q)*16,b.s+Math.cos(q)*16)-b.y+Math.abs(i)*1.1;if(h<least){least=h;best=q}}
  if(b.kind==='chough'){for(let k=0;k<14;k++){const a=R()*6.283,r=9+R()*12,x=b.home.x+Math.cos(a)*r,s=b.home.s+Math.sin(a)*r;if(free(x,s)&&Math.hypot(x-o.x,s-o.s)>9){b.goal={x,s,y:surface(x,s)};break}}}
  b.mode='fly';b.left=b.goal?14:7;b.course=best;b.up=b.y;b.fresh=0;b.v=Math.max(b.v,2.5)
  events.push({type:'flush',bird:b})
  // One bird that takes off takes the others with it.
  for(const q of birds)if(q!==b&&q.mode!=='fly'&&q.mode!=='gone'&&Math.hypot(q.x-b.x,q.s-b.s)<6)q.alarm??=.12+R()*.6
 }
 function act(b,o,dt){
  const far=Math.hypot(b.x-o.x,b.s-o.s),h=b.o;b.time+=dt;b.left-=dt
  const near=h.near*(o.ride?1.8:1)*(.7+.3*clamp(o.speed/1.5,0,1.4))
  if(b.mode==='fly'){
   b.fresh+=dt;const up=b.fresh<1.5,g=b.goal,d=g?Math.hypot(g.x-b.x,g.s-b.s):99
   if(g&&!up)b.course=Math.atan2(g.x-b.x,g.s-b.s)
   b.yaw+=clamp(wrap(b.course-b.yaw),-dt*4,dt*4);b.tilt+=(clamp(wrap(b.course-b.yaw),-.7,.7)-b.tilt)*(1-Math.exp(-dt*5))
   const speed=g?clamp(d*1.1,1.4,h.speed):h.speed;b.v+=clamp(speed-b.v,-dt*6,dt*9)
   b.x+=Math.sin(b.yaw)*b.v*dt;b.s+=Math.cos(b.yaw)*b.v*dt
   const ground=surface(b.x,b.s),want=g&&!up?g.y+Math.min(4.5,d*.42):up?b.up+h.climb*b.fresh+.4:Math.max(ground+2.2,b.up+h.climb*1.5-(b.fresh-1.5)*.9)
   b.y+=(Math.max(want,ground+.05)-b.y)*(1-Math.exp(-dt*(up?9:3)))
   // Hard strokes at first, then long glides.
   b.flap=up||(b.fresh%2.4)<.9||g&&d<4?1:b.flap*(1-dt*4)
   if(g&&d<.35){b.mode='peck';b.left=2+R()*3;b.alarm=null;b.y=ground;b.v=0;b.goal=null;b.tilt=0}
   else if(!g&&(b.left<0||far>75))b.mode='gone'
   return
  }
  if(b.alarm!=null&&(b.alarm-=dt)<0){b.alarm=null;return flee(b,o)}
  if(far<near&&o.moves||far<1.6)return flee(b,o)
  let go=0
  if(b.mode==='walk'){
   const turn=wrap(b.aim-b.yaw);b.yaw+=clamp(turn,-dt*3.5,dt*3.5);go=Math.abs(turn)<.8?h.walk*(far<near*1.6&&o.moves?2.6:1):0
   const nx=b.x+Math.sin(b.yaw)*.35,ns=b.s+Math.cos(b.yaw)*.35
   if(b.left<0||!free(nx,ns)||Math.hypot(nx-b.home.x,ns-b.home.s)>7){b.mode='peck';b.left=1.2+R()*4;go=0}
  }else if(b.left<0||far<near*1.5&&o.moves&&b.left<2){
   b.mode='walk';b.left=1+R()*3.2;b.aim=far<near*1.6&&o.moves?Math.atan2(b.x-o.x,b.s-o.s)+(R()-.5):Math.hypot(b.x-b.home.x,b.s-b.home.s)>4.5?Math.atan2(b.home.x-b.x,b.home.s-b.s):R()*6.283
  }
  b.v+=clamp(go-b.v,-dt*5,dt*3);b.step+=b.v*dt/(.17*b.size);b.x+=Math.sin(b.yaw)*b.v*dt;b.s+=Math.cos(b.yaw)*b.v*dt
  b.y+=(surface(b.x,b.s)-b.y)*(1-Math.exp(-dt*16));b.flap=0
  // Head down to pick, up to look; nearer steps keep it up.
  const watch=far<near*2&&o.moves,pick=b.mode==='peck'&&!watch&&Math.sin(b.time*1.1+b.size*60)>-.25
  const down=pick?-(1.35+.28*Math.max(0,Math.sin(b.time*9))):b.v>.05?.10*Math.sin(b.step*Math.PI*2):0
  b.nod+=(down-b.nod)*(1-Math.exp(-dt*(pick?11:7)))
  const face=watch?clamp(wrap(b.yaw-Math.atan2(o.x-b.x,o.s-b.s)),-1.4,1.4):Math.sin(b.time*.7+b.size*31)>.55?.8*Math.sign(Math.sin(b.time*.31)):0
  b.look+=(face*(pick?0:1)-b.look)*(1-Math.exp(-dt*9))
 }
 const put=(q,i,x,y,z,rx,ry,rz,sx=1,sy=1)=>{E.set(rx,ry,rz);q.setMatrixAt(i,N.compose(P.set(x,y,z),Q.setFromEuler(E),S.set(sx,sy,1)).premultiply(M))}
 function pose(b,m,i){
  const fly=b.mode==='fly',stroke=fly?Math.sin(b.fresh*b.o.wing*Math.PI*2)*b.flap:0
  E.set(fly?clamp((b.fresh<1.5?.42:-.05),-.3,.5):-.05*Math.min(1,Math.abs(b.nod)),-b.yaw,-b.tilt*.9);M.compose(P.set(b.x,b.y+(fly?.02*stroke:(.006*Math.abs(Math.sin(b.step*Math.PI*2))-.075)*b.size),-b.s),Q.setFromEuler(E),one.setScalar(b.size))
  m.body.setMatrixAt(i,M)
  put(m.head,i,0,.335-.03*clamp(-b.nod,0,1),-.115-.02*clamp(-b.nod,0,1),b.nod-(fly?.75:0),b.look,0)
  for(const k of [0,1]){
   const f=b.step*Math.PI*2+k*Math.PI,on=Math.min(1,b.v*4)
   put(m.leg,i*2+k,(k?1:-1)*.042,.205,.035,fly?-1.5:.55*Math.sin(f)*on,0,0,1,fly?.5:.634)
   // Folded wings are part of the body: the open ones only exist in the air.
   if(fly)put(m.wing,i*2+k,(k?1:-1)*.06,.335,-.02,0,k?0:0,(k?1:-1)*(.16+.95*stroke),k?1:-1)
   else m.wing.setMatrixAt(i*2+k,N.makeScale(0,0,0))
  }
 }
 return {events,spots,get birds(){return birds.filter(b=>b.mode!=='gone')},
  warm(){for(const q of new Set(spots.map(q=>q.kind).concat('danphe')))habit[q].sorts.forEach(mesh)},
  step(dt,o){
   if(!dt)return;time+=dt
   let next=null,least=1e9;for(const q of spots){const d=Math.hypot(q.x-o.x,q.s-o.s);if(d>95&&q.flown)q.flown=false;if(d<least){least=d;next=q}}
   if(next&&least<58&&next!==place&&!birds.some(b=>b.mode==='fly'))settle(next);else if(place&&Math.hypot(place.x-o.x,place.s-o.s)>80)settle(null)
   // At night and in a blizzard they are away; when it is over they are back.
   if(o.night){for(const b of birds)b.mode='gone';asleep=true}else if(asleep){asleep=false;if(place)settle(place)}
   for(const b of birds)if(b.mode!=='gone')act(b,o,dt)
   if(place?.kind==='danphe'&&birds.length&&birds.every(b=>b.mode==='gone')&&!o.night)place.flown=true
   // Now and then one calls, before it is seen.
   if(birds.length&&!o.night&&least<50&&time>called){called=time+(place.kind==='danphe'?17:8)*(.6+R());const b=birds[Math.floor(R()*birds.length)];if(b.mode!=='gone')events.push({type:'call',bird:b})}
   for(const [sort,m] of Object.entries(meshes))m.list=[]
   for(const b of birds)if(b.mode!=='gone'){const m=mesh(b.sort);(m.list??=[]).push(b)}
   for(const m of Object.values(meshes)){
    const list=(m.list??[]).slice(0,m.n);list.forEach((b,i)=>pose(b,m,i));m.body.count=m.head.count=list.length;m.leg.count=m.wing.count=list.length*2;m.group.visible=list.length>0
    if(list.length)for(const q of [m.body,m.head,m.leg,m.wing])q.instanceMatrix.needsUpdate=true
   }
  }
 }
}
