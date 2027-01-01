/* Forme du corps : champs de distance et maillages, partagés par l'hologramme des organes (ui.js) et celui des muscles (sport-ui.js). */
'use strict';
// maillages continus par champ de distance (peau et organes)
const sdf=(prims,k)=>(x,y,z)=>{let d=9;const X=Math.abs(x);
 for(const p of prims){let q;const px=p[p.length-1]?X:x;
  if(p[0]===0){const dx=px-p[1],dy=y-p[2],dz=z-p[3],ux=dx/p[4],uy=dy/p[5],uz=dz/p[6],k0=Math.sqrt(ux*ux+uy*uy+uz*uz),wx=ux/p[4],wy=uy/p[5],wz=uz/p[6],k1=Math.sqrt(wx*wx+wy*wy+wz*wz);q=k1>1e-6?k0*(k0-1)/k1:-Math.min(p[4],p[5],p[6])}
  else{const bx=p[4]-p[1],by=p[5]-p[2],bz=p[6]-p[3],vx=px-p[1],vy=y-p[2],vz=z-p[3];let t=(vx*bx+vy*by+vz*bz)/(bx*bx+by*by+bz*bz);t=t<0?0:t>1?1:t;const ex=vx-bx*t,ey=vy-by*t,ez=vz-bz*t;q=Math.sqrt(ex*ex+ey*ey+ez*ez)-(p[7]+(p[8]-p[7])*t)}
  const h=Math.max(k-Math.abs(d-q),0)/k;d=Math.min(d,q)-h*h*k*.25}
 return d};
function mesh3(f,b0,b1,h){
 const nx=Math.ceil((b1[0]-b0[0])/h)+1,ny=Math.ceil((b1[1]-b0[1])/h)+1,nz=Math.ceil((b1[2]-b0[2])/h)+1,n=nx*ny*nz,sy=nx,sz=nx*ny;
 const F=new Float32Array(n);let q=0;
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)F[q++]=f(b0[0]+i*h,b0[1]+j*h,b0[2]+k*h);
 const id=new Int32Array(n).fill(-1),Pp=[],Ix=[],off=[0,1,sy,sy+1,sz,sz+1,sz+sy,sz+sy+1];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
  const c=i+j*sy+k*sz;let m=0;for(let a=0;a<8;a++)if(F[c+off[a]]<0)m|=1<<a;
  if(m===0||m===255)continue;
  let ax=0,ay=0,az=0,cnt=0;
  for(let a=0;a<8;a++)for(let bit=1;bit<8;bit<<=1){if(a&bit)continue;const fa=F[c+off[a]],fb=F[c+off[a|bit]];if((fa<0)===(fb<0))continue;const t=fa/(fa-fb);
   ax+=(a&1)+(bit===1?t:0);ay+=((a>>1)&1)+(bit===2?t:0);az+=((a>>2)&1)+(bit===4?t:0);cnt++}
  id[c]=Pp.length/3;Pp.push(b0[0]+(i+ax/cnt)*h,b0[1]+(j+ay/cnt)*h,b0[2]+(k+az/cnt)*h)}
 const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;flip?Ix.push(a,c,b,a,d,c):Ix.push(a,b,c,a,c,d)};
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
  const c=i+j*sy+k*sz,s=F[c]<0;
  if(s!==(F[c+1]<0))quad(id[c-sy-sz],id[c-sz],id[c],id[c-sy],!s);
  if(s!==(F[c+sy]<0))quad(id[c-1-sz],id[c-1],id[c],id[c-sz],!s);
  if(s!==(F[c+sz]<0))quad(id[c-1-sy],id[c-sy],id[c],id[c-1],!s)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(Pp,3));g.setIndex(Ix);g.computeVertexNormals();return g}
const E=(cx,cy,cz,rx,ry,rz,m)=>[0,cx,cy,cz,rx,ry,rz,m?1:0],C=(ax,ay,az,bx,by,bz,r1,r2,m)=>[1,ax,ay,az,bx,by,bz,r1,r2,m?1:0];
// peau : silhouette féminine, bras légèrement écartés
const SKIN=sdf([
 E(0,1.6,-.01,.155,.19,.19),E(0,1.47,.045,.112,.15,.135),E(0,1.38,.09,.06,.05,.06),E(0,1.5,.185,.022,.05,.035),E(.158,1.52,0,.02,.05,.035,1),
 C(0,1.4,-.02,0,1.2,-.03,.075,.088),C(0,1.27,-.04,.3,1.12,-.02,.055,.07,1),
 E(0,.9,0,.275,.33,.175),E(.12,.9,.13,.09,.085,.07,1),E(0,.5,0,.215,.3,.14),E(0,.02,-.01,.275,.32,.17),E(.12,-.1,-.12,.125,.14,.1,1),
 E(.36,1.09,-.01,.085,.1,.085,1),C(.36,1.08,-.01,.48,.52,-.02,.07,.052,1),C(.48,.52,-.02,.58,.02,.03,.055,.036,1),
 E(.605,-.08,.05,.03,.08,.05,1),C(.61,-.13,.05,.617,-.24,.06,.03,.02,1),C(.595,-.04,.085,.6,-.15,.115,.018,.013,1),
 C(.15,-.14,0,.16,-.92,.02,.15,.088,1),C(.16,-.92,.02,.16,-1.6,-.02,.085,.047,1),E(.165,-1.14,-.05,.07,.2,.075,1),E(.16,-.92,.06,.055,.06,.04,1),
 C(.16,-1.69,-.06,.185,-1.715,.2,.055,.036,1)],.06);
