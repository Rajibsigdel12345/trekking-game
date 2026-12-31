// Adds mapped streams, waterfalls and ponds beside the route, and the places where water crosses the path, to data/valley.json (metres / 8).
// Usage: node trail-features.mjs osm.json, with an Overpass "out geom" export that includes
// nwr[natural~"^(waterfall|water)$"];nwr[waterway]; for the box in REGION.md.
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const file='data/valley.json',valley=JSON.parse(readFileSync(file)),{origin:[lat,lon],track}=JSON.parse(readFileSync('data/annapurna.json'))
const {elements}=JSON.parse(readFileSync(process.argv[2]))
const xy=p=>[(p.lon-lon)*97900,(p.lat-lat)*110830]
const away=([x,s])=>Math.min(...track.map(t=>Math.hypot(t[1]-x,t[2]-s)))
const round=v=>+(v/8).toFixed(2)
const falls=[],ponds=[]
for(const e of elements){
 const t=e.tags??{},points=(e.geometry??(e.lat?[e]:[])).map(xy)
 if(!points.length)continue
 const c=[0,1].map(k=>points.reduce((n,p)=>n+p[k],0)/points.length)
 if((t.waterway==='waterfall'||t.natural==='waterfall')&&away(c)<600)falls.push(c.map(round))
 if(t.natural==='water'&&points.length>3&&away(c)<120)ponds.push([...c,Math.max(...points.map(p=>Math.hypot(p[0]-c[0],p[1]-c[1])))].map(round))
}
assert.ok(falls.length>10,'export has no waterfalls')

// Streams in game units from here on, so that they meet the path the player walks.
const {nearest,terrain,point,scale}=await import('./geography.js')
const k=8/scale,game=l=>l.map(([x,s])=>[x*k,s*k])
const gap=(x,s,line)=>{let m=Infinity;for(let i=1;i<line.length;i++){const [a,b]=line[i-1],u=line[i][0]-a,v=line[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(s-b)*v)/(u*u+v*v||1)));m=Math.min(m,Math.hypot(x-a-t*u,s-b-t*v))}return m}
const rivers=valley.rivers.map(game),streams=[]
const downhill=(x,s)=>{const a=terrain(x-2,s)-terrain(x+2,s),b=terrain(x,s-2)-terrain(x,s+2),l=Math.hypot(a,b)||1;return [a/l,b/l]}
// Mapped streams often stop short. Follow the slope, drawn towards the river, until the water gets there.
function toRiver(line,others){
 const goals=others.flat()
 for(let i=0;i<400;i++){
  const [x,s]=line.at(-1)
  if(others.some(l=>gap(x,s,l)<1.5))break
  const g=goals.reduce((m,p)=>Math.hypot(p[0]-x,p[1]-s)<Math.hypot(m[0]-x,m[1]-s)?p:m),l=Math.hypot(g[0]-x,g[1]-s)
  if(l<3){line.push(g);break}
  const [a,b]=downhill(x,s),pull=.5+i/100,u=a+pull*(g[0]-x)/l,v=b+pull*(g[1]-s)/l,n=Math.hypot(u,v)||1
  line.push([x+2*u/n,s+2*v/n])
 }
 return line
}
const mappedStreams=elements.filter(e=>e.geometry&&['stream','river'].includes(e.tags?.waterway)).map(e=>e.geometry.map(xy).map(([x,s])=>[x/scale,s/scale]))
 .filter(l=>Math.min(...l.map(p=>nearest(...p).distance))<30&&l.filter(p=>rivers.some(r=>gap(...p,r)<2)).length<l.length/2)
 .sort((a,b)=>b.length-a.length)
