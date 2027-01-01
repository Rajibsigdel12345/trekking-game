// The models one trek uses, read from its description, so that the others are not loaded.
const everywhere=['boulder_a','boulder_b','boulder_c','boulder_big','boulder_alpine','edge_a','edge_b','grass_tuft','tussock','shrub','fern_a','fern_b']
// What trek-models.js builds its own things from, and what grows with a kind of tree.
const parts={gate:['chorten'],great_chorten:['chorten'],monastery:['gumba'],field_wall:['dry_wall'],low_wall:['dry_wall'],mani_long:['dry_wall'],mani_short:['dry_wall']}
const trees={bamboo:['bamboo'],fir:['fir_a','far_fir'],birch:['birch_a','birch_b','far_rhodo'],pine:['pine_a','pine_b','far_pine'],rhodo:['rhodo_a','rhodo_b','far_rhodo']}
export function needs(T,names){
 const known=new Set(names),found=new Set(everywhere),seen=new Set()
 const add=n=>{if(known.has(n))found.add(n);for(const p of parts[n]??[])found.add(p)}
 // Every name that stands anywhere in the lists of the trek.
 const look=q=>{
  if(typeof q==='string')add(q)
  else if(q&&typeof q==='object'&&!seen.has(q)&&!ArrayBuffer.isView(q)){seen.add(q);if(Array.isArray(q)&&typeof q[0]==='number'&&q.length>40)return;for(const v of Object.values(q))look(v)}
 }
 look(T)
 // Trees are chosen by a function of the place.
 for(let t=T.T_MIN??-200;t<(T.T_MAX??2400);t+=8)for(const luck of [.02,.35,.65,.98]){
  const all=[],one=T.kinds(t,list=>{all.push(...list);return list[0]},()=>luck)
  for(const k of [one,...all])for(const n of trees[k]??[])found.add(n)
 }
 for(let t=T.T_MIN??-200;t<(T.T_MAX??2400);t+=2)if(T.walls(t)){found.add('dry_wall');found.add('marigold');break}
 if(T.boulders){found.add('boulder_pale_a');found.add('boulder_pale_b')}
 if(T.wires||T.wires2)found.add('power_pole')
 if(T.town)found.add('lodge_blue')
 return names.filter(n=>found.has(n))
}
