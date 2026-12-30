import * as T from 'three'
import {point,nearest,bearing,route,camps} from './game.js'

// Local foliage batches are culled together so a dense forest floor doesn't
// require drawing thousands of distant, subpixel leaves along the entire trek.
export function wayside(scene,ground,footing,box){
 let seed=8129
 const rand=()=> (seed=seed*16807%2147483647)/2147483647
 const leaves=[],tones=[]
 for(let j=0;j<28;j++){
  const a=j*2.4,h=.27+rand()*.7,r=rand()*.27,w=.014+.07*rand(),l=.18+rand()*.52
  const p=(t,b,z)=>[(r+t*l)*Math.sin(a)+b*w*Math.cos(a),z,(r+t*l)*Math.cos(a)-b*w*Math.sin(a)]
  const base=p(0,0,-.09),mid=p(.39,0,h*.78),tip=p(1,0,h*(.56+rand()*.55))
  for(const k of [-1,1]){
   const edge=p(.48,k,h*.69)
   leaves.push(...base,...edge,...mid,...mid,...edge,...tip)
   for(const f of [.24,.86,.8,.8,.86,1.16])tones.push(f,f,f)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(leaves,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 geo.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 mat.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 base=(modelMatrix*instanceMatrix[3]).xyz;
   float clearance=smoothstep(1.55,3.1,distance(cameraPosition.xz,base.xz));
   transformed*=clearance;
  `)
 }
 const dummy=new T.Object3D(),batches=[]
 for(let d=0;d<route.distanceMeters;d+=320){
  const dense=d>2100&&d<12500
  const n=dense?480:270
  const mesh=new T.InstancedMesh(geo,mat,n)
  mesh.count=0
  for(let i=0;i<n;i++){
   const t=d+rand()*320,p=point(t),a=bearing(p,point(t+8))
   const distance=(rand()<.5?1:-1)*(1.15+rand()**2*7)
   const x=p.x+distance*Math.cos(a),s=p.s-distance*Math.sin(a)
   if(Math.abs(ground(x+.5,s)-ground(x,s))>.5||nearest(x,s).distance<1.04||camps.some(c=>Math.hypot(c.x-x,c.s-s)<3))continue
   const h=(dense?.42+.93*rand():.14+.45*rand())*Math.min(1,Math.abs(distance)*.46)
   dummy.position.set(x,ground(x,s)-.04,-s)
   dummy.scale.set(h*1.16,h,h*1.16)
   dummy.rotation.y=rand()*6.28;dummy.updateMatrix()
   mesh.setMatrixAt(mesh.count,dummy.matrix)
   const color=new T.Color().setHSL((dense?.235:.195)+rand()*.057,.36+rand()*.29,.17+rand()*.16,T.SRGBColorSpace)
   mesh.setColorAt(mesh.count++,color)
  }
  mesh.receiveShadow=true
  mesh.computeBoundingSphere()
  scene.add(mesh);batches.push(mesh)
 }

 // Painted trail arrows have transparent backgrounds so the rock stays visible.
 function marker(painted){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=128
  const ctx=canvas.getContext('2d')
  if(!painted){
   ctx.fillStyle='#215473';ctx.fillRect(0,0,512,128)
   ctx.strokeStyle='#81a9af';ctx.strokeRect(6,6,500,116)
  }
  ctx.fillStyle='#fff4d8'
  ctx.font='bold 72px sans-serif'
  ctx.fillText('WAY TO ABC',22,90,382)
  ctx.beginPath();ctx.moveTo(416,59);ctx.lineTo(455,14);ctx.lineTo(494,59);ctx.lineTo(466,59);ctx.lineTo(466,110);ctx.lineTo(444,110);ctx.lineTo(444,59);ctx.fill()
  ctx.globalCompositeOperation='destination-out'
  for(let i=0;i<3400;i++)ctx.fillRect(rand()*512,rand()*128,rand()*3,rand()*4)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return new T.MeshBasicMaterial({map,transparent:true,opacity:painted?.78:.96,depthWrite:false})
 }
 const blue=marker(false),chalk=marker(true)
 for(const at of [38,282,780,1550,2050,4170,5180,6800,8230,9710,11210,12620,14980,16600,18360,20050]){
  const p=point(at),a=bearing(point(at-5),point(at+5))
  const painted=at<1900||at===6800
  const r=painted?0:1.39
  const x=p.x+r*Math.cos(a),s=p.s-r*Math.sin(a),y=footing(x,s)
  const sign=new T.Mesh(new T.PlaneGeometry(1.12,.28),painted?chalk:blue)
  sign.rotation.set(painted?-Math.PI/2:0,-a,0,'YXZ')
  if(!painted){
   box(0x53372a,x,y+.76,s,.072,1.58,.072,-a)
   box(0x214559,x,y+1.4,s,1.15,.31,.11,-a)
  }
  sign.position.set(x-(painted?0:.061)*Math.sin(a),y+(painted?.016:1.4),-s+(painted?0:.061)*Math.cos(a))
  scene.add(sign)
 }
 const eye=new T.Vector3()
 return (x,s)=>{
  eye.set(x,ground(x,s),-s)
  for(const m of batches)m.visible=m.boundingSphere.distanceToPoint(eye)<75
 }
}

// Sag the ropes between posts and give each fabric panel a different fold.
export function bunting(scene){
 const xyz=[],rgb=[],lines=[]
 const palette=[0x266aa5,0xf2e9cd,0xb3332c,0x209475,0xf4b83c]
 function strand(a,b,sag){
  const n=Math.ceil(a.distanceTo(b)/.36)
  function vertex(f){
   const p=a.clone().lerp(b,f)
   p.y-=4*sag*f*(1-f)
   return p
  }
  for(let i=0;i<n;i++){
   const left=vertex(i/n),right=vertex((i+1)/n)
   lines.push(...left.toArray(),...right.toArray())
   const c=new T.Color(palette[i%5]).multiplyScalar(.84+.15*Math.sin(63*i))
   const height=.34+.065*Math.cos(i*39)
   function cloth(u,v){
    const p=left.clone().lerp(right,u*.9)
    p.y-=v*height
    p.x+=v*(.11+.058*Math.sin(i+u*6))
    p.z+=v*(.085*Math.sin(i*7+u*4))
    return p.toArray()
   }
   for(let j=0;j<3;j++){
    const u=j/3,v=(j+1)/3
    for(const p of [cloth(u,0),cloth(u,1),cloth(v,0),cloth(v,0),cloth(u,1),cloth(v,1)]){
     xyz.push(...p);rgb.push(c.r,c.g,c.b)
    }
   }
  }
 }
 function finish(){
  const rope=new T.BufferGeometry()
  rope.setAttribute('position',new T.Float32BufferAttribute(lines,3))
  scene.add(new T.LineSegments(rope,new T.LineBasicMaterial({color:0x443833})))
  const cloth=new T.BufferGeometry()
  cloth.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  cloth.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  cloth.computeVertexNormals()
  scene.add(new T.Mesh(cloth,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})))
 }
 return {strand,finish}
}

// Build trail-facing tea houses in the local frame of each camp.
export function lodge(camp,k,angle,ground,box,objects,flags){
 const dx=Math.cos(angle),ds=-Math.sin(angle)
 const x=camp.x+dx*k*9,s=camp.s+ds*k*9
 if(nearest(x,s).distance<5.9)return
 const y=camp.at===0?ground(x,s):ground(camp.x,camp.s)
 const alpine=camp.at>17500,half=alpine?5.4:3.55
 const roof=alpine?(k===1?0x8b3932:0xa94535):k>0?0x376777:0x39474e
 const pos=(u,h,v)=>new T.Vector3(x+dx*u+ds*v,y+h,-s-ds*u+dx*v)
 function part(c,u,h,v,w,b,d,roll=0){
  const p=pos(u,h,v)
  box(c,p.x,p.y,-p.z,w,b,d,-angle,roll)
 }
 objects.push({x,s,r:4.4,house:true})
 part(0x686561,0,-2.32,0,5.76,5.5,half*2+.13)
 part(0xdcd3bc,0,1.61,0,5.65,2.42,half*2)
 for(const side of [-1,1]){
  part(roof,side*1.65,3.26,0,3.49,.14,half*2+1.22,-side*.31)
  for(let j=-half-.4;j<=half+.4;j+=.32)part(roof,side*1.65,3.35,j,3.49,.05,.037,-side*.31)
  part(0x27617b,side*2.84,2.62,0,.1,.18,half*2)
  part(0x27617b,side*2.84,.48,0,.1,.16,half*2)
  for(let j=1;j<=Math.floor(half/1.52);j++){
   const v=j*side*1.52
   part(0x235677,-k*2.85,1.61,v,.13,1.32,1.29)
   part(0x426270,-k*2.93,1.61,v,.05,1.14,1.13)
   part(0x8ec4ca,-k*2.98,1.61,v,.04,1.14,.05)
   part(0x8ec4ca,-k*2.98,1.86,v,.04,.06,1.14)
  }
  for(let j=0;j<7;j++)part(0xaeb1a8,0,2.84+j*.14,side*half,5.6-j*.79,.16,.12)
  for(const u of [-1.43,0,1.43]){
   part(0x215671,u,1.55,side*(half+.04),1.12,1.32,.13)
   part(0x577a84,u,1.55,side*(half+.12),.91,1.11,.06)
  }
 }
 part(0x20526c,-k*2.91,1.25,0,.18,2.42,1.27)
 part(0x54301e,-k*3,1.17,0,.1,2.23,1.02)
 part(0x716960,-k*3.36,.08,0,.94,.19,1.61)
 part(0x444b4d,k*1.25,3.85,1.9,.23,1.74,.23)
 part(0x292d32,k*1.25,4.78,1.9,.4,.09,.4)
 for(const v of [-half+.3,half-.3]){
  part(0x54301e,-k*3.87,1.34,v,.115,2.83,.115)
 }
 if(alpine)flags.strand(pos(-k*3.87,2.66,-half+.3),pos(-k*3.87,2.66,half-.3),.44)
 else{
  part(0x38585f,-k*3.48,2.76,0,1.56,.1,half*2+.75,k*.11)
  for(const v of [-2,2]){
   part(0x633524,-k*3.49,.49,v,.49,.12,1.86)
   for(const a of [-.68,.68])part(0x53372a,-k*3.49,.25,v+a,.32,.48,.09)
  }
 }
}

// Small braided hillside falls on the approach to Himalaya. Their position
// and widths are scenic approximations, independent of the OSM river network.
export function cascades(scene,ground){
 const center=point(10850),angle=.96,dx=Math.cos(angle),ds=-Math.sin(angle)
 const xyz=[],uv=[],indices=[]
 const clock={value:0}
 for(let stream=0;stream<11;stream++){
  const base=xyz.length/3
  for(let i=0;i<=190;i++){
   const r=3+i*.21
   const f=stream*2.57
   const v=(stream-5)*(1.65-.028*r)+.53*Math.sin(r*.41+f)+.17*Math.sin(r*1.11+f)
   const width=(.13+.095*Math.sin(f)+.07*Math.cos(r*.77+f))*(1.7-i/220)
   for(const side of [-1,1]){
    const u=v+side*width
    const x=center.x-dx*r-ds*u,s=center.s-ds*r+dx*u
    xyz.push(x,ground(x,s)+.08,-s)
    uv.push(side,r)
   }
   const a=base+2*i
   if(i)indices.push(a-2,a-1,a,a,a-1,a+1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices)
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{time:clock},
  vertexShader:`varying vec2 v;
   void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v; uniform float time;
   void main(){
    float f=v.y+time*3.8;
    float foam=.62+.17*sin(f*7.+v.x*3.)+.13*sin(f*13.-v.x*5.);
    float a=(1.-smoothstep(.28,1.,abs(v.x)))*smoothstep(3.,7.,v.y)*(1.-smoothstep(32.,43.,v.y));
    gl_FragColor=vec4(.77,.91,1.,a*foam);
    #include <colorspace_fragment>
   }`
 })
 const falls=new T.Mesh(g,m)
 falls.onBeforeRender=()=>{clock.value=performance.now()*.001}
 scene.add(falls)
}

// Soft valley cloud banks stay below the high ridges.
export function cloudBanks(scene){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const ctx=canvas.getContext('2d')
 const fill=ctx.createRadialGradient(64,64,0,64,64,64)
 fill.addColorStop(0,'rgba(255,255,255,.72)')
 fill.addColorStop(.6,'rgba(255,255,255,.26)')
 fill.addColorStop(1,'rgba(255,255,255,0)')
 ctx.fillStyle=fill;ctx.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(canvas)
 const banks=[]
 for(const at of [5800,10900,12400,15300,18000,20200,20900]){
  const p=point(at)
  for(let i=0;i<16;i++){
   const a=i*2.4,r=75+45*Math.sin(i*3.74+at)
   const mat=new T.SpriteMaterial({map,color:0xdfe8ec,transparent:true,depthWrite:false})
   const mist=new T.Sprite(mat)
   const x=p.x+r*Math.cos(a),s=p.s+r*Math.sin(a)
   mist.position.set(x,(p.h-route.start)/8+11+14*Math.sin(i*4.1),-s)
   mist.scale.set(62+20*Math.sin(i),17+6*Math.cos(i),1)
   scene.add(mist);banks.push({mist,x})
  }
 }
 return (pos,air,time,enabled)=>{
  for(const {mist,x} of banks){
   mist.position.x=x+6*Math.sin(time*.033+x)
   const distance=mist.position.distanceTo(pos)
   mist.visible=enabled&&distance>20&&distance<350
   mist.material.opacity=T.MathUtils.smoothstep(distance,20,64)*(air.night?.09:.36+.04*air.w)
  }
 }
}
