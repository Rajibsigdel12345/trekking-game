// Jagat to Larke Pass: up the gorge of the Budhi Gandaki, through the Tibetan villages of Lho and Samagaun under Manaslu,
// past Birendra Lake and over the snow to the pass. The land is real (trails/land.json, build-treks.py).
import {trek,street,over,railFlags,smooth,line,zone,fbm} from './common.js'
import {HEIGHT,PATH} from './manaslu-heights.js'

const jagat=t=>zone(t,-90,64,8),philim=t=>zone(t,176,222,8),deng=t=>zone(t,288,328,8),namrung=t=>zone(t,460,528,8),lho=t=>zone(t,694,770,8),sama=t=>zone(t,868,972,8),samdo=t=>zone(t,1134,1192,8),phedi=t=>zone(t,1324,1382,8),pass=t=>zone(t,1562,1760,10)
const wide=t=>Math.max(jagat(t),philim(t),deng(t),namrung(t),lho(t),sama(t),samdo(t),phedi(t),pass(t))
const forest=t=>Math.max(smooth(60,92,t)*smooth(720,640,t),zone(t,700,880,20)*.55),high=t=>smooth(840,1010,t),scree=t=>smooth(1210,1390,t)*.85,snow=t=>smooth(1270,1540,t)*.8
const pathY=line(PATH.t,PATH.y),river=line([-140,0,110,172,240,300,430,560,700,880,1010,1100,1190,1290,1340],[-6,-2,4,8,22,30,58,84,116,144,152,164,184,204,214])
const bridge={t0:110,length:62,sag:2.2,model:'suspension_bridge'},Y='#e8b92e',W='#e9e7de'

