// The other people on the trail. They share the trekker's body and walk, and differ in
// clothes, colours, hats, hair, loads and size.
import * as T from 'three'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {rig} from './rig.js'
import {garments,namaste,topiHat} from './guide.js'
import {motion} from './locomotion.js'
import {lamps} from './materials.js'

const {clamp}=T.MathUtils
// kind: 0 down jacket, 1 two-colour shell, 2 patterned wool, 3 long coat over light sleeves.
export const looks={
 Suman:{size:1,kind:1,jacket:'#2f6272',trim:'#b5793c',legs:'#343a44',shoes:'#4a3a2c',pack:'#8c3f30',skin:[.80,.66,.55],hat:'cap',cap:'#8a7a5c',beard:.25,color:'#7fd4ff',voice:{pitch:1.04,rate:1.04}},
 Maya:{size:.93,kind:0,jacket:'#8c3355',trim:'#8c3355',legs:'#262a33',shoes:'#6b4a3a',pack:'#336478',skin:[.86,.70,.58],hat:'beanie',cap:'#c9a648',braid:true,scarf:'#d8c49a',color:'#ff9fd0',voice:{female:true,pitch:1.1,rate:1.03}},
 Bishnu:{size:.95,kind:2,jacket:'#5a3a26',trim:'#a98a55',legs:'#4b4a3b',shoes:'#2f3b2c',bare:true,doko:true,skin:[.62,.48,.39],hat:'topi',beard:.7,color:'#ffd070',voice:{pitch:.86,rate:.97}},
 Pemba:{size:.98,kind:0,jacket:'#a4552c',trim:'#a4552c',legs:'#23262b',shoes:'#3a3632',pack:'#33373d',skin:[.70,.55,.45],hat:'beanie',cap:'#25395c',beard:.15,color:'#ffab73',voice:{pitch:.97,rate:1}},
 Baje:{size:.92,kind:3,jacket:'#3a3d44',trim:'#a59c88',legs:'#8f8672',shoes:'#3b2d22',bare:true,stick:true,skin:[.64,.50,.41],hat:'topi',beard:1,grey:true,color:'#e2dcc9',voice:{pitch:.8,rate:.87}},
 // They live in the villages (villagers.js).
 Didi:{size:.93,kind:3,jacket:'#4a2338',trim:'#c48a96',legs:'#3a2030',shoes:'#4a3428',bare:true,skin:[.74,.58,.47],hat:'scarf',cap:'#a8433c',braid:true,color:'#ffb3a7',voice:{female:true,pitch:1.05,rate:.98}},
 Hajurba:{size:.9,kind:3,jacket:'#4a1f22',trim:'#a08c70',legs:'#3d3a34',shoes:'#332619',bare:true,skin:[.60,.46,.37],hat:'topi',beard:.45,grey:true,color:'#f0d9a8',voice:{pitch:.78,rate:.85}},
 Aama:{size:.89,kind:2,jacket:'#3f4a34',trim:'#b8935a',legs:'#2a4236',shoes:'#3f3126',bare:true,skin:[.66,.51,.41],hat:'scarf',cap:'#5b4a7a',braid:true,grey:true,color:'#d9e6a0',voice:{female:true,pitch:.9,rate:.9}},
 Sarita:{size:.92,kind:1,jacket:'#3d6650',trim:'#b79a52',legs:'#3a2436',shoes:'#5a4636',pack:'#5b4568',skin:[.80,.64,.53],hat:'scarf',cap:'#97403a',braid:true,scarf:'#97403a',color:'#b9f2a4',voice:{female:true,pitch:1,rate:.98}}
}
const solid=(g,o)=>{const m=new T.Mesh(g,new T.MeshStandardMaterial(o));m.castShadow=m.receiveShadow=true;return m}
const tint=c=>({value:new T.Color(c)})

