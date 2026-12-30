import mapped from './data/sites.json' with {type:'json'}
export function heritage(scene,ground,objects){
 const {x,s}=mapped.sites[5375601203]
 let model,pending=false
 objects.push({x,s,r:1.8})
 return (east,north)=>{
  const visible=Math.hypot(x-east,s-north)<175
  if(model){model.visible=visible;return}
  if(!visible||pending)return
  pending=true
  import('three/addons/loaders/GLTFLoader.js').then(({GLTFLoader})=>new GLTFLoader().loadAsync('/chorten.glb')).then(({scene:asset})=>{
   model=asset
   asset.position.set(x,ground(x,s)-.14,-s)
   asset.rotation.y=Math.PI/2
   asset.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true})
   scene.add(asset)
  }).catch(console.warn)
 }
}
