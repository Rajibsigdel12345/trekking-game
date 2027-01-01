// Loaded animals on the trail: mule trains in the warm valleys, yaks in the high country, and yaks grazing on the high
// pastures. Every kind is a handful of instanced parts (body, hair, bags, gear, head, legs), so a whole train costs
// about as much to draw as one animal. The feet are planted by gaits.js, like those of the dogs and the horse.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sweep,ball,build} from './parts.js'
import {hair,hairLook,wind} from './horse.js'
import {gait,plant} from './gaits.js'

const {lerp,clamp,smoothstep}=T.MathUtils,V=(...a)=>new T.Vector3(...a),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const random=seed=>()=>(seed=seed*16807%2147483647)/2147483647
// All parts carry a colour of their own; the hide's colour comes from the animal.
export function tone(g,c){
 const n=g.attributes.position.count,a=new Float32Array(n*3),q=typeof c==='function'?c:()=>c
 for(let i=0;i<n;i++)a.set(q(g.attributes.position.getX(i),g.attributes.position.getY(i),g.attributes.position.getZ(i)),i*3)
 if(!g.index)g.setIndex([...Array(n).keys()])
 return g.setAttribute('color',new T.BufferAttribute(a,3))
}
const paint=c=>new T.Color(c).toArray()
// A body from cross sections: [z, middle height, half width, half height]. Below the middle it can be fuller or flatter.
export function loft(stations,{ring=22,steps=26,lump=.012,seed=5}={}){
 const pos=[],uv=[],idx=[],R=random(seed),waves=Array.from({length:7},()=>[R()*7+2,R()*7,R()*3+1,R()*6]),n=stations.length-1
 const at=(k,i)=>{const f=k*n,a=Math.min(n-1,Math.floor(f)),t=f-a,p=j=>stations[clamp(j,0,n)][i],p0=p(a-1),p1=p(a),p2=p(a+1),p3=p(a+2);return .5*(2*p1+(p2-p0)*t+(2*p0-5*p1+4*p2-p3)*t*t+(3*p1-p0-3*p2+p3)*t*t*t)}
 for(let i=0;i<=steps;i++){
  const k=i/steps,z=at(k,0),y=at(k,1),w=Math.max(.004,at(k,2)),h=Math.max(.004,at(k,3))
  for(let j=0;j<=ring;j++){
   const a=j/ring*Math.PI*2,s=Math.sin(a),c=Math.cos(a);let q=0;for(const [f,g,m,o] of waves)q+=Math.sin(z*f+g)*Math.sin(a*Math.round(m)+o)
   const r=1+q*lump
   pos.push(s*w*r*(1-.08*c*c*c),y+c*h*r,z);uv.push(j/ring*5,z*2.2)
   if(i<steps&&j<ring){const e=i*(ring+1)+j,f=e+ring+1;idx.push(e,f,e+1,e+1,f,f+1)}
  }
 }
 return build(pos,null,uv,idx)
}
// A stuffed sack or duffel along a line, with creases and drawn-in ends.
function sack(from,to,r,{side=[1,0,0],seed=3,flat=.82}={}){
 const R=random(seed),a=R()*6,g=sweep([from,from.map((v,i)=>(v+to[i])/2+(i===1?-.012:0)),to],t=>{const e=(1-Math.abs(2*t-1)**7)**.5*(1+.035*Math.sin(t*19+a)),q=Math.max(.02,r*e);return [q*flat,q]},{steps:14,ring:14,side})
 return g
}
const fur=()=>{
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),R=random(17);g.fillStyle='#a8a8a8';g.fillRect(0,0,256,256)
 // Strands lie across the picture: that is down the flank.
 for(let i=0;i<2600;i++){const x=R()*256,y=R()*256,q=95+R()*150|0,l=10+R()*26;g.strokeStyle=`rgba(${q},${q},${q},.5)`;g.lineWidth=.8+R()*1.3;for(const u of [0,-256])for(const v of [0,256]){g.beginPath();g.moveTo(x+u,y-v);g.quadraticCurveTo(x+u+l*.5,y-v+R()*4-2,x+u+l,y-v+R()*7-3.5);g.stroke()}}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
const weave=()=>{
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),R=random(23)
 for(let y=0;y<64;y+=2)for(let x=0;x<64;x+=2){const q=200+R()*40+((x>>1)+(y>>1)&1?5:-5)|0;g.fillStyle=`rgb(${q},${q},${q})`;g.fillRect(x,y,2,2)}
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t
}

