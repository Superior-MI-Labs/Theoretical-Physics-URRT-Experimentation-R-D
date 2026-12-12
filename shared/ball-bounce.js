/* URRT Ball Bounce — reconstruction and field comparison
 * Concept: Emerson Dowell & The Quill, October 2025.
 * Reconstructed from the published description, not recovered original code.
 * Field model: standard dimensionless cubic nonlinear Schrödinger equation.
 */
(function(root){
"use strict";
const TAU=2*Math.PI;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=(x,L)=>((x+L)%(2*L)+2*L)%(2*L)-L;
function radius(x,C,L,R){return R*(1+(1-C)*Math.abs(x)/L)}
function elastic(v1,v2,m1,m2){
  const sum=m1+m2;
  return [((m1-m2)*v1+2*m2*v2)/sum,((m2-m1)*v2+2*m1*v1)/sum];
}
class PhaseBounce{
  constructor(o={}){
    this.o={L:8,R:.85,c1:.8,c2:.55,w1:.9,w2:1.1,k:.25,dt:.005,...o};
    const {L,R,w1,w2}=this.o;
    this.nodes=[{x:-.55*L,v:.62*L*w1},{x:.55*L,v:-.62*L*w2}];
    this.t=0;this.hits=0;this.last=null;
    this.reference=this.measure();
  }
  phase(i){
    const a=this.nodes[i],w=i?this.o.w2:this.o.w1;
    return Math.atan2(a.x,a.v/w);
  }
  size(i){const {L,R,c1,c2}=this.o;return radius(this.nodes[i].x,i?c2:c1,L,R)}
  mass(i){return this.size(i)**3}
  step(){
    const {dt,L,w1,w2,k}=this.o,[a,b]=this.nodes;
    // Exact harmonic motion in the uncoupled limit; coupling is an explicit kick.
    const exchange=k*Math.sin(this.phase(1)-this.phase(0));
    a.v+=exchange*dt/2;b.v-=exchange*dt/2;
    for(const [i,n] of this.nodes.entries()){
      const w=i?w2:w1,co=Math.cos(w*dt),si=Math.sin(w*dt);
      const x=n.x,v=n.v;
      n.x=x*co+v*si/w;n.v=v*co-w*x*si;
    }
    const exchange2=k*Math.sin(this.phase(1)-this.phase(0));
    a.v+=exchange2*dt/2;b.v-=exchange2*dt/2;
    // Contact test uses instantaneous radii and masses. This is an imposed rule,
    // not an emergent property of a continuous field.
    const sign=b.x>=a.x?1:-1;
    const overlap=this.size(0)+this.size(1)-Math.abs(b.x-a.x);
    if(overlap>0&&sign*(a.v-b.v)>0){
      const m1=this.mass(0),m2=this.mass(1),v1=a.v,v2=b.v;
      [a.v,b.v]=elastic(v1,v2,m1,m2);
      const p0=m1*v1+m2*v2,p1=m1*a.v+m2*b.v;
      const e0=.5*(m1*v1*v1+m2*v2*v2),e1=.5*(m1*a.v*a.v+m2*b.v*b.v);
      this.last={t:this.t+dt,pError:p1-p0,eError:e1-e0,transfer:.5*m1*(a.v*a.v-v1*v1)};
      this.hits++;
      a.x-=sign*overlap*m2/(m1+m2);b.x+=sign*overlap*m1/(m1+m2);
    }
    for(let i=0;i<2;i++){
      const n=this.nodes[i],limit=L-this.size(i);
      if(n.x>limit){n.x=limit;n.v=-Math.abs(n.v)}
      if(n.x< -limit){n.x=-limit;n.v=Math.abs(n.v)}
    }
    this.t+=dt;
  }
  measure(){
    let energy=0,momentum=0,kinetic=0;
    for(let i=0;i<2;i++){
      const {x,v}=this.nodes[i],m=this.mass(i),w=i?this.o.w2:this.o.w1;
      kinetic+=.5*m*v*v;energy+=.5*m*(v*v+w*w*x*x);momentum+=m*v;
    }
    return {t:this.t,energy,momentum,kinetic,hits:this.hits,last:this.last,phaseOrder:Math.abs(Math.cos((this.phase(0)-this.phase(1))/2))};
  }
}
// In-place radix-2 FFT. Forward is unnormalized; inverse divides by N.
function fft(re,im,inverse=false){
  const n=re.length;
  if(n!==im.length||n<2||(n&(n-1)))throw Error("FFT size must be a power of two");
  for(let i=1,j=0;i<n;i++){
    let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;
    if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}
  }
  for(let len=2;len<=n;len*=2){
    const angle=(inverse?1:-1)*TAU/len,wr=Math.cos(angle),wi=Math.sin(angle);
    for(let i=0;i<n;i+=len){
      let ur=1,ui=0;
      for(let j=0;j<len/2;j++){
        const a=i+j,b=a+len/2;
        const vr=re[b]*ur-im[b]*ui,vi=re[b]*ui+im[b]*ur;
        re[b]=re[a]-vr;im[b]=im[a]-vi;re[a]+=vr;im[a]+=vi;
        const r=ur*wr-ui*wi;ui=ur*wi+ui*wr;ur=r;
      }
    }
  }
  if(inverse)for(let i=0;i<n;i++){re[i]/=n;im[i]/=n}
}
class OneField{
  constructor(o={}){
    this.o={n:512,L:24,width:1,velocity:.85,delta:Math.PI,g:1,dt:.008,separation:6,amplitude2:1,...o};
    const {n,L,width,velocity,delta,separation,amplitude2,dt}=this.o;
    if(!Number.isInteger(n)||n<2||(n&(n-1))||!(L>0&&width>0&&dt>0))throw Error("Invalid field grid");
    this.dx=2*L/n;this.t=0;this.re=new Float64Array(n);this.im=new Float64Array(n);
    this.ks=new Float64Array(n);this.co=new Float64Array(n);this.si=new Float64Array(n);
    for(let i=0;i<n;i++){
      const x=-L+i*this.dx;
      const k=(i<n/2?i:i-n)*Math.PI/L;this.ks[i]=k;
      const a=-.5*k*k*dt;this.co[i]=Math.cos(a);this.si[i]=Math.sin(a);
      // Smooth periodic sum; no object identities or contact radii in evolution.
      for(let image=-1;image<=1;image++){
        const q=x+image*2*L,x1=q+separation,x2=q-separation;
        const a1=1/(width*Math.cosh(x1/width));
        const a2=amplitude2/(width*Math.cosh(x2/width));
        const p1=velocity*x1,p2=-velocity*x2+delta;
        this.re[i]+=a1*Math.cos(p1)+a2*Math.cos(p2);
        this.im[i]+=a1*Math.sin(p1)+a2*Math.sin(p2);
      }
    }
    this.reference=this.measure();
  }
  nonlinear(h){
    const {g,n}=this.o;
    if(g===0)return;
    for(let i=0;i<n;i++){
      const a=this.re[i],b=this.im[i],angle=g*(a*a+b*b)*h,co=Math.cos(angle),si=Math.sin(angle);
      this.re[i]=a*co-b*si;this.im[i]=a*si+b*co;
    }
  }
  step(){
    const {n,dt}=this.o;
    this.nonlinear(dt/2);fft(this.re,this.im);
    for(let i=0;i<n;i++){
      const a=this.re[i],b=this.im[i],co=this.co[i],si=this.si[i];
      this.re[i]=a*co-b*si;this.im[i]=a*si+b*co;
    }
    fft(this.re,this.im,true);this.nonlinear(dt/2);this.t+=dt;
  }
  measure(){
    const {n,g}=this.o,dx=this.dx;
    let norm=0,potential=0,kinetic=0,momentum=0,peak=0,left=0,right=0,center=0,tail=0;
    for(let i=0;i<n;i++){
      const rho=this.re[i]**2+this.im[i]**2;
      const x=-this.o.L+i*dx;
      norm+=rho*dx;potential-=g*.5*rho*rho*dx;peak=Math.max(peak,rho);
      if(x<0)left+=rho*dx;else right+=rho*dx;
      if(Math.abs(x)<1)center+=rho*dx;
      if(Math.abs(x)>this.o.L*.8)tail+=rho*dx;
    }
    const r=this.re.slice(),s=this.im.slice();fft(r,s);
    for(let i=0;i<n;i++){
      const weight=(r[i]**2+s[i]**2)*dx/n,k=this.ks[i];
      kinetic+=.5*k*k*weight;momentum+=k*weight;
    }
    return {t:this.t,norm,energy:kinetic+potential,kinetic,potential,momentum,peak,left,right,center,tail};
  }
}
const api={radius,elastic,fft,PhaseBounce,OneField};
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else root.BallBounce=api;
})(typeof globalThis!=="undefined"?globalThis:this);
