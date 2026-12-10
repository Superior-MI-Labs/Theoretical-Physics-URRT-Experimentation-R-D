function eigen(diag,off,index,h){
 const n=diag.length;
 function count(x){let q=diag[0]-x,k=q<0?1:0;for(let i=1;i<n;i++){if(Math.abs(q)<1e-14)q=q<0?-1e-14:1e-14;q=diag[i]-x-off*off/q;if(q<0)k++}return k}
 let lo=Infinity,hi=-Infinity;for(const d of diag){lo=Math.min(lo,d-2*Math.abs(off)-1);hi=Math.max(hi,d+2*Math.abs(off)+1)}
 for(let i=0;i<75;i++){const m=(lo+hi)/2;if(count(m)<=index)lo=m;else hi=m;if(hi-lo<1e-12)break}
 const value=(lo+hi)/2,shift=value+1e-8;
 let v=Float64Array.from({length:n},(_,i)=>Math.sin((i+1)*1.711)+.13*Math.cos((i+1)*.731)),c=new Float64Array(n),d=new Float64Array(n);
 for(let iter=0;iter<5;iter++){let q=diag[0]-shift;if(Math.abs(q)<1e-15)q=q<0?-1e-15:1e-15;c[0]=off/q;d[0]=v[0]/q;for(let i=1;i<n;i++){q=diag[i]-shift-off*c[i-1];if(Math.abs(q)<1e-15)q=q<0?-1e-15:1e-15;c[i]=i===n-1?0:off/q;d[i]=(v[i]-off*d[i-1])/q}v[n-1]=d[n-1];for(let i=n-2;i>=0;i--)v[i]=d[i]-c[i]*v[i+1];let norm=Math.sqrt(v.reduce((s,x)=>s+x*x,0)*h);for(let i=0;i<n;i++)v[i]/=norm}
 let res=0;for(let i=0;i<n;i++){const z=(diag[i]-value)*v[i]+off*((i?v[i-1]:0)+(i+1<n?v[i+1]:0));res+=z*z*h}
 if(v.find(x=>Math.abs(x)>1e-6)<0)for(let i=0;i<n;i++)v[i]*=-1;
 return {value,vector:v,residual:Math.sqrt(res)};
}

function solve1D({length=40,points=1200,origin=0,potential,index=0}){
 const h=length/(points+1),x=Float64Array.from({length:points},(_,i)=>origin+(i+1)*h),V=Float64Array.from(x,potential),diag=Float64Array.from(V,v=>1/h**2+v),out=eigen(diag,-.5/h**2,index,h);
 return {x,V,h,...out};
}

function hydrogen(points,length,l,index,z=1){return solve1D({points,length,potential:r=>l*(l+1)/(2*r*r)-z/r,index})}

function wells(points,length,separation,depth,width,index,dual=true){return solve1D({points,length,origin:-length/2,index,potential:x=>-depth*(Math.exp(-.5*((x-(dual?separation/2:0))/width)**2)+(dual?Math.exp(-.5*((x+separation/2)/width)**2):0))})}
if(typeof module!=='undefined')module.exports={eigen,solve1D,hydrogen,wells};
