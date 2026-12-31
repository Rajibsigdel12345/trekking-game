// A full-suspension trail bike and an enduro motorcycle, in metres, facing -z.
// Proportions follow real machines: 29 inch wheels, 65.5 degree head angle and
// 1.22 m wheelbase for the bicycle; 21/18 inch wheels and 1.46 m for the motorcycle.
import * as T from 'three'
import {V,sweep,rod,ball,turned,plate,gear,assembly,build} from './parts.js'

// ---- surfaces
function speckle(size,draw){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size)
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
const grain=()=>speckle(128,(g,n)=>{
 const d=g.createImageData(n,n),h=new Float32Array(n*n)
 let s=77;const r=()=>(s=s*16807%2147483647)/2147483647
 for(let i=0;i<h.length;i++)h[i]=r()
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const at=(a,b)=>h[((y+b)&127)*n+((x+a)&127)],i=(y*n+x)*4
  d.data[i]=128+(at(1,0)-at(-1,0))*52;d.data[i+1]=128+(at(0,1)-at(0,-1))*52;d.data[i+2]=235;d.data[i+3]=255
 }
 g.putImageData(d,0,0)
})
// Trail dust gathers low down and in uneven patches.
function dusty(m,amount=.6,top=.75){
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vAt;float dh(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*43758.5453);}
   float dn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
   float dirt=dn(vAt*19.)*.36+dn(vAt*67.)*.34+dn(vAt*240.)*.3;dirt=smoothstep(.5,.86,dirt+(1.-smoothstep(.1,${top.toFixed(2)},vAt.y))*.2)*${amount.toFixed(2)};
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.145,.10),dirt);`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.97,dirt);')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-dirt*.9;')
 }
 m.customProgramCacheKey=()=>m.type+'dust'+amount+top
 return m
}
let kit
function surfaces(){
 if(kit)return kit
 const n=grain(),std=o=>new T.MeshStandardMaterial(o),bump=(k,o)=>std({normalMap:n,normalScale:new T.Vector2(k,k),...o})
 const paint=(color,o)=>new T.MeshPhysicalMaterial({color,metalness:.35,roughness:.38,clearcoat:1,clearcoatRoughness:.09,...o})
 return kit={
  teal:dusty(paint('#0b4a57'),.45),ink:dusty(paint('#0b0e11',{metalness:.2,roughness:.55,clearcoat:.5}),.22,-1),
  black:std({color:'#17181a',metalness:.75,roughness:.42}),plastic:dusty(bump(.25,{color:'#15161a',roughness:.62}),.2,-1),
  steel:std({color:'#b9bdc1',metalness:1,roughness:.26}),alloy:dusty(std({color:'#a3a8ac',metalness:.95,roughness:.38}),.4),
  chain:std({color:'#8d8a80',metalness:.9,roughness:.4}),gold:std({color:'#b98a45',metalness:.95,roughness:.22}),
  rubber:dusty(bump(.5,{color:'#19191a',roughness:.93}),.42,-1),grip:bump(.6,{color:'#1a1b1d',roughness:.88}),seat:bump(.35,{color:'#141416',roughness:.72}),
  orange:std({color:'#d8641c',roughness:.45,metalness:.4}),clear:new T.MeshPhysicalMaterial({color:'#7fb2cf',roughness:.16,transparent:true,opacity:.62,clearcoat:1}),
  white:dusty(std({color:'#dcdcd6',roughness:.45}),.5),red:dusty(paint('#8d1f1a'),.28),lamp:std({color:'#fff6df',emissive:'#ffe9bd',emissiveIntensity:1.6,roughness:.15}),
  tail:std({color:'#a50f0c',emissive:'#ff2a14',emissiveIntensity:.7,roughness:.2}),heat:std({color:'#8a7763',metalness:.95,roughness:.34}),engine:dusty(bump(.35,{color:'#6d7072',metalness:.8,roughness:.52}),.45),
  spring:std({color:'#d9b32a',roughness:.35,metalness:.35}),glass:std({color:'#bcd2dd',metalness:.2,roughness:.06,transparent:true,opacity:.45})
 }
}
function decal(text,ink,w=512,h=96){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d')
 g.fillStyle=ink;g.font='italic 900 '+h*.74+'px Arial';g.textAlign='center';g.textBaseline='middle';g.letterSpacing='10px';g.fillText(text,w/2,h/2)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return new T.MeshStandardMaterial({map:t,transparent:true,roughness:.4,metalness:.2,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2})
}
// A decal strip lying on one side of a tube from a to b.
function strip(a,b,off,height,flip){
 const p=V(...a),q=V(...b),d=q.clone().sub(p).normalize(),x=V(Math.sign(off),0,0),u=V().crossVectors(d,V(1,0,0)).normalize()
 const pos=[],nor=[],uv=[],idx=[]
 for(let i=0;i<2;i++)for(let j=0;j<=4;j++){
  const w=(j/4-.5)*1.3,e=(i?q:p).clone().addScaledVector(u,Math.sin(w)*height/2/Math.sin(.65)).addScaledVector(x,Math.abs(off)*Math.cos(w))
  pos.push(...e.toArray());nor.push(Math.sign(off)*Math.cos(w),u.y*Math.sin(w),u.z*Math.sin(w));uv.push(flip?i:1-i,j/4)
 }
 for(let j=0;j<4;j++)idx.push(j,j+5,j+1,j+1,j+5,j+6)
 return build(pos,nor,uv,idx)
}

// ---- wheels: tyre with real tread blocks, rim, hub and three-cross spokes
function tyre(R,wide,rows,count,gap){
 const pos=[],nor=[],uv=[],idx=[],r=wide/2,at=(phi,a,k)=>{
  const rr=R-r+(r+k)*Math.cos(phi),x=(r+k)*Math.sin(phi);return V(x,rr*Math.cos(a),rr*Math.sin(a))
 }
 for(let i=0;i<count;i++)for(const [phi,half,len,high,shift,alternate] of rows){
  if(alternate!=null&&i%2!==alternate)continue
  const a0=(i+shift)/count*Math.PI*2,da=len/R/2,p=[]
  for(const k of [-.0015,high])for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const t=k>0?.8:1;p.push(at(phi+u*half*t,a0+v*da*t,k))}
  for(const f of [[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]){
   const [a,b,c,d]=f.map(q=>p[q]),n=V().crossVectors(b.clone().sub(a),d.clone().sub(a)).normalize(),e=pos.length/3
   for(const q of [a,b,c,d]){pos.push(...q.toArray());nor.push(...n.toArray());uv.push(q.x*30,q.z*30)}
   idx.push(e,e+1,e+2,e,e+2,e+3)
  }
 }
 const body=[];for(let i=0;i<=18;i++){const w=-2.62+i/18*5.24;body.push([R-r+(r-.001)*Math.cos(w),(r-.001)*Math.sin(w)])}
 const g=turned(body,72);g.attributes.uv.array.forEach((v,i,a)=>a[i]=v*(i%2?2:40))
 return [g,build(pos,nor,uv,idx)]
}
function spokes(count,flange,wide,rim,cross,r,to=0){
 const out=[]
 for(let i=0;i<count;i++){
  const side=i%2?1:-1,a=i/count*Math.PI*2,lead=(i%4<2?1:-1)*cross*Math.PI*4/count
  out.push(rod([side*wide,flange*Math.cos(a+lead),flange*Math.sin(a+lead)],[side*to,rim*Math.cos(a),rim*Math.sin(a)],r,4))
 }
 return out
}
function bikeWheel(rear){
 const m=surfaces(),R=.371,a=assembly()
 a.add(m.rubber,...tyre(R,.06,[[-.16,.13,.017,.0042,0,0],[.16,.13,.017,.0042,0,0],[0,.2,.013,.004,0,1],[-.62,.13,.015,.0042,.5],[.62,.13,.015,.0042,.5],[-1.02,.14,.018,.005,0],[1.02,.14,.018,.005,0]],74))
 a.add(m.ink,turned([[.317,-.0165],[.3085,-.0175],[.3,-.011],[.297,0],[.3,.011],[.3085,.0175],[.317,.0165]],72))
 a.add(m.steel,...spokes(32,.027,rear?.03:.028,.299,3,.0011))
 a.add(m.black,turned([[0,-.055],[.011,-.055],[.0125,-.036],[.03,-.034],[.03,-.028],[.018,-.02],[.0165,0],[.018,.02],[.03,.028],[.03,.034],[.0125,.036],[.011,.055],[0,.055]],28))
 // Brake rotor on the left, cassette on the right of the rear wheel.
 a.add(m.steel,gear(24,.09,.003,.0018,{x:-.046,bore:.073}),gear(3,.032,.001,.004,{x:-.046,bore:.02}),...[0,1,2,3,4].map(i=>{const w=i/5*Math.PI*2;return rod([-.046,.024*Math.cos(w),.024*Math.sin(w)],[-.046,.076*Math.cos(w+.5),.076*Math.sin(w+.5)],.0033,5)}))
 if(rear)a.add(m.chain,...[51,45,39,33,28,24,21,18,15,13,11].map((t,i)=>gear(t,t*.00205+.0035,.0052,.0019,{x:.026+i*.0036,bore:t>20?t*.0012:.009,holes:t>26?6:0,holeAt:.78,holeSize:.1})))
 a.add(m.black,rod([0,.3,0],[0,.268,.0],.0025,6))
 return a.finish()
}

// ---- the trail bike
const E=(y,z,x=0)=>[x,y,z]
export function trailBike(){
 const m=surfaces(),root=new T.Group(),body=new T.Group();root.add(body)
 const R=.371,bb=[.345,0],rear=[R,.437],front=[R,-.783],up=[.91,.4147],ahead=[.4147,-.91]
 const add=(p,...q)=>q.reduce((a,[d,k])=>[a[0]+d[0]*k,a[1]+d[1]*k],p)
 const axis=add(front,[ahead,-.044]),crown=add(axis,[up,.555]),head=add(crown,[up,.115]),bar=add(head,[up,.05],[ahead,.042])
 // Main triangle: hydroformed tubes, thick where they meet the head tube.
 const a=assembly(),hx=(k,x=0)=>[x,...add(crown,[up,k])]
 a.add(m.teal,
  sweep([hx(.028),E(.745,-.375),E(.52,-.17),E(.375,-.015)],t=>[.027+.012*Math.sin(Math.PI*Math.min(1,t*1.15)),.034+.008*Math.sin(Math.PI*t)],{steps:26,ring:20}),
  sweep([hx(.088),E(.862,-.33),E(.757,-.09),E(.705,.087)],t=>[.019+.008*(1-t),.024-.007*t],{steps:22,ring:18}),
  sweep([E(.335,.004),E(.45,.042),E(.6,.071),E(.79,.111)],t=>t<.3?[.031,.026]:[.0205,.021],{steps:18,ring:18}),
  sweep([hx(-.004),hx(.119)],t=>.0275,{steps:6,ring:22}),
  sweep([E(.7,.083),E(.712,-.0),E(.795,-.17)],[.012,.012],{steps:8,ring:10}),
  sweep([[-.044,...bb],[.044,...bb]],()=>.0285,{ring:22,steps:2,side:[0,1,0]}),
  ball([0,.745,-.375],.03,[.9,1.2,1.2]))
 a.add(m.black,sweep([hx(-.012),hx(-.003)],()=>.0295,{ring:22}),sweep([hx(.118),hx(.135)],t=>.029-.006*t,{ring:22}),
  sweep([E(.782,.1085),E(.812,.1155)],()=>.0245,{ring:18}),rod([.02,.797,.137],[-.02,.797,.137],.005))
 // Dropper post and saddle.
 a.add(m.black,sweep([E(.8,.1115),E(.862,.126)],()=>.0165,{ring:16}))
 a.add(m.steel,sweep([E(.855,.1245),E(.945,.1445)],()=>.0135,{ring:16}),...[-1,1].map(k=>sweep([[k*.022,.955,.015],[k*.02,.948,.06],[k*.02,.95,.2],[k*.03,.97,.255]],.0036,{ring:8})))
 a.add(m.black,sweep([[-.025,.948,.148],[.025,.948,.148]],[.013,.016],{ring:12,side:[0,1,0]}))
 a.add(m.seat,saddle().translate(0,-.03,0))
 a.add(decal('HIMAL','#e9e2cf'),strip([0,.70,-.335],[0,.475,-.125],.0405,.052),strip([0,.70,-.335],[0,.475,-.125],-.0405,.052,true))
 // Shock, rocker and bottle.
 for(const k of [-1,1])a.add(m.black,sweep([[k*.031,.615,.09],[k*.034,.652,.035],[k*.03,.612,-.058]],t=>[.0045,.012+.007*Math.sin(Math.PI*t)],{steps:14,ring:12}))
 a.add(m.orange,...[[.615,.087],[.65,.037],[.612,-.056]].map(([y,z])=>rod([-.041,y,z],[.041,y,z],.0062,12)))
 a.add(m.gold,sweep([E(.61,-.055),E(.543,-.13)],()=>.0105,{ring:14}))
 a.add(m.black,sweep([E(.563,-.107),E(.487,-.19)],()=>.021,{ring:18}),sweep([E(.545,-.165),E(.492,-.225)],()=>.0145,{ring:14}),rod([-.036,.613,-.055],[.036,.613,-.055],.006),rod([-.036,.615,.085],[.036,.615,.085],.008))
 const bottle=[E(.668,-.185),E(.522,-.052)]
 a.add(m.plastic,...[-1,1].map(k=>sweep([[k*.012,.50,-.085],[k*.04,.53,-.085],[k*.041,.60,-.14],[k*.022,.655,-.195]],.0032,{ring:6})))
 // Cable runs.
 a.add(m.black,sweep([[-.027,.93,-.485],[-.034,.86,-.455],[-.041,.70,-.345],[-.042,.52,-.18],[-.035,.40,-.04]],.0024,{ring:6}),sweep([[.027,.93,-.485],[.034,.86,-.455],[.0405,.70,-.352],[.041,.52,-.19],[.035,.41,-.05]],.0022,{ring:6}))
 a.finish(body)

 // Swingarm: chainstays, seatstays and the brake.
 const pivot=[.395,.028],arm=new T.Group();arm.position.set(0,...pivot);body.add(arm)
 const s=assembly(),L=(x,y,z)=>[x,y-pivot[0],z-pivot[1]]
 for(const k of [-1,1])s.add(m.teal,
  sweep([L(k*.03,.395,.028),L(k*.045,.385,.12),L(k*.064,.372,.27),L(k*.068,.371,.437)],t=>[.0095,.0155-.004*t],{steps:16,ring:12}),
  sweep([L(k*.033,.615,.08),L(k*.05,.59,.15),L(k*.064,.49,.29),L(k*.068,.385,.43)],t=>[.0078,.0105],{steps:16,ring:12}),
  plate([[-.46,.352],[-.418,.35],[-.405,.378],[-.44,.402],[-.468,.385]].map(([z,y])=>[z+pivot[1],y-pivot[0]]),.007,{x:k*.068}))
 s.add(m.teal,sweep([L(-.05,.59,.15),L(0,.6,.145),L(.05,.59,.15)],.009,{ring:10,side:[0,1,0]}))
 s.add(m.black,rod(L(-.077,.371,.437),L(.077,.371,.437),.008),plate([[-.392,.41],[-.35,.45],[-.33,.44],[-.36,.39]].map(([z,y])=>[z+pivot[1],y-pivot[0]]),.028,{x:-.052}))
 // Derailleur with two jockey wheels.
 s.add(m.black,plate([[-.45,.375],[-.43,.36],[-.42,.29],[-.40,.262],[-.42,.255],[-.45,.285],[-.463,.35]].map(([z,y])=>[z+pivot[1],y-pivot[0]]),.012,{x:.074}),plate([[-.425,.29],[-.41,.3],[-.365,.19],[-.375,.178],[-.392,.185]].map(([z,y])=>[z+pivot[1],y-pivot[0]]),.003,{x:.053}))
 for(const [y,z] of [[.275,.418],[.196,.376]]){const g=gear(12,.022,.005,.004,{x:.048,bore:.006});g.translate(0,y-pivot[0],z-pivot[1]);s.add(m.plastic,g)}
 s.finish(arm)
 const back=new T.Group();back.position.set(0,rear[0]-pivot[0],rear[1]-pivot[1]);arm.add(back);back.add(bikeWheel(true))

 // Steering: crown, stanchions, bars. Everything here turns about the head tube axis.
 const steer=new T.Group();steer.position.set(0,...crown);steer.rotation.x=.4276;body.add(steer)
 const f=assembly(),y0=-.555
 f.add(m.black,sweep([[-.066,-.012,-.004],[-.06,.012,0],[0,.018,0],[.06,.012,0],[.066,-.012,-.004]],[.022,.024],{ring:16,side:[0,0,1]}),
  sweep([[0,.135,0],[0,.178,0]],()=>.0185,{ring:18}),sweep([[0,.152,0],[0,.156,-.042]],[.017,.02],{ring:14}),sweep([[-.026,.156,-.043],[.026,.156,-.043]],()=>.0225,{ring:18,side:[0,1,0]}))
 for(const k of [-1,1])f.add(m.gold,rod([k*.066,.004,0],[k*.066,-.31,0],.0175,18))
 // Riser bar, grips, levers.
 const grip=k=>[k*.375,.171,.012],barEnd=k=>[k*.3,.176,-.02]
 f.add(m.black,sweep([[-.385,.17,.014],barEnd(-1),[-.15,.168,-.04],[-.06,.156,-.043],[.06,.156,-.043],[.15,.168,-.04],barEnd(1),[.385,.17,.014]],t=>.0112+.0045*Math.exp(-((t-.5)**2)*90),{steps:46,ring:14,side:[0,1,0]}))
 for(const k of [-1,1]){
  f.add(m.grip,sweep([[k*.27,.1755,-.026],[k*.385,.17,.014]],t=>.0158+.0009*Math.cos(t*120),{steps:60,ring:16,side:[0,1,0]}))
  f.add(m.black,sweep([[k*.382,.17,.013],[k*.392,.17,.0165]],()=>.0175,{ring:16,side:[0,1,0]}),sweep([[k*.245,.176,-.034],[k*.262,.176,-.029]],()=>.017,{ring:14,side:[0,1,0]}),
   sweep([[k*.236,.173,-.052],[k*.2,.172,-.062]],()=>.011,{ring:10,side:[0,1,0]}),
   sweep([[k*.238,.17,-.055],[k*.27,.157,-.082],[k*.315,.15,-.085],[k*.345,.147,-.07]],[.0042,.0075],{ring:8,side:[0,1,0]}))
 }
 f.add(m.black,sweep([[-.2,.171,-.063],[-.13,.15,-.1],[-.07,.05,-.07],[-.082,-.09,-.035],[-.094,-.28,-.01],[-.078,-.46,.03]],.0024,{ring:6}),sweep([[.2,.171,-.063],[.12,.15,-.1],[.045,.115,-.055],[.027,.075,-.012]],.0022,{ring:6}),sweep([[-.236,.171,-.06],[-.13,.16,-.09],[-.05,.12,-.06],[-.027,.075,-.012]],.0022,{ring:6}))
 f.add(m.plastic,sweep([[-.02,.175,-.075],[.028,.178,-.075]],[.014,.02],{ring:12,side:[0,1,0]}))
 f.finish(steer)
 const lower=new T.Group();steer.add(lower)
 const l=assembly()
 for(const k of [-1,1])l.add(m.ink,sweep([[k*.066,-.225,0],[k*.066,-.26,0],[k*.066,-.42,0],[k*.067,y0+.012,-.006]],t=>t<.08?.0245:.0225-.002*t,{steps:18,ring:16}),sweep([[k*.069,y0+.075,-.004],[k*.071,y0+.02,-.03],[k*.071,y0-.004,-.045],[k*.07,y0-.018,-.05]],t=>[.0085,.02-.006*t],{steps:10,ring:12}))
 // Bridge over the tyre.
 l.add(m.ink,sweep([[-.066,-.27,.012],[-.058,-.185,.03],[-.028,-.137,.036],[.028,-.137,.036],[.058,-.185,.03],[.066,-.27,.012]],[.0085,.014],{steps:28,ring:12,side:[0,0,1]}))
 l.add(m.black,rod([-.078,y0,-.044],[.078,y0,-.044],.0075),plate([[-.045,y0+.075],[-.075,y0+.125],[-.058,y0+.14],[-.018,y0+.09]],.03,{x:-.05}))
 l.finish(lower)
 const frontHub=new T.Group();frontHub.position.set(0,y0,-.044);lower.add(frontHub);frontHub.add(bikeWheel(false))

 // Cranks, pedals and a real chain of links.
 const crank=new T.Group();crank.position.set(0,...bb);body.add(crank)
 const c=assembly(),q=.0835
 c.add(m.chain,gear(32,.0665,.006,.003,{x:.05,bore:.036}))
 c.add(m.black,...[0,1,2].map(i=>rod([.05,.012*Math.cos(i*2.094),.012*Math.sin(i*2.094)],[.05,.05*Math.cos(i*2.094),.05*Math.sin(i*2.094)],.006,6)),rod([-.066,0,0],[.066,0,0],.0145,16),
  ...[-1,1].map(k=>sweep([[k*.062,0,0],[k*.07,k*.05,0],[k*.079,k*.17,0]],t=>[.0075,.0155-.004*t],{steps:8,ring:12,side:[1,0,0]})),...[-1,1].map(k=>ball([k*.079,k*.17,0],.0135,[.7,1,1])))
 c.finish(crank)
 const pedals=[-1,1].map(k=>{
  const g=new T.Group();g.position.set(k*.142,k*.17,0);crank.add(g)
  const p=assembly()
  p.add(m.orange,plate([[-.048,-.007],[.048,-.007],[.05,0],[.048,.007],[-.048,.007],[-.05,0]],.012,{x:.044}),plate([[-.048,-.007],[.048,-.007],[.05,0],[.048,.007],[-.048,.007],[-.05,0]],.012,{x:-.044}),
   ...[-.043,-.015,.015,.043].map(z=>{const g=new T.BoxGeometry(.09,.011,.009);g.translate(0,0,z);return g}))
  p.add(m.steel,rod([-.062,0,0],[.045,0,0],.0055,8),...[-.03,0,.03].flatMap(x=>[-.043,.043].map(z=>rod([x,-.0085,z],[x,.0085,z],.0013,5))))
  p.finish(g);return g
 })
 const links=new T.InstancedMesh(new T.BoxGeometry(.0055,.0075,.0098),m.chain,116);links.castShadow=true;body.add(links);links.frustumCulled=false
 // Loop: chainring, over the cassette, round the two jockey wheels and back.
 const loop=(sag)=>{
  const y=sag,arc=(cy,cz,r,a0,a1,n)=>Array.from({length:n},(_,i)=>{const w=a0+(a1-a0)*i/(n-1);return V(0,cy+r*Math.sin(w),cz+r*Math.cos(w))})
  return new T.CatmullRomCurve3([...arc(bb[0],bb[1],.066,4.6,1.45,12),...arc(R+y,.437,.047,1.5,-.9,8),...arc(.275+y,.418,.022,.9,2.8,4),...arc(.196+y,.376,.022,-.3,-1.9,4)],true,'centripetal')
 }
 const o=new T.Object3D();let sagged=null,curve
 function drive(offset,sag){
  if(sagged===null||Math.abs(sag-sagged)>.003){sagged=sag;curve=loop(sag);curve.arcLengthDivisions=260;curve.updateArcLengths()}
  for(let i=0;i<116;i++){
   const k=((i/116+offset)%1+1)%1,p=curve.getPointAt(k),t=curve.getTangentAt(k)
   o.position.copy(p);o.position.x=.05;o.rotation.set(Math.atan2(-t.y,t.z),0,0);o.scale.x=i%2?1:.62;o.updateMatrix();links.setMatrixAt(i,o.matrix)
  }
  links.instanceMatrix.needsUpdate=true
 }
 const flask=new T.Group();body.add(flask)
 assembly().add(m.clear,sweep(bottle,t=>t<.1?.022:t<.18?.033:.0365,{steps:20,ring:18})).add(m.black,sweep([E(.695,-.21),E(.666,-.183)],t=>t<.4?.01:.022,{steps:6,ring:14})).finish(flask)
 return {
  root,body,wheels:[back,frontHub],radius:R,base:[rear[1],front[1]],travel:[.14,.15],lean:1,
  seat:V(0,.976,.135),pedals:true,crank,
  // Suspension: sag is how far each axle has moved up into its travel.
  pose({turn,sag,roll,spin,lever=0}){
   steer.rotation.set(.4276,0,0);steer.rotateY(turn)
   lower.position.y=sag[1]
   arm.rotation.x=-Math.asin(Math.min(.6,sag[0]/.41))
   back.rotation.x=-roll[0];frontHub.rotation.x=-roll[1]
   crank.rotation.x=-spin
   for(const g of pedals)g.rotation.x=spin+(g.tilt??0)
   drive(spin/(Math.PI*2)*32/116,sag[0])
  },
  // Where the rider touches the bike, in body space.
  grips:k=>steer.localToWorld(V(k*.33,.186,-.004)),
  feet:k=>pedals[k<0?0:1].localToWorld(V(0,.012,0)),
  pedal:pedals
 }
}
// Long nose, pressure relief channel, flared and slightly kicked-up tail.
function saddle(){
 const pos=[],uv=[],idx=[],n=26,w=22
 for(let i=0;i<=n;i++){
  const t=i/n,z=-.005+t*.272,half=t<.45?.019+.012*t+.03*Math.max(0,t-.25):T.MathUtils.lerp(.031,.071,T.MathUtils.smoothstep(t,.42,.82))*(1-.35*T.MathUtils.smoothstep(t,.9,1.02))
  const end=Math.sqrt(Math.min(1,Math.min(t*7,(1-t)*9)))*.94+.06,top=1.004+.013*T.MathUtils.smoothstep(t,.6,1)-.01*T.MathUtils.smoothstep(.12,0,t)*1
  for(let j=0;j<=w;j++){
   const a=j/w*2-1,over=Math.abs(a)>.7,k=over?(Math.abs(a)-.7)/.3:0,x=(over?half*(1-.16*k):half*a/.7)*Math.sqrt(end)
   const y=top-.006*(a/.7)**2*(over?1:1)-(over?.036*k*end+.004:0)-.006*Math.exp(-(a*a)*60)*T.MathUtils.smoothstep(t,.2,.4)*(1-T.MathUtils.smoothstep(t,.85,1))
   pos.push(x,y-(1-end)*.012,z);uv.push(a*3,t*6)
   if(i<n&&j<w){const e=i*(w+1)+j;idx.push(e,e+w+1,e+1,e+1,e+w+1,e+w+2)}
  }
 }
 // Close the underside.
 const c=pos.length/3;for(let i=0;i<=n;i++){const a=i*(w+1)*3,b=a+w*3;pos.push(pos[a],pos[a+1],pos[a+2],pos[b],pos[b+1],pos[b+2]);uv.push(0,0,1,0);if(i<n){const e=c+i*2;idx.push(e,e+1,e+2,e+1,e+3,e+2)}}
 return build(pos,null,uv,idx)
}

// ---- the motorcycle
function roadWheel(R,wide,rim,rear){
 const m=surfaces(),a=assembly()
 a.add(m.rubber,...tyre(R,wide,rear?[[0,.24,.034,.011,0,0],[-.36,.13,.03,.011,.5],[.36,.13,.03,.011,.5],[0,.12,.02,.01,.5,0],[-.8,.15,.034,.012,0],[.8,.15,.034,.012,0]]
  :[[-.2,.16,.026,.01,0,0],[.2,.16,.026,.01,0,0],[0,.18,.022,.01,0,1],[-.75,.2,.028,.011,.5],[.75,.2,.028,.011,.5]],rear?38:46))
 const w=rear?.032:.024
 a.add(m.black,turned([[rim+.009,-w],[rim-.004,-w-.002],[rim-.008,-w*.6],[rim-.018,0],[rim-.008,w*.6],[rim-.004,w+.002],[rim+.009,w]],72))
 a.add(m.steel,...spokes(36,.045,.036,rim-.012,2,.0019,.008))
 a.add(m.alloy,turned([[0,-.075],[.02,-.075],[.022,-.05],[.05,-.046],[.052,-.034],[.034,-.026],[.032,.026],[.052,.034],[.05,.046],[.022,.05],[.02,.075],[0,.075]],30))
 a.add(m.steel,gear(18,rear?.12:.135,.004,.0038,{x:rear?.066:-.066,bore:rear?.082:.094,holes:18,holeAt:.84,holeSize:.035}),...[0,1,2,3,4,5].map(i=>{const q=i/6*Math.PI*2,x=rear?.066:-.066;return rod([x,.04*Math.cos(q),.04*Math.sin(q)],[x,(rear?.086:.098)*Math.cos(q+.4),(rear?.086:.098)*Math.sin(q+.4)],.0045,5)}))
 if(rear)a.add(m.alloy,gear(48,.105,.008,.006,{x:-.062,bore:.05,holes:6,holeAt:.72,holeSize:.17}))
 return a.finish()
}
// A bodywork panel lofted through cross sections: [z, y centre, half width, height, roundness].
function loft(sections,{ring=28,steps=6,x=0}={}){
 const pos=[],uv=[],idx=[],n=(sections.length-1)*steps,c=k=>new T.CatmullRomCurve3(sections.map((s,i)=>V(s[k],i,0)),false,'centripetal')
 const curves=[0,1,2,3,4].map(c),at=(k,t)=>curves[k].getPoint(t).x
 for(let i=0;i<=n;i++){
  const t=i/n,[z,y,w,h,e]=[0,1,2,3,4].map(k=>at(k,t))
  for(let j=0;j<=ring;j++){const a=j/ring*Math.PI*2,p=v=>Math.sign(v)*Math.abs(v)**(2/Math.max(1.2,e));pos.push(x+w*p(Math.cos(a)),y+h*p(Math.sin(a)),z);uv.push(j/ring*3,t*4)
   if(i<n&&j<ring){const q=i*(ring+1)+j;idx.push(q,q+1,q+ring+1,q+1,q+ring+2,q+ring+1)}}
 }
 for(const [i,f] of [[0,0],[n,1]]){const b=pos.length/3,s=i*(ring+1),[z,y]=[at(0,f),at(1,f)];pos.push(x,y,z);uv.push(0,0);for(let j=0;j<ring;j++)f?idx.push(b,s+j,s+j+1):idx.push(b,s+j+1,s+j)}
 return build(pos,null,uv,idx)
}
// A curved panel: rows of points across, given thickness by doubling the surface.
function panel(rows,thick=.004){
 const across=rows[0].length,pos=[],uv=[],idx=[],n=(rows.length-1)*5,m=(across-1)*4
 const lines=rows.map(r=>new T.CatmullRomCurve3(r.map(p=>V(...p)),false,'centripetal')),q=[]
 for(let i=0;i<=n;i++){q[i]=[];for(let j=0;j<=m;j++){const c=new T.CatmullRomCurve3(lines.map(l=>l.getPoint(j/m)),false,'centripetal');q[i][j]=c.getPoint(i/n)}}
 for(const s of [0,1])for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
  const a=q[Math.min(n,i+1)][j].clone().sub(q[Math.max(0,i-1)][j]),b=q[i][Math.min(m,j+1)].clone().sub(q[i][Math.max(0,j-1)]),k=a.cross(b).normalize(),p=q[i][j].clone().addScaledVector(k,s?-thick:0)
  pos.push(p.x,p.y,p.z);uv.push(j/m*2,i/n*2)
  if(i<n&&j<m){const e=s*(n+1)*(m+1)+i*(m+1)+j;s?idx.push(e,e+1,e+m+1,e+1,e+m+2,e+m+1):idx.push(e,e+m+1,e+1,e+1,e+m+1,e+m+2)}
 }
 return build(pos,null,uv,idx)
}
const mirror=g=>{const c=g.clone();if(!c.index)c.setIndex([...Array(c.attributes.position.count).keys()]);c.scale(-1,1,1);const a=c.index.array;for(let i=0;i<a.length;i+=3)[a[i],a[i+1]]=[a[i+1],a[i]];return c}
export function motorcycle(){
 const m=surfaces(),root=new T.Group(),body=new T.Group();root.add(body)
 const RF=.352,RR=.333,front=[RF,-.78],rear=[RR,.68],both=(mat,...g)=>a.add(mat,...g,...g.map(mirror)),a=assembly()
 // Rake 27 degrees. Fork axis passes just behind the axle.
 const up=[.891,.454],head=[.93,-.455]
 // Steel cradle frame.
 both(m.black,sweep([[.02,.965,-.44],[.09,.90,-.28],[.115,.83,.02],[.1,.80,.2],[.085,.86,.42],[.075,.90,.62]],.0135,{steps:26,ring:12}),
  sweep([[.018,.88,-.46],[.045,.62,-.36],[.075,.34,-.27],[.095,.27,-.12],[.1,.27,.1],[.095,.40,.2],[.1,.80,.19]],.0145,{steps:34,ring:12}),
  sweep([[.095,.55,.23],[.085,.74,.42],[.075,.87,.58]],.010,{steps:12,ring:10}))
 a.add(m.black,sweep([[0,.845,-.498],[0,.985,-.427]],()=>.031,{ring:20}))
 // Engine: crankcase, finned barrel, head and covers.
 a.add(m.engine,loft([[-.2,.40,.07,.075,3],[-.17,.40,.112,.1,3.4],[-.03,.42,.125,.125,3.6],[.12,.43,.115,.11,3.4],[.19,.44,.08,.07,3]],{steps:5}))
 for(let i=0;i<11;i++){const k=i/10,g=new T.CylinderGeometry(.094,.094,.0055,26);g.scale(1,1,1.08);g.rotateX(-.22);g.translate(0,.525+k*.145,-.085-k*.033);a.add(m.engine,g)}
 {const g=new T.CylinderGeometry(.071,.075,.17,24);g.rotateX(-.22);g.translate(0,.6,-.1);a.add(m.engine,g)}
 a.add(m.engine,loft([[-.215,.725,.06,.035,4],[-.2,.725,.088,.05,4],[-.05,.735,.088,.05,4],[-.03,.735,.06,.035,4]],{steps:3}))
 a.add(m.black,...[[.128,.42,-.05,.088],[-.122,.425,-.035,.08]].map(([x,y,z,r])=>{const s=Math.sign(x),g=turned([[0,s*.026],[r*.8,s*.024],[r*.96,s*.012],[r,0]],36);g.translate(x,y,z);return g}))
 a.add(m.gold,...[.128,-.122].flatMap((x,k)=>Array.from({length:6},(_,i)=>{const q=i/6*Math.PI*2,r=.083,z=k?-.035:-.05;return rod([x,.42+r*Math.cos(q),z+r*Math.sin(q)],[x+Math.sign(x)*.012,.42+r*Math.cos(q),z+r*Math.sin(q)],.0048,8)})))
 // Exhaust: heat-stained header sweeping past the engine into the silencer.
 a.add(m.heat,sweep([[.03,.70,-.215],[.05,.69,-.29],[.085,.59,-.33],[.125,.45,-.25],[.142,.40,-.08],[.145,.42,.1],[.15,.52,.24],[.155,.60,.32]],t=>.019+.004*t,{steps:44,ring:16}))
 a.add(m.steel,sweep([[.155,.595,.31],[.16,.63,.37],[.166,.70,.52],[.17,.765,.665]],t=>t<.08?.028:.0465-.004*(t>.94),{steps:22,ring:22}))
 a.add(m.black,sweep([[.17,.762,.66],[.171,.777,.695]],t=>.044-.016*t,{ring:22}),sweep([[.171,.777,.694],[.171,.784,.71]],()=>.019,{ring:16}),
  sweep([[.163,.665,.44],[.12,.72,.46],[.085,.80,.45]],.007,{ring:8}))
 // Radiators, skid plate and airbox side covers.
 both(m.plastic,(()=>{const g=new T.BoxGeometry(.085,.22,.028,1,1,1);g.rotateX(-.3);g.rotateY(-.22);g.translate(.105,.755,-.365);return g})(),plate([[-.09,.83],[-.36,.86],[-.43,.77],[-.30,.60],[-.13,.62]],.006,{x:.112}))
 a.add(m.alloy,panel([[[-.1,.33,-.33],[-.05,.27,-.3],[.05,.27,-.3],[.1,.33,-.33]],[[-.13,.32,-.2],[-.08,.245,-.18],[.08,.245,-.18],[.13,.32,-.2]],[[-.13,.32,.1],[-.08,.245,.1],[.08,.245,.1],[.13,.32,.1]]],.005))
 // Tank with knee recess, seat and tail.
 a.add(m.red,loft([[-.42,.93,.045,.035,2.2],[-.39,.945,.1,.075,2.5],[-.28,.955,.138,.105,2.7],[-.14,.95,.128,.098,2.6],[-.02,.925,.088,.066,2.4],[.05,.915,.06,.03,2.2]],{ring:36,steps:8}))
 a.add(m.black,...[(()=>{const g=new T.CylinderGeometry(.034,.036,.016,26);g.rotateX(.1);g.translate(0,1.062,-.27);return g})()])
 a.add(m.seat,loft([[-.11,.955,.05,.018,2.4],[-.06,.95,.085,.04,3],[.08,.922,.112,.045,3.2],[.24,.925,.125,.045,3.2],[.32,.95,.122,.05,3.2],[.56,.97,.105,.04,3],[.62,.97,.07,.02,2.4]],{ring:30,steps:6}))
 both(m.red,panel([[[.128,.91,-.12],[.142,.80,-.13],[.122,.70,-.16]],[[.146,.95,-.3],[.176,.83,-.32],[.142,.71,-.33]],[[.1,.96,-.45],[.17,.86,-.52],[.13,.76,-.47]]]))
 both(m.ink,panel([[[.115,.885,.08],[.135,.78,.06],[.118,.66,.1]],[[.122,.895,.3],[.142,.80,.32],[.13,.70,.33]],[[.1,.93,.56],[.105,.87,.6],[.09,.84,.62]]]))
 a.add(m.ink,panel([[[-.085,.90,.52],[0,.935,.52],[.085,.90,.52]],[[-.085,.925,.7],[0,.955,.7],[.085,.925,.7]],[[-.06,.92,.88],[0,.94,.9],[.06,.92,.88]]]))
 a.add(m.tail,(()=>{const g=new T.BoxGeometry(.1,.035,.03);g.rotateX(.35);g.translate(0,.905,.86);return g})())
 a.add(m.plastic,plate([[-.86,.90],[-.94,.70],[-.925,.69],[-.83,.88]],.12),plate([[-.905,.80],[-.93,.70],[-.925,.695],[-.895,.79]],.17))
 a.add(m.black,...[-1,1].map(k=>sweep([[k*.09,.93,.36],[k*.13,.955,.42],[k*.135,.965,.6],[k*.09,.94,.72]],.0095,{ring:10})),sweep([[-.09,.94,.72],[0,.95,.76],[.09,.94,.72]],.0095,{ring:10,side:[0,1,0]}))
 // Footpegs, gear lever, brake pedal, stand.
 both(m.black,rod([.1,.36,.07],[.225,.355,.075],.0085,8),...[0,1,2,3].map(i=>{const g=new T.BoxGeometry(.006,.012,.05);g.translate(.145+i*.024,.367,.075);return g}))
 a.add(m.alloy,sweep([[-.14,.37,-.03],[-.155,.365,-.1],[-.19,.36,-.115]],.0055,{ring:8}),sweep([[.13,.33,.05],[.16,.325,-.06],[.19,.33,-.1]],.0065,{ring:8}))
 a.add(m.black,sweep([[-.11,.30,.08],[-.16,.32,.26],[-.165,.36,.40]],.009,{ring:8}))
 // Monoshock with its coil spring.
 const coil=[];for(let i=0;i<=84;i++){const k=i/84,q=k*Math.PI*2*7;coil.push([.04*Math.cos(q),.47+k*.24,.235+k*-.0-.02*k+.04*Math.sin(q)])}
 a.add(m.spring,sweep(coil,.0062,{steps:220,ring:7}));a.add(m.steel,rod([0,.42,.24],[0,.6,.225],.011,12));a.add(m.black,rod([0,.58,.226],[0,.80,.21],.021,16))
 a.add(decal('GORKHA 411','#f2e9d2',512,84),strip([.187,.79,-.44],[.186,.80,-.2],.0042,.05))
 a.finish(body)

 // Swingarm with drive chain.
 const pivot=[.41,.17],arm=new T.Group();arm.position.set(0,...pivot);body.add(arm)
 const s=assembly(),L=(x,y,z)=>[x,y-pivot[0],z-pivot[1]]
 for(const k of [-1,1])s.add(m.alloy,sweep([L(k*.085,.41,.17),L(k*.092,.40,.3),L(k*.1,.365,.5),L(k*.102,.333,.7)],t=>[.011,.03-.008*t],{steps:14,ring:14}))
 s.add(m.alloy,sweep([L(-.09,.40,.27),L(0,.415,.265),L(.09,.40,.27)],[.028,.02],{ring:12,side:[0,1,0]}))
 s.add(m.black,rod(L(-.118,.333,.68),L(.118,.333,.68),.012,14),plate([[-.60,.42],[-.53,.45],[-.51,.42],[-.57,.37]].map(([z,y])=>[z+pivot[1],y-pivot[0]]),.04,{x:.072}))
 s.add(m.chain,sweep([L(-.062,.452,.115),L(-.062,.447,.3),L(-.062,.438,.68)],[.0045,.0085],{steps:10,ring:8}),sweep([L(-.062,.368,.115),L(-.062,.31,.36),L(-.062,.23,.68)],[.0045,.0085],{steps:10,ring:8}))
 s.add(m.plastic,sweep([L(-.075,.475,.2),L(-.078,.47,.4),L(-.075,.455,.62)],[.018,.004],{steps:8,ring:10}))
 s.finish(arm)
 const back=new T.Group();back.position.set(0,rear[0]-pivot[0],rear[1]-pivot[1]);arm.add(back);back.add(roadWheel(RR,.115,.235,true))

 // Fork, yokes, bars, lamp and mudguard.
 const steer=new T.Group();steer.position.set(0,...head);steer.rotation.x=.471;body.add(steer)
 const f=assembly(),floorAt=-.665
 for(const y of [-.075,.085])f.add(m.black,loft([[-.045,y,.09,.016,3],[-.03,y,.125,.019,3],[.03,y,.12,.019,3],[.045,y,.05,.016,3]],{steps:3}))
 for(const k of [-1,1])f.add(m.gold,sweep([[k*.098,.115,-.012],[k*.098,-.1,-.012],[k*.098,-.36,-.012]],t=>.0265,{ring:20,steps:4}),sweep([[k*.098,-.355,-.012],[k*.098,-.372,-.012]],()=>.029,{ring:20}))
 f.add(m.steel,...[-1,1].map(k=>rod([k*.098,-.3,-.012],[k*.098,floorAt+.06,-.012],.0215,18)))
 const grip=k=>[k*.36,.225,.045]
 f.add(m.black,sweep([[-.42,.222,.062],[-.29,.228,.02],[-.17,.205,-.015],[-.08,.138,-.02],[.08,.138,-.02],[.17,.205,-.015],[.29,.228,.02],[.42,.222,.062]],.0118,{steps:54,ring:12,side:[0,1,0]}),sweep([[-.17,.205,-.015],[.17,.205,-.015]],.007,{ring:10,side:[0,1,0]}))
 f.add(m.red,sweep([[-.075,.207,-.015],[.075,.207,-.015]],[.024,.024],{ring:16,side:[0,1,0]}))
 for(const k of [-1,1]){
  f.add(m.grip,sweep([[k*.295,.2275,.021],[k*.425,.2215,.064]],t=>.0175+.0009*Math.cos(t*110),{steps:52,ring:14,side:[0,1,0]}))
  f.add(m.black,sweep([[k*.255,.225,-.005],[k*.28,.222,-.03],[k*.37,.207,-.012],[k*.425,.203,.012]],[.004,.0085],{ring:8,side:[0,1,0]}),sweep([[k*.435,.222,.066],[k*.45,.225,.01],[k*.36,.218,-.06],[k*.24,.21,-.045]],.006,{ring:8,side:[0,1,0]}))
  f.add(m.plastic,panel([[[k*.445,.265,.02],[k*.45,.215,.0],[k*.44,.165,.01]],[[k*.37,.28,-.062],[k*.375,.215,-.075],[k*.37,.155,-.055]],[[k*.27,.255,-.06],[k*.27,.21,-.07],[k*.27,.175,-.055]]].map(r=>k>0?r:r.slice().reverse()),.004))
 }
 f.add(m.black,sweep([[.2,.215,-.03],[.12,.18,-.12],[.05,.02,-.12],[.07,-.2,-.05],[.075,-.5,-.02]],.004,{ring:6}),sweep([[-.2,.215,-.03],[-.11,.17,-.12],[-.04,.05,-.08],[-.03,-.05,.02]],.0035,{ring:6}))
 // Lamp cowl and instrument.
 f.add(m.red,loft([[-.155,.03,.05,.05,2.4],[-.135,.03,.098,.095,2.8],[-.09,.045,.115,.115,3],[-.045,.06,.1,.1,3],[-.03,.06,.05,.05,2.4]],{ring:30}))
 {const g=new T.CylinderGeometry(.066,.066,.02,30);g.rotateX(Math.PI/2);g.translate(0,.025,-.152);f.add(m.lamp,g);const h=new T.TorusGeometry(.068,.007,8,34);h.translate(0,.025,-.158);f.add(m.black,h)}
 f.add(m.glass,panel([[[-.09,.13,-.1],[0,.135,-.145],[.09,.13,-.1]],[[-.09,.23,-.075],[0,.245,-.11],[.09,.23,-.075]],[[-.065,.32,-.035],[0,.335,-.06],[.065,.32,-.035]]],.003))
 {const g=new T.BoxGeometry(.13,.07,.02);g.rotateX(-.9);g.translate(0,.185,-.075);f.add(m.plastic,g)}
 f.add(m.red,panel([[[-.045,-.235,.17],[0,-.195,.18],[.045,-.235,.17]],[[-.062,-.165,.0],[0,-.125,.0],[.062,-.165,.0]],[[-.06,-.17,-.18],[0,-.13,-.19],[.06,-.17,-.18]],[[-.035,-.27,-.36],[0,-.245,-.375],[.035,-.27,-.36]]],.005))
 f.finish(steer)
 const lower=new T.Group();steer.add(lower)
 const l=assembly()
 for(const k of [-1,1])l.add(m.alloy,sweep([[k*.098,floorAt+.09,-.012],[k*.098,floorAt+.02,-.02],[k*.096,floorAt-.02,-.034]],t=>[.018,.027],{ring:14,steps:8}))
 l.add(m.black,rod([-.11,floorAt,-.03],[.11,floorAt,-.03],.011,12),plate([[-.05,floorAt+.115],[-.12,floorAt+.13],[-.12,floorAt+.06],[-.07,floorAt+.05]],.04,{x:-.076}))
 l.finish(lower)
 const frontHub=new T.Group();frontHub.position.set(0,floorAt,-.03);lower.add(frontHub);frontHub.add(roadWheel(RF,.085,.279,false))
 return {
  root,body,wheels:[back,frontHub],radius:RR,base:[rear[1],front[1]],travel:[.19,.2],lean:1,seat:V(0,.975,.12),pedals:false,
  pose({turn,sag,roll}){
   steer.rotation.set(.471,0,0);steer.rotateY(turn);lower.position.y=sag[1]
   arm.rotation.x=-Math.asin(Math.min(.6,sag[0]/.51));back.rotation.x=-roll[0];frontHub.rotation.x=-roll[1]*RR/RF
  },
  grips:k=>steer.localToWorld(V(k*.365,.243,.04)),
  feet:k=>body.localToWorld(V(k*.185,.374,.075))
 }
}
