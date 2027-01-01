// The kit plants its woods as models that switch to pictures at once, forty metres at a time. This takes the
// same trees and shrubs, in the same places, and hands them to grove.js, where they change over gently.
import {Group,Matrix4,Color,InstancedMesh} from 'three'
import {fading,always,never,leafReach,library} from './kit-models.js'
import {grove,thicket} from './grove.js'
import {fbm} from './kit/util.js'

const at=(mesh,i)=>{const m=new Matrix4();mesh.getMatrixAt(i,m);return m},gone=m=>Math.abs(m.elements[0])+Math.abs(m.elements[2])<1e-6
const tufts={value:15.5}
// In autumn barberry, cotoneaster and dwarf birch turn red and orange above the woods, in patches between the green ones.
const turned=[[1.35,.36,.42],[1.45,.50,.36],[1.75,.80,.36],[1.6,1.12,.5]],pick=(x,s,k)=>{const v=Math.sin(x*k+s*78.233)*43758.5453;return v-Math.floor(v)}
function autumnal(m,colour,much){
 const x=m.elements[12],s=-m.elements[14],patch=fbm(x*.045+7,s*.045-3,3),a=pick(x,s,12.9898)
 if(a>much*(.62+1.1*patch))return colour
 const b=pick(x,s,39.425),c=turned[Math.min(3,Math.max(0,Math.floor((.5+1.2*fbm(x*.021-9,s*.021+5,2)+(b-.5)*.9)*4)))],v=.72+.5*pick(x,s,27.17)
 return new Color(c[0]*v,c[1]*v,c[2]*v)
}
export function kitPlants(scene,world,fine=true,autumn){
 const list=[],wild=[],pictures=[],shrubs=[],reach={value:46},looks={}
 for(const c of world.chunks){
  for(const g of c.trees.children)for(let i=0;i<g.children[0]?.count;i++){
   const matrix=at(g.children[0],i),name=g.name,kind=name.split('_')[0];if(gone(matrix))continue
   const far=kind==='bamboo'?null:'far_'+kind
   list.push({x:matrix.elements[12],s:-matrix.elements[14],name,far:library[far]?far:null,leaves:library['leaves_'+name]?'leaves_'+name:null,matrix})
  }
  for(const g of c.G.children)if(/^far_/.test(g.name)){
   for(let i=0;i<g.children[0]?.count;i++){
    const matrix=at(g.children[0],i),kind=g.name.slice(4),name=kind==='fir'?'fir_a':kind+(i&1?'_a':'_b')
    if(library[name]&&!gone(matrix))wild.push({x:matrix.elements[12],s:-matrix.elements[14],name,far:null,wild:true,leaves:library['leaves_'+name]?'leaves_'+name:null,matrix})
   }
   pictures.push(...g.children)
  }
  // The kit's own copies go; it only ever shows and hides these two groups.
  for(const k of ['trees','farT']){c[k].traverse(o=>o.isInstancedMesh&&o.dispose());c.G.remove(c[k]);c[k]=new Group()}
  for(const g of c.mid.children)if(g.name==='shrub'){
   const first=g.children[0],own=[]
   for(let i=0;i<first?.count;i++){const m=at(first,i);if(!gone(m))own.push([m,first.instanceColor?new Color().fromBufferAttribute(first.instanceColor,i):undefined])}
   if(autumn){let i=-1;for(const q of own){while(gone(at(first,++i)));const much=autumn(-q[0].elements[14]);if(much>.01)q[1]=autumnal(q[0],q[1],much);for(const o of g.children)o.setColorAt(i,q[1]??new Color(1,1,1))}}
   shrubs.push({t:c.t,own})
   for(const o of g.children)o.material=looks[g.name+o.material.name]??=fading(o.material,leafReach,always)
  }
  // Ferns and grass thin out with distance instead of ending at a line.
  for(const g of [...c.near.children])if(/fern|grass|tussock/.test(g.name)){
   const blades=fine&&library[g.name+'_blades']?.[0]
   if(blades&&g.children[0]?.count){
    // Close by, tussocks and grass are made of single blades instead of crossed pictures.
    const from=g.children[0],m=new InstancedMesh(blades.geometry,blades.material,from.count);m.name=g.name+'_blades';m.instanceMatrix.copy(from.instanceMatrix);if(from.instanceColor)m.instanceColor=from.instanceColor.clone()
    m.receiveShadow=true;m.computeBoundingSphere();c.near.add(m)
   }
   for(const o of g.children)o.material=looks[o.material.name]??=fading(o.material,blades?tufts:never,reach)
  }
 }
 const trees=grove(scene,list,wild,pictures);let here=0
 const bushes=thicket(scene,far=>shrubs.filter(c=>Math.abs(c.t-here)<20+far).flatMap(c=>c.own))
 return (x,s,resolution,near)=>{reach.value=near;here=s;trees(x,s,resolution);bushes(x,s)}
}
