import * as T from './three.module.min.js';

// CPU profile. Entirely opaque triangular brush strokes in local meadow tiles.
// Hollow crowns and overlapping fans keep the silhouette detailed at a distance.
const {sin,cos,sqrt,PI,abs,min,max,floor} = Math, TAU = 2*PI;
const V = (x,y,z) => new T.Vector3(x,y,z);
const palette = rgb => rgb.map(x => new T.Color(x));
const bark = palette([0x4c3438,0x623f3c,0x73483d,0x865544,0x976448,0xb7784f]);
const leaves = {
  green:palette([0x144c49,0x236450,0x377e4d,0x589e45,0x7fbc42,0xaed545,0xcee865,0xf0f68f]),
  gold:palette([0x963d2e,0xb74821,0xd46416,0xf58a16,0xffad27,0xffcb36,0xffe759,0xfff6a4]),
  pink:palette([0x883750,0xa9425e,0xcf5973,0xf47793,0xff94af,0xffb3be,0xffd3ce,0xfff3dd])
};
const blades = palette([0x468038,0x5f9b37,0x79b73c,0x8fc445,0xa4cf44,0xb8de52,0xc9e967,0xeaef89]);
const flowers = [
  palette([0xffefda,0xfffefd,0xffb522]),palette([0x6955dc,0xa7a6ff,0xe9f5ff]),
  palette([0xff9a19,0xffdf42,0xfff4c7]),palette([0x558be2,0x87d6ff,0xfffcf9])
];
const tint = (p,i) => p[min(p.length-1,max(0,Math.round(i)))];
const east = V(1,0,0), north = V(0,0,1);

