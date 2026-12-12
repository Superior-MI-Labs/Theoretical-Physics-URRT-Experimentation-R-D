// URRT Black Hole Lensing Sim v7.3 (3D, React, single file)
// By: The Quill & Sky
// Hosting adaptation: Superior MI Labs, experiment 013.
// Speculative illustrative model; not a general-relativistic ray tracer.
// Original phase, curvature, emission and screen-space warp laws retained.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const FONT_STACK = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function rand(min, max) { return min + Math.random() * (max - min); }
function vlen(x, y, z) { return Math.sqrt(x * x + y * y + z * z); }
function vnorm(x, y, z) {
  const n = 1 / (Math.sqrt(x * x + y * y + z * z) + 1e-12);
  return { x: x * n, y: y * n, z: z * n };
}
function vdot(ax, ay, az, bx, by, bz) { return ax * bx + ay * by + az * bz; }
function vcross(ax, ay, az, bx, by, bz) {
  return { x: ay * bz - az * by, y: az * bx - ax * bz, z: ax * by - ay * bx };
}
function hash01(i) {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}
function makePhoton(kind = "bg") {
  return { kind, x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, vx: 0, vy: 0, vz: 0,
    phase: 1, age: 0, life: 1000, w: 1, b: 1, warm: 0.5, tLoss: 0 };
}
function buildSkyStars(count, skyR, gain = 1) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = hash01(i * 3.1), v = hash01(i * 7.7);
    const theta = 2 * Math.PI * u, phi = Math.acos(2 * v - 1);
    const sx = Math.sin(phi) * Math.cos(theta), sy = Math.cos(phi), sz = Math.sin(phi) * Math.sin(theta);
    pos[i * 3] = sx * skyR; pos[i * 3 + 1] = sy * skyR; pos[i * 3 + 2] = sz * skyR;
    const rare = hash01(i * 11.3);
    const bright = rare > 0.992 ? rand(0.75, 1.0) : rand(0.10, 0.55);
    const warm = hash01(i * 19.9);
    col[i * 3] = lerp(0.70, 1.0, warm) * bright * gain;
    col[i * 3 + 1] = lerp(0.75, 0.90, warm) * bright * gain;
    col[i * 3 + 2] = lerp(1.0, 0.60, warm) * bright * gain;
  }
  return { pos, col };
}
function buildFarEmitters(count, farR) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    const u = Math.random(), v = Math.random();
    const theta = 2 * Math.PI * u, phi = Math.acos(2 * v - 1);
    const sx = Math.sin(phi) * Math.cos(theta), sy = Math.cos(phi), sz = Math.sin(phi) * Math.sin(theta);
    const rr = farR * (0.92 + 0.16 * Math.random());
    const bright = Math.random() < 0.92 ? rand(0.25, 0.7) : rand(0.7, 1.0);
    const warm = Math.random();
    stars.push({ x: sx * rr, y: sy * rr, z: sz * rr, bright, warm });
  }
  return stars;
}
function resetPhotonFromEmitter(p, star, params) {
  p.kind = "bg"; p.x = star.x; p.y = star.y; p.z = star.z;
  p.px = p.x; p.py = p.y; p.pz = p.z;
  p.age = 0; p.phase = 1; p.tLoss = 0;
  p.w = Math.random() < 0.88 ? rand(0.55, 1.1) : rand(1.1, 2.0);
  p.b = star.bright; p.warm = star.warm; p.life = rand(params.lifeMin, params.lifeMax);
  const to0 = vnorm(-p.x, -p.y, -p.z);
  const jx = rand(-params.scatter, params.scatter), jy = rand(-params.scatter, params.scatter), jz = rand(-params.scatter, params.scatter);
  const dir = vnorm(to0.x + jx, to0.y + jy, to0.z + jz);
  p.vx = dir.x * params.c; p.vy = dir.y * params.c; p.vz = dir.z * params.c;
}
function resetDiskPhoton(p, params) {
  p.kind = "disk"; p.age = 0; p.phase = 1; p.tLoss = 0; p.life = rand(280, 880);
  const a = Math.random() * Math.PI * 2;
  const baseR = params.horizon * (params.photonSphereOn ? params.photonSphere : 1.45);
  const r = baseR * (0.90 + 0.22 * Math.random());
  const x = Math.cos(a) * r, z = Math.sin(a) * r, y = rand(-params.diskThickness, params.diskThickness);
  p.x = p.px = x; p.y = p.py = y; p.z = p.pz = z;
  const rr = vlen(x, y, z) + 1e-9;
  const rux = x / rr, ruy = y / rr, ruz = z / rr;
  const t = vcross(0, 1, 0, rux, ruy, ruz), tn = vnorm(t.x, t.y, t.z);
  const base = params.c * (0.92 + 0.10 * Math.random());
  const inward = -params.diskInflow * params.mass * (0.55 / (rr + 40));
  let vx = tn.x * base + rux * inward, vy = tn.y * base + ruy * inward, vz = tn.z * base + ruz * inward;
  const sp = 1 / (vlen(vx, vy, vz) + 1e-12);
  p.vx = vx * sp * params.c; p.vy = vy * sp * params.c; p.vz = vz * sp * params.c;
  p.w = rand(0.9, 2.6); p.b = rand(0.45, 1.0) * params.diskIntensity; p.warm = 0.88;
}
function resetLeakPhoton(p, params) {
  p.kind = "leak"; p.age = 0; p.phase = 1; p.tLoss = 0; p.life = rand(240, 760);
  const u = Math.random(), v = Math.random();
  const theta = 2 * Math.PI * u, phi = Math.acos(2 * v - 1);
  const sx = Math.sin(phi) * Math.cos(theta), sy = Math.cos(phi), sz = Math.sin(phi) * Math.sin(theta);
  const r = params.horizon * (1.03 + 0.03 * Math.random());
  p.x = p.px = sx * r; p.y = p.py = sy * r; p.z = p.pz = sz * r;
  const temp = clamp(1.25 / (params.mass + 0.35), 0.15, 2.2);
  const out = params.c * (0.65 + 0.55 * Math.random()) * temp;
  const t = vcross(0, 1, 0, sx, sy, sz), tn = vnorm(t.x, t.y, t.z);
  const tang = params.c * (0.20 + 0.35 * Math.random()) * params.spin;
  let vx = sx * out + tn.x * tang, vy = sy * out + tn.y * tang, vz = sz * out + tn.z * tang;
  const sp = 1 / (vlen(vx, vy, vz) + 1e-12);
  p.vx = vx * sp * params.c; p.vy = vy * sp * params.c; p.vz = vz * sp * params.c;
  p.w = rand(0.7, 2.1); p.b = rand(0.25, 0.85) * params.leakIntensity; p.warm = 0.25;
}
// Original URRT local update-rate skew and curvature law.
function timeSkew(r, params) {
  const x = Math.max(0.0001, r - params.horizon);
  const g = params.mass / (x * x + 1.0);
  return clamp(1.0 / (1.0 + g), 0.015, 1.0);
}
function accumulateTimeLoss(p, dt) { p.tLoss = (p.tLoss || 0) + (1.0 - dt); }
function stepPhoton(p, params) {
  p.px = p.x; p.py = p.y; p.pz = p.z;
  const dx = p.x, dy = p.y, dz = p.z;
  const r = vlen(dx, dy, dz) + 1e-9;
  const dt = timeSkew(r, params);
  accumulateTimeLoss(p, dt);
  if (r < params.horizon) {
    p.phase -= 0.20 * dt; p.age++; return;
  }
  const inv = 1 / (r + 1), inv2 = inv * inv, inv3 = inv2 * inv;
  const pull = params.mass * (params.k1 * inv2 + params.k2 * inv3);
  const ru = { x: -dx / r, y: -dy / r, z: -dz / r };
  const t = vcross(0, 1, 0, ru.x, ru.y, ru.z), tn = vnorm(t.x, t.y, t.z);
  const swirl = params.spin * params.mass * (params.s1 * inv2);
  let ax = (ru.x * pull + tn.x * swirl) * dt;
  let ay = (ru.y * pull + tn.y * swirl) * dt;
  let az = (ru.z * pull + tn.z * swirl) * dt;
  if (params.photonSphereOn) {
    const psR = params.horizon * params.photonSphere, psW = params.horizon * params.psWidth;
    const band = Math.exp(-Math.pow((r - psR) / psW, 2));
    const k = params.stickiness * band * dt;
    const vr = vdot(p.vx, p.vy, p.vz, ru.x, ru.y, ru.z);
    const vt = vdot(p.vx, p.vy, p.vz, tn.x, tn.y, tn.z);
    const vr2 = vr * (1 - 0.90 * k), vt2 = vt * (1 + 0.50 * k);
    p.vx = ru.x * vr2 + tn.x * vt2;
    p.vy = ru.y * vr2 + tn.y * vt2;
    p.vz = ru.z * vr2 + tn.z * vt2;
    ax += ru.x * (pull * 0.2 * k); ay += ru.y * (pull * 0.2 * k); az += ru.z * (pull * 0.2 * k);
  }
  p.vx += ax; p.vy += ay; p.vz += az;
  const sp = 1 / (vlen(p.vx, p.vy, p.vz) + 1e-12);
  p.vx = p.vx * sp * params.c; p.vy = p.vy * sp * params.c; p.vz = p.vz * sp * params.c;
  p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
  p.phase = Math.min(1, p.phase + 0.01 * dt); p.age++;
}
function makeWarpPass(w, h) {
  const rt = new THREE.WebGLRenderTarget(w, h, {
    depthBuffer: true, stencilBuffer: false, format: THREE.RGBAFormat, type: THREE.UnsignedByteType,
  });
  const quadScene = new THREE.Scene();
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const geom = new THREE.PlaneGeometry(2, 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      tScene: { value: rt.texture }, uBH: { value: new THREE.Vector2(0.5, 0.5) },
      uStrength: { value: 0.35 }, uSwirl: { value: 0.15 }, uHorizon: { value: 0.12 },
      uAspect: { value: w / h }, uTime: { value: 0 },
    },
    vertexShader: [
      "varying vec2 vUv;",
      "void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }"
    ].join("\n"),
    fragmentShader: [
      "precision highp float;",
      "varying vec2 vUv;",
      "uniform sampler2D tScene;",
      "uniform vec2 uBH;",
      "uniform float uStrength, uSwirl, uHorizon, uAspect, uTime;",
      "void main(){",
      "vec2 uv = vUv; vec2 p = uv - uBH; p.x *= uAspect;",
      "float r = length(p) + 1e-6;",
      "float h = smoothstep(uHorizon * 0.92, uHorizon * 1.02, r);",
      "float def = uStrength / (r*r + 0.015);",
      "vec2 tang = normalize(vec2(-p.y, p.x)); vec2 rad = normalize(p);",
      "float sh = 0.98 + 0.02 * sin(uTime * 0.001);",
      "vec2 offset = (-rad * def * 0.34 + tang * def * uSwirl * 0.22) * sh;",
      "float local = exp(-pow(r / (uHorizon * 6.0), 2.0)); offset *= local;",
      "vec2 suv = clamp(uv + offset, vec2(0.001), vec2(0.999));",
      "vec4 c = texture2D(tScene, suv); c.rgb *= h;",
      "float edge = exp(-pow((r - uHorizon) / (uHorizon * 0.22), 2.0));",
      "c.rgb += vec3(0.10, 0.06, 0.16) * edge * 0.55;",
      "gl_FragColor = c; }"
    ].join("\n"),
    depthTest: false, depthWrite: false, transparent: false,
  });
  quadScene.add(new THREE.Mesh(geom, mat));
  return { rt, quadScene, quadCam, mat, geom };
}
const IRL = Object.freeze({
  mass: 1.05, spin: 0.28, horizon: 1.10,
  skyStars: 5000, skyR: 55, starGain: 7.0, starSize: 0.12,
  emitters: 260, emitterR: 70,
  bgPhotons: 2400, diskPhotons: 900, leakPhotons: 420, photonThickness: 1.0,
  scatter: 0.22, c: 0.075,
  photonSphereOn: true, photonSphere: 1.50, psWidth: 0.22, stickiness: 0.55,
  diskOn: true, diskIntensity: 0.90, diskInflow: 0.20, diskThickness: 0.06,
  leakOn: true, leakIntensity: 0.55,
  k1: 0.020, k2: 0.220, s1: 0.016,
  waveWarpOn: true, photonsOn: true, mode: "photon",
  warpStrength: 1.25, warpSwirl: 0.55, observerMode: "None", observerStrength: 0.0,
});
const PARAM_KEYS = ["mass","spin","horizon","scatter","c","photonSphereOn","photonSphere","psWidth","stickiness",
  "diskOn","diskIntensity","diskInflow","diskThickness","leakOn","leakIntensity","k1","k2","s1","warpStrength","warpSwirl","observerMode","observerStrength"];
