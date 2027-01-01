// The rock wall of a great waterfall. The ground grid is too coarse out there for a cliff, so the wall is a fine mesh of
// its own in the ground's material: a bay in the rock with ledges and cracks, and in its middle the water in one or two leaps.
// trail.wall: t, side (-1 left), near: metres from the path to its foot, base and top: heights, half: half its length,
// water: half width of the fall, leaps: shares of the height where it touches rock, moss: green near the spray.
import * as T from 'three'
import {fbm} from './kit/util.js'
const {lerp,clamp,smoothstep}=T.MathUtils
const ridge=(x,y,o)=>1-Math.abs(fbm(x,y,o))*2
// Blocks broken along joints: every block stands out by its own amount, with sharp edges between them.
const chance=(i,j)=>{const v=Math.sin(i*127.1+j*311.7+7)*43758.5453;return v-Math.floor(v)}
function blocks(x,y){
 const j=Math.floor(y),fy=smoothstep(y-j,.82,1),at=j=>{const u=x+chance(j,5)*.9,i=Math.floor(u);return lerp(chance(i,j),chance(i+1,j),smoothstep(u-i,.80,1))}
 return lerp(at(j),at(j+1),fy)
}

export function wallAt(W,t,up){
 const u=(t-W.t)/W.half,H=W.top-W.base,y=up*H
 // Ledges lie level, cracks and ribs run up and down; both lean a little.
 const bed=y/(H*.15)+fbm(t*.03,y*.02,3)*1.6,step=(bed-Math.floor(bed)),ledge=(Math.floor(bed)+smoothstep(step,.72,1))*(H*.15)*.17
 const lean=t+y*.16+fbm(t*.04,y*.04,2)*7,rib=ridge(t*.07+fbm(y*.05,t*.05,2)*.7,y*.012,2)*2.6+blocks(lean/8.5,y/13+t*.012)*4.6+blocks(lean/3.6+9,y/5.2-t*.02)*2+blocks(lean/1.9+3,y/2.4)*.7+fbm(t*.5,y*.35,3)*.8
 const chute=Math.exp(-(((t-W.t-fbm(y*.05,W.t,2)*2.5)/(W.water*1.9+1.2))**2))*3.4
 return W.near+(1-u*u)*W.half*.16+ledge+y*.045-rib+chute+fbm(t*.045+9,1.3,2)*7*(1-.6*Math.exp(-u*u*18))
}
const crest=(W,t)=>{const u=Math.abs((t-W.t)/W.half);return clamp(1-(Math.max(0,u-.4)/.6)**2.4,0,1)*(1+fbm(t*.06+3,7,3)*.13*smoothstep(u,.08,.3))}

// How the coarse ground makes room: low before the wall, high behind it. Heights from the path, l metres to the side.
export function roomFor(W,t,l,y,pathY){
 const u=Math.abs(t-W.t)/W.half,k=1-smoothstep(u,.72,1.18),far=1-smoothstep(u,.4,2.3);if(far<=0||l<W.near-26)return y
 const py=pathY(t),foot=W.base-py-1.5+Math.max(0,l-W.near)*.05,c=far,top=lerp(Math.max(y,foot),W.top-py-1.2+(l-W.near-20)*.16,c)+fbm(t*.05,l*.05,3)*5*smoothstep(l,W.near+18,W.near+50)
 const back=smoothstep(l,W.near+17+W.half*.14,W.near+30+W.half*.14),front=lerp(y,Math.min(y,foot),k*smoothstep(l,W.near-26,W.near-8))
 // The shoulders run out into the hillside over a long way, so that the rock is part of it and not a block set down there.
 return lerp(front,lerp(y,top,Math.min(1,far*1.6)),back*(1-smoothstep(l,W.near+70,W.near+130)))
}

