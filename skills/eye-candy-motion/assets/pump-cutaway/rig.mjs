// Original educational geometry, in millimetres. The x-axis is the shaft centerline.
import * as T from './vendor/three.module.min.js';

export const dimensions=Object.freeze({plateDiameter:280, shaftDiameter:40, shaftLength:354, motorDiameter:202,
  motorLength:310, baseLength:1170, baseWidth:430, baseHeight:36, centerHeight:282, vaneCount:7});
export const parts={
  impeller:{title:'Impeller',material:'Bronze alloy',description:'Seven backswept vanes guide liquid from the eye toward the surrounding scroll.',size:'Ø 280 mm',measure:'Backplate diameter',key:'plateDiameter'},
  casing:{title:'Volute casing',material:'Painted cast iron',description:'The spiral passage grows toward the tangential discharge. The impeller sits inside its throat.',size:'Ø 94 mm',measure:'Discharge bore'},
  cover:{title:'Suction cover',material:'Painted cast iron',description:'The axial inlet feeds the impeller eye. The cover lifts off the front of the casing in the exploded view.',size:'Ø 94 mm',measure:'Inlet bore'},
  shaft:{title:'Pump shaft',material:'Ground steel',description:'The pump shaft connects the impeller to one coupling hub. A separate motor shaft starts across a 12 mm axial gap inside the elastomer coupling.',size:'Ø 40 mm',measure:'Shaft diameter',key:'shaftDiameter'},
  seal:{title:'Mechanical seal',material:'Steel spring · carbon faces',description:'A helical spring presses the rotating and stationary seal faces together at the casing exit.',size:'52 mm',measure:'Spring axial span'},
  bearings:{title:'Bearing frame',material:'Cast housing · steel races',description:'Two ball bearings support the overhung pump shaft between the seal and coupling. A bolted pedestal carries their load to the baseplate. Cutaway opens the upper housing.',size:'40 mm',measure:'Bearing center spacing'},
  coupling:{title:'Flexible coupling',material:'Steel hubs · elastomer',description:'Two keyed hubs connect across an elastomer insert. The guard is opened with the cutaway.',size:'112 mm',measure:'Hub-to-hub length'},
  motor:{title:'Drive motor',material:'Finned cast housing',description:'Axial cooling fins surround the drive. A junction box and cable gland sit above the motor barrel.',size:'Ø 202 mm',measure:'Barrel diameter',key:'motorDiameter'},
  base:{title:'Baseplate',material:'Coated structural steel',description:'A common base establishes the illustrated alignment of the pump and motor feet.',size:'1,170 mm',measure:'Baseplate length',key:'baseLength'}
};

export function driveReading(state){
  const records={
    running:{label:'Running',rpm:1450,age:'Sample at 12:00:04',speed:Math.PI*.7},
    stopped:{label:'Stopped',rpm:0,age:'Sample at 12:00:04',speed:0},
    stale:{label:'Stale',rpm:null,age:'Last 1,450 rpm at 11:58:30',speed:0},
    unknown:{label:'Unavailable',rpm:null,age:'No shaft-speed sample',speed:0}
  };
  return records[state]??records.unknown;
}

const tau=2*Math.PI,D=dimensions,Y=D.centerHeight,P=-307;
const metal=(name,color,metalness,roughness)=>new T.MeshStandardMaterial({name,color,metalness,roughness});
function materials(){
  return {paint:metal('Petrol enamel',0x286371,.56,.29),deep:metal('Deep enamel',0x234e56,.50,.37),
    iron:metal('Open casting',0x394748,.68,.42),edge:metal('Machined lip',0xc3cac3,.84,.23),
    bright:metal('Polished steel',0xcad5d5,.88,.18),dark:metal('Blued steel',0x31393d,.79,.30),
    bronze:metal('Machined bronze',0xe7a94c,.78,.27),hub:metal('Satin brass',0xf3c87d,.81,.23),
    black:metal('Elastomer',0x242729,.12,.70),base:metal('Graphite rails',0x3b4548,.55,.48),
    motor:metal('Motor enamel',0x586975,.57,.35),fin:metal('Cooling fins',0x748693,.58,.31)};
}
function ringGeometry(outer,inner,depth,segments=72){
  const shape=new T.Shape(),hole=new T.Path();
  shape.absarc(0,0,outer,0,tau,false);hole.absarc(0,0,inner,0,tau,true);shape.holes.push(hole);
  const g=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:segments/2});
  g.translate(0,0,-depth/2);return g;
}
function rectangularPlate(w,h,depth,r){
  const s=new T.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);
  s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);
  s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelSegments:2,bevelSize:1.1,bevelThickness:1.1,curveSegments:6});
  g.translate(0,0,-depth/2);return g;
}

