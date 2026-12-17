import * as T from 'three'
import {makeBird} from './bird.js'
import {makeBike} from './bike.js'
const $=s=>document.querySelector(s), canvas=$('canvas')
const r=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})
r.toneMapping=T.ACESFilmicToneMapping
r.toneMappingExposure=1.04
const scene=new T.Scene(), camera=new T.PerspectiveCamera(28,1,.07,120)
const {sin,cos,PI,exp,min,max,abs}=Math, circle=2*PI
// 使用带柔光箱的环形摄影棚，让金属表面能映出狭长的高光。
function studio(){
 const w=768,h=384,data=new Uint16Array(w*h*4)
 const boxes=[[-.64,.34,.17,.55,3.4,3.6,4.1],[.95,.13,.11,.44,5.8,4.1,2.5],[.45,.91,.8,.08,4.7,4.5,4.2],[2.48,.52,.34,.16,8,6.6,4.8],[-2.25,.16,.065,.65,8,7,5.4],[-1.55,-.4,.37,.055,1.5,1.6,1.75],[1.94,-.5,.4,.09,1,.8,.6],[-.07,-.18,1.6,.018,1.2,.85,.6],[0,1.42,3,.18,2.5,2.6,2.9]]
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=(i/w-.5)*circle,y=(j/h-.5)*PI,v=.015+.12*max(0,sin(y))+.15*exp(-120*y*y)
  let a=v,b=v,c=v*1.05
  for(const [cx,cy,sx,sy,R,G,B] of boxes){
   const k=1/(1+((x-cx)/sx)**12+((y-cy)/sy)**12)
   a+=R*k;b+=G*k;c+=B*k
  }
  const n=(j*w+i)*4
  data[n]=T.DataUtils.toHalfFloat(a);data[n+1]=T.DataUtils.toHalfFloat(b);data[n+2]=T.DataUtils.toHalfFloat(c);data[n+3]=15360
 }
 const map=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType)
 map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true
 const conv=new T.PMREMGenerator(r)
 scene.environment=conv.fromEquirectangular(map).texture;map.dispose();conv.dispose()
}
studio()
scene.environmentIntensity=1.04
function light(color,amount,...pos){const L=new T.DirectionalLight(color,amount);L.position.set(...pos);scene.add(L);return L}
light(0xfff5e5,2.15,4,7,4);light(0xc2d8ff,1.1,-4,3,5)
const rim=light(0xffc87d,3.6,-1,4,-4)
scene.add(new T.HemisphereLight(0xfff6de,0x46342a,.52))
const object=new T.Group(),bird=makeBird(),bike=makeBike()
object.add(bird.group,bike.group);scene.add(object)
const U={clockTime:{value:0},center:{value:new T.Vector2()},aspect:{value:1},radius:{value:.25},tint:{value:new T.Vector3(1,.663,.325)},facing:{value:0}}
const shared=`
uniform float clockTime,aspect,radius,facing;
uniform vec2 center;
uniform vec3 tint;
varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p, vec2(41.317,289.175)))*43758.26);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
`
// 发光圆环只在轮廓附近过曝，中心留黑，保持羽片和喙的轮廓。
const bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:U,
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}',
 fragmentShader:shared+`
void main(){
 vec2 p=(vUv-center)*vec2(aspect,1.);
 vec2 q=p/radius; float d=length(q); float a=atan(q.y,q.x);float t=clockTime*.1;
 float m=.55+.23*sin(2.*a+t)+.12*cos(7.*a-2.*t)+.065*sin(15.*a+t);
 float grain=hash(gl_FragCoord.xy);
 float f=noise(q*3.+t)*.45+noise(q*7.-t)*.3+noise(q*22.+t)*.18+noise(q*46.)*.07;
 vec3 col=vec3(.025,.026,.039)+(.06+.16*tint)*exp(-1.05*d*d)*(.63+f);
 float ring=abs(d-.998);
 float ray=noise(vec2(a*90.,t))*.18+noise(vec2(a*48.,-t))*.25;
 float glow=.0;
 if(d>1.)glow=(m+.35)*(exp(-ring*4.8)*(.28+f*.5+ray)+.30*exp(-ring*1.2)*f);
 else glow=exp(-ring*15.)*.55;
 col+=tint*(glow+.37*exp(-ring*27.)) + vec3(1.,.90,.72)*exp(-ring*95.)*(1.15+m*.65);
 col+=tint*.12*exp(-abs(d-1.095)*550.);
 col+=tint*vec3(.39,.13,.04)*exp(-abs(d-.955)*32.);
 for(int k=0;k<3;k++){
  float b=float(k);vec2 s=p*(12.+b*11.)+vec2(t*(.11+b*.09),-t*(.38+b*.11));
  vec2 id=floor(s);float h=hash(id+13.);vec2 delta=fract(s)-.18-.64*vec2(h,hash(id+4.6));
  float dotDist=length(delta);
  col+=step(.72,h)*tint*(.33+.30*sin(t*6.+h*215.))*exp(-dotDist*dotDist*(2400.-b*500.))*(1.-smoothstep(1.,3.,d));
 }
 col*=1.-.27*pow(length((vUv-.5)*1.35),2.);
 col+=(grain-.5)*.030;
 gl_FragColor=vec4(col,1.);
}`}))
bg.renderOrder=-10;bg.frustumCulled=false;scene.add(bg)
// 另画低分辨率的镜像，按水平方向轻微扰动，让倒影随车轮一起转。
const mirror=new T.WebGLRenderTarget(640,360,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
mirror.texture.colorSpace=T.SRGBColorSpace
const floor=new T.Mesh(new T.PlaneGeometry(30,30),new T.ShaderMaterial({transparent:true,depthWrite:false,
 uniforms:{...U,reflection:{value:mirror.texture},size:{value:new T.Vector2()}},
 vertexShader:'varying vec2 vUv; void main(){vUv=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:shared+`
uniform sampler2D reflection; uniform vec2 size;
float stroke(float d,float x,float w){return 1.-smoothstep(w,w+fwidth(d)*1.1,abs(d-x));}
void main(){
 vec2 p=vUv;float d=length(p);float a=atan(p.y,p.x);
 vec2 uv=gl_FragCoord.xy/size;
 float grain=hash(gl_FragCoord.xy);
 vec3 refl=texture2D(reflection,uv+vec2((grain-.5)*.003,(noise(p*120.)-.5)*.006)).rgb;
 vec3 floorColor=vec3(.026,.026,.035)+tint*(.15*exp(-d*d*.34)+.045*exp(-abs(d-2.7)*2.));
 floorColor+=tint*.135*exp(-abs(p.x)*1.8)*smoothstep(-2.,.5,p.y);
 floorColor*=1.-.84*exp(-abs(abs(p.x)-1.33)*2.-p.y*p.y*6.);
 float tick=fract((a/6.2831853+.5)*120.+.5);
 float ticks=(1.-smoothstep(.006,.078,abs(tick-.5)))*step(2.87,d)*step(d,2.95);
 float major=step(.88,cos(24.*a))*step(2.87,d)*step(d,3.03);
 float bands=stroke(d,2.8,.012)+stroke(d,2.74,.001)*.6+stroke(d,1.95,.002)*.33+stroke(d,2.04,.003)*.10+ticks*.7+major*.75;
 floorColor+=tint*bands*(.57+.34*sin(a*3.+clockTime*.22));
 floorColor+=tint*.25*exp(-abs(d-2.8)*24.);
 floorColor+=pow(max(refl,vec3(.0)),vec3(.53))*.48*exp(-d*.32);
 gl_FragColor=vec4(floorColor+(grain-.5)*.022,1.-smoothstep(3.1,5.8,d));
}`}))
floor.rotation.x=-PI/2;floor.position.y=-.006;floor.renderOrder=-1;scene.add(floor)
// 让切面掠过光源时才出现短暂的星芒，依附轮缘上的实际点位。
const stars=[]
for(const rimX of [-1.33,1.33])for(let k=0;k<5;k++){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{power:{value:0}},
  vertexShader:'varying vec2 u; void main(){u=uv;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy;gl_Position=projectionMatrix*m;}',
  fragmentShader:`varying vec2 u;uniform float power;
    void main(){vec2 v=(u-.5)*2.;float s=length(v);
     vec2 q=abs(mat2(.927,.375,-.375,.927)*v);
     float spark=exp(-s*6.)+.6*exp(-min(q.x,q.y)*100.)*exp(-s*3.5)+exp(-s*23.);
     gl_FragColor=vec4(1.,.94,.84,spark*power*smoothstep(0.,.28,1.-s));}`})
 const m=new T.Mesh(new T.PlaneGeometry(.88,.88),mat);m.renderOrder=8;object.add(m)
 stars.push({m,rimX,k})
}
function shimmer(){
 for(const {m,rimX,k} of stars){
  let a=k*circle/5-phase*42/18+rimX
  m.position.set(rimX+.89*cos(a),.96+.89*sin(a),.075*Math.sign(cos(yaw)))
  m.material.uniforms.power.value=1.35*Math.pow(max(0,cos(a+1.7*yaw-rimX-.18*k)),14)
 }
}
let W=0,H=0,narrow=false,exporting=false,phase=.57,yaw=.32,pitch=.15,distance=13.8,panX=0,panY=2.62,playing=true,orbit=false,clock=0,view=0,drag=null
const locs=[[0,2.61,13.8,.32,.15],[-.48,3.18,6.2,-.46,.24],[.05,1.23,7.2,.47,.12],[.84,4.58,6.3,.32,.08]]
let target=[...locs[0]], off=0
function resize(w=innerWidth,h=innerHeight,full=false){
 W=w;H=h;narrow=w/h<1.16
 const pix=full?1:min(devicePixelRatio||1,1.8,2160/max(w,h))
 r.setPixelRatio(pix);r.setSize(w,h,false)
 camera.aspect=U.aspect.value=w/h
 off=full||narrow||document.body.classList.contains('clean')?0:.158
 mirror.setSize(Math.round(w*pix*.52),Math.round(h*pix*.52))
 floor.material.uniforms.size.value.set(r.domElement.width,r.domElement.height)
}
function draw(){
 object.rotation.y=-yaw
 bird.update(phase);bike.update(phase);shimmer()
 U.clockTime.value=clock
 const dist=distance*max(1.0,(narrow?.698:0)/camera.aspect)*(narrow&&!exporting?1.20:1)
 const aim=new T.Vector3(panX,panY,0).applyAxisAngle(new T.Vector3(0,1,0),-yaw)
 camera.position.copy(aim).add(new T.Vector3(0,dist*sin(pitch),dist*cos(pitch)))
 camera.lookAt(aim);camera.updateProjectionMatrix()
 camera.projectionMatrix.elements[8]=-off*2
 camera.projectionMatrix.elements[9]=narrow&&!exporting?-.015:0
 camera.updateMatrixWorld()
 let middle=new T.Vector3(-.13,3.25,0).applyAxisAngle(new T.Vector3(0,1,0),-yaw).project(camera)
 U.center.value.set(.5+middle.x*.5,.5+middle.y*.5);U.radius.value=.5*camera.projectionMatrix.elements[5]*1.785/dist
 bg.visible=false;floor.visible=false;object.scale.y=-1
 r.setRenderTarget(mirror);r.render(scene,camera)
 object.scale.y=1; floor.visible=true;bg.visible=true
 r.setRenderTarget(null);r.render(scene,camera)
}
function focus(i){
 view=i;target=[...locs[i]];target[3]=yaw+Math.atan2(sin(target[3]-yaw),cos(target[3]-yaw))
 document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('on',+b.dataset.view===i))
}
function toggleOrbit(value){orbit=value;$('#orbit').classList.toggle('on',orbit);$('#orbit').setAttribute('aria-pressed',String(orbit))}
function pause(){playing=!playing;$('#play').innerHTML=playing?'Ⅱ　暂停骑行':'▶　继续骑行'}
$('#play').onclick=pause
$('#orbit').onclick=()=>toggleOrbit(!orbit)
$('#reset').onclick=()=>{toggleOrbit(false);focus(0);if(!playing)pause()}
$('#clean').onclick=()=>{document.body.classList.toggle('clean');resize()}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{toggleOrbit(false);focus(+b.dataset.view)})
document.querySelectorAll('[data-theme]').forEach((b,i)=>b.onclick=()=>{
 U.tint.value.set(...[[1,.66,.325],[.48,.81,1],[1,.44,.34]][i]);rim.color.set([0xffc87d,0x86d6ff,0xff8147][i])
 document.body.style.setProperty('--gold',['#f3ce92','#a5dcff','#ffac8b'][i])
 document.querySelectorAll('[data-theme]').forEach(el=>el.classList.toggle('on',b===el))
})
canvas.onpointerdown=e=>{toggleOrbit(false);drag=[e.clientX,e.clientY,yaw,pitch];canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(drag){target[3]=drag[2]-(e.clientX-drag[0])*6/min(W,H);target[4]=max(.035,min(.82,drag[3]+(e.clientY-drag[1])*.004))}}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null
canvas.onwheel=e=>{e.preventDefault();target[2]=max(5,min(18,target[2]*exp(e.deltaY*.001)))}
window.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body){e.preventDefault();pause()}if(e.key==='Escape'&&document.body.classList.contains('clean'))$('#clean').click()})
window.addEventListener('resize',()=>{if(!exporting)resize()})
let last=performance.now()
function animate(now){
 const dt=max(0,min(.1,(now-last)*.001));last=now
 if(!exporting){
  clock+=dt
  if(playing)phase+=dt*2.6
  if(orbit)target[3]+=dt*.36
  const blend=1-exp(-dt*(drag?22:7))
  panX+=(target[0]-panX)*blend;panY+=(target[1]-panY)*blend;distance+=(target[2]-distance)*blend
  yaw+=(target[3]-yaw)*blend;pitch+=(target[4]-pitch)*blend
  draw()
 }
 requestAnimationFrame(animate)
}
// 逐帧渲染时用固定的相位，避免电脑快慢影响录制节奏。
window.frameAt=(angle,step,w=900,h=720,sel=0,elevation=.155,sec=0)=>{
 if(!exporting||W!==w||H!==h){exporting=true;resize(w,h,true)}
 ;[panX,panY,distance]=locs[sel];yaw=angle;phase=step;pitch=elevation;clock=sec
 draw()
 return canvas.toDataURL('image/jpeg',.955).split(',')[1]
}
window.restoreView=()=>{exporting=false;resize();focus(0)}
resize();draw();requestAnimationFrame(animate)
window.renderInfo=()=>({vertices:r.info.render.triangles,draws:r.info.render.calls,w:W,h:H,phase,yaw,playing,orbit,view,programs:r.info.programs.filter(p=>p.diagnostics?.runnable===false).length})
