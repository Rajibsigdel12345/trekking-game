import * as T from 'three'
import {parts,matrix,instances} from './kit-models.js'
import {kitT,along,cover} from './kit-ground.js'

// Kit trees. Close-up models near the trekker, crossed pictures further away.
export function forest(scene,trees,ground,point,nearest,[first,end],clear,open){
 let seed=90211
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 const pick=a=>a[rnd()*a.length|0]
 // Above Chhomrong: mossy broadleaf to Bamboo, bamboo thickets to Dovan, then birch thinning out to the tree line.
 const upper=t=>pick(t<390?['rhodo','rhodo','rhodo','rhodo','bamboo']:t<560?['rhodo','rhodo','bamboo','bamboo','birch']:t<645?['rhodo','birch','bamboo','fir']:['birch','birch','rhodo','bamboo'])
 const kinds=(t,at)=>at>1500?upper(t):t<172?(rnd()<.7?'rhodo':'bamboo'):t<300?pick(['rhodo','rhodo','pine','bamboo']):t<470?pick(['bamboo','bamboo','rhodo','pine','fir']):t<620?pick(['fir','fir','pine','rhodo','bamboo']):pick(['fir','rhodo','fir','pine'])
 const list=[],distant={pine:new Map(),fir:new Map(),rhodo:new Map()}
 function grow(x,s,y,at,d,size){
  const t=kitT(at),high=at>1500
  let kind=kinds(t,at)
  // Broad crowns stay back from the path.
  if(d<5&&kind==='rhodo')kind=high?t>404&&rnd()<.3?'birch':'bamboo':t<470?'bamboo':'fir'
  const name=kind==='bamboo'?'bamboo':kind==='fir'?'fir_a':kind+(rnd()<.5?'_a':'_b')
  const tall=kind==='pine'||kind==='fir'
  const scale=(tall?.42+.075*size:.5+.08*size)*(kind==='birch'?.75:high&&kind==='rhodo'?1.4:1)
  list.push({x,s,d,name,far:kind==='bamboo'?null:kind==='birch'?'far_rhodo':'far_'+kind,matrix:matrix(x,y-.12,s,rnd()*6.28,scale)})
 }
 for(const {x,s,y,h} of trees){
  if(!open(x,s))continue
  const p=nearest(x,s)
  grow(x,s,y,p.at,p.distance,h)
 }
 // Extra trees fill the slopes. They stand beyond the obstacle strip, so movement is unchanged.
 for(let i=0;i<64000;i++){
  const at=first+rnd()*(end-first),t=kitT(at)
  const p=point(at),a=rnd()*6.283,r=18+rnd()**1.35*290
  const x=p.x+r*Math.cos(a),s=p.s+r*Math.sin(a),near=along(x,s)
  if(near.distance<17||near.distance<60&&(nearest(x,s).distance<17||!clear(x,s)))continue
  // Trees stand where the land cover map has them.
  if(rnd()>cover(x,s)[0]*1.3-.3)continue
  const y=Math.min(ground(x,s),ground(x+3,s),ground(x,s+3))
  // The tree line, about 3100 m.
  if(y>238||Math.abs(ground(x+2,s)-ground(x-2,s))>9)continue
  if(near.distance<60){grow(x,s,y,at,near.distance,2+rnd()*7);continue}
  let kind=kinds(t,at)
  if(kind==='bamboo'||kind==='birch')kind='rhodo'
  const cells=distant[kind],key=Math.floor(x/320)+64*Math.floor(s/320)
  if(!cells.has(key))cells.set(key,[])
  cells.get(key).push(matrix(x,y-.5,s,rnd()*6.28,(.62+rnd()*.5)*(at>1500?1.35:1)))
 }
 const sparse=[]
 for(const [kind,cells] of Object.entries(distant))for(const m of cells.values())for(const mesh of instances('far_'+kind,m,{receive:false})){
  scene.add(mesh);sparse.push([mesh,m.length])
 }
 const near=new Map(),far=new Map()
 for(const [store,field] of [[near,'name'],[far,'far']])for(const name of new Set(list.map(t=>t[field])))if(name){
  const count=list.filter(t=>t[field]===name).length
  store.set(name,parts(name).map(({geometry,material})=>{
   const mesh=new T.InstancedMesh(geometry,material,count)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.castShadow=store===near;mesh.receiveShadow=store===near
   // Lists run nearest first, so the shadow pass can stop at the lit area.
   mesh.onBeforeShadow=()=>{mesh.userData.all=mesh.count;mesh.count=mesh.userData.lit}
   mesh.onAfterShadow=()=>{mesh.count=mesh.userData.all}
   scene.add(mesh)
   return mesh
  }))
 }
 let lastX=Infinity,lastS=Infinity,lastScale=0
 return Object.assign((x,s,scale)=>{
  if(Math.hypot(x-lastX,s-lastS)<4&&scale===lastScale)return
  if(scale!==lastScale)for(const [mesh,n] of sparse)mesh.count=scale<.8?n>>1:n
  lastX=x;lastS=s;lastScale=scale
  const radius=scale>1?70:scale===1?54:scale>.8?42:30,reach=scale<.8?260:460
  for(const store of [near,far])for(const meshes of store.values())for(const m of meshes)m.count=m.userData.lit=0
  const seen=[]
  for(const t of list){
   const distance=Math.hypot(x-t.x,s-t.s)
   if(distance<reach)seen.push([distance,t])
  }
  seen.sort((a,b)=>a[0]-b[0])
  for(const [distance,t] of seen){
   const close=distance<(t.far?radius:radius*2.2)
   const meshes=close?near.get(t.name):t.far&&far.get(t.far)
   if(!meshes)continue
   for(const m of meshes){m.setMatrixAt(m.count++,t.matrix);if(distance<40)m.userData.lit=m.count}
  }
  for(const store of [near,far])for(const meshes of store.values())for(const m of meshes){
   m.visible=m.count>0
   if(!m.count)continue
   m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16)
   m.instanceMatrix.needsUpdate=true
   m.computeBoundingSphere()
  }
 },{trees:list.filter(t=>t.d<45)})
}
