// The 3D house. Units are feet: x = right on the plan, y = toward the front, z = up.
// The model itself is not in this file: it arrives inside the house file, in M.
'use strict';
const cv=document.getElementById('c'),CUT=3.6,LIFT=19,gl=cv.getContext('webgl2',{antialias:true});
const st={v:'F',furn:true,full:false};
const cam={az:-.45,el:.95,d:60,t:[20,15.3,0]};
let M=null,place=()=>{},tap=()=>{};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
const lift=f=>st.v==='A'&&f==='F'?LIFT:0;
let boxes=[],prisms=[],nS=0,nG=0;
const mk=(v,f)=>{const p=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(([t,s])=>{const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;'+s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));gl.attachShader(p,o)});['p','n','k'].forEach((a,i)=>gl.bindAttribLocation(p,i,a));gl.linkProgram(p);return p};
const P=mk(`in vec3 p,n;in vec4 k;uniform mat4 m,s;out vec3 N,S,W;out vec4 K;void main(){N=n;K=k;W=p;vec4 q=s*vec4(p+n*.12,1.);S=q.xyz*.5+.5;gl_Position=m*vec4(p,1.);}`,
`in vec3 N,S,W;in vec4 K;uniform highp sampler2DShadow sh;uniform vec3 L;out vec4 o;void main(){float l=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)l+=texture(sh,vec3(S.xy+vec2(i,j)/2048.,S.z-.0015));l/=9.;vec3 n=N;float d=max(dot(n,L),0.)*l;vec3 c=K.rgb*(vec3(.50,.48,.46)+.12*N.z*vec3(1.)+d*vec3(.62,.56,.47)+.05*N.x);o=vec4(c,K.a);}`);
const Q=mk(`in vec3 p,n;in vec4 k;uniform mat4 s;void main(){gl_Position=s*vec4(p,1.);}`,`void main(){}`);
const U=(p,n)=>gl.getUniformLocation(p,n);
const vao=gl.createVertexArray(),vb=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);
[[0,3,0],[1,3,12],[2,4,24]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,o)});
const tx=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tx);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,2048,2048);
[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(a=>gl.texParameteri(gl.TEXTURE_2D,...a));
const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tx,0);gl.drawBuffers([gl.NONE]);
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)for(let i=0;i<4;i++)o[c*4+r]+=a[i*4+r]*b[c*4+i];return o};
const nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// The plan's y runs down the page, so world space is mirrored; view() flips x to undo that.
const view=(e,r,u,b)=>new Float32Array([r[0],u[0],b[0],0,r[1],u[1],b[1],0,r[2],u[2],b[2],0,-dot(r,e),-dot(u,e),-dot(b,e),1]);
const basis=()=>{const ce=Math.cos(cam.el),se=Math.sin(cam.el),sa=Math.sin(cam.az),ca=Math.cos(cam.az);const b=[sa*ce,ca*ce,se],r=[ca,-sa,0],u=[-sa*se,-ca*se,ce];return{b,r,u,e:cam.t.map((v,i)=>v+b[i]*cam.d)}};
// Detailed parts come as packed triangles: M.mesh = {f: floor, u: feet per step, p: corners, c: colour numbers, pal: colours}
let meshOf=null,mesh=null;
const unpack=()=>{if(meshOf===M)return;meshOf=M;mesh=null;const m=M.mesh;if(!m)return;const raw=t=>{const b=atob(t),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer},p=new Int16Array(raw(m.p)),c=new Uint16Array(raw(m.c)),pal=m.pal.map(rgb),n=Math.min(c.length,p.length/9|0),o=new Float32Array(n*30);
  for(let i=0;i<n;i++){const v=[0,1,2].map(k=>[0,1,2].map(q=>p[i*9+k*3+q]*m.u)),k=pal[c[i]]||[.6,.6,.6],x=crs(v[1].map((q,j)=>q-v[0][j]),v[2].map((q,j)=>q-v[0][j])),l=Math.hypot(...x)||1;for(let t=0;t<3;t++)o.set([...v[t],x[0]/l,x[1]/l,x[2]/l,...k,1],i*30+t*10)}
  mesh={f:m.f,a:o}};
