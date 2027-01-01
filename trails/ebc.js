// Lukla to Everest Base Camp. The land is real (trails/land.json, build-treks.py); eight days of walking are told in two
// kilometres. Up to Namche the Dudh Koshi runs on the left; from there on the valley and the great peaks lie on the right.
import {trek,street,over,railFlags,smooth,line,zone,fbm,near} from './common.js'
import {HEIGHT,PATH} from './ebc-heights.js'

const lukla=t=>zone(t,-90,66,8),phakding=t=>zone(t,172,238,8),monjo=t=>zone(t,352,392,8),namche=t=>zone(t,846,984),tengboche=t=>zone(t,1372,1438,10),pangboche=t=>zone(t,1516,1562,8),dingboche=t=>zone(t,1620,1696,8),lobuche=t=>zone(t,1862,1908,8),gorak=t=>zone(t,1966,2014,10),camp=t=>zone(t,2076,2200,10)
const wide=t=>Math.max(lukla(t),phakding(t),monjo(t),tengboche(t),pangboche(t),dingboche(t),lobuche(t),gorak(t),camp(t))
const swap=t=>smooth(986,1016,t)
const forest=t=>Math.max(smooth(62,92,t)*smooth(870,830,t),zone(t,990,1072,16)*.45,zone(t,1072,1384,14)*.95,zone(t,1430,1520,14)*.4)
const high=t=>smooth(1440,1580,t),scree=t=>Math.max(smooth(1790,1960,t)*.9,zone(t,1756,1800,14)*.4),snow=t=>smooth(1800,2110,t)*.55
const pathY=line(PATH.t,PATH.y),river=line([-140,0,120,180,240,360,470,520,584,650,770,850,980,1060,1130,1180,1242,1310,1370,1430,1480,1540,1620,1690,1790,1840,1890,1990,2060,2110,2200],[2,8,18,24,25,30,33,35,36,39,50,74,84,100,108,113,113,116,119,124,132,152,180,185,198,219,223,235,247,249,249])
const hillary={t0:520,length:128,sag:7,model:'long_bridge'},phunki={t0:1180,length:62,sag:2.2,model:'suspension_bridge'}
const Y='#e8b92e',W='#e9e7de'

