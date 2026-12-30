import * as T from 'three'

// Cross sections traced in the 1344 x 756 turnaround. 205 pixels per metre.
const unit=1/205
export function buildHorse(){
 const parts=[]
 // Each row gives station, upper/lower silhouette and half breadth.
 function loft(name,rows,axis='vertical',offset=0,paint='coat'){
  const pos=[],uv=[],indices=[],N=32
  const curve=new T.CatmullRomCurve3(rows.map(([s,a,b])=>new T.Vector3(s,a,b)))
  const widths=new T.CatmullRomCurve3(rows.map((r,i)=>new T.Vector3(i,r[3],0)))
  const count=3*(rows.length-1)
  for(let j=0;j<=count;j++){
   const t=j/count,{x:s,y:a,z:b}=curve.getPoint(t),w=widths.getPoint(t).y
   for(let i=0;i<=N;i++){
    const angle=i*2*Math.PI/N,c=Math.cos(angle),side=Math.sin(angle)
    const h=(a+b+(b-a)*c)/2
    let x=offset+side*w,y=axis==='vertical'?s:h,z=axis==='vertical'?h:s
    if(name.startsWith('ear'))x+=Math.sign(offset)*(230-y)*.24
    pos.push(x*unit,(613-y)*unit,(z-475)*unit)
    let u=z,v=y
    // Inset samples from the silhouette to avoid the grey studio background.
    if(axis==='vertical')u=(a+b)/2+(b-a)*c*.39
    else v=(a+b)/2+(b-a)*c*.44
    if(name==='barrel')u=Math.min(z,627)
    if(name.startsWith('leg')&&y>485){u=T.MathUtils.clamp(u,(a+b)/2-4,(a+b)/2+4)}
    if(name.startsWith('leg')&&y<435)v=Math.max(347,v)
    if(name.startsWith('ear')){u=108+side*4;v=206+(y-200)*.54}
    if(name==='tail'){u=651+side*4;v=382+t*102}
    uv.push(u/1344,v/756)
    if(j&&i){
     const k=j*(N+1)+i,l=k-N-1
     if(axis==='vertical')indices.push(l-1,l,k,k,l-1+N+1,l-1)
     else indices.push(l-1,k,l,l-1,k-1,k)
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices)
  // Choose exterior winding from the positive lateral side.
  geo.computeVertexNormals()
  if(geo.attributes.normal.getX(Math.floor(count/2)*(N+1)+8)<0){
   for(let i=0;i<indices.length;i+=3)[indices[i],indices[i+1]]=[indices[i+1],indices[i]]
  }
  const end=count*(N+1)
  for(let i=1;i<N-1;i++){
   const cap=[0,i,i+1,end,end+i+1,end+i]
   if(indices[0]===0&&indices[1]===1)cap.reverse()
   indices.push(...cap)
  }
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const n=geo.attributes.normal
  for(let j=0;j<=count;j++){
   const k=j*(N+1),v=new T.Vector3().fromBufferAttribute(n,k).add(new T.Vector3().fromBufferAttribute(n,k+N)).normalize()
   n.setXYZ(k,v.x,v.y,v.z);n.setXYZ(k+N,v.x,v.y,v.z)
  }
  // Split UV islands at photo boundaries so interpolated samples never
  // cross the blank studio backdrop between views.
  if(name==='barrel'||name==='face'){
   const split=geo.toNonIndexed(),p=split.attributes.position,map=split.attributes.uv
   for(let i=0;i<p.count;i+=3){
    const z=p.getZ(i)/unit+475,y=613-p.getY(i)/unit
    const rear=name==='barrel'&&z>=614
    const front=name==='face'&&z>251&&z<292&&y<251
    if(!rear&&!front)continue
    for(let j=i;j<i+3;j++){
     const u=rear?767+p.getX(j)/unit*.76:129+p.getX(j)/unit*.75
     const v=rear?316+(613-p.getY(j)/unit-316)*.78:226+(292-p.getZ(j)/unit-475)*1.24
     map.setXY(j,u/1344,v/756)
    }
   }
   split.setIndex(Array.from({length:p.count},(_,i)=>i))
   parts.push({name,geo:split,paint})
  }else parts.push({name,geo,paint})
 }
 loft('barrel',[[345,367,390,9],[351,337,410,32],[368,313,430,48],[394,295,441,58],[418,291,443,57],[451,307,444,60],[482,311,443,63],[516,306,435,60],[551,300,415,53],[574,297,408,56],[603,304,415,63],[625,315,422,54],[641,335,411,37],[646,359,390,14]],'long')
 loft('neck',[[226,280,297,9],[236,272,322,24],[254,270,352,31],[279,286,392,39],[305,309,432,47],[338,326,426,50],[372,345,412,47],[400,365,401,24]])
 loft('face',[[223,315,327,5],[229,300,335,13],[239,283,337,16],[253,258,323,18],[267,233,315,21],[281,224,307,26],[296,231,304,26],[308,248,299,19],[314,265,288,10]],'long')
 loft('mane',[[278,220,237,5],[304,225,253,10],[337,242,270,11],[382,270,294,9],[409,284,298,6],[431,292,296,2]],'long',0,'hair')
 loft('tail',[[320,617,629,7],[339,622,649,15],[374,631,659,21],[423,633,661,22],[480,637,664,24],[522,642,661,19],[538,650,656,7]])
 for(const k of [-1,1]){
  loft('ear'+k,[[201,261,262,1],[212,261,273,6],[226,266,285,8],[239,274,287,5]],'vertical',16*k)
  loft('legFore'+k,[[339,386,408,11],[366,363,426,24],[400,359,426,28],[430,373,418,20],[467,381,405,13],[498,383,403,10],[516,384,402,11],[534,386,400,7],[561,386,400,7],[576,383,403,10],[591,376,394,8],[599,371,390,10],[610,363,390,14],[613,364,389,13]],'vertical',31*k)
  loft('legRear'+k,[[327,576,603,11],[356,549,635,26],[392,553,642,32],[426,580,633,23],[458,609,633,15],[489,624,645,11],[503,629,648,11],[521,631,646,8],[564,632,646,7],[577,628,648,10],[592,621,639,9],[599,618,638,10],[611,611,640,14],[613,613,639,13]],'vertical',32*k)
 }
 return parts
}
