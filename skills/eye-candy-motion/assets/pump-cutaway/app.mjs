import * as T from './vendor/three.module.min.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {RoomEnvironment} from './vendor/RoomEnvironment.js';
import {buildRig,driveReading,parts} from './rig.mjs';

const $=id=>document.getElementById(id);
const canvas=$('cutaway-canvas'),container=$('viewport'),rig=buildRig();
const state={part:'impeller',view:'cutaway',drive:'running',play:true};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const initialTheme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
let renderer,controls,frame=0,last=0,theme=initialTheme;
const scene=new T.Scene(),camera=new T.OrthographicCamera(-800,800,400,-400,1,7000);
const floorMaterial=new T.MeshStandardMaterial({color:0xd1d7cf,roughness:.96,metalness:0});
const surface=new T.Mesh(new T.PlaneGeometry(16000,16000),floorMaterial);
surface.rotation.x=-Math.PI/2;surface.position.y=-2;surface.receiveShadow=true;
const grid=new T.GridHelper(5200,52,0x788b87,0x788b87);
grid.position.y=-1.4;grid.material.transparent=true;grid.material.opacity=.13;grid.material.depthWrite=false;
scene.add(surface,grid,rig.group);
const themePicker=$('theme'),partPicker=$('part');
for(const [id,p] of Object.entries(parts))partPicker.add(new Option(p.title,id));
partPicker.value=state.part;

function paintTheme(next){
  theme=next;const dark=next==='dark';
  document.documentElement.dataset.theme=next;themePicker.textContent=dark?'Light view':'Dark view';
  scene.background=new T.Color(dark?0x29383b:0xe2e7df);
  floorMaterial.color.set(dark?0x18272b:0xc8d0c8);
  grid.material.color.set(dark?0xa4c3bf:0x778c85);
  invalidate();
}

// Project the actual selected part's hard edges for its companion wire drawing.
const edgeCache=new Map();
function drawPartEdges(id){
  const layer=$('section-content'),svgNS='http://www.w3.org/2000/svg';
  layer.replaceChildren();
  if(!edgeCache.has(id)){
    const radial=['impeller','cover','casing'].includes(id);
    const cameraX=radial?new T.Vector3(.32,0,.95):new T.Vector3(.86,0,.5);
    const cameraY=radial?new T.Vector3(.14,.985,-.05):new T.Vector3(.18,.93,-.31);
    const object=rig.groups[id];object.updateWorldMatrix(true,true);
    const origin=object.matrixWorld.clone().invert(),points=[],bounds=new T.Box2();
    object.traverse(m=>{
      if(!m.isMesh)return;
      const geom=new T.EdgesGeometry(m.geometry,28),v=geom.getAttribute('position');
      const local=origin.clone().multiply(m.matrixWorld);
      for(let i=0;i<v.count;i++){
        const a=new T.Vector3().fromBufferAttribute(v,i).applyMatrix4(local);
        const p=new T.Vector2(a.dot(cameraX),-a.dot(cameraY));bounds.expandByPoint(p);points.push(p);
      }
      geom.dispose();
    });
    const size=bounds.getSize(new T.Vector2()),center=bounds.getCenter(new T.Vector2());
    const scale=Math.min(222/(size.x||1),100/(size.y||1));
    edgeCache.set(id,points.map((p,i)=>(i%2?'L':'M')+(135+(p.x-center.x)*scale).toFixed(1)+' '+(64+(p.y-center.y)*scale).toFixed(1)).join(''));
  }
  const trace=document.createElementNS(svgNS,'path');
  for(const [key,value] of Object.entries({d:edgeCache.get(id),stroke:'currentColor','stroke-width':'.65',opacity:'.82',fill:'none'}))trace.setAttribute(key,value);
  layer.append(trace);$('detail-drawing-title').textContent=parts[id].title+' · projected model edges';
}
const pins={impeller:[-340,390,24],casing:[-320,459,-191],cover:[-452,282,10],
  shaft:[-116,282,15],seal:[-168,313,0],bearings:[-60,315,10],coupling:[26,326,12],motor:[212,392,51],base:[380,43,184]};