export function fallWall(material,W,{pathX,pathY,ground}){
 // It reaches a little past the bay on both sides, and there it is as high as the hillside behind it.
 const reach=W.half*1.16,nt=Math.ceil(reach*2/1.05),nv=54,pos=[],wa=[],wb=[],index=[],row=nv+1,H=W.top-W.base
 for(let i=0;i<=nt;i++){
  const t=W.t-reach+reach*2*i/nt,u=Math.abs(t-W.t),bank=W.near+33+W.half*.14
  const high=Math.max(crest(W,t),Math.min(1.02,ground?(ground(pathX(t)+W.side*bank,t)-W.base+1.6)/H:0)*smoothstep(u/W.half,.3,.6),.06)
  for(let j=0;j<=nv;j++){
   const v=j/nv,k=Math.min(1,v/.88),up=k*high,back=Math.max(0,v-.88)/.12
   const l=wallAt(W,t,up)+back*back*44+back*4,y=lerp(W.base-4,W.top,(up*H+4)/(H+4))+back*1.6-back*back*3
   pos.push(pathX(t)+W.side*l,y+fbm(t*.4,l*.4,2)*.5,-t)
   // Moss and grass keep to the ledges and to the spray.
   const damp=Math.exp(-((u/(W.water*3+5))**2)),shelf=smoothstep(fbm(t*.13,y*.16,3)+damp*.32+back*.7,.2,.42),green=shelf*(W.moss??.5)
   wa.push(0,green*.9,green*.35,back*.2);wb.push(1.6*(1-green*.75),0,0,(W.snow??0)*back)
  }
 }
 for(let i=0;i<nt;i++)for(let j=0;j<nv;j++){const a=i*row+j,b=a+row;W.side<0?index.push(a,b,a+1,b,b+1,a+1):index.push(a,a+1,b,b,a+1,b+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('wa',new T.Float32BufferAttribute(wa,4));g.setAttribute('wb',new T.Float32BufferAttribute(wb,4));g.setIndex(index);g.computeVertexNormals()
 const mesh=new T.Mesh(g,material);mesh.name='fall_wall';mesh.receiveShadow=mesh.castShadow=true
 // The water: over the lip, free through the air, touching rock where a leap ends.
 const lines=[],at=(out,y,s,half)=>({x:pathX(s)+W.side*out,y,s,half})
 const one=(off,share,skip,leap)=>{
  const stops=[1,...(leap?[leap]:W.leaps??[]),0]
  const points=[],t0=W.t+off,lip=wallAt(W,t0,.985);let last
  for(let i=8;i>0;i--)points.push(at(lip+i*1.6,W.top+i*.1+.3,t0,W.water*share*.8))
  for(let q=0;q<stops.length-1;q++){
   const a=stops[q],b=stops[q+1],n=Math.ceil((a-b)*H/1.6),from=q?last:lip,bottom=b?W.base+b*H:W.base+.4,away=Math.min(5.5,1.6+(a-b)*H*.075)
   for(let i=0;i<=n;i++){const k=i/n;last=Math.min((last??1e9)-.07,from-away*Math.sqrt(k)*(.55+.45*k),wallAt(W,t0,Math.min(1,lerp(a,b,k*k*.55+k*.45)))-1.1);points.push(at(last,lerp(W.base+a*H,bottom,k*k*.55+k*.45)+.1,t0,W.water*share*(.8+.35*k+q*.12)))}
   // A shelf where it gathers before it leaps again.
   if(b)for(let i=1;i<=3;i++){last-=.9;points.push(at(last,bottom-i*.12,t0,W.water*share*1.25))}
  }
  if(!skip){const {x,s,y}=points.at(-1);for(let i=1;i<9;i++)points.push(at(last-i*1.5,Math.max(y-i*.16,ground?ground(pathX(s)+W.side*(last-i*1.5),s)+.15:y-i*.16),s,W.water*share*1.3))}
  lines.push({silt:.05,points,free:true,heavy:true})
 }
 one(0,1);for(const [off,share,leap] of W.veils??[])one(off,share,true,leap)
 return {mesh,lines}
}
