export const islands=[
 {x:0,z:6,y:0,r:18,name:'初风屿',title:'日之钟',land:[0,-4],start:[0,15]},
 {x:-38,z:-22,y:3,r:15,name:'月见庭',title:'月之钟',land:[-38,-25],start:[-32,-15]},
 {x:35,z:-26,y:6,r:17,name:'星眠崖',title:'星之钟',land:[35,-31],start:[29,-19]},
 {x:0,z:-64,y:9,r:20,name:'鲸之门',title:'鲸之门',land:[6,-72],start:[0,-52]},
 {x:45,z:14,y:1,r:11,name:'花岸',title:'花岸宝匣',land:[46,13],start:[40,16]}
]
export const bells=['日','月','星'], pads=[[-45,-20],[-37,-15],[-31,-23]], sequence=[1,2,0]
export const trees=[
 [-10,16,1.24,'pink'],[10,10,1.26,'green'],[13,8,.65,'gold'],[-12,6,.72,'green'],[-9,-5,.86,'green'],[7,-6,.73,'pink'],[14,0,.72,'green'],[-5,20,.72,'green'],
 [-48,-28,1.2,'pink'],[-32,-31,.8,'pink'],[-42,-12,.87,'pink'],[-47,-15,.65,'green'],[-37,-34,.8,'pink'],[-28,-26,.76,'pink'],
 [22,-31,1.15,'gold'],[27,-37,.67,'green'],[42,-17,1.1,'gold'],[46,-20,.6,'gold'],[46,-32,.83,'green'],[38,-40,.8,'green'],
 [-14,-66,1.18,'pink'],[13,-58,1.1,'pink'],[-4,-76,.9,'green'],[-16,-59,.74,'green'],[-12,-74,.7,'gold'],[15,-68,.76,'green'],
 [50,9,1.1,'pink'],[41,8,.68,'pink'],[47,21,.83,'gold']
].map(([x,z,s,type])=>({x,z,s,type}))
export const landmarks=[['camp',-7,4,.28],['arch',-6,-7,.41],['pillar',6,3,0],['pillar',-4,11,.44,.55],['pillar',-6,12,-.4,.85],
 ['arch',-31,-16,.73,.92],['pillar',-44,-26,0],['pillar',-42,-27,.4,.75],['arch',27,-22,-.8],['pillar',39,-36,0],['pillar',41,-34,.28,.68],['arch',0,-51,0,1.3],
 ['pillar',-7,-65,0,1.35],['pillar',7,-65,0,1.35],['pillar',5,-55,0,.8],['pillar',-5,-55,0,.8],['pillar',42,18,0,.8]]
export const links=[[0,1],[0,2],[1,3],[2,3],[0,4],[4,2]]
export const winds=[]
for(const [a,b] of links) for(const [c,d] of [[a,b],[b,a]]){
 const f=islands[c],g=islands[d],dx=g.x-f.x,dz=g.z-f.z,dist=Math.hypot(dx,dz)
 winds.push({x:f.x+dx*(f.r-2.2)/dist,z:f.z+dz*(f.r-2.2)/dist,dx:dx/dist,dz:dz/dist,from:c,to:d})
}
export const dist=(x,z,q,r)=>Math.hypot(q-x,r-z)
export const at=(x,z)=>islands.findIndex(i=>(i.x-x)**2+(i.z-z)**2<=i.r**2)
export function top(i,x,z){
 const u=(x-i.x)/i.r,v=(z-i.z)/i.r,d=u*u+v*v
 return i.y+Math.min(1,d*2)*(.42*Math.sin(.32*x)*Math.cos(.35*z)+.24*Math.cos(.4*z-.2*x))-.74*d*d*d
}
export const height=(x,z)=>{const i=at(x,z);return i<0?null:top(islands[i],x,z)}
export const crystals=[]
for(const [x,z] of [[0,12],[0,8],[0,4],[-4,1],[6,8],[5,-3],[-8,10],[-11,2],[-34,-19],[-39,-13],[-46,-23],[-45,-29],[-33,-28],[-28,-20],[31,-20],[27,-28],[40,-33],[39,-17],[36,-37],[43,-24],[0,-55],[5,-60],[-5,-60],[-10,-69],[10,-69],[42,11],[44,8],[50,16],[44,20],[48,10]])crystals.push({x,z})
export const foes=[[30,-24],[40,-28],[35,-19],[0,-64]]
export const goods=[['丹霞','随初风出发时系上的赤色长巾。',0,'#e44934'],['碧潮','海青色围巾与晴空色披肩。',45,'#21bdb0'],['鸢尾','暮紫色围巾与星夜色衣摆。',85,'#a274e3']]
export const operations={dailyStardust:12,featherPrice:25,featherMax:3,fragmentValue:3,bellReward:15,chestReward:35,enemyReward:6,bossReward:30}
