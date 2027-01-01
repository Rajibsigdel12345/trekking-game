// What the game's own treks (trails/) need and the kit has no model for: name boards, mani walls, stone gates,
// ice towers and the painted rock of Everest Base Camp. Built from the kit's geometry and materials, once, on demand.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {library as items,base} from './kit-models.js'

const loader=new T.TextureLoader()
const look=(name,like)=>items[like].find(p=>p.material.name===name).material
// A box with its texture in metres. at: middle of the foot.
function block(w,h,d,x=0,y=0,z=0,metres=2){
 const g=new T.BoxGeometry(w,h,d).toNonIndexed(),p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv
 for(let i=0;i<p.count;i++){
  const a=Math.abs(n.getX(i)),b=Math.abs(n.getY(i)),X=p.getX(i),Y=p.getY(i),Z=p.getZ(i)
  uv.setXY(i,(a>.5?Z:X)/metres,(b>.5?Z:Y)/metres)
 }
 return g.translate(x,y+h/2,z)
}
const join=list=>mergeGeometries(list.map(g=>{g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);return g}))

// The kit's boards with other words. lines: [text, share of the board's height, colour].
const sizes={shree_sign:[1024,700,'#6fb1ee'],slide_sign:[900,380,'#4690b4'],abc_sign:[1024,364,'#d6b548'],lake_sign:[1024,740,'#4690b4'],tilicho_sign:[1024,740,'#5d9fdc']}
function sign(like,lines){
 const [w,h,edge]=sizes[like],c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d'),dark=like==='abc_sign'?'#18231f':'#10110f'
 g.fillStyle=dark;g.fillRect(0,0,w,h);g.strokeStyle=edge
 if(like==='abc_sign'){g.lineWidth=5;g.strokeRect(14,14,w-28,h-28)}else{g.lineWidth=26;g.strokeRect(13,13,w-26,h-26)}
 g.textAlign='center';g.textBaseline='middle'
 const total=lines.reduce((n,l)=>n+l[1],0),room=h*(like==='abc_sign'?.84:.8);let y=(h-room)/2
 for(const [text,share,colour='#e8b92e'] of lines){
  const tall=room*share/total;g.save();g.translate(w/2,y+tall*.54);g.font='bold '+tall*.94+'px "Arial Narrow","Roboto Condensed",Arial,sans-serif'
  g.scale(Math.min(.74,w*.88/g.measureText(text).width),1);g.fillStyle=colour;g.fillText(text,0,0);g.restore();y+=tall
 }
 // A few scratches of weather.
 g.fillStyle='rgba(235,235,225,.16)';for(let i=0;i<70;i++)g.fillRect((i*397.3)%w,(i*211.7)%h,1+i%4,1+i%3)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=4
 return items[like].map(p=>{if(!/^sign/.test(p.material.name))return p;const material=p.material.clone();material.map=map;material.userData={...p.material.userData};return {...p,material}})
}

// Mani wall: a long low wall with carved slates leaning on both sides. It lies along x.
function mani(long){
 const body=block(long,.95,1.05),top=block(long+.16,.13,1.25,0,.93),plates=[],n=Math.floor(long/.72)
 for(let i=0;i<n;i++)for(const s of [-1,1]){
  if((i*7+s)%11===3)continue
  const k=(i*5+(s>0?2:0))%4,h=.66+((i*37)%10)/10*.24,p=new T.BoxGeometry(.6,h,.05).toNonIndexed(),uv=p.attributes.uv,nz=p.attributes.normal
  for(let j=0;j<uv.count;j++){if(nz.getZ(j)>.5)uv.setXY(j,(k+.03+uv.getX(j)*.94)/4,1-(.02+(1-uv.getY(j))*.96));else uv.setXY(j,(k+.02)/4,.01)}
  p.translate(0,h/2,0).rotateX(-.17).rotateZ(((i*13)%7-3)*.012).translate((i-(n-1)/2)*.72,0,.68).rotateY(s>0?0:Math.PI);plates.push(p)
 }
 const map=loader.load(base+'textures/mani.jpg');map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return [{geometry:body,material:look('wall_dry','dry_wall')},{geometry:top,material:look('paving','dry_wall')},{geometry:join(plates),material:new T.MeshStandardMaterial({name:'mani_slate',map,roughness:.86})}]
}
// Stone gate over the path with a small chorten on its roof. One walks through along z.
function gate(){
 const stone=[],white=[],red=[],roof=[]
 for(const s of [-1,1]){stone.push(block(1.5,2.75,2.7,s*2.05,-.5));white.push(block(1.56,.5,2.76,s*2.05,2.25));red.push(block(1.58,.16,2.78,s*2.05,2.02))}
 white.push(block(5.6,.55,2.7,0,2.75));red.push(block(5.7,.18,2.8,0,3.3));roof.push(block(6.3,.16,3.4,0,3.48),block(4.6,.14,2.5,0,3.64))
 const small=items.chorten.map(p=>({geometry:p.geometry.clone().scale(.52,.52,.52).translate(0,4.18,0),material:p.material}))
 return [{geometry:join(stone),material:look('wall_house','chorten')},{geometry:join(white),material:look('plaster','chorten')},{geometry:join(red),material:new T.MeshStandardMaterial({name:'gate_red',color:'#7d2a1c',roughness:.8})},{geometry:join(roof),material:look('paving','chorten')},...small]
}
const hash=(x,y,z)=>{const v=Math.sin(x*12.99+y*78.23+z*37.72)*43758.5453;return v-Math.floor(v)}
function wave(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=q=>q*q*(3-2*q),u=f(x-i),v=f(y-j),w=f(z-k),m=(a,b,t)=>a+(b-a)*t
 return m(m(m(hash(i,j,k),hash(i+1,j,k),u),m(hash(i,j+1,k),hash(i+1,j+1,k),u),v),m(m(hash(i,j,k+1),hash(i+1,j,k+1),u),m(hash(i,j+1,k+1),hash(i+1,j+1,k+1),u),v),w)}
