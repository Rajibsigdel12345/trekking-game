// Grows a smooth animal body around bones: rounded shapes melt together, and the skin of the
// result becomes one mesh whose points know which bones move them.
import * as T from 'three'

const V=(...a)=>new T.Vector3(...a)
// Shapes. d(p) is roughly the distance to the surface; f(p) says how far along a→b the point lies.
export function limb(bone,a,b,ra,rb,{k=.03,flat=1,fur=.012,tone=0,to=null}={}){
 a=V(...a);b=V(...b);const u=b.clone().sub(a),l=u.lengthSq()||1e-9
 return {bone,to,k,fur,tone,dir:u.clone().normalize(),centre:a.clone().lerp(b,.5),far:Math.sqrt(l)/2+Math.max(ra,rb)*Math.max(1,flat),
  d(x,y,z){
   const h=Math.max(0,Math.min(1,((x-a.x)*u.x+(y-a.y)*u.y+(z-a.z)*u.z)/l)),r=ra+(rb-ra)*h
   const X=(x-a.x-u.x*h)/flat,Y=y-a.y-u.y*h,Z=z-a.z-u.z*h
   return (Math.sqrt(X*X+Y*Y+Z*Z)-r)*Math.min(1,flat)
  },along:(x,y,z)=>Math.max(0,Math.min(1,((x-a.x)*u.x+(y-a.y)*u.y+(z-a.z)*u.z)/l))}
}
export function lump(bone,c,r,{k=.03,fur=.012,tone=0,dir=[0,0,1],turn=[0,0,0]}={}){
 c=V(...c);const q=new T.Quaternion().setFromEuler(new T.Euler(...turn)).invert(),e=new T.Matrix3().setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)).elements,small=Math.min(...r)
 return {bone,k,fur,tone,dir:V(...dir).normalize(),centre:c,far:Math.max(...r),
  d(x,y,z){
   x-=c.x;y-=c.y;z-=c.z
   const X=(e[0]*x+e[3]*y+e[6]*z)/r[0],Y=(e[1]*x+e[4]*y+e[7]*z)/r[1],Z=(e[2]*x+e[5]*y+e[8]*z)/r[2]
   const k0=Math.sqrt(X*X+Y*Y+Z*Z),k1=Math.sqrt((X/r[0])**2+(Y/r[1])**2+(Z/r[2])**2)
   return k1>1e-6?k0*(k0-1)/k1:-small
  },along:()=>0}
}
// The same shape on the other side of the body.
export function both(make){return [1,-1].flatMap(make)}
const lines=spans=>{const out=[spans[0][0]];for(const [from,to,step] of spans){const n=Math.max(1,Math.round((to-from)/step));for(let i=1;i<=n;i++)out.push(from+(to-from)*i/n)}return Float32Array.from(out)}
// parts are symmetric in x. spans give the spacing of the sampling grid along each axis.
export function flesh(parts,spans,bones){
 const [half,ys,zs]=spans.map(lines),xs=Float32Array.from([...[...half].slice(1).reverse().map(x=>-x),...half])
 const nx=xs.length,ny=ys.length,nz=zs.length,h=half.length-1,field=new Float32Array(nx*ny*nz).fill(1),at=(i,j,k)=>i+nx*(j+ny*k)
 const sample=(x,y,z)=>{
  let d=1
  for(const s of parts){
   const X=x-s.centre.x,Y=y-s.centre.y,Z=z-s.centre.z,R=s.far+.09
   if(X*X+Y*Y+Z*Z>R*R)continue
   const e=s.d(x,y,z),m=Math.max(s.k-Math.abs(d-e),0)/s.k
   d=Math.min(d,e)-m*m*s.k*.25
  }
  return d
 }
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<=h;i++)field[at(h+i,j,k)]=field[at(h-i,j,k)]=sample(xs[h+i],ys[j],zs[k])
 // One point in every cell the surface crosses, then a face across every crossed grid edge.
 const id=new Int32Array(nx*ny*nz).fill(-1),pos=[],index=[]
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
  let inside=0;for(let c=0;c<8;c++)if(field[at(i+(c&1),j+(c>>1&1),k+(c>>2))]<0)inside++
  if(!inside||inside===8)continue
  let x=0,y=0,z=0,n=0
  for(let c=0;c<8;c++)for(const b of [1,2,4]){
   if(c&b)continue
   const e=c|b,f=field[at(i+(c&1),j+(c>>1&1),k+(c>>2))],g=field[at(i+(e&1),j+(e>>1&1),k+(e>>2))]
   if(f<0===g<0)continue
   const t=f/(f-g);n++
   x+=xs[i+(c&1)]+(b===1?t*(xs[i+1]-xs[i]):0);y+=ys[j+(c>>1&1)]+(b===2?t*(ys[j+1]-ys[j]):0);z+=zs[k+(c>>2)]+(b===4?t*(zs[k+1]-zs[k]):0)
  }
  id[at(i,j,k)]=pos.length/3;pos.push(x/n,y/n,z/n)
 }
 const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;flip?index.push(a,c,b,a,d,c):index.push(a,b,c,a,c,d)}
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
  const s=field[at(i,j,k)]<0
  if(s!==field[at(i+1,j,k)]<0)quad(id[at(i,j-1,k-1)],id[at(i,j,k-1)],id[at(i,j,k)],id[at(i,j-1,k)],!s)
  if(s!==field[at(i,j+1,k)]<0)quad(id[at(i-1,j,k-1)],id[at(i-1,j,k)],id[at(i,j,k)],id[at(i,j,k-1)],!s)
  if(s!==field[at(i,j,k+1)]<0)quad(id[at(i-1,j-1,k)],id[at(i,j-1,k)],id[at(i,j,k)],id[at(i-1,j,k)],!s)
 }
 // Settle the points on the true surface and read off normals, bones, fur and coat.
 const n=pos.length/3,nor=new Float32Array(n*3),joint=new Uint16Array(n*4),weight=new Float32Array(n*4),comb=new Float32Array(n*4),tone=new Float32Array(n),E=.0025
 const names=new Map(bones.map((b,i)=>[b,i]))
 for(let i=0;i<n;i++){
  let x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],gx,gy,gz
  for(let t=0;t<3;t++){
   gx=sample(x+E,y,z)-sample(x-E,y,z);gy=sample(x,y+E,z)-sample(x,y-E,z);gz=sample(x,y,z+E)-sample(x,y,z-E)
   const l=Math.hypot(gx,gy,gz)||1,d=Math.max(-.004,Math.min(.004,sample(x,y,z)));gx/=l;gy/=l;gz/=l
   if(t<2){x-=gx*d;y-=gy*d;z-=gz*d}
  }
  pos.splice(i*3,3,x,y,z);nor.set([gx,gy,gz],i*3)
  const near=[];let least=1
  for(const s of parts){const d=s.d(x,y,z);if(d<.12){near.push([s,d]);least=Math.min(least,d)}}
  const sum=new Map();let w=0,f=0,c=0,cx=0,cy=0,cz=0
  for(const [s,d] of near){
   const q=Math.exp(-(d-least)/.013),t=s.to?s.along(x,y,z):0,add=(b,v)=>{if(v>0)sum.set(b,(sum.get(b)??0)+v)}
   add(s.bone,q*(1-t));if(s.to)add(s.to,q*t)
   w+=q;f+=q*s.fur;c+=q*s.tone;cx+=q*s.dir.x;cy+=q*s.dir.y;cz+=q*s.dir.z
  }
  const top=[...sum].sort((a,b)=>b[1]-a[1]).slice(0,4),total=top.reduce((a,b)=>a+b[1],0)
  top.forEach(([b,v],k)=>{joint[i*4+k]=names.get(b);weight[i*4+k]=v/total})
  // Fur lies along the shape it grows on.
  const dot=(cx*gx+cy*gy+cz*gz);cx-=gx*dot;cy-=gy*dot;cz-=gz*dot;const l=Math.hypot(cx,cy,cz)||1
  comb.set([cx/l,cy/l,cz/l,f/w],i*4);tone[i]=c/w
 }
 const g=new T.BufferGeometry()
 g.setIndex(index).setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('normal',new T.BufferAttribute(nor,3))
 g.setAttribute('skinIndex',new T.BufferAttribute(joint,4)).setAttribute('skinWeight',new T.BufferAttribute(weight,4)).setAttribute('comb',new T.BufferAttribute(comb,4)).setAttribute('tone',new T.BufferAttribute(tone,1))
 return g
}
