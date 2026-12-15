import * as T from './three.module.min.js';

// All three creatures are built from vertex-painted surfaces. A batch holds
// one material pass and lets small ornamental details share the same draw.
const { PI, sin, cos, sqrt } = Math, TAU = PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const mix = (a,b,t) => a + (b-a)*t;
const smooth = t => (t=clamp(t), t*t*(3-2*t));
const vec = (x,y,z) => new T.Vector3(x,y,z);
const palette = new Map();
const paint = c => {
  if (c instanceof T.Color) return c;
  if (!palette.has(c)) palette.set(c, new T.Color(c));
  return palette.get(c);
};
const blend = (a,b,f) => paint(a).clone().lerp(paint(b),clamp(f));
const V = c => new T.Vector3(...c);
class Batch {
  p=[]; c=[]; i=[];
  add(p,col) {
    const n=this.p.length/3, c=paint(col);
    this.p.push(p[0],p[1],p[2]); this.c.push(c.r,c.g,c.b);
    return n;
  }
  tri(a,b,c,col) {
    const k=this.add(a,col);
    this.add(b,col); this.add(c,col);
    this.i.push(k,k+1,k+2);
  }
  // Closed radial section, with a seamless normal at its meridian.
  loft(length, sides, fn, reverse=false) {
    const base=this.p.length/3;
    for(let i=0;i<=length;i++)for(let j=0;j<sides;j++) {
      const [x,y,z,col]=fn(i/length, j/sides*TAU, i,j);
      this.add([x,y,z],col);
      if (i===length) continue;
      const a=base+i*sides+j,b=base+i*sides+(j+1)%sides,
            c=a+sides,d=b+sides;
      if(reverse)this.i.push(a,c,b,b,c,d);
      else this.i.push(a,b,c,b,d,c);
    }
  }
  oval([x,y,z],[rx,ry,rz],color,n=12,m=8) {
    this.loft(m,n,(u,a)=>{
      const h=(u-0.5)*PI, r=cos(h);
      return [x+rx*r*sin(a),y+ry*sin(h),z+rz*r*cos(a),color];
    });
  }
  wire(path,r,col,sides=4) {
    const pts=path.map(V), n=pts.length-1;
    const right=[],up=[];
    for(let i=0;i<=n;i++){
      const dir=pts[Math.min(i+1,n)].clone().sub(pts[Math.max(i-1,0)]).normalize();
      const base=i ? up[i-1] : Math.abs(dir.y)<.91 ? vec(0,1,0) : vec(1,0,0);
      right.push(dir.clone().cross(base).normalize());
      up.push(right[i].clone().cross(dir).normalize());
    }
    this.loft(n,sides,(u,a,i)=>{
      const radius=typeof r==='function'?r(u):r;
      const p=pts[i].clone().addScaledVector(up[i],cos(a)*radius)
                   .addScaledVector(right[i],sin(a)*radius);
      return [p.x,p.y,p.z,typeof col==='function'?col(u):col];
    });
  }
  // Faceted, ridged, two-sided leaf. Width is measured across the XY plane.
  blade(from,to,width,depth,colors,bend=.4) {
    const [x,y,z]=from, dx=to[0]-x,dy=to[1]-y,dz=to[2]-z;
    const q=width/Math.max(.0001, Math.hypot(dx,dy)),
          mid=[x+bend*dx,y+bend*dy,z+bend*dz],
          l=[mid[0]-dy*q,mid[1]+dx*q,mid[2]],
          r=[mid[0]+dy*q,mid[1]-dx*q,mid[2]],
          f=[mid[0],mid[1],mid[2]+depth],
          b=[mid[0],mid[1],mid[2]-depth*.64];
    this.tri(from,f,l,colors[0]); this.tri(l,f,to,colors[1]);
    this.tri(to,f,r,colors[2]); this.tri(r,f,from,colors[3]);
    this.tri(from,l,b,colors[3]); this.tri(l,to,b,colors[0]);
    this.tri(to,r,b,colors[2]); this.tri(r,from,b,colors[1]);
  }
  ring(x,y,z,r,t,col,n=32,scaleY=1) {
    this.loft(n,6,(u,a)=>{
      const d=r+cos(a)*t;
      return [x+d*cos(TAU*u),y+d*sin(TAU*u)*scaleY,z+sin(a)*t,col];
    },true);
  }
  geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
}

