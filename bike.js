import * as THREE from 'three';

// 用切面朝向模拟棚灯、地面和棱边色散，避免再绘制一遍场景计算折射。
function crystal() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 bary;
      varying vec3 nWorld, toEye, coord;
      varying vec3 edge;
      void main(){
        vec4 world = modelMatrix * vec4(position,1.);
        coord = world.xyz;
        toEye = cameraPosition - world.xyz;
        nWorld = mat3(modelMatrix) * normal;
        edge = bary;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec3 nWorld, toEye, coord;
      varying vec3 edge;
      float softbox(vec3 r,vec3 dir,float sharp){
        return pow(max(0.,dot(r, normalize(dir))),sharp);
      }
      float strip(float x,float s){return exp(-s*x*x);}
      void main(){
        vec3 n=normalize(nWorld)*(gl_FrontFacing ? 1.:-1.);
        vec3 v=normalize(toEye);
        vec3 r=reflect(-v,n);
        float f=pow(1.-abs(dot(v,n)),3.);
        vec3 d=edge/max(fwidth(edge),vec3(.00005));
        float cut=1.-smoothstep(.0,.56,min(d.x,min(d.y,d.z)));
        vec3 cold=vec3(.71,.87,1.);
        vec3 warm=vec3(1.,.71,.38);
        vec3 reflection=mix(vec3(.04,.045,.062),vec3(.21,.30,.40),.5+.5*r.y);
        float panel=strip(r.y-.48,95.)+strip(r.y+.75,170.)+.52*strip(r.y-.08,800.);
        reflection+=panel*mix(warm,cold,.6+.4*r.y);
        reflection+=1.7*strip(r.x+.72,200.)*cold;
        reflection+=1.9*strip(r.x-.67,600.)*warm;
        float flash=softbox(r,vec3(-.8,.8,.35),40.) + softbox(r,vec3(.45,.9,-.9),35.)
                   +softbox(r,vec3(.53,-.7,.6),65.)+softbox(r,vec3(.4,.25,.9),65.);
        float stripe=strip(r.y+.46+.17*r.x,1300.)+strip(r.x+.38*r.z,1400.);
        vec3 fire=.55+.45*cos(37.*r.y+19.*r.x+7.*coord.x+vec3(0.,2.1,4.2));
        float contrast=pow(.5+.5*cos(dot(n,vec3(16.,28.,15.))),1.65);
        vec3 color=reflection*(.14+2.8*contrast)+(.035+.72*f)*cold;
        color+=fire*contrast*stripe*4.2;
        color+=flash*flash*5.*mix(vec3(1.),fire,.52);
        color+=stripe*fire*2.6+cut*(.045+.15*fire+.9*flash);
        float alpha=clamp(.48+.22*f+.20*cut+.22*panel+.57*flash+.15*stripe,.28,.96);
        if (!gl_FrontFacing) alpha*=.66;
        gl_FragColor=vec4(color,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

export function makeBike() {
  const group = new THREE.Group();
  group.name = '钻石自行车';
  const V=THREE.Vector3, tau=Math.PI*2, half=Math.PI;
  const up = new V(0,1,0);
  const metal=(color,roughness)=>new THREE.MeshStandardMaterial({
    color, metalness:.94, roughness, envMapIntensity:1.18
  });
  const gold=metal(0xffc36a,.22), chrome=metal(0xe1edff,.165);
  const brass=metal(0x996331,.25), dark=metal(0x392b29,.31);
  const clear=crystal();
  const sub=(x,y,z)=>{
    const g=new THREE.Group();
    g.position.set(x,y,z); group.add(g);
    return g;
  };
  // 同一运动部件上相同材质的零件可以合批，不必为每根辐条独立绘制。
  const sets=new Map();
  function put(g,m,geo){
    if(!sets.has(g)) sets.set(g,new Map());
    const cache=sets.get(g);
    if(!cache.has(m)) cache.set(m,[]);
    cache.get(m).push(geo.index?geo.toNonIndexed():geo);
  }
  function rod(g,m,a,b,r,end=r,k=12){
    const dir=b.clone().sub(a);
    const geo=new THREE.CylinderGeometry(end,r,dir.length(),k);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,dir.normalize()));
    put(g,m,geo.translate(...a.clone().lerp(b,.5).toArray()));
  }
  function axle(g,m,x,y,z0,z1,r,k=24){
    rod(g,m,new V(x,y,z0),new V(x,y,z1),r,r,k);
  }
  function ring(g,m,x,y,z,r,w,steps=96){
    put(g,m,new THREE.TorusGeometry(r,w,8,steps).translate(x,y,z));
  }
  function bead(g,m,p,x,y=x,z=x){
    put(g,m,new THREE.SphereGeometry(1,16,10).scale(x,y,z).translate(...p.toArray()));
  }
  function curve(g,m,points,r){
    put(g,m,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,r,10,false));
  }
  // 交错切割相邻横截面以形成菱形反射，保留每个三角形自己的法线。
  function gem(g,centers,radius,count,closed=false){
    const path=new THREE.CatmullRomCurve3(centers,closed);
    const {normals,binormals}=path.computeFrenetFrames(count,closed);
    const rows=[], pos=[], bary=[];
    for(let i=0;i<=count;i++){
      const p=path.getPoint(i/count), row=[];
      for(let j=0;j<10;j++){
        const a=(j+(i%2)*.5)*tau/10;
        row.push(p.clone().addScaledVector(normals[i],Math.cos(a)*radius)
          .addScaledVector(binormals[i],Math.sin(a)*radius));
      }
      rows.push(row);
    }
    function triangle(a,b,c){
      pos.push(...a.toArray(),...b.toArray(),...c.toArray());
      bary.push(1,0,0,0,1,0,0,0,1);
    }
    for(let i=0;i<count;i++)for(let j=0;j<10;j++){
      const next=(j+1)%10;
      const a=rows[i][j], b=rows[i][next], c=rows[i+1][j], d=rows[i+1][next];
      if(i%2){triangle(a,b,d);triangle(a,d,c);}
      else {triangle(a,b,c);triangle(b,d,c);}
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('bary',new THREE.Float32BufferAttribute(bary,3));
    geo.computeVertexNormals();
    put(g,clear,geo);
  }
  function strut(a,b,r,trim=gold){
    const l=a.distanceTo(b);
    gem(group,[a,a.clone().lerp(b,.5),b],r,Math.max(3,Math.round(l/(r*2.15))));
    const axis=b.clone().sub(a).normalize();
    for(const [p,s] of [[a,1],[b,-1]]){
      const at=f=>p.clone().addScaledVector(axis,s*r*f);
      rod(group,trim,at(0),at(.75),r*1.16,r*1.05,20);
      rod(group,chrome,at(.78),at(1.02),r*1.06,r,20);
      rod(group,trim,at(1.14),at(1.25),r*1.015,r*1.015,20);
    }
  }

  const wheels=[];
  for(const x of [-1.33,1.33]){
    const w=sub(x,.96,0); wheels.push(w);
    const orbit=(a,r,z)=>new V(r*Math.cos(a),r*Math.sin(a),z);
    gem(w,Array.from({length:36},(_,i)=>orbit(tau*i/36,.89,0)),.069,52,true);
    ring(w,chrome,0,0,0,.951,.009);
    ring(w,gold,0,0,0,.823,.008);
    axle(w,chrome,0,0,-.115,.115,.065);
    for(const s of [-1,1]){
      ring(w,chrome,0,0,s*.056,.919,.009);
      ring(w,gold,0,0,s*.054,.856,.006);
      axle(w,gold,0,0,s*.065,s*.09,.092);
      ring(w,brass,0,0,s*.09,.078,.009,32);
      axle(group,chrome,x,.96,s*.09,s*.17,.046);
      axle(group,gold,x,.96,s*.156,s*.185,.052,6);
      axle(group,dark,x,.96,s*.185,s*.189,.023,6);
    }
    // 双侧交叉编辐，外圈保留独立辐条帽。
    for(let i=0;i<24;i++){
      const a=tau*i/24, s=i%2?1:-1;
      const p=orbit(a+(i%4<2?.68:-.68),.082,s*.076);
      const q=orbit(a,.83,s*.013);
      rod(w,i%3===0?gold:chrome,p,q,.006,.0049,6);
      rod(w,gold,q.clone().lerp(p,.064),q,.009,.013,8);
      if(i%2===0) bead(w,chrome,orbit(a,.887,.063),.014);
    }
  }

  const bottom=new V(-.04,.937,0), seat=new V(-.4,1.99,0);
  const head=new V(.68,2.274,0), crown=new V(.759,2.044,0);
  strut(bottom,seat,.083);
  strut(seat,head,.078);
  strut(bottom,crown,.103);
  strut(crown,head,.091);
  bead(group,gold,seat,.09);
  bead(group,chrome,crown,.105,.105,.13);
  bead(group,gold,head,.095);
  for(const s of [-1,1]){
    const rear=new V(-1.33,.96,.112*s), tip=new V(1.33,.96,.127*s);
    strut(rear,new V(bottom.x,bottom.y,s*.078),.037,chrome);
    strut(rear,new V(seat.x,seat.y,s*.055),.036,chrome);
    // 前叉在轮胎外分开，避免车轮穿过叉冠。
    const top=new V(.759,2.044,s*.131), shoulder=new V(.759,2.044,0);
    rod(group,gold,shoulder,top,.049);
    strut(top,tip,.051,chrome);
    bead(group,gold,top,.052);
    bead(group,chrome,rear,.065,.065,.034);
    bead(group,chrome,tip,.065,.065,.034);
  }
  rod(group,chrome,seat,new V(-.48,2.22,0),.042);
  bead(group,gold,new V(-.49,2.194,0),.236,.044,.12);
  bead(group,dark,new V(-.53,2.23,0),.223,.06,.147);
  bead(group,dark,new V(-.344,2.23,0),.169,.041,.06);
  const stem=new V(.62,2.47,0), bar=new V(.986,2.55,0);
  rod(group,chrome,head,stem,.041);
  rod(group,gold,stem,bar,.051,.042);
  bead(group,gold,stem,.056); bead(group,chrome,bar,.065);
  axle(group,chrome,bar.x,bar.y,-.286,.286,.034);
  for(const s of [-1,1]){
    const pt=(x,y,z)=>new V(x,y,z*s);
    curve(group,chrome,[pt(.986,2.55,.268),pt(.99,2.57,.363),pt(.93,2.65,.42),
      pt(.79,2.645,.434),pt(.725,2.568,.434),pt(.795,2.44,.434),pt(.914,2.447,.434)],.03);
    rod(group,gold,pt(.982,2.594,.382),pt(.93,2.65,.42),.04);
    rod(group,dark,pt(.93,2.65,.42),pt(.796,2.65,.434),.047);
    for(let i=0;i<6;i++) rod(group,gold,pt(.92-.022*i,2.65,.426),pt(.913-.022*i,2.65,.426),.048);
    bead(group,gold,pt(.914,2.447,.434),.038);
  }

  const drive=sub(bottom.x,bottom.y,0), pedals=[];
  axle(group,chrome,bottom.x,bottom.y,-.137,.147,.108);
  axle(drive,gold,0,0,-.208,.215,.069);
  for(const s of [-1,1]){
    const z=s*.222;
    const crank=new V(.46*s,0,z);
    rod(drive,gold,new V(0,0,z),crank,.039,.027,10);
    rod(drive,chrome,new V(0,0,z+.026*s),crank.clone().add(new V(0,0,.019*s)),.018,.011,8);
    axle(drive,chrome,0,0,z-.027,z+.027,.057,8);
    axle(drive,gold,0,0,z+.028*s,z+.037*s,.031,6);
    axle(drive,gold,crank.x,0,z,.29*s,.029);
    const pedal=sub(0,0,s*.29);
    pedals.push([s,pedal]);
    put(pedal,gold,new THREE.BoxGeometry(.24,.043,.13));
    for(let k=-2;k<=2;k++) {
      put(pedal,dark,new THREE.BoxGeometry(.03,.013,.121).translate(.043*k,.0265,0));
    }
    axle(pedal,chrome,0,0,-.079,.079,.028);
  }

  // 按两圆外公切线和包角计算整条链长。用整数节距闭合，
  // 使轮毂、飞轮、牙盘与链节在任意速度下都同步转动。
  const ratio=42/18, links=88, chainZ=.167;
  const back=new V(-1.33,.96,0);
  const D=back.distanceTo(bottom), phi=Math.atan2(bottom.y-back.y,bottom.x-back.x);
  let pitch=.045, R, r, opening, straight;
  for(let n=0;n<12;n++){
    R=42*pitch/tau;
    r=18*pitch/tau;
    opening=Math.acos((r-R)/D);
    straight=D*Math.sin(opening);
    pitch=(2*straight+2*opening*R+(tau-2*opening)*r)/links;
  }
  const length=pitch*links;
  function sprocket(g,teeth,rad,count){
    const p=(a,t,z=chainZ)=>new V(Math.cos(a)*t,Math.sin(a)*t,z);
    ring(g,brass,0,0,chainZ,rad-.019,.015,teeth*2);
    ring(g,gold,0,0,chainZ+.009,rad-.026,.008,teeth*2);
    for(let j=0;j<teeth;j++){
      const a=tau*j/teeth;
      put(g,chrome,new THREE.BoxGeometry(.025,.016,.012)
        .translate(rad-.009,0,chainZ).rotateZ(a));
    }
    for(let j=0;j<count;j++){
      const a=tau*j/count;
      rod(g,chrome,p(a,.045),p(a+.24,rad-.022),.022,.014,8);
      bead(g,gold,p(a+.24,rad-.025,chainZ+.012),.016);
      if(teeth===42){
        rod(g,gold,p(a,.069),p(a-.2,rad-.022),.015,.008,8);
        bead(g,chrome,p(a,.088,chainZ+.018),.016);
      }
    }
  }
  sprocket(drive,42,R,7);
  sprocket(wheels[0],18,r,6);

  function merge(geos){
    const geo=new THREE.BufferGeometry();
    for(const key of ['position','normal','bary']){
      if (!geos[0].attributes[key]) continue;
      const data = new Float32Array(geos.reduce((sum,item)=>sum+item.attributes[key].array.length,0));
      let offset=0;
      for(const item of geos) {
        data.set(item.attributes[key].array,offset);
        offset+=item.attributes[key].array.length;
      }
      geo.setAttribute(key,new THREE.BufferAttribute(data,3));
    }
    return geo;
  }
  for(const [g,mats] of sets)for(const [mat,geos] of mats){
    const mesh=new THREE.Mesh(merge(geos),mat);
    if(mat===clear) mesh.renderOrder=1;
    g.add(mesh);
  }
  sets.clear();

  // 链板和销轴各用一次实例化绘制，循环复用变换矩阵。
  const plate=new THREE.InstancedMesh(new THREE.BoxGeometry(pitch,.020,.023),chrome,links);
  const pins=new THREE.InstancedMesh(new THREE.CylinderGeometry(.013,.013,.033,8).rotateX(half/2),gold,links);
  for(const part of [plate,pins]){
    part.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    part.frustumCulled=false;
    group.add(part);
  }
  for(let i=0;i<links;i++) plate.setColorAt(i,new THREE.Color(i%2?0x8d7254:0xffffff));
  const matrix=new THREE.Matrix4();
  const upper=phi+opening, lower=phi-opening;
  const ux=back.x+r*Math.cos(upper), uy=back.y+r*Math.sin(upper);
  const lx=bottom.x+R*Math.cos(lower), ly=bottom.y+R*Math.sin(lower);
  function chainPart(t,i){
    let x,y,a;
    if(t<straight) {
      a=upper-half/2;
      x=ux+t*Math.cos(a); y=uy+t*Math.sin(a);
    } else if(t<straight+2*opening*R) {
      const b=upper-(t-straight)/R;
      x=bottom.x+R*Math.cos(b); y=bottom.y+R*Math.sin(b);
      a=b-half/2;
    } else if(t<2*straight+2*opening*R) {
      const q=t-straight-2*opening*R;
      a=lower-half/2;
      x=lx+q*Math.cos(a); y=ly+q*Math.sin(a);
    } else {
      const b=lower-(t-2*straight-2*opening*R)/r;
      x=back.x+r*Math.cos(b); y=back.y+r*Math.sin(b);
      a=b-half/2;
    }
    matrix.makeRotationZ(a);
    matrix.setPosition(x,y,chainZ);
    plate.setMatrixAt(i,matrix);
    matrix.setPosition(x+.5*pitch*Math.cos(a),y+.5*pitch*Math.sin(a),chainZ);
    pins.setMatrixAt(i,matrix);
  }

  function update(phase){
    drive.rotation.z=-phase;
    for(const wheel of wheels) wheel.rotation.z=-phase*ratio;
    for(const [s,pedal] of pedals){
      pedal.position.x=bottom.x+.46*s*Math.cos(phase);
      pedal.position.y=bottom.y-.46*s*Math.sin(phase);
    }
    const offset=((phase*R)%length+length)%length;
    for(let i=0;i<links;i++) chainPart((i*pitch+offset)%length,i);
    plate.instanceMatrix.needsUpdate=true;
    pins.instanceMatrix.needsUpdate=true;
  }
  update(0);
  return {group,update};
}
