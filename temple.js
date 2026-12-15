// Aerlyth – architecture of the bell keepers.
// Each landmark is baked into shared vertex-colour geometry, split only at
// surfaces that need their own reflectivity, animation or light response.
import * as T from './three.module.min.js';

const TAU = Math.PI * 2, {cos, sin, PI} = Math;
const ivory=0xf8e6bd, chalk=0xfff0d2, stone=0xdacbaa, ochre=0xc3b38f, ash=0x8b8a77,
  grout=0x59666a, teal=0x187174, jade=0x389d91, ocean=0x12505c,
  gold=0xf1b64d, honey=0xcc7931, copper=0xaa5528, sun=0xffe483, flax=0xfff0af,
  indigo=0x194052, flag=0xbf3534, red=0xe64b33, coral=0xff6b43,
  wood=0x7f4027, bark=0x552e25, pine=0xc07543, fir=0x9e5532, green=0x719a38;
const cache=new Map(), colors=new Map();
function rgb(c){
  if(!colors.has(c)) colors.set(c, new T.Color(c).toArray());
  return colors.get(c);
}
function mix(c,d,f){return new T.Color(c).lerp(new T.Color(d),f).getHex();}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const seg=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

function construct(type,index) {
  const parts={}, flex=[];
  let seed=32571+index;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=list=>list[Math.floor(rand()*list.length)];
  let bin;
  function use(name='solid'){bin=parts[name]??={p:[],c:[]};}
  use();
  function tri(a,b,c,col) {
    const tint=rgb(col);bin.p.push(...a,...b,...c);bin.c.push(...tint,...tint,...tint);
  }
  function q(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col);}
  function box(x,y,z,w,h,d,c,rot=0) {
    const v=(i,j,k)=>[x+(i*w*cos(rot)+k*d*sin(rot))*.5,y+j*h*.5,z+(k*d*cos(rot)-i*w*sin(rot))*.5];
    const a=v(-1,-1,1),b=v(1,-1,1),u=v(1,-1,-1),e=v(-1,-1,-1),
      f=v(-1,1,1),g=v(1,1,1),i=v(1,1,-1),j=v(-1,1,-1);
    q(a,b,g,f,c);q(b,u,i,g,c);q(u,e,j,i,c);q(e,a,f,j,c);q(f,g,i,j,c);q(e,u,b,a,c);
  }
  // Profile in ascending y, with each point supplying the colour above it.
  function lathe(x,z,profile,n=12,phase=PI/n,rough=0) {
    const ring=(i,p)=>[x+sin(TAU*i/n+phase)*p[1],p[0],z+cos(TAU*i/n+phase)*p[1]];
    for(let j=1;j<profile.length;j++){
      const lo=profile[j-1],hi=profile[j];
      for(let i=0;i<n;i++){
        const a=ring(i,lo),b=ring(i+1,lo),c=ring(i+1,hi),d=ring(i,hi);
        const col=rough?mix(lo[2],rand()<.5?0x442b27:0xfff1ba,rand()*rough):lo[2];
        if(lo[1])tri(a,b,c,col); if(hi[1])tri(a,c,d,col);
      }
    }
  }
  function cyl(x,y,z,r,h,c,n=12,r2=r) {
    const b=y-h/2,t=y+h/2;
    lathe(x,z,[[b,0,c],[b,r,c],[t,r2,c],[t,0]],n);
  }
  function rod(a,b,r,c,n=6,r2=r) {
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const u=new T.Vector3().crossVectors(dir,Math.abs(dir.y)>.93?new T.Vector3(0,0,1):new T.Vector3(0,1,0)).normalize();
    const v=new T.Vector3().crossVectors(dir,u);
    const pt=(p,w,i)=>p.map((f,j)=>f+w*(cos(TAU*i/n)*u.getComponent(j)+sin(TAU*i/n)*v.getComponent(j)));
    for(let i=0;i<n;i++)q(pt(a,r,i),pt(a,r,i+1),pt(b,r2,i+1),pt(b,r2,i),c);
  }
  function cord(arr,r,c,n=4) {for(let i=1;i<arr.length;i++)rod(arr[i-1],arr[i],r,c,n);}
  function slab(vertices,z,d,c,side=c) {
    const pts=vertices.map(([x,y])=>new T.Vector2(x,y));
    const front=vertices.map(([x,y])=>[x,y,z+d*.5]),back=vertices.map(([x,y])=>[x,y,z-d*.5]);
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(pts,[])){
      tri(front[i],front[j],front[k],c);tri(back[k],back[j],back[i],c);
    }
    for(let i=0;i<vertices.length;i++){
      const j=(i+1)%vertices.length;q(front[i],front[j],back[j],back[i],side);
    }
  }
  function arc(x,y,z,ri,ro,d,c,a=0,b=TAU,n=36,edge=c){
    const p=(i,r,k)=>[x+r*cos(a+(b-a)*i/n),y+r*sin(a+(b-a)*i/n),z+k*d*.5];
    for(let i=0;i<n;i++){
      const j=i+1;
      for(const k of [-1,1])q(p(i,ri,k),p(i,ro,k),p(j,ro,k),p(j,ri,k),c);
      if(d)for(const r of [ri,ro])q(p(i,r,1),p(i,r,-1),p(j,r,-1),p(j,r,1),edge);
    }
    if(b-a<TAU)for(const i of [0,n])q(p(i,ri,1),p(i,ri,-1),p(i,ro,-1),p(i,ro,1),edge);
  }
  function diamond(x,y,z,w,h,c,d=.04,angle=0) {
    const pt=(i,j)=>[x+cos(angle)*i*w-sin(angle)*j*h,y+sin(angle)*i*w+cos(angle)*j*h];
    slab([pt(0,1),pt(-1,0),pt(0,-1),pt(1,0)],z,d,c);
  }
  function jewel(x,y,z,w,h,c,d=w*.65){
    const a=[x,y+h,z],b=[x,y-h,z],f=[x,y,z+d],r=[x+w,y,z],l=[x-w,y,z],u=[x,y,z-d];
    for(const [p,q,t] of [[l,f,.38],[f,r,.02],[r,u,.22],[u,l,.01]]){
      tri(a,p,q,mix(c,0xffffcc,t));tri(b,p,q,mix(c,0x16404d,t+.18));
    }
  }
  function sprig(x,y,z,h=.7,side=1,count=8){
    let prev=[x,y,z];
    for(let i=1;i<=count;i++){
      const t=i/count,w=.05+.07*rand()*(1-t*.67),s=i%2?side:-side;
      const p=[x+side*.08*sin(t*4),y-h*t,z+.04*t];
      rod(prev,p,.009,0x4a722c,3);
      const l=add(p,[s*w*1.5,-w*1.8,w*.68]),m=add(p,[s*w*.55,-w*.3,w*.82]);
      tri(prev,l,m,pick([0x85b731,0x92bd3c,0xc8d54b,0x699e32]));
      tri(m,l,add(p,[.02*s,-.75*w,w*.45]),pick([green,0x3d7026,0x669837]));
      prev=p;
    }
  }
  // Long strips are individually anchored, with gilded hems carried by the wind.
  function banner(x,y,z,w,length,col,phase=0) {
    const was=bin;use('silk');
    const start=bin.p.length;
    const pos=(i,t)=>[x+i*w*.5+sin(t*5+phase)*.06*t,y-length*t,z+.095*t*sin(t*10+phase)+.026*i*i];
    const levels=[0,.045,.065,.2,.4,.6,.8,.88,.895,.93,1];
    for(let i=1;i<levels.length;i++){
      const a=levels[i-1],b=levels[i];
      for(const [l,r,edge] of [[-1,-.88,true],[-.88,.88,false],[.88,1,true]]){
        const c=(i===2||i===8)?gold:edge?mix(col,gold,.38):(i%2===0?col:mix(col,red,.12));
        const bl=pos(l,b),br=pos(r,b);
        if(i===levels.length-1){bl[1]-=.14*Math.abs(l);br[1]-=.14*Math.abs(r);}
        q(pos(l,a),pos(r,a),br,bl,c);
      }
    }
    const mid=pos(0,.22);
    diamond(mid[0],mid[1],mid[2]+.023,w*.31,w*.48,flax,.008);
    diamond(mid[0],mid[1],mid[2]+.03,w*.16,w*.25,col,.008);
    flex.push({start,end:bin.p.length,y,length,phase});
    bin=was;
  }
  function dais(radius,high) {
    const p=radius,u=high,n=24;
    lathe(0,0,[[-.53,p*.97,ash],[-.04,p,stone],[u*.21,p,ivory],[u*.27,p*.98,stone],
      [u*.27,p*.87,grout],[u*.51,p*.87,stone],[u*.62,p*.84,ivory],[u*.62,p*.73,honey],
      [u*.72,p*.72,teal],[u*.72,p*.67,gold],[u*.78,p*.66,ash],[u*.78,p*.58,ochre],
      [u,p*.57,chalk],[u,0]],n,0,.085);
    for(let i=0;i<n;i++){
      const a=TAU*i/n,px=(r,s,t)=>[p*r*sin(a+s),u*t+.002,p*r*cos(a+s)];
      q(px(.88,.002,.27),px(.975,.002,.27),px(.975,.255,.27),px(.88,.255,.27),pick([ivory,stone,ochre]));
      if(i%2===0){
        q(px(.596,0,.78),px(.69,-.033,.78),px(.82,0,.78),px(.69,.033,.78),honey);
        q(px(.61,0,.78),px(.69,-.023,.78),px(.79,0,.78),px(.69,.023,.78),sun);
      }
    }
    use('rune');
    lathe(0,0,[[u+.005,p*.495,0xe6ffff],[u+.005,p*.514]],n,0);
    use();
  }
  function sigil(x,y,z,r,k,c) {
    if(k===0){
      arc(x,y,z,.25*r,.47*r,.04,c,0,TAU,16);
      for(let i=0;i<8;i++){
        const a=TAU*i/8;
        diamond(x+cos(a)*r*.78,y+sin(a)*r*.78,z,r*.086,r*(i%2?.19:.32),c,.03,a-PI*.5);
      }
    }else if(k===1){
      const m=[[.5,.8],[-.07,.95],[-.62,.67],[-.89,.17],[-.81,-.47],[-.35,-.92],[.21,-.96],[.76,-.65],[.93,-.2],[.58,-.44],[.09,-.47],[-.25,-.23],[-.33,.17],[-.16,.51],[.15,.75]];
      slab(m.map(([i,j])=>[x+i*r,y+j*r]),z,.035,c);
      diamond(x+r*.44,y+r*.24,z,r*.19,r*.32,c);
    }else{
      const points=Array.from({length:16},(_,i)=>{
        const a=i*TAU/16,d=r*(i%2?.26:i%4?.7:1.14);
        return [x+cos(a)*d,y+sin(a)*d];
      });
      slab(points,z,.045,c);
    }
  }
  function bell() {
    dais(2.4,.29);
    const z=-.44,y=2.59;
    arc(0,y,z,1.73,2,.25,ocean,0,TAU,40,grout);
    arc(0,y,z,1.59,1.74,.38,ivory,0,TAU,40,ochre);
    for(let i=0;i<20;i++){
      const a=TAU*(i-.5)/20+.006,b=TAU*(i+.5)/20-.006;
      arc(0,y,z,1.97,2.14,.41,pick([ivory,chalk,stone]),a,b,2,stone);
    }
    use('metal');
    arc(0,y,z,1.55,1.6,.42,gold,0,TAU,40,honey);
    arc(0,y,z,1.96,1.99,.43,gold,0,TAU,40,honey);
    arc(0,y,z,1.74,1.775,.39,gold,0,TAU,40,honey);
    use('rune');
    arc(0,y,z+.147,1.815,1.835,.03,0xffffff,0,TAU,40);
    for(let i=0;i<24;i++){
      const a=i*TAU/24;
      diamond(cos(a)*1.865,y+sin(a)*1.865,z+.16,.045,i%3?.066:.13,0xffffff,.024,a-PI/2);
    }
    use();
    for (const s of [-1,1]){
      const x=1.72*s;
      lathe(x,z,[[.06,.52,ochre],[.31,.52,ivory],[.4,.42,teal],[.51,.42,gold],[.56,.45,stone],
        [.76,.34,ochre],[1.3,.31,ivory],[1.4,.37,teal],[1.53,.4,gold],[1.6,.4,ivory],[1.65,0]],8);
      const feather=pts=>pts.map(([i,j])=>[i*s,j]);
      slab(feather([[1.94,2.14],[2.18,2.56],[2.54,3.57],[2.27,3.28],[1.99,3.14],[1.72,2.7]]),z,.19,ivory,stone);
      slab(feather([[1.86,2.48],[2.18,2.98],[2.44,3.39],[2.06,3.12]]),z+.12,.06,gold,honey);
      slab(feather([[1.82,2.08],[2.08,2.43],[2.32,2.99],[2.09,2.83],[1.83,2.52]]),z+.17,.11,jade,teal);
      rod([s*1.41,2.64,-.08],[s*2.38,2.64,-.08],.043,honey,8);
      banner(s*2.09,2.63,-.077,.28,1.72,s===1?flag:red,s*.63+index*2);
      diamond(x,2.59,-.10,.29,.5,teal,.27);
      diamond(x,2.59,.04,.22,.39,gold,.05);
      use('rune');jewel(x,2.59,.071,.124,.23,0xfafffd,.08);use();
      sprig(s*1.34,4.18,-.185,.58+rand()*.46,s);
      sprig(s*1.48,4.06,-.18,.5,s,5);
    }
    // Suspended yoke, stone crown and crest
    box(0,4.33,-.14,.32,.23,.86,honey);
    box(0,4.37,-.14,.38,.08,.92,gold);
    diamond(0,4.48,.13,.48,.65,teal,.33);
    diamond(0,4.48,.308,.4,.56,gold,.055);
    diamond(0,4.48,.355,.34,.46,ocean,.045);
    use('rune');sigil(0,4.48,.408,.27,index,0xffffff);
    use('metal');
    arc(0,4.07,.08,.166,.23,.11,gold,0,TAU,16,honey);
    // Moving bell cup. Local origin is the hook at 4.02 m.
    use('swing');
    lathe(0,.11,[
      [1.44,.01,0x73361a],[1.30,.83,copper],[1.195,1.005,sun],
      [1.255,1.045,gold],[1.328,1.03,copper],[1.371,.966,honey],
      [1.455,.922,gold],[1.54,.89,honey],[1.61,.87,teal],[1.799,.811,gold],
      [1.845,.82,honey],[1.886,.797,0xed9d37],[2.25,.69,gold],
      [2.925,.617,sun],[2.99,.658,honey],[3.055,.657,teal],[3.23,.615,sun],
      [3.255,.638,gold],[3.31,.608,honey],[3.47,.52,gold],[3.55,.34,honey],
      [3.62,.22,gold],[3.665,.25,honey],[3.71,.195,gold],[3.71,0]
    ],20,PI/20,.035);
    arc(0,3.765,.11,.136,.205,.121,gold,0,TAU,16,honey);
    cyl(0,1.15,.11,.054,.69,copper,8);
    jewel(0,.851,.11,.169,.255,gold,.175);
    for(let i=0;i<12;i++){
      const a=i*TAU/12;
      const local=(y,r,b=0)=>[sin(a+b)*r,y,.11+cos(a+b)*r];
      q(local(1.622,.881),local(1.694,.859,.089),local(1.787,.829),local(1.694,.859,-.089),sun);
      q(local(3.052,.671),local(3.146,.65,.118),local(3.237,.64),local(3.146,.65,-.118),gold);
      if(i%2===1){
        q(local(1.825,.827),local(2.33,.704,.057),local(2.947,.633),local(2.33,.704,-.057),honey);
        q(local(2.29,.721),local(2.58,.675,.069),local(2.947,.638),local(2.58,.675,-.069),sun);
      }
    }
    for(const s of [-1,1]) {
      diamond(0,2.431,.11+s*.68,.42,.568,honey,.135);
      diamond(0,2.431,.11+s*.751,.373,.503,sun,.074);
      diamond(0,2.431,.11+s*.803,.308,.429,ocean,.05);
      use('swingRune');
      sigil(0,2.431,.11+s*.858,.24,index,0xffffff);
      use('swing');
    }
    use();
  }
  function gate(){
    dais(3.4,.13);
    const y=4.96,z=0;
    const first=Object.fromEntries(Object.entries(parts).map(([name,b])=>[name,b.p.length]));
    // Segmented limestone voussoirs, a dark-and-gold architrave and a band of light.
    arc(0,y,z,3.76,4.76,.65,grout,0,TAU,56,ash);
    for(let i=0;i<28;i++){
      const a=(i-.5)*TAU/28+.005,b=(i+.5)*TAU/28-.005;
      arc(0,y,z,4.42,4.94,.97,pick([ivory,stone,ivory,chalk]),a,b,2,ochre);
      arc(0,y,z,3.65,3.89,.93,pick([ivory,stone,chalk]),a,b,2,stone);
    }
    arc(0,y,z,3.91,4.39,.8,ocean,0,TAU,56,teal);
    use('metal');
    for(const [r,w] of [[3.595,.064],[3.85,.063],[4.34,.087],[4.72,.028]])arc(0,y,z,r,r+w,1,gold,0,TAU,56,honey);
    use('rune');
    arc(0,y,z,3.49,3.552,.16,0xffffff,0,TAU,64);
    for(const s of [-1,1]){
      arc(0,y,.431*s,3.968,3.999,.035,0xffffff,0,TAU,56);
      for(let i=0;i<28;i++){
        const a=TAU*i/28;
        if(i%7)diamond(4.157*cos(a),y+4.157*sin(a),.439*s,.215,.15,0xffffff,.045,a-PI/2);
        else sigil(4.157*cos(a),y+4.157*sin(a),.439*s,.25,i/7%3,0xffffff);
      }
    }
    for(let j=0;j<3;j++)arc(0,y,0,3.33,3.36,.04,0xffffff,j*TAU/3+.28,(j+1)*TAU/3-.28,17);
    // Carry the stonework under the threshold so travellers walk through the ring.
    for(const [name,{p}] of Object.entries(parts)){
      for(let j=(first[name]||0)+1;j<p.length;j+=3){
        const h=p[j];
        if(h<y)p[j]=Math.max(-.36,h-2.14*Math.pow((y-h)/3.33,1.32));
      }
    }
    use();
    for(const s of [-1,1]){
      const x=s*4.38;
      lathe(x,0,[[-.6,1.6,ash],[.11,1.55,stone],[.31,1.46,ivory],[.38,1.4,teal],[.66,1.37,gold],
        [.74,1.4,ivory],[.82,1.33,stone],[1.45,1.11,ivory],[1.58,1.19,gold],
        [1.69,1.19,teal],[1.85,1.08,ochre],[2.56,.83,chalk],[2.66,.94,teal],[2.78,.94,gold],
        [2.86,1,ivory],[3.21,.82,stone],[3.38,0]],8);
      // Each side has two long, upswept and inset ivory pinions.
      for(let i=0;i<2;i++){
        const point=(a,b)=>[(3.35+(a-3.35)*(i?1.28:1))*s,1.8+(b-1.8)*(i?.684:1)];
        const shape=pts=>pts.map(v=>point(...v));
        const d=i?.72:-.47;
        slab(shape([[3.68,1.9],[4.71,2.21],[5.04,3.04],[5.45,6.38],[5.56,8.92],[5.19,10.76],
          [4.86,9.28],[4.39,8.01],[3.44,6.67],[3.95,6.93],[3.35,5.86],[3.81,6.09],[3.46,4.8],[4.25,4.21]]),d,.76,ivory,ochre);
        for(const k of [-1,1]){
          slab(shape([[4.02,2.65],[4.79,3.41],[5.277,6.77],[5.43,8.81],[5.19,10.76],[5.02,9.02],[4.66,7.62],[4.97,7.94],[4.41,6.44],[4.72,6.59],[4.17,5.29],[4.71,5.46]]),d+k*.406,.065,gold,honey);
          slab(shape([[4.44,3.28],[4.83,4.21],[5.18,6.86],[5.27,8.82],[5.179,9.65],[4.96,8],[5.04,8.13],[4.69,6.83],[4.97,7.08],[4.59,5.58],[4.89,5.86]]),d+k*.46,.068,teal,ocean);
          for(let j=0;j<3;j++){
            const a=4.11-j*.09,b=4.39+j*.89;
            slab(shape([[a,b],[a+.37,b+.55],[a-.07,b+.44],[a-.61,b+.01]]),d+k*.412,.09,chalk,stone);
          }
        }
      }
      for(const k of [-1,1]){
        const d=k*1.29;
        diamond(x,3.57,d,.69,1.53,teal,.38);
        diamond(x,3.57,d+k*.201,.53,1.31,gold,.1);
        diamond(x,3.57,d+k*.27,.4,1.07,ocean,.078);
        use('rune');jewel(x,3.57,d+k*.34,.264,.76,0xffffff,.221);use();
      }
      rod([x*.79,5.97,1.26],[s*6.36,5.97,1.26],.068,honey);
      jewel(s*6.36,5.97,1.26,.14,.25,sun);
      banner(s*5.69,5.97,1.29,.672,3.85,flag,s*3);
      banner(s*5.14,5.97,1.29,.215,2.64,red,s*2);
      for(let j=0;j<5;j++){
        const a=(.19+.034*j)*PI;
        sprig(s*4.89*cos(a),y+4.89*sin(a),.527,rand()*1.64+.4,s,10);
      }
      for(let j=0;j<3;j++)sprig(x+s*(j-.6)*.21,2.83,.949,.78+rand()*.72,s);
    }
    for(const k of [-1,1]){
      const d=.57*k;
      diamond(0,9.12,d,1.13,1.853,teal,.32);
      diamond(0,9.12,d+.22*k,.94,1.656,gold,.15);
      diamond(0,9.12,d+.32*k,.754,1.441,indigo,.077);
      arc(0,9.12,d+.386*k,.529,.585,.073,gold,0,TAU,20);
      use('rune');sigil(0,9.12,d+.472*k,.436,2,0xffffff);use();
      for(const s of [-1,1]){
        slab([[s*.63,9.49],[s*1.47,9.67],[s*2.22,9.96],[s*1.57,9.29],[s*1.08,9.03]],
          d+.129*k,.26,ivory,ochre);
        slab([[s*.96,9.3],[s*1.84,9.73],[s*1.39,9.32]],d+.274*k,.04,sun);
      }
    }
    // Inset floor continues through the threshold.
    box(0,.027,0,6.4,.15,1.84,stone);
    for(let j=-4;j<=4;j++)box(j*.676,.112,0,.657,.034,1.81,j%2?ivory:stone);
    use('rune');
    for(let j=-3;j<=3;j++)box(j*.676,.136,0,.24,.012,.24,0xffffff,PI/4);
    use();
  }
  function pillar(x=0,broken=true) {
    const h=broken?3.34:3.23,r=broken?.56:.455;
    function block(y,w,d,col) {
      const k=!broken?0:rand()*.1-.05;
      box(x,y,0,w,d,w,col,k);
    }
    block(-.075,2.94*r,.64,ash);block(.275,2.86*r,.14,stone);block(.433,2.56*r,.18,ivory);
    block(.64,2.36*r,.24,teal);block(.78,2.43*r,.067,gold);
    for(let i=0;i<4;i++){
      const t=(h-.8)/4;
      block(.8+t*(i+.5),2*r+(rand()-.5)*.05,t-.019,pick([stone,ivory,stone,ochre]));
    }
    block(h-.49,2.11*r,.23,teal);block(h-.363,2.2*r,.048,gold);
    block(h-.634,2.2*r,.048,honey);
    for(const s of [-1,1]){
      const z=s*(r+.037);
      box(x,1.697,z,r*.58,1.786,.067,ochre);
      box(x,1.697,z+.045*s,r*.36,1.786,.067,ivory);
      diamond(x,2.26,z+.061*s,r*.58,r*.92,teal,.105);
      diamond(x,2.26,z+.127*s,r*.36,r*.61,gold,.054);
      diamond(x,2.26,z+.164*s,r*.22,r*.4,jade,.036);
      box(x+s*(r+.037),1.69,0,.08,1.786,r*.61,ochre);
      box(x+s*(r+.052),1.72,0,.085,1.77,r*.35,ivory);
    }
    if(broken){
      slab([[x-r,h-.01],[x+r,h-.01],[x+r,3.5],[x+.23,3.68],[x+.14,3.55],[x-.12,3.83],[x-.39,3.95],[x-r,3.92]],0,r*1.92,stone,ochre);
      for(let i=0;i<6;i++)sprig(x-.53+i*.094,3.875-.036*i,.572,rand()*.97+.33,i%2?1:-1);
      slab([[x-r,1.71],[x-.13,1.48],[x-.32,1.46],[x+.19,1.21],[x-.42,1.48],[x-.24,1.52]],r+.05,.01,ash);
    }else{
      block(h-.13,r*2.59,.24,ivory);block(h-.033,r*2.75,.089,stone);
    }
  }
  function arch(){
    const h=3.23;
    pillar(-2.14,false);pillar(2.14,false);
    arc(0,h,0,1.77,2.49,.86,grout,0,PI,26,ash);
    for(let i=0;i<13;i++){
      const a=i*PI/13+.005,b=(i+1)*PI/13-.005;
      arc(0,h,0,1.77,2.55+rand()*.075,.966+rand()*.032,pick([ivory,stone,chalk,ochre]),a,b,2,stone);
      arc(0,h,0,1.663,1.792,1.081,pick([stone,chalk,ivory]),a,b,2,stone);
      arc(0,h,0,2.48,2.69,1.09,ivory,a,b,2,ochre);
    }
    arc(0,h,0,1.89,2.01,1.014,teal,0,PI,26);
    arc(0,h,0,1.981,2.024,1.05,gold,0,PI,26);
    for(const s of [-1,1]){
      for(let i=1;i<12;i++){
        const a=(i+.5)*PI/13;
        diamond(2.245*cos(a),h+2.245*sin(a),.52*s,.115,.17,i%3?ochre:honey,.056,a-PI/2);
      }
      diamond(0,5.373,s*.512,.42,.746,teal,.115);
      diamond(0,5.373,s*.597,.326,.609,gold,.086);
      diamond(0,5.373,s*.653,.261,.491,ocean,.052);
      jewel(0,5.373,s*.71,.165,.337,jade,.115);
      for(let i=0;i<8;i++){
        const a=.58+i*.08;
        sprig(2.647*cos(a),h+2.647*sin(a),.577*s,rand()*1.05+.525,s);
      }
      for(let i=0;i<4;i++)sprig(-2.62*cos(.4+i*.09),h+2.62*sin(.4+i*.09),.56*s,rand()*.93+.2,s,6);
    }
  }
  function camp(){
    // Knotted rugs, shop's rear screen and low bed of planks.
    box(0,.014,-.065,4.19,.091,3.1,bark);
    for(let i=-5;i<=5;i++)box(i*.378,.072,-.068,.363,.092,3.119,pick([fir,pine,wood]));
    box(0,.112,.395,3.06,.044,3.122,red);
    box(0,.135,.395,2.92,.018,3.011,flax);
    box(0,.146,.395,2.856,.011,2.917,flag);
    for(let i=-9;i<=9;i++)box(i*.146,.153,1.72,.064,.007,.094,i%2?gold:ivory,PI/4);
    for(const x of [-1.92,1.92]) {
      for(const z of [-1.4,1.35]){
        cyl(x,1.436,z,.077,3.36,wood,8,.056);
        for(const y of [.25,2.39,2.72,2.95])cyl(x,y,z,.09,.103,gold,8);
        jewel(x,3.164,z,.1,.177,gold);
      }
      rod([x,2.747,-1.65],[x,2.747,1.55],.069,bark);
      const w=x/1.92;
      cord([[x,2.71,1.296],[w*2.3,1.168,1.444],[w*2.61,.052,1.55]],.016,wood);
      box(x*1.357,.152,1.56,.087,.55,.087,wood);
      banner(x,2.52,1.505,.256,1.44,teal,x);
    }
    for(const z of [-1.44,1.33])rod([-2.107,2.648,z],[2.107,2.648,z],.061,wood);
    cyl(0,2,-.54,.082,4.4,bark);
    for(let j=-4;j<=4;j++){
      const c=j%2?ocean:teal;
      box(.419*j,1.326,-1.49,.42,2.475,.053,c);
      diamond(.42*j,1.89,-1.45,.13,.194,j%2?gold:flax,.012);
    }
    for(const y of [1.626,2.19])box(0,y,-1.447,3.8,.032,.035,flax);
    // The canopy is a family of scalloped fabric gores, dipping between poles.
    const edge=(s,t)=>[s*2.263,2.588+.184*Math.pow(Math.abs(s*t),2)-.121*(1-Math.abs(s))*(1-Math.abs(t)),t*1.765-.101];
    const peak=[0,4.014,-.523];
    const roof=(p,h)=>{const v=seg(p,peak,h);v[1]-=sin(PI*h)*.261;return v;};
    const corners=[edge(-1,1),edge(1,1),edge(1,-1),edge(-1,-1),edge(-1,1)];
    for(let i=0;i<4;i++){
      const n=i%2?8:10;
      for(let j=0;j<n;j++) {
        const e=t=>{const p=seg(corners[i],corners[i+1],t);p[1]-=.206*sin(PI*t);return p;};
        const a=e(j/n),b=e((j+1)/n);
        const col=j%2?ivory:red;
        const layers=[0,.05,.075,.274,.55,.79,1];
        for(let k=1;k<layers.length;k++){
          const u=layers[k-1],v=layers[k];
          q(roof(a,u),roof(b,u),roof(b,v),roof(a,v),k===2?gold:k===6?teal:col);
        }
        const am=add(a,[0,-.151,0]),bm=add(b,[0,-.151,0]),cm=add(seg(a,b,.5),[0,-.295,0]);
        q(a,b,bm,am,col);tri(am,bm,cm,j%2?gold:flag);
        rod(am,cm,.015,gold,4);rod(bm,cm,.015,gold,4);
      }
      const a=corners[i];cord([a,roof(a,.25),roof(a,.5),roof(a,.75),peak],.024,gold);
    }
    cyl(0,4.09,-.523,.125,.308,gold,8,.056);
    jewel(0,4.38,-.523,.157,.284,jade);
    tri([0,4.283,-.53],[.98,4.486,-.44],[0,3.962,-.53],flag);
    // Bunting, brass lamps and a shop sign with a star-shaped emblem.
    const line=t=>[(t-.5)*4.61,2.611-.574*sin(t*PI),1.802+.045*sin(t*TAU)];
    for(let i=0;i<15;i++){
      const a=line(i/15),b=line((i+1)/15);
      rod(a,b,.012,bark,4);
      tri(seg(a,b,.09),seg(a,b,.91),add(seg(a,b,.5),[.029,-(.22+rand()*.15),.073]),[gold,teal,red,ivory][i%4]);
    }
    for(const x of [-1.56,1.56]){
      const z=1.176;
      cyl(x,2.224,z,.013,.932,bark,5);
      for(const y of [1.629,2.025])cyl(x,y,z,.142,.078,honey,8);
      lathe(x,z,[[1.628,.098,coral],[1.712,.186,gold],[1.932,.186,coral],[2.04,.105]],8);
      for(let j=0;j<6;j++){
        const a=TAU*j/6;
        rod([x+.176*cos(a),1.694,z+.176*sin(a)],[x+.176*cos(a),1.958,z+.176*sin(a)],.011,honey,4);
      }
      jewel(x,1.451,z,.072,.176,flag);
    }
    box(1.363,2.306,1.724,.068,.857,.063,bark);
    diamond(1.363,2.175,1.788,.45,.495,honey,.094);
    diamond(1.363,2.175,1.857,.402,.441,teal,.062);
    sigil(1.363,2.175,1.929,.279,2,flax);
    // Counter, sacks, produce, folded cloth and spirit bottles.
    function crate(x,y,z,w,h,d) {
      box(x,y+h/2,z,w,h,d,wood);
      for(let j=0;j<4;j++)box(x,y+h*(j+.5)/4,z+d*.51,w,h*.218,.032,j%2?pine:fir);
      for(const i of [-1,1])box(x+i*(w*.5-.063),y+h/2,z+d*.524,.077,h,.06,honey);
      box(x,y+h+.024,z,w+.064,.073,d+.036,pine);
    }
    crate(.251,.153,.801,2.634,.708,.77);
    crate(-1.48,.131,.998,.756,.515,.69);
    crate(1.841,.103,.263,.534,.827,.581);
    crate(-1.56,.131,-.811,.617,.778,.742);
    crate(-1.56,.971,-.811,.638,.466,.55);
    box(.201,.956,.796,.896,.034,.812,teal);
    box(.201,.642,1.234,.893,.631,.03,teal);
    for(const x of [-.16,.56])box(x,.643,1.26,.031,.612,.019,gold);
    sigil(.201,.663,1.269,.208,0,gold);
    for(let i=0;i<13;i++) {
      const x=-1.47+(i%4-1.5)*.171,z=.798+Math.floor(i/4)*.155;
      const y=.797+rand()*.061;
      cyl(x,y,z,.088,.143,pick([coral,gold,red,0xb4cb42]),7,.083);
      tri([x,y+.037,z],[x+.12,y+.156,z+.03],[x+.01,y+.125,z+.04],green);
    }
    for(let j=0;j<6;j++) {
      const x=-.79+(j%3)*.231,z=.613+Math.floor(j/3)*.287,h=.929;
      const c=[jade,0x7551a6,coral,teal,0x4e718f,0x72d2a4][j];
      lathe(x,z,[[h,.079,c],[h+.062,.103,c],[h+.214,.096,c],[h+.253,.043,gold],[h+.334,.052,bark],[h+.369,.038,bark],[h+.369,0]],8);
    }
    for(let j=0;j<4;j++)box(1.12,.992+j*.104,.797,.659,.093,.508,[ocean,gold,flag,ivory][j],rand()*.25-.125);
    for(const x of [-1.969,1.981]){
      lathe(x,.02,[[.038,.244,stone],[.263,.356,ivory],[.576,.291,ochre],[.759,.122,honey],[.784,.19,flax],[.809,0]],9);
    }
  }
  if(type==='bell')bell();
  else if(type==='gate')gate();
  else if(type==='pillar')pillar();
  else if(type==='arch')arch();
  else if(type==='camp')camp();
  else throw new Error('Unknown landmark: '+type);
  const geometries={};
  for(const [name,{p,c}] of Object.entries(parts)) {
    if(!p.length)continue;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(c,3));
    if(name==='swing'||name==='swingRune')g.translate(0,-4.02,0);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    geometries[name]=g;
  }
  return {geometries,flex};
}
const solidMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86});
const metalMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.38,metalness:.21});
export function temple(type,index=0) {
  const key=type+(type==='bell'?index:'');
  if(!cache.has(key))cache.set(key,construct(type,index));
  const {geometries,flex}=cache.get(key);
  const root=new T.Group();
  root.name='Skyworks · '+key;
  const light=geometries.rune?new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}):null;
  let swing=null,silk=null;
  for(const [name,src] of Object.entries(geometries)){
    const isMoving=name==='swing'||name==='swingRune',isLight=name==='rune'||name==='swingRune';
    const mat=isLight?light:name==='metal'||name==='swing'?metalMat:solidMat;
    const mesh=new T.Mesh(name==='silk'?src.clone():src,mat);
    mesh.name=key+' · '+name;
    mesh.castShadow=!isLight; mesh.receiveShadow=!isLight;
    if(name==='silk'){
      silk=mesh.geometry.attributes.position;
      silk.setUsage(T.DynamicDrawUsage);
      mesh.geometry.boundingSphere.radius+=.67;
    }
    if(isMoving){
      if(!swing){swing=new T.Group();swing.position.y=4.02;root.add(swing);}
      swing.add(mesh);
    }else root.add(mesh);
  }
  let motes,pts,charge=0,last=-1,activatedAt=-10,wasActive=false;
  const isGate=type==='gate', count=isGate?56:17;
  if(light){
    const geo=new T.BufferGeometry();pts=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position',pts);
    motes=new T.Points(geo,new T.PointsMaterial({size:isGate?.078:.048,color:0xc9fff6,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
    motes.frustumCulled=false;motes.visible=false;root.add(motes);
  }
  const idle=new T.Color(isGate?0x63928d:0xffe5a1),lit=new T.Color(0x70fff6);
  function update(t,active=false){
    if(active&&!wasActive)activatedAt=t;
    wasActive=active;
    const dt=last<0?.017:Math.max(0,Math.min(.1,t-last));last=t;
    if(light){
      charge+=(Number(!!active)-charge)*(1-Math.exp(-dt*5));
      const age=t-activatedAt;
      light.color.copy(idle).lerp(lit,charge).multiplyScalar(.92+.13*sin(t*2.69+index)+.32*charge+Math.exp(-age*2.25));
      if(swing){
        swing.rotation.z=.036*sin(t*1.45+index)+.44*sin(age*8.06)*Math.exp(-age*1.37);
        swing.rotation.x=.03*cos(t*1.87+index);
      }
      motes.visible=charge>.01;
      if(motes.visible) {
        motes.material.opacity=.84*charge;
        for(let i=0;i<count;i++){
          const k=(i*.618+(t*.23)*(1+.37*sin(144*i)))%1,a=11.73*i+t*.6;
          const r=isGate?(1.28+1.8*(.5+.5*sin(i*7)))*sin(k*PI):1.08+.38*sin(.3*i);
          pts.setXYZ(i,r*cos(a),isGate?.16+8.3*k:.46+3.57*k,r*sin(a)*(isGate?.36:1));
        }
        pts.needsUpdate=true;
      }
    }
    if(silk){
      const p=geometries.silk.attributes.position.array,out=silk.array;
      for(const {start,end,y,length,phase} of flex){
        const a=t*2.91+phase;
        for(let i=start;i<end;i+=3){
          const u=Math.max(0,(y-p[i+1])/length);
          out[i]=p[i]+u*(.165+.092*sin(a-u*5.12));
          out[i+1]=p[i+1]+u*u*(.105+.059*sin(a-u*4.43));
          out[i+2]=p[i+2]+u*(.18+.146*sin(a*1.2-u*7));
        }
      }
      silk.needsUpdate=true;
    }
  }
  update(0);
  return {root,update};
}