for(const line of mappedStreams){
 if(terrain(...line.at(-1))>terrain(...line[0])+20)line.reverse()
 streams.push([line.length>80?1:.55,toRiver(line,[...rivers,...streams.map(t=>t[1])])])
}
// A waterfall beside the path without a mapped stream gets one. The others belong to their stream.
const lone=[]
for(const [x,s] of game(falls)){
 const lines=[...rivers,...streams.map(t=>t[1])]
 if(streams.some(t=>gap(x,s,t[1])<6))continue
 if(!(nearest(x,s).distance<45)){lone.push([x/k,s/k].map(v=>+v.toFixed(2)));continue}
 const line=[[x,s]]
 for(let i=0;i<10;i++){const [a,b]=line[0],[u,v]=downhill(a,b);line.unshift([a-2*u,b-2*v])}
 streams.push([.55,toRiver(line,lines)])
}
// Suspension bridges are longer than any deck made here (68 m), so a second run still tells them apart.
const hung=valley.bridges.filter(([a,b])=>b-a>70),old=(valley.crossings??valley.bridges).filter(([a,b])=>b-a<=70),bridges=[...hung],fords=[]
const dense=l=>l.flatMap((p,i)=>{if(!i)return [p];const [a,b]=l[i-1],n=Math.ceil(Math.hypot(p[0]-a,p[1]-b)/2)||1;return Array.from({length:n},(_,j)=>[a+(p[0]-a)*(j+1)/n,b+(p[1]-b)*(j+1)/n])})
for(const t of streams)t[1]=dense(t[1])
// Turn the water to cross the path square, as it does where people put a bridge.
for(const t of streams)for(let at=-3880,last=-1e9;at<20900;at+=2){
 const p=point(at),near=u=>gap(point(u).x,point(u).s,t[1])
 if(at-last<24||near(at)>.6||near(at)>near(at+2)||hung.some(([c,d])=>at>c-10&&at<d+10))continue
 last=at
 const q=point(at-6),r=point(at+6),l=Math.hypot(r.x-q.x,r.s-q.s),n=[(r.s-q.s)/l,-(r.x-q.x)/l]
 const out=t[1].map(([x,s])=>Math.hypot(x-p.x,s-p.s)>7),i=out.indexOf(false),j=out.lastIndexOf(false)+1
 const before=t[1][i-1]??t[1][0],after=t[1][j]??t[1].at(-1),side=v=>(v[0]-p.x)*n[0]+(v[1]-p.s)*n[1]
 if(i<0)continue
 const sign=side(after)>side(before)?1:-1
 t[1]=[...t[1].slice(0,i),...[-4.5,-2,2,4.5].map(k=>[p.x+n[0]*k*sign,p.s+n[1]*k*sign]),...t[1].slice(j)]
}
// Where the bed cuts the path: a mapped bridge, else stepping stones. Both reach from bank to bank.
const reach=w=>w+1.9
for(const [w,line] of streams){
 let from=null
 const close=(a,b)=>{
  const mid=(a+b)/2
  if(hung.some(([c,d])=>mid>c-10&&mid<d+10)||[...bridges,...fords].some(([c,d])=>a<=d&&b>=c))return
  if(b-a>64){a=mid-32;b=mid+32}
  ;(old.some(([c,d])=>c<b+12&&d>a-12)?bridges:fords).push([Math.round(a)-2,Math.round(b)+2])
 }
 let least=Infinity
 for(let at=-3880;at<20900;at+=2){
  const p=point(at),d=gap(p.x,p.s,line)
  if(d<reach(w)){from??=at;least=Math.min(least,d)}
  else if(from!=null){if(least<.6)close(from,at);from=null;least=Infinity}
 }
}
for(const b of old)if(!bridges.some(([c,d])=>c<b[1]+12&&d>b[0]-12))console.log('bridge without water',b)
// Side streams start 70 units above the path at most; more ground than that is not worth its triangles.
const path=Array.from({length:3100},(_,i)=>point(-3888+i*8))
for(const t of streams)if(t[0]<1){const i=t[1].findIndex(([x,s])=>path.some(p=>Math.hypot(p.x-x,p.s-s)<70));if(i>0)t[1]=t[1].slice(i)}
const thin=l=>l.reduce((o,p,i)=>{if(i&&i<l.length-1&&gap(...p,[o.at(-1),l[i+1]])<.04)return o;o.push(p);return o},[]).map(p=>p.map(v=>+(v/k).toFixed(2)))
writeFileSync(file,JSON.stringify({...valley,falls:lone,ponds,crossings:old,bridges,fords,streams:streams.map(([w,l])=>[w,thin(l)])}))
console.log(streams.length,'streams',lone.length,'far falls',ponds)
console.log('bridges',JSON.stringify(bridges),'fords',JSON.stringify(fords))