const path = (n,f) => Array.from({length:n+1},(_,i)=>f(i/n));
const lit = () => new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const glow = () => new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide, toneMapped:false});
function place(parent,geometry,material) {
  const m=new T.Mesh(geometry instanceof Batch ? geometry.geometry() : geometry,material);
  parent.add(m);
  return m;
}
// Smooth shape-preserving interpolation in x, shared by body and markings.
function section(rows,x){
  let k=0;
  while(k<rows.length-2 && x>rows[k+1][0]) k++;
  const a=rows[Math.max(k-1,0)],b=rows[k],c=rows[k+1],d=rows[Math.min(k+2,rows.length-1)];
  const t=clamp((x-b[0])/(c[0]-b[0]));
  const evalAt=j=>{
    const delta=c[j]-b[j];
    const m=(p,q)=> (p*q<=0?0:2*p*q/(p+q));
    const left=k===0?delta:m(b[j]-a[j],delta);
    const right=k===rows.length-2?delta:m(delta,d[j]-c[j]);
    return b[j]+delta*smooth(t)+t*(1-t)*((1-t)*left-t*right);
  };
  return [evalAt(1),evalAt(2),evalAt(3)];
}
const profile=[
  // x, vertical center, vertical radius, lateral radius
  [-14.7,1.34,.016,.016],[-14.25,1.1,.28,.68],[-13.3,.78,.44,.78],
  [-11,.17,.83,.92],[-8,-.24,1.48,1.39],[-5,-.03,2.26,2.06],
  [-2,.18,2.87,2.8],[1.3,.05,3.26,3.27],[4.4,-.06,3.24,3.56],
  [7.3,-.2,2.89,3.4],[9.8,-.12,2.18,2.61],[11.05,-.02,1.5,1.82],
  [11.75,.02,.82,.96],[11.97,.02,.28,.38],[12,.02,.01,.01]
];
function skin(x,a,off=0){
  const [y,h,r]=section(profile,x);
  const pleat=cos(42*a)*.035*smooth((-cos(a)-.33)*4)*smooth((x+4)/4)*smooth((12-x)/2);
  return [x,y+cos(a)*(h+off+pleat),sin(a)*(r+off+pleat)];
}
const gilt=0xffda78, pearl=0xfff6cd, aqua=0x76fafa, cream=0xfff2cc;
const gold=[0xc49742,0xffe78e,0xffc552,0xa66534];
// A small diamond glint raised above a surface.
function star(batch,p,r,c=pearl) {
  const [x,y,z]=p;
  batch.oval(p,[r*.66,r*.66,r*.66],c,5,3);
  for(const s of [-1,1]){
    batch.tri([x-r*.54,y,z],[x+r*.54,y,z],[x,y+s*r*2.4,z],c);
    batch.tri([x,y-r*.48,z],[x,y+r*.48,z],[x+s*r*1.65,y,z],c);
  }
}
function mantle(body,light){
  // More samples near the blunt, rounded muzzle.
  body.loft(76,64,(u,a)=>{
    const x=-14.7+26.7*(1-cos(u*PI))*.5;
    const h=cos(a), back=blend(0x1aa7ad,0x0a3764,.18+h*.88);
    const jaw=blend(0x8dd6d0,cream,(-h-.21)*1.84);
    const edge=-.2+.043*sin(x*.86)+smooth((x-7)/5)*.1;
    let color=back.clone().lerp(jaw,smooth((edge-h)*11+.45));
    if(h<-.38)color.multiplyScalar(.92+.08*cos(42*a));
    return [...skin(x,a),color];
  });
  for (const s of [-1,1]){
    const side=(x,a,o=.034)=>skin(x,s*a,o);
    // Throat folds taper toward the snout and blend into the belly.
    for(let i=0;i<8;i++){
      const start=-4.7+i*.39, end=11.8-i*.065;
      body.wire(path(28,u=>side(mix(start,end,u),1.995+i*.144+.043*sin(3*u+i*.35),.014)),
        u=>.029*sin(PI*u),0x78b2b0,4);
    }
    const lip=path(23,u=>side(6.6+5.375*sin(u*PI*.5),1.89-.28*u+.067*sin(PI*u),.032));
    body.wire(lip,u=>.075*sqrt(sin(PI*u)),0x15425a,6);
    light.wire(path(20,u=>side(6.65+5.28*sin(u*PI*.5),1.934-.27*u+.07*sin(PI*u),.045)),u=>.027*sin(PI*u),pearl);
    const eye=side(7.12,1.573,.056);
    const socket=(dx,dy,dz,rx,ry,rz,c,b=body)=>b.oval([eye[0]+dx,eye[1]+dy,eye[2]+s*dz],[rx,ry,rz],c,16,8);
    socket(0,0,0,.49,.354,.17,0x071e42);
    socket(.052,.003,.081,.32,.257,.133,gilt,light);
    socket(.113,.004,.136,.158,.208,.097,0x0b2847);
    socket(.16,.095,.215,.066,.064,.029,pearl,light);
    light.wire(path(18,u=>side(4.9+3.14*u,1.59-.19*sin(u*2.95),.08)),u=>.078*sqrt(sin(u*PI)),gilt,6);
    // Gilded arcs and a navigation star etched into each cheek.
    for(let j=0;j<2;j++){
      light.wire(path(36,u=>side(-11.6+17.4*u,.99+.4*cos(u*TAU*1.14+.5)+j*.097,.065)),
        u=>.038*sqrt(sin(u*PI)),j?aqua:gilt);
    }
    for(let i=0;i<2;i++){
      light.wire(path(44,u=>side(2.35+(1.28+i*.21)*cos(u*TAU),.9+(.414+.06*i)*sin(u*TAU),.08)),
        i?.024:.041,gilt);
    }
    star(light,side(2.35,.9,.15),.39,gilt);
    const chart=[[-10.7,1.47],[-8.2,1.12],[-6.84,1.31],[-5.12,.76],[-3.4,1.12],[-1.73,.83],[-.2,1.015]];
    chart.forEach(([x,a],i)=>{
      const p=side(x,a,.1); star(light,p,.078+(i%3)*.03,i%2===0?pearl:aqua);
      if(!i)return;
      const [px,pa]=chart[i-1];
      light.wire(path(5,u=>side(mix(px,x,u),mix(pa,a,u),.068)),.019,gilt);
    });
    for(let i=0;i<33;i++){
      const x=-10+20.7*((i*.618034)%1);
      const a=.27+1.19*((i*.414213+.08)%1);
      const radius=.03+.046*(1+sin(i*5.3))*.5;
      light.oval(side(x,a,.047),[radius*1.35,radius,radius],i%4?0x9ceeed:pearl,5,3);
    }
    // Nautical pearl knobs on the rostrum.
    for(let i=0;i<5;i++){
      const p=side(8.2+i*.745,.55+i*.091,.025);
      body.oval(p,[.145,.118,.145],0x298da3,8,4);
      light.oval([p[0],p[1]+.085,p[2]+.068*s],[.05,.05,.05],gilt,6,4);
    }
    // Long, weightless chin tassels swept back by the wind.
    for(let i=0;i<2;i++) {
      const [x,y,z]=side(8.4-i*.53,2+i*.15);
      const thread=u=>[x-(13+4.3*i)*u,y-(1.8+i*.52)*sin(u*PI*.73)-.58*sin(8*u)*u,
                          z+s*((1.75+i*.8)*sin(u*PI*.7)+1.9*u)];
      light.wire(path(30,thread),u=>.053*(1-u*.88),i?aqua:gilt);
      star(light,thread(.46),.102);
      star(light,thread(.76),.083);
    }
  }
  // Dorsal sickle with a metallic leading edge.
  const crest=(u,a)=>[-5.7-1.6*u-u*u*.67+1.91*(1-u)**1.65*cos(a),
    1.44+2.17*u, .49*(1-u)*sin(a)];
  body.loft(12,16,(u,a)=>[...crest(u,a),blend(0x10547c,0x39b6bc,u)]);
  light.wire(path(14,u=>crest(u,0)),u=>.061*sin(PI*u),gilt);
  // Forked fluke; the trailing edge climbs into the two pointed tips.
  for(const s of [-1,1]){
    const fluke=(u,a)=>{
      const w=(1-u)**.61*(1.01+1.37*sin(PI*u));
      return [-13.83-1.87*u-1.69*u*u+w*cos(a),1.08+.45*u+1.08*u*u+.39*(1-u)*sin(a),
        s*(.14+5.73*u-.52*u**4)];
    };
    body.loft(22,14,(u,a)=>[...fluke(u,a),blend(0x144776,0x39d9ce,u*.92+sin(a)*.1)]);
    for(const a of [0,PI])light.wire(path(22,u=>fluke(u,a)),u=>.071*(1-.68*u),a?gilt:aqua,5);
    light.wire(path(34,u=>[-17.2-u*13,2.56+1.7*sin(PI*u*.85)+.29*sin(9*u),
      s*(5.3+u*1.85+.26*sin(u*TAU))]),u=>.07*(1-u)**.7,u=>blend(gilt,aqua,u));
  }
}

