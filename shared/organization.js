function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}

function wrap(x){return Math.atan2(Math.sin(x),Math.cos(x))}

class XYField{
 constructor(n,seed,coupling=1){this.n=n;this.k=coupling;this.dt=.1;this.t=0;const r=rng(seed);this.phase=Float64Array.from({length:n*n},()=>2*Math.PI*r()-Math.PI);this.tmp=new Float64Array(n*n)}
 step(){const {n,phase:p,tmp:q,k,dt}=this;for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,a=p[i];q[i]=wrap(a+dt*k*(Math.sin(p[y*n+(x+1)%n]-a)+Math.sin(p[y*n+(x+n-1)%n]-a)+Math.sin(p[((y+1)%n)*n+x]-a)+Math.sin(p[((y+n-1)%n)*n+x]-a)))}this.phase=q;this.tmp=p;this.t+=dt}
 measure(){const {n,phase:p}=this;let energy=0,c=0,s=0,positive=0,negative=0,ambiguous=0;const winding=new Int8Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,j=y*n+(x+1)%n,l=((y+1)%n)*n+x,m=((y+1)%n)*n+(x+1)%n;const a=p[i],b=p[j],d=p[l],e=p[m];energy+=2-Math.cos(b-a)-Math.cos(d-a);c+=Math.cos(a);s+=Math.sin(a);const edges=[wrap(b-a),wrap(e-b),wrap(d-e),wrap(a-d)];if(edges.some(v=>Math.abs(Math.abs(v)-Math.PI)<1e-9))ambiguous++;const w=Math.round(edges.reduce((u,v)=>u+v,0)/(2*Math.PI));winding[i]=w;if(w>0)positive+=w;if(w<0)negative-=w}return {t:this.t,energyPerBond:energy/(2*n*n),order:Math.hypot(c,s)/(n*n),positive,negative,net:positive-negative,ambiguous,winding}}
}

class RelationalField{
 constructor(n,seed,adapt=0.4,coupling=2){this.n=n;this.adapt=adapt;this.k=coupling;this.dt=.05;this.t=0;const r=rng(seed);this.phase=Float64Array.from({length:n},()=>2*Math.PI*r()-Math.PI);this.omega=Float64Array.from({length:n},()=>2*r()-1);this.weights=new Float64Array(n*n);this.weights.fill(.5);for(let i=0;i<n;i++)this.weights[i*n+i]=0;this.tmp=new Float64Array(n)}
 step(){const {n,phase:p,weights:w,omega,k,adapt,dt,tmp:q}=this;for(let i=0;i<n;i++){let f=0;for(let j=0;j<n;j++)f+=w[i*n+j]*Math.sin(p[j]-p[i]);q[i]=wrap(p[i]+dt*(omega[i]+k*f/(n-1)))}for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=i*n+j,b=j*n+i,v=w[a]+dt*adapt*((1+Math.cos(p[i]-p[j]))/2-w[a]);w[a]=w[b]=v}this.phase=q;this.tmp=p;this.t+=dt}
 measure(threshold=.75){const {n,phase:p,weights:w}=this;let c=0,s=0,total=0,weighted=0,plain=0,count=0,edges=0;const degrees=new Float64Array(n);for(let i=0;i<n;i++){c+=Math.cos(p[i]);s+=Math.sin(p[i]);for(let j=i+1;j<n;j++){const a=w[i*n+j],b=Math.cos(p[j]-p[i]);total+=a;weighted+=a*b;plain+=b;count++;if(a>=threshold){edges++;degrees[i]++;degrees[j]++}}}
 const seen=new Uint8Array(n);let components=0,largest=0;for(let i=0;i<n;i++)if(!seen[i]){components++;seen[i]=1;const q=[i];for(let z=0;z<q.length;z++)for(let j=0;j<n;j++)if(!seen[j]&&w[q[z]*n+j]>=threshold){seen[j]=1;q.push(j)}largest=Math.max(largest,q.length)}
 // Mean ball size by graph-hop radius. Disconnected components stay disconnected.
 const balls=Array(6).fill(0);for(let i=0;i<n;i++){const dist=new Int16Array(n);dist.fill(-1);dist[i]=0;const q=[i];for(let z=0;z<q.length;z++){const a=q[z];if(dist[a]===5)continue;for(let j=0;j<n;j++)if(dist[j]<0&&w[a*n+j]>=threshold){dist[j]=dist[a]+1;q.push(j)}}for(let r=0;r<6;r++)balls[r]+=q.filter(j=>dist[j]<=r).length/n}
 return {t:this.t,order:Math.hypot(c,s)/n,meanWeight:total/count,weightedAlignment:total?weighted/total:0,unweightedAlignment:plain/count,excessAlignment:total?weighted/total-plain/count:0,edges,components,largest,balls,threshold}}
}
if(typeof module!=='undefined')module.exports={rng,wrap,XYField,RelationalField};
