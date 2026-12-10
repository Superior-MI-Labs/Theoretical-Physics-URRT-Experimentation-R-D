const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const catalog=vm.runInNewContext(fs.readFileSync('shared/catalog.js','utf8')+'\nregistry');
assert.equal(new Set(catalog.experiments.map(e=>e.id)).size,catalog.experiments.length);
for(const e of catalog.experiments){assert.ok(fs.existsSync(e.path),e.path);const html=fs.readFileSync(e.path,'utf8');for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(!/\bsrc=/.test(m[1]))new vm.Script(m[2],{filename:e.path});else{const p=m[1].match(/src="([^"]+)"/);if(p)assert.ok(fs.existsSync(require('node:path').join(require('node:path').dirname(e.path),p[1])),p[1])}}}
console.log('catalog and experiment script syntax passed');