export function lightFlora(scene,islands,height,trees) {
  let seed = 475293;
  const rnd = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const near = r => (rnd() * 2-1)*r;
  const root = new T.Group();
  root.name = 'Floating gardens · light';
  scene.add(root);
  const lit = new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,vertexColors:true});
  const painted = new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,vertexColors:true});
  let pos = [], colors = [], flex = [];
  function tri(a,b,c,tint,k=1) {
    pos.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
    const r=tint.r*k,g=tint.g*k,d=tint.b*k;
    colors.push(r,g,d,r,g,d,r,g,d);
  }
  function finish(name,material) {
    if(!pos.length) return null;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    if(material===lit) geo.computeVertexNormals();
    geo.computeBoundingSphere();
    const obj = new T.Mesh(geo,material);
    obj.name = name;
    root.add(obj);
    const batch = {obj,count:pos.length/9,wind:new Float32Array(flex)};
    pos=[];colors=[];flex=[];
    return batch;
  }
  // Triangular cross section for twigs, a broad twisting hexagon for the bole.
  function limb(path,radii,n) {
    let prev,axis=east.clone();
    const tintOffset=near(.65);
    for(let j=0;j<path.length;j++){
      const p=path[j];
      const v=path[min(path.length-1,j+1)].clone().sub(path[max(0,j-1)]).normalize();
      if(abs(v.dot(axis))>.97) axis=north.clone();
      const w=v.clone().cross(axis).normalize();
      axis=w.clone().cross(v);
      const ring=[];
      for(let i=0;i<n;i++){
        let a=TAU*i/n+.1*j;
        const r=radii[j]*(1+near(.09));
        ring.push(p.clone().addScaledVector(axis,r*cos(a)).addScaledVector(w,r*sin(a)));
      }
      if(prev) for(let i=0;i<n;i++) {
        const m=(i+1)%n, k=tintOffset+(j===1?1.3:2.5)+(i%3-1)*.9;
        tri(prev[i],prev[m],ring[i],tint(bark,k));
        if(radii[j]) tri(ring[i],prev[m],ring[m],tint(bark,k+near(.65)));
      }
      prev=ring;
    }
  }
  function crown(o,r,h,p,level,small=false) {
    const sides=small?4:6, angle=rnd()*TAU;
    const bot=o.clone().add(V(-.14*r,-h,.05*r)), top=o.clone().add(V(.19*r,h,near(.2*r)));
    let lo=[],hi=[];
    for(let k=0;k<sides;k++) {
      const a=angle+TAU*k/sides, s=r*(1+near(.17));
      lo.push(o.clone().add(V(s*cos(a), h*(small?near(.2):-.28+near(.22)), -s*sin(a))));
      hi.push(o.clone().add(V(.83*s*cos(a+.23), h*(.46+near(.2)), -.83*s*sin(a+.23))));
    }
    for(let k=0;k<sides;k++){
      const j=(k+1)%sides;
      const a=angle+TAU*(k+.5)/sides;
      const l=level-.65*cos(a)-.43*sin(a)+near(.65);
      tri(bot,lo[j],lo[k],tint(p,l-1.8));
      if(small) tri(lo[k],lo[j],top,tint(p,l+1));
      else {
        tri(lo[k],lo[j],hi[k],tint(p,l-.52));
        tri(lo[j],hi[j],hi[k],tint(p,l+.36));
        tri(hi[k],hi[j],top,tint(p,l+1.45));
      }
    }
    // Short sun-catching sprays at the margins of each clump.
    for(let j=0;j<(small?4:14);j++){
      const a=j*2.4+angle, up=near(.75), d=r*(1-.42*up*up+near(.11));
      const x=cos(a),z=sin(a), w=r*(.06+rnd()*.12);
      const base=o.clone().add(V(d*x,up*h,d*z));
      const tip=base.clone().add(V(x*w*1.95+w*.6,near(1.75*w),z*w*1.9));
      const a1=base.clone().add(V(-z*w,-w*.66,x*w));
      const a2=base.clone().add(V(z*w,w*.66,-x*w));
      tri(a1,a2,tip,tint(p,level+up*2.1+near(1)+1));
    }
  }
  const canopy=[];
  for (const tree of trees) {
    const {x,z,s=1,type='green'}=tree, y=height(x,z);
    if(!Number.isFinite(y)) continue;
    const a=rnd()*TAU,h=s*(1+near(.105)),r=s*(1+near(.13));
    const drift=V(.76+near(.7),0,near(.77)).multiplyScalar(r);
    const curve=V(cos(a),0,sin(a)).multiplyScalar(r);
    const pt=(v,d,b)=>V(x,y+v*h,z).addScaledVector(drift,d).addScaledVector(curve,b);
    const spine=[pt(-.3,0,0),pt(.39,0,0),pt(1.72,.19,.19),pt(2.77,.36,-.12),pt(3.86,.48,-.23),pt(5.08,1,.19),pt(6.96,1.34,.27)];
    limb(spine,[.66,.41,.34,.27,.22,.13,.04].map(v=>v*r),6);
    const p=leaves[type]||leaves.green;
    crown(spine[6],1.98*r,1.32*h,p,4.55);
    for(let i=0;i<7;i++){
      const f=i/7,dir=a+i*2.4+near(.12);
      const u=V(sin(dir),0,cos(dir)), w=V(cos(dir),0,-sin(dir));
      const start=spine[3+floor(f*3)];
      const end=pt(4.36+2.2*f+near(.27),1+f*.4,0).addScaledVector(u,(2.86-f*1.23+near(.32))*r);
      const knee=start.clone().lerp(end,.62).addScaledVector(w,near(.35*r));
      knee.y-=(.36+rnd()*.37)*h;
      const fork=start.clone().lerp(knee,.48);
      fork.y+=.24*h;
      limb([start,fork,knee,end],[.18*r,.145*r,.089*r,0],3);
      const side=end.clone().addScaledVector(w,(rnd()<.5?-1:1)*1.16*r);
      side.y+=near(.57*h);
      limb([knee,side],[.085*r,0],3);
      const l=2.65+f*1.63-.56*u.x+.46*u.z;
      crown(end,(1.69+near(.22))*r,(1.11+near(.14))*h,p,l);
      crown(side,1.21*r,.88*h,p,l+near(.7),true);
      if(i<4){
        const rp=pt(-.16,0,0).addScaledVector(u,1.51*r), g=height(rp.x,rp.z);
        if(Number.isFinite(g)&&abs(g-y)<1.25) {
          rp.y=g-.15;
          limb([spine[1],rp],[.28*r,0],3);
          rp.y=g+.23*h;
          crown(rp,.74*r,.54*h,leaves.green,2.9+near(.8),true);
        }
      }
    }
    finish('Wind tree · '+type,lit);
    canopy.push([x+2.5*r,z-1.55*r,12*r*r]);
  }
  const tiles=[];
  function bend(i,magnitude){
    flex.push(i,pos[i],magnitude);
  }
  function tuft(x,y,z,s,k,light){
    const lean=s*(.14+near(.09)), rot=rnd()*TAU;
    for(let i=0;i<k;i++){
      const a=rot+i*2.4, dx=cos(a), dz=sin(a);
      const offset=s*(.07+rnd()*.4), r=s*(.085+rnd()*.11);
      const xx=x+dx*offset,zz=z+dz*offset;
      const h=s*(1.16-.73*offset/s+near(.18));
      const base1=V(xx-r*dz,y-.043,zz+r*dx), base2=V(xx+r*dz,y-.045,zz-r*dx);
      const tip=V(xx+dx*offset*.9+lean,y+h,zz+dz*offset*.9);
      tri(base1,base2,tip,tint(blades,light+near(1.95)),.97);
      bend(pos.length-3,.22*h);
    }
  }
  function bloom(x,y,z,s,kind){
    const p=flowers[kind],a=TAU*rnd(),r=s*(.235+near(.042));
    const top=V(x+.15*s,y+s,z+near(.14*s));
    const k=pos.length, w=.049*s;
    tri(V(x-w,y-.025,z+w),V(x+w,y-.025,z-w),top,blades[0]);
    bend(k+6,.16*s);
    // A second tapered leaf keeps a visible stem in side views.
    const joint=V(x+.09*s,y+.60*s,z);
    tri(V(x+w,y-.02,z+w),V(x+.19*s,y+.35*s,z+.19*s),joint,blades[1]);
    bend(k+12,.06*s);
    bend(k+15,.095*s);
    const nc=kind%2?4:5;
    const inner=top.clone().add(V(0,.34*r,.07*r));
    for(let i=0;i<nc;i++){
      const angle=a+TAU*i/nc, xx=cos(angle), zz=-sin(angle);
      const dy=(.39-.59*zz+near(.18))*r;
      const tip1=V(top.x+(xx+zz*.52)*r,top.y+dy,top.z+(zz-xx*.52)*r);
      const tip2=V(top.x+(xx-zz*.52)*r,top.y+dy+r*.22,top.z+(zz+xx*.52)*r);
      tri(inner,tip2,tip1,p[i%2]);
    }
    const v=.52*r;
    tri(inner.clone().add(V(-v,.16*v,v)),inner.clone().add(V(v,.16*v,v)),inner.clone().add(V(0,v*1.31,-v)),p[2]);
    for(let i=k+18;i<pos.length;i+=3) bend(i,.16*s);
  }
  for(const island of islands){
    const {x,z,r}=island, n=Math.ceil(r/4);
    for(let j=-n;j<n;j++) for(let i=-n;i<n;i++) {
      const dx=4*i+2,dz=4*j+2;
      if(dx*dx+dz*dz>(r+2.84)**2) continue;
      const tx=x+dx,tz=z+dz;
      const layers=[];
      const wave=sin(tx*.59+tz*.72)+cos(tz*.87-tx*.55);
      const kind=wave<-.96?3:wave>.95?2:wave<0?1:0;
      for(let layer=0;layer<3;layer++){
        const num=[11,30,70][layer];
        for(let q=0;q<num;q++){
          const xx=tx+near(2), zz=tz+near(2);
          const d=(xx-x)**2+(zz-z)**2;
          if(d<4||d>r*r) continue;
          const y=height(xx,zz);
          if(!Number.isFinite(y)) continue;
          const l=sin(xx*1.05+zz*.45)+sin(zz*1.48-xx*.66);
          const tall=rnd()*.18+.20+.043*l;
          let value=3.2+l*.54+near(1.17);
          for(const [u,v,r2] of canopy) if((xx-u)**2+(zz-v)**2<r2) {value-=1.8;break;}
          tuft(xx,y,zz,tall,layer===0?3:4,value);
          if(q<(layer===0?1:layer===1?7:14)&&l>-.84){
            bloom(xx,y,zz,tall*1.24+.04,rnd()<.2?0:kind);
          }
        }
        const part=finish('Meadow',painted);
        if(part) {
          part.obj.visible=false;
          part.layer=layer;
          layers.push(part);
        }
      }
      if(layers.length) tiles.push({x:tx,z:tz,y:island.y,layers});
    }
  }
  const ranges=[27,17,10];
  let nearTiles=[];
  let px=Infinity,pz=Infinity,py=Infinity;
  return function update(t,position){
    // Nearby tufts gain extra layers. The baseline stays in place across switches.
    if((px-position.x)**2+(pz-position.z)**2+(py-position.y)**2>.45) {
      px=position.x;pz=position.z;py=position.y;
      for(const m of nearTiles) m.obj.visible=false;
      nearTiles=[];
      let remaining=19000;
      for(const tile of tiles){
        const dist=(tile.x-px)**2+(tile.z-pz)**2+(tile.y-py)**2*.47;
        for(const part of tile.layers){
          if(dist>ranges[part.layer]**2) continue;
          part.order=dist*(1+part.layer*.15);
          part.phase=tile.x*.85+tile.z*.4;
          nearTiles.push(part);
        }
      }
      nearTiles.sort((a,b)=>a.order-b.order);
      for(const part of nearTiles) {
        if(part.count>remaining) continue;
        remaining-=part.count;
        part.obj.visible=true;
      }
    }
    for(const part of nearTiles){
      if(!part.obj.visible || part.order>170) continue;
      const a=part.obj.geometry.attributes.position, wind=part.wind;
      const wav=sin(t*2.06-part.phase)*.71+sin(t*3.4-.6*part.phase)*.29;
      for(let i=0;i<wind.length;i+=3) a.array[wind[i]]=wind[i+1]+wind[i+2]*wav;
      a.needsUpdate=true;
    }
  };
}
