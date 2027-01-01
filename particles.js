// Weather and small dust: rain streaks, snowflakes, splashes, puffs from feet and wheels, and
// breath on cold air. Drawn after the picture is finished, so they stay sharp.
import * as T from 'three'

const V=(...a)=>new T.Vector3(...a)
const quad=()=>{const g=new T.InstancedBufferGeometry();g.setIndex([0,1,2,0,2,3]);g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));return g}
// Hidden behind things in the scene, softly.
const behind=`uniform sampler2D depthMap;uniform float depthOn;uniform vec2 size;
float seen(float away,float soft){return depthOn<.5?1.:smoothstep(0.,soft,texture2D(depthMap,gl_FragCoord.xy/size).a-away);}`

function falling(front,count,box,shared){
 const g=quad(),seed=new Float32Array(count*4);for(let i=0;i<seed.length;i++)seed[i]=Math.random()
 g.setAttribute('seed',new T.InstancedBufferAttribute(seed,4));g.instanceCount=count
 const u={...shared,least:{value:.62},box:{value:V(...box)},shift:{value:V()},shift2:{value:V()},fall:{value:V()},streak:{value:.02},radius:{value:.002},amount:{value:0},flutter:{value:0},time:{value:0},tint:{value:new T.Color()},strength:{value:.4},faint:{value:.05},flake:{value:0},pixel:{value:.001}}
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`
  attribute vec4 seed;uniform vec3 box,shift,shift2,fall;uniform float streak,radius,amount,flutter,time,pixel;varying vec3 q;varying float thin,away,lift;varying vec4 own;
  void main(){
   vec3 w=seed.xyz*box+(seed.w>.5?shift:shift2);float a=seed.x*43.+seed.w*91.;
   w+=flutter*vec3(sin(time*(1.1+seed.y)+a),.3*sin(time*1.7+a*1.3),cos(time*(.9+seed.z)+a*.7));
   w=mod(w-cameraPosition+box*.5,box)-box*.5+cameraPosition;
   vec3 lag=fall*streak;vec4 A=viewMatrix*vec4(w,1.),B=viewMatrix*vec4(w-lag,1.);
   away=-A.z;lift=normalize(w-cameraPosition).y;float real=radius*(.6+.8*seed.y),r=max(real,pixel*max(away,.1));thin=real/r;
   vec2 along=B.xy-A.xy;float l=length(along);along=l>1e-4?along/l:vec2(0.,1.);vec2 side=vec2(-along.y,along.x);
   vec4 at=position.y<0.?A:B;at.xy+=along*r*position.y+side*r*position.x;
   q=vec3(position.x,position.y<0.?-1.:1.+l/r,l/r);
   // Every flake is a clump of its own, slowly tumbling. The last number is its size in pixels.
   own=vec4(seed.xy*6.283,time*(seed.z-.5)*3.+seed.w*6.283,r/(pixel*max(away,.1)));
   gl_Position=projectionMatrix*at;if(fract(seed.w*7.13+seed.z)>amount||away<.25)gl_Position=vec4(2.,2.,2.,1.);
  }`,fragmentShader:`${behind}uniform vec3 tint;uniform float strength,faint,flake;varying vec3 q;varying float thin,away,lift;varying vec4 own;
  void main(){vec2 f=vec2(q.x,q.y-clamp(q.y,0.,q.z));float d=length(f),body=smoothstep(1.,.25,d);
   if(flake>.5){
    // Far flakes are soft dots that fade to nothing before their edge; near ones show a ragged, feathery clump.
    float dot_=1.05*exp(-d*d*3.4)-.036,cs=cos(own.z),sn=sin(own.z);f=mat2(cs,-sn,sn,cs)*f;
    float w=atan(f.y,f.x),arms=.5+.5*cos(w*6.+own.x),lump=.62+.13*cos(w*3.+own.y)+.1*cos(w*5.-own.x*2.)+.16*arms;
    float clump=smoothstep(lump,lump*.35,d)*(.72+.28*arms*smoothstep(.1,.4,d));
    body=max(0.,mix(dot_,clump,smoothstep(3.6,7.,own.w)));
    // Carried by the wind it smears a little, thinning out towards both ends.
    if(q.z>.05){float t=clamp((q.y+1.)/(q.z+2.),0.,1.);body=mix(body,exp(-q.x*q.x*3.4)*pow(4.*t*(1.-t),1.4)*.8,smoothstep(.1,1.2,q.z));}}
   float a=body*strength*(flake>.5?min(1.,pow(thin,.65)*1.15):min(1.,thin*1.2))/(1.+q.z*faint)*smoothstep(.3,1.3,away)*seen(away,.12);if(a<.004)discard;
   // White against the hills, grey against a bright sky.
   gl_FragColor=vec4(tint*(flake>.5?mix(1.,.74,smoothstep(.04,.3,lift)):1.),a);}`}))
 m.frustumCulled=false;m.visible=false;front.add(m)
 m.onBeforeRender=(r,s,camera)=>{const h=r.getDrawingBufferSize(new T.Vector2()).y;u.pixel.value=u.least.value/h/camera.projectionMatrix.elements[5]*2;m.material.uniformsNeedUpdate=true}
 const wrap=(v,b)=>((v%b)+b)%b
 return {m,u,step(dt,fall,slower=.7){u.fall.value.copy(fall);u.time.value=(u.time.value+dt)%1000;for(const [o,k] of [[u.shift.value,1],[u.shift2.value,slower]])o.set(wrap(o.x+fall.x*dt*k,box[0]),wrap(o.y+fall.y*dt*k,box[1]),wrap(o.z+fall.z*dt*k,box[2]))}}
}

