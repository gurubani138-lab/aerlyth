import {report,checkpoints} from './channel.js'
import {race,fly,minScore,ringCount} from './race.js'
import {ico} from './icons.js'
import {islands,height,winds,links,goods,operations as op,pads,crystals,dist} from './atlas.js'
import {fresh,journey,timeFmt} from './journey.js'
import {makeSound} from './music.js'
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const storage='aerlyth.s1',audio=makeSound()
let hasSave=false,noDisk=false,world,game,dialog='',prev='',running=false,loading=false,last=0,loopId=0,pressed={},stick={x:0,z:0},view=null,joyId=null,queued=0,save,options={music:58,effects:76,muted:false,quality:'auto',sensitivity:50}
try{
 let data=JSON.parse(localStorage.getItem(storage)||'null')
 if(data?.options)Object.assign(options,data.options)
 if(data?.save&&islands[data.save.here]){save=data.save;hasSave=true}
}catch{noDisk=true}
save??=fresh()
let tracked=checkpoints(save)
function persist(){
 const next=checkpoints(save)
 if(hasSave){
  for(let name of ['stage','bells','crystals','boss','cleared','wallet'])if(next[name]!==tracked[name]){
   report('change_'+name,{previous:tracked[name],value:next[name]})
  }
  tracked=next
 }
 try{localStorage.setItem(storage,JSON.stringify({options,save:hasSave?save:null}))}catch{noDisk=true}}
