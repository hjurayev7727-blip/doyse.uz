// Yumshoq Doysecha: bitta fragment shader (SDF), surat ham, 3D kutubxona ham yo'q. 09.12.2026, DOY-0043.
// Ko'zi ko'rsatkichga qaraydi, qisadi, nafas oladi, bosilganda sakraydi. WebGL2 bo'lmasa false qaytaradi — chaqiruvchi suratni qoldiradi.
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
const FS = `#version 300 es
precision highp float;
uniform vec2 R,L;uniform float T,B,Q,W,M;out vec4 O;
// M: 0 momiq, 1 silliq (plastilin), 2 jele
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float bx(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
// yostiq: yumaloq burchakli shakl, chetidan o'rtasiga qarab silliq (choksiz) shishadi
float ys(vec3 p,vec2 b,float c,float k){vec2 q=abs(p.xy)-b+c;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-c,K=k*1.35,u=max(d+K,0.);u*=u*(K+.16)/(K*(u+.16));return (length(vec2(u/1.35,p.z*.86))-k)*.76;}
float cp(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,c=b-a;return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.))-r;}
float el(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
float sm(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
mat2 ro(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 tf(vec3 p){p.y+=.98;p.y/=1.+Q;p.xz*=1.+Q*.5;p.y-=.98;p.xz*=ro(-.16-L.x*.22);p.yz*=ro(L.y*.12);return p;}
// x: masofa, y: 1 old, 2 orqa, 3 qog'oz, 4 ko'z
vec2 mp(vec3 p){
 vec3 f=p-vec3(0,-.1,.08);float d=ys(f,vec2(.96,.74),.5,.36);
 vec3 l=p;l.x=abs(l.x);
 d=sm(d,cp(l,vec3(.36,-.72,.08),vec3(.38,-.9,.14),.15),.16);
 d=sm(d,cp(p,vec3(-.86,-.14,.12),vec3(-1.1,-.34,.26),.12),.14);
 vec3 a=vec3(1.1,.0,.24);a.xy+=vec2(-.02,.36)*smoothstep(0.,1.,W)+vec2(sin(T*11.)*.07,0)*W;
 d=sm(d,cp(p,vec3(.86,-.1,.12),a,.12),.14);
 vec2 o=vec2(d,1);
 vec3 k=p-vec3(0,.06,-.31);float g=ys(k,vec2(.95,.78),.4,.17);
 g=sm(g,ys(k-vec3(-.4,.78,0),vec2(.42,.24),.2,.16),.16);
 if(g<o.x)o=vec2(g,2);
 g=bx(p-vec3(.17,.2,-.02),vec3(.62,.7,.06),.06);if(g<o.x)o=vec2(g,3);
 vec3 e=p-vec3(L.x*.07,L.y*.05-.02,0);e.x=abs(e.x)-.27;
 g=el(e-vec3(0,.02,.49),vec3(.12,max(.018,.18*(1.-B)),.06));if(g<o.x)o=vec2(g,4);
 return o;}
vec3 nr(vec3 p){vec2 e=vec2(.002,-.002);return normalize(e.xyy*mp(p+e.xyy).x+e.yyx*mp(p+e.yyx).x+e.yxy*mp(p+e.yxy).x+e.xxx*mp(p+e.xxx).x);}
vec3 cl(vec3 p,float m){
 if(m>3.5)return vec3(.055,.05,.06);
 if(m>2.5)return vec3(.97,.96,.93);
 vec3 c=m>1.5?vec3(.96,.56,.02):vec3(1.,.735,.03);
 if(m<1.5&&p.z>.2){vec2 q=p.xy-vec2(L.x*.07,L.y*.05);
  float s=abs(length(q-vec2(0,-.13))-.1)-.016;s=max(s,q.y+.17);c=mix(vec3(.2,.1,.03),c,smoothstep(-.004,.01,s));
  q.x=abs(q.x);c=mix(c,vec3(1.,.46,.22),.6*smoothstep(.15,.02,length((q-vec2(.5,-.17))*vec2(.8,1.2))));}
 return c;}
const vec3 S=normalize(vec3(-.55,.8,.75));
vec3 sh(vec3 p,vec3 n,vec3 v,float m,float ao){
 vec3 c=cl(p,m);float d=dot(n,S),f=pow(1.-max(dot(n,v),0.),3.);
 float w=smoothstep(-.75,1.,d);
 vec3 r=c*(mix(M>.5&&M<1.5?vec3(.8,.62,.5):vec3(.62,.46,.42),vec3(1.12,1.08,1.),w)+.12*max(n.y,0.)*vec3(.7,.85,1.))*mix(.5,1.,ao);
 vec3 h=normalize(S+v);
 if(m>3.5){r+=smoothstep(.93,.97,dot(n,normalize(vec3(-.35,.5,1.))))*vec3(1.);r+=f*.25;return r;}
 if(m>2.5)return r;
 if(M<.5)r=r*1.06+f*.4*vec3(1.,.86,.45);
 else if(M<1.5)r+=f*.16*vec3(1.,.9,.6)+.1*pow(max(dot(n,h),0.),18.);
 else{r=mix(r,c*1.22+vec3(.05,.03,0),.35*f+.18);r+=.75*smoothstep(.975,.992,dot(n,h))+f*.4*vec3(1.,.95,.75);}
 return r;}
vec4 px(vec2 u){
 vec3 ro3=vec3(0,.05,5.2),rd=normalize(vec3(u.x,u.y,-3.55));float t=3.6;vec2 m;float F=M<.5?.11:0.;vec4 o=vec4(0);
 float hit=0.;vec3 p;
 for(int i=0;i<64;i++){p=tf(ro3+rd*t);m=mp(p);float z=m.x-(m.y<2.5?F:0.);if(z<.0015){hit=1.;break;}t+=z*.82;if(t>7.2)break;}
 if(hit<.5&&t>7.2)return o;
 vec3 n=nr(p),v=normalize(tf(ro3)-p);
 if(F>0.&&m.y<2.5){
  for(int i=0;i<30;i++){vec3 q=tf(ro3+rd*t);m=mp(q);if(m.y>2.5){if(m.x<.003){vec3 k=nr(q);vec3 c=sh(q,k,v,m.y,1.);o+=vec4(c,1)*(1.-o.a);break;}t+=max(m.x*.8,.004);continue;}
   float r=clamp(m.x/F,0.,1.);
   if(m.x<.004){o+=vec4(sh(q,n,v,m.y,.75),1)*(1.-o.a);break;}
   if(r<1.){vec3 g=q-n*m.x;g+=vec3(.012,-.035,0)*r*r;float s=ns(g*58.)*.65+ns(g*27.+7.)*.35;
    float a=smoothstep(r*.72,r*.72+.16,s-.12)*(1.-r*.55)*.5;
    vec3 c=sh(q,normalize(n+(s-.5)*.5),v,m.y,.72+.6*r)*1.1;o+=vec4(c,1)*a*(1.-o.a);}
   if(o.a>.985)break;t+=.009;if(t>7.2)break;}
  // tuk orasidan o'tgan nur: orqadagi qog'oz yoki muqova ko'rinadi, fon emas
  if(o.a<.98)for(int i=0;i<36;i++){vec3 q=tf(ro3+rd*t);m=mp(q);if(m.x<.003){o+=vec4(sh(q,nr(q),v,m.y,.8),1)*(1.-o.a);break;}t+=m.x*.85;if(t>7.2)break;}
  return vec4(min(o.rgb,vec3(o.a)),o.a);}
 float ao=clamp(.35+.65*mp(p+n*.16).x/.16,0.,1.);return vec4(sh(p,n,v,m.y,ao),1);}
void main(){vec4 c=vec4(0);int N=M<.5?1:2;for(int i=0;i<N;i++){vec2 j=(float(i)-.5)*vec2(.5,.5);c+=px(((gl_FragCoord.xy+j)*2.-R)/R.y);}
 c/=float(N);O=vec4(pow(clamp(c.rgb,0.,1.),vec3(.96)),c.a);}`;

