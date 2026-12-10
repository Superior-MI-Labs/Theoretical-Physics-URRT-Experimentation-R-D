function densityOf(f){return Float64Array.from(f.re,(x,i)=>x*x+f.im[i]*f.im[i])}

function components(rho,n,threshold,minArea=3){
 const labels=new Int32Array(n*n),seen=new Uint8Array(n*n),regions=[];let above=0,excess=0;for(const x of rho)if(x>=threshold){above++;excess+=x-1}
 for(let i=0;i<rho.length;i++){if(seen[i]||rho[i]<threshold)continue;seen[i]=1;const cells=[i];let sum=0,peak=-Infinity,peakCell=i,cx=0,sx=0,cy=0,sy=0;
 for(let j=0;j<cells.length;j++){const a=cells[j],x=a%n,y=Math.floor(a/n),m=rho[a]-1;sum+=m;if(rho[a]>peak){peak=rho[a];peakCell=a}cx+=m*Math.cos(2*Math.PI*x/n);sx+=m*Math.sin(2*Math.PI*x/n);cy+=m*Math.cos(2*Math.PI*y/n);sy+=m*Math.sin(2*Math.PI*y/n);for(const b of [y*n+(x+1)%n,y*n+(x+n-1)%n,((y+1)%n)*n+x,((y+n-1)%n)*n+x])if(!seen[b]&&rho[b]>=threshold){seen[b]=1;cells.push(b)}}
 if(cells.length<minArea)continue;const center=(a,b)=>((Math.atan2(b,a)*n/(2*Math.PI))%n+n)%n;
 const r={label:regions.length+1,cells,area:cells.length,excess:sum,peak,peakCell,x:center(cx,sx),y:center(cy,sy),centerConfidence:Math.min(Math.hypot(cx,sx),Math.hypot(cy,sy))/sum};for(const j of cells)labels[j]=r.label;regions.push(r)}
 return {labels,regions,above,excess};
}

class RegionTracker{
 constructor(n,threshold=2,minArea=3,minIoU=.25){this.n=n;this.threshold=threshold;this.minArea=minArea;this.minIoU=minIoU;this.prev=null;this.nextId=1;this.longest=0;this.splits=0;this.merges=0;this.last=null}
 sample(rho,t){if(this.last&&t<=this.last.t+1e-9)throw Error('tracking requires strictly increasing sample times');
 const curr=components(rho,this.n,this.threshold,this.minArea),old=this.prev,links=[],events={birth:0,death:0,split:0,merge:0};
 if(old){const counts=new Map();for(let i=0;i<rho.length;i++){const a=old.labels[i],b=curr.labels[i];if(a&&b){const key=a*(curr.regions.length+1)+b;counts.set(key,(counts.get(key)||0)+1)}}
 const out=new Map(),inc=new Map();for(const [key,k] of counts){const a=Math.floor(key/(curr.regions.length+1)),b=key%(curr.regions.length+1),p=old.regions[a-1],q=curr.regions[b-1],iou=k/(p.area+q.area-k);if(iou>=this.minIoU){links.push({p,q,iou});out.set(a,(out.get(a)||0)+1);inc.set(b,(inc.get(b)||0)+1)}}
 events.split=[...out.values()].filter(v=>v>1).length;events.merge=[...inc.values()].filter(v=>v>1).length;
 for(const l of links)if(out.get(l.p.label)===1&&inc.get(l.q.label)===1){l.q.id=l.p.id;l.q.birth=l.p.birth}
 const survived=new Set(curr.regions.filter(r=>r.id).map(r=>r.id));events.death=old.regions.filter(r=>!survived.has(r.id)).length}
 for(const r of curr.regions){if(!r.id){r.id=this.nextId++;r.birth=t;events.birth++}r.age=t-r.birth;this.longest=Math.max(this.longest,r.age)}
 this.splits+=events.split;this.merges+=events.merge;this.prev=curr;this.last={t,count:curr.regions.length,above:curr.above,excess:curr.excess,longest:this.longest,oldest:Math.max(0,...curr.regions.map(r=>r.age)),events,regions:curr.regions.map(({cells,...r})=>r)};return this.last}
}

function seedRng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}

class RelationGraph{
 constructor(n,seed,mode='closure'){this.n=n;this.mode=mode;this.r=seedRng(seed);this.adj=Array.from({length:n},()=>new Set());this.steps=0;this.accepted=0;for(let i=1;i<n;i++)this.add(i,Math.floor(this.r()*i));while(this.edges().length<2*n){let a=Math.floor(this.r()*n),b=Math.floor(this.r()*n);if(a!==b)this.add(a,b)}}
 add(a,b){this.adj[a].add(b);this.adj[b].add(a)}
 remove(a,b){this.adj[a].delete(b);this.adj[b].delete(a)}
 edges(){const e=[];for(let a=0;a<this.n;a++)for(const b of this.adj[a])if(a<b)e.push([a,b]);return e}
 reachable(start=0){const seen=new Set([start]),q=[start];for(let i=0;i<q.length;i++)for(const j of this.adj[q[i]])if(!seen.has(j)){seen.add(j);q.push(j)}return seen.size}
 step(){this.steps++;const n=this.n,r=this.r,a=Math.floor(r()*n),old=[...this.adj[a]];if(!old.length)return false;const b=old[Math.floor(r()*old.length)];let c;if(this.mode==='closure'){const via=old[Math.floor(r()*old.length)],options=[...this.adj[via]].filter(j=>j!==a&&!this.adj[a].has(j));if(!options.length)return false;c=options[Math.floor(r()*options.length)]}else c=Math.floor(r()*n);if(a===c||this.adj[a].has(c))return false;this.remove(a,b);this.add(a,c);if(this.reachable()!==n){this.remove(a,c);this.add(a,b);return false}this.accepted++;return true}
 measure(){const n=this.n;let triangles3=0,triples=0,clustering=0,diameter=0;const balls=Array(7).fill(0);let distSum=0,degMax=0;
 for(let i=0;i<n;i++){const ns=[...this.adj[i]],d=ns.length,pairs=d*(d-1)/2;let linked=0;for(let a=0;a<d;a++)for(let b=a+1;b<d;b++)if(this.adj[ns[a]].has(ns[b]))linked++;triangles3+=linked;triples+=pairs;clustering+=pairs?linked/pairs:0;degMax=Math.max(degMax,d);
 const dist=new Int32Array(n).fill(-1),q=[i];dist[i]=0;for(let j=0;j<q.length;j++)for(const k of this.adj[q[j]])if(dist[k]<0){dist[k]=dist[q[j]]+1;q.push(k)}for(const z of dist){if(z<0)continue;diameter=Math.max(diameter,z);distSum+=z;for(let r=z;r<balls.length;r++)balls[r]++}}
 return {steps:this.steps,accepted:this.accepted,edges:this.edges().length,triangles:triangles3/3,transitivity:triples?triangles3/triples:0,clustering:clustering/n,diameter,meanDistance:distSum/(n*(n-1)),maxDegree:degMax,balls:balls.map(x=>x/n)}}
}
if(typeof module!=='undefined')module.exports={densityOf,components,RegionTracker,RelationGraph};