function pectoral(parent,s,painted,luminous) {
  const anchor=new T.Group(),b=new Batch(),g=new Batch();
  anchor.position.set(4.35,-.96,s*2.83); parent.add(anchor);
  const point=(u,a)=>{
    const chord=(1-u)**.54*(1.41+1.04*sin(u*PI)+.055*sin(39*u));
    return [-8.74*u**1.48+chord*cos(a), -2.54*sin(u*2.49)-.89*u+.61*(1-u)**.8*sin(a),
      s*(8.3*u-1.08*u**4)];
  };
  b.loft(39,16,(u,a)=>{
    const upper=blend(0x14547c,0x3fc5c0,u);
    const color=blend(upper,cream,1.36*u-.68*sin(a)-.4);
    return [...point(u,a),color];
  });
  for(const a of [0,PI,.49,-1.3]){
    g.wire(path(38,u=>point(u,a)),u=>(a===0?.081:.049)*(1-u*.75),a===0?gilt:aqua);
  }
  for(let j=1;j<=8;j++) {
    const u=j*.082;
    b.oval(point(u,0),[.126,.125,.138],j%3?cream:gilt,7,4);
    if (j%2===1) star(g,point(u,-1.68),.088,pearl);
  }
  const tip=point(1,0);
  g.wire(path(20,u=>[tip[0]-8.1*u,tip[1]+.51*sin(TAU*u)+u*.76,tip[2]-s*.87*u]),u=>.055*(1-u),gilt);
  place(anchor,b,painted); place(anchor,g,luminous);
  return anchor;
}
// Precompute the two components of a travelling wave. Only vertices aft
// of the shoulder need to move, including every filigree stroke on the tail.
function swim(mesh){
  const a=mesh.geometry.attributes.position;
  const n=a.count, sine=new Float32Array(n),cosine=new Float32Array(n),y0=new Float32Array(n);
  const affected=[];
  for(let i=0;i<n;i++){
    const x=a.getX(i);
    if(x> -2.7)continue;
    const w=smooth((-x-2.7)/16)*2.83, phase=(x+11)*.142;
    affected.push(3*i+1); sine[i]=w*sin(phase); cosine[i]=w*cos(phase);
    y0[i]=a.getY(i);
  }
  a.setUsage(T.DynamicDrawUsage);
  mesh.geometry.boundingSphere.radius+=3;
  return t=>{
    const s=sin(t*.97),c=cos(t*.97);
    for(let k=0;k<affected.length;k++){
      const j=affected[k],i=(j-1)/3;
      a.array[j]=y0[i]+s*cosine[i]+c*sine[i];
    }
    a.needsUpdate=true;
  };
}
function wake(parent,luminous){
  const b=new Batch();
  for(let s=0;s<78;s++) {
    const a=TAU*(.618033989*s%1), u=.178219*s%1;
    const p=[-8-25*u,(2+4*u)*sin(a)+1,(3+7*u)*cos(a)];
    const r=(.043+.081*(.72471*s%1))*(1-u*.61);
    b.tri([p[0]-r,p[1],p[2]],[p[0]+r,p[1],p[2]],[p[0],p[1]+1.7*r,p[2]],gilt);
    b.tri([p[0]-r,p[1],p[2]],[p[0]+r,p[1],p[2]],[p[0],p[1]-1.7*r,p[2]],pearl);
  }
  const m=place(parent,b,luminous),p=m.geometry.attributes.position;
  p.setUsage(T.DynamicDrawUsage);
  const base=p.array.slice();
  m.geometry.boundingSphere.radius+=1.5;
  return t=>{
    for(let i=0;i<p.count;i+=6){
      const shift=.67*sin(i*8.52+t), glow=.64+.56*cos(1.93*i+t*2.3);
      const x=base[i*3+6],y=base[i*3+1];
      for(let j=i*3;j<(i+6)*3;j+=3){
        p.array[j]=x+(base[j]-x)*glow+.7*cos(1.75*t+i);
        p.array[j+1]=y+(base[j+1]-y)*glow+shift;
      }
    }
    p.needsUpdate=true;
  };
}
export function whale(){
  const root=new T.Group(), swimmer=new T.Group();
  root.add(swimmer);
  const b=new Batch(),g=new Batch(),painted=lit(),luminous=glow();
  mantle(b,g);
  const deform=swim(place(swimmer,b,painted)), gild=swim(place(swimmer,g,luminous));
  const fins=[-1,1].map(s=>pectoral(swimmer,s,painted,luminous));
  const trail=wake(swimmer,luminous);
  return {root,update(t=0){
    swimmer.rotation.x=.09*sin(.63*t);
    swimmer.rotation.z=.055*sin(.97*t+1.6);
    fins.forEach((fin,i)=>{
      const s=i*2-1;
      fin.rotation.x=s*(.285*sin(.97*t+.2*s+.63)-.04);
      fin.rotation.y=-s*.092*cos(.97*t+.75);
      fin.rotation.z=.075*cos(.97*t+1.56);
    });
    deform(t); gild(t); trail(t);
  }};
}

