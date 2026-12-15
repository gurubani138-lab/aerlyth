// Aérlyth • the wind courier. Character & wings built from swept, hand-shaped surfaces.
// One indexed vertex-colour mesh per articulated piece. Dimensions in metres.
import * as T from './three.module.min.js';

const TAU=2*Math.PI, {sin,cos,pow,abs,min,max}=Math;
const vec=(x,y,z)=>new T.Vector3(x,y,z);
const up=vec(0,1,0);
const palettes=[
 [0x86182f,0xd52a30,0xff4534,0xff7651,0x064466,0x127e8e,0x20b0ac,0x8ff4e3],
 [0x05506e,0x058c92,0x00cbb8,0x57ffdc,0x112e5b,0x29599b,0x5e9de6,0xc3eeff],
 [0x442059,0x8c378a,0xbc5ccf,0xf1a2ff,0x281e54,0x603b90,0x9c68c9,0xfbc9ff]
].map(list=>list.map(c=>new T.Color(c)));
const [wine,red,scarlet,coral,ink,sea,jade,foam]=[-1,-2,-3,-4,-5,-6,-7,-8];
const navy=0x182543, midnight=0x111930, blue=0x32405d, gold=0xf1b655, sunny=0xffe395, ochre=0xa75a25,
 ivory=0xfff4d9, ivory2=0xe1ccb0, skin=0xffceaa, rose=0xe99573, brown=0x55302a, leather=0x94502e,
 white=0xfffef4, hair=0xdde7ee, shadow=0x90a5c1, bright=0x67fff7;

