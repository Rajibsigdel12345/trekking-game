// Syabrubesi to Kyanjin Gompa and up to Kyanjin Ri: bamboo and hemlock gorge, the rebuilt village of Langtang with its long
// mani walls, and the high pasture under Langtang Lirung. The land is real (trails/land.json, build-treks.py).
import {trek,street,over,railFlags,smooth,line,zone} from './common.js'
import {HEIGHT,PATH} from './langtang-heights.js'

const syabru=t=>zone(t,-90,64,8),bamboo=t=>zone(t,276,314,8),lama=t=>zone(t,460,504,8),ghoda=t=>zone(t,688,738,8),village=t=>zone(t,902,992,8),mundu=t=>zone(t,1052,1084,8),kyanjin=t=>zone(t,1168,1250,8),top=t=>zone(t,1444,1600,10)
const wide=t=>Math.max(syabru(t),bamboo(t),lama(t),ghoda(t),village(t),mundu(t),kyanjin(t),top(t))
// Before the bridge the river runs on the left, after it on the right.
const swap=t=>smooth(222,250,t),forest=t=>Math.max(smooth(58,92,t)*smooth(800,650,t),zone(t,640,900,30)*.35),high=t=>smooth(770,930,t),scree=t=>smooth(1280,1440,t)*.55,snow=t=>smooth(1250,1450,t)*.4
const pathY=line(PATH.t,PATH.y),river=line([-140,0,120,200,262,330,460,600,700,860,980,1110,1180,1250,1300,1500],[0,4,16,22,24,38,68,92,128,146,158,172,180,186,190,196])
const bridge={t0:200,length:62,sag:2.2,model:'suspension_bridge'},Y='#e8b92e',W='#e9e7de'

