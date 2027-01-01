// Rock structure for the big mountains: broken strata, snow that lies on ledges and thins on
// faces, and relief that catches the light. The painted picture still sets colour and place.
// The near ground uses the same function from about a hundred metres on, so no seam shows where the mountains begin.
// near(): sizes of stone that only show within half a kilometre.
const full=`
 float cragH=0.;
 // The broad shapes of a wall, from the smallest copies of the rock picture, without corners between their dots.
 float form(vec2 p){p=p*32.+.5;vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);return textureLod(uRock,(i+f-.5)/32.,log2(float(textureSize(uRock,0).x)/32.)).g-.41;}
 // Juniper, dwarf rhododendron and barberry on slopes too far away for real plants: one cushion in some of the squares.
 // look: the level direction away from the eye; tall: how far a cushion covers the ground behind it. Returns cover and how high up on the cushion.
 vec2 shrubs(vec2 at,float cell,float thick,vec2 look,float tall,float px,float rag){
  vec2 i=floor(at/cell),h=fract(sin(vec2(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3))))*43758.5453);
  float r=cell*(.08+.13*fract(h.x*17.3+h.y*5.1)),there=step(1.-thick,fract(h.x*7.7+h.y*3.3));
  vec2 d=at-(i+.5+(h-.5)*.5)*cell;float up=dot(d,look),side=dot(d,vec2(-look.y,look.x));
  float e=length(vec2(up>0.?up/tall:up,side))/r+rag,w=clamp(px/r,.12,1.);
  return vec2(mix(thick*.06*tall,there*(1.-smoothstep(1.-w,1.+w,e)),smoothstep(1.5,.6,px/r)),clamp(up/(r*tall),0.,1.)*there);
 }
 float cragged(inout vec3 col,vec3 P,vec3 cn,float away){
  float shown=1.-smoothstep(5200.,8500.,away);vec3 an=abs(cn);
  vec2 face=an.x>an.z?P.zy:P.xy,dfx=dFdx(face),dfy=dFdy(face);
  // Where the two side views meet, the derivatives jump; keep them sane.
  vec2 gx=dFdx(P.xz),gy=dFdy(P.xz);float cap=max(length(gx),length(gy))+max(abs(dFdx(P.y)),abs(dFdy(P.y)));
  if(length(dfx)>cap*1.5)dfx=vec2(cap,0.);if(length(dfy)>cap*1.5)dfy=vec2(0.,cap);
  // Far off, a softer reading of the picture: grain as fine as a pixel only glitters.
  float soft=1.+.7*smoothstep(260.,900.,away);dfx*=soft;dfy*=soft;gx*=soft;gy*=soft;
  float steep=smoothstep(.86,.62,cn.y);bool wall=steep>.5;
  // Buttresses stand out of a wall and gullies cut into it. They bend the beds, so that the picture never seems to repeat.
  float rib=0.;
#ifndef CRAG_LITE
  if(steep>0.){
   // From afar only the broad ones count; the narrow ones would stand there like the teeth of a comb.
   float afar=smoothstep(350.,1300.,away),mid=clamp(form(vec2(face.x/470.,face.y/2600.+.13))*15.,-.7,.6);
   rib=mix(mid*.58+(afar<1.?clamp(form(vec2(face.x/170.+.37,face.y/1150.))*13.,-.6,.6)*.42:0.),mid*.24+(afar>0.?clamp(form(vec2(face.x/1730.+face.y/5200.,face.y/3900.+.61))*15.,-.7,.6)*.62:0.),afar);rib*=steep*smoothstep(60.,170.,away);face+=vec2(rib*22.,rib*20.);}
#endif
  // Strata run level across the faces, so squeeze them upward.
  vec2 k=vec2(1.,1.7),q2=wall?face*k:P.xz,qx=wall?dfx*k:gx,qy=wall?dfy*k:gy;
#ifdef CRAG_LITE
  // Phones on Low read the rock three or four times instead of eight.
  float a=wall?textureGrad(uRock,face*k/310.,dfx*k/310.,dfy*k/310.).g:textureGrad(uRock,P.xz/310.,gx/310.,gy/310.).g;
  float b=wall?textureGrad(uRock,face*k/83.,dfx*k/83.,dfy*k/83.).g:textureGrad(uRock,P.zx/83.,gx.yx/83.,gy.yx/83.).g;
  float c=away<700.?textureGrad(uRock,q2/21.,qx/21.,qy/21.).g:.41,close=1.-smoothstep(70.,190.,away),d=.41;
  if(close>0.)d=textureGrad(uRock,q2.yx/7.3+.3,qx.yx/7.3,qy.yx/7.3).g;
#else
  float a=mix(textureGrad(uRock,P.xz/310.,gx/310.,gy/310.).g,textureGrad(uRock,face*k/310.,dfx*k/310.,dfy*k/310.).g,steep);
  float b=mix(textureGrad(uRock,P.zx/83.,gx.yx/83.,gy.yx/83.).g,textureGrad(uRock,face*k/83.,dfx*k/83.,dfy*k/83.).g,steep);
  float c=away<1500.?textureGrad(uRock,q2/21.,qx/21.,qy/21.).g:.41,close=1.-smoothstep(260.,760.,away),d=.41;
  if(close>0.)d=textureGrad(uRock,q2.yx/7.3+.3,qx.yx/7.3,qy.yx/7.3).g;
#endif
  // The picture of the rock is .41 bright on average; here it swings about nought.
#ifdef CRAG_LITE
  const float swing=3.4;
#else
  float swing=mix(2.4,2.8,smoothstep(90.,420.,away));
#endif
  vec4 v=clamp((vec4(a,b,c,mix(.41,d,close))-.41)*swing,-.5,.5);  a=v.x;b=v.y;c=v.z;d=v.w;
  // Turf and scree on gentle slopes are smoother than cliffs, and dry grass is ochre, never pink.
  // But where the winter's snow melts off a gentle slope it leaves patches with torn edges, and rubble between them.
  float torn=v.x*.35+v.y*.95+v.z*.65;
  float calm=mix(.16,1.,smoothstep(.86,.60,cn.y));b*=mix(.3,1.,calm)*(.8+a);a*=mix(.5,1.,calm);c*=calm*(.55+b+.45*close);d*=calm;
  col.g=max(col.g,mix(col.b,col.r,.60));
  float light=dot(col,vec3(.3,.45,.25)),pale=min(col.r,col.b)*mix(.35,1.,smoothstep(.66,.92,col.b/max(col.r,.01)));
  // Snow where the picture is pale and the ground can hold it; bare rock shows through on steep ribs.
  float q=smoothstep(.22,.7,pale)+.42+a*.85+b*.7+c*(.35+.3*close)+d*.3*close+(cn.y-.62)*.55;
  // Grass and earth are too dark to hold any: no white specks there.
  float edge=pale+torn*.5*smoothstep(.13,.23,pale),snow=smoothstep(.40,.58,q+torn*.5*(1.-calm))*smoothstep(.22,.31,edge);
  float rubble=(1.-calm*.5)*smoothstep(.05,.16,pale)*(v.y*.35+v.z*.8);
  // Gneiss is grey with only a little warmth; pale scree stays warmer than the cliffs.
  vec3 stone=mix(col,vec3(light)*vec3(1.03,1.,.96),mix(.32,.68,smoothstep(.12,.45,light)))*mix(1.,.55,smoothstep(.2,.7,light))*1.42*max(.3,1.+a*.85+b*.75+c*(.5+.45*close)+d*.7*close+rib*mix(.9,.6,smoothstep(350.,1300.,away))+rubble);
  vec3 white=mix(col,vec3(.80,.84,.89),mix(.6,.94,smoothstep(.62,.34,pale)))*(1.+.12*a+.14*b+.10*c+.08*d);
  // They like warm earth and turf; neither grey moraine nor walls nor snow.
  float soil=smoothstep(.46,.64,cn.y)*smoothstep(.27,.14,pale)*smoothstep(1.18,1.5,col.g/max(col.b,.01))*(1.-snow)*smoothstep(40.,120.,away)*(1.-smoothstep(2600.,4200.,away));
  vec3 leaf=col*vec3(.22,.27,.20)+vec3(.008,.019,.004);
  col=mix(col,mix(stone,white,snow),shown*.92);
  if(soil>.01){
   vec3 ray=(P-cameraPosition)/away;vec2 level=normalize(ray.xz+1e-5);float tall=min(2.3,1.+.45/max(abs(dot(ray,cn)),.1)),px=away*.0013,thick=clamp(.34+v.x*1.1+v.y*.9,.04,.8);
   vec2 big=shrubs(P.xz+vec2(7.,3.),31.,thick*.7,level,tall*.8,px,v.z*.9+v.w*.6),mid=shrubs(P.xz,12.7,thick,level,tall,px,v.w*.5);
#ifdef CRAG_LITE
   vec2 tiny=vec2(0.);
#else
   vec2 tiny=away<700.?shrubs(P.zx,4.9,thick,level.yx,tall,px,0.):vec2(thick*.1,.5);
#endif
   float cover=1.-(1.-big.x)*(1.-mid.x)*(1.-tiny.x);
   col=mix(col,leaf*(.75+.8*max(max(big.y*big.x,mid.y*mid.x),tiny.y*tiny.x)),cover*soil*.9);
  }
#ifdef CRAG_LITE
  return 0.;   // on a coarse picture the relief would only flicker
#endif
  // Nothing rises by much more than the width of a pixel, or near rock looks like crumpled foil.
  float px=away*.0014;
  float still=1.-.6*steep*smoothstep(90.,220.,away);
  return rib*min(mix(20.,34.,smoothstep(350.,1300.,away)),px*30.)*mix(1.,.72,snow)*shown+(a*min(5.5,px*2.2)+(b*min(2.6,px*1.9)+c*min(.8,px*1.4))*still+d*min(.4,px)*close)*mix(1.,1.9,steep*(1.-smoothstep(220.,620.,away)))*mix(1.,.45,snow)*shown;
 }
 vec3 cragRelief(vec3 normal,vec3 view,float h){
#ifdef CRAG_LITE
  return normal;
#endif
  vec3 px=dFdx(view),py=dFdy(view),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
  vec3 grad=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);
  return normalize(abs(det)*normal+grad*.85);
 }
`
export const cragged=lite=>(lite?'#define CRAG_LITE\n':'')+full
export function crags(s,lite=false){
 s.vertexShader='varying vec3 vCrag;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCrag=(modelMatrix*vec4(position,1.)).xyz;')
 s.fragmentShader='varying vec3 vCrag;float cliffK=0.;\n'+s.fragmentShader
  .replace('void main() {',cragged(lite)+'void main() {')
  .replace('#include <color_fragment>',`#include <color_fragment>
  // The picture is taken from above, so on a cliff one dot of it runs down the whole wall. There only its broad colour counts.
  vec3 cliffN=normalize(cross(dFdx(vCrag),dFdy(vCrag)));cliffN*=cliffN.y<0.?-1.:1.;cliffK=smoothstep(.74,.42,cliffN.y);
  if(cliffK>0.){vec3 broad=textureLod(map,vMapUv,5.).rgb*.6+textureLod(map,vMapUv,3.6).rgb*.4;
   // Water has drawn dark and rusty stripes down the wall, some broad, some narrow, and the beds of the rock differ in tone.
   vec2 wall_=vec2(abs(cliffN.x)>abs(cliffN.z)?vCrag.z:vCrag.x,vCrag.y);float gone_=1.-smoothstep(900.,2600.,length(vCrag-cameraPosition));
   float run_=texture2D(uRock,vec2(wall_.x/150.+wall_.y*.0004,wall_.y/2600.)).g-.41,thin_=texture2D(uRock,vec2(wall_.x/47.,wall_.y/900.+.4)).g-.41;
   // Only here and there, where water comes over the edge.
   float wet_=smoothstep(.36,.52,texture2D(uRock,vec2(wall_.x/1300.+.2,wall_.y/2100.)).g);broad*=1.+gone_*clamp(run_*(.9+1.7*wet_)+thin_*1.5*wet_,-.5,.3);broad=mix(broad,broad*vec3(1.14,.97,.82),gone_*smoothstep(.0,.16,run_));
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuse*broad,cliffK);}
  cragH=cragged(diffuseColor.rgb,vCrag,normalize(mix(texture2D(normalMap,vNormalMapUv).xyz*2.-1.,cliffN,cliffK*.8)),length(vCrag-cameraPosition));`)
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n if(cliffK>0.)normal=normalize(mix(normal,normalize((viewMatrix*vec4(normalize(textureLod(normalMap,vNormalMapUv,4.).xyz*2.-1.),0.)).xyz),cliffK*.85));\n normal=cragRelief(normal,vViewPosition,cragH);')
}
