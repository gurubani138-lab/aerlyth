import * as T from './three.module.min.js'
const {PI,sin,cos}=Math
const clamp=(v,m)=>Math.max(-m,Math.min(m,v))
const curve=new T.CatmullRomCurve3([
 [0,14,19],[-19,14,10],[-39,16,-14],[-57,17,-33],[-32,22,-55],[0,25,-86],[34,20,-64],[55,22,-29],[43,16,9],[36,16,32],[10,12,38],[-19,15,20],[-24,17,-4],[4,17,-22],[23,21,-48],[8,29,-65],[-18,24,-46],[-7,16,-16],[0,14,8]
].map(p=>new T.Vector3(...p)))
curve.arcLengthDivisions=640
export const ringCount=16,minScore=10
export function race(day){
 let seed=Number(day.split('-').map(n=>n.padStart(2,'0')).join(''))
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 let hoops=Array.from({length:ringCount},(_,i)=>{
  const u=(i+1)/(ringCount+.5),pos=curve.getPointAt(u),t=curve.getTangentAt(u),yaw=Math.atan2(-t.x,-t.z)
  const x=i===0?0:(rand()-.5)*9,y=i<2?0:(rand()-.5)*5.6
  pos.x+=cos(yaw)*x;pos.z-=sin(yaw)*x;pos.y+=y
  return {x,y,yaw,pos,u}
 })
 return {day,hoops,hit:0,current:0,elapsed:-2.5,duration:48,x:0,y:0,done:false}
}
export function fly(g,dt,input,event){
 const r=g.race,p=g.p
 if(!r||r.done)return
 r.elapsed+=dt;g.t+=dt
 const u=Math.min(1,Math.max(r.elapsed/r.duration,0))
 const pos=curve.getPointAt(u),t=curve.getTangentAt(u),yaw=Math.atan2(-t.x,-t.z)
 const look=curve.getPointAt(Math.min(1,u+.025))
 r.x=clamp(r.x+(input.x||0)*dt*7.8,6.5)
 r.y=clamp(r.y-(input.z||0)*dt*5.8,4.25)
 p.x=pos.x+cos(yaw)*r.x;p.z=pos.z-sin(yaw)*r.x;p.y=pos.y+r.y-1.1
 p.face=yaw-(input.x||0)*.23
 g.yaw=u<.999?Math.atan2(pos.x-look.x,pos.z-look.z):yaw
 g.pitch=Math.max(-.115,Math.min(.32,.085-t.y*.6))
 p.speed=1;p.ground=false;p.glide=true;p.climb=false;p.attack=p.dodge=p.hurt=0
 g.battle=false
 for(const a of g.mobs)a.live=false
 let a=r.hoops[r.current]
 if(a&&a.u<=u){
  if(Math.hypot(a.x-r.x,a.y-r.y)<=2.89){
   r.hit++;event('sound','pickup');event('burst',p.x,p.y+1,p.z,25,2);event('msg','穿环成功  ·  '+r.hit+' / '+ringCount)
  }else {event('sound','wrong');event('msg','错过一环，继续飞！')}
  r.current++
 }
 if(u>=1){
  r.done=true
  const save=g.save
  r.award=r.hit>=minScore&&r.day!==save.raceDay
  save.raceBest=Math.max(save.raceBest||0,r.hit)
  if(r.award){save.money+=25;save.raceDay=r.day}
  event('sound','win');event('save');event('finish')
 }
}