export default trek({
 id:'manaslu',name:'Manaslu Circuit to Larke Pass',from:'Jagat',HEIGHT,PATH,far:['massif_manaslu','massif_manaslu_n'],START:-46,END:1592,T_MIN:-160,T_MAX:1760,walkEnd:1614,sunTurn:-50,sunTurns:{evening:10,midday:-30},deepSky:.75,water:'#6d9aa2',
 layers:{snow:'snow',moraine:'scree'},
 wide,forest,high,scree,snow,steps:t=>Math.max(zone(t,226,250,6),zone(t,336,440,8),zone(t,566,640,8)),
 rise:line([-140,60,90,180,218,240,290,326,350,450,466,526,550,690,700,766,790,866,876,970,1000,1130,1140,1190,1220,1320,1330,1380,1410,1540,1570,1700],[.2,.2,.62,.2,.2,.62,.2,.2,.64,.5,.14,.14,.55,.42,.14,.14,.45,.3,.1,.1,.4,.34,.12,.12,.42,.3,.12,.12,.4,.22,.08,.1]),
 drop:t=>t>1330?line([1330,1420,1560,1700],[30,24,14,10])(t):Math.max(3,pathY(t)-river(t)),
 gorge:line([-140,60,110,172,300,460,560,700,880,975,1010,1070,1100,1190,1330,1450,1600],[34,32,26,26,24,30,40,48,42,46,64,64,44,38,36,30,26]),farBank:t=>t>950?.45:.8,
 bumps:line([-100,60,90,180,300,330,460,520,700,770,880,970,1010,1140,1190,1330,1380,1440,1560,1600],[.15,.2,.9,.4,.4,.9,.3,.3,.3,.4,.2,.2,.7,.3,.3,.4,.4,.9,.4,.35]),
 rivers:[{to:1300,width:line([-140,500,1000,1300],[6.4,5,4,2.6])}],
 sideStreams:[{t0:126,t1:158,from:60,to:-34,width:3.4},{t0:405,t1:407,from:74,to:-40,width:1.9},{t0:1105,t1:1107,from:66,to:-52,width:2.2}],
 water:t=>Math.max(zone(t,-60,560,60),zone(t,1090,1124,12)*.7),
 tarns:[{t:1036,d:-27,rt:25,rd:17,drop:4.6,gem:true,color:'#3f8f9c'}],
 // One of the high falls on the far side of the gorge.
 wall:{t:372,side:-1,near:42,base:47,top:97,half:50,water:2.4,leaps:[.52],veils:[[5.2,.4,.36]],moss:.95},
 BRIDGES:[bridge],
 stops:[{t:-44,name:'Jagat'},{t:102,name:'Philim bridge'},{t:198,name:'Philim'},{t:308,name:'Deng'},{t:492,name:'Namrung'},{t:730,name:'Lho'},{t:918,name:'Samagaun'},{t:1034,name:'Birendra Lake'},{t:1162,name:'Samdo'},{t:1350,name:'Dharamsala'},{t:1596,name:'Larke Pass'}],
 short:{'Philim bridge':'Bridge','Birendra Lake':'Birendra','Dharamsala':'Phedi','Larke Pass':'Larke'},
 altitudes:[[-160,1340],[0,1340],[102,1540],[198,1570],[308,1860],[492,2630],[730,3180],[918,3530],[1034,3640],[1162,3875],[1350,4460],[1596,5106],[1800,5106]],
 places:[[-200,'Jagat'],[66,'Budhi Gandaki gorge'],[104,'Philim bridge'],[176,'Philim'],[226,'Budhi Gandaki gorge'],[286,'Deng'],[332,'Climb to Namrung'],[456,'Namrung'],[532,'Forest above Namrung'],[690,'Lho'],[774,'Trail to Samagaun'],[866,'Samagaun'],[976,'Birendra Lake'],[1092,'Upper Budhi Gandaki'],[1130,'Samdo'],[1196,'Trail to Dharamsala'],[1320,'Dharamsala'],[1386,'Larke Glacier'],[1558,'Larke Pass']],
 signs:[['sign_jagat','abc_sign',['Welcome to',1.4,W],['MANASLU CONSERVATION AREA',2.6],['Jagat 1,340 m',1.6,W]],['sign_namrung','shree_sign',['NAMRUNG',2],['2,630 m',1.7]],['sign_lho','shree_sign',['LHO',2.2],['3,180 m',1.7]],['sign_sama','abc_sign',['Tashi Delek',1.5,W],['SAMAGAUN',2.8],['3,530 m',1.8,W]],['sign_birendra','lake_sign',['BIRENDRA LAKE',2.6],['3,640 m',2.2],['Keep the water clean',1.4,W]],['sign_samdo','shree_sign',['SAMDO',2],['3,875 m',1.7]],['sign_phedi','slide_sign',['DHARAMSALA 4,460 m',2],['START EARLY FOR THE PASS',1.6,W]],['sign_larke','tilicho_sign',['LARKE PASS',2.6],['5,106 m',2.2],['Congratulations!',1.3,W]]],
 // Summits as they stand in the game (printed by build-treks.py): name, real height, side, t, height.
 views:[['Lho','Manaslu from Lho',1.2,['Manaslu',8163,-1484,1293,1071],['Manaslu North',6994,-1750,1123,845]],['Samagaun','Manaslu from Samagaun',1.2,['Manaslu',8163,-1484,1293,1071]],['Lho','Himalchuli from Lho',1,['Himalchuli',7893,-1765,555,1000]]],
 buildings:[...street(-84,60,['house_a','house_c','lodge_teal','house_b'],{free:[[-30,-6,1]]}),...street(180,220,['house_c','lodge_blue','house_a']),...street(180,218,['house_a','house_b'],{sides:[1],far:15}),...street(292,326,['lodge_teal','house_b','stone_lodge']),
  ...street(464,526,['khangsar_b','lodge_green','khangsar_a','lodge_blue'],{free:[[488,498,1]]}),...street(470,520,['khangsar_a','khangsar_c'],{sides:[1],far:15}),
  ...street(698,768,['khangsar_a','lodge_blue','khangsar_c','lodge_green'],{free:[[722,752,1]]}),
  ...street(872,970,['khangsar_c','lodge_green','khangsar_a','lodge_teal','khangsar_b'],{free:[[912,922,-1]]}),...street(880,964,['khangsar_a','khangsar_b','khangsar_c'],{sides:[1],far:15}),...street(890,960,['khangsar_b','khangsar_a'],{sides:[1],far:29}),
  ...street(1138,1190,['khangsar_a','lodge_blue','khangsar_b']),['stone_hall',1336,9],['stone_hall',1352,9.2],['stone_lodge',1370,-8.8]],
 things:[['sign_jagat',-20,4.6,-.4,[3.4,.4]],['chorten',74,3.8,-1.4,[2.9,2.9],.05,[4,4]],['mani_short',240,3.1,Math.PI/2,[5.4,1.5]],['log_bridge',402.3,0,0,null,0],['log_bridge',1102.3,0,0,null,0],
  ['gate',456,0,0,null,0],['blank',456,-2.05,0,[1.6,2.8]],['blank',456,2.05,0,[1.6,2.8]],['sign_namrung',462,-3.4,.4,[1.2,.2]],['great_chorten',493,8.6,-1.5,[4.8,4.8],.05,[7,7]],['mani_long',546,3.2,Math.PI/2,[11,1.5]],['mani_long',672,3.2,Math.PI/2,[11,1.5]],
  ['gate',690,0,0,null,0],['blank',690,-2.05,0,[1.6,2.8]],['blank',690,2.05,0,[1.6,2.8]],['sign_lho',698,-3.4,.4,[1.2,.2]],['monastery',737,19,-Math.PI/2,[23,18],.1,[25,21]],['mani_long',800,3.2,Math.PI/2,[11,1.5]],['mani_long',846,-3.2,Math.PI/2,[11,1.5]],
  ['gate',864,0,0,null,0],['blank',864,-2.05,0,[1.6,2.8]],['blank',864,2.05,0,[1.6,2.8]],['sign_sama',870,3.8,-.4,[3.4,.4]],['great_chorten',917,-8.6,1.5,[4.8,4.8],.05,[7,7]],['mani_long',984,3.2,Math.PI/2,[11,1.5]],
  ['sign_birendra',1012,-3,.4,[2,.3]],['old_chorten',1062,4,-1.4,[3.4,3.4],.1,[4.4,4.4]],['mani_long',1124,3.2,Math.PI/2,[11,1.5]],['sign_samdo',1134,-3.2,.4,[1.2,.2]],['sign_phedi',1322,3.2,-.35,[1.2,.2]],
  ...[[1364,8,'tent_ridge_green'],[1372,11.5,'tent_ridge_yellow'],[1380,7.4,'tent_orange'],[1366,14,'tent_yellow'],[1388,9,'tent_yellow'],[1379,15,'tent_orange']].map(([t,d,n],i)=>[n,t,d,i,[3.2,3]]),
  ['sign_larke',1600,3.8,-.35,[1.8,.3]],['flag_cairn',1606,-3.4,0,[1.7,1.7]],['flag_cairn',1612,2.4,1,[1.7,1.7]],['flag_cairn',1594,-6.6,2,[1.7,1.7]],['flag_shrine',1604,7.6,-1.3,[2.6,2]],
  ...[[1224,2.3],[1262,-2.4],[1296,2.3],[1410,-2.4],[1440,2.5],[1470,-2.6],[1502,2.6],[1530,-2.8],[1556,2.8]].map(([t,d],i)=>['cairn',t,d,i,[1.2,1.2]])],
 props:[[-56,3.5,'firewood',.1],[-4,-3.5,'bench',1.57],[34,3.5,'doko',1],[204,-3.5,'bench',1.57],[306,3.5,'firewood',0],[430,2.4,'bench',-1.57],[508,-3.5,'bench',1.57],[600,2.4,'bench',-1.57],[716,-3.5,'bench',1.57],[760,3.5,'firewood',0],[892,3.5,'doko',2],[940,-3.5,'bench',1.57],[1024,-2.6,'bench',1.57],[1048,-2.6,'bench',1.57],[1164,3.5,'firewood',0],[1346,-3.5,'bench',1.57]],
 fields:[[67,77,1,3.7,10,'barley'],[676,693,1,3.7,10.5,'potato'],[776,788,1,3.7,10.5,'buckwheat'],[1196,1214,1,3.7,11.5,'barley']],
 rows:[['field_wall',870,972,2.05,12.6],['field_wall',1134,1192,2.05,12.6],['snow_pole',1396,1556,18,2.1],['darchor_multi',470,520,14,-4.6],['darchor_white',724,752,7,7.4],['darchor_multi',880,960,16,-4.6],['darchor_blue',1066,1086,8,3.6]],
 scatter:[[['juniper'],760,1220,3,40,130,.7,1.7],[['juniper'],760,1220,-40,-3,120,.7,1.7],[['serac_b','serac_a'],1400,1560,-60,-30,22,.6,1.5]],
 flags:[...railFlags(bridge),over(-24,22),over(22,20),over(188,20),over(300,18),over(472,22),over(506,18),over(704,20),[[737,8,6],[716,-3,3.2],1.1,3],[[737,8,6],[758,-3,3.2],1.1,2],over(884,22),over(932,22),[[917,-8.6,6.6],[904,3,3.2],1,2],[[917,-8.6,6.6],[930,3,3.2],1,2],[[1012,-3,4.6],[1034,2.8,3.2],.8,2],over(1148,20),
  [[1600,3.8,2.1],[1606,-3.4,1.7],.4,0],[[1606,-3.4,1.7],[1612,2.4,1.7],.35,0],[[1594,-6.6,1.7],[1600,3.8,2.1],.5,0],[[1604,7.6,2.9],[1600,3.8,2.1],.3,0],[[1606,-3.4,1.7],[1590,-15,2.6],.7,2],[[1612,2.4,1.7],[1622,14,2.6],.7,2],[[1604,7.6,2.9],[1586,13,2.6],.7,2],[[1594,-6.6,1.7],[1578,-3,2.6],.6,2]],
 boulders:[[-140,560,-46,-24,150,1.4],[118,166,-26,20,70,1.4],[396,418,-34,44,36,1],[1096,1118,-40,40,44,1.1],[1200,1330,-50,-24,60,1.3]],
 kinds:(t,pick,r)=>t<330?pick(['bamboo','rhodo','pine','pine']):t<560?pick(['pine','fir','rhodo','pine']):pick(['fir','fir','birch','rhodo','pine']),
 treeEnd:900,shrubEnd:1240,autumn:t=>.15*smooth(460,560,t)+.55*smooth(700,960,t),tint:{tussock:[.9,.85,.85],juniper:[.8,.92,.7]},
 shape(y,{t,l,gw}){const b=Math.min(1,Math.max(0,(t-bridge.t0-2)/58));if(b>0&&b<1)y-=21*Math.pow(Math.sin(Math.PI*b),1.3)*(1-.75*smooth(0,gw,l));return y},
 town:[[694,776,40,92,5,'stone'],[864,984,31,98,6,'stone']],
 noTree:(t,d)=>t>318&&t<426&&d<-26||wide(t)>.1&&Math.abs(d)<(t>680&&d>0?32:15)||t>996&&t<1078&&d<0&&d>-50,
 sideRoom:t=>pass(t)>.6?8:wide(t)>.6?5:t>1000&&t<1064?5:2.1,rightRoom:t=>pass(t)>.6?8:wide(t)>.6?5:5
})
