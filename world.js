import * as T from './three.module.min.js'
import {islands as land, height, top, trees, winds, crystals, landmarks, pads, dist, at} from './atlas.js'
import {createHero} from './hero.js'
import {temple} from './temple.js'
import {whale,flock,wisp} from './creatures.js'
import {createFlora} from './flora.js'
import {lightFlora} from './lightflora.js'
import {raster} from './raster.js'
const {sin,cos,PI,max,min,abs,sqrt}=Math,TAU=PI*2
const vec=(...p)=>new T.Vector3(...p),cl=(n,a,b)=>Math.max(a,Math.min(b,n))
const material=(color,lit=false)=>new (lit?T.MeshLambertMaterial:T.MeshBasicMaterial)({color,side:T.DoubleSide})
function add(parent,geo,mat,x=0,y=0,z=0){
 let o=new T.Mesh(geo,mat);o.position.set(x,y,z);parent.add(o);return o
}
const torus=(r,w,s=36)=>new T.TorusGeometry(r,w,5,s)
const cyl=(a,b,h,n=8)=>new T.CylinderGeometry(a,b,h,n)
const shadowMat=new T.MeshBasicMaterial({color:0x255744,side:T.DoubleSide,opacity:.45,transparent:true,depthWrite:false})
function flat(parent,g,m,x,y,z){let o=add(parent,g,m,x,y,z);o.rotation.x=-PI/2;return o}
function landscape(scene,soft){
 let seed=81;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const rockMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
 const grassMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const colors=new Map(),col=v=>{if(!colors.has(v))colors.set(v,new T.Color(v));return colors.get(v)}
 const rockColors=[0x566c74,0x506572,0x699092,0x627b7d,0x707976,0x576570,0x527176]
 const waterfall=[]
 function island(o,id){
  const near=id>=0,n=near?68:18,rings=near?24:2
  let p=[],c=[],inds=[]
  function pt(x,y,z,rgb){let i=p.length/3;p.push(x,y,z);c.push(rgb.r,rgb.g,rgb.b);return i}
  function tri(a,b,d){inds.push(a,b,d)}
  function band(prev,more){for(let i=0;i<n;i++){const j=(i+1)%n;tri(prev[i],prev[j],more[j]);tri(more[j],more[i],prev[i])}}
  function bake(m){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(inds);g.computeVertexNormals()
   const obj=add(scene,g,m);obj.receiveShadow=near;obj.userData.ground=m===grassMat;p=[];c=[];inds=[];return obj
  }
  let prev=[]
  for(let k=0;k<=rings;k++){
   let list=[]
   for(let j=0;j<n;j++){
    const a=j/n*TAU, r=o.r*k/rings,x=o.x+r*cos(a),z=o.z+r*sin(a),y=top(o,x,z),v=sin(x*.53+z*.18)*.23+cos(z*.65)*.18+.47+rand()*.1
    let tint=col(0x6da949).clone().lerp(col(0xb7d85b),cl(v,0,1))
    if(near){
     let shade=1
     for(const l of trees)if(abs(l.x-x)<10&&abs(l.z-z)<10){
      const dx=x-l.x,dz=z-l.z
      shade=min(shade,.62+.38*cl(((dx-2.6*l.s)**2+(dz+1.6*l.s)**2)/(14*l.s*l.s),0,1),.4+.6*cl((dx*dx+dz*dz)/5,0,1))
     }
     for(const [,bx,bz] of landmarks)shade=min(shade,.55+.45*cl(((x-bx-1)**2+(z-bz+.8)**2)/11,0,1))
     const road=id===0?abs(x-.7*sin(z*.5)):id===3?abs(x):10
     if(road<2.0)tint.lerp(col(0xefca89),cl((1.6-road)*.6+rand()*.17,0,.85))
     tint.multiplyScalar(shade)
    }
    list.push(pt(x,y,z,tint))
   }
   if(k)band(prev,list);prev=list
  }
  bake(grassMat)
  for(let k=0;k<6;k++){
   let list=[]
   for(let j=0;j<n;j++){
    const a=j/n*TAU,r=o.r*([1,1.01,.97,.8,.43,.055][k]+(k?rand()*.09:0))
    const x=o.x+r*cos(a),z=o.z+r*sin(a)
    let b=k===0?top(o,x,z):o.y-.8-o.r*([0,.038,.145,.365,.72,.99][k]+rand()*(k===1?.045:.06*k))
    let tint=k===0?col(0x88ba46):k===1?col(0x548044):col(rockColors[~~(rand()*rockColors.length)]).clone().multiplyScalar(1-k*.07)
    list.push(pt(x,b,z,tint))
   }
   if(k)band(prev,list);prev=list
  }
  for(let j=0;j<(near?55:9);j++){
   const a=rand()*TAU,r=o.r*(.89+rand()*.08),h=o.r*(.17+rand()*.52),w=o.r*(.04+rand()*.11),x=o.x+r*cos(a),z=o.z+r*sin(a),y=o.y-.6-rand()*o.r*.22
   const tint=col(rockColors[~~(rand()*rockColors.length)]),up=pt(x,y,z,tint),bottom=pt(x-w*cos(a),y-h,z-w*sin(a),tint)
   for(let b=0;b<6;b++){
    const t=b*TAU/6;pt(x+w*cos(t),y-h*.28,z+w*sin(t),tint)
    tri(up,up+2+b,up+2+(b+1)%6);tri(bottom,up+2+b,up+2+(b+1)%6)
   }
  }
  bake(rockMat)
  if(id!==0&&(near||id%3===0)){
   const a=id===1?1.28:id===2?2.12:1.86
   for(let j=0;j<7;j++){
    const t=a+j*.022,d=o.r*1.003,x=o.x+d*cos(t),z=o.z+d*sin(t),l=18+rand()*13
    const ray=add(scene,cyl(.3+rand()*.3,.045,l,5),material([0xaef5fb,0x70cae9,0xe0ffff,0x8aebf9][j%4]),x,top(o,x,z)-l*.5,z)
    ray.rotation.z=cos(t)*.09;ray.rotation.x=-sin(t)*.09;ray.position.x+=l*.043*cos(t);ray.position.z+=l*.043*sin(t)
    waterfall.push([ray,l])
   }
  }
 }
 land.forEach(island)
 for(let i=0;i<29;i++){
  let a=i*2.4,r=98+rand()*86
  const o={x:r*cos(a),z:r*sin(a)-22,y:-22+rand()*55,r:3+rand()**1.5*18}
  island(o,-i-1)
  const m=material(0xdbe1cf,true)
  if(o.r>7)for(let j=0;j<4;j++){
   let h=rand()*12+3
   add(scene,cyl(.75,1.42,h,5),m,o.x+j*2.6-3,o.y+h*.47,o.z+sin(j)*3)
  }
 }
 return t=>{for(const [o,l] of waterfall){o.scale.y=1+.045*sin(t*2.6+l);o.position.y+=.0001*sin(t*3)}}
}
export function makeWorld(canvas,sky,options){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
 const render=gl?new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true}):raster(canvas)
 const soft=!gl,scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.065,255)
 scene.fog=new T.FogExp2(0xb5dffa,.0096)
 const sun=new T.DirectionalLight(0xffefd4,2.15);scene.add(sun,sun.target,new T.HemisphereLight(0xe2f5ff,0xdac6b4,1.95))
 if(gl){
  render.shadowMap.enabled=true;render.shadowMap.type=T.PCFSoftShadowMap
  sun.castShadow=true;Object.assign(sun.shadow.camera,{near:.5,far:135,left:-29,right:29,top:29,bottom:-29})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00024;sun.shadow.normalBias=.023;sun.shadow.radius=2
 }
 let low=options.quality==='low',scale=1,camHeight=3,viewWidth,viewHeight
 function resize(){
  viewWidth=innerWidth;viewHeight=innerHeight;camera.aspect=viewWidth/viewHeight;camera.fov=camera.aspect<.95?68:54;camera.updateProjectionMatrix()
  low=options.quality==='low'
  const pixels=soft?(low?380000:options.quality==='high'?1600000:910000):(low?800000:options.quality==='high'?4400000:2350000)
  const f=min(devicePixelRatio||1,sqrt(pixels/(viewWidth*viewHeight)))*scale
  render.setSize(Math.ceil(viewWidth*f),Math.ceil(viewHeight*f),false)
  if(gl){render.shadowMap.enabled=!low;sun.castShadow=!low}
 }
 resize()
 const updateFalls=landscape(scene,soft),plants=(soft?lightFlora:createFlora)(scene,land,height,trees)
 const player=createHero(), levi=whale(), birds=flock();scene.add(player.root,levi.root,birds.root)
 birds.root.position.set(6,13,-28)
 function place(a,x,z,rot=0,s=1){a.root.position.set(x,height(x,z)||0,z);a.root.rotation.y=rot;a.root.scale.setScalar(s);scene.add(a.root);return a}
 const shrines=land.slice(0,4).map((o,i)=>place(temple(i<3?'bell':'gate',i),...o.land))
 const env=landmarks.map(([name,x,z,r,s])=>place(temple(name),x,z,r,s))
 const blockers=[...trees.map(({x,z,s})=>[x,z,.52*s,4.4*s]),...landmarks.filter(a=>a[0]==='pillar'||a[0]==='camp').map(([type,x,z,,s])=>[x,z,type==='camp'?2.4:1.1,4*(s||1)]),...land.slice(0,3).map(o=>[...o.land,1.38,4.8])]
 const shadow=flat(scene,new T.CircleGeometry(.42,24),shadowMat);if(soft)shadowMat.color.set(0x657838);shadow.scale.y=.7
 const gold=material(0xffdf7c), aqua=material(0x8afff6), blue=material(0x236685,true),stone=material(0xffedbd,true),brass=material(0xd9963c,true), red=material(0xff3b23)
 const circle=new T.RingGeometry(.95,1.045,44)
 const w=windGeometry()
 function windGeometry(){
  return winds.map(o=>{
   const a=new T.Group();scene.add(a);a.position.set(o.x,height(o.x,o.z)+.08,o.z)
   const edge=add(a,cyl(1.29,1.58,.29,12),blue,0,-.13)
   const rim=flat(a,circle,brass,0,.048,0);rim.scale.setScalar(1.26)
   flat(a,circle,aqua,0,.064,0)
   const arrows=[]
   for(let i=0;i<3;i++){
    const arc=flat(a,new T.RingGeometry(.92,1.01,28,1,.4,4.35),aqua)
    arrows.push(arc)
   }
   a.rotation.y=Math.atan2(o.dx,o.dz)
   for(let i of [-1,1]){
    let v=add(a,new T.BoxGeometry(.14,.08,.76),gold,i*.25,.09,.18)
    v.rotation.y=-i*.72
   }
   return {a,arrows}
  })
 }
 const glyphs=pads.map(([x,z],i)=>{
  const group=new T.Group();scene.add(group);group.position.set(x,height(x,z),z)
  add(group,cyl(1.22,1.45,.58,12),blue,0,-.15);flat(group,circle,brass,0,.15,0)
  const m=material(0xffeb89),orb=add(group,new T.OctahedronGeometry(.35),m,0,1.3,0)
  add(group,torus(.6,.044,24),brass,0,1.3)
  if(i===0)for(let k=0;k<8;k++){const a=k*PI/4;let o=add(group,new T.OctahedronGeometry(.115),m,.76*cos(a),1.3+.76*sin(a),0);o.scale.x=1.54;o.rotation.z=a}
  if(i===1)add(group,new T.TorusGeometry(.42,.074,6,24,PI*1.45),m,0,1.3,0).rotation.z=.92
  if(i===2)for(let k=0;k<2;k++)add(group,new T.OctahedronGeometry(.14),m,0,1.3,0).scale.set(k?1:4,k?4:1,1)
  group.rotation.y=i===0?.84:i===2?-.62:PI
  return {orb,m}
 })
 const chest=new T.Group();scene.add(chest);chest.position.set(46,height(46,13),13)
 add(chest,new T.BoxGeometry(1.45,.78,.94),blue,0,.43)
 for(const x of [-.58,0,.58])add(chest,new T.BoxGeometry(.12,.87,.99),brass,x,.46)
 add(chest,new T.BoxGeometry(1.49,.13,.98),gold,0,.79)
 add(chest,new T.OctahedronGeometry(.25),aqua,0,.55,.56)
 const crystalGeo=new T.OctahedronGeometry(.235),gem=material(0xffc74b,true),mote=material(0xfff7ae)
 const gems=crystals.map(({x,z})=>{
  const m=add(scene,crystalGeo,gem,x,height(x,z)+1,z);m.scale.y=1.5
  add(m,new T.OctahedronGeometry(.079),mote,0,.275);add(m,torus(.305,.017,12),gold).rotation.x=1.2
  return m
 })
 const mobs=Array.from({length:4},(_,i)=>{
  const o=wisp(i===3);scene.add(o.root)
  const circleHit=flat(scene,new T.RingGeometry(.962,1,52),red);circleHit.visible=false
  const pulse=flat(scene,circle,red);pulse.visible=false
  return {o,circleHit,pulse}
 })
 const sweep=add(scene,new T.RingGeometry(1.86,2,36,1,.24,2.74),aqua)
 sweep.rotation.order='YXZ';sweep.rotation.x=-PI/2
 const dust=Array.from({length:64},(_,i)=>{
  let m=add(scene,new T.OctahedronGeometry(.064),i%2?gold:aqua)
  m.visible=false;return {m,l:0}
 })
 let cursor=0
 function burst(x,y,z,n=14,kind=0){
  for(let j=0;j<n;j++){
   const d=dust[cursor++%dust.length],a=Math.random()*TAU,v=1+Math.random()*3
   d.l=.34+Math.random()*.51;d.vel=vec(v*sin(a),2+Math.random()*4,v*cos(a))
   d.m.visible=true;d.m.position.set(x,y,z);d.m.material=kind===1?red:kind===2?aqua:j%2?mote:gold
  }
 }
 const friend=new T.Group();scene.add(friend)
 const wings=[-1,1].map(v=>{let a=add(friend,new T.OctahedronGeometry(.155),gold,v*.117,0,0);a.scale.set(1.12,.23,.64);return a})
 add(friend,new T.OctahedronGeometry(.097),mote,0,0,0)
 const course=new T.Group(),ringGeo=torus(2.91,.16,44),ringGlow=torus(3.19,.052,44)
 scene.add(course)
 for(let i=0;i<16;i++){
  const g=new T.Group();course.add(g)
  add(g,ringGeo,gold);add(g,ringGlow,aqua)
  for(let k=0;k<8;k++){
   const phi=PI*k/4,o=add(g,new T.OctahedronGeometry(.28),k%2?gold:aqua,3.18*cos(phi),3.18*sin(phi))
   o.rotation.z=phi;o.scale.x=1.9
  }
 }
 const v3=vec(),toward=vec(),cam=vec()
 function project(x,y,z){
  v3.set(x,y,z).project(camera);return {x:(v3.x+1)*.5*viewWidth,y:(1-v3.y)*.5*viewHeight,visible:v3.z<1&&v3.z>0}
 }
 let elapsed=0,ticks=0
 function frame(s,dt){
  const {p,t,yaw,pitch,save,race}=s
  course.visible=!!race
  if(race)course.children.forEach((g,i)=>{
   const ring=race.hoops[i];g.visible=i>=race.current&&i<=race.current+2
   g.position.copy(ring.pos);g.rotation.set(0,ring.yaw,t*.45,'YXZ')
   g.children[0].material=i===race.current?gold:brass
  })
  player.root.position.set(p.x,p.y,p.z);player.root.rotation.y=p.face
  player.update(dt,{time:t,speed:p.speed,airborne:!p.ground,glide:p.glide,climb:p.climb,attack:p.attack>0?1-p.attack/.45:0,dodge:p.dodge>0?1-p.dodge/.33:0,hurt:p.hurt,outfit:save.outfit})
  const gy=height(p.x,p.z)
  shadow.visible=gy!==null&&p.y-gy<8;shadow.position.set(p.x,gy+.055,p.z)
  const groundNormals=(x,z)=>height(x,z)??gy
  shadow.rotation.order='ZXY';shadow.rotation.x=-PI/2-Math.atan(groundNormals(p.x,p.z+.5)-groundNormals(p.x,p.z-.5))
  shadow.rotation.z=Math.atan(groundNormals(p.x+.5,p.z)-groundNormals(p.x-.5,p.z))
  sun.position.set(p.x-30,p.y+50,p.z+21);sun.target.position.copy(player.root.position)
  const sunny=t*.069
  levi.root.position.set(-4-33*sin(sunny),16.8+2*sin(.28*t),-49+14*cos(sunny))
  levi.root.rotation.set(.04*cos(.18*t),PI-Math.atan2(-18*sin(sunny),34*cos(sunny))+.12,.065*sin(.5*t)-.12,'YXZ')
  levi.root.scale.setScalar(.91);levi.update(t)
  if(!soft)birds.update(t)
  friend.position.set(p.x+1.02*cos(yaw)+.45*sin(yaw),p.y+1.65+.19*sin(t*3),p.z-1.02*sin(yaw)+.45*cos(yaw))
  friend.rotation.y=yaw;wings.forEach((o,i)=>o.rotation.z=(i?-1:1)*sin(t*19)*.78)
  plants(t,player.root.position,low);updateFalls(t)
  shrines.forEach((m,i)=>m.update(t,i===3?save.defeated[3]:save.bells[i]))
  env.forEach(m=>m.update(t));chest.visible=!save.chest
  glyphs.forEach(({orb,m},i)=>{m.color.set(save.pads.includes(i)?0x55ffdb:0xffd35c);orb.rotation.y=t*1.4;orb.position.y=1.32+sin(t*2+i)*.16})
  w.forEach(({arrows},i)=>{arrows.forEach((arc,j)=>{
   const f=(t*.56+j/3)%1;arc.position.y=.15+f*2.8;arc.rotation.z=t*2.6+j*2;arc.scale.setScalar((1-f*.64)*1.1);arc.visible=dist(p.x,p.z,winds[i].x,winds[i].z)<36
  })})
  gems.forEach((m,i)=>{m.visible=!save.picked.includes(i);m.rotation.y=t*1.62+i;m.position.y=height(m.position.x,m.position.z)+1+.16*sin(i+3*t)})
  mobs.forEach(({o,circleHit,pulse},i)=>{
   const a=s.mobs[i];o.root.visible=a.live
   circleHit.visible=pulse.visible=a.live&&a.charge>0
   if(!a.live)return
   o.root.position.set(a.x,a.y+sin(3*t+i)*.12,a.z);o.root.rotation.y=Math.atan2(p.x-a.x,p.z-a.z)
   if(circleHit.visible){
    circleHit.position.set(a.x,height(a.x,a.z)+.22,a.z);circleHit.scale.setScalar(a.rad)
    pulse.position.copy(circleHit.position);pulse.scale.setScalar(a.rad*(1-a.charge/a.wait))
   }
   o.update(t,a.hurt,a.charge>0?1-a.charge/a.wait:0)
  })
  sweep.visible=p.attack>.03&&p.attack<.41
  if(sweep.visible){sweep.position.set(p.x,p.y+.96,p.z);sweep.rotation.y=p.face+(.25-p.attack)*3;sweep.scale.setScalar(.55+(.45-p.attack)*2.8)}
  for(const d of dust)if(d.l>0){d.l-=dt;d.vel.y-=11*dt;d.m.position.addScaledVector(d.vel,dt);d.m.scale.setScalar(d.l*2);d.m.visible=d.l>0}
  const r=s.zoom+(p.glide?1.8:0),hc=r*cos(pitch),focusY=p.y+(p.glide?1.45:1.65)
  toward.set(p.x,focusY,p.z);cam.set(p.x+sin(yaw)*hc,focusY+sin(pitch)*r,p.z+cos(yaw)*hc)
  for(let fi=1;fi<=12;fi++){
   const f=fi/12,x=p.x+(cam.x-p.x)*f,z=p.z+(cam.z-p.z)*f
   const y=height(x,z)
   if(y!==null&&y+.46>focusY+(cam.y-focusY)*f)cam.y=max(cam.y,focusY+(y+.46-focusY)/f)
  }
  if(!race){
   const ax=sin(yaw),az=cos(yaw)
   for(const [x,z,rad,h] of blockers){
    const ox=x-p.x,oz=z-p.z,d=ax*ox+az*oz,side=Math.abs(ox*az-oz*ax)
    if(d<.05||d>hc+rad||side>rad||focusY+(cam.y-focusY)*(d/hc)>height(x,z)+h)continue
    const f=cl((d-Math.sqrt(rad*rad-side*side)-.16)/hc,0,1)
    if(f*hc<2.3){
     cam.y=Math.max(cam.y,focusY+3.7)
     cam.x=p.x+ax*2.3;cam.z=p.z+az*2.3
    }else if(dist(cam.x,cam.z,p.x,p.z)>f*hc)cam.lerpVectors(toward,vec(p.x+ax*hc,cam.y,p.z+az*hc),f)
   }
  }
  camera.position.copy(cam);camera.lookAt(toward);camera.updateMatrixWorld()
  const span=viewHeight*180/camera.fov,az=Math.atan2(cam.y-focusY,dist(p.x,p.z,cam.x,cam.z))
  sky.style.backgroundSize=span*2+'px '+span+'px'
  sky.style.backgroundPosition=(viewWidth*.5-span*.84+yaw*span/PI)+'px '+(viewHeight*.5-span*.5-az*span/PI)+'px'
  render.render(scene,camera)
  if(options.quality==='auto'&&dt>0){
   elapsed+=dt;ticks++
   if(ticks>40){
    if(elapsed/ticks>.072&&scale>.72){scale*=.85;resize()}
    else if(elapsed/ticks<.023&&scale<.99){scale=min(1,scale+.1);resize()}
    elapsed=ticks=0
   }
  }
 }
 return {frame,resize,project,burst,soft}
}
