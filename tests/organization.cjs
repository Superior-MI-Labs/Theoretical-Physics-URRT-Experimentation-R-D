// Run: node tests/organization.cjs
const assert=require('node:assert/strict');
const {XYField,RelationalField}=require('../shared/organization.js');
for(const n of [24,48])for(const seed of [7,29,103])for(const k of [0,1]){
 const f=new XYField(n,seed,k);let prev=f.measure().energyPerBond;
 for(let i=0;i<600;i++){f.step();if(i%10===9){const m=f.measure();assert.equal(m.net,0);assert.equal(m.ambiguous,0);assert.ok(m.energyPerBond<=prev+1e-10);if(!k)assert.ok(Math.abs(m.energyPerBond-prev)<1e-10);prev=m.energyPerBond}}
}
for(const n of [32,64])for(const seed of [7,29,103])for(const eta of [0,.4]){
 const f=new RelationalField(n,seed,eta,2);for(let i=0;i<800;i++)f.step();const m=f.measure();assert.ok(Math.abs(m.unweightedAlignment-(n*m.order**2-1)/(n-1))<1e-12);
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){let w=f.weights[i*n+j];assert.ok(w>=0&&w<=1);assert.equal(w,f.weights[j*n+i]);if(!eta&&i!==j)assert.equal(w,.5)}
}
console.log('organization controls passed');
