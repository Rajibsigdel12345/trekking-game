import mapped from './data/sites.json' with {type:'json'}
import {Vector3} from 'three'
import {matrix} from './kit-models.js'
export function heritage(ground,objects,put,flags,box){
 const {x,s}=mapped.sites[5375601203]
 objects.push({x,s,r:1.8})
 put('chorten',matrix(x,ground(x,s)-.05,s,Math.PI/2),900)
 // Flags fan out from the spire, as at the kit's Base Camp.
 for(const a of [.3,1.55,2.8,4.1,5.3]){
  const u=x+8*Math.cos(a),v=s+8*Math.sin(a),y=ground(u,v)
  box('timber',u,y+1,v,.08,2.6,.08)
  flags.strand(new Vector3(x,ground(x,s)+4.1,-s),new Vector3(u,y+2.2,-v),.6)
 }
}
