// The kit plants grass, bushes and stones at the exact height of the land. The ground that is drawn is coarser away
// from the path, and rivers have cut their beds into it. This puts what hangs in the air down on the drawn ground,
// and takes away what would stand in a river. ground(x,s) is the drawn height, pathX(s) the path.
const things=/^(grass|tussock|fern|shrub|juniper|boulder|far_|marigold|cairn$)/
export function seat(scene,{ground,pathX}){
 let moved=0,gone=0;const groups=new Set()
 scene.traverse(o=>{if(o.isInstancedMesh&&things.test(o.name||o.parent?.name||''))groups.add(o.parent)})
 for(const group of groups){
  const meshes=group.children.filter(o=>o.isInstancedMesh),first=meshes[0],a=first.instanceMatrix.array,plant=!/boulder|cairn/.test(first.name||group.name);let low=0,changed=false
  for(const m of meshes){m.geometry.boundingBox??m.geometry.computeBoundingBox();low=Math.min(low,m.geometry.boundingBox.min.y)}
  for(let i=0;i<first.count;i++){
   const e=i*16,x=a[e+12],s=-a[e+14],d=Math.abs(x-pathX(s));if(d<3||d>125||Math.abs(a[e])+Math.abs(a[e+2])<1e-6)continue
   const foot=a[e+13]+(plant?0:low*Math.hypot(a[e+4],a[e+5],a[e+6])),over=foot-ground(x,s);if(over<.07)continue
   changed=true
   if(over>1&&d<45){gone++;for(const m of meshes)m.instanceMatrix.array.fill(0,e,e+12)}else{moved++;for(const m of meshes)m.instanceMatrix.array[e+13]-=over+.03}
  }
  if(changed)for(const m of meshes){m.instanceMatrix.needsUpdate=true;m.boundingSphere=null}
 }
 return {moved,gone}
}
