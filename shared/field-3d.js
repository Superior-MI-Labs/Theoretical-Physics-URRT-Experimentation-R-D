function seedField(n,rms,seed){
 let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};
 const modes=[[1,0,0],[0,1,0],[0,0,1],[1,1,0],[0,1,1],[1,0,1],[2,-1,1],[1,2,-1],[2,1,0],[0,2,1]].map(k=>[...k,2*Math.PI*rand()]);
 const a=new Float64Array(n**3);let sum=0;
 for(let z=0,i=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,i++){let v=0;for(const [kx,ky,kz,p] of modes)v+=Math.cos(2*Math.PI*(kx*x+ky*y+kz*z)/n+p);a[i]=v;sum+=v}
 const mean=sum/a.length;let sq=0;for(let i=0;i<a.length;i++){a[i]-=mean;sq+=a[i]**2}const scale=rms/Math.sqrt(sq/a.length);for(let i=0;i<a.length;i++)a[i]*=scale;return a;
}
class Field {
 constructor(n,L,dt,initial,nonlinear){this.n=n;this.L=L;this.dx=L/n;this.dt=dt;this.nl=nonlinear;this.u=new Float64Array(initial);this.v=new Float64Array(initial.length);this.a=new Float64Array(initial.length);this.t=0;this.next=new Int32Array(n);this.prev=new Int32Array(n);for(let i=0;i<n;i++){this.next[i]=(i+1)%n;this.prev[i]=(i+n-1)%n}this.force()}
 force(){const {n,u,a,dx,nl,next,prev}=this;const n2=n*n,d=1/(dx*dx);for(let z=0,i=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,i++){let q=u[i],s=q*q;a[i]=d*(u[i-x+next[x]]+u[i-x+prev[x]]+u[i-y*n+next[y]*n]+u[i-y*n+prev[y]*n]+u[i-z*n2+next[z]*n2]+u[i-z*n2+prev[z]*n2]-6*q)-q*(nl?1-2*s+2*s*s:1)}}
 step(){const {u,v,a,dt}=this;for(let i=0;i<u.length;i++){v[i]+=.5*dt*a[i];u[i]+=dt*v[i]}this.force();for(let i=0;i<u.length;i++)v[i]+=.5*dt*a[i];this.t+=dt}
 measure(){const {n,u,v,dx,nl,next,prev}=this;const n2=n*n,d=1/(dx*dx);let E=0,E2=0,peak=0,mean=0;const density=new Float64Array(u.length);for(let z=0,i=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,i++){const q=u[i],s=q*q;let g=0;for(const j of [i-x+next[x],i-x+prev[x],i-y*n+next[y]*n,i-y*n+prev[y]*n,i-z*n2+next[z]*n2,i-z*n2+prev[z]*n2])g+=(u[j]-q)**2;const e=.5*v[i]**2+.25*d*g+.5*s+(nl?-.5*s*s+s*s*s/3:0);density[i]=e;E+=e;E2+=e*e;peak=Math.max(peak,e);mean+=q}return {t:this.t,energy:E*dx**3,participation:E2?E*E/(u.length*E2):1,peakRatio:E?peak/(E/u.length):0,mean:mean/u.length,phaseCharge:0,density}}
}
