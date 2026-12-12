/* 015: 2D continuous field ensemble. Standard saturating NLS, not a URRT derivation. */
(function(root){
"use strict";
const {fft}=typeof module!=="undefined"&&module.exports?require("./ball-bounce.js"):root.BallBounce;
const TAU=2*Math.PI;
function presets(name,L){
 const pulse=(x,y,vx,vy,phase=0,amplitude=1)=>({x,y,vx,vy,phase,amplitude,width:1.15});
 const r=L*.37,v=.85;
 if(name==="pair")return [pulse(-r,0,v,0),pulse(r,0,-v,0,Math.PI)];
 if(name==="triangle"||name==="aligned")return Array.from({length:3},(_,i)=>{const a=i*TAU/3;return pulse(r*Math.cos(a),r*Math.sin(a),-v*Math.cos(a),-v*Math.sin(a),name==="aligned"?0:i*TAU/3)});
 if(name==="ring")return Array.from({length:6},(_,i)=>{const a=i*TAU/6;return pulse(r*Math.cos(a),r*Math.sin(a),-v*Math.cos(a),-v*Math.sin(a),i*Math.PI)});
 return [];
}
class EnsembleField{
 constructor(o={}){
  this.o={n:128,L:16,g:1.5,saturation:3,dt:.012,preset:"triangle",phaseScale:1,...o};
  const {n,L,g,saturation,dt,preset,phaseScale}=this.o;
  if(n<16||(n&(n-1))||!(L>0&&dt>0&&saturation>0)||!Number.isFinite(g))throw Error("Invalid field configuration");
  this.dx=2*L/n;this.t=0;this.events=[];
  this.re=new Float64Array(n*n);this.im=new Float64Array(n*n);
  this.k=Float64Array.from({length:n},(_,i)=>(i<n/2?i:i-n)*Math.PI/L);
  this.co=new Float64Array(n*n);this.si=new Float64Array(n*n);
  this.a=new Float64Array(n);this.b=new Float64Array(n);
  const pulses=presets(preset,L);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=y*n+x,xx=-L+x*this.dx,yy=-L+y*this.dx;
   const angle=-.5*(this.k[x]**2+this.k[y]**2)*dt;
   this.co[i]=Math.cos(angle);this.si[i]=Math.sin(angle);
   if(preset==="uniform"){this.re[i]=.5;continue}
   for(const p of pulses){
    const dx=xx-p.x,dy=yy-p.y,rho=(dx*dx+dy*dy)/(p.width*p.width);
    const a=p.amplitude*Math.exp(-rho*.5),phi=p.vx*dx+p.vy*dy+p.phase*phaseScale;
    this.re[i]+=a*Math.cos(phi);this.im[i]+=a*Math.sin(phi);
   }
  }
  this.reference=this.measure();
 }
 transform(re,im,inverse=false){
  const {n}=this.o,a=this.a,b=this.b;
  for(let y=0;y<n;y++){const i=y*n;for(let x=0;x<n;x++){a[x]=re[i+x];b[x]=im[i+x]}fft(a,b,inverse);for(let x=0;x<n;x++){re[i+x]=a[x];im[i+x]=b[x]}}
  for(let x=0;x<n;x++){for(let y=0;y<n;y++){a[y]=re[y*n+x];b[y]=im[y*n+x]}fft(a,b,inverse);for(let y=0;y<n;y++){re[y*n+x]=a[y];im[y*n+x]=b[y]}}
 }
 nonlinear(h){
  const {g,saturation:s}=this.o;if(!g)return;
  for(let i=0;i<this.re.length;i++){
   const a=this.re[i],b=this.im[i],rho=a*a+b*b,phase=g*rho/(1+rho/s)*h,c=Math.cos(phase),d=Math.sin(phase);
   this.re[i]=a*c-b*d;this.im[i]=a*d+b*c;
  }
 }
 step(){
  this.nonlinear(this.o.dt*.5);this.transform(this.re,this.im);
  for(let i=0;i<this.re.length;i++){const a=this.re[i],b=this.im[i];this.re[i]=a*this.co[i]-b*this.si[i];this.im[i]=a*this.si[i]+b*this.co[i]}
  this.transform(this.re,this.im,true);this.nonlinear(this.o.dt*.5);this.t+=this.o.dt;
 }
 imprint(cx,cy,strength,width=1.25){
  const {n,L}=this.o;
  const wrap=v=>((v+L)%(2*L)+2*L)%(2*L)-L;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const dx=wrap(-L+x*this.dx-cx),dy=wrap(-L+y*this.dx-cy),i=y*n+x;
   const phase=strength*Math.exp(-(dx*dx+dy*dy)/(2*width*width)),a=this.re[i],b=this.im[i],c=Math.cos(phase),s=Math.sin(phase);
   this.re[i]=a*c-b*s;this.im[i]=a*s+b*c;
  }
  this.events.push({t:this.t,cx,cy,strength,width});if(this.events.length>256)this.events.shift();
  this.reference=this.measure();return this.reference;
 }
 measure(){
  const {n,L,g,saturation:s,preset}=this.o,dA=this.dx**2;
  let norm=0,kinetic=0,potential=0,px=0,py=0,peak=0,center=0,edge=0,high=0,localPeaks=0;
  const density=new Float64Array(n*n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=y*n+x,rho=this.re[i]**2+this.im[i]**2,xx=-L+x*this.dx,yy=-L+y*this.dx;
   density[i]=rho;norm+=rho*dA;peak=Math.max(peak,rho);
   potential-=g*s*(rho-s*Math.log1p(rho/s))*dA;
   if(xx*xx+yy*yy<4)center+=rho*dA;
   if(Math.abs(xx)>.8*L||Math.abs(yy)>.8*L)edge+=rho*dA;
  }
  // Diagnostic only: local maxima above a relative threshold; no tracking or identity.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=y*n+x,d=density[i];
   if(d>Math.max(.15,peak*.30)&&d>density[y*n+(x+1)%n]&&d>density[y*n+(x+n-1)%n]&&d>density[((y+1)%n)*n+x]&&d>density[((y+n-1)%n)*n+x])localPeaks++;
  }
  const r=this.re.slice(),im=this.im.slice();this.transform(r,im);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=y*n+x,w=(r[i]**2+im[i]**2)*dA/(n*n),kx=this.k[x],ky=this.k[y];
   kinetic+=.5*(kx*kx+ky*ky)*w;px+=kx*w;py+=ky*w;
   if(Math.abs(x<n/2?x:x-n)>n/3||Math.abs(y<n/2?y:y-n)>n/3)high+=w;
  }
  return {t:this.t,norm,energy:kinetic+potential,kinetic,potential,px,py,peak,center,edgeFraction:edge/Math.max(norm,1e-30),highFraction:high/Math.max(norm,1e-30),localPeaks};
 }
}
const api={EnsembleField,presets};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FieldEnsemble=api;
})(typeof globalThis!=="undefined"?globalThis:this);
