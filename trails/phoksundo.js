// Dunai to Shey Phoksundo Lake: up the dry gorge of the Suligad, over the viewpoint above Nepal's highest waterfall,
// through Ringmo and along the cliff path over the turquoise lake. The land is real (trails/land.json, build-treks.py).
import {trek,street,over,railFlags,smooth,line,zone,lerp} from './common.js'
import {HEIGHT,PATH} from './phoksundo-heights.js'

const dunai=t=>zone(t,-90,64,8),chhepka=t=>zone(t,392,428,8),sanduwa=t=>zone(t,592,628,8),ringmo=t=>zone(t,842,930,8),shore=t=>zone(t,952,984,8),north=t=>zone(t,1326,1560,10)
const wide=t=>Math.max(dunai(t),chhepka(t),sanduwa(t),ringmo(t),shore(t)*.8,north(t)),view=t=>zone(t,760,786,8)
const lakeAt=1150,water=132.4,swap=t=>smooth(800,850,t),cliff=t=>zone(t,1016,1262,24)
const high=t=>zone(t,1290,1600,30)*.6,forest=t=>Math.max(zone(t,206,700,20)*.75,zone(t,800,940,16)*.55,smooth(1290,1350,t)*.3),scree=t=>zone(t,1270,1330,16)*.25,snow=t=>smooth(1300,1420,t)*.12
const pathY=line(PATH.t,PATH.y),river=line([-140,0,120,192,260,330,400,470,540,600,660,720,790],[6,8,12,13,25,35,44,56,66,82,100,118,124])
const bridge={t0:132,length:60,sag:2.6,model:'steel_bridge'},Y='#e8b92e',W='#e9e7de'