const kinds={
 snow:{life:.75,size:[.035,.16],alpha:.5,drag:3.2,fall:-1.6,tone:[.93,.96,1]},
 dust:{life:1.3,size:[.05,.34],alpha:.17,drag:2.6,fall:.05,tone:[.72,.63,.5]},
 spray:{life:.42,size:[.014,.03],alpha:.55,drag:.6,fall:-7.5,tone:[.8,.86,.92]},
 splash:{life:.55,size:[.016,.036],alpha:.95,drag:.5,fall:-9,tone:[1.16,1.13,1.1]},
 foam:{life:.5,size:[.05,.17],alpha:.5,drag:1.8,fall:-5,tone:[1.14,1.12,1.09]},
 breath:{life:1.7,size:[.025,.2],alpha:.3,drag:2.2,fall:.1,tone:[1,1,1]},
 smoke:{life:2.2,size:[.03,.28],alpha:.09,drag:1.4,fall:.35,tone:[.6,.6,.62]}
}
const most=260
export function particles(scene,floor=()=>0){
 const front=scene.userData.front??scene,data=front.userData,none={value:null},shared={depthMap:data.depthMap??none,depthOn:data.depthOn??{value:0},size:data.size??{value:new T.Vector2(1,1)}}
 const rain=falling(front,1500,[20,13,20],shared),snow=falling(front,3000,[15,10,15],shared),veil=falling(front,4200,[46,20,46],shared)
 // Never smaller than a soft dot a few pixels wide: single pixels would look like squares.
 for(const o of [snow,veil]){o.u.flake.value=1;o.u.least.value=3.1}
 snow.u.radius.value=.0105;veil.u.radius.value=.014;for(const o of [snow,veil])o.u.faint.value=.22;rain.u.radius.value=.0024;rain.u.faint.value=.006
 // Soft sprites that live for a moment.
 const g=quad(),place=new Float32Array(most*4),look=new Float32Array(most*4),live=[],tint={value:new T.Color(1,1,1)}
 const A=new T.InstancedBufferAttribute(place,4).setUsage(T.DynamicDrawUsage),B=new T.InstancedBufferAttribute(look,4).setUsage(T.DynamicDrawUsage);g.setAttribute('place',A);g.setAttribute('look',B);g.instanceCount=0
 const puffs=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...shared,tint},transparent:true,depthWrite:false,vertexShader:`
  attribute vec4 place,look;varying vec2 q;varying vec4 c;varying float away;
  void main(){q=position.xy;c=look;vec4 p=viewMatrix*vec4(place.xyz,1.);away=-p.z;p.xy+=position.xy*place.w;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`${behind}uniform vec3 tint;varying vec2 q;varying vec4 c;varying float away;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){float r=length(q)+(n(q*2.3+c.rg*31.)-.5)*.5,a=smoothstep(1.,.1,r)*c.a*smoothstep(.2,.9,away)*seen(away,.18);if(a<.003)discard;gl_FragColor=vec4(c.rgb*tint*(.92+.12*q.y),a);}`}))
 puffs.frustumCulled=false;puffs.visible=false;front.add(puffs)
 const R=(a,b)=>a+Math.random()*(b-a),light=new T.Color(),wind=V(),down=V()
 let since=0
 // kind, world position, velocity, how many and how strong.
 function puff(kind,x,y,z,vx=0,vy=0,vz=0,n=5,spread=.35,strong=1){
  const k=kinds[kind]
  for(let i=0;i<n;i++){
   if(live.length>=most)live.shift()
   live.push({k,x:x+R(-.03,.03),y:y+R(0,.02),z:z+R(-.03,.03),vx:vx+R(-spread,spread),vy:vy+R(0,spread),vz:vz+R(-spread,spread),t:0,life:k.life*R(.65,1.2),grow:R(.7,1.3),strong:strong*R(.6,1.1)})
  }
 }
 return {puff,
  // air is the weather, eye the camera, at the trekker.
  step(dt,air,eye,fog){
   dt=Math.min(dt,.1)
   // Flakes and drops are lit by the whole sky; at night only faintly.
   const day=air.night?.32:1;light.copy(fog).lerp(new T.Color(1,1,1),.55).multiplyScalar(day);tint.value.copy(light)
   const gust=.6+.4*Math.sin(rain.u.time.value*.31)*Math.sin(rain.u.time.value*.13+1),w=air.w,wet=w===4||w===5,white=w===6||w===7
   wind.set(.8,0,.35).multiplyScalar(w===7?7.5*gust:w===5?2.6*gust:w===6?.55:.9)
   rain.u.amount.value+=((w===5?1:w===4?.5:0)-rain.u.amount.value)*Math.min(1,dt*1.5);snow.u.amount.value+=((w===7?1:w===6?.78:0)-snow.u.amount.value)*Math.min(1,dt*1.5)
   rain.m.visible=wet||rain.u.amount.value>.01;snow.m.visible=white||snow.u.amount.value>.01
   if(rain.m.visible){rain.step(dt,down.set(wind.x,w===5?-9:-7.5,wind.z),.86);rain.u.streak.value=1/38;rain.u.tint.value.copy(light).multiplyScalar(1.06);rain.u.strength.value=.62}
   veil.m.visible=snow.m.visible;veil.u.amount.value=snow.u.amount.value
   if(snow.m.visible)for(const o of [snow,veil]){o.step(dt,down.set(wind.x,w===7?-1.7:-.95,wind.z));o.u.flutter.value=w===7?.12:.22;o.u.streak.value=w===7?1/210:1/110;o.u.tint.value.copy(light).multiplyScalar(1.1);o.u.strength.value=.95}
   // Drops burst where they land.
   if(wet){since+=dt*(w===5?150:70);while(since>1){since--;const a=R(0,6.283),r=Math.sqrt(Math.random())*7.5+.6,x=eye.x+Math.sin(a)*r,z=eye.z+Math.cos(a)*r,y=floor(x,-z);if(Math.abs(y-eye.y)<6)puff('spray',x,y+.01,z,0,.75,0,1,.35,.8)}}
   let n=0
   for(let i=live.length-1;i>=0;i--){const q=live[i];q.t+=dt;if(q.t>q.life)live.splice(i,1)}
   for(const q of live){
    const k=q.k,f=q.t/q.life,d=Math.exp(-k.drag*dt)
    q.vx=(q.vx-wind.x*.35)*d+wind.x*.35;q.vz=(q.vz-wind.z*.35)*d+wind.z*.35;q.vy=q.vy*d+k.fall*dt
    q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt
    place.set([q.x,q.y,q.z,(k.size[0]+(k.size[1]-k.size[0])*Math.sqrt(f))*q.grow],n*4)
    look.set([...k.tone,k.alpha*q.strong*Math.min(1,f*9)*(1-f)**1.4],n*4);n++
   }
   g.instanceCount=n;puffs.visible=n>0;A.needsUpdate=B.needsUpdate=true
  }
 }
}