let ice
// Ice towers of the glacier: thin fins, melted into scallops, dirty at the foot.
function serac(seed,tall,lean){
 const g=new T.CylinderGeometry(.05,1,1,28,22).toNonIndexed(),p=g.attributes.position,colour=new Float32Array(p.count*3)
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i)+.5,z=p.getZ(i);const a=Math.atan2(z,x),r=Math.hypot(x,z)
  const wide=Math.pow(1-y,.62)*(1+.5*wave(Math.cos(a)*1.7+seed,y*2.6,Math.sin(a)*1.7))*(1+.16*Math.sin(y*17+a*2+seed)),R=r<1e-4?0:wide*(.5+.35*(wave(Math.cos(a)*4+seed,y*7,Math.sin(a)*4+seed)))
  x=Math.cos(a)*R*1.15+lean*y*y;z=Math.sin(a)*R*.62+Math.sin(y*3+seed)*.12
  p.setXYZ(i,x*tall*.42,(y*(.86+.28*wave(Math.cos(a)*2,seed,Math.sin(a)*2)))*tall-.4,z*tall*.42)
  const dirt=Math.max(0,1-y*3.4)*(.5+wave(x*4+seed,y*8,z*4)),blue=.5+.5*wave(x*3,y*6+seed,z*3);colour.set([(.62+.28*blue)*(1-dirt*.45),(.80+.14*blue)*(1-dirt*.5),(.95+.03*blue)*(1-dirt*.6)],i*3)
 }
 g.setAttribute('color',new T.BufferAttribute(colour,3));g.computeVertexNormals()
 ice??=new T.MeshStandardMaterial({name:'ice',vertexColors:true,roughness:.32,envMapIntensity:1.1,emissive:'#0d2a3c',emissiveIntensity:.35})
 return [{geometry:g,material:ice}]
}
// A big boulder with painted words: the words are laid onto its real surface.
function painted(lines,size,colour='#b3241c'){
 const [rock]=items.boulder_big,geometry=rock.geometry.clone().rotateY(.5).scale(size,size*1.05,size*.9)
 const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle'
 lines.forEach(([text,px],i)=>{g.save();g.translate(512,512*(i+.5)/lines.length);g.font='bold '+px+'px "Arial Narrow","Roboto Condensed",Arial,sans-serif';g.scale(Math.min(.86,960/g.measureText(text).width),1);g.fillStyle=colour;g.fillText(text,0,0);g.restore()})
 g.globalCompositeOperation='destination-out';for(let i=0;i<900;i++){g.fillStyle='rgba(0,0,0,'+(.2+hash(i,1,2)*.6)+')';g.fillRect(hash(i,3,1)*1024,hash(i,5,9)*512,1+hash(i,2,2)*5,1+hash(i,8,4)*3)}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 geometry.computeBoundingBox();const b=geometry.boundingBox,ray=new T.Raycaster(),body=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide})),wide=(b.max.x-b.min.x)*.74,high=(b.max.y-b.min.y)*.5,mid=b.min.y+(b.max.y-b.min.y)*.6
 const n=30,m=16,pos=[],uv=[],index=[];let last=b.max.z
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const x=(i/n-.5)*wide+(b.max.x+b.min.x)/2,y=mid+(j/m-.5)*high;ray.set(new T.Vector3(x,y,b.max.z+2),new T.Vector3(0,0,-1));const hit=ray.intersectObject(body)[0]
  last=hit?hit.point.z:last;pos.push(x,y,last+.035);uv.push(i/n,j/m);if(i&&j){const k=j*(n+1)+i;index.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}
 }
 const words=new T.BufferGeometry();words.setAttribute('position',new T.Float32BufferAttribute(pos,3));words.setAttribute('uv',new T.Float32BufferAttribute(uv,2));words.setIndex(index);words.computeVertexNormals()
 return [{geometry,material:rock.material},{geometry:words,material:new T.MeshStandardMaterial({name:'paint',map,transparent:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2})}]
}
const bigger=(name,k)=>items[name].map(p=>({geometry:p.geometry.clone().scale(k,k,k),material:p.material}))

// The kit's field wall, turned so that a row of them runs along the path (rows lay their models along z).
const fieldWall=y=>items.dry_wall.map(p=>({geometry:p.geometry.clone().rotateY(Math.PI/2).translate(0,y,0),material:p.material}))

const made={blank:()=>[],field_wall:()=>fieldWall(0),low_wall:()=>fieldWall(-.52),mani_long:()=>mani(11),mani_short:()=>mani(5.4),gate,monastery:()=>bigger('gumba',1.45),great_chorten:()=>bigger('chorten',1.7),serac_a:()=>serac(3,5.2,.35),serac_b:()=>serac(11,3.6,-.25),serac_c:()=>serac(23,7,.15)}
// Everything a trail names that the kit has not: by name, or a board from its own list.
export function trekModels(T){
 for(const [name,like,...lines] of T.signs??[])items[name]=sign(like,lines)
 for(const [name,size,...lines] of T.painted??[])items[name]=painted(lines,size)
 const wanted=new Set([...T.things.map(q=>q[0]),...T.props.map(q=>q[2]),...(T.scatter??[]).flatMap(q=>q[0]),...(T.rows??[]).map(q=>q[0])])
 for(const name of wanted)if(!items[name]){if(!made[name])throw Error('No model '+name);items[name]=made[name]()}
}