export default trek({
 id:'langtang',name:'Kyanjin Gompa and Langtang Valley',from:'Syabrubesi',HEIGHT,PATH,far:['massif_langtang','massif_langtang_n'],START:-46,END:1466,T_MIN:-160,T_MAX:1620,walkEnd:1488,sunTurn:-60,sunTurns:{evening:20},deepSky:.7,water:'#6b98a0',
 layers:{snow:'snow',dirt:'gravel'},
 wide,swap,forest,high,scree,snow,steps:t=>Math.max(zone(t,330,404,8),zone(t,536,656,8),zone(t,1306,1430,8)*.6),
 rise:line([-140,60,90,180,270,310,330,450,466,500,530,680,692,734,760,890,906,990,1010,1060,1080,1110,1170,1248,1280,1440,1460,1520],[.18,.18,.5,.42,.2,.2,.6,.5,.16,.16,.62,.4,.14,.14,.5,.34,.14,.14,.4,.18,.18,.36,.12,.12,.45,.3,.05,.08]),
 drop:t=>Math.max(3,pathY(t)-river(t)),gorge:line([-140,60,190,262,330,460,560,700,860,980,1180,1250,1330,1500],[36,34,26,26,24,26,28,36,42,48,56,60,70,74]),farBank:t=>t>900?.5:.8,
 bumps:line([-100,60,90,270,300,470,500,700,730,900,990,1100,1170,1250,1300,1440,1470,1500],[.15,.2,.9,.3,.6,.3,.7,.25,.7,.3,.3,.7,.25,.25,.9,.6,.3,.4]),
 rivers:[{to:216,width:5.4},{from:250,to:1290,side:1,width:line([250,800,1290],[5,4.6,3.6])}],
 sideStreams:[{t0:214,t1:246,from:46,to:-34,width:5},{t0:844,t1:846,from:-43,to:52,width:2.1},{t0:1129,t1:1131,from:-80,to:56,width:1.8}],
 water:t=>Math.max(zone(t,60,560,60),zone(t,820,866,20)),
 wall:{t:845,side:-1,near:47,base:190,top:238,half:38,water:1.5,leaps:[.42],veils:[[3.6,.35,.6]],moss:.8},
 BRIDGES:[bridge],
 stops:[{t:-44,name:'Syabrubesi'},{t:192,name:'Langtang Khola bridge'},{t:292,name:'Bamboo'},{t:480,name:'Lama Hotel'},{t:712,name:'Ghoda Tabela'},{t:842,name:'Waterfall'},{t:940,name:'Langtang village'},{t:1066,name:'Mundu'},{t:1206,name:'Kyanjin Gompa'},{t:1468,name:'Kyanjin Ri'}],
 short:{'Langtang Khola bridge':'Bridge','Lama Hotel':'Lama H.','Ghoda Tabela':'Ghoda','Langtang village':'Langtang','Kyanjin Gompa':'Kyanjin','Kyanjin Ri':'Ri'},
 altitudes:[[-160,1550],[0,1550],[192,1960],[292,1990],[480,2470],[712,3030],[842,3200],[940,3430],[1066,3540],[1206,3870],[1468,4773],[1700,4773]],
 places:[[-200,'Syabrubesi'],[66,'Langtang Khola gorge'],[192,'Langtang Khola bridge'],[270,'Bamboo'],[318,'Forest of the red panda'],[456,'Lama Hotel'],[508,'Riverside forest'],[684,'Ghoda Tabela'],[742,'Upper Langtang valley'],[898,'Langtang village'],[996,'Mani walls'],[1048,'Mundu'],[1088,'Trail to Kyanjin'],[1164,'Kyanjin Gompa'],[1254,'Climb to Kyanjin Ri'],[1440,'Kyanjin Ri']],
 signs:[['sign_syabru','lake_sign',['WELCOME TO',2,W],['LANGTANG',3.2],['NATIONAL PARK',2.2],['Syabrubesi 1,550 m',1.6,W]],['sign_lama','shree_sign',['LAMA HOTEL',2],['2,470 m',1.7]],['sign_ghoda','shree_sign',['GHODA TABELA',2],['3,030 m',1.7]],['sign_langtang','abc_sign',['Tashi Delek',1.5,W],['LANGTANG VILLAGE',2.8],['3,430 m',1.8,W]],['sign_kyanjin','shree_sign',['KYANJIN GOMPA',2],['3,870 m',1.7]],['sign_ri','tilicho_sign',['KYANJIN RI',2.6],['4,773 m',2]]],
 // Summits as they stand in the game (printed by build-treks.py): name, real height, side, t, height.
 views:[['Langtang village','Langtang Lirung from the village',1.2,['Langtang Lirung',7227,-1106,1351,932]],['Kyanjin Gompa','Gangchenpo from Kyanjin Gompa',1,['Gangchenpo',6387,500,2655,599]],['Kyanjin Ri','Naya Kanga from Kyanjin Ri',1,['Naya Kanga',5844,1153,1328,606]]],
 buildings:[...street(-84,62,['house_c','lodge_blue','house_a','lodge_teal','house_b'],{free:[[-34,-10,1]]}),...street(-70,40,['house_b','house_a'],{sides:[1],far:15}),...street(278,312,['lodge_teal','hut_wood'],{sides:[-1]}),...street(462,502,['lodge_blue','lodge_teal','hut_wood']),...street(692,734,['lodge_green','stone_lodge']),
  ...street(906,988,['lodge_green','house_b','stone_lodge','lodge_blue','house_a'],{free:[[932,940,1]]}),...street(914,980,['house_a','khangsar_b','lodge_teal'],{sides:[-1],far:15}),...street(1056,1082,['house_b','stone_lodge']),
  ...street(1172,1248,['lodge_blue','stone_lodge','lodge_green','lodge_teal'],{free:[[1196,1226,-1]]}),...street(1178,1240,['lodge_green','house_b'],{sides:[1],far:15})],
 things:[['sign_syabru',-26,3.8,-.4,[2,.3]],['gate',68,0,0,null,0],['blank',68,-2.05,0,[1.6,2.8]],['blank',68,2.05,0,[1.6,2.8]],['mani_short',178,-3.1,Math.PI/2,[5.4,1.5]],['sign_lama',456,-3,.4,[1.2,.2]],['sign_ghoda',684,-3,.4,[1.2,.2]],['log_bridge',841.3,0,0,null,0],['log_bridge',1126.3,0,0,null,0],
  ['mani_long',872,-3.3,Math.PI/2,[11,1.5]],['mani_long',888,-3.3,Math.PI/2,[11,1.5]],['sign_langtang',896,3.6,-.4,[3.4,.4]],['great_chorten',936,8.4,-1.5,[4.8,4.8],.05,[7,7]],
  ['mani_long',1002,-3.3,Math.PI/2,[11,1.5]],['mani_long',1016,-3.3,Math.PI/2,[11,1.5]],['mani_long',1030,-3.3,Math.PI/2,[11,1.5]],['old_chorten',1042,4,-1.4,[3.4,3.4],.1,[4.4,4.4]],['mani_long',1096,-3.3,Math.PI/2,[11,1.5]],['mani_long',1148,3.3,Math.PI/2,[11,1.5]],
  ['sign_kyanjin',1164,-3.2,.4,[1.2,.2]],['monastery',1211,-19,Math.PI/2,[23,18],.1,[25,21]],['chorten',1196,-6,1.5,[2.9,2.9],.05,[4,4]],['chorten',1228,-6,1.5,[2.9,2.9],.05,[4,4]],
  ['sign_ri',1476,3.8,-.35,[1.8,.3]],['flag_cairn',1482,-3.6,0,[1.7,1.7]],['flag_cairn',1490,3,1,[1.7,1.7]],['flag_cairn',1474,-7,2,[1.7,1.7]],...[[1290,2.3],[1330,-2.4],[1372,2.4],[1408,-2.5],[1436,2.6]].map(([t,d],i)=>['cairn',t,d,i,[1.2,1.2]])],
 props:[[-60,3.5,'firewood',.1],[-8,-3.5,'bench',1.57],[30,3.5,'doko',1],[150,2.4,'bench',-1.57],[296,3.4,'bench',-1.57],[420,-2.4,'bench',1.57],[478,3.5,'firewood',0],[600,-2.4,'bench',1.57],[708,-3.5,'bench',1.57],[930,-3.5,'firewood',0],[960,3.4,'bench',-1.57],[1070,-3.4,'bench',1.57],[1186,3.4,'firewood',0],[1236,3.4,'bench',-1.57],[1460,-3.4,'bench',1.57]],
 fields:[[993,1042,1,3.7,12,'barley'],[1092,1124,1,3.7,10.5,'potato'],[1148,1164,-1,3.9,9.5,'buckwheat']],
 rows:[['field_wall',900,990,2.05,-13.5],['field_wall',1050,1090,2.05,-13],['darchor_multi',910,984,14,4.6],['darchor_white',1198,1226,7,-7.4],['darchor_multi',-60,40,20,-4.6],['darchor_blue',1002,1040,9,3.4]],
 scatter:[[['juniper'],760,1300,3,36,130,.7,1.7],[['juniper'],760,1300,-40,-3,140,.7,1.7],[['boulder_big'],860,1160,6,40,16,2,5],[['boulder_big'],860,1160,-44,-6,18,2,5]],
 wires:[[-70,-4],[-20,-4.2],[30,-4.4],[84,-5]],
 flags:[...railFlags(bridge),over(-20,22),over(24,20),over(186,14,4),over(468,20),over(700,20),over(910,22),over(944,22),[[936,8.4,6.6],[924,-3,3.2],1,2],[[936,8.4,6.6],[950,-3,3.2],1,2],over(1180,20),over(1230,18),[[1211,-7,6],[1192,3,3.2],1.1,3],[[1476,3.8,2.1],[1482,-3.6,1.7],.4,0],[[1482,-3.6,1.7],[1490,3,1.7],.4,0],[[1474,-7,1.7],[1476,3.8,2.1],.5,0],[[1482,-3.6,1.7],[1470,-14,2.4],.6,2],[[1490,3,1.7],[1498,13,2.4],.6,2]],
 boulders:[[208,254,-30,30,80,1.5],[330,700,22,44,110,1.2],[836,858,-60,40,50,1],[930,1240,40,70,70,1.2]],
 kinds:(t,pick,r)=>t<330?pick(['bamboo','bamboo','rhodo','pine']):t<520?pick(['rhodo','fir','bamboo','fir']):t<720?pick(['fir','fir','rhodo','birch']):pick(['birch','rhodo','fir']),
 treeEnd:900,shrubEnd:1330,autumn:t=>.2*smooth(300,520,t)+.6*smooth(640,900,t),tint:{tussock:[.9,.85,.85],juniper:[.8,.92,.7]},
 shape(y,{t,l,r,gw}){
  const b=Math.min(1,Math.max(0,(t-bridge.t0-2)/58));if(b>0&&b<1)y-=20*Math.pow(Math.sin(Math.PI*b),1.3)*(1-.7*Math.max(smooth(0,gw,l),smooth(0,gw,r)))
  return y
 },
 town:[[898,1000,-29,-84,5,'stone'],[1160,1262,-28,-104,7,'bright']],
 noTree:(t,d)=>wide(t)>.1&&Math.abs(d)<(t>1100?32:15)||t>806&&t<884&&d<-24,
 sideRoom:t=>top(t)>.6?7:wide(t)>.6?5:swap(t)>.5?4:2.1,rightRoom:t=>top(t)>.6?7:wide(t)>.6?5:swap(t)>.5?2.1:5
})
