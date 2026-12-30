import * as T from 'three'
export function flock(scene){
 const birds=[]
 const material=new T.MeshStandardMaterial({color:0x302c28,side:T.DoubleSide})
 const wing=new T.BufferGeometry()
 wing.setAttribute('position',new T.Float32BufferAttribute([
  0,0,-.11,.42,.09,-.13,.38,.08,.14,0,0,.15,.87,.025,.12,.74,.03,.21
 ],3))
 wing.setIndex([0,1,2,0,2,3,1,4,2,2,4,5]);wing.computeVertexNormals()
 const body=new T.SphereGeometry(1,9,6)
 for(let i=0;i<12;i++){
  const bird=new T.Group(),torso=new T.Mesh(body,material)
  torso.scale.set(.066,.066,.29);bird.add(torso)
  for(const k of [-1,1]){
   const m=new T.Mesh(wing,material);m.scale.x=k;bird.add(m)
  }
  birds.push(bird);scene.add(bird)
 }
 return (pos,time,night)=>{
  birds.forEach((bird,i)=>{
   const n=i%6,sign=i<6?1:-1,a=time*.106+n*.085+sign*.12
   const x=48*Math.sin(a)+n*1.8,z=sign*(62+29*Math.cos(a)+n*3)
   bird.visible=!night
   bird.position.set(pos.x+x,pos.y+14+n*1.23+3*Math.sin(a*2+i),pos.z-z)
   bird.rotation.y=Math.atan2(-48*Math.cos(a),-sign*29*Math.sin(a))
   bird.rotation.z=.16*Math.cos(a)
   const flap=.13+.49*Math.sin(time*6+i)*Math.max(0,Math.cos(time*.86+i))
   bird.children[1].rotation.z=-flap;bird.children[2].rotation.z=flap
  })
 }
}