const onyx=[0x243554,0x4f627a,0x1a243f,0x132340],
      bronze=[0xa35b2a,0xffcb6d,0xc3793c,0x76452d],
      ruby=[0xff6d40,0xff262e,0xa41444,0xda1e3a],
      violet=[0x5d3e72,0x794a7b,0x302347,0x44305d];
const wispGeometry=[];
function forge(boss){
  const armor=new Batch(),fire=new Batch(),wing=new Batch(),halo=new Batch();
  armor.oval([0,.012,0],[.426,.459,.367],0x111c36,14,9);
  // Layered guard feathers around the main optic.
  for(let i=0;i<12;i++){
    const a=i*TAU/12, f=i%2===0;
    const ray=(r,z)=>[cos(a)*r,sin(a)*r,z];
    armor.blade(ray(.234,.208),ray(f?.517:.466,-.16),.137,.098,f?onyx:violet);
    armor.blade(ray(.301,.273),ray(f?.452:.406,.109),.041,.039,bronze);
  }
  armor.ring(0,0,.282,.283,.067,0xaf6836,24,.977);
  armor.ring(0,0,.332,.242,.039,0x321a32,24);
  armor.ring(0,0,.326,.315,.018,0xffcc79,24);
  fire.ring(0,0,.356,.217,.017,0xff8050,22);
  fire.oval([0,0,.365],[.205,.208,.112],0xff2038,22,11);
  fire.oval([0,.001,.441],[.132,.16,.053],0xff854a,14,8);
  fire.oval([0,0,.484],[.049,.134,.022],0x370c24,10,7);
  fire.oval([-.043,.055,.502],[.032,.032,.016],0xfffad0,8,5);
  // Heavy owl brows, horn-like pinions and a brass beak.
  armor.blade([0,-.19,.369],[0,-.495,.32],.096,.188,bronze);
  for(const s of [-1,1]){
    armor.blade([0,.168,.33],[s*.56,.759,-.088],.153,.125,onyx,.512);
    armor.blade([s*.027,.193,.376],[s*.54,.647,.104],.068,.058,bronze,.53);
    armor.blade([s*.232,.319,.157],[s*.53,.75,-.122],.077,.067,ruby);
    armor.blade([s*.24,.18,-.024],[s*.688,.53,-.223],.084,.114,violet);
    armor.blade([s*.165,-.211,.145],[s*.386,-.617,-.131],.087,.097,onyx);
    fire.blade([s*.26,-.312,.204],[s*.358,-.524,.057],.031,.034,ruby);
    armor.blade([s*.17,-.149,-.062],[s*.255,-.615,-.316],.084,.079,bronze);
    if (boss){
      armor.blade([s*.118,.206,.04],[s*.29,.89,-.176],.141,.131,bronze);
      armor.blade([s*.139,.342,.127],[s*.256,.785,-.074],.064,.062,ruby);
      armor.blade([s*.335,-.11,.034],[s*.59,-.592,-.107],.123,.11,bronze);
      armor.blade([s*.309,-.126,.113],[s*.517,-.48,.014],.079,.065,onyx);
    }
  }
  if(boss) {
    armor.blade([0,.32,.12],[0,.814,.05],.099,.128,bronze);
    fire.blade([0,.36,.23],[0,.678,.17],.059,.064,ruby);
  }
  armor.blade([0,-.18,-.034],[0,-.805,-.242],.149,.157,onyx);
  armor.blade([0,-.451,.107],[0,-.711,-.079],.088,.09,bronze);
  fire.blade([0,-.498,.161],[0,-.64,.063],.043,.047,ruby);
  // Wing geometry is shared and mirrored, with a joint at the shoulder.
  for(let i=0;i<5;i++){
    const tx=.149+i*.13,ty=-.998+i*.112;
    const start=[i*.051,.016+i*.014,-.115-i*.023];
    const tip=[tx,ty,-.153-i*.055];
    wing.blade(start,tip,.127,.092,i%2?onyx:violet,.465);
    wing.blade([tx*.66,ty*.64,-.018-i*.052],
      [tx*.963,ty*.985,-.137-i*.055],.055,.038,i%2?bronze:ruby,.076);
  }
  wing.blade([-.131,.023,.032],[.644,-.257,-.093],.199,.161,onyx);
  wing.blade([-.081,.093,.119],[.573,-.203,.066],.094,.083,bronze);
  wing.blade([.039,.079,.207],[.403,-.119,.164],.036,.042,ruby);
  wing.blade([-.046,-.062,.116],[.331,-.585,.003],.128,.085,onyx);
  wing.blade([.066,-.162,.172],[.285,-.493,.076],.039,.036,bronze);
  if(boss){
    wing.blade([.106,.026,-.04],[.833,.352,-.155],.152,.083,bronze);
    wing.blade([.217,.071,.041],[.753,.274,-.079],.081,.067,ruby);
    wing.blade([.175,.025,-.097],[1.02,.038,-.28],.175,.106,onyx);
    wing.blade([.245,.03,.016],[.961,.004,-.147],.071,.057,bronze);
    halo.ring(0,0,-.339,.729,.021,0xef9a53,42);
    halo.ring(0,0,-.339,.686,.009,0xff4752,42);
    for(let i=0;i<16;i++){
      const a=i*TAU/16, p=(r,z)=>[cos(a)*r,sin(a)*r,z];
      halo.blade(p(.649,-.33),p(i%2?.812:.925,-.331),.072,.053,i%2?bronze:ruby);
      if(i%2===0)halo.blade(p(.691,-.27),p(.842,-.283),.027,.038,gold);
    }
  }
  return [armor.geometry(),fire.geometry(),wing.geometry(),boss?halo.geometry():null];
}
export function wisp(boss=false){
  const key=+!!boss;
  const [shell,lens,feather,crown]=wispGeometry[key]??(wispGeometry[key]=forge(boss));
  const root=new T.Group(),sway=new T.Group();
  root.add(sway);
  const metal=lit(),energy=glow();
  const core=place(sway,shell,metal); core.castShadow=true;
  const optic=place(sway,lens,energy);
  const wings=[-1,1].map(s=>{
    const w=place(sway,feather,metal);
    w.position.set(.318*s,.217,.015);
    w.scale.x=s; return w;
  });
  const halo=crown&&place(sway,crown,energy);
  const scale=boss?2.18:1;
  sway.scale.setScalar(scale);
  return {root,update(t=0,hurt=0,charge=0) {
    const h=clamp(hurt),c=clamp(charge), pulse=.5+.5*sin(6*t+c*11);
    metal.emissive.setRGB(1.74*h+c*(.22+.19*pulse),.86*h+.027*c,.58*h+.016*c);
    energy.color.setRGB(1+c*.5+h,1+c*1.21+pulse*.16+h*2,1+c*.448+h*2);
    sway.rotation.set(.063*sin(2.76*t)+.148*c-.169*h,.089*sin(1.94*t),.078*sin(2.14*t)+.16*h*cos(33*t));
    optic.scale.set(1+c*.18,(1+c*.15)*(1-.055*pulse),1+c*.048);
    for(let i=0;i<2;i++){
      const s=i*2-1;
      const flap=.193*sin(t*(boss?3.13:4.42));
      wings[i].rotation.set(.021+.054*sin(3.1*t),s*(.16+flap*.5),s*(.107+flap+.933*c-.298*h));
    }
    if(halo)halo.rotation.z=t*.5+c*1.2;
  }};
}