export default trek({
 id:'phoksundo',name:'Shey Phoksundo Lake',from:'Dunai',HEIGHT,PATH,far:['massif_phoksundo','massif_phoksundo_n'],START:-46,END:1378,T_MIN:-160,T_MAX:1540,walkEnd:1400,sunTurn:-40,sunTurns:{evening:0},deepSky:.85,water:'#4f9aa6',
 layers:{snow:'snow',dirt:'gravel',moraine:'conglomerate'},
 wide,swap,forest,scree,snow,dry:.85,steps:t=>Math.max(zone(t,646,752,8),zone(t,1000,1086,8)),
 rise:line([-140,60,90,190,250,388,396,424,450,588,596,624,650,750,764,790,836,846,930,950,986,1010,1060,1240,1290,1326,1360,1440],[.2,.2,.6,.45,.6,.4,.16,.16,.6,.45,.15,.15,.6,.5,.2,.4,.3,.1,.1,.12,.14,.6,1.15,1.1,.6,.12,.08,.1]),
 drop:t=>t>930?lerp(4,Math.max(5,pathY(t)-water+3),smooth(930,1040,t))*(1-smooth(1290,1350,t)*.4):t>790?6:Math.max(3,pathY(t)-river(t)),
 gorge:t=>t>960?line([960,1040,1260,1330,1400],[34,16,16,30,40])(t):line([-140,60,130,192,330,560,680,760,800,850,960],[34,30,26,26,26,28,40,50,44,40,34])(t),farBank:t=>t>930?0:.9,
 bumps:line([-100,60,90,390,410,440,590,610,650,760,840,930,1000,1040,1260,1330,1400],[.15,.2,.9,.4,.3,.8,.3,.3,.8,.4,.25,.25,.5,.9,.9,.3,.2]),
 rivers:[{to:770,width:line([-140,300,770],[5.6,5,4.2])}],
 sideStreams:[{t0:494,t1:496,from:60,to:-30,width:1.8}],
 water:t=>Math.max(zone(t,70,700,60),zone(t,700,800,20)),
 // The highest waterfall of Nepal, across the gorge from the viewpoint.
 wall:{t:716,side:-1,near:60,base:118.5,top:186,half:62,water:3.4,leaps:[.36],veils:[[-6.4,.26,.52],[6.8,.46,.27]],moss:.55},
 tarns:[{t:lakeAt,d:112,rt:215,rd:104,drop:pathY(lakeAt)-water,gem:true,cliff:true,even:.3,full:4,color:'#0f8f9e'}],
 BRIDGES:[bridge],
 stops:[{t:-44,name:'Dunai'},{t:122,name:'Suligad park gate'},{t:410,name:'Chhepka'},{t:610,name:'Sanduwa'},{t:772,name:'Waterfall viewpoint'},{t:886,name:'Ringmo'},{t:968,name:'Shey Phoksundo Lake'},{t:1150,name:'Cliff path'},{t:1382,name:'North shore camp'}],
 short:{'Suligad park gate':'Park gate','Waterfall viewpoint':'Waterfall','Shey Phoksundo Lake':'Lake','Cliff path':'Cliff','North shore camp':'North'},
 altitudes:[[-160,2140],[0,2140],[122,2280],[410,2700],[610,3100],[772,3780],[886,3640],[968,3612],[1150,3790],[1382,3620],[1700,3620]],
 places:[[-200,'Dunai'],[66,'Thuli Bheri valley'],[108,'Suligad park gate'],[204,'Suligad gorge'],[388,'Chhepka'],[432,'Suligad gorge'],[588,'Sanduwa'],[634,'Climb to the viewpoint'],[752,'Waterfall viewpoint'],[796,'Trail to Ringmo'],[838,'Ringmo'],[934,'Shey Phoksundo Lake'],[1004,'Cliff path'],[1280,'North shore'],[1326,'North shore camp']],
 signs:[['sign_dunai','lake_sign',['WELCOME TO',2,W],['DOLPA',3.4],['Dunai 2,140 m',2,W],['The hidden land',1.5]],['sign_gate','abc_sign',['Welcome to',1.4,W],['SHEY PHOKSUNDO NATIONAL PARK',2.6],['Suligad 2,280 m',1.6,W]],['sign_chhepka','shree_sign',['CHHEPKA',2],['2,700 m',1.7]],['sign_sanduwa','shree_sign',['SANDUWA',2],['3,100 m',1.7]],['sign_falls','slide_sign',['PHOKSUNDO WATERFALL 167 M',2],['STAY BEHIND THE WALL',1.6,W]],['sign_ringmo','shree_sign',['RINGMO',2],['3,640 m',1.7]],['sign_phoksundo','tilicho_sign',['SHEY PHOKSUNDO',2.6],['LAKE',2.4],['3,612 m',1.8,W]],['sign_cliff','slide_sign',['NARROW CLIFF PATH',2],['WALK ON THE WALL SIDE',1.6,W]]],
 // Summits as they stand in the game (printed by build-treks.py): name, real height, side, t, height.
 views:[['Shey Phoksundo Lake','Tso Karpo Kang over the lake',1.2,['Tso Karpo Kang',6556,-916,2909,897]],['Cliff path','Tso Karpo Kang from the cliff path',1.2,['Tso Karpo Kang',6556,-916,2909,897]]],
 buildings:[...street(-84,60,['house_c','khangsar_a','lodge_teal','house_a'],{free:[[-32,-8,1]]}),...street(-70,44,['khangsar_b','house_b'],{sides:[1],far:15}),...street(396,426,['khangsar_b','lodge_teal']),...street(596,626,['khangsar_a','khangsar_b']),
  ...street(846,930,['khangsar_c','khangsar_a','khangsar_b','lodge_teal'],{free:[[872,902,-1],[886,896,1]]}),...street(850,926,['khangsar_a','khangsar_b','khangsar_c'],{sides:[1],far:15}),...street(856,922,['khangsar_b','khangsar_a'],{sides:[1],far:29}),['khangsar_a',866,-23],['khangsar_c',912,-22],['stone_lodge',960,-10.5]],
 things:[['sign_dunai',-24,3.8,-.4,[2,.3]],['chorten',74,-3.9,1.4,[2.9,2.9],.05,[4,4]],['gate',112,0,0,null,0],['blank',112,-2.05,0,[1.6,2.8]],['blank',112,2.05,0,[1.6,2.8]],['sign_gate',102,4.4,-.45,[3.4,.4]],['mani_short',212,3,Math.PI/2,[5.4,1.5]],['log_bridge',491.3,0,0,null,0],
  ['sign_chhepka',390,3.2,-.4,[1.2,.2]],['sign_sanduwa',590,3.2,-.4,[1.2,.2]],['sign_falls',766,-3,.4,[1.2,.2]],['old_chorten',784,4,-1.4,[3.4,3.4],.1,[4.4,4.4]],
  ['gate',838,0,0,null,0],['blank',838,-2.05,0,[1.6,2.8]],['blank',838,2.05,0,[1.6,2.8]],['sign_ringmo',846,-3.4,.4,[1.2,.2]],['mani_long',818,-3.2,Math.PI/2,[11,1.5]],['mani_long',804,-3.2,Math.PI/2,[11,1.5]],['monastery',887,-19,Math.PI/2,[23,18],.1,[25,21]],['great_chorten',891,8.6,-1.5,[4.8,4.8],.05,[7,7]],['chorten',934,-4.2,1.5,[2.9,2.9],.05,[4,4]],['chorten',939,-4.2,1.5,[2.9,2.9],.05,[4,4]],['chorten',944,-4.2,1.5,[2.9,2.9],.05,[4,4]],
  ['sign_phoksundo',966,-3.6,.5,[1.8,.3]],['sign_cliff',1002,-2.6,.4,[1.2,.2]],['flag_shrine',1340,-3.8,1.4,[2.6,2]],
  ...[[1012,-2.3],[1300,-2.4]].map(([t,d],i)=>['cairn',t,d,i,[1.2,1.2]]),['old_chorten',1320,-4,1.4,[3.4,3.4],.1,[4.4,4.4]],
  ...[[1362,-7,'tent_orange'],[1370,-11,'tent_yellow'],[1378,-6.4,'tent_ridge_green'],[1390,-12,'tent_ridge_yellow'],[1398,-7,'tent_yellow'],[1384,9,'tent_orange']].map(([t,d,n],i)=>[n,t,d,i,[3.2,3]]),['flag_cairn',1396,4,0,[1.7,1.7]]],
 props:[[-56,-3.5,'firewood',.1],[-4,-3.5,'bench',1.57],[36,3.5,'doko',1],[232,2.4,'bench',-1.57],[408,3.5,'firewood',0],[540,2.4,'bench',-1.57],[606,-3.5,'bench',1.57],[768,2.6,'bench',-1.57],[776,2.6,'bench',-1.57],[860,3.4,'firewood',0],[920,-3.4,'doko',2],[960,3.2,'bench',1.57],[976,3.2,'bench',1.57],[1374,3.4,'bench',1.57]],
 fields:[[67,104,1,3.7,10.5,'barley'],[796,832,1,3.7,11.5,'buckwheat'],[936,957,1,3.7,13,'buckwheat']],
 rows:[['field_wall',757,790,2.05,-2.6],['field_wall',846,930,2.05,12.6],['darchor_multi',-60,40,18,4.6],['darchor_multi',850,924,12,-4.6],['darchor_white',950,984,8,4.6],['darchor_blue',1330,1356,8,-4]],
 scatter:[[['juniper'],210,1000,3,40,220,.7,1.7],[['juniper'],210,840,-40,-4,120,.7,1.7],[['juniper'],1290,1500,-50,-3,50,.7,1.6]],
 flags:[...railFlags(bridge),over(-24,22),over(20,20),over(400,20),over(602,20),[[757,-3,3.4],[780,3.2,3.4],1,2],over(850,20),over(904,20),[[891,8.6,6.6],[878,-3,3.2],1,2],[[891,8.6,6.6],[904,-3,3.2],1,2],[[946,-3,3.6],[972,4.4,3.2],1.1,2],[[966,-3.6,3],[990,4,3],.9,3],[[1156,-3.4,2.9],[1142,-2.6,3],.5,0],[[1156,-3.4,2.9],[1170,-2.6,3],.5,0],over(1360,22),[[1396,4,1.8],[1380,-5,3],.8,2]],
 boulders:[[204,560,-42,-20,130,1.3],[660,740,-60,-30,60,1.4],[1300,1420,6,40,30,.8]],
 kinds:(t,pick,r)=>t<440?pick(['pine','pine','pine','birch']):t<720?pick(['pine','fir','birch','pine']):pick(['birch','pine','birch','fir']),
 treeEnd:1460,shrubEnd:1500,autumn:t=>.35+.35*smooth(500,900,t),tint:{tussock:[1,.88,.72],juniper:[.8,.92,.7],shrub:[1,.86,.6]},shrubThin:t=>t<700?.8:.93,ferns:0,
 // Bare rock beside the cliff path.
 paint(c,{t,ad}){const k=cliff(t)*smooth(1.1,1.65,ad);c.bare=Math.max(c.bare,k);return c},
 rocks:t=>cliff(t)>.1?3:16+high(t)*10,
 shape(y,{t,l,gw}){
  const b=Math.min(1,Math.max(0,(t-bridge.t0-2)/56));if(b>0&&b<1)y-=15*Math.pow(Math.sin(Math.PI*b),1.3)*(1-.75*smooth(0,gw,l))
  return y
 },
 noTree:(t,d)=>wide(t)>.1&&Math.abs(d)<(t>830&&d>0?36:16)||t>640&&t<796&&d<-34||t>930&&t<1370&&d>0||cliff(t)>.1&&Math.abs(d)<14,
 sideRoom:t=>north(t)>.6?8:wide(t)>.6?5:view(t)>.5?2.1:2.4,rightRoom:t=>cliff(t)>.2?1.35:north(t)>.6?8:wide(t)>.6?5:view(t)>.5?4:2.4
})
