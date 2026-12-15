import {islands,trees,bells,at,height,dist,pads,sequence,winds,landmarks,foes,crystals,operations as op} from './atlas.js'
const {sin,cos,max,min,PI,abs}=Math,cl=(x,a,b)=>max(a,min(b,x)),angle=(x,z)=>Math.atan2(-x,-z)
function turn(a,b){return Math.atan2(sin(b-a),cos(b-a))}
export function fresh(wallet={}){
 const {outfit=0,owned=[0],money=0,rank=0,claimed='',best=0,wins=0,raceDay="",raceBest=0}=wallet
 return {outfit,owned,money,rank,claimed,best,wins,raceDay,raceBest,here:0,visited:[0],bells:[false,false,false],pads:[],picked:[],defeated:[false,false,false,false],chest:false,cleared:false,sec:0,potions:3}
}
export function timeFmt(s){return Math.floor(s/60)+':'+String(Math.floor(s)%60).padStart(2,'0')}
const blocks=trees.map(({x,z,s})=>[x,z,.25+s*.38]).concat(landmarks.filter(l=>l[0]==='pillar'||l[0]==='camp').map(([t,x,z,,s])=>[x,z,t==='camp'?1.65:1.02*(s||1)]))
for(const [t,x,z,r,s=1] of landmarks)if(t==='arch')for(const a of [-2,2])blocks.push([x+cos(r)*s*a,z-sin(r)*s*a,.6*s])
for(let i=0;i<3;i++)blocks.push([...islands[i].land,.83])
blocks.push([46,13,.91])
const arriving=(a,b)=>winds.find(o=>o.from===a&&o.to===b)
export function journey(save,event){
 const p={x:0,y:0,z:0,st:100,hp:100,ground:true,glide:false,speed:0,face:0}
 const mobs=foes.map(([x,z],i)=>({x,z,i,y:height(x,z)+1.25,live:false,max:i===3?14:3,hp:i===3?14:3,wait:i===3?1.12:.86,rad:i===3?4.7:2.7,charge:0,cd:1.2+i*.21,hurt:0,stun:0}))
 const g={p,mobs,save,t:0,yaw:0,pitch:.17,zoom:5.45,enter,step,action,context,target,quest,mark:0,battle:false,wind:null,assist:0}
 const sound=(k,n=0)=>event('sound',k,n),msg=s=>event('msg',s),write=()=>event('save'),burst=(o,n,k)=>event('burst',o.x,o.y+.85,o.z,n,k)
 let stepTime=0,lastRun=0,deadTime=0,hitQueued=false
 function enter(id,quiet=false){
  const l=islands[id],[x,z]=l.start
  save.here=id;g.yaw=angle(l.land[0]-x,l.land[1]-z);g.pitch=id===0?.088:.18
  Object.assign(p,{x,y:height(x,z),z,face:g.yaw,st:100,hp:100,ground:true,glide:false,speed:0,climb:false,vy:0,hurt:0,guard:1,dodge:0,attack:0,cd:0,dodgeCD:0,jump:0,climbTime:0,combo:0})
  g.wind=null;g.assist=0;g.mark=0;g.battle=false;deadTime=0;hitQueued=false
  if(!save.visited.includes(id))save.visited.push(id)
  if(!quiet){event('place',l.name);write()}
 }
 enter(save.here,true)
 function near(q,r){return dist(p.x,p.z,...q)<r}
 function context(){
  if(!p.ground)return null
  let i=save.here
  if(i===0&&near([-7,4],3.65))return ['shop','造访风物商店']
  if(i===1&&save.pads.length<3)for(let j=0;j<3;j++)if(near(pads[j],2.42))return ['pad','点亮「'+bells[j]+'」符文',j]
  if(i===4&&near([46,13],3.15)&&!save.chest)return ['chest','开启花岸宝匣']
  if(i<3&&near(islands[i].land,3.5))return ['bell',save.bells[i]?'聆听钟声 · 补给':'敲响'+islands[i].title,i]
  if(i===3&&near(islands[3].land,4.1))return ['gate',save.cleared?'重听鲸歌':'唤醒云鲸']
  for(const w of winds)if(w.from===i&&near([w.x,w.z],2.64))return ['wind','乘风前往'+islands[w.to].name,w]
  return null
 }
 function use(){
  const cur=context();if(!cur)return
  const [kind,,n]=cur
  if(kind==='shop')return event('shop')
  if(kind==='wind'){
   g.wind=n;g.assist=1.05;g.yaw=p.face=angle(n.dx,n.dz);g.pitch=.27
   p.st=100;p.ground=false;p.glide=true;p.vy=16.5;p.dodge=0;p.attack=0
   sound('gust');burst(p,24,2);return
  }
  if(kind==='pad'){
   if(n===sequence[save.pads.length]){
    save.pads.push(n);sound('bell',n);burst(p,16,2)
    msg(save.pads.length===3?'三枚符文共鸣了，去敲响月之钟':'「'+bells[n]+'」已点亮  ·  '+save.pads.length+' / 3')
   }else{save.pads=[];sound('wrong');msg('符文熄灭了。先月升，再星现，最后日出。')}
  }
  if(kind==='chest'){save.chest=true;save.money+=op.chestReward;save.potions=3;sound('gate');burst(p,35,0);msg('花岸宝匣  ·  星砂 +'+op.chestReward+'，药露已补满')}
  if(kind==='bell'){
   if(n===1&&save.pads.length!==3)return msg('钟身刻着「月升，星现，日出」。依次点亮地面符文。')
   if(n===2&&save.defeated.slice(0,3).includes(false))return msg('黑雾缠绕着风钟，先击退三只守卫')
   p.hp=100;p.st=100;save.potions=3;sound('bell',n);burst(p,38,2)
   if(!save.bells[n]){
    save.bells[n]=true;save.money+=op.bellReward
    msg(islands[n].title+'已鸣响  ·  星砂 +'+op.bellReward+(save.bells.every(Boolean)?'  ·  鲸之门已开启':''))
   }else msg('钟声治愈了你，药露已补满')
  }
  if(kind==='gate'){
   if(!save.bells.every(Boolean))return msg('还需要敲响三座风钟')
   if(!save.defeated[3])return msg('击退长夜之瞳，解开封印')
   if(!save.cleared){
    save.best=min(save.best||Infinity,Math.ceil(save.sec));save.cleared=true;save.wins++
   }
   sound('win');burst(p,60,2);write();event('end')
  }
  write()
 }
 function action(kind){
  if(deadTime>0)return
  if(kind==='use')return use()
  if(kind==='heal'){
   if(p.hp>=100)return msg('生命已满')
   if(!save.potions)return msg('药露用尽，回到已敲响的风钟处补给')
   p.hp=min(100,p.hp+55);save.potions--;burst(p,12,2);sound('heal');write();return
  }
  if(kind==='roll'&&p.st>=18&&p.ground&&p.dodgeCD<=0){
   p.dodge=.33;p.dodgeCD=.76;p.guard=.43;p.st-=18;sound('dodge');burst(p,7,2)
   if(!p.speed&&g.battle)p.face+=PI
  }
  if(kind==='jump'){
   if(p.climb||p.dodge>0)return
   if(p.ground){p.vy=8.8;p.ground=false;p.jump=.24;sound('jump')}
   else if(p.st>0){
    p.glide=!p.glide;p.vy=max(p.vy,-2.5);if(p.glide)sound('glide');else{g.wind=null;g.assist=0}
   }
  }
  if(kind==='hit'&&p.cd<=0&&p.dodge<=0&&p.ground){
   const e=nearest(6)
   if(e)p.face=angle(e.x-p.x,e.z-p.z)
   p.combo=g.t-lastRun<1.1?(p.combo+1)%3:0;lastRun=g.t
   p.cd=.48;p.attack=.45;hitQueued=true;sound('swing')
  }
 }
 function nearest(r,any=false){
  let a
  for(const m of mobs)if((m.live||any&&!save.defeated[m.i]&&m.i!==3)){
   const d=dist(p.x,p.z,m.x,m.z)
   if(d<r){r=d;a=m}
  }
  return a
 }
 function strike(){
  for(const m of mobs)if(m.live&&dist(p.x,p.z,m.x,m.z)<(m.i===3?4.24:3.65)&&abs(p.y-m.y)<3.4){
   let damage=p.combo===2?2:1;m.hp=max(0,m.hp-damage);m.hurt=1;burst(m,9,0);sound('hit')
   event('damage',m,damage)
   if(!m.hp){
    m.live=false;save.defeated[m.i]=true;const reward=m.i===3?op.bossReward:op.enemyReward
    save.money+=reward;burst(m,20,2);msg((m.i===3?'封印消散':'守卫已退散')+'  ·  星砂 +'+reward);write()
   }
  }
 }
 function combat(dt){
  g.battle=false
  for(const m of mobs){
   const boss=m.i===3,k=boss?3:2
   m.live=!save.defeated[m.i]&&(!boss||save.bells.every(Boolean))
   if(!m.live)continue
   const d=dist(p.x,p.z,m.x,m.z),aggro=save.here===k&&p.y<islands[k].y+4&&d<(boss?23:14)
   m.hurt=max(0,m.hurt-dt*3.5)
   if(!aggro){m.charge=0;m.x=foes[m.i][0];m.z=foes[m.i][1];m.y=height(m.x,m.z)+(boss?1.9:1.25);continue}
   g.battle=true;m.cd-=dt
   if(m.charge>0){
    m.charge-=dt
    if(m.charge<=0){
     burst(m,12,1);m.cd=boss&&m.hp<7?.62:1.38
     if(d<m.rad&&p.guard<=0&&p.y<height(m.x,m.z)+1.68){
      p.hp=max(0,p.hp-(boss?23:12));p.hurt=1;p.guard=.87;sound('hurt');burst(p,8,1)
      if(!p.hp){deadTime=.62;return}
     }
    }
   }else if(d<(boss?3.96:2.4)&&m.cd<=0){
    m.charge=m.wait;sound('foe')
   }else if(d>(boss?2.4:1.42)){
    const dy=(boss?2.5:1.76)*dt/d
    let x=m.x+(p.x-m.x)*dy,z=m.z+(p.z-m.z)*dy
    if(at(x,z)===k){m.x=x;m.z=z}
   }
   m.y=height(m.x,m.z)+(boss?1.9:1.25)
  }
 }
 function step(dt,input){
  g.t+=dt;if(!save.cleared)save.sec+=dt
  if(deadTime>0){
   deadTime-=dt
   if(deadTime<=0){enter(save.here);save.potions=max(1,save.potions);msg('风灵将你送回了安全处')}
   return
  }
  for(const k of ['guard','attack','dodge','cd','dodgeCD','jump'])p[k]=max(0,p[k]-dt)
  p.hurt=max(0,p.hurt-dt*2.1)
  if(hitQueued&&p.attack<.295){strike();hitQueued=false}
  if(input.hit)action('hit')
  g.yaw+=dt*(input.lookX||0)*1.98;g.pitch=cl(g.pitch+dt*(input.lookY||0)*1.25,-.54,1.05)
  let {x=0,z=0}=input,len=Math.hypot(x,z);if(len>1){x/=len;z/=len;len=1}
  let dx=x*cos(g.yaw)+z*sin(g.yaw),dz=-x*sin(g.yaw)+z*cos(g.yaw)
  if(p.climb){
   p.y+=dt*4.4;p.st=max(0,p.st-13*dt);p.climbTime-=dt
   if(p.climbTime<=0||p.y>=height(p.x,p.z)){p.climb=false;p.y=height(p.x,p.z);p.ground=true}
   return
  }
  if(g.wind){
   const w=g.wind;g.assist-=dt
   if(g.assist<0&&len>.25&&(dx*w.dx+dz*w.dz)<.55)g.wind=null
   else{
    const goal=islands[w.to],d=dist(p.x,p.z,goal.x,goal.z)
    if(d<goal.r*.66){g.wind=null;p.glide=false;p.vy=min(-2,p.vy);dx=dz=len=0}
    else {dx=w.dx;dz=w.dz;len=1;g.yaw+=turn(g.yaw,angle(dx,dz))*min(dt*1,1)}
   }
  }
  let speed=p.ground?6.25:p.glide?(g.wind?11.7:9.75):6.8
  if(p.dodge>0){dx=-sin(p.face);dz=-cos(p.face);speed=13.6}
  else if(p.attack>.16){speed*=.29}
  else if(len>.07)p.face+=turn(p.face,angle(dx,dz))*min(1,dt*15)
  p.speed=len
  let nx=p.x+dx*dt*speed,nz=p.z+dz*dt*speed
  if(p.ground||p.y<(height(nx,nz)??-50)+2)for(const [x,z,r] of blocks){
   const d=dist(nx,nz,x,z);if(d<r&&d>.001){nx=x+(nx-x)*r/d;nz=z+(nz-z)*r/d}
  }
  let ground=height(nx,nz)
  if(ground!==null&&p.y<ground-.64&&!p.ground){
   if(p.y>ground-4.8&&p.st>10){
    p.climb=true;p.glide=false;p.climbTime=1.3;p.vy=0;g.wind=null;msg('攀上崖沿')
   }else{nx=p.x;nz=p.z;ground=height(nx,nz)}
  }
  p.x=nx;p.z=nz
  if(p.climb)return
  if(ground===null&&p.ground){p.ground=false;p.vy=0;p.glide=p.st>0;if(p.glide)sound('glide')}
  if(!p.ground){
   p.vy-=dt*(g.wind?11.5:22)
   if(p.glide){
    p.st=max(0,p.st-dt*(g.wind?6:11)/(1+.24*save.rank))
    if(p.st<=0){p.glide=false;g.wind=null}
    p.vy=max(p.vy,g.wind?-1.5:-1.78)
   }
   p.y+=p.vy*dt
   if(ground!==null&&p.y<=ground&&p.vy<=0){p.y=ground;p.ground=true;p.glide=false;g.wind=null;p.vy=0;burst(p,5,0);sound('step')}
   if(p.y<islands[save.here].y-13){sound('fall');enter(save.here,true);msg('被云鲸托起，已返回落脚点');return}
  }
  if(p.ground){
   p.y=height(p.x,p.z)
   const where=at(p.x,p.z)
   if(where!==save.here&&where>=0){
    save.here=where;if(!save.visited.includes(where))save.visited.push(where);event('place',islands[where].name);write()
   }
   if(!p.dodge)p.st=min(100,p.st+dt*30)
   if(len>.1&&(stepTime-=dt)<0){sound('step');stepTime=.34}
  }
  for(let i=0;i<crystals.length;i++){
   if(save.picked.includes(i))continue
   const {x,z}=crystals[i]
   if(dist(p.x,p.z,x,z)<1.44&&abs(p.y-height(x,z))<2.1){
    save.money+=op.fragmentValue;save.picked.push(i);sound('pickup');burst(p,10,0);event('collect');write()
   }
  }
  combat(dt)
 }
 function goal(){
  const i=save.here
  if(i<3&&!save.bells[i])return i
  if(i===4&&!save.chest)return 4
  if(save.cleared)return save.chest?null:4
  let j=save.bells.findIndex(a=>!a)
  return j<0?3:j
 }
 function target(){
  const i=save.here,d=goal()
  if(d===null)return null
  if(i!==d){
   if(!p.ground||g.wind)return islands[g.wind?.to??d].land
   let next=arriving(i,d)||arriving(i,0)||arriving(i,1)||arriving(i,2)
   return [next.x,next.z]
  }
  if(i===1&&save.pads.length<3)return pads[sequence[save.pads.length]]
  if(i===2){let m=nearest(100,true);if(m&&m.i<3)return [m.x,m.z]}
  if(i===3&&!save.defeated[3])return [mobs[3].x,mobs[3].z]
  return islands[i].land
 }
 function quest(){
  const n=save.bells.filter(Boolean).length,i=save.here,d=goal()
  const title=n<3?'唤醒风钟  ·  '+n+' / 3':save.cleared?'云海巡游':'最后的鲸歌'
  let text=''
  if(g.wind)text='正在飞往'+islands[g.wind.to].name
  else if(d===null)text='星砂结晶  '+save.picked.length+' / '+crystals.length
  else if(i!==d){
   const w=target(),m=winds.find(k=>k.x===w[0]&&k.z===w[1])
   text='前往'+islands[d].name+(m&&m.to!==d?'，经'+islands[m.to].name:'')
  }else if(i===1&&save.pads.length<3)text='依次点亮月、星、日  '+save.pads.length+' / 3'
  else if(i===2&&save.defeated.slice(0,3).includes(false))text='击退守卫  '+save.defeated.slice(0,3).filter(Boolean).length+' / 3'
  else if(i===3&&!save.defeated[3])text='击退长夜之瞳'
  else text=i===4?'开启花岸宝匣':i===3?'在鲸之门前唤醒云鲸':'敲响'+islands[i].title
  return [title,text]
 }
 return g
}