const MAX_LINES = 15600 + 7200 + 4800;
const PANEL = { position:"absolute",left:12,bottom:12,width:"min(390px, calc(100% - 24px))",maxHeight:"calc(100% - 24px)",
  overflowY:"auto",overscrollBehavior:"contain",padding:12,borderRadius:12,background:"rgba(0,0,0,0.76)",color:"rgba(255,255,255,0.90)",
  fontFamily:FONT_STACK,fontSize:12,backdropFilter:"blur(10px)",zIndex:20 };
const ROW = {display:"grid",gridTemplateColumns:"minmax(96px, 150px) minmax(0, 1fr) 52px",gap:10,alignItems:"center",marginBottom:8};
const BTN = {padding:"6px 10px",borderRadius:10,border:"1px solid rgba(255,255,255,0.18)",background:"rgba(255,255,255,0.08)",color:"rgba(255,255,255,0.92)",cursor:"pointer"};
function Slider({name,label,min,max,step,digits,settings,change}) {
  return <label style={ROW}><span style={{opacity:0.86}}>{label}</span>
    <input type="range" min={min} max={max} step={step} value={settings[name]} onChange={e=>change(name,Number(e.target.value))} style={{width:"100%",minWidth:0}}/>
    <span style={{textAlign:"right"}}>{settings[name].toFixed(digits)}</span></label>;
}
function Group({title,open=false,children}) {
  return <details style={{marginTop:6,opacity:0.95}} open={open || undefined}><summary style={{cursor:"pointer",opacity:0.85}}>{title}</summary><div style={{height:8}}/>{children}</details>;
}
function Toggle({name,label,settings,change}) {
  return <label style={{display:"flex",gap:10,alignItems:"center",margin:"10px 0 6px"}}>
    <input type="checkbox" checked={settings[name]} onChange={e=>change(name,e.target.checked)}/><span>{label}</span></label>;
}
export default function UrrtBlackHoleLensingSim3D() {
  const mountRef=useRef(null), engineRef=useRef(null);
  const [settings,setSettings]=useState(IRL), [uiCollapsed,setUiCollapsed]=useState(false), [paused,setPaused]=useState(false), [error,setError]=useState("");
  const change=(key,value)=>setSettings(s=>({...s,[key]:value}));
  const observerCap=({None:0,Weak:0.35,Strong:1,Beam:1})[settings.observerMode] || 0;
  const effectiveObserver=clamp(settings.observerStrength,0,1)*observerCap;
  const paramSignature=JSON.stringify(PARAM_KEYS.map(key=>settings[key]));
  const params=useMemo(()=>({...Object.fromEntries(PARAM_KEYS.map(key=>[key,settings[key]])),
    lifeMin:520,lifeMax:1500,skyR:IRL.skyR,emitterR:IRL.emitterR,observerStrength:effectiveObserver}),[paramSignature]);
  const liveRef=useRef({settings,paused,params});
  useEffect(()=>{liveRef.current={settings,paused,params};},[settings,paused,params]);
  const recenterCamera=()=>{
    const E=engineRef.current;if(!E)return;
    E.camera.position.set(0,3.1,12.5);E.controls.target.set(0,0,0);E.controls.update();
  };
  useEffect(()=>{
    const mount=mountRef.current;if(!mount)return;
    let renderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}
    catch(e){setError("WebGL could not initialize. A WebGL 2 capable browser with hardware acceleration is required.");return;}
    const w=Math.max(1,mount.clientWidth),h=Math.max(1,mount.clientHeight);
    renderer.setPixelRatio(Math.max(1,Math.min(2,window.devicePixelRatio||1)));
    renderer.setSize(w,h);renderer.setClearColor(0x000000,1);mount.appendChild(renderer.domElement);
    const scene=new THREE.Scene();
    const camera=new THREE.PerspectiveCamera(55,w/h,0.01,400);camera.position.set(0,3.1,12.5);
    const controls=new OrbitControls(camera,renderer.domElement);
    Object.assign(controls,{enableDamping:true,dampingFactor:0.08,rotateSpeed:0.55,panSpeed:0.45,zoomSpeed:0.75});
    controls.target.set(0,0,0);
    scene.add(new THREE.AmbientLight(0xffffff,0.12));
    const starsGeo=new THREE.BufferGeometry();
    const starsData=buildSkyStars(IRL.skyStars,IRL.skyR,IRL.starGain);
    starsGeo.setAttribute("position",new THREE.BufferAttribute(starsData.pos,3));
    starsGeo.setAttribute("color",new THREE.BufferAttribute(starsData.col,3));
    const starsMat=new THREE.PointsMaterial({size:IRL.starSize,sizeAttenuation:true,vertexColors:true,blending:THREE.AdditiveBlending,
      transparent:true,opacity:1,depthWrite:false,depthTest:false});
    const stars=new THREE.Points(starsGeo,starsMat);scene.add(stars);
    const bhGeo=new THREE.SphereGeometry(1,64,64),bhMat=new THREE.MeshBasicMaterial({color:0x000000});
    const bh=new THREE.Mesh(bhGeo,bhMat);scene.add(bh);
    const edgeGeo=new THREE.SphereGeometry(1.04,64,64);
    const edgeMat=new THREE.MeshBasicMaterial({color:0x2b173f,transparent:true,opacity:0.08,blending:THREE.AdditiveBlending,depthWrite:false});
    const bhEdge=new THREE.Mesh(edgeGeo,edgeMat);scene.add(bhEdge);
    const diskGeo=new THREE.TorusGeometry(1.55,0.10,10,220);
    const diskMat=new THREE.MeshBasicMaterial({color:0xff9c5a,transparent:true,opacity:0.10,blending:THREE.AdditiveBlending,depthWrite:false});
    const diskMesh=new THREE.Mesh(diskGeo,diskMat);diskMesh.rotation.x=Math.PI/2;scene.add(diskMesh);
    const linePos=new Float32Array(MAX_LINES*6),lineCol=new Float32Array(MAX_LINES*6);
    const lineGeom=new THREE.BufferGeometry();
    lineGeom.setAttribute("position",new THREE.BufferAttribute(linePos,3).setUsage(THREE.DynamicDrawUsage));
    lineGeom.setAttribute("color",new THREE.BufferAttribute(lineCol,3).setUsage(THREE.DynamicDrawUsage));
    lineGeom.setDrawRange(0,0);
    const lineMat=new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false});
    const lines=new THREE.LineSegments(lineGeom,lineMat);lines.frustumCulled=false;scene.add(lines);
    const warp=makeWarpPass(w,h);
    const E={renderer,scene,camera,controls,warp,stars,bh,bhEdge,diskMesh,lineGeom,lines,linePos,lineCol,
      time:0,emitters:[],photonsBg:[],photonsDisk:[],photonsLeak:[]};
    engineRef.current=E;
    const onResize=()=>{
      const w=Math.max(1,mount.clientWidth),h=Math.max(1,mount.clientHeight);
      renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
      warp.rt.setSize(w,h);warp.mat.uniforms.uAspect.value=w/h;
    };
    const ro=new ResizeObserver(onResize);ro.observe(mount);
    let raf=0;
    const animate=()=>{
      raf=requestAnimationFrame(animate);
      const {settings:S,params:P,paused}=liveRef.current;
      controls.update();stars.position.copy(camera.position);
      bh.scale.setScalar(P.horizon);bhEdge.scale.setScalar(P.horizon);
      const baseR=P.horizon*(S.photonSphereOn?S.photonSphere:1.45);
      diskMesh.scale.setScalar(baseR/1.55);diskMesh.rotation.y+=paused?0:P.spin*0.0025;
      diskMesh.visible=S.mode==="wave"&&P.diskOn;
      const horizonGlow=clamp(1-timeSkew(P.horizon*1.02,P),0,1);
      bhEdge.material.opacity=0.08+0.35*horizonGlow;
      const obs=clamp(P.observerStrength,0,1);
      const drawPhotons=S.photonsOn&&(S.mode==="photon"||obs>0.01);
      lines.visible=drawPhotons;
      if(!paused){
        E.time++;
        let seg=0;
        const writeSeg=(p,rr,gg,bb,alpha)=>{
          if(seg>=MAX_LINES)return;
          const i=seg*6;
          linePos[i]=p.px;linePos[i+1]=p.py;linePos[i+2]=p.pz;
          linePos[i+3]=p.x;linePos[i+4]=p.y;linePos[i+5]=p.z;
          lineCol[i]=lineCol[i+3]=rr*alpha;lineCol[i+1]=lineCol[i+4]=gg*alpha;lineCol[i+2]=lineCol[i+5]=bb*alpha;
          seg++;
        };
        if(drawPhotons){
          const bound=95;
          const dead=p=>Math.abs(p.x)>bound||Math.abs(p.y)>bound||Math.abs(p.z)>bound||p.phase<=0||p.age>p.life;
          for(const p of E.photonsBg){
            stepPhoton(p,P);
            const warmBoost=0.15,redshift=clamp(p.tLoss*0.015,0,0.85);
            const rr=lerp(0.25,1.0,(0.65+0.35*p.warm+0.25*warmBoost)*(1-redshift));
            const gg=lerp(0.25,0.9,(0.55+0.25*p.warm+0.20*warmBoost)*(1-redshift));
            const bb=lerp(1.0,0.55,warmBoost+redshift);
            writeSeg(p,rr,gg,bb,p.b*Math.pow(p.phase,2)*S.photonThickness);
            if(dead(p))resetPhotonFromEmitter(p,E.emitters[(Math.random()*E.emitters.length)|0],P);
          }
          if(P.diskOn)for(const p of E.photonsDisk){
            stepPhoton(p,P);const warmBoost=0.55;
            const rr=lerp(0.25,1.0,0.65+0.35*p.warm+0.25*warmBoost);
            const gg=lerp(0.25,0.9,0.55+0.25*p.warm+0.20*warmBoost);
            const bb=lerp(1.0,0.55,warmBoost);
            writeSeg(p,rr,gg,bb,p.b*Math.pow(p.phase,2)*S.photonThickness);
            if(dead(p))resetDiskPhoton(p,P);
          }
          if(P.leakOn)for(const p of E.photonsLeak){
            stepPhoton(p,P);const warmBoost=0.05;
            const rr=lerp(0.25,0.95,0.45+0.25*p.warm+0.20*warmBoost);
            const gg=lerp(0.25,0.80,0.40+0.20*p.warm+0.18*warmBoost);
            const bb=lerp(1.0,0.85,0.75);
            writeSeg(p,rr,gg,bb,p.b*Math.pow(p.phase,2)*S.photonThickness);
            if(dead(p))resetLeakPhoton(p,P);
          }
          lineGeom.setDrawRange(0,seg*2);lineGeom.attributes.position.needsUpdate=true;lineGeom.attributes.color.needsUpdate=true;
        }else lineGeom.setDrawRange(0,0);
      }
      const v=new THREE.Vector3(0,0,0);v.project(camera);
      warp.mat.uniforms.uBH.value.set(v.x*0.5+0.5,v.y*0.5+0.5);
      warp.mat.uniforms.uStrength.value=P.warpStrength*P.mass*clamp(1-obs,0,1);
      warp.mat.uniforms.uSwirl.value=P.warpSwirl*P.spin*P.mass;
      warp.mat.uniforms.uHorizon.value=clamp(P.horizon/(camera.position.length()*3.2),0.03,0.55);
      warp.mat.uniforms.uTime.value=E.time;
      if(S.waveWarpOn&&obs<0.99){
        renderer.setRenderTarget(warp.rt);renderer.render(scene,camera);
        renderer.setRenderTarget(null);renderer.render(warp.quadScene,warp.quadCam);
      }else renderer.render(scene,camera);
    };
    raf=requestAnimationFrame(animate);
    return()=>{
      cancelAnimationFrame(raf);ro.disconnect();controls.dispose();engineRef.current=null;
      for(const x of [starsGeo,starsMat,bhGeo,bhMat,edgeGeo,edgeMat,diskGeo,diskMat,lineGeom,lineMat,warp.mat,warp.geom,warp.rt])x.dispose();
      renderer.dispose();renderer.domElement.remove();
    };
  },[]);
  // Original pool rebuild behavior on parameter or population changes.
  useEffect(()=>{
    const E=engineRef.current;if(!E)return;
    const data=buildSkyStars(settings.skyStars,IRL.skyR,settings.starGain);
    E.stars.geometry.setAttribute("position",new THREE.BufferAttribute(data.pos,3));
    E.stars.geometry.setAttribute("color",new THREE.BufferAttribute(data.col,3));
    E.stars.geometry.computeBoundingSphere();
    E.stars.material.size=settings.starSize;E.stars.material.needsUpdate=true;
    E.emitters=buildFarEmitters(settings.emitters,IRL.emitterR);
    E.photonsBg=Array.from({length:settings.bgPhotons},()=>{const p=makePhoton("bg");resetPhotonFromEmitter(p,E.emitters[(Math.random()*E.emitters.length)|0],params);return p;});
    E.photonsDisk=Array.from({length:settings.diskPhotons},()=>{const p=makePhoton("disk");resetDiskPhoton(p,params);return p;});
    E.photonsLeak=Array.from({length:settings.leakPhotons},()=>{const p=makePhoton("leak");resetLeakPhoton(p,params);return p;});
  },[settings.skyStars,settings.starGain,settings.starSize,settings.emitters,settings.bgPhotons,settings.diskPhotons,settings.leakPhotons,params]);
  const slider=(name,label,min,max,step,digits)=> <Slider key={name} {...{name,label,min,max,step,digits,settings,change}}/>;
  const toggle=(name,label)=><Toggle {...{name,label,settings,change}}/>;
  return <div style={{position:"relative",width:"100%",height:"100%",background:"black",overflow:"hidden"}}>
    <div ref={mountRef} style={{width:"100%",height:"100%"}}/>
    {error&&<div role="alert" style={{position:"absolute",top:12,left:12,right:12,color:"white",padding:12,background:"#431d1d"}}>{error}</div>}
    {uiCollapsed?<button style={{...BTN,position:"absolute",bottom:12,left:12,background:"rgba(0,0,0,0.75)"}} onClick={()=>setUiCollapsed(false)}>Controls</button>:
      <div style={PANEL}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:6,flexWrap:"wrap",marginBottom:10}}>
          <strong>URRT 3D controls</strong>
          <div style={{display:"flex",gap:6}}>
            <button style={BTN} onClick={()=>setPaused(p=>!p)}>{paused?"Resume":"Pause"}</button>
            <button style={BTN} onClick={recenterCamera}>Recenter</button>
            <button style={BTN} onClick={()=>setUiCollapsed(true)}>Hide</button>
          </div>
        </div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:10}}>
          <select aria-label="Observer mode" value={settings.observerMode} onChange={e=>change("observerMode",e.target.value)} style={{...BTN,background:"#20232b"}}>
            {["None","Weak","Strong","Beam"].map(m=><option key={m}>{m}</option>)}
          </select>
          <label style={{display:"flex",alignItems:"center",gap:6}}>Observer
            <input type="range" min={0} max={1} step={0.01} value={settings.observerStrength} onChange={e=>change("observerStrength",Number(e.target.value))}/>
            <span>{effectiveObserver.toFixed(2)}</span></label>
          <button style={BTN} onClick={()=>setSettings(IRL)}>IRL defaults</button>
          <button style={BTN} onClick={()=>change("mode",settings.mode==="photon"?"wave":"photon")}>Mode: {settings.mode==="photon"?"Observed":"Unobserved"}</button>
          <button style={BTN} onClick={()=>change("photonsOn",!settings.photonsOn)}>Photons: {settings.photonsOn?"On":"Off"}</button>
          <button style={BTN} onClick={()=>change("waveWarpOn",!settings.waveWarpOn)}>Wave warp: {settings.waveWarpOn?"On":"Off"}</button>
        </div>
        <div style={{opacity:0.74,marginBottom:10,lineHeight:1.35}}>
          Rotate with mouse, zoom with wheel. Wave mode is continuous Delta-phi field warping. Observer blends wave to particle. Pause freezes physics only.
          <div style={{marginTop:5}}>v7.3 · The Quill &amp; Sky · Speculative illustration; not a calibrated physical model.</div>
        </div>
        {slider("mass","Mass (C_D)",0.15,2.6,0.01,2)}
        {slider("spin","Spin (shear)",0,1.6,0.01,2)}
        {slider("horizon","Horizon radius",0.55,2.25,0.01,2)}
        <Group title="Wave lens (unobserved)" open>
          {slider("warpStrength","Warp strength",0,3,0.01,2)}
          {slider("warpSwirl","Warp swirl",0,2,0.01,2)}
        </Group>
        <Group title="Photon sim (observed)" open>
          {slider("photonThickness","Photon thickness",0.25,4,0.05,2)}
          <div style={{height:8}}/>
          {slider("bgPhotons","BG photons",200,15600,100,0)}
          {slider("scatter","Scatter",0.02,0.55,0.01,2)}
          {slider("c","Light speed (c)",0.01,0.18,0.001,3)}
          {toggle("diskOn","Simulated disk photons")}
          {slider("diskPhotons","Disk photons",0,7200,100,0)}
          {slider("diskIntensity","Disk intensity",0,1.4,0.01,2)}
          {slider("diskInflow","Disk inflow",0,0.8,0.01,2)}
          {slider("diskThickness","Disk thickness",0,0.22,0.005,3)}
          {toggle("leakOn","Simulated leak photons")}
          {slider("leakPhotons","Leak photons",0,4800,100,0)}
          {slider("leakIntensity","Leak intensity",0,1.4,0.01,2)}
        </Group>
        <Group title="Photon sphere resonance">
          {toggle("photonSphereOn","Enable resonance band")}
          {slider("photonSphere","Photon sphere",1.08,2.50,0.01,2)}
          {slider("psWidth","Band width",0.10,0.55,0.01,2)}
          {slider("stickiness","Stickiness",0,1.2,0.01,2)}
        </Group>
        <Group title="Advanced Delta-phi profile">
          {slider("k1","k1",0,0.06,0.0005,4)}
          {slider("k2","k2",0,0.90,0.005,3)}
          {slider("s1","s1",0,0.08,0.0005,4)}
        </Group>
        <Group title="Environment">
          {slider("skyStars","Sky stars",800,12000,200,0)}
          {slider("starGain","Star brightness",0.2,12,0.1,1)}
          {slider("starSize","Star size",0.03,0.22,0.005,3)}
          {slider("emitters","Emitters",40,700,10,0)}
        </Group>
      </div>}
  </div>;
}
createRoot(document.getElementById("root")).render(<UrrtBlackHoleLensingSim3D/>);