const kinds={
 yak(){
  const R=random(41),hide=(x,y,z)=>{const k=.85+.3*R();return [k,k,k]}
  const body=loft([[-.76,1.04,.05,.08],[-.70,1.03,.17,.25],[-.56,1.07,.26,.37],[-.38,1.11,.31,.45],[-.16,1.06,.35,.44],[.12,1.0,.38,.42],[.40,.99,.365,.40],[.62,1.01,.30,.36],[.78,1.03,.18,.25],[.84,1.03,.05,.08]],{lump:.014})
  // The long skirt hangs from the flanks, thickest at the shoulder and the haunch.
  const roots=[],mane=[]
  for(let i=0;i<230;i++){const z=lerp(-.66,.76,R()),k=R()<.5?-1:1,wide=.36*Math.sqrt(Math.max(.05,1-((z-.06)/.9)**2));roots.push([V(k*wide*(.93+.08*R()),.80+.20*R(),z),V(k*.75,-.5,(R()-.5)*.5)])}
  for(let i=0;i<46;i++)roots.push([V((R()-.5)*.34,.84+.16*R(),-.68-.05*R()),V((R()-.5)*.5,-.4,-.8)])
  for(let i=0;i<36;i++){const a=R()*6.283;mane.push([V(Math.cos(a)*.035,1.24-R()*.05,.82+Math.sin(a)*.03),V(Math.cos(a)*.3,-.1,.9)])}
  for(let i=0;i<70;i++){const z=lerp(-.05,.80,R()),k=R()<.5?-1:1,a=.35+.9*R(),e=1-smoothstep(z,.45,.95)*.55;roots.push([V(k*Math.sin(a)*.37*e,1.0+Math.cos(a)*.40*e,z),V(k*.8,.12,.35)])}
  for(let i=0;i<60;i++){const z=lerp(-.62,-.1,R()),k=R()<.5?-1:1;roots.push([V(k*(.12+.14*R()),1.46-.12*R(),z),V(k*.7,.25,(R()-.5)*.4)])}
  const coat=mergeGeometries([hair(roots,{length:.44,width:.075,fall:V(0,-1,.05),curl:.05,seed:5}),hair(mane,{length:.78,width:.07,fall:V(0,-1,.10),curl:.07,seed:9})])
  // Head: broad brow, long muzzle, horns that go out, up and in.
  const base=[0,1.10,-.60],o=(x,y,z)=>[x-base[0],y-base[1],z-base[2]],parts=[]
  parts.push(tone(sweep([o(0,1.12,-.50),o(0,1.12,-.76),o(0,1.10,-.98)],t=>[lerp(.21,.125,t),lerp(.27,.165,t)],{steps:10,ring:16}),hide))
  parts.push(tone(sweep([o(0,1.17,-.94),o(0,1.10,-1.05),o(0,.96,-1.17),o(0,.84,-1.26),o(0,.805,-1.285)],t=>[t>.97?.06:lerp(.135,.092,smoothstep(t,0,.7)),t>.97?.055:lerp(.14,.083,smoothstep(t,0,.8))],{steps:16,ring:16}),(x,y,z)=>{const k=smoothstep(-z,.615,.69);return [1+1.5*k,1+1.55*k,1+1.6*k]}))
  for(const k of [-1,1]){
   parts.push(tone(sweep([o(k*.08,1.19,-.99),o(k*.20,1.215,-.99),o(k*.33,1.27,-1.02),o(k*.375,1.40,-1.05),o(k*.315,1.52,-1.0),o(k*.27,1.56,-.95)],t=>.036*(1-t)**.62+.004,{steps:18,ring:10}),(x,y)=>{const q=y>.36?1.6:4.6;return [q*1.1,q,q*.86]}))
   parts.push(tone(ball(o(k*.175,1.115,-.955),1,[.095,.036,.03],10),hide));parts.push(tone(ball(o(k*.104,1.065,-1.085),.019,[1,1,1],10),[.25,.2,.2]));parts.push(tone(ball(o(k*.040,.835,-1.325),.014,[1,1.3,.8],8),[.4,.35,.35]))
  }
  const lock=hair(Array.from({length:34},()=>[V((R()-.5)*.17-0,1.24-base[1],-1.0-base[2]+R()*.05),V((R()-.5)*.6,.3,-1)]),{length:.2,width:.05,fall:V(0,-1,-.25),curl:.03,seed:13})
  return {name:'yak',size:1,hides:['#241c19','#2e2420','#1b1614','#382c26','#4b4039'],body:tone(body,hide),coat,lock,head:mergeGeometries(parts),neck:V(...base),legs:{x:.17,front:-.40,rear:.52,hip:.76,upper:.355,lower:.43,thick:[.105,.066,.052]},
   load:{back:1.46,half:.36,blanket:['#7a2420','#c08a36','#24505a'],drop:.98},collar:[[0,1.40,-.72],[.24,1.12,-.70],[0,.80,-.80]],graze:.98,pace:.92,gap:2.95,bell:1}
 },
 mule(){
  const R=random(77),hide=(x,y)=>{const k=(.9+.2*R())*(y<.86?1.25:1);return [k,k*.99,k*.97]}
  const body=loft([[-.70,1.06,.04,.07],[-.64,1.07,.13,.21],[-.50,1.09,.205,.29],[-.28,1.09,.24,.30],[0,1.05,.27,.31],[.28,1.06,.275,.31],[.50,1.09,.235,.29],[.64,1.10,.15,.20],[.70,1.10,.04,.07]],{lump:.008,seed:8})
  const tail=[];for(let i=0;i<40;i++){const a=R()*6.283;tail.push([V(Math.cos(a)*.02,1.24-R()*.22,.70+Math.sin(a)*.02),V(Math.cos(a)*.2,-.2,.9)])}
  const coat=hair(tail,{length:.55,width:.04,fall:V(0,-1,.05),curl:.04,seed:4})
  const base=[0,1.20,-.50],o=(x,y,z)=>[x-base[0],y-base[1],z-base[2]],parts=[]
  parts.push(tone(sweep([o(0,1.13,-.40),o(0,1.34,-.62),o(0,1.60,-.84),o(0,1.68,-.92)],t=>[lerp(.15,.075,t),lerp(.24,.115,t)],{steps:12,ring:16}),hide))
  parts.push(tone(sweep([o(0,1.70,-.88),o(0,1.65,-.98),o(0,1.48,-1.13),o(0,1.33,-1.25),o(0,1.30,-1.27)],t=>[t>.97?.035:lerp(.092,.056,smoothstep(t,0,.8)),t>.97?.035:lerp(.118,.062,smoothstep(t,.05,.85))],{steps:16,ring:16}),(x,y,z)=>{const k=smoothstep(-z,.64,.75);return [1+2.1*k,1+1.9*k,1+1.7*k]}))
  for(const k of [-1,1]){
   parts.push(tone(sweep([o(k*.05,1.72,-.89),o(k*.085,1.86,-.885),o(k*.10,1.99,-.90)],t=>[.034*Math.sin(Math.PI*(.22+.76*t)),.014],{steps:10,ring:10,side:[1,0,0]}),(x,y)=>{const q=y>.70?.5:1;return [q,q,q]}))
   parts.push(tone(ball(o(k*.082,1.63,-1.005),.016,[1,1,1],10),[.2,.16,.16]));parts.push(tone(ball(o(k*.027,1.345,-1.30),.011,[1,1.3,.8],8),[.5,.4,.4]))
  }
  // A cropped mane stands on the crest.
  parts.push(tone(sweep([o(0,1.42,-.50),o(0,1.62,-.68),o(0,1.80,-.86)],t=>[.013,.05*(1-.3*t)],{steps:12,ring:8}),[.35,.32,.3]))
  // A plume and a red band, as lead mules wear them.
  parts.push(tone(ball(o(0,1.86,-.93),.035,[1,1.7,1],10),[6,.55,.4]))
  return {name:'mule',size:1,hides:['#4b2f1f','#35231a','#6b4a33','#5a5049','#2b1d17'],body:tone(body,hide),coat,head:mergeGeometries(parts),neck:V(...base),legs:{x:.125,front:-.44,rear:.50,hip:.90,upper:.42,lower:.51,thick:[.085,.047,.036]},
   load:{back:1.36,half:.265,blanket:['#8d2f26','#d8c9a4','#2d5f4e'],drop:1.02},collar:[[0,1.49,-.49],[.142,1.27,-.62],[0,1.08,-.765]],graze:.95,pace:1.12,gap:2.7,bell:1.35}
 },
 // The wild goat of the southern side, jharal in Nepali: dark brown, short bent horns, a long straw-coloured ruff.
 tahr:light=>kinds.naur(light,true),
 // The blue sheep of the dry high slopes, naur in Nepali: slate back, dark line on the flank, white belly. Only rams carry the great horns.
 naur(light,tahr=false){
  const R=random(23),hide=(x,y,z)=>{if(tahr){const k=(.85+.3*R())*(z>.38?.7:1);return [k,k,k]}const k=.9+.2*R(),low=smoothstep(.565-y,0,.05),line=smoothstep(.032-Math.abs(y-.578),0,.02)*(Math.abs(z)<.36?1:0),rump=smoothstep(z,.40,.45),w=Math.max(low,rump);return [k*lerp(lerp(1,.25,line),2.35,w),k*lerp(lerp(1,.25,line),2.5,w),k*lerp(lerp(1,.27,line),2.7,w)]}
  const shape=[[-.47,.71,.03,.05],[-.43,.70,.11,.15],[-.31,.69,.16,.21],[-.10,.665,.185,.215],[.10,.66,.19,.21],[.30,.69,.165,.19],[.42,.71,.11,.13],[.47,.73,.03,.04]],body=loft(shape,{lump:.008,seed:6})
  const tail=[];for(let i=0;i<16;i++)tail.push([V((R()-.5)*.04,.80-R()*.03,.45),V((R()-.5)*.3,-.3,.8)])
  const ruff=[],flank=[],nape=[]
  if(tahr){
   // Shaggy all over: a long mane from the neck down over the shoulders to the knees, thinning out behind them into the short coat of the flanks.
   const at=(z,j)=>{let i=0;while(i<shape.length-2&&shape[i+1][0]<z)i++;const [p,q]=[shape[i],shape[i+1]];return lerp(p[j],q[j],clamp((z-p[0])/(q[0]-p[0]),0,1))},much=light?.35:1
   const root=(z,a,k)=>[V(k*Math.sin(a)*(at(z,2)+.004),at(z,1)+Math.cos(a)*(at(z,3)+.004),z),V(k*Math.sin(a),Math.cos(a),0)]
   for(let i=0;i<620*much;i++){const z=lerp(-.45,.12,R()*(.5+.5*R())),k=R()<.5?-1:1,a=1.7*Math.sqrt(R()),[p,n]=root(z,a,k),v=.8+.4*R();ruff.push([p,n.clone().multiplyScalar(.45).add(V(0,-.35,.5)),1.05-.72*smoothstep(z,-.30,.12),[v,.88*v,.76*v],n])}
   for(let i=0;i<2100*much;i++){const z=lerp(-.22,.465,R()),k=R()<.5?-1:1,a=2.5*R(),[p,n]=root(z,a,k),v=.75+.4*R();flank.push([p,n.clone().multiplyScalar(.28).add(V(0,-.25-.3*Math.sin(a),.8)),1+.8*smoothstep(a,1.3,2.1),[.74*v,.58*v,.55*v],n])}
   for(let i=0;i<380*much;i++){const a=R()*6.283,t=R()**1.4,x=Math.cos(a);nape.push([V(x*lerp(.115,.052,t)-0,lerp(.77,1.0,t)-.80+Math.sin(a)*lerp(.05,.03,t),lerp(-.33,-.51,t)+.34+Math.sin(a)*lerp(.12,.06,t)),V(x*.7,-.2,.3+.3*Math.sin(a)),1-.55*t,[1,.88,.76]])}
  }
  const coat=ruff.length?mergeGeometries([hair(tail,{length:.1,width:.03,fall:V(0,-1,.05),curl:.02,seed:3}),hair(ruff,{length:.25,width:light?.034:.018,fall:V(0,-1,.12),curl:.03,seed:12,bends:5}),hair(flank,{length:.075,width:light?.026:.013,fall:V(0,-.55,.8),curl:.01,seed:29,bends:2})]):hair(tail,{length:.13,width:.03,fall:V(0,-1,.05),curl:.02,seed:3})
  const base=[0,.80,-.34],o=(x,y,z)=>[x-base[0],y-base[1],z-base[2]],parts=[],horns=[]
  parts.push(tone(sweep([o(0,.74,-.30),o(0,.88,-.42),o(0,1.02,-.52),o(0,1.05,-.56)],t=>[lerp(.125,.058,t),lerp(.17,.078,t)],{steps:10,ring:14}),(x,y,z)=>z<-.13-y*.35?[.5,.5,.52]:[1,1,1]))
  parts.push(tone(sweep([o(0,1.075,-.52),o(0,1.06,-.59),o(0,1.0,-.68),o(0,.945,-.75),o(0,.935,-.765)],t=>[t>.97?.022:lerp(.06,.036,smoothstep(t,0,.8)),t>.97?.022:lerp(.072,.038,smoothstep(t,.05,.85))],{steps:14,ring:14}),(x,y,z)=>{const k=smoothstep(-z,.37,.41);return [lerp(.8,2,k),lerp(.8,2,k),lerp(.82,2,k)]}))
  for(const k of [-1,1]){
   parts.push(tone(ball(o(k*.105,1.065,-.535),1,[.062,.022,.02],10),[1,1,1]));parts.push(tone(ball(o(k*.054,1.045,-.615),.0115,[1,1,1],10),[.15,.12,.1]))
   horns.push(tahr?tone(sweep([o(k*.024,1.11,-.55),o(k*.045,1.20,-.525),o(k*.062,1.235,-.45),o(k*.066,1.215,-.385)],t=>[.017*(1-t)**.6+.003,.030*(1-t)**.6+.004],{steps:14,ring:10}),[.55,.52,.5]):tone(sweep([o(k*.026,1.115,-.55),o(k*.085,1.205,-.53),o(k*.19,1.215,-.47),o(k*.275,1.14,-.38),o(k*.30,1.075,-.29),o(k*.29,1.06,-.23)],t=>.034*(1-t)**.7+.005,{steps:22,ring:10}),(x,y,z)=>{const q=.62+.16*Math.sin(Math.hypot(x,z)*120);return [q*1.05,q*.93,q*.74]}))
  }
  return {name:tahr?'tahr':'naur',ruff:tahr&&new T.Color(.78,.56,.36),size:tahr?1.04:1,hides:tahr?['#725644','#5f4838','#846a54','#523f32','#8f765e']:['#a59b89','#b0a289','#998f82','#b8a88d','#8f8b85'],body:tone(body,hide),coat,head:mergeGeometries(parts),horns:mergeGeometries(horns),lock:tahr?hair(nape,{length:.19,width:light?.03:.016,fall:V(0,-1,.12),curl:.03,seed:17,bends:5}):undefined,brow:V(0,1.115-base[1],-.55-base[2]),neck:V(...base),legs:{x:.08,front:-.28,rear:.32,hip:.60,upper:.27,lower:.345,thick:[.066,.033,.021],dark:!tahr},graze:1.25,dip:.14,reach:.62,pace:.9,gap:1.4,bell:0}
 }
}
// Blanket, wooden saddle, ropes and collar with its bell; and the bags, tinted for every animal.
function harness(o){
 const {back,half,blanket,drop}=o.load,gear=[],bags=[],mule=o.name==='mule',c=blanket.map(paint),wood=paint('#6d4c30'),rope=paint('#b9a47c'),leather=paint('#3a2417')
 const over=(z,w,off,col)=>{const pts=[];for(let i=-6;i<=6;i++){const a=i/6*1.25;pts.push([Math.sin(a)*(half+off),back-.40+Math.cos(a)*(.40+off),z])}return tone(sweep(pts,[w,.006],{steps:26,ring:6,side:[0,0,1]}),col)}
 for(let i=0;i<7;i++)gear.push(over(-.27+i*.09,.047,.022,c[[0,1,0,2,0,1,0][i]]))
 for(const z of [-.17,.17])for(const k of [-1,1])gear.push(tone(sweep([[k*(half+.05),back-.18,z],[k*.02,back+.13,z]],[.028,.014],{ring:8,side:[0,0,1]}),wood))
 for(const k of [-1,1])gear.push(tone(sweep([[k*.13,back+.045,-.30],[k*.13,back+.045,.30]],.017,{ring:8,side:[1,0,0]}),wood))
 // Side bags hang clear of the ribs, and one lies across the top.
 const out=half+.165,low=back-.36,r=mule?.20:.215
 for(const k of [-1,1])bags.push(sack([k*out,low,-.40],[k*out,low,.40],r,{seed:3+k,flat:.74}))
 bags.push(sack([-.34,back+.20,.02],[.34,back+.20,.02],.165,{side:[0,0,1],seed:9,flat:.95}))
 for(const z of [-.21,.21]){
  const e=r*.74+.006,q=r+.006,side=[[out*.62,back+.06,z*.8],[out-.03,low+q*.97,z],[out+e*.72,low+q*.70,z],[out+e,low,z],[out+e*.72,low-q*.72,z],[out-.02,low-q,z],[half*.72,back-(mule?.60:.80),z],[0,back-(mule?.64:.86),z]],loop=[[0,back+.375,z*.36],[.20,back+.355,z*.42],[.315,back+.20,z*.6],...side,...side.slice(0,-1).reverse().map(([x,y,w])=>[-x,y,w]),[-.315,back+.20,z*.6],[-.20,back+.355,z*.42]]
  gear.push(tone(sweep(loop,.0085,{steps:84,ring:6,closed:true}),rope))
 }
 const [top,mid,low2]=o.collar,ring=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2,k=(1-Math.cos(a))/2;ring.push([Math.sin(a)*mid[0]*1.05,lerp(top[1],low2[1],k),lerp(top[2],low2[2],k)])}
 gear.push(tone(sweep(ring,[.024,.006],{steps:44,ring:6,side:[0,1,0],closed:true}),leather))
 for(let i=1;i<14;i+=2)gear.push(tone(ball([ring[i][0]*1.06,ring[i][1],ring[i][2]-.01],.026,[1,1,1],8),paint(i%4===1?'#b3271f':'#d9a12b')))
 const g=new T.CylinderGeometry(.022,.055,.095,12,1,false);g.translate(0,low2[1]-.07,low2[2]-.02);gear.push(tone(g,paint('#c79a45')))
 return {gear:mergeGeometries(gear.map(q=>q.index?q:q)),bags:tone(mergeGeometries(bags),(x,y,z)=>{const k=.86+.14*Math.sin(z*31+x*17)*Math.sin(y*23);return [k,k,k]})}
}
const tints={yak:['#c9601f','#2b5f93','#b0302a','#d3a02a','#3d6b45'],mule:['#d9d3c2','#c8cfd2','#d3b98a','#8fa9b8','#cfc7b0']}
let looks
function herdMesh(scene,kind,count,light){
 looks??={hide:new T.MeshStandardMaterial({vertexColors:true,map:fur(),roughness:.86}),head:new T.MeshStandardMaterial({vertexColors:true,roughness:.72}),cloth:new T.MeshStandardMaterial({vertexColors:true,map:weave(),roughness:.95}),gear:new T.MeshStandardMaterial({vertexColors:true,roughness:.8}),strands:Object.assign(hairLook(),{roughness:.8})}
 looks.strands.color.set('#ffffff')
 const o=kinds[kind](light),pack=o.load&&harness(o),L=o.legs,[a,b,c]=L.thick,group=new T.Group();group.name=kind+'s'
 const shade=(x,y,z)=>[.9,.9,.9],shin=(x,y,z)=>!L.dark?[.9,.9,.9]:z<-.004&&y>-.27?[.28,.27,.28]:[1.9,1.95,2]
 const upper=tone(sweep([[0,.10,0],[0,-L.upper*.5,-.004],[0,-L.upper-.01,0]],t=>[lerp(a*.9,b,t),lerp(a*1.35,b*1.12,smoothstep(t,0,.85))],{steps:7,ring:10}),shade)
 // Cannon, fetlock and hoof.
 const lower=mergeGeometries([tone(sweep([[0,.015,0],[0,-L.lower*.45,.006],[0,-L.lower*.80,.004],[0,-L.lower*.9,-.012]],t=>{const q=t<.6?lerp(b,c,t/.6):lerp(c,c*1.18,(t-.6)/.4);return [q,q*1.1]},{steps:9,ring:10}),shin),tone(new T.CylinderGeometry(c*1.05,c*1.42,L.lower*.13,12).translate(0,-L.lower*.935,-.02),L.dark?[.35,.33,.32]:[1.6,1.5,1.4])])
 const part=(g,m,n,cast=true)=>{const q=new T.InstancedMesh(g,m,n);q.frustumCulled=false;q.castShadow=cast;q.receiveShadow=true;q.count=0;q.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(q);return q}
 const parts={body:part(o.body,looks.hide,count),coat:part(o.coat,looks.strands,count,!light),head:part(o.head,looks.head,count),upper:part(upper,looks.hide,count*4),lower:part(lower,looks.hide,count*4)}
 if(pack){parts.bags=part(pack.bags,looks.cloth,count);parts.gear=part(pack.gear,looks.gear,count,false)}
 if(o.horns)parts.horns=part(o.horns,looks.head,count)
 if(o.lock)parts.lock=part(o.lock,looks.strands,count,false)
 // The low hair is lit by the hide's colour as well.
 for(const q of Object.values(parts))q.instanceColor=new T.InstancedBufferAttribute(new Float32Array(q.instanceMatrix.count*3).fill(1),3)
 scene.add(group);return {...o,parts,group,count}
}
const M=new T.Matrix4(),N=new T.Matrix4(),leg=new T.Matrix4(),inv=new T.Matrix4(),spin=new T.Euler(0,0,0,'YXZ'),turnQ=new T.Quaternion(),one=V(1,1,1),at=V(),p3=V(),X=V(1,0,0)
const two=(y,z,l,m,side)=>{const f=clamp(Math.hypot(y,z),Math.abs(l-m)+.004,(l+m)*.999),t=Math.atan2(-z,-y),q=Math.acos(clamp((l*l+f*f-m*m)/(2*l*f),-1,1));return t+side*q}