// The flock uses three instanced batches, one body and two articulated wings.
export function flock(){
  const root=new T.Group(), material=lit();
  const ivory=0xfffdf2, gray=0xc1dee8, dark=0x213b57;
  function batch(g){
    const m=new T.InstancedMesh(g.geometry(),material,10);
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.boundingSphere=new T.Sphere(vec(0,0,0),21);
    root.add(m); return m;
  }
  const torso=new Batch();
  torso.oval([0,0,.002],[.097,.104,.294],ivory,8,5);
  torso.oval([0,.067,.244],[.079,.087,.097],ivory,7,4);
  for(const s of [-1,1]) {
    torso.tri([0,.067,.437],[.039*s,.088,.31],[0,.036,.312],0xffb749);
    torso.tri([0,.017,-.103],[s*.135,.078,-.399],[0,.054,-.361],ivory);
  }
  const body=batch(torso);
  const wings=[-1,1].map(s=>{
    const b=new Batch();
    const point=(x,y,z)=>[s*x,y,z];
    const a=point(0,0,.11),b0=point(0,0,-.148);
    const u=point(.378,.119,.157),v=point(.405,.086,-.147);
    const m=point(.663,.059,-.027),n=point(.61,.042,-.184);
    b.tri(a,b0,u,ivory); b.tri(b0,u,v,gray);
    b.tri(u,v,m,ivory); b.tri(v,m,n,gray);
    for(let i=0;i<4;i++) {
      const tip=point(.947-i*.084,-.064-i*.003,-.202-i*.029);
      const base=point(.682-i*.048,.055,-.012-i*.042);
      b.tri(base,point(.63-i*.045,.051,-.074-i*.039),tip,dark);
      b.tri(base,point(.509,.08,-.106),point(.63-i*.045,.051,-.074-i*.039),ivory);
    }
    return batch(b);
  });
  const matrix=new T.Matrix4(),joint=new T.Matrix4(),rotation=new T.Euler(0,0,0,'YXZ');
  function update(t=0) {
    for(let i=0;i<10;i++){
      const phase=3.883*i, r=9.75+7.2*(.4142*i%1);
      const a=phase+t*(.227+.044*cos(phase)), y=2.26*sin(phase+t*.83)+.71*cos(4*a);
      const s=.78+.41*(.678*i%1);
      rotation.set(-.059*cos(t*.83+phase),-a,.153+.108*sin(t*.53+phase),'YXZ');
      matrix.makeRotationFromEuler(rotation).scale(vec(s,s,s)).setPosition(r*cos(a),y,r*sin(a));
      body.setMatrixAt(i,matrix);
      const flap=.123+.642*sin(t*6.2+phase)*smooth((cos(.73*t+phase)+.24)*1.47);
      for(let j=0;j<2;j++){
        joint.makeRotationZ((2*j-1)*flap).setPosition(0,.028*s,0);
        wings[j].setMatrixAt(i,joint.premultiply(matrix));
      }
    }
    body.instanceMatrix.needsUpdate=true;
    wings[0].instanceMatrix.needsUpdate=wings[1].instanceMatrix.needsUpdate=true;
  }
  update();
  return {root,update};
}
