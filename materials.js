import * as T from 'three'

// Fallen snow, shared by the ground, stone, roofs and plants. lying is what fell, 0 to 1; snowfall is
// how much of it shows at the trekker's height; falling is how hard it snows at this moment.
export const snowfall={value:0},lying={value:0},falling={value:0}
// The first flakes stay in patches; then the patches close. Needs the uniform snowfall.
export const settled=`float layHash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float layNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(layHash(i),layHash(i+vec2(1.,0.)),f.x),mix(layHash(i+vec2(0.,1.)),layHash(i+vec2(1.,1.)),f.x),f.y);}
  // Even after a long fall wind keeps some spots thin, where grass and stones look through.
  float laidSnow(vec2 p){if(snowfall<.004)return 0.;float n=layNoise(p*.7)*.5+layNoise(p*3.1)*.3+layNoise(p*13.)*.2,thin=layNoise(p*.19+40.)*.45+n*.55;return smoothstep(n*.62,n*.62+.34,snowfall)*(1.-.8*smoothstep(.56,.74,thin));}
  // Colour of the snow by place: blown clean and pale, shaded blue in the hollows, and brown slush where people walk.
  float trodden=0.;
  vec3 snowTone(vec2 p){
   float big=layNoise(p*.031),mid=layNoise(p*.21+9.),lump=layNoise(p*1.5+3.),churn=layNoise(p*4.3)*.55+layNoise(p*15.)*.45;
   vec3 clean=mix(vec3(.35,.415,.51),vec3(.655,.665,.675),clamp(.5+(big-.5)*.75+(mid-.5)*.6+(lump-.5)*.3,0.,1.));
   return mix(clean,mix(vec3(.16,.135,.11),vec3(.50,.505,.52),smoothstep(.22,.66,churn+.12*lump)),trodden*.85);}`
// Rain soaks the ground quickly and dries off slowly. raining drives the ripples in puddles.
export const wetness={value:0},raining={value:0},moment={value:0}
// How far lamps are lit, 0 by day and 1 at night.
export const lamps={value:0}
// Walkers and dogs that push plants aside: x, height, z, reach.
export const walkers={value:[0,1,2].map(()=>new T.Vector4(0,-1e4,0,0))}
export function updateSnow(weather,dt,temp=-6){
 const rain=weather===5?1:weather===4?.75:0
 raining.value+=(rain-raining.value)*(1-Math.exp(-dt*.9))
 wetness.value+=((rain?1:0)-wetness.value)*(1-Math.exp(-dt*(rain?.35:.03)))
 if(wetness.value<.004&&!rain)wetness.value=0
 moment.value=(moment.value+dt)%3600
 // Snow gathers while it falls.
 const now=weather===7?1:weather===6?.6:0
 falling.value+=(now-falling.value)*(1-Math.exp(-dt*1.2))
 // Under a clear sky it goes as quickly as it came: the sun melts it in a quarter of a minute, rain and wind take a little
 // longer. Under cloud and in fog it stays, and shrinks slowly.
 const thaw=now?0:weather===0?.065:rain?.05:weather===3?.03:.0002+Math.max(0,temp-4)*.0003
 // Where snow melts the ground stays wet for a while.
 if(!now&&lying.value>.02&&thaw>.02)wetness.value=Math.max(wetness.value,Math.min(.75,wetness.value+dt*.12))
 lying.value=Math.min(1,Math.max(0,lying.value+dt*((now?now*.075:0)-thaw)))
 // Wherever the player lets it snow, it settles.
 snowfall.value+=(lying.value-snowfall.value)*(1-Math.exp(-dt*1.5))
}