// The same body in another shape. How far each point of the standing body moves:
const {smoothstep:ease}=T.MathUtils,shapes={
 // without a rucksack, the pack pressed flat against the back
 bare:(p,wear,d)=>{if(wear===5)d.z=-(p.z-.135)*.93},
 // a woman: narrower shoulders, waist and jaw
 her:(p,wear,d)=>{
  if(wear===1){const k=ease(p.y,1.56,1.62)*(1-ease(p.y,1.66,1.73))*(1-ease(p.z,-.02,.05));d.x=-p.x*.15*k;d.z=.006*k;return}
  if(wear===3)return
  const arm=ease(Math.abs(p.x),.2,.235)
  d.x=T.MathUtils.lerp(p.x*(ease(p.y,.72,.92)*.05-ease(p.y,.95,1.12)*.15+ease(p.y,1.15,1.42)*.03),-Math.sign(p.x)*.019,arm)
 }
},cut=new WeakMap()
shapes.both=(p,wear,d)=>{shapes.her(p,wear,d);shapes.bare(p,wear,d)}
function shaped(o,sewn,shape){
 const made=cut.get(sewn)??{};cut.set(sewn,made);if(made[shape])return made[shape]
 const g=sewn.clone(),{position,normal,wear,place}=g.attributes,at=new T.Vector3(),a=new T.Vector3(),q=new T.Vector3(),m=new T.Matrix3(),back=new T.Vector3(),stood=new T.Vector3()
 for(let i=0;i<position.count;i++){
  back.set(0,0,0);shapes[shape](stood.fromBufferAttribute(place,i),wear.getX(i),back);if(back.lengthSq()<1e-10)continue
  // How this point moves when its spot in the mesh moves, so that it can be pulled in along the back.
  at.fromBufferAttribute(position,i);const e=1e-3,to=p=>o.applyBoneTransform(i,p).applyMatrix4(o.matrixWorld),zero=to(q.copy(at)).clone(),cols=[0,1,2].map(k=>{a.copy(at).setComponent(k,at.getComponent(k)+e);return to(a.clone()).sub(zero).divideScalar(e)})
  m.set(cols[0].x,cols[1].x,cols[2].x,cols[0].y,cols[1].y,cols[2].y,cols[0].z,cols[1].z,cols[2].z).invert()
  back.applyMatrix3(m);position.setXYZ(i,at.x+back.x,at.y+back.y,at.z+back.z)
  if(shape!=='her'&&wear.getX(i)===5){back.set(0,.1,1).applyMatrix3(m).normalize();normal.setXYZ(i,back.x,back.y,back.z)}
 }
 return made[shape]=g
}
function clothe(o,look){
 const m=o.material=o.material.clone(),u={jacketC:tint(look.jacket),trimC:tint(look.trim),legsC:tint(look.legs),shoesC:tint(look.shoes),packC:tint(look.pack??look.jacket),skinT:{value:new T.Vector3(...look.skin)},plain:{value:look.bare?1:0},style:{value:new T.Vector4(look.kind,look.beard??0,look.grey?1:0,look.voice.female?1:0)}}
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,u)
  s.vertexShader='attribute float wear;attribute vec3 place;varying float vWear;varying vec3 vPlace;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvWear=wear;vPlace=place;')
  s.fragmentShader='varying float vWear;varying vec3 vPlace;uniform vec3 jacketC,trimC,legsC,shoesC,packC,skinT;uniform vec4 style;uniform float plain;\nfloat fh(vec3 p){return fract(sin(dot(p,vec3(41.3,289.1,97.7)))*43758.5453);}\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  {vec3 c=diffuseColor.rgb;float lum=dot(c,vec3(.3,.59,.11)),warm=(c.r-c.b)/max(c.r,.02),part=floor(vWear+.5),k=clamp(lum/.05,.42,1.25);
   float bare=smoothstep(.07,.15,lum)*smoothstep(.34,.5,warm);
   vec3 skin=c*skinT,p=vPlace;
   if(part<.5)c=skin;
   else if(part<1.5){
    float jaw=smoothstep(1.652,1.628,p.y)*smoothstep(-.015,-.06,p.z),lip=smoothstep(.010,.004,abs(p.y-1.622))*smoothstep(.032,.022,abs(p.x)),tash=smoothstep(.009,.004,abs(p.y-1.643))*smoothstep(.04,.028,abs(p.x))*step(p.z,-.09);
    float hair=max(jaw*(1.-lip),tash)*(.72+.28*fh(floor(p*900.)))*style.y;
    vec3 dark=mix(vec3(.018,.013,.010),vec3(.42,.41,.39),style.z);
    float eyes=smoothstep(.02,.012,abs(p.y-1.682))*step(p.z,-.07);
    // Women: a smooth face, with a little colour on the lips.
    vec3 even=vec3(.47,.285,.20)*skinT*(.8+.2*clamp(lum/.22,.4,1.4));
    float shaven=max(smoothstep(1.668,1.645,p.y)*smoothstep(.02,-.05,p.z)*step(1.53,p.y),tash)*(1.-lip)*style.w;
    skin=mix(skin,even,shaven*.85);
    c=mix(mix(skin,dark,hair*.8),dark*(.6+lum*6.),(1.-bare)*(1.-eyes)*step(1.6,p.y)*smoothstep(1.0,.4,style.w*step(p.z,-.09)*step(p.y,1.66)));
    c=mix(c,vec3(.36,.10,.085),lip*step(p.z,-.09)*.6*style.w);
   }else if(part<2.5)c=legsC*clamp(lum/.05,.45,1.2);
   else if(part<3.5)c=shoesC*clamp(lum/.05,.4,1.3);
   else if(part<4.5){
    float arm=smoothstep(.20,.235,abs(p.x));vec3 wool=jacketC*k;
    if(style.x<.5){float row=abs(fract(p.y*17.)-.5)*2.,puff=smoothstep(.0,.22,1.-row);wool*=mix(.5,1.,puff);}
    else if(style.x<1.5)wool=mix(wool,trimC*k,smoothstep(1.335,1.345,p.y));
    else if(style.x<2.5){
     // Knitted bands of steps and diamonds.
     float y=fract(p.y*6.2),zig=abs(fract((p.x+p.z*.7)*17.)-.5);
     wool=mix(wool,trimC*k,max(step(abs(y-.5),.025),step(abs(abs(y-.5)-.17),.012+.07*zig-.012)*.85));
     wool*=.86+.14*sin(p.y*620.)*sin((p.x+p.z)*560.);
    }else wool=mix(wool,trimC*clamp(lum/.05,.6,1.1),arm);
    c=mix(wool,skin,bare*smoothstep(1.36,1.42,p.y));
   }else c=packC*mix(clamp(lum/.05,.35,1.4),.8,plain);
   // Dyed cloth in mountain sun is never pure in colour.
   if(part>1.5)c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.86);
   diffuseColor.rgb=c;}`).replace('#include <normal_fragment_maps>','vec3 smoothN=normal;\n#include <normal_fragment_maps>\nif(vWear>4.5&&plain>.5)normal=smoothN;')
 }
 m.customProgramCacheKey=()=>'folk'
}
export function blossoms(color){
 const c=document.createElement('canvas'),n=c.width=c.height=128,g=c.getContext('2d');g.fillStyle=color;g.fillRect(0,0,n,n)
 for(let i=0;i<16;i++){const x=(i%4)*32+(i>>2)%2*16+8,y=(i>>2)*32+14;for(let k=0;k<5;k++){const a=k*1.2566;g.fillStyle='#ecd9b8';g.beginPath();g.arc(x+Math.cos(a)*4,y+Math.sin(a)*4,2.7,0,7);g.fill()}g.fillStyle='#d9a441';g.beginPath();g.arc(x,y,2.2,0,7);g.fill()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,2);t.anisotropy=4;return t
}
export function wicker(){
 const c=document.createElement('canvas'),n=c.width=c.height=128,g=c.getContext('2d')
 g.fillStyle='#4a3318';g.fillRect(0,0,n,n)
 for(let y=0;y<8;y++)for(let x=0;x<8;x++){const up=(x+y)%2;g.fillStyle=['#a57c42','#b88e50','#95703a'][(x*3+y*5)%3];if(up)g.fillRect(x*16+1,y*16+4,16,8);else g.fillRect(x*16+4,y*16+1,8,16)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(5,2);t.anisotropy=4;return t
}
export function person(scene,hero,name){
 const look=looks[name],root=new T.Group(),model=clone(hero.root.children[0]);root.add(model);scene.add(root);root.updateMatrixWorld(true)
 const kin=hero.walker(model),{head,neck,spine,hips}=kin,chest=kin.bone('Spine2')
 model.traverse(o=>{
  if(!o.isSkinnedMesh)return
  const sewn=garments(o);o.geometry=look.bare?shaped(o,sewn,look.voice.female?'both':'bare'):look.voice.female?shaped(o,sewn,'her'):sewn
  o.castShadow=o.receiveShadow=true;o.computeBoundingSphere();o.boundingSphere.radius*=1.35;o.frustumCulled=true
  clothe(o,look)
 })
 const put=(bone,m,x=0,y=0,z=0)=>{m.position.set(x,y,z);root.add(m);m.updateMatrixWorld(true);bone.attach(m);return m}
 const knit={color:look.cap??'#6b6257',roughness:.95}
 if(look.hat==='topi'){const t=topiHat();root.add(t);t.updateMatrixWorld(true);head.attach(t)}
 if(look.hat==='beanie'){
  const g=new T.SphereGeometry(1,28,12,0,Math.PI*2,0,Math.PI*.56),q=g.attributes.position
  for(let i=0;i<q.count;i++){const a=Math.atan2(q.getZ(i),q.getX(i)),r=1+.018*Math.cos(a*28);q.setXYZ(i,q.getX(i)*r,q.getY(i),q.getZ(i)*r)}g.computeVertexNormals()
  const cap=solid(g,knit);cap.scale.set(.112,.121,.139);cap.rotation.x=.12;put(head,cap,0,1.752,-.029)
  const brim=solid(new T.TorusGeometry(1,.115,10,32),knit);brim.scale.set(.108,.134,.13);brim.rotation.x=Math.PI/2+.12;put(head,brim,0,1.735,-.028)
  put(head,solid(new T.IcosahedronGeometry(.031,2),{color:look.voice.female?'#f4efe4':look.cap,roughness:1}),0,1.878,-.012)
 }
 if(look.hat==='cap'){
  // A sun hat with a soft brim.
  const hat=solid(new T.LatheGeometry([[1.62,-.36],[1.58,-.33],[1.02,-.02],[1,.0],[.97,.55],[.86,.80],[.5,.9],[0,.92]].map(p=>new T.Vector2(...p)),36),{color:look.cap,roughness:.92,side:T.DoubleSide});hat.scale.set(.108,.105,.131);hat.rotation.x=.08;put(head,hat,0,1.752,-.027)
  const ring=solid(new T.CylinderGeometry(1.012,1.025,.17,36,1,true),{color:'#231d18',roughness:.8});ring.scale.set(.108,.105,.131);ring.rotation.x=.08;put(head,ring,0,1.765,-.026)
 }
 if(look.hat==='scarf'){
  // A printed cotton scarf, folded over the hair and tied at the neck.
  const print=blossoms(look.cap),cotton={map:print,roughness:.95,side:T.DoubleSide},g=new T.SphereGeometry(1,48,26,0,Math.PI*2,0,Math.PI*.64),q=g.attributes.position
  for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),low=ease(y,.75,-.35),r=1+.022*low*Math.sin(Math.atan2(z,x)*13)+.03*low*Math.max(0,z)+.012*Math.sin(y*17+x*5)*low;q.setXYZ(i,x*r,y*(1-.04*z),z*r)}g.computeVertexNormals()
  const wrap=solid(g,cotton);wrap.scale.set(.119,.123,.147);wrap.rotation.x=.5;put(head,wrap,0,1.735,-.018)
  for(const k of [-1,1]){const tail=solid(new T.ConeGeometry(.028,.13,8,3,true),cotton);tail.scale.z=.35;tail.rotation.set(.25,0,k*.32+Math.PI);put(head,tail,k*.022,1.585,.118)}
 }
 if(look.braid){
  const hair={color:'#120d0b',roughness:.55},back=solid(new T.SphereGeometry(1,24,14),hair);back.scale.set(.092,.098,.072);put(head,back,0,1.70,.042)
  const curve=new T.CatmullRomCurve3([[.05,1.66,.085],[.115,1.60,.06],[.15,1.50,-.045],[.135,1.38,-.135],[.125,1.26,-.150]].map(p=>new T.Vector3(...p))),beads=[]
  // Three strands: flat, slanting locks that overlap down the plait.
  for(let i=0;i<=34;i++){const k=i/34,g=new T.SphereGeometry(1,10,7),p=curve.getPoint(k),r=.024*(1-.42*k),way=i%2?1:-1;g.scale(r*.86,r*1.25,r*.8);g.rotateZ(way*.62);g.translate(p.x+way*r*.34,p.y,p.z);beads.push(g)}
  put(chest,solid(mergeGeometries(beads),hair));put(chest,solid(new T.SphereGeometry(.017,10,8),{color:look.scarf??look.cap,roughness:.8}),.125,1.245,-.151)
 }
 if(look.scarf){
  // A knitted scarf: two loose turns round the neck and an end down the front.
  const wool={color:look.scarf,roughness:1},turn=(size,tube,y,tilt,seed)=>{const g=new T.TorusGeometry(1,tube,12,44),q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),a=Math.atan2(y,x),r=1+.05*Math.sin(a*3+seed)+.035*Math.sin(a*7+seed*2);q.setXYZ(i,x*r,y*r,q.getZ(i)*(1+.22*Math.sin(a*5+seed))+.1*Math.sin(a*2+seed))}g.computeVertexNormals();const m=solid(g,wool);m.scale.setScalar(size);m.scale.y*=1.16;m.rotation.x=Math.PI/2-tilt;put(chest,m,0,y,-.012)}
  turn(.072,.36,1.522,.26,1);turn(.064,.34,1.556,.12,4)
  const end=solid(new T.CapsuleGeometry(.03,.17,4,10),wool);end.scale.z=.42;end.rotation.set(-.12,0,.12);put(chest,end,-.045,1.405,-.142)
 }
 if(look.doko){
  const basket=new T.Group(),weave=wicker(),shell=solid(new T.LatheGeometry([[.10,0],[.135,.02],[.19,.28],[.235,.52],[.245,.54],[.23,.54],[.18,.28]].map(p=>new T.Vector2(...p)),28),{map:weave,roughness:.9,side:T.DoubleSide});basket.add(shell)
  const bag=(x,y,z,a,b,c,color)=>{const m=solid(new T.SphereGeometry(1,16,12),{color,roughness:1});m.position.set(x,y,z);m.scale.set(a,b,c);basket.add(m)}
  bag(-.06,.58,0,.16,.12,.15,'#d9cfb4');bag(.09,.60,.03,.12,.13,.13,'#c9b98f');bag(0,.72,-.01,.17,.075,.13,'#2f6aa8')
  const rope=(...p)=>{const m=solid(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q=>new T.Vector3(...q))),20,.009,6),{color:'#c9ae78',roughness:1});root.add(m);m.updateMatrixWorld(true);return m}
  basket.rotation.x=.08;put(chest,basket,0,1.02,.355)
  // The namlo: a band over the forehead that carries the basket.
  const band=solid(new T.CylinderGeometry(1,1,.035,30,1,true,Math.PI*.42,Math.PI*1.16),{color:'#d8c79a',roughness:1,side:T.DoubleSide});band.scale.set(.112,1,.138);band.rotation.x=-.25;put(head,band,0,1.742,-.03)
  for(const k of [-1,1])chest.attach(rope([k*.108,1.73,-.02],[k*.15,1.62,.12],[k*.2,1.45,.26],[k*.225,1.36,.33]))
 }
 let stick=null
 if(look.stick){stick=solid(new T.CylinderGeometry(.013,.010,1.16,9),{color:'#6b4a2b',roughness:.85});root.add(stick)}
 // A small lamp on the forehead, lit in the dark.
 const lamp=solid(new T.CylinderGeometry(.011,.013,.012,14),{color:'#77808a',emissive:'#dcecff',emissiveIntensity:0,roughness:.3});lamp.rotation.x=Math.PI/2;lamp.castShadow=false;put(head,lamp,0,look.hat==='topi'?1.772:1.752,look.hat==='topi'?-.166:look.hat==='cap'?-.172:-.174)
 root.scale.setScalar(look.size);root.updateMatrixWorld(true)
 const body=rig(root,kin.bone),join=namaste(root,body),turn=new T.Quaternion(),e=new T.Euler(),spin=(x,y,z)=>turn.setFromEuler(e.set(x,y,z)),v=new T.Vector3()
 const dir=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(root.quaternion),spot=(x,y,z)=>root.localToWorld(new T.Vector3(x,y,z)),arm=body.arms.map(a=>[a.upper.o,a.lower.o,a.hand.o,...a.fingers.map(f=>f.o)])
 root.userData.mover=true;root.visible=false;root.rotation.order='YXZ'
 const me={name,color:look.color,voice:look.voice,look,root,size:look.size,m:motion(),x:0,s:0,yaw:0,side:0,greet:0,talk:0,gaze:0,nod:0,body:{x:0,s:0,r:0},time:Math.random()*50,
  head:()=>head.localToWorld(v.set(0,.1,.05)),
  // Something worn at the waist.
  waist(m){hips.attach(m)},
  // Place the whole body. watch: a point they look at. greeting and talking: 0 or 1.
  pose(dt,{watch=null,greeting=0,talking=0}={}){
   const {m}=me,t=me.time+=dt;lamp.visible=lamps.value>.05&&!me.task;lamp.material.emissiveIntensity=lamps.value*5
   root.position.set(me.x,m.base??0,-me.s);root.rotation.y=-me.yaw
   // Those who live here sit or work: seat {high,lean} instead of standing, task() for hands and feet.
   if(me.seat)kin.seat(me.seat.high,me.seat.lean+.012*Math.sin(t*1.7));else kin.walk(m,look.size)
   root.updateMatrixWorld(true)
   let goal=0,up=0
   if(watch){const q=root.worldToLocal(v.copy(watch));goal=Math.atan2(-q.x,-q.z);if(Math.abs(goal)>2.2)goal=0;goal=clamp(goal,-1.1,1.1);up=clamp(Math.atan2(q.y-1.66,Math.hypot(q.x,q.z)),-.5,.4)}
   me.gaze+=(goal-me.gaze)*(1-Math.exp(-dt*4.5));me.nod+=(up-me.nod)*(1-Math.exp(-dt*4))
   me.greet+=(greeting-me.greet)*(1-Math.exp(-dt*4.2));me.talk+=(talking-me.talk)*(1-Math.exp(-dt*5))
   const k=me.greet*me.greet*(3-2*me.greet),say=me.talk,load=look.doko?.22:look.stick?.10:0
   spine.quaternion.premultiply(spin(load+.10*k,me.gaze*.14,0))
   neck.rotateY(me.gaze*.4);head.rotateY(me.gaze*.46)
   head.rotateX(-load*.8+.16*k-me.nod*.6+say*(.05*Math.sin(t*5.3)+.035*Math.sin(t*8.1)));head.rotateZ(say*.04*Math.sin(t*2.7))
   root.updateMatrixWorld(true)
   // Porters hold their straps, old people lean on a stick, and talkers use a hand.
   if(look.doko)for(const i of [0,1]){const s=i?1:-1;body.hold(i,spot(s*.115,1.275,-.18),dir(-s*.55,.75,-.12),dir(0,-.1,1),dir(s*.75,-1,.25),.85,.07,.03)}
   if(stick){
    const swing=Math.sin(m.phase*Math.PI)*m.weight,z=-.25-.13*swing,lift=.05*m.weight*Math.max(0,Math.cos(m.phase*Math.PI)),grip=spot(.27,1.0+lift,z);body.hold(1,grip,dir(-.15,-.1,-1),dir(-1,0,0),dir(.6,-1,.4),1,.075,.026)
    stick.position.set(.27,.53+lift,z-.02+.02*swing);stick.rotation.set(-.06-.10*swing,0,.02)
   }
   if(me.task)me.task({body,spot,dir,t,dt,k,say})
   const hand=stick?0:1,wave=me.task?0:say*(1-k)*clamp(.5+.8*Math.sin(t*.9),0,1)*(look.doko?0:1)
   if(wave>.01){
    const s=hand?1:-1,keep=arm[hand].map(o=>[o,o.quaternion.clone()])
    body.hold(hand,spot(s*(.20+.05*Math.sin(t*2.1)),1.13+.07*Math.sin(t*3.2),-.30-.03*Math.sin(t*2.6)),dir(-s*.25,.35,-1),dir(-s*.55,.85,.1),dir(s*.7,-1,.35),.12,.08,.02)
    for(const [o,q] of keep)o.quaternion.slerpQuaternions(q,o.quaternion.clone(),wave)
   }
   if((!look.doko||k>.5)&&!me.task)join(look.doko?0:k)
  }
 }
 return me
}
