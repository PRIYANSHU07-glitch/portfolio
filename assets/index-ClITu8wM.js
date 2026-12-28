(function(){const s=document.createElement("link").relList;if(s&&s.supports&&s.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))c(r);new MutationObserver(r=>{for(const e of r)if(e.type==="childList")for(const x of e.addedNodes)x.tagName==="LINK"&&x.rel==="modulepreload"&&c(x)}).observe(document,{childList:!0,subtree:!0});function B(r){const e={};return r.integrity&&(e.integrity=r.integrity),r.referrerPolicy&&(e.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?e.credentials="include":r.crossOrigin==="anonymous"?e.credentials="omit":e.credentials="same-origin",e}function c(r){if(r.ep)return;r.ep=!0;const e=B(r);fetch(r.href,e)}})();const Ae=matchMedia("(hover:none)").matches||navigator.deviceMemory<=2,Ue=matchMedia("(hover:none)").matches,ye=matchMedia("(prefers-reduced-motion: reduce)").matches,Xe=n=>Array.from(document.querySelectorAll(n));function Ye(n,s){return Object.assign(document.createElement("canvas"),{width:n,height:s})}const Ve=`#version 300 es
precision highp float;
layout(location = 0) in vec2 aGrid;
layout(location = 1) in vec4 aData;
layout(location = 2) in vec2 aOffset;
uniform vec2 uRes; uniform vec2 uOut; uniform float uBleed; uniform float uFocal;
out vec2 vUv; out vec3 vNormal; out float vFold; out vec2 vLocal;
void main () {
  vUv = aGrid;
  float z = aData.x;
  vec2 nxy = aData.yz;
  vNormal = vec3(nxy, sqrt(max(1.0 - dot(nxy, nxy), 0.04)));
  vFold = aData.w;
  vLocal = aGrid * uRes;
  vec2 px = vLocal + aOffset + vec2(uBleed);
  vec2 ndc = (px / uOut) * 2.0 - 1.0;
  ndc.y = -ndc.y;
  float w = (uFocal - z) / uFocal;
  gl_Position = vec4(ndc, -z / uFocal, w);
}`,Oe=`
float fabricDist (vec2 p, vec2 size, float radius) {
  vec2 half_ = size * 0.5;
  float r = min(radius, min(half_.x, half_.y));
  vec2 q = abs(p - half_) - (half_ - vec2(r));
  return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0) - r;
}`,$e=`#version 300 es
precision highp float;
in vec2 vUv; in vec3 vNormal; in float vFold; in vec2 vLocal;
out vec4 outColor;
uniform sampler2D uContent; uniform float uMaxX; uniform float uLight;
uniform float uSheen; uniform vec3 uBacking; uniform vec2 uRes;
uniform float uRadius; uniform float uDark; uniform float uEdge;
${Oe}
void main () {
  vec2 uv = clamp(vUv, vec2(0.001), vec2(uMaxX - 0.001, 0.999));
  vec4 tex = texture(uContent, uv);
  vec3 fabric = mix(uBacking, tex.rgb, tex.a);
  vec3 n = normalize(vNormal);
  vec3 lightDir = normalize(vec3(-0.3, 0.42, 0.86));
  float diffFlat = 0.58 + 0.42 * lightDir.z;
  float diff = 0.58 + 0.42 * dot(n, lightDir);
  float shade = mix(1.0, (diff / diffFlat) * vFold, uLight);
  vec3 lit = fabric * shade;
  vec3 halfway = normalize(lightDir + vec3(0.0, 0.0, 1.0));
  float specFlat = pow(halfway.z, 34.0);
  float spec = max(pow(max(dot(n, halfway), 0.0), 34.0) - specFlat, 0.0) / (1.0 - specFlat);
  lit += uSheen * spec * mix(vec3(1.0), fabric, 0.35);
  float broadFlat = pow(halfway.z, 6.0);
  float broad = max(pow(max(dot(n, halfway), 0.0), 6.0) - broadFlat, 0.0) / (1.0 - broadFlat);
  lit += uDark * uLight * 0.3 * broad * vec3(1.0);
  float d = fabricDist(vLocal, uRes, uRadius);
  float hemT = smoothstep(0.0, 6.0, -d);
  lit *= mix(1.0, mix(0.93, 1.0, hemT), uLight * (1.0 - uDark));
  lit += vec3(uDark * uLight * 0.08 * (1.0 - hemT));
  /* The card's outline, drawn here rather than as a rule on the box: off the
     same distance field that cuts the fabric out, so it rides every fold,
     takes the perspective with it and rounds itself on the corners. A CSS
     outline can only ever trace the flat rectangle the cloth has left. */
  /* A hairline: the band is under a pixel wide and pulled tight against the
     cut, so it reads as an edge on the fabric rather than a drawn stroke. */
  float rim = smoothstep(1.05, 0.2, abs(d + 0.7));
  lit += rim * uEdge * vec3(0.874, 0.906, 0.878);

  float alpha = clamp(0.5 - d, 0.0, 1.0);
  outColor = vec4(clamp(lit, 0.0, 1.0), 1.0) * alpha;
}`,je=`#version 300 es
precision highp float;
layout(location = 0) in vec2 aGrid;
layout(location = 1) in vec4 aData;
layout(location = 2) in vec2 aOffset;
uniform vec2 uRes; uniform vec2 uOut; uniform float uBleed;
out vec2 vLocal; out float vLift;
void main () {
  float z = aData.x;
  vLift = z;
  vLocal = aGrid * uRes;
  vec2 px = vLocal + aOffset + vec2(uBleed) + vec2(10.0, 14.0) + vec2(0.3, 0.42) * z;
  vec2 ndc = (px / uOut) * 2.0 - 1.0;
  ndc.y = -ndc.y;
  gl_Position = vec4(ndc, 0.0, 1.0);
}`,Ke=`#version 300 es
precision highp float;
in vec2 vLocal; in float vLift;
out vec4 outColor;
uniform float uShadow; uniform vec2 uRes; uniform float uRadius; uniform float uDark;
${Oe}
void main () {
  float d = fabricDist(vLocal, uRes, uRadius);
  float a = uShadow * smoothstep(0.0, 30.0, -d);
  a *= mix(1.0, 0.55, clamp(vLift / 50.0, 0.0, 1.0));
  a *= mix(1.0, 0.55, uDark);
  outColor = vec4(vec3(uDark) * a, a);
}`,u=Ae?48:96,a=u+1,se=1/120,le=30,Je=.55,Qe=5,K=48,Ze={pin:"top",wind:3,speed:.5,amplitude:30,drape:40,brush:2.05,brushSize:150,damping:1,light:.5,sheen:.1,shadow:.25,cornerRadius:20,backing:"auto",perspective:1200};function et(n,s,B){const c=Object.assign({},Ze,B||{}),r=n.parentElement||n;n.style.top=n.style.left=-K+"px",n.style.width="calc(100% + "+K*2+"px)",n.style.height="calc(100% + "+K*2+"px)";const e=n.getContext("webgl2",{alpha:!0,depth:!1,stencil:!1,antialias:!0,premultipliedAlpha:!0});if(!e||e.isContextLost())return null;const x=(t,o)=>{const i=e.createShader(t);return e.shaderSource(i,o),e.compileShader(i),e.getShaderParameter(i,e.COMPILE_STATUS)||console.error("Cloth:",e.getShaderInfoLog(i)),i},w=(t,o)=>{const i=e.createProgram(),d=x(e.VERTEX_SHADER,t),h=x(e.FRAGMENT_SHADER,o);e.attachShader(i,d),e.attachShader(i,h),e.linkProgram(i);const y={},R=e.getProgramParameter(i,e.ACTIVE_UNIFORMS);for(let m=0;m<R;m++){const v=e.getActiveUniform(i,m);y[v.name]=e.getUniformLocation(i,v.name)}return{program:i,vert:d,frag:h,uniforms:y}},f=w(Ve,$e),g=w(je,Ke),L=new Float32Array(a*a*2);for(let t=0;t<a;t++)for(let o=0;o<a;o++){const i=(t*a+o)*2;L[i]=o/u,L[i+1]=t/u}const E=new Uint32Array(u*u*6);let A=0;for(let t=0;t<u;t++)for(let o=0;o<u;o++){const i=t*a+o,d=i+1,h=i+a,y=h+1;E[A++]=i,E[A++]=h,E[A++]=d,E[A++]=d,E[A++]=h,E[A++]=y}const I=e.createVertexArray();e.bindVertexArray(I);const N=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,N),e.bufferData(e.ARRAY_BUFFER,L,e.STATIC_DRAW),e.enableVertexAttribArray(0),e.vertexAttribPointer(0,2,e.FLOAT,!1,0,0);const J=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,J),e.bufferData(e.ARRAY_BUFFER,a*a*16,e.DYNAMIC_DRAW),e.enableVertexAttribArray(1),e.vertexAttribPointer(1,4,e.FLOAT,!1,0,0);const Re=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,Re),e.bufferData(e.ARRAY_BUFFER,a*a*8,e.DYNAMIC_DRAW),e.enableVertexAttribArray(2),e.vertexAttribPointer(2,2,e.FLOAT,!1,0,0);const Ne=e.createBuffer();e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,Ne),e.bufferData(e.ELEMENT_ARRAY_BUFFER,E,e.STATIC_DRAW),e.bindVertexArray(null);const fe=e.createTexture();e.bindTexture(e.TEXTURE_2D,fe),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,new Uint8Array([0,0,0,0]));let ue=!0;function de(){ue=!0,r.classList.remove("on-cloth");const t=s();!t||!t.width||(e.bindTexture(e.TEXTURE_2D,fe),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.texImage2D(e.TEXTURE_2D,0,e.RGBA,e.RGBA,e.UNSIGNED_BYTE,t))}function he(){const t=Math.min(devicePixelRatio||1,Ae?1.25:2),o=Math.max(1,Math.round(n.clientWidth*t)),i=Math.max(1,Math.round(n.clientHeight*t));(n.width!==o||n.height!==i)&&(n.width=o,n.height=i)}let P=new Float32Array(a*a),V=new Float32Array(a*a),Q=new Float32Array(a*a);const $=new Float32Array(a*a*4),Z=new Float32Array(a*a*2),_=new Float32Array(a*a),be=new Float32Array(a),Me=new Float32Array(a),me=new Float32Array(a);for(let t=0;t<a;t++)me[t]=Math.pow(t/u,1.3);let ve=Math.random()*60,ee=.5,we=1,pe=.048,te=.048;const W={x:-1e5,y:-1e5,inside:!1},p={x:-1e5,y:-1e5,vx:0,vy:0,s:0},Fe=(t,o)=>c.pin==="top"?o:c.pin==="bottom"?u-o:c.pin==="left"?t:u-t,Pe=(t,o)=>c.pin==="top"||c.pin==="bottom"?t:o;function ke(t){ve+=t*Math.max(c.speed,0);const o=ve,i=Qe*Math.max(c.wind,0)*ee,d=Math.PI*2/(u/1.5),h=Math.PI*2/(u/3.8),y=Math.PI*2/(u/2.2),R=le*d,m=le*h,v=1.8*Math.sin(.23*o);for(let l=0;l<a;l++)be[l]=Math.sin(d*l-R*o+v)+.45*Math.sin(h*l+m*o*.8+3);for(let l=0;l<a;l++)Me[l]=(.7+.3*Math.sin(y*l-1.7*o))*me[l];const F=le*le,b=t*t,T=Math.exp(-Math.min(Math.max(c.damping,.05),8)*t);for(let l=0;l<a;l++){const k=Math.max(l-1,0)*a,D=Math.min(l+1,u)*a,z=l*a;for(let S=0;S<a;S++){const C=z+S,G=P[C],U=P[z+Math.max(S-1,0)]+P[z+Math.min(S+1,u)]+P[k+S]+P[D+S]-4*G,O=i*be[Pe(S,l)]*Me[Fe(S,l)],ce=2*G-V[C]+b*(F*U-Je*G+O);let q=G+(ce-G)*T;q>3.5?q=3.5:q<-3.5&&(q=-3.5),Q[C]=q}}for(let l=0;l<a;l++){let k=l,D=0;c.pin==="bottom"?D=u:c.pin==="left"?(k=0,D=l):c.pin==="right"&&(k=u,D=l),Q[D*a+k]=0}const M=V;V=P,P=Q,Q=M}function ze(t,o,i){if(c.brush<=0||p.s<.01)return;const d=o/u,h=i/u,y=Math.max(c.brushSize,12)/d,R=Math.max(c.brushSize,12)/h,m=p.x/d,v=p.y/h,F=Math.max(Math.ceil(m-2.5*y),0),b=Math.min(Math.floor(m+2.5*y),u),T=Math.max(Math.ceil(v-2.5*R),0),M=Math.min(Math.floor(v+2.5*R),u),l=1.1*Math.min(c.brush,3)*p.s,k=Math.min(t*4,1);for(let D=T;D<=M;D++){const z=(D-v)/R,S=D*a;for(let C=F;C<=b;C++){const G=(C-m)/y,U=Math.exp(-(G*G+z*z));if(U<.02)continue;const O=S+C,ce=k*U,q=l*U;P[O]+=(q-P[O])*ce,V[O]+=(q-V[O])*ce}}}function ne(t,o,i,d,h){const y=i*i;for(let R=0;R<a;R++){const m=R*o;Z[(m+d*t)*2+h]=0;let v=0;for(let F=d+1;F<a;F++){const b=m+F*t,T=_[b]-_[b-t];v+=i-Math.sqrt(Math.max(y-T*T,0)),Z[b*2+h]=-v}v=0;for(let F=d-1;F>=0;F--){const b=m+F*t,T=_[b]-_[b+t];v+=i-Math.sqrt(Math.max(y-T*T,0)),Z[b*2+h]=v}}}function Te(t,o){const i=Math.max(c.amplitude,0),d=c.drape*(.3+.7*ee),h=t/u,y=o/u;let R=0;for(let v=0;v<a;v++){const F=v*a;for(let b=0;b<a;b++){const T=F+b,M=P[T];Math.abs(M)>R&&(R=Math.abs(M)),_[T]=i*Math.tanh(M)+d*me[Fe(b,v)]}}we=R;for(let v=0;v<a;v++){const F=Math.max(v-1,0)*a,b=Math.min(v+1,u)*a,T=v*a;for(let M=0;M<a;M++){const l=T+M,k=T+Math.max(M-1,0),D=T+Math.min(M+1,u),z=(_[D]-_[k])/(2*h),S=(_[b+M]-_[F+M])/(2*y),C=1/Math.hypot(z,S,1);let U=1-(_[k]+_[D]+_[F+M]+_[b+M]-4*_[l])*.01;U<.86?U=.86:U>1.06&&(U=1.06);const O=l*4;$[O]=_[l],$[O+1]=-z*C,$[O+2]=-S*C,$[O+3]=U}}const m=u>>1;c.pin==="top"||c.pin==="bottom"?(ne(a,1,y,c.pin==="top"?0:u,1),ne(1,a,h,m,0)):(ne(1,a,h,c.pin==="left"?0:u,0),ne(a,1,y,m,1))}const X=c.backing==="auto"?[.02,.026,.035]:c.backing;function Ge(){const t=Math.max(r.clientWidth,1),o=Math.max(r.clientHeight,1),i=Math.max(n.clientWidth,1),d=Math.max(n.clientHeight,1),h=Math.min(Math.max(c.light,0),1),y=Math.max(c.cornerRadius,0),R=.299*X[0]+.587*X[1]+.114*X[2],m=Math.min(Math.max((.5-R)/.35,0),1);e.bindFramebuffer(e.FRAMEBUFFER,null),e.viewport(0,0,n.width,n.height),e.clearColor(0,0,0,0),e.clear(e.COLOR_BUFFER_BIT),e.enable(e.BLEND),e.blendFunc(e.ONE,e.ONE_MINUS_SRC_ALPHA),e.bindVertexArray(I),e.bindBuffer(e.ARRAY_BUFFER,J),e.bufferSubData(e.ARRAY_BUFFER,0,$),e.bindBuffer(e.ARRAY_BUFFER,Re),e.bufferSubData(e.ARRAY_BUFFER,0,Z),e.useProgram(g.program),e.uniform2f(g.uniforms.uRes,t,o),e.uniform2f(g.uniforms.uOut,i,d),e.uniform1f(g.uniforms.uBleed,K),e.uniform1f(g.uniforms.uShadow,Math.min(Math.max(c.shadow,0),1)),e.uniform1f(g.uniforms.uRadius,y),e.uniform1f(g.uniforms.uDark,m),e.drawElements(e.TRIANGLES,E.length,e.UNSIGNED_INT,0),e.useProgram(f.program),e.activeTexture(e.TEXTURE0),e.bindTexture(e.TEXTURE_2D,fe),e.uniform1i(f.uniforms.uContent,0),e.uniform2f(f.uniforms.uRes,t,o),e.uniform2f(f.uniforms.uOut,i,d),e.uniform1f(f.uniforms.uBleed,K),e.uniform1f(f.uniforms.uFocal,Math.max(c.perspective,200)),e.uniform1f(f.uniforms.uMaxX,1),e.uniform1f(f.uniforms.uLight,h),e.uniform1f(f.uniforms.uSheen,Math.max(c.sheen,0)),e.uniform1f(f.uniforms.uRadius,y),e.uniform1f(f.uniforms.uDark,m),e.uniform1f(f.uniforms.uEdge,pe),e.uniform3f(f.uniforms.uBacking,X[0],X[1],X[2]),e.drawElements(e.TRIANGLES,E.length,e.UNSIGNED_INT,0),e.bindVertexArray(null)}let ae=0,xe=performance.now(),re=0,j=!1,oe=!1,ge=!1;function Le(){ge=!0,cancelAnimationFrame(ae),r.classList.remove("on-cloth"),n.hidden=!0,De.disconnect(),Se.disconnect()}function We(){const t=new Uint8Array(n.width*4);if(e.readPixels(0,n.height>>1,n.width,1,e.RGBA,e.UNSIGNED_BYTE,t),e.isContextLost()||e.getError()!==e.NO_ERROR)return!1;let o=0;for(let i=0;i<t.length;i+=4)t[i+3]>200&&Math.max(t[i],t[i+1],t[i+2])>32&&o++;return o>n.width*.02}n.addEventListener("webglcontextlost",Le,{once:!0});function _e(t){if(ge)return;if(!oe){j=!1;return}const o=Math.min((t-xe)/1e3,1/20);xe=t;const i=Math.max(r.clientWidth,1),d=Math.max(r.clientHeight,1);if(!ye){const h=ve,y=Math.max(.55+.35*Math.sin(h*.31+1.3)+.25*Math.sin(h*.83)*(.5+.5*Math.sin(h*.17)),.15);ee+=(y-ee)*Math.min(o*2,1);const R=W.inside&&c.brush>0?1:0;p.s+=(R-p.s)*Math.min(o*(W.inside?8:2.5),1);const m=14;for(p.vx+=((W.x-p.x)*m*m-2*m*p.vx)*o,p.vy+=((W.y-p.y)*m*m-2*m*p.vy)*o,p.x+=p.vx*o,p.y+=p.vy*o,ze(o,i,d),pe+=(te-pe)*Math.min(o*5,1),re=Math.min(re+o,se*5);re>=se;)ke(se),re-=se}if(Te(i,d),Ge(),ue){if(!We())return Le();ue=!1,r.classList.add("on-cloth")}if(ye||c.wind<=.001&&we<.004&&p.s<.01){j=!1;return}ae=requestAnimationFrame(_e)}function H(){ge||j||!oe||(j=!0,xe=performance.now(),ae=requestAnimationFrame(_e))}const De=new ResizeObserver(()=>{he(),de(),H()});De.observe(n);const Se=new IntersectionObserver(t=>{oe=t[t.length-1]?t[t.length-1].isIntersecting:!1,oe&&H()});Se.observe(n);const Be=t=>{const o=r.getBoundingClientRect(),i=t.clientX-o.left,d=t.clientY-o.top;p.s<.01&&(p.x=i,p.y=d,p.vx=p.vy=0),W.x=i,W.y=d,W.inside=!0,H()},Ce=()=>{W.inside=!1};let Y=null,ie=!1;r.addEventListener("pointerdown",t=>{ie=!1,!(t.pointerType!=="touch"||!t.isPrimary)&&(Y={id:t.pointerId,x:t.clientX,y:t.clientY},Be(t),p.s=1,te=.185)},{passive:!0}),r.addEventListener("pointermove",t=>{if(t.pointerType==="touch"){if(Y?.id!==t.pointerId)return;Math.hypot(t.clientX-Y.x,t.clientY-Y.y)>9&&(ie=!0)}Be(t)},{passive:!0});function qe(t){Y?.id===t.pointerId&&(Y=null,te=.048,Ce())}for(const t of["pointerup","pointercancel","lostpointercapture"])r.addEventListener(t,qe,{passive:!0});r.addEventListener("click",t=>{ie&&t.detail&&t.preventDefault(),ie=!1}),r.addEventListener("pointerleave",Ce,{passive:!0});const He=()=>{document.hidden?(j=!1,cancelAnimationFrame(ae)):H()};return document.addEventListener("visibilitychange",He),he(),de(),Te(Math.max(r.clientWidth,1),Math.max(r.clientHeight,1)),{refresh(){he(),de(),H()},wake:H,setEdge(t){te=t,H()}}}function tt(n,s,B,c){const r=Ye(Math.max(1,s),Math.max(1,B)),e=r.getContext("2d"),x=(0,Math.min)(r.width/n.naturalWidth,r.height/n.naturalHeight),w=n.naturalWidth*x,f=n.naturalHeight*x;return e.fillStyle="#050817",e.fillRect(0,0,r.width,r.height),e.drawImage(n,(r.width-w)/2,(r.height-f)/2,w,f),r}function nt(){Xe(".cards .card-fr").forEach(n=>{let s=n.querySelector("img");if(!s)return;const B=()=>{if(!s.naturalWidth)return;const c=Math.min(devicePixelRatio||1,Ae?1.25:2);let r=null,e=0,x=0;const w=()=>{const E=Math.round(n.clientWidth*c),A=Math.round(n.clientHeight*c);return(!r||E!==e||A!==x)&&(r=tt(s,E,A),e=E,x=A),r},f=document.createElement("canvas");f.className="cloth-out",f.setAttribute("aria-hidden","true"),n.appendChild(f);const g=et(f,w,{wind:3,speed:.5,amplitude:30,drape:40,brush:Ue?2.8:2.05,brushSize:Ue?85:150,damping:1,light:.35,sheen:n.closest(".folio")?.015:.1,shadow:.25,cornerRadius:20,perspective:1200,pin:"top"});if(!g){f.remove();return}n.addEventListener("sheet",()=>{s=n.querySelector("img:not([hidden])"),r=null,g.refresh()});const L=n.closest(".card")||n;L.addEventListener("pointerenter",()=>g.setEdge(.185),{passive:!0}),L.addEventListener("pointerleave",()=>g.setEdge(.048),{passive:!0})};s.complete?B():s.addEventListener("load",B,{once:!0})})}ye||nt();const Ee=matchMedia("(prefers-reduced-motion: reduce)").matches;for(const n of document.querySelectorAll(".folio")){let L=function(){clearTimeout(w),e.textContent=g?"Play":"Pause",f&&!g&&!document.hidden&&(w=setTimeout(E,3e3))},E=function(){const A=B[x],I=B[1-x];if(!I.naturalWidth){L();return}if(s.querySelector(".fold")?.remove(),!Ee){const N=document.createElement("div");N.className="fold",N.style.backgroundImage='url("'+A.src+'")',s.append(N),N.onanimationend=J=>{J.animationName==="peel"&&N.remove()}}A.hidden=!0,I.hidden=!1,x=1-x,s.href=I.src,n.querySelector("span").textContent="0"+(x+1)+" / 02",s.dispatchEvent(new Event("sheet")),L()};var ot=L,it=E;const s=n.querySelector(".card-fr"),B=Array.from(s.querySelectorAll("img")),[c,r,e]=n.querySelectorAll("button");let x=0,w,f=!1,g=Ee;c.onclick=r.onclick=()=>{g=!0,E()},e.onclick=()=>{g=!g,L()},document.addEventListener("visibilitychange",L),new IntersectionObserver(([A])=>{f=A.intersectionRatio>=.5,L()},{threshold:.5}).observe(s)}const at=document.querySelectorAll(".directory a"),rt=Array.from(document.querySelectorAll("section"));function Ie(){const n=rt.filter(s=>s.getBoundingClientRect().top<innerHeight*.5).pop()?.id||"top";at.forEach(s=>s.hash==="#"+n?s.setAttribute("aria-current","location"):s.removeAttribute("aria-current"))}addEventListener("scroll",Ie,{passive:!0});Ie();if(!Ee){let x=function(w){if(e=requestAnimationFrame(x),w-r<32)return;r=w;const{width:f,height:g}=n;s.clearRect(0,0,f,g),s.strokeStyle="rgba(198,224,255,.22)",s.lineWidth=.8,s.beginPath();for(const[L,E,A]of c){const I=(E*g+w*(.35+.4*A))%(g+30),N=(L*f+f-I*.19)%f;s.moveTo(N,I),s.lineTo(N-4*A,I+20*A)}s.stroke()};var ct=x;const n=document.querySelector("#rain"),s=n.getContext("2d"),B=()=>{n.width=n.clientWidth,n.height=n.clientHeight};new ResizeObserver(B).observe(n);const c=Array.from({length:innerWidth<750?65:180},()=>[Math.random(),Math.random(),Math.random()]);let r=0,e;new IntersectionObserver(([w])=>{cancelAnimationFrame(e),w.isIntersecting&&(e=requestAnimationFrame(x))}).observe(n)}