function resumeLabel(){$('#begin span').textContent=hasSave?'继续冒险':'开始冒险'}
resumeLabel()
$$('[data-icon]').forEach(o=>o.innerHTML=ico(o.dataset.icon))
$('#motes').innerHTML=Array.from({length:44},(_,i)=>'<i style="left:'+Math.random()*99+'%;top:'+Math.random()*115+'%;animation-delay:-'+Math.random()*13+'s;animation-duration:'+(8+Math.random()*7)+'s"></i>').join('')
function applySound(){
 audio.setMusic(options.muted?0:options.music/100);audio.setSfx(options.muted?0:options.effects/100)
 $('[data-act=audio]').innerHTML=ico(options.muted?'mute':'audio')
 $('[data-act=audio]').setAttribute('aria-label',options.muted?'打开声音':'静音')
}
applySound()
function flash(el,text,duration=2300){
 const a=$(el);a.textContent=text;a.classList.add('on');clearTimeout(a.timer);a.timer=setTimeout(()=>a.classList.remove('on'),duration)
}
function toast(t){flash('#toast',t)}
function place(t){
 const a=$('#location');a.textContent=t;a.classList.remove('show');void a.offsetHeight;a.classList.add('show')
}
function events(type,...args){
 switch(type){
  case 'sound':audio.play(...args);break
  case 'msg':flash('#notice',args[0],3100);break
  case 'burst':world?.burst(...args);break
  case 'save':persist();break
  case 'place':place(...args);break
  case 'collect':{const a=$('#cash');a.classList.remove('pop');void a.offsetHeight;a.classList.add('pop');break}
  case 'finish':report('race_result',{score:game.race.hit,reward:game.race.award?25:0});openPanel('finish');break
  case 'end':report('chapter_complete',{time:Math.ceil(save.sec),wins:save.wins});audio.setScene('end');openPanel('end');break
  case 'shop':openPanel('shop');break
  case 'damage':{
   let m=args[0],u=world.project(m.x,m.y+.66,m.z)
   if(!u.visible)break
   const a=document.createElement('i');a.textContent='−'+args[1];a.style.cssText='position:absolute;color:#ffefa7;font:bold 27px Georgia;left:'+u.x+'px;top:'+u.y+'px'
   $('#hud').appendChild(a);a.animate([{transform:'translateY(0)'},{transform:'translateY(-50px)',opacity:0}],430).onfinish=()=>a.remove()
  }
 }
}
const touch=()=>getComputedStyle($('#touch')).display!=='none'
function resetInput(){pressed={};stick={x:0,z:0};view=null;joyId=null;$('#joy i').style.transform=''}
const btn=(action,label,main=false,off=false)=>'<button class="action '+(main?'highlight':'')+'" data-act="'+action+'" '+(off?'disabled':'')+'>'+label+'</button>'
const line=(a,b)=>'<div class="line"><span>'+a+'</span>'+b+'</div>'
const day=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
function openPanel(kind){
 if(!dialog)prev=''
 else if(dialog==='pause'&&kind!=='pause')prev='pause'
 if(kind==='pause')prev=''
 resetInput();dialog=kind
 const panel=$('#panel')
 $('#veil').hidden=false;panel.className=kind==='map'?'map-panel':''
 let content='',title=''
 if(kind==='settings'){
  title='游戏设置'
  const slider=(label,k)=>line(label,'<input type="range" aria-label="'+label+'" min="0" max="100" data-opt="'+k+'" value="'+options[k]+'"><b>'+options[k]+'</b>')
  content=slider('音乐','music')+slider('音效','effects')+slider('视角灵敏度','sensitivity')
  content+='<div class="line">画质 '+[['auto','自动'],['high','精细'],['low','流畅']].map(([k,v])=>btn('quality-'+k,v,options.quality===k)).join('')+'</div>'
  content+='<div class="row">'+btn('audio',options.muted?'打开声音':'静音')+btn('fullscreen',document.fullscreenElement?'退出全屏':'全屏')+btn('close','完成',true)+'</div>'
  content+='<p class="small">'+(world?.soft?'兼容渲染 · 已精简植被和光影':'')+(noDisk?' 本次进度无法保存':' 进度自动保存在当前浏览器')+'</p>'
 }else if(kind==='help'){
  title='冒险指南'
  content='<p>信使岚音要把最后一封信送给云鲸。点击左上任务或按 F 朝向目标，唤醒日、月、星三座风钟，在鲸之门击退长夜之瞳。</p>'
  const labels=touch()?[['移动 / 转动视角','左摇杆 / 滑动右侧'],['跳跃 / 展开或收起风翼','轻触羽翼'],['乘风、敲钟或点亮符文','轻触交互提示'],['鸣击 / 闪避 / 药露','鸣击 / 风纹 / 十字'],['地图 / 商店','右上角地图 / 背包']]:[
   ['移动 / 转动视角','WASD / 鼠标拖动或方向键'],['跳跃 / 空中开合风翼','空格 / 再按空格'],['乘风、敲钟或点亮符文','E'],['鸣击 / 闪避 / 使用药露','按住 J / Shift / H'],['地图 / 商店 / 暂停','M / B / Esc']]
  content+=labels.map(([a,b])=>line(a,'<kbd>'+b+'</kbd>')).join('')
  content+='<p class="small">在青色风台乘风可自动飞往邻岛，途中转向可自由滑翔。接近崖沿会自动攀爬。红圈蓄满前及时闪避，连续鸣击第三次可造成双倍伤害。暂停菜单中还可参加每日穿云挑战。</p>'+btn('close','知道了',true)
 }else if(kind==='trial'||kind==='finish'){
  const finished=kind==='finish',r=game.race
  title=finished?'穿云挑战结算':'每日穿云挑战'
  const tally=finished?'<div class="badges"><div>'+r.hit+' / '+ringCount+'<small>穿过光环</small></div><div>'+save.raceBest+'<small>历史最佳</small></div></div>':''
  content=tally+'<p>'+(finished?(r.award?'挑战达成，星砂 +25':r.hit<minScore?'再穿过 '+(minScore-r.hit)+' 个光环即可达标。':'今日奖励已领取，欢迎挑战新纪录。'):'在 48 秒内飞越群岛，穿过 16 个光环中的 10 个。航线每天更新，首次达标赠送 25 星砂。')+'</p>'
  content+='<p class="small">自动向前飞行。'+(touch()?'用摇杆上下左右移动。':'A / D 左右移动，W 上升，S 下降。')+'<br>挑战结束后将回到当前岛屿的落脚点。</p><div class="row">'+btn('race',finished?'再飞一次':'开始挑战',true)+btn(finished?'leave':'close',finished?'返回冒险':'取消')+'</div>'
 }else if(kind==='pause'&&game.race){
  title='穿云挑战'
  content='<p>穿环 '+game.race.hit+' / 16　·　每日目标 10</p><div class="stack">'+btn('close','继续挑战',true)+btn('race','重新挑战')+btn('leave','结束挑战')+'</div>'
 }else if(kind==='pause'){
  title='旅途小憩'
  content='<p>'+islands[save.here].name+'　·　'+timeFmt(save.sec)+'　·　药露 × '+save.potions+'</p><div class="stack">'+btn('close','继续冒险',true)+btn('trial','每日穿云挑战')+btn('map','群岛舆图')+btn('shop','风物商店')+btn('help','冒险指南')+btn('settings','游戏设置')+btn('rescue','返回本岛落脚点')+btn('home','保存并返回标题')+'</div>'
 }else if(kind==='map'){
  title='群岛舆图'
  content='<div id="chartWrap"><canvas width="900" height="690" id="chart"></canvas></div><div class="row isles">'+islands.map((v,i)=>btn('warp-'+i,v.name,i===save.here,!save.visited.includes(i)||game.battle||!game.p.ground)).join('')+'</div><p class="small">'+(game.battle?'战斗中无法传送':!game.p.ground?'落地后可传送':'点击已到访的岛名即可传送')+'　·　星砂结晶 '+save.picked.length+' / '+crystals.length+'</p>'+btn('close','返回',true)
 }else if(kind==='shop'){
  title='风物商店'
  content='<div class="info">星砂　'+save.money+'　　药露　'+save.potions+' / 3</div>'
  for(let i=0;i<goods.length;i++){
   const [name,desc,price,color]=goods[i],wear=save.outfit===i,own=save.owned.includes(i)
   content+='<div class="line"><i class="swatch" style="--tint:'+color+'"></i><span>'+name+'<small>'+desc+'</small></span>'+btn('buy-'+i,wear?'已穿戴':own?'穿戴':price+' 星砂',!own&&save.money>=price,wear||(!own&&save.money<price))+'</div>'
  }
  const maxed=save.rank>=op.featherMax
  content+=line('轻羽缝线　Lv.'+save.rank+'<small>每级增加 24% 滑翔续航</small>',btn('upgrade',maxed?'已满级':op.featherPrice+' 星砂',false,maxed||save.money<op.featherPrice))
  content+='<p class="small">拾取结晶、敲响风钟或击退守卫可获得星砂。</p><div class="row">'+btn('claim',save.claimed===day()?'今日已领取':'每日赠礼 · '+op.dailyStardust+' 星砂',false,save.claimed===day())+btn('close','返回旅途',true)+'</div>'
 }else if(kind==='end'){
  title='鲸歌归来'
  content='<p>第三声钟响越过群岛，海一样深的歌声从脚下传来。岚音松开手，那封写着「我们还在等你」的信，乘风落在云鲸背上。</p><div class="badges"><div>'+timeFmt(save.sec)+'<small>旅途用时</small></div><div>'+save.picked.length+' / 30<small>星砂结晶</small></div><div>'+timeFmt(save.best)+'<small>最快通关</small></div></div><p class="small">可以继续搜寻宝匣和结晶，或保留星砂、服装与强化，重新挑战通关纪录。</p><div class="row">'+btn('close','继续探索',true)+btn('replay','再次启程')+btn('home','返回标题')+'</div>'
 }else if(kind==='replay'){
  title='再次启程'
  content='<p>开始新旅程后，风钟、敌人和收集进度将重置。星砂、已获外观、强化等级和最快纪录会保留。</p><div class="row">'+btn('close','取消')+btn('new','开始新旅程',true)+'</div>'
 }
 if(kind==='shop')report('shop_open',{wallet:save.money})
 if(kind==='pause'&&save.cleared&&!game.race)content+=btn('replay','再次启程')
 panel.innerHTML='<button class="round close" data-act="close" aria-label="关闭">'+ico('close')+'</button><h2 id="panelname">'+title+'</h2>'+content
 panel.scrollTop=0
 if(kind==='map')mapDraw($('#chart'),true)
}
function leaveRace(){
 game=journey(save,events);$('#world').classList.remove('racing')
 $('#notice').classList.remove('on');$('#use').hidden=true;place(islands[save.here].name)
}
function closePanel(force=false){
 if(dialog==='finish'&&game?.race?.done)leaveRace()
 if(prev&&!force){let k=prev;prev='';return openPanel(k)}
 dialog='';prev='';$('#veil').hidden=true;resetInput();last=performance.now()
 if(running)audio.setScene(game.battle?'battle':'field')
}
$('#panel').addEventListener('input',e=>{
 const k=e.target.dataset.opt
 if(k){options[k]=+e.target.value;e.target.nextElementSibling.textContent=e.target.value;if(k!=='sensitivity')options.muted=false;applySound();persist()}
})
async function start(){
 if(loading)return
 loading=true;$('#begin span').textContent='风起云涌…';$('#begin').disabled=true
 try{
  audio.start();audio.setScene('field')
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  if(!world){const m=await import('./world.js');world=m.makeWorld($('#game'),$('#sky'),options)}
  game=journey(save,events)
  world.resize();world.frame(game,0)
  $('#title').hidden=true;$('#world').hidden=false;report('journey_start',{continued:hasSave,mode:world.soft?'cpu':'gpu'});running=hasSave=true;persist();resetInput();hud()
  if(noDisk)toast('此浏览器限制本地存档，本次进度仅在页面内保留')
  last=performance.now();cancelAnimationFrame(loopId);loopId=requestAnimationFrame(loop)
 }catch(e){console.error(e);toast('场景载入失败，请刷新重试。'+e.message)}
 finally{loading=false;$('#begin').disabled=false;resumeLabel()}
}
async function act(command){
 if(!command||loading)return
 if(command==='focus'&&!dialog&&game&&!game.race){
  const a=game.target()
  if(!a){toast('所有岛屿目标均已完成');return}
  game.yaw=Math.atan2(game.p.x-a[0],game.p.z-a[1]);game.pitch=.21;audio.play('ui');return
 }
 if(game?.race&&!['pause','close','race','leave'].includes(command))return
 const [k,j]=command.split('-'),i=Number(j)
 if(['use','heal','hit','roll','jump'].includes(k)){
  if(running&&!dialog)game.action(k);return
 }
 audio.start();audio.play('ui')
 switch(k){
  case 'trial':return openPanel('trial')
  case 'race':
   report('race_start');game=journey(save,events);game.race=race(day());fly(game,0,{},events)
   $('#world').classList.add('racing');$('#notice').classList.remove('on');$('#location').classList.remove('show')
   audio.play('gust');return closePanel(true)
  case 'leave':leaveRace();return closePanel(true)
  case 'start':return start()
  case 'pause':case 'help':case 'settings':case 'shop':case 'map':case 'replay':return openPanel(k)
  case 'close':return closePanel()
  case 'rescue':game.enter(save.here);return closePanel(true)
  case 'warp':if(save.visited.includes(i)&&!game.battle&&game.p.ground){game.enter(i);audio.play('gust');closePanel(true)}return
  case 'new':save=fresh(save);persist();closePanel(true);return start()
  case 'audio':options.muted=!options.muted;applySound();persist();if(dialog)openPanel(dialog);return
  case 'fullscreen':try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('当前窗口不支持全屏，请在独立浏览器标签页打开。')}return
  case 'quality':options.quality=j;world?.resize();persist();return openPanel('settings')
  case 'claim':if(save.claimed!==day()){save.money+=op.dailyStardust;save.claimed=day();report('gift',{amount:op.dailyStardust});audio.play('pickup')}break
  case 'buy':{
   if(!save.owned.includes(i)){if(save.money<goods[i][2])return;save.money-=goods[i][2];save.owned.push(i);report('redeem',{product:'outfit_'+i,cost:goods[i][2]})}
   save.outfit=i;audio.play('equip');break
  }
  case 'upgrade':if(save.rank<op.featherMax&&save.money>=op.featherPrice){save.money-=op.featherPrice;save.rank++;report('redeem',{product:'wing_'+save.rank,cost:op.featherPrice});audio.play('equip')}break
  case 'home':
   running=false;cancelAnimationFrame(loopId);persist();closePanel(true);$('#title').hidden=false;$('#world').hidden=true;resumeLabel();audio.setScene('field');return
  default:return
 }
 persist();openPanel('shop');if(world)world.frame(game,0)
}
document.addEventListener('click',e=>{
 if(dialog&&!e.target.closest('#veil'))return
 const b=e.target.closest('[data-act]')
 if(b&&!b.disabled){b.blur();act(b.dataset.act)}
 else if(e.target===$('#veil'))closePanel()
})
document.addEventListener('fullscreenchange',()=>{const b=$('[data-act=fullscreen].round');b.innerHTML=ico(document.fullscreenElement?'exit':'full');if(dialog==='settings')openPanel('settings')})
function mapDraw(a,big){
 const c=a.getContext('2d'),W=a.width,H=a.height,{p,yaw}=game
 c.clearRect(0,0,W,H);c.save();c.translate(W*.5,H*.5)
 if(!big){c.beginPath();c.arc(0,0,W*.496,0,7);c.clip();c.rotate(yaw)}
 const sc=big?5.8:2.9,X=x=>sc*(x-(big?4:p.x)),Y=z=>sc*(z-(big?-27:p.z))
 function circle(x,y,r,fill,stroke=null,l=2){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=l;c.stroke()}
 }
 if(big)for(let i=-18;i<=18;i++){
  c.fillStyle='#b1e8fa10';c.fillRect(i*34,-H/2,1,H);c.fillRect(-W/2,i*34,W,1)
 }
 c.setLineDash([6,9]);c.strokeStyle='#fff7ce96';c.lineWidth=2;c.beginPath()
 for(const [i,j] of links){c.moveTo(X(islands[i].x),Y(islands[i].z));c.lineTo(X(islands[j].x),Y(islands[j].z))}c.stroke();c.setLineDash([])
 islands.forEach((o,i)=>{
  const x=X(o.x),y=Y(o.z),r=o.r*sc,un=save.visited.includes(i)
  circle(x,y,r,'#254e52',un?'#d5edbd':'#91afaf',big?3:2)
  for(let j=0;j<3;j++){
   c.beginPath();for(let a=0;a<=65;a++){
    const t=a/64*Math.PI*2,rr=r*(.84-.15*j+.052*Math.sin(t*6+i)+.048*Math.cos(t*9))
    c.lineTo(x+rr*Math.cos(t),y+rr*Math.sin(t))
   }
   c.fillStyle=un?['#446e59','#5f8c62','#81a864'][j]:['#39656a','#447778','#568886'][j];c.fill()
  }
  if(big){
   c.textAlign='center';c.font='bold 28px sans-serif';c.fillStyle='#fefcda';c.shadowColor='#082c41';c.shadowBlur=6;c.fillText(o.name,x,y+12);c.shadowBlur=0
  }
  circle(X(o.land[0]),big?y-27:Y(o.land[1]),big?10:7,save.bells[i]||i===3&&save.cleared||i===4&&save.chest?'#89fbe0':'#ffce5b','#4c5439')
 })
 if(!big){
  winds.forEach(o=>circle(X(o.x),Y(o.z),4.2,'#93fff2'))
  if(save.pads.length<3)pads.forEach(([x,z],i)=>circle(X(x),Y(z),5,save.pads.includes(i)?'#63ffe6':'#fff5aa'))
  game.mobs.filter(m=>m.live).forEach(m=>circle(X(m.x),Y(m.z),6,'#ff6460','#7a3034'))
 }
 if(big)crystals.forEach((o,i)=>{if(!save.picked.includes(i))circle(X(o.x),Y(o.z),3.6,'#ffe6a6')})
 c.translate(X(p.x),Y(p.z));c.rotate(big?-yaw:0);c.beginPath();c.moveTo(0,-19);c.lineTo(-12,14);c.lineTo(0,8);c.lineTo(12,14);c.closePath();c.fillStyle='#fff';c.strokeStyle='#103d51';c.lineWidth=3;c.stroke();c.fill();c.restore()
 if(!big){c.save();c.translate(W/2,H/2);c.font='bold 28px Georgia';c.textAlign='center';c.fillStyle='#fff7c4';c.fillText('N',124*Math.sin(yaw),-124*Math.cos(yaw)+10);c.restore()}
}
let lastMap=-1,lastWrite=0
function text(s,t){const o=$(s);if(o.textContent!==String(t))o.textContent=t}
$('#enemyHud').innerHTML='<div class="smallbar"><i></i></div>'.repeat(3)
function hud(){
 if(game.race){
  const r=game.race,u=r.hoops[r.current]
  text('#quest b','穿云挑战  ·  '+r.hit+' / '+ringCount)
  text('#quest span','目标 10 环　剩余 '+Math.ceil(48-Math.max(0,r.elapsed))+' 秒')
  text('#tip',r.elapsed<0?'准备起飞  ·  '+Math.ceil(-r.elapsed):touch()?'用摇杆控制飞行方向':'A / D 左右移动　·　W 上升　·　S 下降　·　Esc 暂停')
  $('#tip').classList.add('on');$('#marker').hidden=true;$('#use').hidden=true
  $('#hurt').style.opacity=0
  if(u){
   const m=world.project(u.pos.x,u.pos.y,u.pos.z)
   if(!m.visible||m.x<20||m.x>innerWidth-20||m.y<0||m.y>innerHeight){
    $('#marker').hidden=false
    $('#marker').style.left=Math.min(innerWidth-36,Math.max(36,innerWidth/2+(u.x-r.x)*110))+'px'
    $('#marker').style.top=Math.min(innerHeight-60,Math.max(60,innerHeight/2-(u.y-r.y)*80))+'px'
    text('#marker span','光环')
   }
  }
  return
 }
 const {p,t,yaw}=game,[q,s]=game.quest(),cur=game.context(),target=game.target()
 text('#quest b',q);text('#quest span',s);text('#place',islands[save.here].name);text('#cash span',save.money)
 $('.hp i').style.width=p.hp+'%';$('.sp i').style.width=p.st+'%';$('#hurt').style.opacity=p.hurt*.8
 if(t-lastMap>.085||t<lastMap){mapDraw($('#radar'),false);lastMap=t}
 $('#use').hidden=!cur;if(cur)text('#use span',cur[1])
 let instruction=''
 if(!cur){
  if(game.battle)instruction=touch()?'轻触鸣击，红圈蓄满前闪避':'J 连击　·　红圈蓄满前按 Shift 闪避　·　药露 × '+save.potions
  else if(game.wind)instruction='顺风飞行中　·　转向可自由滑翔'
  else if(p.glide)instruction=touch()?'轻触羽翼收起滑翔翼':'空格 收翼　·　WASD 滑翔'
  else if(!p.ground)instruction=touch()?'轻触羽翼滑翔':'再次按空格滑翔'
  else if(save.here===0&&!save.bells[0]&&t<16)instruction=touch()?'左侧摇杆移动，滑动右侧转动视角':'按 W 前进，跟随金色路标找到风钟'
  else if(save.here<3&&save.bells[save.here]&&!save.cleared)instruction='靠近青色风台，借上升气流前往邻岛'
 }
 text('#tip',instruction);$('#tip').classList.toggle('on',!!instruction)
 if(target&&(!cur||dist(p.x,p.z,...target)>3.8)&&!game.wind&&!game.battle){
  const [x,z]=target,point=world.project(x,(height(x,z)||0)+2.9,z)
  const off=(x-p.x)*Math.cos(yaw)-(z-p.z)*Math.sin(yaw)
  $('#marker').hidden=false;$('#marker').style.left=(point.visible?Math.max(34,Math.min(innerWidth-34,point.x)):off>0?innerWidth-34:34)+'px'
  $('#marker').style.top=(point.visible?Math.max(65,Math.min(innerHeight-112,point.y)):innerHeight*.5)+'px'
  text('#marker span',Math.round(dist(x,z,p.x,p.z))+' m')
 }else $('#marker').hidden=true
 const boss=game.mobs[3];$('#boss').hidden=!boss.live||save.here!==3||!game.battle
 $('#boss i').style.width=(100*boss.hp/boss.max)+'%'
 $$('.smallbar').forEach((o,i)=>{
  const m=game.mobs[i];if(!m.live||dist(p.x,p.z,m.x,m.z)>16){o.hidden=true;return}
  const u=world.project(m.x,m.y+1.27,m.z)
  o.hidden=!u.visible;o.style.left=u.x+'px';o.style.top=u.y+'px';o.firstChild.style.width=m.hp/m.max*100+'%'
 })
}
function loop(time){
 if(!running)return
 loopId=requestAnimationFrame(loop)
 const dt=Math.max(0,Math.min((time-last)/1000,world.soft?.28:.115));last=time
 if(dialog||document.hidden)return
 const held=k=>pressed[k]?1:0
 let input={x:held('KeyD')-held('KeyA')+stick.x,z:held('KeyS')-held('KeyW')+stick.z,lookX:held('ArrowLeft')-held('ArrowRight'),lookY:held('ArrowDown')-held('ArrowUp'),hit:pressed.KeyJ}
 for(let rest=dt;rest>0;rest-=.024){
  if(game.race)fly(game,Math.min(rest,.024),input,events)
  else game.step(Math.min(rest,.024),input)
 }
 audio.setScene(game.battle?'battle':'field')
 world.frame(game,dt);hud()
 if(time-lastWrite>5000){persist();lastWrite=time}
}
window.addEventListener('keydown',e=>{
 const k=e.code
 if(e.ctrlKey||e.metaKey||e.altKey||loading)return
 if(k==='Escape'&&!e.repeat){e.preventDefault();if(dialog)closePanel();else if(running)openPanel('pause');return}
 if(dialog){
  if(!e.repeat&&((k==='KeyM'&&dialog==='map')||(k==='KeyB'&&dialog==='shop')))closePanel(true)
  if(k==='Tab'){const focus=$$('#panel button:not(:disabled),#panel input');const i=focus.indexOf(document.activeElement);focus[(i+(e.shiftKey?focus.length-1:1))%focus.length]?.focus();e.preventDefault()}
  return
 }
 if(!running){if(k==='Enter'&&document.activeElement===document.body)act('start');return}
 if(!/^(Key[WASDEJMBHPF]|Space|ShiftLeft|ShiftRight|Arrow\w+)$/.test(k))return
 e.preventDefault();pressed[k]=true;if(e.repeat)return
 const cmd={Space:'jump',ShiftLeft:'roll',ShiftRight:'roll',KeyE:'use',KeyJ:'hit',KeyM:'map',KeyB:'shop',KeyH:'heal',KeyP:'pause',KeyF:'focus'}[k]
 if(cmd)act(cmd)
})
window.addEventListener('keyup',e=>{pressed[e.code]=false})
window.addEventListener('blur',resetInput)
window.addEventListener('pagehide',persist)
window.addEventListener('resize',()=>{world?.resize();if(game&&dialog)world.frame(game,0)})
document.addEventListener('visibilitychange',()=>{audio.pause(document.hidden);if(document.hidden){if(running&&!dialog)openPanel('pause');persist()}})
const cn=$('#game')
cn.addEventListener('contextmenu',e=>e.preventDefault())
cn.addEventListener('pointerdown',e=>{
 if(view||!running||dialog||game.race)return
 view={id:e.pointerId,x:e.clientX,y:e.clientY,total:0};cn.setPointerCapture(e.pointerId)
})
cn.addEventListener('pointermove',e=>{
 if(!view||view.id!==e.pointerId||!running||dialog)return
 let dx=e.clientX-view.x,dy=e.clientY-view.y,scale=(options.sensitivity+28)*.000068
 view.x=e.clientX;view.y=e.clientY;view.total+=Math.abs(dx)+Math.abs(dy)
 game.yaw-=dx*scale;game.pitch=Math.min(1.05,Math.max(-.54,game.pitch+dy*scale))
})
cn.addEventListener('pointerup',e=>{if(view&&view.id===e.pointerId){if(view.total<6&&e.button===0)act('hit');view=null}})
cn.addEventListener('pointercancel',()=>view=null)
cn.addEventListener('wheel',e=>{if(running&&!dialog&&!game.race)game.zoom=Math.min(9.5,Math.max(3.5,game.zoom+e.deltaY*.003))})
const joy=$('#joy')
function axis(e){
 if(e.pointerId!==joyId)return
 const b=joy.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,z=e.clientY-b.y-b.height/2
 const r=Math.max(32,Math.hypot(x,z))
 stick={x:x/r,z:z/r};$('#joy i').style.transform='translate('+stick.x*32+'px,'+stick.z*32+'px)'
}
joy.onpointerdown=e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);axis(e)}
joy.onpointermove=axis
joy.onlostpointercapture=()=>{stick={x:0,z:0};$('#joy i').style.transform='';joyId=null}
