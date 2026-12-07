// Real-time raymarched 3D scene: a torii gate on dark water at dusk. Plain WebGL, no libraries.
const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS=`precision highp float;uniform vec2 R;uniform float T;uniform vec2 M;uniform float S;
float box(vec3 p,vec3 b){vec3 d=abs(p)-b;return length(max(d,0.))+min(max(d.x,max(d.y,d.z)),0.);}
float gate(vec3 p){vec3 q=p;q.x=abs(q.x);
 float pil=box(q-vec3(1.25,1.2,0.),vec3(.11,1.2,.11));
 float nuki=box(p-vec3(0.,1.85,0.),vec3(1.45,.07,.07));
 float top=box(p-vec3(0.,2.55,0.),vec3(1.9,.09,.17));
 float top2=box(p-vec3(0.,2.7,0.),vec3(1.7,.07,.15));
 return min(min(pil,nuki),min(top,top2));}
float trace(vec3 ro,vec3 rd){float t=0.;for(int i=0;i<64;i++){float d=gate(ro+rd*t);if(d<.002)return t;t+=d;if(t>30.)break;}return 1e9;}
vec3 nrm(vec3 p){vec2 e=vec2(.002,0);return normalize(vec3(gate(p+e.xyy)-gate(p-e.xyy),gate(p+e.yxy)-gate(p-e.yxy),gate(p+e.yyx)-gate(p-e.yyx)));}
vec3 sky(vec3 rd){float y=max(rd.y,0.);
 vec3 c=mix(vec3(.15,.1,.06),vec3(.012,.01,.016),smoothstep(0.,.55,y));
 vec3 sd=normalize(vec3(0.,.2,-1.));float d=dot(rd,sd);
 c+=vec3(.85,.64,.34)*smoothstep(.9935,.9948,d)*.7+vec3(.5,.34,.15)*pow(max(d,0.),50.)*.55+vec3(.8,.62,.35)*pow(max(d,0.),300.)*.3;
 vec2 g=floor(rd.xz/(rd.y+.35)*70.);float h=fract(sin(dot(g,vec2(12.9,78.2)))*43758.5);c+=step(.996,h)*smoothstep(.25,.7,y)*.6;
 return c;}
vec3 gateCol(vec3 p,vec3 rd){vec3 n=nrm(p);vec3 key=normalize(vec3(-.5,.6,.7));
 vec3 alb=p.y>2.46?vec3(.045,.04,.04):vec3(.3,.045,.04);
 float dif=max(dot(n,key),0.),rim=pow(1.-max(dot(n,-rd),0.),3.);
 return alb*(.08+.6*dif*vec3(1.,.72,.5))+rim*vec3(.6,.42,.2)*.45;}
vec3 scene(vec3 ro,vec3 rd){
 float tg=trace(ro,rd);float tw=rd.y<-.0001?-ro.y/rd.y:1e9;vec3 col;
 if(tg<tw&&tg<1e8){col=gateCol(ro+rd*tg,rd);}
 else if(tw<1e8){vec3 p=ro+rd*tw;
  vec3 n=normalize(vec3(sin(p.x*2.+T*.6)*.03+sin(p.z*3.-T*.8+p.x)*.02,1.,cos(p.z*2.3+T*.5)*.03+sin(p.x*5.+T)*.012));
  vec3 rr=reflect(rd,n);float tr=trace(p+n*.02,rr);
  vec3 rc=tr<1e8?gateCol(p+rr*tr,rr):sky(rr);
  float f=mix(.35,1.,pow(1.-max(dot(-rd,n),0.),5.));
  col=mix(vec3(.012,.008,.012),rc,f);col=mix(col,vec3(.07,.05,.03),1.-exp(-tw*.035));}
 else col=sky(rd);
 return col;}
void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
 vec3 ro=vec3(sin(T*.07)*.5+M.x*.7,1.0+M.y*.25+S*.6,7.5-S*4.5-sin(T*.05)*.4);
 vec3 ta=vec3(M.x*.2,.9+S*.4,0.);
 vec3 f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),u=cross(r,f);
 vec3 rd=normalize(uv.x*r+uv.y*u+1.5*f);
 vec3 col=scene(ro,rd);col=col/(1.+col*.7);
 vec2 q=gl_FragCoord.xy/R;col*=.45+.55*pow(16.*q.x*q.y*(1.-q.x)*(1.-q.y),.3);
 col+=(fract(sin(dot(gl_FragCoord.xy+T,vec2(12.9898,78.233)))*43758.5453)-.5)*.025;
 gl_FragColor=vec4(pow(max(col,0.),vec3(.92)),1.);}`;

/** Starts the scene on canvas cv. Returns false if WebGL is not available. */
export function startHero(cv,{still=false,scale=.7}={}){
 const gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});
 if(!gl)return false;
 const mk=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return gl.getShaderParameter(s,gl.COMPILE_STATUS)?s:null};
 const vs=mk(gl.VERTEX_SHADER,VS),fs=mk(gl.FRAGMENT_SHADER,FS);if(!vs||!fs)return false;
 const pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return false;
 gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
 const U=n=>gl.getUniformLocation(pr,n),uR=U('R'),uT=U('T'),uM=U('M'),uS=U('S');
 let tx=0,ty=0,mx=0,my=0,visible=true,t0=performance.now(),raf=0;
 const size=()=>{cv.width=Math.max(2,cv.clientWidth*scale|0);cv.height=Math.max(2,cv.clientHeight*scale|0);gl.viewport(0,0,cv.width,cv.height)};
 const draw=T=>{gl.uniform2f(uR,cv.width,cv.height);gl.uniform1f(uT,T);gl.uniform2f(uM,mx,my);gl.uniform1f(uS,Math.min(scrollY/innerHeight,1));gl.drawArrays(gl.TRIANGLES,0,3);cv.classList.add('on')};
 size();
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf);cv.remove()});
 if(still){draw(3.5);addEventListener('resize',()=>{size();draw(3.5)});return true}
 addEventListener('pointermove',e=>{tx=(e.clientX/innerWidth-.5)*2;ty=-(e.clientY/innerHeight-.5)*2},{passive:true});
 new IntersectionObserver(([e])=>visible=e.isIntersecting).observe(cv);
 addEventListener('resize',size);
 const frame=now=>{raf=requestAnimationFrame(frame);if(!visible||document.hidden)return;mx+=(tx-mx)*.04;my+=(ty-my)*.04;draw((now-t0)/1000)};
 raf=requestAnimationFrame(frame);return true;
}
