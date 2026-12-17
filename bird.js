import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function makeBird(){
  const V=THREE.Vector3, Y=new V(0,1,0), Z=new V(0,0,1), TAU=2*Math.PI;
  const group=new THREE.Group(), body=new THREE.Group();
  group.add(body);
  group.name='鹈鹕'; body.name='羽冠与躯干';
  const alloy=(color,r=.25,m=.95)=>new THREE.MeshStandardMaterial({color,roughness:r,metalness:m});
  const silver=alloy(0xe8edf1,.2), steel=alloy(0x9aa5b1,.29), dark=alloy(0x343337,.23),
    champagne=alloy(0xffd387,.23), sun=alloy(0xf4b24b,.24), pale=alloy(0xffe4ab,.2),
    copper=alloy(0xe17a30,.28,.85), mandarin=alloy(0xff9129,.23,.8),
    bronze=alloy(0x985222,.3), glass=alloy(0x10151a,.11,.46),
    jewel=alloy(0x2eabc1,.13,.6), spark=new THREE.MeshBasicMaterial({color:0xfff8dc});
  // 每一组关节只合并相同材料，羽片、眼睛、铆钉可共用绘制批次。
  function batch(){
    const buckets=new Map();
    function add(mat,geo){
      if(!buckets.has(mat))buckets.set(mat,[]);
      geo.deleteAttribute('uv');
      if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,i)=>i));
      buckets.get(mat).push(geo);
    }
    function finish(parent){
      for(const [mat,parts] of buckets){
        const geo=parts.length===1?parts[0]:mergeGeometries(parts,false);
        parent.add(new THREE.Mesh(geo,mat));
        if(parts.length>1)for(const g of parts)g.dispose();
      }
      buckets.clear();
    }
    function oval(mat,p,rx,ry,rz,tilt=0,n=20){
      add(mat,new THREE.SphereGeometry(1,n,Math.max(6,n/2)).scale(rx,ry,rz).rotateZ(tilt).translate(...p));
    }
    function pipe(mat,path,r,n=16,sides=6){
      add(mat,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map(p=>new V(...p))),n,r,sides,false));
    }
    function ring(mat,p,r,w,normal=Z){
      const q=new THREE.Quaternion().setFromUnitVectors(Z,normal);
      add(mat,new THREE.TorusGeometry(r,w,7,32).applyQuaternion(q).translate(...p));
    }
    return {add,finish,oval,pipe,ring};
  }
  // 截面围成闭环，避免拼缝两侧高光断开。
  function skin(count,n,fn){
    const pos=[],idx=[];
    for(let i=0;i<=count;i++){
      for(let j=0;j<n;j++){
        const p=fn(i/count,j/n*TAU);
        pos.push(...p);
        if(i<count){
          const a=i*n+j,b=i*n+(j+1)%n;
          idx.push(a,b,a+n,b,b+n,a+n);
        }
      }
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(idx);g.computeVertexNormals();return g;
  }
  function between(rows,t){
    const k=(rows.length-1)*t,i=Math.min(Math.floor(k),rows.length-2),u=k-i;
    const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];
    return b.map((v,j)=>v+u*.5*(c[j]-a[j]+u*(2*a[j]-5*v+4*c[j]-d[j]+u*(3*(v-c[j])+d[j]-a[j]))));
  }
  // 纵向切片连出一条完整的腹线、前胸、S 弯脖颈和后脑勺。
  const profiles=[
    [2.26,-.48,.015,.015],[2.31,-.46,.35,.26],[2.5,-.45,.69,.44],
    [2.78,-.49,.939,.55],[3.05,-.52,1.035,.592],[3.31,-.47,.985,.559],
    [3.54,-.33,.815,.48],[3.74,-.19,.594,.363],[3.91,-.154,.376,.279],
    [4.075,-.217,.235,.214],[4.25,-.207,.182,.187],[4.42,-.122,.19,.2],
    [4.55,.025,.237,.235],[4.67,.114,.323,.274],[4.81,.171,.355,.294],
    [4.945,.14,.301,.26],[5.052,.1,.177,.161],[5.097,.067,.004,.004]
  ];
  const top=batch(),{oval,ring,pipe,add}=top;
  add(silver,skin(108,48,(u,a)=>{
    const [y,x,rx,rz]=between(profiles,u);
    const fluting=1+.005*Math.cos(14*a)*Math.exp(-Math.pow((y-4.1)/.5,2));
    return [x+rx*Math.cos(a)*fluting,y,-rz*Math.sin(a)*fluting];
  }));
  // 黄金的细箍沿颈部截面，保留银色的连续高光。
  for(const [i,w,material] of [[8,.012,pale],[8.18,.006,bronze],[10,.008,champagne],[12,.01,sun]]){
    const [y,x,rx,rz]=between(profiles,i/(profiles.length-1));
    add(material,new THREE.TorusGeometry(1,.05,8,48).scale(rx,rz,w*20).rotateX(Math.PI/2).translate(x,y,0));
  }
  // 分开制造上喙、喉囊与合缝，嘴尖回勾。数值依次是前后、上缘、下缘、半宽。
  const upper=[[.22,4.79,4.7,.04],[.32,4.84,4.616,.179],[.52,4.846,4.602,.232],
    [.87,4.803,4.568,.252],[1.46,4.711,4.519,.231],[1.98,4.604,4.472,.149],
    [2.144,4.534,4.448,.093],[2.222,4.469,4.397,.041],[2.21,4.376,4.37,.005]];
  const pouch=[[.095,4.63,4.59,.042],[.281,4.675,4.365,.188],[.57,4.624,4.192,.256],
    [.934,4.584,4.128,.29],[1.327,4.547,4.14,.266],[1.837,4.511,4.242,.192],
    [2.081,4.482,4.352,.095],[2.155,4.45,4.44,.016]];
  function bill(rows,mat,folds){
    add(mat,skin(42,40,(u,a)=>{
      const [x,h,l,w]=between(rows,u);
      const c=Math.cos(a),s=Math.sin(a);
      return [x,(h+l)*.5+(h-l)*.5*c,w*s*(1+folds*Math.cos(a*18)*Math.max(0,-c))];
    }));
  }
  bill(upper,mandarin,0);bill(pouch,copper,.033);
  for(const side of [-1,1]){
    const lip=[[.256,4.692,.166],[.437,4.638,.222],[.86,4.59,.267],[1.36,4.545,.245],[1.865,4.492,.176],[2.129,4.451,.081],[2.196,4.433,.038]];
    const line=lip.map(([x,y,z])=>[x,y,z*side]);
    pipe(dark,line,.021,34);pipe(pale,line.map(([x,y,z])=>[x,y+.026,z]),.014,34);
    pipe(sun,[[.185,4.563,.148*side],[.435,4.33,.182*side],[.88,4.202,.183*side],[1.4,4.203,.16*side],[1.994,4.348,.098*side]],.012,28);
    oval(bronze,[.564,4.78,.202*side],.092,.018,.019,-.1);
    // 眼窝、金边、珐琅眼珠与半月形眉骨。
    oval(dark,[.169,4.852,.267*side],.16,.112,.046,.15);
    ring(sun,[.202,4.85,.303*side],.087,.013);
    oval(jewel,[.202,4.85,.312*side],.078,.078,.027);
    oval(glass,[.215,4.85,.334*side],.056,.058,.02);
    oval(spark,[.237,4.876,.352*side],.014,.014,.008,0,10);
    pipe(pale,[[-.139,4.829,.17*side],[.052,4.934,.25*side],[.197,4.958,.258*side],[.317,4.917,.214*side]],.017);
    pipe(steel,[[-.126,4.786,.18*side],[.01,4.72,.249*side],[.162,4.68,.265*side],[.316,4.612,.199*side]],.018);
  }
  pipe(pale,[[.334,4.839,0],[.605,4.842,0],[1.28,4.74,0],[1.96,4.612,0],[2.15,4.531,0],[2.218,4.419,0]],.013,35);
  // 单根羽片用带脊拱面，厚度和弧度沿羽轴递减。
  function feather(mat,p0,p1,p2,width,thickness,out=Z,quill=false){
    const curve=new THREE.QuadraticBezierCurve3(new V(...p0),new V(...p1),new V(...p2));
    const ridge=[];
    let w,n,p,breadth,h;
    add(mat,skin(15,14,(u,a)=>{
      if(a===0){
        const tangent=curve.getTangent(u);
        w=new V().crossVectors(out,tangent).normalize();
        n=new V().crossVectors(tangent,w).normalize();
        p=curve.getPoint(u);
        const shape=Math.pow(Math.max(.0001,Math.sin(Math.PI*Math.pow(u,.81))),.67);
        breadth=width*shape;h=thickness*shape;
        ridge.push(p.clone().addScaledVector(n,h).toArray());
      }
      const s=Math.sin(a),c=Math.cos(a);
      return p.clone().addScaledVector(w,breadth*c).addScaledVector(n,h*(s-.33*c*c-.18*Math.abs(c))).toArray();
    }));
    if(quill)pipe(mat===pale?sun:pale,ridge.slice(1,14),.0068,13,5);
  }
  // 头顶的短冠与尾羽有前后层次，绕到背后也可辨识。
  for(let i=-3;i<=3;i++){
    const f=Math.abs(i)/3,k=i/3;
    feather([pale,silver,sun,champagne][Math.abs(i)],[.139,4.982-.17*f,.158*k],[-.26,5.03-.264*f,.231*k],[-.567+.076*f,5.378-.704*f,.269*k],.092,.044,new V(0,.55,k),true);
  }
  for(let i=-3;i<=3;i++){
    const f=Math.abs(i)/3,k=i/3;
    feather(i%2===0?champagne:silver,[-.78,3.17-.15*f,.25*k],[-1.586,3.05-.16*f,.28*k],[-2.23+.28*f,2.85-.21*f,.34*k],.126,.066,Y,true);
  }
  for(const side of [-1,1]){
    const F=(mat,A,B,C,w,h,q=true)=>feather(mat,...[A,B,C].map(([x,y,z])=>[x,y,z*side]),w,h,new V(0,0,side),q);
    // 覆羽呈扇形，上层压住下层根部。留出胸口和关节的镜面银色。
    for(let j=0;j<10;j++){
      const u=j/9, a=u*1.41;
      F([pale,sun,champagne][j%3],
        [-.056-.08*u,3.48-.32*u,.386+.081*u],
        [-1.07+.75*u,3.64-1.06*u,.819-.13*u],
        [-.291-1.454*Math.cos(a),3.025-.708*Math.sin(a)+.102*(1-u),.138+.14*u],
        .165-.046*u,.076);
    }
    for(let j=0;j<8;j++){
      const u=j/7;
      F([champagne,pale,sun][j%3],
        [.03,3.633-.35*u,.325+.149*u],
        [-.805+.68*u,3.757-.799*u,.755+.131*u],
        [-1.488+1.176*Math.pow(u,1.5),3.326-.798*u,.266+.219*Math.sin(Math.PI*u*.8)],
        .139-.038*u,.074);
    }
    for(let j=0;j<7;j++){
      const u=j/6;
      F([pale,champagne,silver][j%3],
        [.028,3.587,.401],
        [-.483+.418*u,3.887-.558*u,.595+.174*u],
        [-1.107+1.03*Math.pow(u,1.44),3.524-.652*u,.333+.227*Math.sin(Math.PI*u*.7)],
        .105-.016*u,.055);
    }
    // 向前搭住把手的翼尖做成叠压银片，腕部以金扣收拢。
    const P=(x,y,z)=>[x,y,z*side];
    const shoulder=P(.033,3.488,.532),elbow=P(.279,3.055,.676),wrist=P(.837,2.719,.46);
    pipe(dark,[shoulder,elbow,wrist],.1,18,12);
    oval(steel,shoulder,.238,.235,.133,-.75);
    ring(champagne,P(.033,3.488,.649),.158,.021);
    oval(dark,P(.033,3.488,.659),.127,.127,.027);
    ring(sun,P(.033,3.488,.685),.078,.012);
    oval(pale,P(.033,3.488,.69),.05,.05,.018);
    for(let j=0;j<8;j++){
      const a=TAU*j/8;
      oval(pale,P(.033+.109*Math.cos(a),3.488+.109*Math.sin(a),.679),.011,.011,.009,0,8);
    }
    for(let i=-1;i<=1;i++){
      F(i===1?pale:silver,[.002+.106*i,3.503+.046*i,.555],[.045+.189*i,3.22+.022*i,.733],[.374+.06*i,2.969+.08*i,.668],.084,.077);
      F(i===-1?champagne:silver,[.243+.08*i,3.085+.075*i,.687],[.575+.113*i,2.74+.099*i,.72],[.898+.026*i,2.674+.025*i,.444],.078,.063);
    }
    oval(silver,elbow,.165,.154,.13);
    ring(champagne,P(.279,3.055,.789),.082,.016);
    oval(steel,P(.279,3.055,.802),.057,.057,.023);
    oval(silver,wrist,.135,.091,.12,-.55);
    for(let j=-1;j<=1;j++){
      const z=.42+j*.062;
      pipe(j===0?pale:champagne,[P(.822,2.73,z),P(.93,2.735,z),P(1.008,2.692,z),P(1.017,2.625,z),P(.977,2.597,z)],.031,11,8);
    }
    for(let j=0;j<4;j++){
      const u=j/3;
      F(j===1?champagne:silver,[.153+.034*u,3.734-.19*u,.163+.195*u],[.54-.269*u,3.46-.33*u,.167+.488*u],[.445-.437*u,2.956-.438*u,.132+.292*u],.098,.052,false);
    }
  }
  // 下腹有一片向座垫收口的护甲，起伏到最高时仍与前后两片鞍垫搭接。
  const cradle=[
    [2.222,-.497,.015,.014],[2.245,-.494,.221,.14],[2.276,-.481,.354,.231],
    [2.326,-.459,.453,.312],[2.41,-.429,.578,.394],[2.505,-.405,.68,.455],
    [2.551,-.389,.652,.422]
  ];
  add(champagne,skin(24,36,(u,a)=>{
    const [y,x,rx,rz]=between(cradle,u);
    const flute=1+.011*Math.cos(20*a);
    return [x+rx*Math.cos(a)*flute,y,-rz*Math.sin(a)*flute];
  }));
  for(const [i,width,m] of [[2,.013,pale],[3,.009,bronze],[4,.017,pale],[5,.011,sun]]){
    const [y,x,rx,rz]=cradle[i];
    add(m,new THREE.TorusGeometry(1,.048,7,40).scale(rx,rz,width/.048).rotateX(Math.PI/2).translate(x,y,0));
  }

  top.finish(body);
  const thighLength=.912, shinLength=1.242, grip=new V(.93,2.65,0);
  function limb(len,thigh,side){
    const joint=new THREE.Group(),b=batch();
    const r=thigh?.115:.079;
    // 抛光胫甲两端收窄，下面露出暗色的连接杆。
    b.add(dark,new THREE.CylinderGeometry(r*.65,r*.65,len,16).translate(0,len/2,0));
    const tube=[[.067,.46],[.099,.95],[.141,1.14],[.229,1.19],[.394,1.06],[.734,.86],[.805,.94],[.861,.925],[.875,.58]];
    b.add(silver,skin(26,18,(t,a)=>{
      const [v,rad]=between(tube,t);
      const rr=r*rad*(1+.035*Math.cos(a*8));
      return [rr*Math.cos(a),v*len,-rr*Math.sin(a)];
    }));
    for(const [y,d] of [[.149,1.15],[.192,1.17],[.801,.94],[.85,.94]]){
      b.ring(champagne,[0,y*len,0],r*d,.011,Y);
    }
    b.pipe(champagne,[[0,len*.176,r*1.16*side],[0,len*.27,r*1.18*side],[0,len*.688,r*.88*side],[0,len*.803,r*.94*side]],.013);
    const radius=thigh?.16:.131;
    b.oval(steel,[0,0,0],radius,radius,radius*.78);
    b.ring(sun,[0,0,radius*.691*side],radius*.694,.024);
    b.oval(dark,[0,0,radius*.74*side],radius*.51,radius*.51,.029);
    b.oval(pale,[0,0,radius*.939*side],.035,.035,.017,0,12);
    b.finish(joint);group.add(joint);
    return joint;
  }
  function webFoot(side){
    const foot=new THREE.Group(),b=batch();
    b.oval(sun,[-.1,.112,0],.082,.083,.077);
    b.oval(copper,[.048,.053,0],.223,.051,.116,-.05);
    b.pipe(sun,[[-.115,.114,0],[.02,.081,0],[.162,.052,0],[.31,.022,0]],.027);
    for(const dir of [1,-1]){
      b.pipe(sun,[[-.115,.105,0],[.019,.074,.081*dir],[.185,.041,.122*dir],[.256,.028,.136*dir]],.026);
      b.oval(mandarin,[.12,.044,.069*dir],.157,.032,.061,-.09);
    }
    b.ring(pale,[-.1,.114,.061*side],.048,.012);
    b.oval(steel,[-.1,.114,.071*side],.036,.036,.017,0,12);
    b.finish(foot);group.add(foot);
    return foot;
  }
  const legs=[1,-1].map(s=>({
    side:s, upper:limb(thighLength,true,s),lower:limb(shinLength,false,s),
    foot:webFoot(s),root:new V(-.298,2.643,.421*s)
  }));
  const dir=new V(),ankle=new V(),normal=new V(),knee=new V(),hip=new V();
  function setStrut(mesh,start,end){
    mesh.position.copy(start);
    mesh.quaternion.setFromUnitVectors(Y,dir.subVectors(end,start).normalize());
  }
  function update(phase){
    // 绕车把这条轴轻微俯仰，鸟背起伏时翼尖仍握着车把。
    body.rotation.z=.023*Math.sin(2*phase-.45)+.005*Math.sin(phase);
    body.position.copy(grip).applyQuaternion(body.quaternion).negate().add(grip);
    for(const {side,foot,upper,lower,root} of legs){
      const angle=phase+(side>0?0:Math.PI);
      foot.position.set(-.04+.46*Math.cos(angle),.97-.46*Math.sin(angle),.29*side);
      ankle.set(-.1,.112,0).add(foot.position);
      hip.copy(root).applyQuaternion(body.quaternion).add(body.position);
      // 髋与踝给定后，用两腿段的固定长度确定膝关节，始终取朝车头的解。
      const d=dir.subVectors(ankle,hip).length();
      dir.divideScalar(d);
      const projection=(thighLength**2-shinLength**2+d*d)/(2*d);
      const rise=Math.sqrt(Math.max(0,thighLength**2-projection*projection));
      normal.crossVectors(Z,dir).normalize();
      knee.copy(hip).addScaledVector(dir,projection).addScaledVector(normal,rise);
      setStrut(upper,hip,knee);setStrut(lower,knee,ankle);
    }
  }
  update(0);
  return {group,update};
}
