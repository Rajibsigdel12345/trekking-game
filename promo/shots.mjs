// The shots of the trailer. code runs inside the game (see build-trailer.mjs) and gives back the camera, as a function
// of the share of the shot (0 to 1) and its seconds; keys are held down, act runs before every step.
// P(metres along, metres to the side, metres above ground) is a place on the trek, by(x,y,z) one beside the trekker.
const flight=(points,looks,fov=50,extra='')=>`const way=line(${points.map(p=>`P(${p})`)}),to=line(${looks.map(p=>`P(${p})`)});${extra};return {cam:k=>look(way.getPoint(k),to.getPoint(k),${fov})}`
// The same with heights over the path instead of over the ground below.
const above=(points,looks,fov=50)=>`const up=(at,d,y)=>{const v=P(at,d,0),a=spot(at);v.y=floor(a.x,a.s)+y;return v},way=line(${points.map(p=>`up(${p})`)}),to=line(${looks.map(p=>`up(${p})`)});return {cam:k=>look(way.getPoint(k),to.getPoint(k),${fov})}`
export const shots=[
 // The hook: over the ridge, out above a sea of cloud.
 {id:'clouds',trail:'mardi',sec:3.2,code:'go(980);sky(0,8.4);'+flight([[690,-52,84],[760,-36,66],[840,-20,56]],[[1010,0,30],[1100,0,44]],62)},
 {id:'dawn',trail:'mardi',sec:3.2,code:`go(1440);sky(0,17.2);const way=line(P(1470,-3,7),P(1458,-1.2,4),P(1448,-0.6,2.2)),to=line(P(1340,0,4),P(1340,0,8));return {alone:true,near:true,keys:{KeyW:true},cam:k=>look(way.getPoint(k),to.getPoint(k),60)}`},
 {id:'summit',trail:'mardi',sec:2.6,code:`go(1466);sky(0,17.2);return {near:true,keys:{KeyW:true},cam:k=>look(by(2.6-1.6*k,.7+.9*k,-3.6-1.4*k),by(-.2,1.35,0),44)}`},
 {id:'ridge',trail:'mardi',sec:2.6,code:`go(1330);sky(0,9);assist=true;return {near:true,keys:{KeyW:true},cam:k=>look(by(3.2-7*k,2.2+5.5*k,6.4+5*k),by(0,1.2+1.5*k,-9),58)}`},
 {id:'fall',trail:'phoksundo',sec:3,code:'go(840);sky(0,9);'+flight([[852,12,34],[830,2,26],[806,-8,20]],[[752,-70,4],[748,-76,16]],62)},
 {id:'lake',trail:'phoksundo',sec:3,code:'go(1230);sky(0,8.2);'+flight([[1330,46,30],[1260,40,13],[1180,30,9]],[[1100,70,0],[1000,50,4]],60)},
 {id:'cliff',trail:'phoksundo',sec:2.6,code:`go(1120);sky(0,9);assist=true;return {near:true,keys:{KeyW:true},cam:k=>look(by(5+2*k,3.4+2*k,-9-2*k),by(-.6,1.1,1),54)}`},
 {id:'bike',trail:'manaslu',sec:3,code:`go(172);sky(0,9);setRide(2);assist=true;keys={KeyW:true,ShiftLeft:true};for(let i=0;i<150;i++)update(1/90);return {alone:true,near:true,keys:{KeyW:true,ShiftLeft:true},cam:k=>look(by(1.7-3*k,1.25+.8*k,-4.6+1.2*k),by(0,1.05,.4),56,.03-.06*k)}`},
 {id:'moto',trail:'south',sec:2.8,code:`go(196);sky(0,9);setRide(3);assist=true;keys={KeyW:true,ShiftLeft:true};for(let i=0;i<150;i++)update(1/90);return {alone:true,near:true,keys:{KeyW:true,ShiftLeft:true},cam:k=>look(by(-1.5+2.6*k,1.5+.5*k,4.6-.8*k),by(0,1.15,-3),60,-.03+.06*k)}`},
 {id:'gorge',trail:'manaslu',sec:2.8,code:'go(376);sky(0,9);'+flight([[340,14,34],[372,4,26],[398,-8,26]],[[418,-54,6],[419,-60,18]],62)},
 {id:'horse',trail:'langtang',sec:2.8,code:`go(1030);sky(0,9);setRide(1);assist=true;keys={KeyW:true,ShiftLeft:true};for(let i=0;i<160;i++)update(1/90);return {near:true,keys:{KeyW:true,ShiftLeft:true},cam:k=>look(by(4.4,1.5+.4*k,-2.6+4*k),by(0,1.3,-.6),50)}`},
 {id:'pasture',trail:'langtang',sec:2.8,code:`const q=pastures[2];go(nearest(q.x,q.s).at-10);sky(0,17);herds.graze(q);const a=Math.atan2(p.x-q.x,p.s-q.s),beside=(r,t)=>[q.x+Math.sin(a)*r+Math.cos(a)*t,q.s+Math.cos(a)*r-Math.sin(a)*t];
  [[3.6,-1.2,1.9],[0,1.7,-1.1],[-3.4,-2.6,.4],[-6,1.2,2.4],[-9,4,-.6]].forEach(([r,t,y],i)=>{const b=herds.herd.beasts[i];if(b){[b.x,b.s]=beside(r,t);b.yaw=a+y;b.feet=null;b.settled=false;b.was=undefined}});
  const g=(r,t,up)=>{const [x,s]=beside(r,t);return new T.Vector3(x,floor(x,s)+up,-s)};return {alone:true,near:true,cam:k=>look(g(8.6-1.3*k,-2.4+2.6*k,1.3),g(-6,.3,2.4),50)}`},
 {id:'lodge',trail:'ebc',sec:3,code:`go(950);sky(0,17);return {near:true,keys:{KeyW:true},cam:k=>look(by(-1.6+1.2*k,2.4-.5*k,5.4-1.4*k),by(.2,1.5,-8),58)}`},
 {id:'yaks',trail:'ebc',sec:2.8,code:`go(1500);sky(0,8.6);herds.bring(p.at+8.5*scale,-1,'yak');return {alone:true,near:true,cam:k=>look(by(1.75-.2*k,1.25+.2*k,-2.4),by(-.25,.75,-7.4+1.4*k),50)}`},
 {id:'mules',trail:'south',sec:2.8,code:`go(420);sky(0,9);herds.bring(p.at+8*scale,-1,'mule');return {alone:true,near:true,cam:k=>look(by(-1.9+.4*k,2.3,-2.8+.4*k),by(.15,1.9,-8),52)}`},
 {id:'icefall',trail:'ebc',sec:3,code:'go(2150);sky(0,8.6);'+flight([[2040,22,30],[2090,14,17],[2130,8,9]],[[2230,0,6],[2290,0,4]],58)},
 {id:'snow',trail:'ebc',sec:2.8,code:`go(2126);sky(6,9);assist=true;return {near:true,snow:6,keys:{KeyW:true},cam:k=>look(by(.9,1.0+.3*k,-4.4+1.2*k),by(0,1.25,0),42)}`},
 {id:'village',trail:'south',sec:2.8,code:`go(180);sky(0,9);assist=true;return {near:true,keys:{KeyW:true},cam:k=>look(by(-3+2.4*k,1.5+.3*k,4.8),by(.2,1.3,-6),56)}`},
 {id:'bridge',trail:'south',sec:3,code:`let a=camps[0].at+40;while(a<route.finish.at&&!(area.bridged(a,spot(a))&&area.bridged(a+16,spot(a+16))))a+=1;go(a+5);sky(0,8.6);assist=true;return {near:true,keys:{KeyW:true},cam:k=>look(by(1.5-1.1*k,2.5-.5*k,4.4-.5*k),by(-.15,1.2,-7),58)}`},
 // The dark summit of Everest over the tents and the ice of its base camp.
 {id:'everest',trail:'ebc',sec:3,code:`go(2150);sky(0,8.6);const way=line(P(2078,-40,16),P(2100,-32,10),P(2116,-26,6)),top=new T.Vector3(1027,520,-3139),low=new T.Vector3(1027,640,-3139);return {cam:k=>look(way.getPoint(k),mixv(low,top,k),50)}`},
 {id:'classic',trail:'classic',sec:3,code:'go(20500);sky(0,9);'+flight([[20420,-26,30],[20600,-10,20]],[[20906,0,24]],54)},
 {id:'tilicho',trail:'tilicho',sec:2.6,code:'go(1100);sky(0,9);'+flight([[1040,-16,40],[1092,8,24]],[[1190,-24,30],[1190,-16,38]],66)},
 {id:'phutphute',trail:'north',sec:2.6,code:'go(330);sky(0,9);'+flight([[324,-16,20],[343,-12,13]],[[362,18,11]],58)},
 // Annapurna South over base camp, from the last steps.
 {id:'sanctuary',trail:'south',sec:2.6,code:'go(1330);sky(0,8.8);'+flight([[1345,70,31],[1412,44,20]],[[1584,-134,66],[1594,-108,60]],60)},
 // A danphe feeds beside the path; somebody comes too near.
 {id:'danphe',trail:'mardi',sec:2.6,code:`go(395);sky(0,8.6);const a=spot(p.at+9.5),b=spot(p.at+11.5),q=Math.atan2(b.x-a.x,b.s-a.s),at=(r,f)=>[a.x+Math.cos(q)*r+Math.sin(q)*f,a.s-Math.sin(q)*r+Math.cos(q)*f],[x0,s0]=at(-2.6,0);
  nests.length=0;nests.push({x:x0,s:s0,at:p.at+9,kind:'danphe'});wild.step(1/60,{x:p.x,s:p.s-300,speed:0});wild.step(1/60,{x:p.x,s:p.s,speed:0});const own=wild.birds;[[-2.5,0,2.2],[-3.4,.9,.6],[-3.0,-1.1,3.6]].forEach(([r,f,y],i)=>{const o=own[i];if(o){[o.x,o.s]=at(r,f);o.y=floor(o.x,o.s);o.yaw=q+y;o.left=9;o.mode='peck'}});
  const cock=own[0],[cx,cs]=at(-1.3,1.9),from=new T.Vector3(cx,floor(cx,cs)+.42,-cs);return {alone:true,near:true,keys:{KeyW:true},cam:k=>look(from,new T.Vector3(cock.x,cock.y+.32,-cock.s),52)}`},
 {id:'goats',trail:'langtang',sec:2.6,code:`const q=ledges[0];go(q.at);sky(0,9);const o={x:q.x+45,s:q.s,at:q.at,way:1,speed:0};for(let i=0;i<300;i++)naur.step(1/60,o);const a=Math.atan2(p.x-q.x,p.s-q.s),beside=(r,t)=>[q.x+Math.sin(a)*r+Math.cos(a)*t,q.s+Math.cos(a)*r-Math.sin(a)*t];
  [[2.2,-.9,2.1],[.2,1.3,-1.2],[-2.2,-1.8,.9],[-3.6,.9,2.6],[-5.5,-.6,-.4],[-6,3,1.2],[-8,1.6,3]].forEach(([r,t,y],i)=>{const b=naur.herd.beasts[i];if(b){[b.x,b.s]=beside(r,t);b.yaw=a+y;b.feet=null;b.settled=false;b.was=undefined;b.left=9}});
  const g=(r,t,up)=>{const [x,s]=beside(r,t);return new T.Vector3(x,floor(x,s)+up,-s)};return {alone:true,near:true,cam:k=>look(g(6.2-.8*k,-1.6+1.6*k,.95),g(-5,.2,1.5),46)}`},
 // Grandfather turns his prayer wheel before the house.
 {id:'home',trail:'langtang',sec:1.8,code:`const h=hamlets[2],still={position:new T.Vector3(1e6,0,0),getWorldDirection:v=>v.set(1,0,0)};go(h.houses[0].at);sky(0,17);const m=locals.cast[1],step=n=>{for(let i=0;i<n;i++)locals.step(1/90,{x:m.x+4*Math.sin(m.yaw+.5),s:m.s+4*Math.cos(m.yaw+.5),speed:0,out:true},still)};locals.step(1/60,{x:h.x,s:h.s+1e4,speed:0,out:true},still);for(let i=0;i<120;i++)locals.step(1/60,{x:p.x,s:p.s,speed:0,out:true},still);m.root.updateMatrixWorld(true);const to=(x,y,z)=>m.root.localToWorld(new T.Vector3(x,y,z)),a=to(-1.35,1.15,-2.9),b=to(-.75,1.02,-2.25),c=to(.06,.80,0);return {alone:true,near:true,act:()=>step(1),cam:k=>look(mixv(a,b,k),c,40)}`},
 // The same houses in the evening and at night, one flight.
 {id:'smoke',trail:'ebc',sec:1.7,code:'go(960);sky(0,17.3);'+above([[985,-50,19],[993.5,-43.2,21.7]],[[930,34,14],[930,34,13.3]],50)},
 // The last picture stands still long enough to read.
 {id:'end',trail:'phoksundo',sec:5.6,code:`go(1190);sky(0,17.3);return {near:true,cam:k=>look(by(-1.4-.8*k,2.2+1.9*k,5.4+4.6*k),by(3,2.2+.6*k,-6),54)}`},
 {id:'stars',trail:'ebc',sec:3,code:'go(960);sky(0,21);'+above([[991,-45.2,20.9],[1006,-33.2,25.7]],[[930,34,13.5],[930,34,12.3]],50)},
 // For links that are shared, 1200 x 630 (promo/social.mjs).
 {id:'share',trail:'ebc',sec:.2,code:`go(1860);sky(0,9);return {near:true,cam:()=>look(by(-3.1,2.1,5.3),by(.9,2.9,-6),48)}`},
 {id:'cover',trail:'mardi',sec:.2,code:`go(1470);sky(0,17.2);return {alone:true,near:true,cam:()=>look(by(1.5,1.0,-3.3),by(-.1,1.75,0),46)}`}
]