export default trek({
 id:'ebc',name:'Everest Base Camp',from:'Lukla',HEIGHT,PATH,far:['massif_ebc','massif_ebc_n'],START:-46,END:2110,T_MIN:-160,T_MAX:2280,walkEnd:2138,sunTurn:-30,sunTurns:{evening:10},deepSky:.75,water:'#5d8f9e',
 layers:{snow:'snow',dirt:'gravel',moraine:'scree'},
 wide,swap,forest,high,scree,snow,terrace:namche,steps:t=>Math.max(zone(t,672,840,8),zone(t,1262,1356,8)),
 rise:line([-140,60,90,170,240,300,350,400,500,640,840,860,980,1010,1080,1180,1260,1370,1384,1430,1450,1520,1560,1610,1690,1720,1790,1840,1900,1960,2010,2060,2110],[.16,.16,.5,.4,.3,.5,.3,.5,.6,.62,.6,.42,.42,.5,.6,.55,.6,.4,.07,.07,.4,.3,.3,.14,.14,.5,.35,.34,.3,.3,.18,.14,.12]),
 drop:t=>Math.max(3,pathY(t)-river(t)),gorge:line([-140,60,180,240,360,520,650,770,840,980,1060,1180,1242,1370,1480,1620,1700,1790,1890,2110],[44,40,22,22,28,26,30,60,74,74,56,26,26,58,44,40,40,42,34,40]),
 bumps:line([-100,60,90,400,840,980,1100,1370,1440,1520,1620,1690,1790,1880,1960,2010,2060,2110],[.15,.2,.8,.9,.9,.6,.9,.6,.25,.6,.3,.3,.8,.5,.8,.3,.9,.35]),
 farBank:t=>t>1800?.5:.8,
 rivers:[{to:768,width:line([-140,300,768],[6,5.4,4.4])},{from:1246,to:1760,width:line([1246,1760],[4.6,3.2]),side:1}],
 sideStreams:[{t0:556,t1:612,from:118,to:-34,width:3},{t0:1196,t1:1226,from:-70,to:44,width:4.4}],
 water:t=>Math.max(zone(t,150,480,40),zone(t,1150,1270,30),zone(t,500,670,30)*.6),
 BRIDGES:[hillary,phunki],
 stops:[{t:-44,name:'Lukla'},{t:200,name:'Phakding'},{t:356,name:'National Park gate'},{t:512,name:'Hillary Bridge'},{t:872,name:'Namche Bazaar'},{t:1062,name:'Everest view'},{t:1172,name:'Phunki Tenga'},{t:1398,name:'Tengboche'},{t:1536,name:'Pangboche'},{t:1652,name:'Dingboche'},{t:1790,name:'Thukla memorial'},{t:1884,name:'Lobuche'},{t:1988,name:'Gorak Shep'},{t:2116,name:'Everest Base Camp'}],
 short:{'National Park gate':'Park gate','Hillary Bridge':'Bridge','Namche Bazaar':'Namche','Everest view':'View','Phunki Tenga':'Phunki','Thukla memorial':'Thukla','Everest Base Camp':'EBC'},
 altitudes:[[-160,2860],[60,2845],[200,2610],[356,2840],[512,2950],[648,2960],[872,3440],[1062,3880],[1180,3250],[1242,3250],[1398,3867],[1480,3830],[1536,3930],[1652,4410],[1790,4830],[1884,4940],[1988,5164],[2116,5364],[2300,5364]],
 places:[[-200,'Lukla'],[66,'Trail to Phakding'],[166,'Phakding'],[244,'Dudh Koshi valley'],[346,'Monjo'],[396,'Sagarmatha National Park'],[508,'Hillary Bridge'],[652,'Climb to Namche'],[844,'Namche Bazaar'],[986,'Syangboche'],[1040,'Everest view'],[1084,'Trail to Phunki Tenga'],[1168,'Phunki Tenga'],[1246,'Climb to Tengboche'],[1368,'Tengboche'],[1442,'Deboche'],[1510,'Pangboche'],[1566,'Imja valley'],[1616,'Dingboche'],[1700,'Thukla pass'],[1772,'Thukla memorial'],[1812,'Khumbu Glacier'],[1858,'Lobuche'],[1912,'Khumbu Glacier'],[1962,'Gorak Shep'],[2016,'Glacier moraine'],[2070,'Everest Base Camp']],
 signs:[['sign_lukla','lake_sign',['WELCOME TO',2,W],['LUKLA',3.2],['2,860 m',2.4],['Gateway to Mount Everest',1.4,W]],['sign_park','abc_sign',['Welcome to',1.4,W],['SAGARMATHA NATIONAL PARK',2.8],['World Heritage Site',1.5,W]],['sign_namche','abc_sign',['Welcome to',1.4,W],['NAMCHE BAZAAR',2.8],['3,440 m',1.8,W]],['sign_view','shree_sign',['EVEREST VIEW',2],['3,880 m',1.7]],['sign_tengboche','shree_sign',['TENGBOCHE',2],['3,867 m',1.7]],['sign_dingboche','shree_sign',['DINGBOCHE',2],['4,410 m',1.7]],['sign_thukla','slide_sign',['IN MEMORY OF THE CLIMBERS',2],['WALK SLOWLY',1.7,W]],['sign_gorak','shree_sign',['GORAK SHEP',2],['5,164 m',1.7]],['sign_ebc','tilicho_sign',['WAY TO',1.4,W],['EVEREST B.C.',2.6],['5,364 m',2]]],
 // Summits as they stand in the game (printed by build-treks.py): name, real height, side, t, height.
 views:[['Namche Bazaar','Thamserku from Namche',1,['Thamserku',6623,1332,754,758]],['Namche Bazaar','Kongde Ri from Namche',1,['Kongde Ri',6187,-1226,649,674]],['Tengboche','Everest and Ama Dablam from Tengboche',1.5,['Ama Dablam',6812,1244,1639,851],['Mount Everest',8849,1027,3139,1059]],['Dingboche','Taboche and Cholatse',1.4,['Taboche',6495,-983,1648,621],['Cholatse',6440,-1235,2155,581]],['Everest Base Camp','Mount Everest',1.1,['Mount Everest',8849,1027,3139,1059]],['Gorak Shep','Pumori',1,['Pumori',7161,-643,2316,612]]],
 painted:[['rock_ebc',5.6,['EVEREST',250],['BASE CAMP 5364 M',190]]],
 buildings:[
  ...street(-80,64,['lodge_green','lodge_blue','house_a','lodge_glass_blue','house_c'],{free:[[-22,-8,1],[36,50,1]]}),...street(-70,50,['house_a','lodge_teal','house_b'],{far:15}),
  ...street(176,236,['lodge_blue','lodge_green','lodge_teal']),
  ...street(354,392,['house_b','lodge_teal'],{free:[[372,392,1]]}),
  ...street(852,978,['lodge_green','house_a','lodge_blue','house_c','lodge_teal','lodge_glass_blue'],{free:[[858,890,-1],[880,890,1]]}),...street(866,976,['house_c','lodge_green','house_b','lodge_blue','house_a'],{sides:[1],far:14}),...street(884,970,['house_a','lodge_teal','house_c','lodge_red'],{sides:[1],far:28}),
  ['lodge_glass_gold',1050,-9],...street(1158,1176,['house_b']),
  ...street(1376,1436,['lodge_green','lodge_blue'],{free:[[1384,1420,-1],[1376,1412,1]]}),['lodge_teal',1430,-24],
  ...street(1520,1560,['house_a','khangsar_b','lodge_green'],{free:[[1536,1548,1]]}),...street(1524,1556,['khangsar_a','khangsar_b'],{sides:[-1],far:14}),
  ...street(1624,1694,['lodge_green','khangsar_a','lodge_blue','khangsar_b'],{free:[[1648,1656,1]]}),...street(1630,1690,['khangsar_c','lodge_teal'],{sides:[-1],far:15}),
  ...street(1866,1906,['lodge_blue','stone_lodge','lodge_green']),
  ['lodge_green',1976,-9.4],['lodge_blue',1992,-9.6],['stone_lodge',2006,-9.4],['lodge_red',1984,-25]
 ],
 things:[
  ['sign_lukla',-34,3.6,-.35,[2,.3]],['great_chorten',44,8.4,-1.5,[4.8,4.8],.05,[7,7]],['gate',62,0,0,null,0],['blank',62,-2.05,0,[1.6,2.8]],['blank',62,2.05,0,[1.6,2.8]],
  ['mani_long',104,-3.2,Math.PI/2,[11,1.5]],['mani_short',156,3.1,Math.PI/2,[5.4,1.5]],['chorten',242,-4.4,1.3,[2.9,2.9],.05,[4,4]],
  ['gate',396,0,0,null,0],['blank',396,-2.05,0,[1.6,2.8]],['blank',396,2.05,0,[1.6,2.8]],['sign_park',382,5.6,-.5,[3.4,.4]],['camp_map',366,4,-.5,[2.7,.3]],
  ['mani_long',480,3,Math.PI/2,[11,1.5]],['sign_namche',842,3.4,-.35,[3.4,.4]],['stupa_row',874,-6.2,Math.PI/2,[27.4,3.4],.05,[28,5]],['great_chorten',850,-8.6,1.5,[4.8,4.8],.05,[7,7]],
  ['sign_view',1058,3,-.4,[1.2,.2]],['chorten',1166,3.8,-1.5,[2.9,2.9],.05,[4,4]],['mani_short',1254,-3.2,Math.PI/2,[5.4,1.5]],
  ['gate',1366,0,0,null,0,null],['blank',1366,-2.05,0,[1.6,2.8]],['blank',1366,2.05,0,[1.6,2.8]],['monastery',1402,-19,Math.PI/2,[23,18],.1,[25,21]],['sign_tengboche',1378,3.4,-.35,[1.2,.2]],['great_chorten',1386,8.6,-1.5,[4.8,4.8],.05,[7,7]],['chorten',1420,-6,1.5,[2.9,2.9],.05,[4,4]],
  ['mani_long',1470,-3.2,Math.PI/2,[11,1.5]],['old_chorten',1510,3.9,-1.4,[3.4,3.4],.1,[4.4,4.4]],['mani_long',1604,3.2,Math.PI/2,[11,1.5]],['sign_dingboche',1620,-3.6,.4,[1.2,.2]],['great_chorten',1706,-7.4,1.5,[4.8,4.8],.05,[7,7]],
  ['sign_thukla',1776,2.9,-.35,[1.2,.2]],...[[1784,-4.2],[1786,5],[1792,-6.6],[1796,4],[1799,-4],[1804,6.6],[1780,-8.4],[1808,-6.4]].map(([t,d],i)=>[i%3?'cairn':'old_chorten',t,d,i*1.3,i%3?[1.2,1.2]:[3.4,3.4],0,i%3?undefined:[4,4]]),
  ['sign_gorak',1966,3.4,-.35,[1.2,.2]],['sign_ebc',2030,2.9,-.35,[1.8,.3]],
  ['rock_ebc',2124,-5.6,Math.PI/2-.45,[5.4,4.6],-.5],['flag_cairn',2131,-2.6,0,[1.7,1.7]],['flag_cairn',2117,-8,1,[1.7,1.7]],['flag_shrine',2128,6.4,-1.2,[2.6,2]],
  ...[[2084,-7,'tent_yellow'],[2089,-12,'tent_yellow'],[2094,-6.4,'tent_orange'],[2100,-11,'tent_yellow'],[2106,-15,'tent_orange'],[2084,7,'tent_orange'],[2090,11,'tent_yellow'],[2096,6.8,'tent_yellow'],[2103,12.5,'tent_orange'],[2109,8,'tent_yellow'],[2115,13,'tent_yellow'],[2121,9.4,'tent_orange'],[2132,12,'tent_yellow'],[2140,8,'tent_yellow'],[2146,-9,'tent_orange'],[2152,-3,'tent_yellow'],[2150,14,'tent_orange'],[2098,-19,'tent_yellow'],[2112,20,'tent_yellow']].map(([t,d,n],i)=>[n,t,d,i*.9,[3,2.8]]),
  ['tent_ridge_yellow',2078,-15,1.4,[4.4,3.4]],['tent_ridge_green',2076,15,-1.4,[4.4,3.4]]
 ],
 props:[[-58,3.4,'firewood',.1],[-14,3.6,'bench',-1.57],[18,-3.6,'doko',1],[30,3.6,'bench',-1.57],[196,-3.6,'bench',1.57],[222,3.5,'firewood',0],[372,-3.5,'bench',1.57],[866,2.6,'doko',0],[906,2.6,'bench',-1.57],[940,-2.7,'firewood',0],[962,2.6,'bench',-1.57],[1070,-2.7,'bench',1.57],[1074,2.6,'bench',-1.57],[1412,3.6,'bench',-1.57],[1532,-3.5,'firewood',0],[1640,3.5,'firewood',0],[1664,-3.5,'bench',1.57],[1882,3.5,'doko',2],[1980,-3.6,'bench',1.57]],
 town:[[834,996,27,114,9]],
 fields:[[1576,1601,1,3.7,12.4,'barley'],[1576,1601,-1,3.7,9,'barley']],
 rows:[['retain_wall',986,1050,2.4,1.5],['field_wall',1600,1700,2.05,-14],['field_wall',1608,1700,2.05,12.5],['field_wall',1520,1560,2.05,12],['snow_pole',2024,2070,15,2.2],['darchor_multi',1388,1414,8,-7.6],['darchor_white',854,884,9,-9.6],['darchor_multi',6,40,12,4.4],['rail_concrete',1036,1080,2.4,2.4],['darchor_blue',1524,1552,9,4.4]],
 scatter:[[['serac_a','serac_b','serac_c'],1838,2076,30,110,78,.6,1.7],[['serac_a','serac_c'],2130,2270,16,70,46,.7,1.6],[['serac_b','serac_a'],2150,2270,-60,-14,24,.6,1.4],[['juniper'],985,1090,3.2,30,60,.9,1.9],[['juniper'],985,1090,-34,-3.2,50,.9,1.9],[['juniper'],1430,1700,3,40,120,.6,1.5],[['juniper'],1430,1700,-44,-3,110,.6,1.5]],
 wires:[[-76,3.9],[-30,3.9],[14,4.2],[58,5],[110,5.4],[166,5]],
 flags:[...railFlags(hillary),...railFlags(phunki),over(-20,22),over(10,22),over(46,18),over(182,22),over(214,20),over(498,20,4.2),over(652,20,4),over(868,18),over(898,20),over(930,20),over(956,18),[[1056,-2.6,3.6],[1074,2.8,3.4],.9],[[1060,3,3.4],[1078,-2.6,3.6],.9],over(1370,20,4.2),[[1386,8.6,6.6],[1376,-3,3.2],1,2],[[1386,8.6,6.6],[1400,-3,3.2],1,2],over(1526,22),over(1634,22),over(1670,20),[[1706,-7.4,6.8],[1696,4,3],1,2],[[1706,-7.4,6.8],[1716,4,3],1,2],
  [[1776,-9,3],[1790,5,3.2],1],[[1784,8,3],[1800,-8,3.2],1.2],[[1794,-10,3],[1812,6,3],1.2],over(1878,20),over(1976,22),[[2124,-5.6,5.2],[2112,4,2.4],.8,2],[[2124,-5.6,5.2],[2136,4.4,2.4],.8,2],[[2124,-5.6,5.2],[2128,6.4,2.9],.8,2],[[2124,-5.6,5.2],[2114,-14,2.2],.7,2],[[2124,-5.6,5.2],[2138,-13,2.2],.7,2]],
 boulders:[[150,250,-34,-16,70,1.2],[1190,1232,-26,24,70,1.5],[560,610,-14,20,46,1.4],[1840,2070,24,90,120,1.3],[2060,2270,14,80,90,1.3],[2060,2270,-70,-12,80,1.2]],
 kinds:(t,pick,r)=>t<330?pick(['pine','pine','rhodo','fir']):t<860?pick(['pine','pine','fir','pine','birch']):t<1090?pick(['fir','birch','rhodo']):pick(['fir','fir','birch','rhodo','birch']),
 treeEnd:1524,shrubEnd:1780,ferns:undefined,autumn:t=>.25*smooth(700,860,t)+.55*smooth(1060,1460,t),
 tint:{tussock:[.86,.84,.95],shrub:[1,.9,.62],juniper:[.8,.92,.7]},
 // Under the bridges the side valleys fall away; the glacier beside the path is a heap of hills and hollows.
 shape(y,{t,d,ad,l,r,gw,x,z}){
  const a=Math.min(1,Math.max(0,(t-hillary.t0-2)/124));if(a>0&&a<1)y-=34*Math.pow(Math.sin(Math.PI*a),1.25)*(1-.8*smooth(0,gw,l))
  const b=Math.min(1,Math.max(0,(t-phunki.t0-2)/58));if(b>0&&b<1)y-=22*Math.pow(Math.sin(Math.PI*b),1.3)*(1-.7*smooth(0,gw,r))
  const ice=smooth(1816,1870,t)*smooth(gw-8,gw+10,r);if(ice>0)y+=ice*(Math.abs(fbm(x*.045,z*.045,4))*15-3)
  const rim=smooth(1816,1850,t)*smooth(2070,2040,t);if(rim>0)y+=rim*3.2*smooth(3.2,8,r)*smooth(17,9,r)
  return y
 },
 paint(c,{t,d,ad,n,r=Math.max(d-1.15,0)}){if(t>1816&&d>14)c.camp=1;if(namche(t)>.5&&ad>20)c.grass=Math.max(c.grass,.7);return c},
 noTree:(t,d)=>tengboche(t)>.1&&Math.abs(d)<34||t>1040&&t<1084&&d>0||lukla(t)>.1&&Math.abs(d)<30||namche(t)>.1&&d<34&&d>-30,
 sideRoom:t=>camp(t)>.6?8:wide(t)>.6?5:namche(t)>.5?1.9:swap(t)>.5?5:2.2,rightRoom:t=>camp(t)>.6?8:wide(t)>.6?5:namche(t)>.5?3:swap(t)>.5?2.1:5
})
