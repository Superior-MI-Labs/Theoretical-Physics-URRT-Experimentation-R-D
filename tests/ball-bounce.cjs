"use strict";
const assert=require("node:assert/strict");
const {radius,elastic,fft,PhaseBounce,OneField}=require("../shared/ball-bounce.js");
assert.equal(radius(4,1,8,1),1);
assert.equal(radius(4,0,8,1),1.5);
for(const [v1,v2,m1,m2] of [[3,-2,1,1],[5,-1,2,7],[-3,4,.7,5]]){
 const [u1,u2]=elastic(v1,v2,m1,m2);
 assert.ok(Math.abs(m1*(u1-v1)+m2*(u2-v2))<1e-12);
 assert.ok(Math.abs(m1*(u1*u1-v1*v1)+m2*(u2*u2-v2*v2))<1e-10);
}
const r=Float64Array.from({length:128},(_,i)=>Math.sin(i*.12)+Math.cos(i*.42));
const im=Float64Array.from(r,(_,i)=>Math.sin(i*.23));
const beforeR=r.slice(),beforeI=im.slice();fft(r,im);fft(r,im,true);
assert.ok(Math.max(...r.map((x,i)=>Math.abs(x-beforeR[i])))<1e-12);
assert.ok(Math.max(...im.map((x,i)=>Math.abs(x-beforeI[i])))<1e-12);
const p=new PhaseBounce();let eError=0,pError=0;
for(let i=0;i<5000;i++){
 p.step();assert.ok(p.nodes.every(n=>Number.isFinite(n.x)&&Number.isFinite(n.v)));
 if(p.last){eError=Math.max(eError,Math.abs(p.last.eError));pError=Math.max(pError,Math.abs(p.last.pError))}
}
assert.ok(p.hits>0&&eError<1e-10&&pError<1e-10);
function run(options){
 const f=new OneField(options);let peak=0,center=0,energyDrift=0,normDrift=0,momentumDrift=0,edge=0;
 for(let i=0;i<Math.round(12/f.o.dt);i++){
   f.step();
   if(i%25===0){const s=f.measure();
     assert.ok(Number.isFinite(s.energy));
     peak=Math.max(peak,s.peak);center=Math.max(center,s.center);
     energyDrift=Math.max(energyDrift,Math.abs(s.energy-f.reference.energy));
     normDrift=Math.max(normDrift,Math.abs(s.norm-f.reference.norm));
     momentumDrift=Math.max(momentumDrift,Math.abs(s.momentum-f.reference.momentum));
     edge=Math.max(edge,s.tail/s.norm);
   }
 }
 assert.ok(normDrift<1e-7&&momentumDrift<1e-6&&energyDrift<.002,JSON.stringify(options));
 return {peak,center,energyDrift,normDrift,momentumDrift,edge};
}
const aligned=run({delta:0}),opposed=run({delta:Math.PI}),linear=run({g:0,delta:Math.PI}),unequal=run({delta:Math.PI/2,amplitude2:.72});
assert.ok(aligned.peak>1.5*opposed.peak&&aligned.center>1.5*opposed.center);
assert.ok(opposed.peak>1.5*linear.peak&&linear.energyDrift<1e-7);
assert.ok(aligned.edge<.01&&opposed.edge<.01);
const refined=run({delta:0,dt:.004});
assert.ok(refined.energyDrift<aligned.energyDrift*.4);
assert.ok(Math.abs(refined.peak-aligned.peak)<.05);
console.log(JSON.stringify({contact:{hits:p.hits,eError,pError},aligned,opposed,linear,unequal,refined},null,2));
console.log("ball bounce: impulse, spectral round trip, phase sensitivity, conservation and timestep refinement passed");