const seen=()=>mesh&&st.furn&&(st.v==='A'||st.v===mesh.f);
let VP,F=1.9,W=1,H=1;
const build=()=>{
  const S=[],G=[];boxes=[];prisms=[];unpack();
  for(const o of M.objs){
    if(o.k==='furn'&&!st.furn)continue;
    if(st.v!=='A'&&o.f!==st.v)continue;
    const z0=o.f==='F'?0:-7.8,cut=st.full?1e9:z0+CUT,dz=lift(o.f),c=rgb(o.c),cap=o.k==='wall'&&!st.full?rgb('#2a2623'):c;
    for(let b of o.b){
      let[x,y,z,X,Y,Zt]=b;if(['wall','frame','glass','door','upper'].includes(o.k)){if(z>=cut-.01)continue;Zt=Math.min(Zt,cut)}
      z+=dz;Zt+=dz;boxes.push([x,y,z,X,Y,Zt]);
      const t=o.k==='glass'?G:S,a=o.k==='glass'?.4:1;
      const f=(n,q,k)=>{for(const i of[0,1,2,0,2,3])t.push(...q[i],...n,...k,a)};
      f([0,0,1],[[x,y,Zt],[X,y,Zt],[X,Y,Zt],[x,Y,Zt]],cap);f([0,0,-1],[[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]],c);
      f([1,0,0],[[X,y,z],[X,Y,z],[X,Y,Zt],[X,y,Zt]],c);f([-1,0,0],[[x,y,z],[x,Y,z],[x,Y,Zt],[x,y,Zt]],c);
      f([0,1,0],[[x,Y,z],[X,Y,z],[X,Y,Zt],[x,Y,Zt]],c);f([0,-1,0],[[x,y,z],[X,y,z],[X,y,Zt],[x,y,Zt]],c)}
    // Prisms: [corner points, z0, z1], for the angled bay window
    for(let[q,z,Zt]of o.p||[]){if(z>=cut-.01)continue;Zt=Math.min(Zt,cut)+dz;z+=dz;const t=o.k==='glass'?G:S,a=o.k==='glass'?.4:1,put=(n,v)=>{for(let i=1;i<v.length-1;i++)for(const w of[v[0],v[i],v[i+1]])t.push(...w,...n,...c,a)};
      const mx=q.reduce((s,p)=>s+p[0],0)/q.length,my=q.reduce((s,p)=>s+p[1],0)/q.length,pl=[];
      put([0,0,1],q.map(p=>[...p,Zt]));put([0,0,-1],q.map(p=>[...p,z]));
      q.forEach((p,i)=>{const r=q[(i+1)%q.length];let n=[r[1]-p[1],p[0]-r[0],0];const l=Math.hypot(...n)*((n[0]*(p[0]-mx)+n[1]*(p[1]-my))<0?-1:1);n=n.map(v=>v/l);pl.push([n[0],n[1],n[0]*p[0]+n[1]*p[1]]);put(n,[[...p,z],[...r,z],[...r,Zt],[...p,Zt]])});
      prisms.push([pl,z,Zt])}}
  const D=seen()?mesh.a:new Float32Array(0),A=new Float32Array(S.length+D.length+G.length);A.set(S);A.set(D,S.length);A.set(G,S.length+D.length);nS=(S.length+D.length)/10;nG=G.length/10;gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,A,gl.STATIC_DRAW);shade();fit()};
