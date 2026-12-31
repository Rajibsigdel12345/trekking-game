import * as T from 'three'
import {parts,matrix,instances,fading,always,never,leafReach,treeReach,viewer} from './kit-models.js'
import {kitT,along,cover} from './kit-ground.js'

// Kit trees. Close-up models near the trekker, crossed pictures further away.
export function forest(scene,trees,ground,point,nearest,[first,end],clear,open){
 let seed=90211
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 const pick=a=>a[rnd()*a.length|0]
 // Above Chhomrong: mossy broadleaf to Bamboo, bamboo thickets to Dovan, then birch thinning out to the tree line.
 const upper=t=>pick(t<390?['rhodo','rhodo','rhodo','rhodo','bamboo']:t<560?['rhodo','rhodo','bamboo','bamboo','birch']:t<645?['rhodo','birch','bamboo','fir']:['birch','birch','rhodo','bamboo'])
 const kinds=(t,at)=>at>1500?upper(t):t<172?(rnd()<.7?'rhodo':'bamboo'):t<300?pick(['rhodo','rhodo','pine','bamboo']):t<470?pick(['bamboo','bamboo','rhodo','pine','fir']):t<620?pick(['fir','fir','pine','rhodo','bamboo']):pick(['fir','rhodo','fir','pine'])
 const list=[],wild=[],distant={pine:new Map(),fir:new Map(),rhodo:new Map()}
 function grow(x,s,y,at,d,size){
  const t=kitT(at),high=at>1500
  let kind=kinds(t,at)
  // Broad crowns stay back from the path.
  if(d<5&&kind==='rhodo')kind=high?t>404&&rnd()<.3?'birch':'bamboo':t<470?'bamboo':'fir'
  const name=kind==='bamboo'?'bamboo':kind==='fir'?'fir_a':kind+(rnd()<.5?'_a':'_b')
  const tall=kind==='pine'||kind==='fir'
  const scale=(tall?.42+.075*size:.5+.08*size)*(kind==='birch'?.75:high&&kind==='rhodo'?1.4:1)
  list.push({x,s,d,name,far:kind==='bamboo'?null:'far_'+kind,leaves:tall?null:'leaves_'+name,matrix:matrix(x,y-.12,s,rnd()*6.28,scale)})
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
  const m=matrix(x,y-.5,s,rnd()*6.28,(.62+rnd()*.5)*(at>1500?1.35:1)),name=kind==='fir'?'fir_a':kind+(i&1?'_a':'_b')
  cells.get(key).push(m);wild.push({x,s,name,far:null,wild:true,leaves:kind==='rhodo'?'leaves_'+name:null,matrix:m})
 }
 const sparse=[],pictures={},bambooReach={value:120},horizon={value:450}
 for(const [kind,cells] of Object.entries(distant))for(const m of cells.values())for(const mesh of instances('far_'+kind,m,{receive:false})){
  mesh.material=pictures[mesh.material.name]??=fading(mesh.material,treeReach,always)
  scene.add(mesh);sparse.push([mesh,m.length])
 }
 const near=new Map(),far=new Map(),leafy=new Map(),stores=[near,far,leafy]
 // Which distances a part is drawn at: real leaves replace the leaf pictures close by, except on birches, which have none.
 const range=(store,name,part)=>store===far?[treeReach,horizon]:store===leafy?[never,/birch/.test(name)?treeReach:leafReach]:name==='bamboo'?[leafReach,bambooReach]:[/rhodo/.test(name)&&/spray/.test(part)?leafReach:never,treeReach]
 for(const [store,field] of [[near,'name'],[far,'far'],[leafy,'leaves']])for(const name of new Set(list.map(t=>t[field])))if(name){
  // Room for the trees of the far slopes too, should somebody walk up to them.
  const count=list.filter(t=>t[field]===name).length+Math.min(400,wild.filter(t=>t[field]===name).length)
  store.set(name,parts(name).map(({geometry,material})=>{
   const mesh=new T.InstancedMesh(geometry,fading(material,...range(store,name,material.name)),count)
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.castShadow=store===near;mesh.receiveShadow=store!==far
   // Lists run nearest first, so the shadow pass can stop at the lit area.
   mesh.onBeforeShadow=()=>{mesh.userData.all=mesh.count;mesh.count=mesh.userData.lit}
   mesh.onAfterShadow=()=>{mesh.count=mesh.userData.all}
   scene.add(mesh)
   return mesh
  }))
 }
 // Half the dissolve, and the four metres walked before the lists are made anew.
 const margin=6
 const add=(meshes,t,distance)=>{for(const m of meshes)if(m.count<m.instanceMatrix.count){m.setMatrixAt(m.count++,t.matrix);if(distance<40)m.userData.lit=m.count}}
 let lastX=Infinity,lastS=Infinity,lastScale=0
 return Object.assign((x,s,scale)=>{
  viewer.value.set(x,-s)
  if(Math.hypot(x-lastX,s-lastS)<4&&scale===lastScale)return
  if(scale!==lastScale)for(const [mesh,n] of sparse)mesh.count=scale<.8?n>>1:n
  lastX=x;lastS=s;lastScale=scale
  const radius=scale>1?70:scale===1?54:scale>.8?42:30,reach=scale<.8?260:460
  treeReach.value=radius;bambooReach.value=radius*2.2;horizon.value=reach-10;leafReach.value=scale>1?20:scale===1?14:scale>.8?9:-99
  for(const store of stores)for(const meshes of store.values())for(const m of meshes)m.count=m.userData.lit=0
  const seen=[]
  for(const t of list){
   const distance=Math.hypot(x-t.x,s-t.s)
   if(distance<reach)seen.push([distance,t])
  }
  for(const t of wild){const distance=Math.hypot(x-t.x,s-t.s);if(distance<radius+margin)seen.push([distance,t])}
  seen.sort((a,b)=>a[0]-b[0])
  for(const [distance,t] of seen){
   // Both models are listed around the change, where they dissolve into each other.
   const edge=t.name==='bamboo'?bambooReach.value:radius
   if(distance<edge+margin)add(near.get(t.name),t,distance)
   if(t.far&&distance>radius-margin)add(far.get(t.far),t,distance)
   if(t.leaves&&distance<(/birch/.test(t.name)?radius:leafReach.value)+margin)add(leafy.get(t.leaves),t,distance)
  }
  for(const store of stores)for(const meshes of store.values())for(const m of meshes){
   m.visible=m.count>0
   if(!m.count)continue
   m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,m.count*16)
   m.instanceMatrix.needsUpdate=true
   m.computeBoundingSphere()
  }
 },{trees:list.filter(t=>t.d<45)})
}