export function buildRig(){
  const group=new T.Group(),groups={},palette=materials(),measures={},spin=[],front=[],guard=[];
  for(const id of Object.keys(parts)){groups[id]=new T.Group();groups[id].name=id;group.add(groups[id]);}
  function mesh(parent,geometry,mat,x,y,z,name){
    const v=new T.Mesh(geometry,mat);v.position.set(x,y,z);v.name=name??mat.name;
    v.castShadow=true;v.receiveShadow=true;parent.add(v);return v;
  }
  function tube(parent,x,y,z,r,length,mat,axis='x',segments=64){
    const v=mesh(parent,new T.CylinderGeometry(r,r,length,segments),mat,x,y,z);
    if(axis==='x')v.rotation.z=Math.PI/2;
    return v;
  }
  function ring(parent,x,y,z,ro,ri,length,mat,axis='x'){
    const v=mesh(parent,ringGeometry(ro,ri,length),mat,x,y,z);if(axis==='x')v.rotation.y=Math.PI/2;else v.rotation.x=-Math.PI/2;return v;
  }
  function box(parent,x,y,z,w,h,d,mat){return mesh(parent,new T.BoxGeometry(w,h,d),mat,x,y,z);}
  function flange(parent,x,y,z,axis,ro,ri){
    ring(parent,x,y,z,ro,ri,14,palette.paint,axis);
    ring(parent,x+(axis==='x'?-7:0),y+(axis==='y'?7:0),z,ro-8,ri,2,palette.edge,axis);
    for(let i=0;i<8;i++){
      const a=(i+.5)*tau/8,r=ro-10,dy=Math.sin(a)*r,dz=Math.cos(a)*r;
      tube(parent,x+(axis==='x'?0:dy),y+(axis==='x'?dy:0),z+dz,4.7,28,palette.dark,axis,6);
    }
  }
  // Coordinates of the casting follow its growing outer radius at each station.
  const vertices=[],indices=[];
  for(let i=0;i<=144;i++){
    const t=i/144,a=t*tau,outer=168+54*t,inner=143;
    for(const [x,r] of [[56,inner],[59,outer-10],[49,outer],[-34,outer],[-43,outer-9],[-43,outer-17],[-28,outer-23],[35,outer-23],[35,inner]]){
      vertices.push(P+x,Y+Math.sin(a)*r,-Math.cos(a)*r);
    }
    if(i)for(let j=0;j<8;j++){const n=(i-1)*9+j;indices.push(n,n+1,n+9,n+1,n+10,n+9);}
  }
  const scroll=new T.BufferGeometry();scroll.setAttribute('position',new T.Float32BufferAttribute(vertices,3));scroll.setIndex(indices);scroll.computeVertexNormals();
  const scrollMat=palette.paint.clone();scrollMat.side=T.DoubleSide;mesh(groups.casing,scroll,scrollMat,0,0,0,'Growing volute wall');
  tube(groups.casing,P+55,Y,0,156,16,palette.deep);
  ring(groups.casing,P-41,Y,0,149,142,4,palette.edge);
  for(let i=0;i<12;i++){
    const a=(i+.5)*tau/12,r=160+48*i/12,y=Y+Math.sin(a)*r,z=-Math.cos(a)*r;
    tube(groups.casing,P-28,y,z,10,26,palette.paint);
    tube(groups.casing,P-43,y,z,6,7,palette.edge,'x',6);
  }
  ring(groups.casing,P,Y+91,-191,57,47,184,palette.paint,'y');
  flange(groups.casing,P,Y+188,-191,'y',80,47);
  for(const z of [-94,94]){
    box(groups.casing,P+20,75,z,74,86,28,palette.deep);
    box(groups.casing,P+20,49,z,107,13,52,palette.paint);
    for(const x of [-36,36])tube(groups.casing,P+20+x,57,z,7,10,palette.edge,'y',6);
  }
  const cap=groups.cover;
  ring(cap,P-59,Y,0,154,57,20,palette.paint);ring(cap,P-72,Y,0,110,50,16,palette.deep);
  ring(cap,P-99,Y,0,61,47,65,palette.paint);flange(cap,P-137,Y,0,'x',81,47);front.push(cap);
  const rotor=new T.Group();rotor.position.set(P,Y,0);groups.impeller.add(rotor);spin.push(rotor);
  measures.plateDiameter=tube(rotor,13,0,0,D.plateDiameter/2,11,palette.bronze);
  tube(rotor,-6,0,0,43,34,palette.hub);tube(rotor,-26,0,0,23,12,palette.bright,'x',6);
  for(let i=0;i<D.vaneCount;i++){
    const a=i*tau/D.vaneCount;
    const point=(t,offset)=>{const r=41+93*t,theta=a-.98*t+.15*(1-t)**2+offset/r;return new T.Vector2(-r*Math.cos(theta),r*Math.sin(theta));};
    const path=[];for(let j=0;j<=20;j++)path.push(point(j/20,3.0));for(let j=20;j>=0;j--)path.push(point(j/20,-3.0));
    const shape=new T.Shape(path);
    const vane=mesh(rotor,new T.ExtrudeGeometry(shape,{depth:27,bevelEnabled:true,bevelSize:1,bevelThickness:1,bevelSegments:2}),palette.hub,8,0,0,'Swept vane '+(i+1));
    vane.rotation.y=-Math.PI/2;
  }
  measures.shaftDiameter=tube(groups.shaft,-152,Y,0,D.shaftDiameter/2,D.shaftLength,palette.bright);
  const motorStub=tube(groups.motor,101,Y,0,20,128,palette.bright);motorStub.name='Motor shaft stub';
  for(const [x,r,l] of [[-220,49,20],[-205,37,12],[-134,41,10],[-120,47,13]])ring(groups.seal,x,Y,0,r,21,l,palette.dark);
  const curve=[];for(let i=0;i<=200;i++){
    const t=i/200,a=t*6*tau;curve.push(new T.Vector3(-196+52*t,Y+Math.sin(a)*30,Math.cos(a)*30));
  }
  mesh(groups.seal,new T.TubeGeometry(new T.CatmullRomCurve3(curve),160,3.5,8,false),palette.bright,0,0,0,'Seal compression spring');
  const bearing=groups.bearings,upperHousing=new T.Group();upperHousing.name='Upper bearing housing';bearing.add(upperHousing);
  for(const x of [-100,-60]){
    ring(bearing,x,Y,0,26,20,14,palette.bright).name='Bearing inner race';
    ring(bearing,x,Y,0,39,34,14,palette.edge).name='Bearing outer race';
    for(let i=0;i<10;i++){
      const a=i*tau/10;mesh(bearing,new T.SphereGeometry(4.1,14,10),palette.bright,x,Y+Math.sin(a)*30,Math.cos(a)*30,'Bearing ball');
    }
    ring(bearing,x-8,Y,0,24,20,2,palette.dark);
  }
  for(const [side,start,end] of [[bearing,Math.PI,tau],[upperHousing,0,Math.PI]]){
    const outline=new T.Shape(),ro=52,ri=39;
    outline.absarc(0,0,ro,start,end,false);outline.absarc(0,0,ri,end,start,true);outline.closePath();
    const shell=mesh(side,new T.ExtrudeGeometry(outline,{depth:71,bevelEnabled:false,curveSegments:32}),palette.deep,-115,Y,0,'Split bearing housing');
    shell.rotation.y=Math.PI/2;
  }
  const foot=new T.Shape();foot.moveTo(-54,0);foot.lineTo(54,0);foot.lineTo(29,174);foot.lineTo(-29,174);foot.closePath();
  const pedestal=mesh(bearing,new T.ExtrudeGeometry(foot,{depth:34,bevelEnabled:true,bevelSize:2,bevelThickness:2,bevelSegments:2}),palette.deep,-99,62,0,'Grounded bearing pedestal');
  pedestal.rotation.y=Math.PI/2;
  box(bearing,-80,51,0,86,20,129,palette.deep).name='Bearing foot';
  for(const z of [-51,51])for(const x of [-107,-53])tube(bearing,x,65,z,6,9,palette.edge,'y',6);
  const joint=new T.Group();joint.position.set(31,Y,0);groups.coupling.add(joint);spin.push(joint);
  for(const s of [-1,1]){
    tube(joint,s*37,0,0,39,38,palette.edge);tube(joint,s*17,0,0,48,14,palette.dark);
    for(let i=0;i<6;i++){const a=tau*i/6; tube(joint,s*25,Math.sin(a)*37,Math.cos(a)*37,5,9,palette.bright,'x',6);}
  }
  tube(joint,0,0,0,41,19,metal('Coupling insert',0xad7047,.27,.48));
  const cage=new T.Group();groups.coupling.add(cage);guard.push(cage);
  for(const x of [-30,87])ring(cage,x,Y,0,65,61,5,palette.deep);
  for(let i=0;i<14;i++){const a=tau*i/14;tube(cage,28,Y+Math.sin(a)*64,Math.cos(a)*64,3.3,120,palette.deep);}
  const M=groups.motor,C=272;
  measures.motorDiameter=tube(M,C,Y,0,D.motorDiameter/2,D.motorLength,palette.motor);
  for(let i=0;i<40;i++){
    const a=tau*i/40,r=106;
    const fin=box(M,C,Y+Math.cos(a)*r,Math.sin(a)*r,256,14,4.0,palette.fin);fin.rotation.x=a;
  }
  for(const [x,r,length] of [[112,97,22],[97,81,18],[433,108,19],[447,97,19],[462,83,15]])tube(M,x,Y,0,r,length,palette.motor);
  for(const x of [122,435])for(let i=0;i<8;i++){
    const a=tau*i/8;
    tube(M,x,Y+Math.sin(a)*88,Math.cos(a)*88,5,18,palette.dark,'x',6);
  }
  for(let i=0;i<5;i++)ring(M,473,Y,0,13+14*i,9+14*i,3,palette.dark);
  for(const x of [166,369])for(const z of [-63,63]){
    box(M,x,137,z,47,113,27,palette.motor);box(M,x,82,z,94,13,54,palette.motor);
    // Triangular webs transfer the motor load to each bolted foot.
    const web=new T.Shape();web.moveTo(-38,0);web.lineTo(38,0);web.lineTo(16,82);web.lineTo(-15,82);web.closePath();
    mesh(M,new T.ExtrudeGeometry(web,{depth:8,bevelEnabled:true,bevelSize:1.5,bevelThickness:1.5,bevelSegments:2}),palette.motor,x,89,z+(z>0?10:-18),'Cast mounting web');
    box(groups.base,x,58,z,100,32,57,palette.base);box(groups.base,x,75,z,96,3,55,palette.edge);
    for(const dx of [-30,30])tube(M,x+dx,91,z,7,10,palette.edge,'y',6);
  }
  box(M,235,Y+117,6,97,48,80,palette.deep);box(M,235,Y+145,6,105,8,87,palette.fin);
  tube(M,289,Y+119,6,11,16,palette.dark,'x',6);
  for(const x of [193,277])for(const z of [-27,39])tube(M,x,Y+151,z,3,5,palette.edge,'y',6);
  const plate=mesh(groups.base,rectangularPlate(D.baseLength-2.2,D.baseWidth-2.2,D.baseHeight-2.2,20),palette.base,0,23,0,'Mounting deck');
  plate.rotation.x=-Math.PI/2;measures.baseLength=plate;
  for(const z of [-176,176])box(groups.base,0,4,z,1090,8,38,palette.dark);
  for(const x of [-542,542])for(const z of [-173,173]){
    tube(groups.base,x,44,z,13,4,palette.edge,'y');tube(groups.base,x,50,z,9,9,palette.dark,'y',6);
  }
  function setView(mode){
    const explode=mode==='exploded';
    for(const g of front)g.visible=mode!=='cutaway';
    for(const g of guard)g.visible=mode==='assembled';
    upperHousing.visible=mode!=='cutaway';upperHousing.position.y=explode?88:0;
    for(const [id,g] of Object.entries(groups))g.position.x=explode?({cover:-260,impeller:-112,casing:0,shaft:20,seal:27,bearings:90,coupling:145,motor:225}[id]??0):0;
    group.updateMatrixWorld(true);
  }
  setView('cutaway');return {group,groups,measures,spin,setView};
}