const Ld=nrm([-.5,.42,.9]);let SM;
const shade=()=>{const r=nrm(crs([0,0,1],Ld)),u=crs(Ld,r),c=[20,15.3,st.v==='B'?-6:st.v==='A'?4:2],R=36,v=view(c,r,u,Ld),o=new Float32Array([1/R,0,0,0,0,1/R,0,0,0,0,-1/R,0,0,0,0,1]);SM=mul(o,v);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.useProgram(Q);gl.uniformMatrix4fv(U(Q,'s'),false,SM);gl.drawArrays(gl.TRIANGLES,0,nS);gl.bindFramebuffer(gl.FRAMEBUFFER,null)};
const proj=p=>{const v=[0,1,2,3].map(r=>VP[r]*p[0]+VP[4+r]*p[1]+VP[8+r]*p[2]+VP[12+r]);return[(v[0]/v[3]+1)*W/2,(1-v[1]/v[3])*H/2,v[3]]};
const mat=()=>{const{b,r,u,e}=basis(),n=1,f=400,sy=0;const p=new Float32Array([F*Math.min(1,H/W)*1,0,0,0,0,F*Math.min(1,W/H),0,0,0,-sy,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);if(W<H){p[0]=F;p[5]=F*W/H}else{p[0]=F*H/W;p[5]=F}VP=mul(p,view(e,r,u,b))};
let farD=90;
const fit=()=>{cam.t=[20,15.3,st.v==='B'?-7:st.v==='A'?3:0];W=cv.clientWidth;H=cv.clientHeight;if(!W||!H)return;const hd=10,lo=H-8;
  for(cam.d=30;cam.d<220;cam.d+=1.5){mat();let ok=true;for(const x of[0,40.3])for(const y of[0,30.7])for(const z of st.v==='F'?[-1,3.6]:st.v==='B'?[-8.4,-4]:[-8.4,LIFT+4]){const q=proj([x,y,z]);if(q[0]<8||q[0]>W-8||q[1]<hd||q[1]>lo)ok=false}if(ok)break}farD=Math.min(220,cam.d*1.35);draw()};
let req=0;const draw=()=>{if(!req)req=requestAnimationFrame(paint)};
const paint=()=>{req=0;W=cv.clientWidth;H=cv.clientHeight;if(!W||!H||!M)return;const dp=Math.min(devicePixelRatio||1,2),w=Math.round(W*dp),h=Math.round(H*dp);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
  mat();gl.viewport(0,0,w,h);gl.clearColor(11/255,11/255,10/255,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(P);gl.uniformMatrix4fv(U(P,'m'),false,VP);gl.uniformMatrix4fv(U(P,'s'),false,SM);gl.uniform3fv(U(P,'L'),Ld);
  gl.disable(gl.BLEND);gl.drawArrays(gl.TRIANGLES,0,nS);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,nS,nG);gl.depthMask(true);
  place()};
const ray=(px,py)=>{const{b,r,u,e}=basis();mat();const A=VP,nx=px/W*2-1,ny=1-py/H*2;const p0=W<H?F:F*H/W,p5=W<H?F*W/H:F,sy=0;const vx=nx/p0,vy=(ny-sy)/p5;return[e,nrm([0,1,2].map(i=>r[i]*vx+u[i]*vy-b[i]))]};
const hit=(px,py,fine)=>{const[o,d]=ray(px,py);let best=1e9;for(const b of boxes){let a=-1e9,z=1e9;for(let i=0;i<3;i++){const t1=(b[i]-o[i])/d[i],t2=(b[i+3]-o[i])/d[i];a=Math.max(a,Math.min(t1,t2));z=Math.min(z,Math.max(t1,t2))}if(a<=z&&a>0&&a<best)best=a}for(const[pl,z0,z1]of prisms){let a=-1e9,z=1e9;for(const[A,B,C]of pl){const k=A*d[0]+B*d[1],g=C-A*o[0]-B*o[1];if(Math.abs(k)<1e-9){if(g<0)a=1e9}else if(k<0)a=Math.max(a,g/k);else z=Math.min(z,g/k)}const t1=(z0-o[2])/d[2],t2=(z1-o[2])/d[2];a=Math.max(a,Math.min(t1,t2));z=Math.min(z,Math.max(t1,t2));if(a<=z&&a>0&&a<best)best=a}if(fine&&seen()){const a=mesh.a;for(let i=0;i<a.length;i+=30){const x=a[i],y=a[i+1],z=a[i+2],e1=[a[i+10]-x,a[i+11]-y,a[i+12]-z],e2=[a[i+20]-x,a[i+21]-y,a[i+22]-z],h=crs(d,e2),k=dot(e1,h);if(Math.abs(k)<1e-9)continue;const s=[o[0]-x,o[1]-y,o[2]-z],u=dot(s,h)/k;if(u<0||u>1)continue;const q=crs(s,e1),v=dot(d,q)/k;if(v<0||u+v>1)continue;const t=dot(e2,q)/k;if(t>0&&t<best)best=t}}return best<1e9?o.map((v,i)=>v+d[i]*best):null};
const pt=new Map();let moved=0,pinch=null;
const pan=(dx,dy)=>{const s=cam.d/(F*Math.min(W,H)/2),sa=Math.sin(cam.az),ca=Math.cos(cam.az),k=Math.max(.35,Math.sin(cam.el));cam.t[0]+=(-dx*ca-dy/k*sa)*s;cam.t[1]+=(dx*sa-dy/k*ca)*s;cam.t[0]=Math.max(-5,Math.min(45,cam.t[0]));cam.t[1]=Math.max(-5,Math.min(36,cam.t[1]))};
const turn=(a,e)=>{cam.az+=a;cam.el=Math.max(.12,Math.min(1.5707,cam.el+e));};
const zoom=k=>cam.d=Math.max(10,Math.min(220,cam.d*k));
// The slider's far end is a bit past the whole house, set each time the view is fitted
const zoomTo=v=>{cam.d=10*Math.pow(farD/10,1-Math.max(0,Math.min(1,v)))},zoomAt=()=>Math.max(0,Math.min(1,1-Math.log(cam.d/10)/Math.log(farD/10)));
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,[e.clientX,e.clientY]);if(pt.size===1)moved=0;else moved=99;pinch=null});
cv.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];pt.set(e.pointerId,[e.clientX,e.clientY]);
  if(pt.size===1){moved+=Math.abs(dx)+Math.abs(dy);if(moved>6){if(e.shiftKey||e.buttons===2)pan(dx,dy);else turn(-dx*.008,dy*.008)}}
  else{const[a,b]=[...pt.values()],n=[Math.hypot(a[0]-b[0],a[1]-b[1]),(a[0]+b[0])/2,(a[1]+b[1])/2];if(pinch){zoom(pinch[0]/n[0]);pan(n[1]-pinch[1],n[2]-pinch[2])}pinch=n}draw()});
const up=e=>{if(pt.delete(e.pointerId)&&e.type==='pointerup'&&!pt.size&&moved<=6){const b=cv.getBoundingClientRect();tap(e.clientX-b.left,e.clientY-b.top)};pinch=null};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.0012));draw()},{passive:false});
cv.addEventListener('keydown',e=>{const k={ArrowLeft:()=>turn(.12,0),ArrowRight:()=>turn(-.12,0),ArrowUp:()=>turn(0,.1),ArrowDown:()=>turn(0,-.1),'+':()=>zoom(.9),'=':()=>zoom(.9),'-':()=>zoom(1.1)}[e.key];if(k){e.preventDefault();k();draw()}});


let seenW=0,seenH=0;new ResizeObserver(()=>{if(!M||!cv.clientWidth)return;if(cv.clientWidth!==seenW||cv.clientHeight!==seenH){seenW=cv.clientWidth;seenH=cv.clientHeight;if(st.near==null)fit();else draw()}}).observe(cv);
cv.addEventListener('webglcontextlost',e=>e.preventDefault());
