// Trees and bushes from near to far, for any trek. Close by they are models with real leaves; further off they
// are pictures; in between the two dissolve into each other, standing in the same place, so nothing pops.
import * as T from 'three'
import {parts,instances,fading,always,never,leafReach,treeReach,viewer} from './kit-models.js'

// list: trees {x,s,name,far,leaves,matrix}: the model, its picture and its leaves. wild: trees of the far slopes,
// drawn as a picture until somebody walks up to them. pictures: the instanced pictures of those.
export function grove(scene,list,wild=[],pictures=[]){
 const sparse=pictures.map(m=>[m,m.count]),looks={},bambooReach={value:120},horizon={value:450}
 for(const m of pictures)m.material=looks[m.material.name]??=fading(m.material,treeReach,always)
 const near=new Map(),far=new Map(),leafy=new Map(),stores=[near,far,leafy]
 // Which distances a part is drawn at: real leaves replace the leaf pictures close by, except on birches, which have none.
 const range=(store,name,part)=>store===far?[treeReach,horizon]:store===leafy?[never,/birch/.test(name)?treeReach:leafReach]:name==='bamboo'?[leafReach,bambooReach]:[/rhodo/.test(name)&&/spray/.test(part)?leafReach:never,treeReach]
 for(const [store,field] of [[near,'name'],[far,'far'],[leafy,'leaves']])for(const name of new Set([...list,...wild].map(t=>t[field])))if(name){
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
 return (x,s,scale)=>{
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
 }
}

// Bushes near the walker grow real stems and leaves. gather() gives [matrix,colour?] of every shrub about.
export function thicket(scene,gather,room=300){
 const meshes=['bush_a','bush_b'].map(k=>{
  const [m]=instances(k,Array(room).fill(new T.Matrix4()));m.material=fading(m.material,never,leafReach);m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;m.receiveShadow=true;scene.add(m);return m
 })
 let lastX=Infinity,lastS=Infinity,lastReach=0
 return (x,s,changed)=>{
  if(!changed&&leafReach.value===lastReach&&Math.hypot(x-lastX,s-lastS)<=3)return
  lastX=x;lastS=s;lastReach=leafReach.value
  const close=[],tint=new T.Color()
  for(const [m,colour] of gather(lastReach+5)){
   const d=Math.hypot(m.elements[12]-x,m.elements[14]+s)
   if(d<lastReach+5)close.push([d,m,colour])
  }
  close.sort((a,b)=>a[0]-b[0])
  for(const m of meshes)m.count=0
  for(const [,m,colour] of close){
   // The same shrub must get the same model every time.
   const mesh=meshes[Math.abs(Math.floor(m.elements[12]*7))%2]
   if(mesh.count>=room)continue
   if(colour||mesh.instanceColor)mesh.setColorAt(mesh.count,colour??tint.setRGB(1,1,1))
   mesh.setMatrixAt(mesh.count++,m)
  }
  for(const m of meshes){m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;if(m.count)m.computeBoundingSphere()}
 }
}