export async function doysecha(tuval, { tur = 1, jim = false } = {}) {
  const g = tuval.getContext('webgl2', { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: jim });
  if (!g) return false;
  const p = g.createProgram();
  for (const [t, s] of [
    [g.VERTEX_SHADER, VS],
    [g.FRAGMENT_SHADER, FS],
  ]) {
    const x = g.createShader(t);
    g.shaderSource(x, s);
    g.compileShader(x);
    g.attachShader(p, x);
  }
  g.linkProgram(p);
  // shader fonda yig'iladi, sahifa qotmaydi
  const k = g.getExtension('KHR_parallel_shader_compile');
  while (k && !g.getProgramParameter(p, k.COMPLETION_STATUS_KHR)) await new Promise(y => setTimeout(y, 30));
  if (!g.getProgramParameter(p, g.LINK_STATUS)) {
    console.warn('doysecha', g.getProgramInfoLog(p));
    return false;
  }
  g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  g.bindAttribLocation(p, 0, 'a');
  const at = g.getAttribLocation(p, 'a');
  g.enableVertexAttribArray(at);
  g.vertexAttribPointer(at, 2, g.FLOAT, false, 0, 0);
  const u = n => g.getUniformLocation(p, n),
    U = { R: u('R'), L: u('L'), T: u('T'), B: u('B'), Q: u('Q'), W: u('W'), M: u('M') };
  let sifat = 1.5; // kuchsiz qurilmada pasayadi, keyin harakat to'xtaydi
  const q = [0, 0],
    nish = [0, 0];
  let sakra = -9,
    qol = 0.6,
    qis = 2.5,
    oxir = 0;
  const kor = e => {
    if (!tuval.isConnected) return;
    const r = tuval.getBoundingClientRect();
    nish[0] = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 500));
    nish[1] = Math.max(-1, Math.min(1, -(e.clientY - r.top - r.height / 2) / 400));
  };
  function chiz(t) {
    const d = jim ? 2 : Math.min(devicePixelRatio || 1, sifat),
      w = Math.round(tuval.clientWidth * d),
      h = Math.round(tuval.clientHeight * d);
    if (tuval.width !== w || tuval.height !== h) {
      tuval.width = w;
      tuval.height = h;
    }
    g.viewport(0, 0, w, h);
    q[0] += (nish[0] - q[0]) * 0.09;
    q[1] += (nish[1] - q[1]) * 0.09;
    if (t > qis + 0.2) qis = t + 2 + Math.random() * 3.5;
    const b = t > qis ? Math.sin(((t - qis) / 0.2) * Math.PI) : 0,
      s = t - sakra,
      otish = s < 1.2 ? Math.sin(s * 15) * Math.exp(-s * 4) * 0.16 : 0,
      salom = t > qol && t < qol + 2.2 ? Math.sin(((t - qol) / 2.2) * Math.PI) ** 0.4 : 0;
    g.uniform2f(U.R, w, h);
    g.uniform2f(U.L, q[0], q[1]);
    g.uniform1f(U.T, t);
    g.uniform1f(U.B, jim ? 0 : b);
    g.uniform1f(U.Q, jim ? 0 : Math.sin(t * 2.1) * 0.012 + otish);
    g.uniform1f(U.W, jim ? 0 : salom);
    g.uniform1f(U.M, tur);
    g.drawArrays(g.TRIANGLES, 0, 3);
  }
  if (jim) {
    chiz(0);
    return true;
  }
  addEventListener('pointermove', kor, { passive: true });
  const t0 = performance.now();
  chiz(0);
  let avval = t0,
    sekin = 0;
  requestAnimationFrame(function yur(t) {
    sekin = t - avval > 60 && t - avval < 400 ? sekin + 1 : Math.max(0, sekin - 0.2);
    avval = t;
    if (sekin > 12) {
      sekin = 0;
      if (sifat < 0.8) return; // oxirgi kadr qoladi
      sifat *= 0.6;
    }
    if (tuval.isConnected && !document.hidden && t - oxir > 30 && tuval.getBoundingClientRect().bottom > 0) {
      oxir = t;
      chiz((t - t0) / 1000);
    }
    requestAnimationFrame(yur);
  });
  return {
    sakra() {
      sakra = (performance.now() - t0) / 1000;
      qol = sakra;
    },
  };
}
