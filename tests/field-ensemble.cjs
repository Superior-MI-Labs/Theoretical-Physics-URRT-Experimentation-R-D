"use strict";
const assert=require("node:assert/strict");
const {EnsembleField}=require("../shared/field-ensemble.js");
function run(options,imprint=false){
 const f=new EnsembleField({n:64,...options});
 if(imprint){
  const before=f.re.map((a,i)=>a*a+f.im[i]*f.im[i]);
  f.imprint(0,0,2,1.25);
  assert.ok(Math.max(...f.re.map((a,i)=>Math.abs(a*a+f.im[i]*f.im[i]-before[i])))<1e-14);
 }
 let e=0,n=0,p=0,high=0;
 for(let i=0;i<400;i++){
  f.step();
  if(i%20===0||i===399){const s=f.measure();assert.ok(Number.isFinite(s.energy));e=Math.max(e,Math.abs(s.energy-f.reference.energy));n=Math.max(n,Math.abs(s.norm-f.reference.norm));p=Math.max(p,Math.hypot(s.px-f.reference.px,s.py-f.reference.py));high=Math.max(high,s.highFraction)}
 }
 assert.ok(n<1e-7&&e<.002&&p<.001&&high<.001,JSON.stringify({options,e,n,p,high}));
 return {energyDrift:e,normDrift:n,momentumDrift:p,high,final:f.measure()};
}
const triangle=run({preset:"triangle"}),aligned=run({preset:"aligned"}),linear=run({preset:"triangle",g:0}),uniform=run({preset:"uniform"},true);
assert.ok(aligned.final.peak>triangle.final.peak*1.2);
assert.ok(triangle.final.peak>linear.final.peak*1.5);
assert.ok(linear.energyDrift<1e-7);
assert.ok(uniform.final.peak>.5);
const equilibrium=new EnsembleField({n:32,preset:"uniform"});
for(let i=0;i<50;i++)equilibrium.step();
assert.ok(Math.abs(equilibrium.measure().peak-.25)<1e-12);
console.log(JSON.stringify({triangle,aligned,linear,uniform},null,2));
console.log("field ensemble: norm, energy, momentum, phase sensitivity, uniform equilibrium and phase-only imprint passed");
