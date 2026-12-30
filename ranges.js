import * as T from 'three'

// Sector boundaries share the same periodic height function. The lower slopes
// fold into spurs beneath the snowline, with finer creases along each spur.
export function ranges(group){
 const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.92})
 const rock=new T.Color(0x596374),snow=new T.Color(0xeaf1ff),pine=new T.Color(0x294538)
 for(let band=0;band<3;band++){
  const columns=[88,74,60][band],rows=[54,40,32][band]
  const spread=[395,625,910][band],frequency=[12,19,29][band]
  for(let sector=0;sector<16;sector++){
   const v=[],ix=[],c=[]
   for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const a=(sector+i/columns)*Math.PI/8,t=j/rows
    const b=a+.68*band+.046*Math.sin(4*a+band)+.008*Math.sin(13*a+band)
    const phase=b*frequency+.9*Math.sin(a*9+band)
    const summit=(1-Math.abs(Math.sin(phase*.5)))**.77
    const folds=Math.abs(Math.sin(phase*2+t*3+Math.sin(a*42+t*4)))
    const groove=Math.abs(Math.sin(phase*4+t*9+Math.sin(a*80-t*6)*2))
    const noise=Math.sin(a*327+7*t)*Math.cos(51*t+a*137)+.48*Math.sin(a*516+24*t)
    const peak=.176+.12*summit+.05*Math.cos(a*7+band)+band*.035
    const valley=band===0?.56+.44*Math.abs(Math.sin(a)):1
    const h=spread*((peak*(1-t)-.11*t)*valley-.018*folds-.008*groove+.004*noise)
    const r=spread*(1-.48*t+.07*Math.cos(phase)+.017*Math.sin(a*37+3*t)+.003*noise)
    v.push(Math.sin(a)*r,h,-Math.cos(a)*r)
    const cover=T.MathUtils.smoothstep(h/spread+.025*noise+.025*folds,.176,.244)
    const tint=rock.clone().lerp(pine,1-T.MathUtils.smoothstep(h/spread,.02,.16))
    tint.lerp(snow,cover).multiplyScalar(.94-.27*groove+.08*noise)
    c.push(...tint.toArray())
    const k=j*(columns+1)+i
    if(i&&j)ix.push(k-columns-2,k-1,k,k-columns-2,k,k-columns-1)
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
   geo.setAttribute('color',new T.Float32BufferAttribute(c,3))
   geo.setIndex(ix);geo.computeVertexNormals();geo.computeBoundingSphere()
   // Simplify distant bands by sampling every second row/column on low presets.
   const coarse=[]
   for(let j=2;j<=rows;j+=2)for(let i=2;i<=columns;i+=2){
    const k=j*(columns+1)+i,l=k-2*(columns+1)
    coarse.push(l-2,k-2,k,l-2,k,l)
   }
   const high=geo.index,low=new T.Uint16BufferAttribute(coarse,1)
   const mesh=new T.Mesh(geo,mat)
   mesh.userData.detail=enabled=>geo.setIndex(enabled?high:low)
   group.add(mesh)
  }
 }
}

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
   bird.position.set(pos.x*.25+x,pos.y+14+n*1.23+3*Math.sin(a*2+i),pos.z-z)
   bird.rotation.y=Math.atan2(-48*Math.cos(a),-sign*29*Math.sin(a))
   bird.rotation.z=.16*Math.cos(a)
   const flap=.13+.49*Math.sin(time*6+i)*Math.max(0,Math.cos(time*.86+i))
   bird.children[1].rotation.z=-flap;bird.children[2].rotation.z=flap
  })
 }
}