export function createHero(){
 const root=new T.Group();
 root.name='Wind courier';
 const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.76,metalness:.04});
 const light=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const shapes=new Map(), dyes=[];
 function joint(parent,x=0,y=0,z=0,name='',lit=true) {
   const m=new T.Mesh(new T.BufferGeometry(),lit?material:light);
   m.position.set(x,y,z);m.name=name;m.castShadow=lit;parent.add(m);
   shapes.set(m,{pos:[],col:[],tri:[],tint:[]});return m;
 }
 function group(parent,x,y,z,name) {
   const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
 }
 const cache=new Map();
 function vertex(b,p,c,f=1){
   if (c<0)b.tint.push(b.pos.length,-c-1,f);
   else if(!cache.has(c))cache.set(c,new T.Color(c));
   const color=c<0?palettes[0][-c-1]:cache.get(c);
   b.pos.push(p.x,p.y,p.z);b.col.push(color.r*f,color.g*f,color.b*f);
   return b.pos.length/3-1;
 }
 function surface(m,uCount,vCount,at,wrap=false){
   const b=shapes.get(m),offset=b.pos.length/3, cols=uCount+(wrap?0:1);
   for(let v=0;v<=vCount;v++) for(let u=0;u<cols;u++){
     const [p,c,f]=at(u/uCount,v/vCount,u,v);
     vertex(b,p,c,f);
     if(v<vCount && u<uCount) {
       const a=offset+v*cols+u,d=offset+v*cols+(u+1)%cols;
       b.tri.push(a,a+cols,d,d,a+cols,d+cols);
     }
   }
 }
 // Each station describes centre, lateral radius, depth radius, colour.
 function sweep(m,list,color,n=9,axis=[1,0,0],cap=true){
   const b=shapes.get(m),a=vec(...axis), offset=b.pos.length/3;
   const points=list.map(l=>vec(...l));
   let side=a.clone();
   const frames=points.map((p,i)=>{
     const dir=points[min(points.length-1,i+1)].clone().sub(points[max(0,i-1)]).normalize();
     if(abs(dir.dot(side))>.996)side=abs(dir.x)>.9?vec(0,1,0):vec(1,0,0);
     const normal=side.clone().cross(dir).normalize();
     side=dir.clone().cross(normal);
     return [side,normal];
   });
   surface(m,n,list.length-1,(u,v,j,i)=>{
     const [, , ,w,d=w,c=color]=list[i], [s,t]=frames[i];
     return [points[i].clone().addScaledVector(s,w*cos(u*TAU)).addScaledVector(t,d*sin(u*TAU)),c];
   },true);
   if(cap){
     const end=offset+n*(list.length-1);
     for(let i=1;i<n-1;i++)b.tri.push(offset,offset+i,offset+i+1,end,end+i+1,end+i);
   }
 }
 function pipe(m,p,q,r,color,n=7,end=r){
   sweep(m,[[...p,r],[...q,end]],color,n,abs(q[0]-p[0])>abs(q[1]-p[1])?[0,1,0]:[1,0,0]);
 }
 function orb(m,x,y,z,w,h,d,c,n=9,k=6){
   surface(m,n,k,(u,v)=>{
     const a=u*TAU,t=(v-.5)*Math.PI;
     return [vec(x+w*cos(a)*cos(t),y+h*sin(t),z+d*sin(a)*cos(t)),c];
   },true);
 }
 function gem(m,x,y,z,w,h,d,c){
   sweep(m,[[x,y-h,z,0,0],[x,y,z,w,d],[x,y+h,z,0,0]],c,5);
 }
 const rig=group(root,0,.917,0,'Pivot');
 const hips=joint(rig,0,0,0,'Sash');
 sweep(hips,[[0,-.106,0,.123,.092],[0,-.03,0,.166,.114],[0,.073,0,.148,.101],[0,.104,0,.127,.093]],navy,14);
 sweep(hips,[[0,.012,0,.169,.12,ink],[0,.046,0,.169,.117,jade],[0,.089,0,.146,.108,sea]],sea,15);
 sweep(hips,[[0,.061,0,.165,.124],[0,.078,0,.163,.124],[0,.119,0,.138,.108]],brown,15);
 pipe(hips,[-.173,.11,.089],[.17,.028,.116],.021,leather,6);
 gem(hips,.015,.075,.126,.045,.048,.016,gold);
 gem(hips,.015,.075,.143,.025,.028,.009,jade);
 for(const s of [-1,1]){
   pipe(hips,[.016,.063,-.119],[s*.148,.086,-.062],.017,leather,6);
   pipe(hips,[s*.148,.086,-.062],[s*.148,.08,.075],.019,brown,6);
 }
 gem(hips,0,.086,-.12,.05,.042,.019,gold);
 // Belt pouch, travelling clasp and pendants
 sweep(hips,[[-.146,-.038,.087,.054,.037],[-.146,.021,.087,.061,.039],[-.146,.071,.087,.054,.032]],brown,8);
 sweep(hips,[[-.146,.011,.088,.062,.041],[-.146,.052,.088,.063,.043],[-.146,.073,.088,.055,.034]],leather,8);
 orb(hips,-.146,.019,.131,.013,.013,.008,sunny,6,4);
 const trunk=joint(rig,0,.066,0,'Waistcoat');
 sweep(trunk,[[0,0,0,.144,.106],[0,.084,0,.115,.086],[0,.145,0,.119,.09],[0,.236,-.008,.162,.113],[0,.29,-.01,.165,.11],[0,.344,0,.174,.093],[0,.38,0,.106,.069]],navy,14);
 sweep(trunk,[[0,.339,0,.068,.062,rose],[0,.425,0,.061,.054,skin],[0,.53,.008,.063,.059]],skin,11);
 for(const s of [-1,1]){
   for(const f of [-1,1]){
     sweep(trunk,[[s*.088,.035,f*.082,.008],[s*.07,.125,f*.075,.006],[s*.113,.262,f*.08,.009],[s*.15,.323,f*.055,.011]],gold,5);
     pipe(trunk,[s*.094,.017,.08*f],[s*.13,.069,.036*f],.013,ink,6);
   }
 }
 for(const y of [.065,.108,.151,.194]){
   gem(trunk,0,y,-.094-(y>.16 ? .02:0),.011,.014,.011,gold);
   gem(trunk,0,y,.093,.01,.013,.009,ochre);
 }
 // Short ivory travelling mantle. Hand-shaped scalloped lower edge.
 function mantle(stations) {
   surface(trunk,28,stations.length-1,(u,v,j,i)=>{
     const [y,w,d,c]=stations[i],a=u*TAU,s=sin(a),t=cos(a);
     return [vec(w*t,y-(1-v)*(.084*pow(max(0,s),4)+.033*pow(max(0,-s),5)+.015*abs(sin(5*a))),d*s),c];
   },true);
 }
 mantle([[.294,.262,.149,navy],[.312,.271,.148,ink],[.318,.271,.148,sunny],[.325,.27,.146,gold],[.332,.267,.144,ivory2],[.364,.251,.138,ivory],[.392,.211,.132,ivory],[.426,.108,.103,white]]);
 // Seabird crest on back, small tassel in front
 for(const s of [-1,1]){
   pipe(trunk,[0,.262,.155],[s*.078,.334,.143],.012,sea,5,.003);
   pipe(trunk,[0,.246,.158],[s*.055,.292,.149],.007,gold,5,.002);
 }
 gem(trunk,0,.287,.155,.036,.065,.014,gold);
 gem(trunk,0,.287,.168,.021,.043,.01,jade);
 gem(trunk,0,.304,-.157,.039,.057,.013,gold);
 gem(trunk,0,.304,-.168,.025,.037,.012,jade);
 // Wrapped scarf with a thick counter-rotated fold.
 sweep(trunk,[[0,.35,.004,.109,.112,wine],[0,.382,0,.148,.145,red],[0,.423,0,.161,.146,scarlet],[0,.451,.009,.148,.137,red],[0,.467,.017,.12,.113,wine]],scarlet,16);
 sweep(trunk,[[-.009,.38,0,.156,.15,red],[0,.399,.004,.167,.157,scarlet],[.006,.406,.005,.164,.154,coral]],scarlet,15);
 orb(trunk,.036,.419,.145,.072,.046,.052,red);
 gem(trunk,.038,.416,.199,.028,.035,.016,gold);
 const head=joint(trunk,0,.518,0,'Face');
 const eyes=[];
 sweep(head,[[0,-.017,-.041,.027,.046],[0,.007,-.03,.084,.09],[0,.05,-.018,.118,.119],[0,.11,-.015,.138,.124],[0,.176,0,.139,.126],[0,.23,0,.1,.098]],skin,22);
 for(const s of [-1,1]){
   orb(head,.129*s,.069,.002,.024,.042,.025,skin,8,5);
   gem(head,.139*s,.028,.005,.013,.028,.013,gold);
   gem(head,.139*s,.019,.005,.009,.018,.015,bright);
   const X=s*.059,first=shapes.get(head).pos.length;
   // Anime eyes with tilted plane to hug the cheeks
   for(const [z,w,h,col,off] of [[-.128,.039,.027,0xfffbef,0],[-.131,.025,.027,midnight,0],[-.135,.019,.019,sea,-.004],[-.14,.012,.016,midnight,.006],[-.147,.0078,.0078,white,.012]]){
     const xc=X+(col===white?-.008:0);
     surface(head,12,2,(u,v)=>{
       const a=TAU*u,r=1-v, x=xc+w*r*cos(a);
       return [vec(x,.082+off+h*r*sin(a)+(abs(x)-.058)*.1,z+(abs(x)-.058)*.38-v*.003),col];
     },true);
   }
   const liner=shapes.get(head).pos.length-first;
   sweep(head,[[.019*s,.1,-.145,.001],[.044*s,.108,-.14,.005],[.077*s,.107,-.129,.006],[.092*s,.102,-.12,.005],[.107*s,.113,-.112,.001]],midnight,5,[0,1,0]);
   eyes.push({first,liner,open:shapes.get(head).pos.slice(first)});
   pipe(head,[.025*s,.13,-.139],[.085*s,.139,-.113],.004,0x805956,5,.002);
 }
 gem(head,0,.059,-.138,.008,.011,.006,0xffb599);
 sweep(head,[[-.017,.03,-.135,.001],[0,.028,-.137,.0024],[.014,.031,-.135,.001]],0xab5151,5,[0,1,0]);
 // Under-cut bob, sculpted cap and individually bent silver locks.
 surface(head,24,9,(u,v)=>{
   const a=u*TAU,front=max(0,-sin(a)),t=T.MathUtils.lerp(-1.09+1.24*pow(front,2.8),Math.PI*.5,v);
   return [vec(.165*cos(a)*cos(t),.119+.197*sin(t),.012+.177*sin(a)*cos(t)),v<.16?shadow:v<.53?hair:white];
 },true);
 const layers=[[-.71,.74,.02],[-.5,.64,.015],[-.21,.47,-.01],[.11,.55,.006],[.42,.41,-.01],[.76,.56,-.008],[1.05,.7,.01],[1.33,.82,-.015],[1.61,.74,-.019],[1.89,.84,.007],[2.14,.68,-.017],[2.42,.65,.02],[2.75,.74,-.005],[3.08,.56,-.003],[3.38,.61,-.01],[3.80,.62,-.008]];
 for(let i=0;i<layers.length;i++){
   const [a,r,o]=layers[i],front=sin(a)<-.55;
   const y=front ? .084:r*.04-.045;
   const p=(rad,theta)=>[cos(theta)*rad,.012+sin(theta)*rad*1.025];
   let [x0,z0]=p(.059,a-.54),[x1,z1]=p(.136,a-.26),[x2,z2]=p(.164,a-.07),[x3,z3]=p(.156,a+.033),[x4,z4]=p(.172+o,a+.204);
   sweep(head,[[x0,.291,z0,.029,.017,hair],[x1,.229,z1,.051,.028,white],[x2,.139,z2,.052,.025,i%3===0?white:hair],[x3,(front ? .115:.057)+o,z3,.036,.021,hair],[x4,y+o,z4,.0005,.001,i%2===0?white:shadow]],hair,6,[-sin(a),0,cos(a)]);
 }
 // Fringe and wind-tossed side locks
 for(let i=-2;i<=2;i++){
   const x=i*.049;
   sweep(head,[[x-.028,.267,-.081,.038,.025],[x-.02,.223,-.139+abs(x)*.31,.051,.023,white],[x+.01,.171,-.169+abs(x)*.44,.038,.02,hair],[x+.045,.125+sin(i*2)*.02,-.166+abs(x)*.43,.001,.002,shadow]],hair,7);
 }
 for(const s of [-1,1]){
   sweep(head,[[.102*s,.23,-.075,.042,.027],[.137*s,.136,-.084,.039,.028,white],[.134*s,.061,-.095,.028,.018,hair],[.109*s,-.033,-.109,.001,.001,white]],hair,7,[0,0,1]);
 }
 sweep(head,[[.033,.3,.04,.023,.019],[.061,.333,.045,.017,.012],[.108,.347,.083,.014,.011],[.166,.328,.156,.001,.001]],white,6);
 // Pair of plumes set in a gold pin
 for(const s of [0,1]){
   sweep(head,[[-.147,.143,.08,.005,.004,gold],[-.18,.176+s*.044,.131,.024,.014,sea],[-.213,.192+s*.087,.157,.021,.011,jade],[-.24,.21+s*.132,.192,.001,.001,foam]],jade,6,[0,.95,-.32]);
   pipe(head,[-.157,.151,.099],[-.226,.2+s*.102,.179],.004,sunny,5,.0001);
   sweep(head,[[-.16,.154,.104,.012,.007,ochre],[-.193,.165+.083*s,.151,.013,.01,sunny],[-.213,.171+.093*s,.19,.007,.005,gold],[-.234,.177+.103*s,.224,.001,.001,sunny]],gold,5,[0,1,0]);
 }
 orb(head,-.168,.143,.094,.035,.038,.03,gold,8,6);
 orb(head,-.18,.143,.111,.024,.025,.02,jade,7,5);
 const braid=joint(head,.126,.062,.12,'Braid');
 for(let i=0;i<8;i++){
   const y=-i*.053,w=.049-i*.0024,s=i%2===0?1:-1;
   sweep(braid,[[s*w*.19,y+.026,-.001,w*.42,w*.44,shadow],[-s*w*.32,y,.003,w*.89,w*.78,hair],[s*w*.16,y-.028,.015,w*.7,w*.66,white],[s*w*.39,y-.05,.021,w*.38,w*.37,shadow]],hair,7);
 }
 sweep(braid,[[0,-.41,.021,.031],[0,-.445,.022,.03]],gold,8);
 sweep(braid,[[0,-.443,.019,.021],[.006,-.481,.013,.034,.025,hair],[.025,-.555,.01,.001,.001,white]],hair,7);
 gem(braid,0,-.424,.049,.019,.029,.01,bright);
 const limbs=[];
 for(const s of [-1,1]){
   const leg=joint(rig,s*.084,-.013,0,'Thigh');
   sweep(leg,[[0,.025,0,.076,.082,midnight],[0,-.09,0,.085,.09,navy],[0,-.18,0,.077,.082,navy],[0,-.29,0,.062,.065,midnight],[0,-.392,0,.054,.058,blue],[0,-.423,0,.048,.049,navy]],navy,10);
   sweep(leg,[[0,-.153,0,.08,.088],[0,-.172,0,.082,.086],[0,-.18,0,.08,.084,gold]],brown,10);
   gem(leg,s*.081,-.165,0,.009,.023,.018,gold);
   const knee=joint(leg,0,-.409,0,'Boot');
   orb(knee,0,0,0,.054,.052,.055,navy,9,6);
   sweep(knee,[[0,-.012,0,.052,.053,navy],[0,-.062,.005,.055,.06,midnight],[0,-.085,.006,.057,.065,brown],[0,-.155,.009,.065,.072,leather],[0,-.32,0,.044,.047,brown],[0,-.379,0,.046,.052,leather],[0,-.42,0,.052,.058,brown]],brown,10);
   sweep(knee,[[0,-.052,.003,.066,.069,ochre],[0,-.061,.003,.073,.077,sunny],[0,-.072,.003,.073,.077,brown],[0,-.13,.009,.079,.084,leather],[0,-.141,.009,.08,.086,gold],[0,-.145,.009,.073,.08,brown]],brown,12);
   for(const a of [-1,1])pipe(knee,[a*.037,-.146,.073],[a*.021,-.346,.045],.004,ochre,5,.003);
   gem(knee,0,-.117,.091,.023,.047,.009,gold);
   gem(knee,0,-.117,.098,.013,.026,.006,jade);
   pipe(knee,[0,-.35,0],[0,-.38,0],.057,brown,9,.058);
   pipe(knee,[0,-.366,0],[0,-.373,0],.059,gold,9);
   const foot=joint(knee,0,-.41,0,'Foot');
   sweep(foot,[[0,-.068,-.043,.061,.118,midnight],[0,-.051,-.043,.062,.119,midnight],[0,-.044,-.043,.061,.119,ochre],[0,-.012,-.035,.062,.109,brown],[0,.012,-.021,.054,.084,leather],[0,.035,0,.051,.056,brown]],brown,11);
   sweep(foot,[[0,-.086,.026,.048,.043],[0,-.062,.026,.055,.045]],midnight,8);
   gem(foot,0,-.022,-.149,.025,.016,.014,gold);

   const arm=joint(trunk,s*.19,.324,0,'Blouse');
   sweep(arm,[[0,.036,0,.049,.051],[0,-.024,0,.071,.076,ivory],[0,-.088,0,.074,.076,ivory2],[0,-.116,0,.073,.075,gold],[0,-.122,0,.067,.063,navy],[0,-.13,0,.047,.05,rose],[0,-.167,0,.044,.048,skin],[0,-.26,0,.036,.036,skin]],ivory,10);
   gem(arm,0,-.086,.074,.02,.028,.008,gold);
   const elbow=joint(arm,0,-.255,0,'Gauntlet');
   orb(elbow,0,0,0,.037,.037,.037,skin,10,5);
   sweep(elbow,[[0,.005,0,.034,.033,skin],[0,-.05,0,.041,.04,skin],[0,-.109,0,.036,.035,skin],[0,-.11,0,.046,.046,gold],[0,-.123,0,.046,.046,gold],[0,-.14,0,.042,.043,leather],[0,-.197,0,.033,.033,brown],[0,-.21,0,.039,.038,ochre],[0,-.219,0,.04,.039,sunny],[0,-.24,0,.032,.035,brown]],leather,9);
   gem(elbow,0,-.149,.042,.018,.034,.007,gold);
   gem(elbow,0,-.15,.049,.008,.017,.004,sea);
   const hand=joint(elbow,0,-.259,0,'Glove');
   if(s<0){
     orb(hand,0,0,0,.044,.049,.04,brown,9,6);
     for(let f=0;f<4;f++)orb(hand,-.004,.026-.017*f,-.027,.034,.011,.02,leather,6,4);
     orb(hand,.027,.016,-.02,.017,.033,.018,brown,7,4);
   } else {
     sweep(hand,[[0,.033,0,.032,.034],[0,-.021,0,.024,.041],[0,-.055,0,.017,.034]],brown,8);
     for(let f=0;f<4;f++)pipe(hand,[0,-.044,.025-.017*f],[-.009,-.082+abs(f-2)*.008,.022-.016*f],.009,skin,6,.007);
     orb(hand,-.011,0,-.04,.014,.027,.017,leather,7,5);
   }
   limbs.push({s,leg,knee,foot,arm,elbow,hand});
 }
 function bell(m,x,y,z,size) {
   sweep(m,[[x,y,z,.18*size],[x,y-size*.17,z,.36*size,.36*size,sunny],[x,y-size*.55,z,.42*size],[x,y-size*.8,z,.57*size,.57*size,ochre],[x,y-size*.91,z,.68*size,.68*size,sunny],[x,y-size,z,.65*size]],gold,8);
   orb(m,x,y-size,z,.19*size,.2*size,.19*size,ochre,6,4);
 }
 // Travelling resonator. The three brass chimes sway independently.
 const staff=joint(limbs[0].hand,0,0,0,'Resonator');
 const crystal=joint(staff,0,.549,0,'Wind crystal',false);
 sweep(staff,[[0,-.736,0,.001],[0,-.706,0,.021],[0,-.67,0,.019],[0,-.649,0,.026,.026,sunny],[0,-.639,0,.018,.018,brown],[0,-.14,0,.014,.014,brown],[0,-.123,0,.018,.018,sunny],[0,-.1,0,.02,.02,ochre],[0,.111,0,.018,.018,leather],[0,.12,0,.022,.022,gold],[0,.128,0,.017,.017,ochre],[0,.236,0,.015,.015,gold],[0,.275,0,.026,.026,ochre],[0,.296,0,.021,.021,sunny],[0,.339,0,.041,.041,gold],[0,.37,0,.028,.028,ochre],[0,.392,0,.034,.034,sunny]],gold,9);
 for(let i=0;i<7;i++)pipe(staff,[0,.165+i*.014,0],[0,.169+i*.014,0],.018,i%2?brown:gold,8);
 for(const [r,w] of [[.173,.012],[.154,.004]]){
   surface(staff,32,7,(u,v)=>{
     const a=u*TAU,b=v*TAU,rad=r+cos(b)*w;
     return [vec(rad*cos(a),.549+rad*sin(a),w*sin(b)),sin(b)>.5?sunny:gold];
   },true);
 }
 for(let i=0;i<8;i++){
   const a=i*TAU/8,x=cos(a)*.174,y=.55+sin(a)*.174;
   gem(staff,x,y,0,.026,.031,.019,i%2?gold:sunny);
   gem(staff,x,y,.018,.009,.014,.006,i%2?ochre:jade);
   gem(staff,x,y,-.018,.009,.014,.006,i%2?ochre:jade);
 }
 sweep(staff,[[0,.674,0,.001],[0,.717,0,.018],[0,.732,0,.021],[0,.81,0,.001]],gold,6);
 sweep(crystal,[[0,-.122,0,.001,.001,white],[0,-.024,0,.05,.05,0x00b4d4],[0,.014,0,.062,.062,bright],[0,.027,0,.055,.055,0x008eb9],[0,.118,0,.001,.001,white]],bright,6);
 orb(staff,0,.433,0,.016,.016,.016,gold,6,4);
 orb(staff,0,.672,0,.018,.018,.018,gold,6,4);
 const chimes=[];
 for(const [x,y,l] of [[-.169,.551,.099],[-.112,.421,.068],[.17,.55,.079]]){
   const chime=joint(staff,x,y,0,'Brass bell');
   pipe(chime,[0,0,0],[0,-l,0],.0045,ochre,5);
   orb(chime,0,-l*.48,0,.012,.015,.012,gold,7,4);
   bell(chime,0,-l,0,.056);
   chimes.push(chime);
 }
 // Three pleated textile panels split at the waist for the running cycle.
 const skirts=[];
 for(let i=0;i<3;i++){
   const s=i-1;
   const pivotZ=s ? .058 : .12;
   const skirt=joint(hips,0,.024,pivotZ,'Coat tail');
   const cols=[0,.015,.023,.04,.14,.22,.34,.42,.5,.58,.68,.8,.92,.96,.98,1];
   const rows=[0,.26,.49,.65,.74,.81,.842,.854,.862,.92,.94,.972,.99,1];
   const fabric=(u,v,lift=0)=>{
     const a=s*1.242+(u-.5)*(1.348-(s ? .036:.42)*v)+.135*v;
     const wave=sin(u*TAU+.9*i)*v, length=[.359,.59,.495][i]+(.5-abs(.5-u))*.143;
     const x=sin(a)*(.171+.18*v+.036*wave+lift)+.088*v*v+s*.039*v*v;
     const y=-length*v-.03*v*wave;
     const z=cos(a)*(.114+.142*v+.045*wave+lift)+v*(.188+.024*i);
     return vec(x,y,z-pivotZ);
   };
   surface(skirt,cols.length-1,rows.length-1,(u,v,j,k)=>{
     u=cols[j];v=rows[k];
     const col=j===0||j===cols.length-1||k===10||k===11?gold:
       k===7?sunny:k===13||j===1||j===14||k<=1?ink:j<5||j>11?sea:s===0?sea:jade;
     return [fabric(u,v),col,.85+.19*sin(u*TAU*2.3)];
   });
   // Woven gilt bird motif. Sample the same pleated surface as the underlying panel.
   for(const side of [-1,1]){
     for(const j of [0,1]){
       surface(skirt,7,1,(u,v)=>{
         const width=j ? .214:.341;
         const h=(j ? .815:.776)-u*(j ? .065:.102)-.032*sin(u*Math.PI)+v*(.024-.022*u);
         return [fabric(.5+side*width*u,h,.004),j?gold:sunny];
       });
     }
     surface(skirt,6,1,(u,v)=>{
       const cx=.5+side*(.061*(1-abs(u*2-1))+.014*v);
       return [fabric(cx,.61+.17*u,.005),gold];
     });
   }
   surface(skirt,6,1,(u,v)=>[fabric(.5+.069*(v-.5)*(1-abs(u*2-1)),.644+.109*u,.007),sunny]);
   skirts.push(skirt);
 }
 const pendant=joint(hips,.036,.03,.159,'Belt chime');
 pipe(pendant,[0,0,0],[0,-.123,0],.005,gold,6);
 gem(pendant,0,-.053,0,.018,.024,.013,sunny);
 bell(pendant,0,-.114,0,.069);
 // Wing spars. The trailing primaries overlap like layered, gilded quills.
 const glider=joint(trunk,0,.378,.178,'Dawn wings');
 gem(glider,0,.015,.032,.117,.127,.064,gold);
 gem(glider,0,.015,.093,.077,.097,.042,sea);
 gem(glider,0,.015,.13,.05,.076,.018,bright);
 gem(glider,0,.609,.218,.19,.176,.056,sunny);
 gem(glider,0,.609,.261,.142,.147,.039,ink);
 gem(glider,0,.609,.292,.097,.128,.031,gold);
 gem(glider,0,.609,.321,.071,.089,.025,bright);
 const wings=[];
 for(const s of [-1,1]){
   const wing=joint(glider,s*.036,.334,0,'Feather fan');
   sweep(glider,[[0,.016,.03,.032],[s*.196,.065,.024,.037],[s*.309,.154,-.078,.025],[s*.346,.193,-.121,.035],[s*.359,.212,-.136,.031,.031,sunny],[s*.367,.22,-.14,.022,.022,brown],[s*.496,.361,-.157,.024,.024,brown],[s*.512,.383,-.165,.036,.036,sunny],[s*.562,.543,-.134,.033],[s*.606,.789,-.086,.021]],gold,8);
   sweep(glider,[[0,.016,.068,.018],[s*.192,.065,.052,.018],[s*.309,.154,-.054,.008],[s*.346,.193,-.09,.003]],sea,7);
   for(const v of [0,1]){
     const y=.581+.107*v;
     sweep(glider,[[0,y,.191,.029,.035],[s*.157,y+.014,.233,.061,.033],[s*.29,y+.067,.264,.048,.031],[s*.482,y+.117+.056*v,.236,.001,.001,sunny]],v?gold:sea,6,[0,1,0]);
   }
   const curve=x=>.095+.344*sin(x*1.53)+.065*x;
   const front=x=>-.15*sin(x*1.94)-.08*x;
   function feather(x0,x1,z1,w,layer,c1,c2,c3) {
     const arr=[],stroke=[];
     for(const [u,r,c] of [[0,.22,ink],[.2,.82,c1],[.41,1,c1],[.66,.94,c2],[.78,.71,gold],[.814,.62,sunny],[.839,.56,c3],[1,.005,c3]]){
       const x=T.MathUtils.lerp(x0,x1,u), y=T.MathUtils.lerp(curve(x0),curve(x1)-.25-.22*z1+.25*max(0,1-x0*1.42),u)+.14*sin(u*Math.PI)+layer*.105;
       const z=T.MathUtils.lerp(front(x0),z1,u)-.094*sin(u*Math.PI)+layer*.024;
       arr.push([x*s,y,z,r*w,r*.031,c]);
       stroke.push([x*s,y+.029*r,z+.024*r,.008*(1-u)+.001]);
     }
     sweep(wing,arr,ivory,6,[s*.65,-.21,-.64]);
     if(layer===1 || x0>.9)sweep(wing,stroke,layer===1?sunny:gold,4,[0,1,0]);
   }
   for(let i=1;i<10;i++){
     const f=i/9;
     feather(.095+i*.164,.328+f*2.04,.894-f*.405+.15*sin(Math.PI*f)-.562*max(0,1-f*3.3),.166,0,sea,i%2?ivory:0xe8f4ff,i<2?jade:white);
   }
   for(let i=1;i<8;i++){
     const f=i/7;
     feather(.047+i*.184,.225+f*1.83,.564-.334*f-.295*max(0,1-f*3.3),.164,1,jade,i%2?sea:jade,i%2?ivory:foam);
   }
   const rail=[],trim=[],edge=[];
   for(let i=0;i<=16;i++){
     const t=i/16,x=2.291*t,y=curve(x)+.104,z=front(x),r=(1-.98*t*t*t);
     rail.push([s*x,y,z,.082*r,.113*r,i>13?sunny:ink]);
     trim.push([s*x,y+.064*r,z+.048*r,.026*r,.035*r,i%2?gold:sunny]);
     edge.push([s*x,y-.011*r,z-.108*r,.029*r,.032*r,gold]);
   }
   for(const l of [rail,trim,edge])sweep(wing,l,gold,8,[0,1,0]);
   for(const x of [.42,1.19,1.88]){
     const y=curve(x)+.104,z=front(x);
     gem(wing,x*s,y+.016,z+.085,.116,.101,.061,gold);
     gem(wing,x*s,y+.023,z+.143,.074,.068,.021,ink);
     gem(wing,x*s,y+.026,z+.165,.042,.051,.011,bright);
   }
   wings.push(wing);
 }
 // Silk streaming from the collar. Each row is deformed each frame, with a
 // rolling twist at the tips and the stitch pattern bound to the same vertices.
 const scarves=[];
 const U=[-1,-.935,-.845,-.69,-.36,0,.36,.69,.845,.935,1];
 const V=[0,.047,.093,.14,.2,.26,.32,.38,.44,.5,.56,.62,.68,.74,.77,.805,.84,.875,.91,.927,.944,.958,.977,1];
 for(let i=0;i<2;i++){
   const silk=joint(trunk,.039,.42,.167,'Wind ribbon');
   surface(silk,U.length-1,V.length-1,(u,v,j,k)=>{
     const pattern=abs(j-5)+abs(k-16)===3;
     return [vec(0,0,0), k===20||k===21||pattern||((j===0||j===10)&&k>12)?sunny:
       j===0||j===10||k===23?wine:j===1||j===9||j===4?red:j===7?coral:scarlet];
   });
   silk.frustumCulled=false;
   scarves.push(silk);
 }
 for(const [m,b] of shapes){
   const g=m.geometry;
   // Bake the right-side hair ornament and braid into geometry so even the
   // software renderer sees positive-scale transforms at every joint.
   if(m===head||m===braid){
     for(let i=0;i<b.pos.length;i+=3)b.pos[i]=-b.pos[i];
     for(let i=0;i<b.tri.length;i+=3){
       const a=b.tri[i+1];b.tri[i+1]=b.tri[i+2];b.tri[i+2]=a;
     }
   }
   g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));
   const c=new T.Float32BufferAttribute(b.col,3);g.setAttribute('color',c);
   if(b.tint.length)dyes.push([c,b.tint]);
   g.setIndex(b.tri);g.computeVertexNormals();
   if(scarves.includes(m)){
     g.getAttribute('position').setUsage(T.DynamicDrawUsage);
     g.getAttribute('normal').setUsage(T.DynamicDrawUsage);
     g.boundingSphere=new T.Sphere(vec(.4,0,.5),2);
   } else g.computeBoundingSphere();
 }
 shapes.clear();cache.clear();
 const clamp=x=>max(0,min(1,x));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const quat=new T.Quaternion(),desired=new T.Quaternion(),forward=vec(0,0,0);
 const invArm=new T.Quaternion(),down=vec(0,-1,0),grip=vec(),pole=vec(),lower=vec(),upper=vec();
 function claspGlider({arm,elbow,s}){
   // Two-bone reach. Keep the elbows free and the wrists on the moving handles.
   grip.set(s*.434,.288,-.148).applyQuaternion(glider.quaternion).add(glider.position).sub(arm.position);
   const d=grip.length(),projection=(.255**2+d*d-.259**2)/(2*d);
   const reach=Math.sqrt(max(0,.255**2-projection*projection));
   pole.set(s,-.37,.08);
   pole.addScaledVector(grip,-pole.dot(grip)/(d*d)).normalize();
   upper.copy(grip).multiplyScalar(projection/d).addScaledVector(pole,reach);
   lower.copy(grip).sub(upper).normalize();
   desired.setFromUnitVectors(down,upper.normalize());
   quat.setFromUnitVectors(down,lower).premultiply(invArm.copy(desired).invert());
   arm.quaternion.slerp(desired,smooth(soar));
   elbow.quaternion.slerp(quat,smooth(soar));
 }

 const face=head.geometry.getAttribute('position');
 face.setUsage(T.DynamicDrawUsage);
 let blink=0;
 function expression(t,h){
   const amount=max(h*.8,smooth(1-abs((t+.17*sin(t*1.7))%3.927-2.21)/.115));
   if(amount===blink)return;
   blink=amount;
   face.clearUpdateRanges();
   for(const {first,liner,open} of eyes){
     for(let i=1;i<open.length;i+=3){
       // Eyelashes retain a fine curved outline as the lids close.
       const y=open[i],offset=(abs(open[i-1])-.061)*.14;
       const closed=i<liner ? .077+offset:.077+offset+(y-.103)*.66;
       face.array[first+i]=y+amount*(closed-y);
     }
     face.addUpdateRange(first,open.length);
   }
   face.needsUpdate=true;
 }
 let phase=0,runningWeight=0,air=0,soar=0,clinging=0,skinId=0;
 function update(dt,state={}){
   const {time:t=0,speed=0,airborne=false,glide=false,climb=false,attack=0,dodge=0,hurt=0,outfit=0}=state;
   if(skinId!==outfit && palettes[outfit]){
     const palette=palettes[outfit];skinId=outfit;
     for(const [attr,tint] of dyes){
       for(let j=0;j<tint.length;j+=3){
         const k=tint[j],c=palette[tint[j+1]],f=tint[j+2];
         attr.array[k]=c.r*f;attr.array[k+1]=c.g*f;attr.array[k+2]=c.b*f;
       }
       attr.needsUpdate=true;
     }
   }
   const delta=max(0,min(.12,dt||0)),smoothing=1-Math.exp(-15*delta);
   const a=clamp(attack),h=clamp(hurt),d=clamp(dodge),roll=sin(Math.PI*d);
   expression(t,h);
   runningWeight+=((airborne||climb||glide?0:clamp(speed))-runningWeight)*smoothing;
   const run=runningWeight*(1-smooth(roll));
   air+=((airborne&&!climb&&!glide?1:0)-air)*smoothing;
   clinging+=((climb?1:0)-clinging)*smoothing;
   soar+=((glide?1:0)-soar)*(1-Math.exp(-16*delta));
   phase+=delta*((3.6+8.4*run)*(1-clinging)+clinging*(1.3+5*speed));
   const swing=smooth((a-.18)/.45),reach=sin(Math.PI*smooth(a)),wind=sin(Math.PI*clamp(a/.39));
   const stride=sin(phase),bounce=cos(phase*2),breath=sin(t*2.7),idle=clamp(1-run-air-soar-clinging-reach-roll);
   const turn=(-.43*wind+1.2*reach*(swing-.4)), tilt=-.19*run-.23*air-.55*soar-.1*clinging-.13*reach+.137*h-1.31*roll;
   rig.position.y=.922-.045*run+.039*run*bounce+.003*breath*idle-.096*roll+.115*roll*pow(max(0,sin((d+.1)*Math.PI)),14)
     -.217*pow(max(0,cos((d-.558)*Math.PI)),23)-.025*reach-.026*h;
   rig.rotation.set(-TAU*smooth(d),0,.026*run*stride-.21*h);
   hips.rotation.y=.095*run*stride-turn*.35;
   trunk.rotation.set(tilt,-.116*stride*run+turn,.038*idle*sin(t*1.24)-.094*reach-.027*stride*clinging,'YXZ');
   head.rotation.set(-tilt*.74+.027*breath-1.11*roll,.097*stride*run-turn*.8+.19*idle*sin(t*.91),-.032*idle*sin(t*1.25+.35));
   braid.rotation.set(-.42-.85*run-.57*air-.78*soar+.1*sin(phase*2),-.08*sin(t*3),.29+.14*sin(t*3.7)+.3*run);
   for(const {s,leg,knee,foot,arm,elbow,hand} of limbs){
     const walk=stride*s, back=s*cos(phase), lead=s===-1;
     const kneeLift=.1+max(0,-back)*1.36;
     const thigh=.056+.677*run*walk+.21*kneeLift*run+air*(lead ? .95:-.12)-soar*(lead ? .276:.45)+clinging*(1+.61*walk)+roll*1.4+reach*(lead ? .39:-.24);
     leg.rotation.set(thigh,0,.061*s+reach*s*.199+.02*air*s);
     knee.rotation.x=-.116-run*kneeLift-air*(lead?1.2:.61)-soar*(lead ? .51:.31)-clinging*(.91+.46*walk)-1.71*roll-(lead ? .37:0)*reach;
     foot.rotation.set(-.033+run*(walk*.18+.24*max(0,-back))+.384*(air+soar),-s*.13,0);
     const running=-.64*walk*run-.305*run;
     let armX=-.107+running+.086*idle*breath+.189*air*s+clinging*(1.91+.74*walk)+1.441*roll;
     let armZ=s*((lead ? .288:.186)+.08*run+.021*breath+.76*air+1.33*soar+.15*clinging);
     let armY=-s*.071;
     let elbowX=.224+.68*run+.072*idle+.244*air+.244*clinging-.206*soar+.74*roll;
     if(lead){
       armX+=-.23*wind+1.43*reach;
       armY+=.96*wind-.99*reach*swing;
       armZ-=.584*wind+.095*reach;
       elbowX+=.55*wind-.258*reach;
     } else {
       armX+=.23*wind-.61*reach;
       armZ+=.485*reach;
       elbowX+=.591*reach;
     }
     arm.rotation.set(armX,armY,armZ,'YXZ');
     elbow.rotation.set(elbowX,0,-s*.042);
     hand.rotation.set(.069*idle,0,0);
   }
   // Keep the chime ring upright when walking. Its path arcs out from the wrist.
   const left=limbs[0];
   quat.copy(trunk.quaternion).multiply(left.arm.quaternion).multiply(left.elbow.quaternion).multiply(left.hand.quaternion).invert();
   const angle=2.49*(swing-.5),elev=.15+.067*breath+.085*run;
   forward.set(-.105+.035*idle*sin(t*1.57)+.125*run+.073*stride*run,.975,-elev+.493*run);
   if(a>0)forward.lerp(pole.set(sin(angle),.126+.401*cos(a*TAU),-cos(angle)),clamp(reach*1.63+.233*wind));
   forward.normalize();
   desired.setFromUnitVectors(up,forward);
   staff.quaternion.copy(quat.multiply(desired));
   const stow=smooth(max(soar,clinging,roll));
   staff.visible=stow<.997;staff.scale.setScalar((1-stow)*(1+.23*reach));
   crystal.rotation.y=t*2.35;
   for(let i=0;i<3;i++){
     chimes[i].rotation.z=-.18+sin(t*4.5+i)*.12+.5*run*stride+.48*reach;
     chimes[i].rotation.x=run*.46*cos(phase+i*.23);
   }
   pendant.rotation.x=-.526-.33*run-.115*sin(phase*2);
   pendant.rotation.z=.187*sin(t*3)+.12*stride;
   for(let i=0;i<skirts.length;i++){
     const tail=skirts[i];
     tail.rotation.x=-.123-(.672+.099*sin(phase*2+i))*run-.56*soar-.36*air-.074*sin(t*3.14+i);
     tail.rotation.y=.054*sin(phase+i)+.65*turn+.05*sin(t);
     tail.rotation.z=.068+.058*sin(t*2.27+i)+.073*run*stride;
   }
   glider.visible=soar>.018;
   if(glider.visible){
     glider.scale.setScalar(smooth(soar));glider.rotation.x=-tilt+.031*sin(t*3.1);
     for(const limb of limbs)claspGlider(limb);
     for(let i=0;i<2;i++){
       wings[i].rotation.z=(i?1:-1)*(.077*sin(t*2.76)+.85*(1-soar));
       wings[i].rotation.y=(i?-1:1)*(.052+.828*(1-soar));
     }
   }
   for(let i=0;i<2;i++){
     scarves[i].rotation.x=.536*soar+.166*run+1.37*roll;
     const attr=scarves[i].geometry.getAttribute('position'),length=i===0?1.052:.925;
     const windspeed=clamp(run+.52*air+soar+.4*reach),k=i===0?1:-1;
     const angleX=.63+.115*sin(t*1.73)+.592*windspeed+.273*turn+.138*i;
     const alongX=cos(angleX),alongZ=sin(angleX);
     for(let j=0;j<V.length;j++){
       const v=V[j],tide=t*5.09+phase*.28-v*8.3+i*.906;
       const y=v*(-.318+(.03+.16*v)*k+.179*run+.125*soar)+v*(.097*sin(tide)+.051*cos(t*2.6+i));
       const x=length*v*alongX+.183*pow(v,1.55)*sin(t*2.6+i*.65)+.18*v*k*windspeed;
       const z=length*v*alongZ+.051*v*sin(tide);
       const twist=.21+.118*k+.41*sin(tide-.5)+.79*soar;
       const stitch=pow(v,9),bias=sin(twist),lift=cos(twist);
       for(let jx=0;jx<U.length;jx++){
         const u=U[jx],w=(.038+v*.031+.009*sin(v*Math.PI))*u;
         const shift=(.018*abs(u)-.019)*stitch;
         const normal=w*bias+.006*sin(u*4+v*14+t*2.7);
         attr.setXYZ(j*U.length+jx,x+alongX*shift-alongZ*normal,y+w*lift,z+alongZ*shift+alongX*normal);
       }
     }
     attr.needsUpdate=true;scarves[i].geometry.computeVertexNormals();
   }
   material.emissive.setRGB(.55*h*h,.052*h*h,.019*h*h);
 }
 update(0);
 return {root,update};
}
