// Rock structure for the big mountains: broken strata, snow that lies on ledges and thins on
// faces, and relief that catches the light. The painted picture still sets colour and place.
export function crags(s){
 s.vertexShader='varying vec3 vCrag;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCrag=(modelMatrix*vec4(position,1.)).xyz;')
 s.fragmentShader='varying vec3 vCrag;float cragH=0.;\n'+s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
  {
   float away=length(vCrag-cameraPosition),shown=1.-smoothstep(5200.,8500.,away);
   vec3 cn=normalize(texture2D(normalMap,vNormalMapUv).xyz*2.-1.),an=abs(cn);
   vec2 face=an.x>an.z?vCrag.zy:vCrag.xy,dfx=dFdx(face),dfy=dFdy(face);
   // Where the two side views meet, the derivatives jump; keep them sane.
   vec2 gx=dFdx(vCrag.xz),gy=dFdy(vCrag.xz);float cap=max(length(gx),length(gy))+max(abs(dFdx(vCrag.y)),abs(dFdy(vCrag.y)));
   if(length(dfx)>cap*1.5)dfx=vec2(cap,0.);if(length(dfy)>cap*1.5)dfy=vec2(0.,cap);
   float steep=smoothstep(.86,.62,cn.y);
   // Strata run level across the faces, so squeeze them upward.
   vec2 k=vec2(1.,1.7);
   float a=mix(texture(uRock,vCrag.xz/310.).g,textureGrad(uRock,face*k/310.,dfx*k/310.,dfy*k/310.).g,steep);
   float b=mix(texture(uRock,vCrag.zx/83.).g,textureGrad(uRock,face*k/83.,dfx*k/83.,dfy*k/83.).g,steep);
   float c=away<1500.?textureGrad(uRock,(steep>.5?face*k:vCrag.xz)/21.,(steep>.5?dfx*k:gx)/21.,(steep>.5?dfy*k:gy)/21.).g:.14;
   a=clamp(a*3.4,0.,1.);b=clamp(b*3.4,0.,1.);c=clamp(c*3.4,0.,1.);
   vec3 col=diffuseColor.rgb;float light=dot(col,vec3(.3,.45,.25)),pale=min(col.r,col.b)*mix(.35,1.,smoothstep(.66,.92,col.b/max(col.r,.01)));
   // Snow where the picture is pale and the ground can hold it; bare rock shows through on steep ribs.
   float q=smoothstep(.22,.7,pale)+(a-.5)*.75+(b-.5)*.55+(c-.5)*.25+(cn.y-.62)*.55;
   float snow=smoothstep(.40,.58,q)*smoothstep(.12,.3,pale);
   // Gneiss is grey with only a little warmth; pale scree stays warmer than the cliffs.
   vec3 stone=mix(col,vec3(light)*vec3(1.03,1.,.96),mix(.32,.68,smoothstep(.12,.45,light)))*mix(1.,.55,smoothstep(.2,.7,light))*(.5+.45*a+.4*b+.25*c);
   vec3 white=mix(col,vec3(.80,.84,.89),.6)*(.88+.1*b+.06*c);
   diffuseColor.rgb=mix(col,mix(stone,white,snow),shown*.92);
   cragH=(a*17.+b*5.2+c*1.1)*mix(1.,.3,snow)*shown;
  }`)
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {
   vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
   vec3 grad=sign(det)*(dFdx(cragH)*r1+dFdy(cragH)*r2);
   normal=normalize(abs(det)*normal+grad*.85);
  }`)
}
