// Australian Camp to Mardi Himal Base Camp: up through the rhododendron forest and then along the ridge, with
// Annapurna South on the left and Machhapuchhre ahead. The land is real (trails/land.json, build-treks.py).
import {trek,street,over,smooth,line,zone,fbm} from './common.js'
import {HEIGHT,PATH} from './mardi-heights.js'

const start=t=>zone(t,-90,58,8),deurali=t=>zone(t,186,232,8),forestCamp=t=>zone(t,424,476,8),low=t=>zone(t,702,748,8),badal=t=>zone(t,852,884,8),highCamp=t=>zone(t,1046,1102,8),view=t=>zone(t,1246,1288,8),base=t=>zone(t,1440,1600,10)
const wide=t=>Math.max(start(t),deurali(t),forestCamp(t),low(t),badal(t),highCamp(t),view(t),base(t))
const forest=t=>smooth(40,78,t)*smooth(1010,860,t),high=t=>smooth(900,1040,t),snow=t=>smooth(1180,1460,t)*.42,scree=t=>smooth(1300,1460,t)*.45
const Y='#e8b92e',W='#e9e7de'

export default trek({
 id:'mardi',name:'Mardi Himal Base Camp',from:'Australian Camp',HEIGHT,PATH,far:['massif_mardi','massif_mardi_n'],START:-46,END:1462,T_MIN:-160,T_MAX:1640,walkEnd:1484,sunTurn:-20,sunTurns:{evening:-30},deepSky:.7,
 layers:{snow:'snow'},
 wide,forest,high,snow,scree,steps:t=>Math.max(zone(t,262,420,8),zone(t,516,690,8),zone(t,940,1040,8)*.4,zone(t,1108,1240,8)),
 // Below Forest Camp the path crosses a hillside; from there on both sides fall away.
 rise:line([-140,56,80,180,236,300,418,430,472,490,540,696,706,744,760,845,856,880,900,1040,1050,1098,1115,1240,1250,1286,1300,1400,1442,1500],[.05,.05,.34,.22,.12,.36,.26,.05,.03,-.12,-.42,-.36,-.06,-.06,-.5,-.42,-.08,-.08,-.5,-.42,-.06,-.06,-.52,-.46,-.08,-.08,-.5,-.2,.03,.05]),
 drop:line([-140,60,200,430,480,700,850,1060,1250,1440,1500],[20,30,34,34,40,42,44,42,46,26,16]),gorge:line([-140,200,480,900,1300,1460],[44,52,58,56,58,44]),farBank:()=>-.12,
 bumps:line([-100,56,90,420,430,474,500,700,745,860,1040,1098,1120,1250,1290,1400,1445,1500],[.15,.15,.8,.8,.2,.2,.8,.3,.3,.6,.3,.3,.7,.3,.4,.7,.3,.4]),
 sideStreams:[{t0:343,t1:345,from:70,to:-46,width:1.8}],water:t=>zone(t,320,370,16)*.6,
 stops:[{t:-44,name:'Australian Camp'},{t:206,name:'Pitam Deurali'},{t:446,name:'Forest Camp'},{t:722,name:'Low Camp'},{t:866,name:'Badal Danda'},{t:1072,name:'High Camp'},{t:1266,name:'Upper viewpoint'},{t:1466,name:'Mardi Himal Base Camp'}],
 short:{'Australian Camp':'Start','Pitam Deurali':'Deurali','Forest Camp':'Forest','Low Camp':'Low','Badal Danda':'Badal','High Camp':'High','Upper viewpoint':'View','Mardi Himal Base Camp':'MHBC'},
 altitudes:[[-160,2050],[0,2060],[206,2130],[446,2550],[722,2990],[866,3210],[1072,3580],[1266,4200],[1466,4500],[1700,4500]],
 places:[[-200,'Australian Camp'],[60,'Trail to Pitam Deurali'],[184,'Pitam Deurali'],[236,'Rhododendron forest'],[422,'Forest Camp'],[480,'Forest ridge'],[700,'Low Camp'],[752,'Ridge trail'],[850,'Badal Danda'],[888,'Ridge above the clouds'],[1044,'High Camp'],[1104,'Mardi ridge'],[1244,'Upper viewpoint'],[1290,'Mardi ridge'],[1436,'Mardi Himal Base Camp']],
 signs:[['sign_start','lake_sign',['WELCOME TO',2,W],['AUSTRALIAN CAMP',3],['2,060 m',2.3],['Mardi Himal Trek',1.6,W]],['sign_forest','shree_sign',['FOREST CAMP',2],['2,550 m',1.7]],['sign_low','shree_sign',['LOW CAMP',2],['2,990 m',1.7]],['sign_badal','shree_sign',['BADAL DANDA',2],['3,210 m',1.7]],['sign_high','shree_sign',['HIGH CAMP',2],['3,580 m',1.7]],['sign_view','shree_sign',['UPPER VIEWPOINT',2],['4,200 m',1.7]],['sign_mardi','abc_sign',['Namaste',1.4,W],['MARDI HIMAL BASE CAMP',2.8],['4,500 m',1.8,W]]],
 // Summits as they stand in the game (printed by build-treks.py): name, real height, side, t, height.
 views:[['Low Camp','Annapurna South and Hiunchuli from Low Camp',1.5,['Annapurna South',7219,-2146,1633,819],['Hiunchuli',6441,-1355,1946,662]],['High Camp','Machhapuchhre from High Camp',1.1,['Machhapuchhre',6993,382,2699,758],['Mardi Himal',5587,382,2049,486]],['Mardi Himal Base Camp','Machhapuchhre',1,['Machhapuchhre',6993,382,2699,758]]],
 buildings:[...street(-84,52,['lodge_blue','house_b','lodge_teal','house_a'],{free:[[-30,-6,1]]}),...street(190,230,['lodge_teal','house_b']),...street(428,472,['lodge_blue','lodge_green','lodge_teal']),...street(706,746,['lodge_blue','lodge_teal']),['lodge_teal',868,8.6],...street(1050,1100,['lodge_blue','lodge_green','lodge_teal','stone_lodge']),['stone_lodge',1268,-8.6],['tea_stall',1262,7],['stone_hall',1452,-9]],
 things:[['sign_start',-22,3.8,-.4,[2,.3]],['chorten',12,-5,1.3,[2.9,2.9],.05,[4,4]],['camp_map',50,3.6,-.4,[2.7,.3]],['sign_forest',424,-3.2,.4,[1.2,.2]],['sign_low',700,3.2,-.35,[1.2,.2]],['sign_badal',850,-3,.4,[1.2,.2]],['sign_high',1044,3,-.35,[1.2,.2]],['sign_view',1246,3,-.35,[1.2,.2]],['mani_short',238,3,Math.PI/2,[5.4,1.5]],['log_bridge',340,0,0,null,0],
  ['sign_mardi',1476,3.6,-.3,[3.4,.4],0],['flag_cairn',1480,-4,0,[1.7,1.7]],['flag_cairn',1488,2.6,1,[1.7,1.7]],['flag_shrine',1468,6.6,-1.3,[2.6,2]],
  ...[[770,2],[912,-2.1],[964,2.2],[1012,-2.2],[1130,2.1],[1188,-2.2],[1310,2.2],[1346,-2.3],[1392,2.4],[1424,-2.6]].map(([t,d],i)=>['cairn',t,d,i,[1.2,1.2]]),
  ...[[1108,5.6,'tent_orange'],[1112,-6,'tent_yellow'],[1444,7,'tent_yellow'],[1450,10,'tent_orange'],[1458,-15,'tent_yellow']].map(([t,d,n],i)=>[n,t,d,i,[3,2.8]])],
 props:[[-52,3.5,'firewood',.1],[-10,-3.5,'bench',1.57],[30,3.5,'bench',-1.57],[150,2.4,'bench',-1.57],[212,-3.5,'bench',1.57],[300,2.4,'bench',-1.57],[440,3.5,'firewood',0],[456,-3.5,'doko',1],[600,2.3,'bench',-1.57],[716,-3.5,'bench',1.57],[734,3.4,'firewood',0],[872,-3.2,'bench',1.57],[1068,-3.6,'bench',1.57],[1088,3.5,'firewood',0],[1276,3.2,'bench',-1.57]],
 rows:[['snow_pole',1296,1436,20,2],['darchor_multi',-60,30,18,4.6],['darchor_white',1058,1096,12,-4.6]],
 scatter:[[['juniper'],930,1250,2.8,30,80,.6,1.5],[['juniper'],930,1250,-30,-2.8,80,.6,1.5],[['rhodo_a','rhodo_b'],884,1000,-26,-5,22,.4,.6],[['rhodo_a','rhodo_b'],884,1000,5,26,22,.4,.6]],
 flags:[over(-30,22),over(6,20),over(196,20),over(436,22),over(712,20),over(856,18),[[862,-2.4,3.4],[846,-9,2.4],.6,2],over(1060,22),over(1254,20),[[1258,-2.6,3.4],[1284,3,3.2],1],[[1476,3.6,2.6],[1480,-4,1.7],.4,0],[[1480,-4,1.7],[1488,2.6,1.7],.3,0],[[1468,6.6,2.9],[1476,3.6,2.6],.4,0],[[1480,-4,1.7],[1462,-12,2.4],.6,2],[[1488,2.6,1.7],[1496,12,2.4],.5,2]],
 kinds:(t,pick,r)=>t<420?pick(['rhodo','rhodo','bamboo','pine']):t<760?pick(['rhodo','rhodo','fir','rhodo','birch']):pick(['rhodo','birch','fir','rhodo']),
 treeEnd:1000,shrubEnd:1180,tint:{tussock:[.92,.86,.8],juniper:[.8,.92,.7]},
 // Clouds that lie in the valleys under the ridge.
 clouds:{from:640,to:1640,under:58},
 shape(y,{t,ad,x,z}){return y+smooth(700,900,t)*smooth(20,60,ad)*fbm(x*.03,z*.03,3)*7},
 noTree:(t,d)=>start(t)>.1&&Math.abs(d)<26||Math.abs(d)<13&&wide(t)>.1,
 sideRoom:t=>base(t)>.6?8:wide(t)>.6?5:1.9,rightRoom:t=>base(t)>.6?8:wide(t)>.6?5:t>480?2:4
})
