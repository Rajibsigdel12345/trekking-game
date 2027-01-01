// The kit sets a thing down by its middle. On a slope a long prayer wall or a tent then hangs in the air at one end.
// Here walls follow the slope (upright stones, slanting foot), tents lean with the ground, and the rest sinks in a little.
import {Box3,Matrix4,Vector3} from 'three'
const follow=/^mani_/,lean=/^tent/,sink=/^cairn|^flag_cairn|^sign_|^firewood|^doko|^bench|^old_chorten|^flag_shrine/
const clamp=(v,a)=>Math.max(-a,Math.min(a,v))
export function settle(root,height){
 const inverse=new Matrix4(),box=new Box3(),part=new Box3(),turn=new Matrix4(),shape=new Matrix4()
 root.updateMatrixWorld(true)
 root.traverse(o=>{
  const how=follow.test(o.name)?1:lean.test(o.name)?2:sink.test(o.name)?3:0
  if(!how||o.type!=='Group'&&!o.children.length||o.rotation.x||o.userData.settled||o.children.some(c=>c.isInstancedMesh))return
  o.userData.settled=true;box.makeEmpty();inverse.copy(o.matrixWorld).invert()
  o.traverse(c=>{if(!c.isMesh)return;c.geometry.boundingBox??c.geometry.computeBoundingBox();box.union(part.copy(c.geometry.boundingBox).applyMatrix4(shape.multiplyMatrices(inverse,c.matrixWorld)))})
  if(box.isEmpty())return
  const {x,z}=o.position,c=Math.cos(o.rotation.y),s=Math.sin(o.rotation.y),{min,max}=box,mx=(min.x+max.x)/2,mz=(min.z+max.z)/2,hx=(max.x-min.x)/2,hz=(max.z-min.z)/2
  const at=(u,v)=>height(x+u*c+v*s,z-u*s+v*c)
  let ax=(at(mx+hx,mz)-at(mx-hx,mz))/(2*hx),az=(at(mx,mz+hz)-at(mx,mz-hz))/(2*hz)
  if(how===1){ax=hx>=hz?clamp(ax,.6):0;az=hz>hx?clamp(az,.6):0}else if(how===2){ax=clamp(ax,.34);az=clamp(az,.34)}else ax=az=0
  // What still hangs over the ground after that is let in, but never so deep that the thing disappears.
  let hang=0;const middle=how===3?o.position.y:at(mx,mz)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){const u=mx+hx*i/2*.92,v=mz+hz*j/2*.92;hang=Math.max(hang,middle+(u-mx)*ax+(v-mz)*az-at(u,v))}
  hang=Math.min(hang,how===1?.5:how===2?.35:Math.min(.55,(max.y-min.y)*.3))
  if(how===3){if(hang>.06){o.position.y-=hang;o.updateMatrixWorld(true)};return}
  const y=middle-hang-(how===1?.04:0)-(mx*ax+mz*az)
  // The kit's own origin of a thing is where it touches the ground.
  turn.makeRotationY(o.rotation.y);turn.setPosition(x,y,z)
  if(how===1)shape.set(1,0,0,0,ax,1,az,0,0,0,1,0,0,0,0,1)
  else{const up=new Vector3(-ax,1,-az).normalize(),X=new Vector3(1,ax,0).normalize(),Z=new Vector3().crossVectors(X,up).normalize();shape.makeBasis(X,up,Z)}
  o.matrixAutoUpdate=false;o.matrix.multiplyMatrices(turn,shape);o.updateMatrixWorld(true)
 })
}
