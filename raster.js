// Small indexed triangle renderer for browsers without a WebGL 2 context.
import * as T from './three.module.min.js'
export function raster(canvas){
 const ctx=canvas.getContext('2d',{alpha:true}), proj=new T.Matrix4(), mat=new T.Matrix4(), fr=new T.Frustum(), norm=new T.Matrix3(), vis=new T.Sphere()
 let w,h,bitmap,color,depth,xy=new Float32Array(1000), queue=[],focal
 function setSize(x,y){
  w=canvas.width=x|0;h=canvas.height=y|0
  bitmap=ctx.createImageData(w,h);color=new Uint32Array(bitmap.data.buffer);depth=new Float32Array(w*h)
 }
 const gamma=new Uint8Array(4096)
 for(let i=0;i<4096;i++)gamma[i]=Math.min(255,Math.round(255*(i/2048)**.465))
 function paint(obj){
  let geo=obj.geometry,attrs=geo.attributes, material=obj.material
  if(!attrs.position||!material||material.opacity<.22||material.isShaderMaterial||material.map||obj.isInstancedMesh||!material.color)return
  if(!geo.boundingSphere)geo.computeBoundingSphere()
  vis.copy(geo.boundingSphere).applyMatrix4(obj.matrixWorld)
  if(!fr.intersectsSphere(vis))return
  let P=attrs.position.array,I=geo.index?.array,C=attrs.color?.array,N=attrs.normal?.array
  const M=mat.multiplyMatrices(proj,obj.matrixWorld).elements, L=P.length
  if(xy.length<L) xy=new Float32Array(L+1024)
  const XY=xy, hw=w*.5,hh=h*.5
  for(let i=0;i<L;i+=3){
   const x=P[i],y=P[i+1],z=P[i+2],d=M[3]*x+M[7]*y+M[11]*z+M[15]
   if(d<.075){XY[i+2]=-1;continue}
   const k=1/d
   XY[i]=(M[0]*x+M[4]*y+M[8]*z+M[12])*k*hw+hw
   XY[i+1]=hh-(M[1]*x+M[5]*y+M[9]*z+M[13])*k*hh
   XY[i+2]=k
  }
  const A=norm.getNormalMatrix(obj.matrixWorld).elements,lit=!material.isMeshBasicMaterial&&N,
    sx=-.48,sy=.805,sz=.34,kx=sx*A[0]+sy*A[1]+sz*A[2],ky=sx*A[3]+sy*A[4]+sz*A[5],kz=sx*A[6]+sy*A[7]+sz*A[8],
    isTerrain=!!obj.userData.ground, R=material.color.r,G=material.color.g,B=material.color.b,
    em=material.emissiveIntensity||0,er=(material.emissive?.r||0)*em,eg=(material.emissive?.g||0)*em,eb=(material.emissive?.b||0)*em
  const n=I?I.length:L/3, cut=vis.radius<2?.015:.05, nd=Math.hypot(kx,ky,kz)||1
  for(let j=0;j<n;j+=3){
   let a=I?I[j]*3:j*3,b=I?I[j+1]*3:a+3,c=I?I[j+2]*3:a+6
   let z0=XY[a+2],z1=XY[b+2],z2=XY[c+2]
   if(z0<=0||z1<=0||z2<=0)continue
   let x0=XY[a],y0=XY[a+1],x1=XY[b],y1=XY[b+1],x2=XY[c],y2=XY[c+1]
   if((x0<0&&x1<0&&x2<0)||(x0>w&&x1>w&&x2>w)||(y0<0&&y1<0&&y2<0)||(y0>h&&y1>h&&y2>h))continue
   let area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
   if(Math.abs(area)<cut||(area>0&&material.side===T.FrontSide))continue
   let ymin=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),ymax=Math.min(h-1,Math.floor(Math.max(y0,y1,y2)))
   if(ymax<ymin)continue
   let diffuse=1
   if(lit){
    const inv=(area>0?-1:1)/(3*nd)
    let sun=((N[a]+N[b]+N[c])*kx+(N[a+1]+N[b+1]+N[c+1])*ky+(N[a+2]+N[b+2]+N[c+2])*kz)*inv
    diffuse=.57+.72*Math.max(0,sun)
   }
   let r=R,g=G,p=B
   if(C){r*=.33333*(C[a]+C[b]+C[c]);g*=.33333*(C[a+1]+C[b+1]+C[c+1]);p*=.33333*(C[a+2]+C[b+2]+C[c+2])}
   let fog=Math.max(0,Math.min(.96,(3/(z0+z1+z2)-11)*.0064)),il=1-fog
   let cr=gamma[Math.min(4095,((r*diffuse+er)*2048)|0)]*il+185*fog
   let cg=gamma[Math.min(4095,((g*diffuse+eg)*2048)|0)]*il+223*fog
   let cb=gamma[Math.min(4095,((p*(1.09-.11*diffuse)+eb)*2048)|0)]*il+250*fog
   const rgba=(255<<24)|(cb<<16)|(cg<<8)|cr
   let dzX=((z1-z0)*(y2-y0)-(z2-z0)*(y1-y0))/area,dzY=((x1-x0)*(z2-z0)-(x2-x0)*(z1-z0))/area
   const bias=z0-x0*dzX-y0*dzY
   if(y0>y1){let t=y0;y0=y1;y1=t;t=x0;x0=x1;x1=t}
   if(y1>y2){let t=y1;y1=y2;y2=t;t=x1;x1=x2;x2=t}
   if(y0>y1){let t=y0;y0=y1;y1=t;t=x0;x0=x1;x1=t}
   const k0=(x2-x0)/(y2-y0),k1=(x1-x0)/(y1-y0||1),k2=(x2-x1)/(y2-y1||1)
   for(let y=ymin;y<=ymax;y++){
    const u=x0+k0*(y-y0),v=y<y1?x0+k1*(y-y0):x1+k2*(y-y1)
    let from=Math.max(0,Math.ceil(Math.min(u,v))),to=Math.min(w-1,Math.floor(Math.max(u,v)))
    let zz=bias+from*dzX+y*dzY,idx=from+w*y
    for(let x=from;x<=to;x++,idx++,zz+=dzX)if(zz>depth[idx]){depth[idx]=zz;color[idx]=rgba}
   }
  }
 }
 function render(scene,camera){
  scene.updateMatrixWorld();camera.updateMatrixWorld()
  proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);fr.setFromProjectionMatrix(proj)
  color.fill(0);depth.fill(0)
  scene.traverseVisible(o=>{if(o.isMesh)paint(o)})
  ctx.putImageData(bitmap,0,0)
 }
 return {render,setSize,soft:true}
}
