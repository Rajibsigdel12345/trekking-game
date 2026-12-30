import mapped from './data/sites.json' with {type:'json'}
import {matrix} from './kit-models.js'
export function heritage(ground,objects,put){
 const {x,s}=mapped.sites[5375601203]
 objects.push({x,s,r:1.8})
 put('chorten',matrix(x,ground(x,s)-.05,s,Math.PI/2),900)
}