function selectPart(id){
  state.part=id;partPicker.value=id;const p=parts[id];
  $('part-title').textContent=p.title;$('part-description').textContent=p.description;
  $('measure-label').textContent=p.measure;$('dimensions').textContent=p.size;$('material').textContent=p.material;
  $('pin-label').textContent=p.title;
  $('part-note').textContent=state.view==='cutaway'&&id==='cover'?'The suction cover is removed in this view. Select Assembled or Exploded to inspect it in position.':
    state.view==='assembled'&&['impeller','seal','shaft','coupling'].includes(id)?'Select Cutaway or Exploded to see the internal detail.':'';
  drawPartEdges(id);invalidate();
}
function drawPin(){
  const visible=rig.groups[state.part].visible&&!(state.view==='assembled'&&['impeller','seal','shaft','coupling'].includes(state.part));
  const point=rig.groups[state.part].localToWorld(new T.Vector3(...pins[state.part])).project(camera);
  const width=container.clientWidth,height=container.clientHeight;
  const x=(point.x*.5+.5)*width,y=(.5-point.y*.5)*height;
  const pin=$('pin');pin.hidden=!visible||point.z<-1||point.z>1||x<0||y<24||x>width-25||y>height-35;
  if(pin.hidden)return;
  pin.style.left=x+'px';pin.style.top=y+'px';
  pin.style.flexDirection=x>width-110?'row-reverse':'row';
  pin.style.transform=x>width-110?'translate(calc(-100% + 5px),-50%)':'translate(-5px,-50%)';
}
function setRepresentation(mode){
  state.view=mode;rig.setView(mode);
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===mode)));
  $('view-label').textContent=mode[0].toUpperCase()+mode.slice(1);selectPart(state.part);
}
function cameraPose(id){
  if(!controls)return;
  const direction=new T.Vector3(...({oblique:[-1.15,.47,1.24],front:[-1,.025,.018],plan:[0,1,.0001]}[id]));
  controls.target.set(-28,170,0);
  camera.up.set(0,1,0);camera.position.copy(controls.target).addScaledVector(direction.normalize(),2300);
  camera.zoom=1;camera.updateProjectionMatrix();controls.update();invalidate();
}
function driveUI(){
  const sample=driveReading(state.drive);
  $('drive-state').textContent=sample.label;$('rpm').textContent=sample.rpm===null?'—':sample.rpm.toLocaleString('en-US')+' rpm';
  $('sample-age').textContent=sample.age+' · synthetic fixture time.';
  $('motion').textContent=reduced.matches?'Reduced motion':state.play?'Pause motion':'Play motion';
  $('motion').disabled=reduced.matches||!renderer;
  canvas.dataset.drive=state.drive;last=0;invalidate();
}
function invalidate(){if(renderer&&!frame&&!document.hidden)frame=requestAnimationFrame(draw);}
function draw(now){
  frame=0;if(!renderer||document.hidden)return;
  const sample=driveReading(state.drive),moving=state.play&&!reduced.matches&&sample.speed!==0;
  const elapsed=last?Math.min((now-last)/1000,.08):0;last=now;
  if(moving)for(const object of rig.spin)object.rotation.x=(object.rotation.x+sample.speed*elapsed)%(Math.PI*2);
  rig.group.updateMatrixWorld(true);drawPin();renderer.render(scene,camera);
  if(moving)invalidate();
}
function resize(){
  if(!renderer)return;
  const w=container.clientWidth,h=container.clientHeight,aspect=w/h;
  const width=Math.max(1440,705*aspect);camera.left=-width/2;camera.right=width/2;camera.top=width/aspect/2;camera.bottom=-camera.top;
  camera.updateProjectionMatrix();renderer.setSize(w,h,false);invalidate();
}
function showFallback(text){
  $('canvas-note').hidden=false;$('canvas-note').textContent=text;
  $('reset').disabled=true;$('camera').disabled=true;$('motion').disabled=true;$('pin').hidden=true;
}
paintTheme(initialTheme);
themePicker.addEventListener('click',()=>paintTheme(theme==='light'?'dark':'light'));
partPicker.addEventListener('change',()=>selectPart(partPicker.value));
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>setRepresentation(b.dataset.view)));
$('drive').addEventListener('change',e=>{state.drive=e.target.value;driveUI();});
$('motion').addEventListener('click',()=>{state.play=!state.play;driveUI();});
reduced.addEventListener('change',driveUI);
$('camera').addEventListener('change',e=>cameraPose(e.target.value));
$('reset').addEventListener('click',()=>{$('camera').value='oblique';cameraPose('oblique');});
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;
  const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.04);
  scene.environment=environment.texture;scene.environmentIntensity=.58;room.dispose();pmrem.dispose();
  scene.add(new T.HemisphereLight(0xe8f8ff,0x655c50,.55));
  const key=new T.DirectionalLight(0xfff0d8,2.2);key.position.set(-750,1300,660);scene.add(key);
  key.castShadow=true;key.shadow.mapSize.set(1536,1536);Object.assign(key.shadow.camera,{left:-1000,right:1000,top:900,bottom:-900,near:50,far:3000});
  key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=1.4;key.shadow.bias=-.00018;
  const rim=new T.DirectionalLight(0xb3e5ff,1.45);rim.position.set(340,550,-770);scene.add(rim);
  controls=new OrbitControls(camera,canvas);controls.enablePan=false;controls.enableDamping=false;
  controls.minZoom=.64;controls.maxZoom=3.1;controls.maxPolarAngle=Math.PI*.488;
  controls.addEventListener('change',invalidate);
  resize();cameraPose('oblique');new ResizeObserver(resize).observe(container);
  const ray=new T.Raycaster();let start;
  canvas.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY];});
  canvas.addEventListener('pointerup',e=>{
    if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
    const hits=ray.intersectObjects(Object.values(rig.groups).filter(g=>g.visible),true);
    for(const hit of hits){let n=hit.object,hidden=false,id;
      while(n){if(!n.visible)hidden=true;if(n.parent===rig.group)id=n.name;n=n.parent;}
      if(id&&!hidden){selectPart(id);break;}
    }
  });
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-','Home'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='Home'){$('reset').click();return;}
    if(['=','+','-'].includes(e.key)){camera.zoom=T.MathUtils.clamp(camera.zoom*(e.key==='-'?.88:1.14),controls.minZoom,controls.maxZoom);camera.updateProjectionMatrix();}
    else{const polar=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      polar.theta+=e.key==='ArrowLeft'?-.13:e.key==='ArrowRight'?.13:0;
      polar.phi=T.MathUtils.clamp(polar.phi+(e.key==='ArrowUp'?-.1:e.key==='ArrowDown'?.1:0),.01,controls.maxPolarAngle);
      camera.position.copy(controls.target).add(new T.Vector3().setFromSpherical(polar));
    }controls.update();invalidate();
  });
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(frame);frame=0;showFallback('3D rendering was interrupted. Inspect each component below or reload to restore the model.');renderer=null;});
  document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden){cancelAnimationFrame(frame);frame=0;}else invalidate();});
  // Read-only measurements from the same scene that is painted to this canvas.
  canvas.getModelSnapshot=()=>({unit:'mm',view:state.view,part:state.part,shaftAngleRad:rig.spin[0].rotation.x,
    camera:camera.position.toArray(),zoom:camera.zoom,drawCalls:renderer?.info.render.calls??0,
    bounds:Object.fromEntries(Object.entries(rig.measures).map(([k,m])=>[k,new T.Box3().setFromObject(m,true).getSize(new T.Vector3()).toArray()])),
    vaneCount:rig.groups.impeller.getObjectByName('Swept vane 7')?rig.spin[0].children.filter(v=>v.name.startsWith('Swept vane')).length:0});
}catch{renderer=null;showFallback('3D rendering is unavailable. Select a component for its dimensioned description and projected outline.');}
setRepresentation('cutaway');driveUI();
