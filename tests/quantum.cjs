const assert=require('node:assert/strict');const {hydrogen,wells}=require('../shared/quantum-1d.js');
for(const [l,i] of [[0,0],[0,1],[1,0],[0,2],[1,1],[2,0]]){const s=hydrogen(1600,80,l,i),n=l+i+1;assert.ok(Math.abs(s.value+.5/n**2)<.002);assert.ok(s.residual<1e-7);assert.ok(Math.abs(s.vector.reduce((a,b)=>a+b*b,0)*s.h-1)<1e-10)}
const s=wells(1600,40,0,2,1,0,false);for(const d of [2,4,8,12]){const a=wells(1600,40,d,2,1,0),b=wells(1600,40,d,2,1,1);assert.ok(a.value<s.value&&b.value>a.value);assert.ok(a.residual<1e-7&&b.residual<1e-7)}
console.log('quantum controls passed');