// world: {surface(x,s), spot(at), nearest(x,s,at), scale, begin, length, altitude(at), bridged(at), free(x,s), others, cue, tread, light}
export function caravans(scene,world){
 const {spot,surface,scale,begin,length}=world,herds={},events=[],R=random(Math.floor(Math.random()*1e6)+7),size=world.light?3:5,flock=world.flock??(world.light?2:5),grazer=world.grazer??'yak'
 const lane=(where,side)=>{const a=spot(clamp(where,begin,length)),k=where>length-3*scale?-2:2,b=spot(clamp(where,begin,length)+k*scale),q=Math.atan2((b.x-a.x)*k,(b.s-a.s)*k);return {x:a.x+Math.cos(q)*side,s:a.s-Math.sin(q)*side,yaw:q}}
 const kindAt=where=>world.altitude(where)>3350?'yak':'mule'
 const spec=o=>({size:o.size,feet:[[-1,'front'],[1,'front'],[-1,'rear'],[1,'rear']].map(([k,e])=>({x:k*o.legs.x,z:o.legs[e]})),beats:[[0,.5,.75,.25],[0,.5,.5,0],[0,.27,.7,0]],duty:[.66,.5,.4],trot:[2.6,3.4],run:[6,8],stride:v=>(.80+.45*v)*(o.reach??1),lift:[.09,.05,.05],slack:.10,slow:.42})
 const animal=(kind,x,s,yaw,o={})=>({kind,x,s,yaw,v:0,turn:0,trot:0,run:0,go:0,phase:R(),feet:null,y:surface(x,s),pitch:0,nod:0,look:0,tilt:0,owed:0,hide:Math.floor(R()*5),bag:Math.floor(R()*5),loaded:true,seed:R()*50,size:.92+.14*R(),mover:Object.assign(new T.Object3D(),{matrixAutoUpdate:false}),bodies:[{x:1e9,s:1e9,r:0},{x:1e9,s:1e9,r:0}],...o})
 let train=null,wait=14+20*R(),herd=null,time=0,met=0
 const own=a=>{for(const b of a.bodies)world.others.push(b)},drop=a=>{for(const b of a.bodies){const i=world.others.indexOf(b);if(i>=0)world.others.splice(i,1)}}
 function bring(where,way,kind=kindAt(where)){
  leave();const o=herds[kind]??=herdMesh(scene,kind,kind===grazer?size+flock:size,world.light),gap=o.gap*scale
  train={kind,o,way,told:false,beasts:Array.from({length:size},(_,i)=>{const w=clamp(where-way*i*gap,begin,length),q=lane(w,0),a=animal(kind,q.x,q.s,q.yaw+(way<0?Math.PI:0),{at:w,side:0});own(a);return a})}
 }
 function leave(){if(train){train.beasts.forEach(drop);train=null}}
 // A few animals stand about on a pasture while somebody is near.
 function graze(place){
  if(herd)herd.beasts.forEach(drop);herd=null;if(!place)return
  herds[grazer]??=herdMesh(scene,grazer,world.trains===false?flock:size+flock,world.light)
  herd={place,beasts:Array.from({length:flock},(_,i)=>{for(let k=0;k<30;k++){const a=R()*6.283,r=2+R()*8,x=place.x+Math.cos(a)*r,s=place.s+Math.sin(a)*r;if(world.free(x,s)&&!herdNear(x,s,2.6))return own2(animal(grazer,x,s,R()*6.283,{loaded:false,home:place,mode:'eat',left:3+R()*9}))}return null}).filter(Boolean)}
 }
 const own2=a=>{own(a);made.push(a);return a};let made=[];const herdNear=(x,s,r)=>made.some(a=>Math.hypot(a.x-x,a.s-s)<r)
 function walk(a,o,dt,far){
  const fine=far<48;a.turn=wrap(a.yaw-(a.was??a.yaw))/Math.max(dt,1e-3);a.was=a.yaw;a.time=(a.time??0)+dt
  if(!a.feet||Math.hypot(a.feet[0].x-a.x,a.feet[0].s-a.s)>2.2)plant(a,o.spec??=spec(o),surface)
  gait(a,o.spec,dt,surface,(x,s,yaw,i)=>{if(far<30)world.tread?.(x,s,yaw,i);if(i<2&&far<42&&a.loaded)events.push({far,x:a.x,s:a.s,tone:o.bell*(1-.05*(a.hide-2))})})
  // Far away the ground under it is only looked up again after every step it takes.
  if(fine||!a.under||Math.hypot(a.x-a.under[2],a.s-a.under[3])>.3){const sin=Math.sin(a.yaw),cos=Math.cos(a.yaw);a.under=[surface(a.x+sin*.45,a.s+cos*.45),surface(a.x-sin*.5,a.s-cos*.5),a.x,a.s]}
  // On steep ground it stands as low as the leg on the downhill side asks for, and bends the others.
  {const [f,b]=a.under,k=1-Math.exp(-dt*7),L=o.legs,tip=Math.sin(a.pitch*.85),reach=(L.upper+L.lower)*.985-L.hip*Math.cos(a.pitch*.85);let stand=(f+b)/2
   a.feet?.forEach((q,j)=>{if(!q.air)stand=Math.min(stand,q.y+a.size*(reach+(j<2?L.front:L.rear)*tip))});a.y+=(Math.max(stand,(f+b)/2-.3)-a.y)*k;a.pitch+=(clamp(Math.atan2(f-b,.95),-.6,.6)-a.pitch)*k}
  for(const [b,k] of [[a.bodies[0],.42],[a.bodies[1],-.42]]){b.x=a.x+Math.sin(a.yaw)*k;b.s=a.s+Math.cos(a.yaw)*k;b.r=far<30?(a.kind==='yak'?.66:a.kind==='naur'||a.kind==='tahr'?.36:.56)*(a.loaded?1.08:1)*(1-(a.tight?1:.55)*clamp(a.shy??0,0,1)):0}
 }
 function pose(a,o,i,legs,packs){
  const P=o.parts,L=o.legs,f=a.phase*Math.PI*2
  spin.set(a.pitch*.85,-a.yaw,.018*Math.sin(f)*a.go);turnQ.setFromEuler(spin);at.set(a.x,a.y-.016*Math.cos(2*f)*a.go,-a.s);M.compose(at,turnQ,one.setScalar(a.size));one.setScalar(1)
  P.body.setMatrixAt(i,M);P.coat.setMatrixAt(i,M);if(a.loaded){P.bags.setMatrixAt(packs,M);P.gear.setMatrixAt(packs,M)}
  a.mover.matrix.copy(M)
  {const low=clamp(-a.nod/o.graze,0,1);N.makeTranslation(o.neck.x,o.neck.y-(o.dip??.24)*low,o.neck.z-.05*low)}spin.set(a.nod+.035*Math.sin(2*f+.6)*a.go,a.look,a.look*.12);turnQ.setFromEuler(spin);N.multiply(p.makeRotationFromQuaternion(turnQ)).premultiply(M);P.head.setMatrixAt(i,N);P.lock?.setMatrixAt(i,N)
  // Every other one is a ewe with short horns.
  if(P.horns){const k=(i%2?o.name==='tahr'?.62:.34:.86)+.25*(a.seed%1);P.horns.setMatrixAt(i,N.multiply(p.makeTranslation(o.brow.x*(1-k),o.brow.y*(1-k),o.brow.z*(1-k))).multiply(p.makeScale(k,k,k)))}
  inv.copy(M).invert()
  a.feet.forEach((q,j)=>{
   // The whole leg leans out to where its foot stands, so that both halves always meet at the knee.
   const x=(j%2?1:-1)*L.x,z=j<2?L.front:L.rear;p3.set(q.x,q.y,-q.s).applyMatrix4(inv);const out=p3.x-x,down=p3.y-L.hip,lean=Math.atan2(out,-down),dy=-Math.hypot(out,down),dz=p3.z-z,s=j<2?1:-1,t=two(dy,dz,L.upper,L.lower,s)
   leg.makeTranslation(x,L.hip,z).multiply(p.makeRotationZ(lean)).premultiply(M)
   P.upper.setMatrixAt(legs+j,N.makeRotationX(t).premultiply(leg))
   const ky=-Math.cos(t)*L.upper,kz=-Math.sin(t)*L.upper,u=Math.atan2(-(dz-kz),-(dy-ky));P.lower.setMatrixAt(legs+j,N.makeTranslation(0,ky,kz).multiply(p.makeRotationX(u)).premultiply(leg))
  })
 }
 const p=new T.Matrix4(),tint=new T.Color(),ruffled=new T.Color()
 function colours(o,list){
  let packs=0;list.forEach((a,i)=>{tint.set(o.hides[a.hide]);for(const n of ['body','coat','head','lock','horns'])o.parts[n]?.setColorAt(i,(n==='coat'||n==='lock')&&o.ruff?ruffled.copy(tint).lerp(o.ruff,.42):tint);for(let j=0;j<4;j++){o.parts.upper.setColorAt(i*4+j,tint);o.parts.lower.setColorAt(i*4+j,tint)}if(a.loaded)o.parts.bags.setColorAt(packs++,tint.set(tints[o.name][a.bag]))})
  for(const q of Object.values(o.parts))q.instanceColor.needsUpdate=true
 }
 function drive(dt,o){
  const t=train,k=t.o,way=t.way,gap=k.gap*scale,crossing=world.bridged(o.at)
  const me=spot(o.at),axis=lane(o.at,1),mine=(o.x-me.x)*(axis.x-me.x)+(o.s-me.s)*(axis.s-me.s)
  t.beasts.forEach((a,i)=>{
   const ahead=i?t.beasts[i-1]:null,far=Math.hypot(a.x-o.x,a.s-o.s),bridge=world.bridged(a.at),reach=(o.at-a.at)*way/scale
   // They keep to the side the walker leaves free.
   const near=reach>-3&&reach<11&&Math.abs(mine)<3.2,want=bridge?0:near?(mine>=0?-.62:.62):(a.seed%1-.5)*.3
   a.side+=clamp(want-a.side,-dt*.42,dt*.42)
   let go=k.pace*(1+.05*Math.sin(time*.3+a.seed))
   if(ahead){const room=(ahead.at-a.at)*way/scale;go*=clamp((room-k.gap*.72)/(k.gap*.28),0,1.35)}
   // Somebody stands in the way: wait a little, then squeeze past. Nobody walks on to a bridge that is taken.
   const across=Math.abs(mine-a.side)
   if(reach>.4&&reach<2.5&&across<.95&&Math.abs(mine)<3){if((a.held=(a.held??0)+dt)<3.2)go=0;else if(bridge)go*=.6;a.shy=clamp((a.shy??0)+(a.held>3.2?dt:0),0,1)}else{a.held=Math.max(0,(a.held??0)-dt*.5);a.shy=Math.max(0,(a.shy??0)-dt*.6)}
   a.tight=bridge&&(o.ride||a.held>3.2);if(far<(o.ride?2.3:1.25)&&o.wants)a.shy=clamp((a.shy??0)+dt*1.4,0,1)
   if(!i&&!bridge&&crossing&&world.bridged(a.at+way*3*scale))go=0
   a.v+=clamp(go-a.v,-dt*1.5,dt*.8);if(a.v<.03&&!go)a.v=0
   a.at=clamp(a.at+way*a.v*dt*scale,begin,length)
   const q=lane(a.at,a.side),d=way<0?Math.PI:0;a.x+=(q.x-a.x)*(1-Math.exp(-dt*6));a.s+=(q.s-a.s)*(1-Math.exp(-dt*6))
   a.yaw+=clamp(wrap(q.yaw+d-a.yaw),-dt*1.3,dt*1.3)
   const face=far<6&&reach>-1?clamp(wrap(a.yaw-Math.atan2(o.x-a.x,o.s-a.s)),-.7,.7):.12*Math.sin(time*.21+a.seed);a.look+=(face-a.look)*(1-Math.exp(-dt*2));a.nod+=((a.v?.06:.02+.05*Math.sin(time*.4+a.seed))-a.nod)*(1-Math.exp(-dt*2))
   walk(a,k,dt,far)
  })
  const lead=t.beasts[0],last=t.beasts.at(-1),close=Math.min(...t.beasts.map(a=>Math.hypot(a.x-o.x,a.s-o.s)))
  if(close<16&&!t.told){t.told=true;events.push({say:t.kind,first:!met++})}
  // Gone out of sight, or at the end of the trail.
  if((close>150||close>42&&(lead.at<=begin||lead.at>=length)))return leave(),wait=70+110*R()
 }
 function pasture(dt,o){
  const k=herds[grazer]
  for(const a of herd.beasts){
   const far=Math.hypot(a.x-o.x,a.s-o.s);a.left-=dt
   let go=0
   // Wild ones do not wait: the whole herd runs along the slope, then stops and looks back.
   if(world.shy&&a.mode!=='flee'&&(far<world.shy*(o.ride?1.6:1)||a.alarm)){
    const away=Math.atan2(a.x-o.x,a.s-o.s);for(let i=0;i<9&&a.mode!=='flee';i++){const b=away+(i%2?1:-1)*Math.ceil(i/2)*.32+(R()-.5)*.2,r=world.shy*(.9+.5*R())-i,x=a.x+Math.sin(b)*r,s=a.s+Math.cos(b)*r;if(world.free(x,s)&&world.free((x+a.x)/2,(s+a.s)/2)){a.goal={x,s};a.mode='flee';a.left=8}}
    if(a.mode==='flee'&&!a.alarm)for(const b of herd.beasts)b.alarm=true
    a.alarm=false
   }
   if(a.mode==='flee'){
    const d=Math.hypot(a.goal.x-a.x,a.goal.s-a.s),turn=wrap(Math.atan2(a.goal.x-a.x,a.goal.s-a.s)-a.yaw);a.yaw+=clamp(turn,-dt*3.4,dt*3.4);go=Math.abs(turn)<1.2?clamp(d,1.2,5.2):.8;a.alarm=false
    if(d<.8||a.left<0){a.mode='eat';a.home={x:a.x,s:a.s};a.left=5+R()*8;a.wary=6+R()*5;go=0}
   }else if(a.mode==='go'){
    const d=Math.hypot(a.goal.x-a.x,a.goal.s-a.s),aim=Math.atan2(a.goal.x-a.x,a.goal.s-a.s),turn=wrap(aim-a.yaw);a.yaw+=clamp(turn,-dt*.8,dt*.8);go=Math.abs(turn)<.9?.55:.12
    const nx=a.x+Math.sin(a.yaw)*1.3,ns=a.s+Math.cos(a.yaw)*1.3
    if(d<.5||a.left<0||!world.free(nx,ns)||herd.beasts.some(b=>b!==a&&Math.hypot(b.x-nx,b.s-ns)<1.5)||Math.hypot(o.x-nx,o.s-ns)<1.3){a.mode='eat';a.left=6+R()*14;go=0}
   }else if(a.left<0){
    const b=R()*6.283,r=2+R()*7;a.goal={x:a.home.x+Math.cos(b)*r,s:a.home.s+Math.sin(b)*r};a.mode=world.free(a.goal.x,a.goal.s)?'go':'eat';a.left=a.mode==='go'?9:4+R()*6
   }
   a.v+=clamp(go-a.v,-dt*(a.v>1.5?5:1.2),dt*(a.mode==='flee'?6:.6));if(a.v<.03&&!go)a.v=0;a.wary=Math.max(0,(a.wary??0)-dt);a.x+=Math.sin(a.yaw)*a.v*dt;a.s+=Math.cos(a.yaw)*a.v*dt
   // It lifts its head and looks when somebody comes close.
   const watch=far<(world.shy?world.shy*1.7:7.5)||a.wary>0,down=a.mode==='eat'&&!watch,face=watch?clamp(wrap(a.yaw-Math.atan2(o.x-a.x,o.s-a.s)),-.9,.9):.22*Math.sin(time*.19+a.seed)
   a.nod+=((down?-k.graze-.05*Math.sin(time*1.7+a.seed):.04)-a.nod)*(1-Math.exp(-dt*1.6));a.look+=(face-a.look)*(1-Math.exp(-dt*1.8))
   walk(a,k,dt,far)
  }
 }
 return {events,bring,leave,
  // Shapes and shaders are made while the trek still loads, so that nothing stops when the first animal comes.
  warm(list=[grazer]){for(const kind of list)herds[kind]??=herdMesh(scene,kind,world.trains===false?flock:kind===grazer?size+flock:size,world.light)},
 graze,get train(){return train},get herd(){return herd},
  get bodies(){return [...train?.beasts??[],...herd?.beasts??[]]},
  movers(o,n=3){return this.bodies.map(a=>({a,d:Math.hypot(a.x-o.x,a.s-o.s)})).filter(q=>q.d<16).sort((a,b)=>a.d-b.d).slice(0,n).map(q=>({object:q.a.mover,mid:V(0,.95,-.1),half:V(.68,.95,1.35)}))},
  // o: the walker {x, s, at, way, wants, side}
  step(dt,o){
   if(!dt)return
   time+=dt;wind.now.value=Math.max(wind.now.value,0)+(world.riding?.()?0:dt)
   if(world.trains!==false&&!train&&!o.side&&(wait-=dt)<0){
    const far=(86+28*R())*scale,ahead=o.at+o.way*far,towards=R()<.72,tail=ahead
    const clear=(a,w)=>{for(let d=-4;d<size*3.2;d+=2)if(world.bridged(a-w*d*scale))return false;return a>begin+6*scale&&a<length-6*scale&&a-w*size*3*scale>begin&&a-w*size*3*scale<length}
    if(towards&&clear(ahead,-o.way))bring(ahead,-o.way);else if(!towards&&clear(tail+o.way*size*3*scale,o.way))bring(tail+o.way*size*3*scale,o.way);else wait=6
   }
   const place=world.pastures.map(q=>({q,d:Math.hypot(q.x-o.x,q.s-o.s)})).sort((a,b)=>a.d-b.d)[0]
   if(place&&place.d<(world.light?70:120)&&herd?.place!==place.q){made=[];graze(place.q)}else if(herd&&Math.hypot(herd.place.x-o.x,herd.place.s-o.s)>150){herd.beasts.forEach(drop);herd=null}
   if(train)drive(dt,o);if(herd)pasture(dt,o)
   for(const k of Object.values(herds)){
    const list=[...train?.kind===k.name?train.beasts:[],...herd&&k.name===grazer?herd.beasts:[]].slice(0,k.count),mark=list.map(a=>a.seed).join()
    let packs=0;list.forEach((a,i)=>{pose(a,k,i,i*4,packs);if(a.loaded)packs++})
    if(k.mark!==mark){k.mark=mark;colours(k,list)}
    for(const [n,q] of Object.entries(k.parts)){q.count=n==='upper'||n==='lower'?list.length*4:n==='bags'||n==='gear'?packs:list.length;q.instanceMatrix.needsUpdate=true}
    k.group.visible=list.length>0
   }
  }
 }
}
