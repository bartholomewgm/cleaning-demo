import * as T from './three.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const ink=0x263244, violet=0x536778, cream=0xd6e0e9, skin=0xd8a078;
const radians=(n)=>n*Math.PI/180;

function material(color, roughness=.66) {
  return new T.MeshStandardMaterial({color,roughness});
}
function mesh(parent,geometry,color,x,y,z) {
  const shape=new T.Mesh(geometry,material(color));
  shape.position.set(x,y,z);
  shape.castShadow=true;
  shape.receiveShadow=true;
  parent.add(shape);
  return shape;
}
function box(parent,w,h,d,color,x,y,z,r=.08) {
  r=Math.min(r,w/3,h/3,d/3);
  const a=w/2-r,b=h/2-r,s=new T.Shape();
  s.moveTo(-a,-b-r); s.lineTo(a,-b-r); s.quadraticCurveTo(a+r,-b-r,a+r,-b);
  s.lineTo(a+r,b); s.quadraticCurveTo(a+r,b+r,a,b+r); s.lineTo(-a,b+r);
  s.quadraticCurveTo(-a-r,b+r,-a-r,b); s.lineTo(-a-r,-b); s.quadraticCurveTo(-a-r,-b-r,-a,-b-r);
  const geometry=new T.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:r*.45,bevelThickness:r,bevelSegments:2,steps:1,curveSegments:5});
  geometry.translate(0,0,-(d-2*r)/2);
  return mesh(parent,geometry,color,x,y,z);
}
function shell(parent,sections,color) {
  const vertices=[], indices=[], segments=48;
  const shape=new T.CatmullRomCurve3(sections.map(([x,low,high])=>new T.Vector3(x,low,high)));
  const widths=new T.CatmullRomCurve3(sections.map(([x,, ,wide])=>new T.Vector3(x,wide,0)));
  const rings=sections.length*6;
  for(let n=0;n<=rings;n++){
    const {x,y:low,z:high}=shape.getPoint(n/rings);
    const wide=widths.getPoint(n/rings).y;
    for(let i=0;i<segments;i++){
      const angle=i*Math.PI*2/segments;
      const rounded=(value)=>Math.sign(value)*Math.abs(value)**.65;
      vertices.push(x,(low+high)/2+rounded(Math.sin(angle))*(high-low)/2,rounded(Math.cos(angle))*wide);
    }
  }
  for(let n=0;n<rings;n++)for(let i=0;i<segments;i++){
    const a=n*segments+i,b=n*segments+(i+1)%segments;
    indices.push(a,a+segments,b,b,a+segments,b+segments);
  }
  for(let i=1;i<segments-1;i++){
    indices.push(0,i,i+1);
    const end=rings*segments;
    indices.push(end,end+i+1,end+i);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const part=mesh(parent,geo,color,0,0,0);
  part.material=new T.MeshPhysicalMaterial({
    color,roughness:.31,metalness:.20,clearcoat:.65,clearcoatRoughness:.29,side:T.DoubleSide,
  });
  return part;
}
function sphere(parent,r,color,x,y,z,scale=[1,1,1]) {
  const shape=mesh(parent,new T.SphereGeometry(r,20,14),color,x,y,z);
  shape.scale.set(...scale);
  return shape;
}
function cylinder(parent,r,h,color,x,y,z) {
  return mesh(parent,new T.CylinderGeometry(r,r,h,24),color,x,y,z);
}
function rod(parent,r,color) {
  return mesh(parent,new T.CapsuleGeometry(r,1-2*r,5,14),color,0,0,0);
}
function placeRod(rod,a,b) {
  const direction=new T.Vector3().subVectors(b,a);
  rod.position.copy(a).addScaledVector(direction,.5);
  rod.scale.y=direction.length();
  rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize());
}
function worker(scene,shirt) {
  const g=new T.Group(); scene.add(g);
  sphere(g,.27,shirt,0,1.10,0,[.78,1.12,.57]);
  sphere(g,.20,ink,0,.865,0,[.94,.76,.70]);
  box(g,.25,.23,.13,ink,0,1.06,.105,.05);
  for(const x of [-.09,.09])box(g,.036,.16,.04,ink,x,1.23,.126,.012);
  cylinder(g,.069,.10,skin,0,1.39,0);
  sphere(g,.153,skin,0,1.52,0,[.96,1.18,1]);
  sphere(g,.146,ink,0,1.60,-.035,[1.02,.72,1.02]);
  const crown=sphere(g,.159,shirt,0,1.658,.002,[1.04,.46,1]);
  crown.rotation.x=.1;
  box(g,.22,.025,.13,shirt,0,1.641,.133,.012);
  for(const x of [-.137,.137])sphere(g,.037,skin,x,1.51,-.015,[.6,1,.75]);
  for(const x of [-.051,.051])sphere(g,.012,ink,x,1.535,.137,[.83,.83,.68]);
  sphere(g,.028,skin,0,1.49,.143,[.67,.88,1]);
  const torso=new T.Group();
  for(const child of [...g.children])torso.add(child);
  g.add(torso);
  const waist=new T.Vector3(0,.84,0);
  const thighs=[rod(g,.085,ink),rod(g,.085,ink)];
  const shins=[rod(g,.069,ink),rod(g,.069,ink)];
  const shoes=Array.from({length:2},()=>{
    const shoe=new T.Group();g.add(shoe);
    box(shoe,.16,.079,.28,0x29313a,0,.016,.045,.03);
    box(shoe,.166,.024,.285,0xd4dae0,0,-.021,.045,.011);
    return shoe;
  });
  function arm(side){
    const upper=rod(torso,.066,shirt),lower=rod(torso,.051,skin);
    const hand=sphere(torso,.065,skin,0,0,0,[.82,1,.80]);
    const shoulder=new T.Vector3(.172*side,1.255,.008);
    const humerus=.31,forearm=.285;
    return target=>{
      const requested=target ? torso.worldToLocal(target.clone()) : new T.Vector3(.227*side,.716,.036);
      const axis=requested.clone().sub(shoulder);
      const distance=T.MathUtils.clamp(axis.length(),.073,.565);
      axis.normalize();
      const wrist=shoulder.clone().addScaledVector(axis,distance);
      const along=(humerus*humerus-forearm*forearm+distance*distance)/(2*distance);
      const outward=new T.Vector3(.45*side,-1,-.28);
      outward.addScaledVector(axis,-outward.dot(axis)).normalize();
      const elbow=shoulder.clone().addScaledVector(axis,along)
        .addScaledVector(outward,Math.sqrt(Math.max(0,humerus*humerus-along*along)));
      placeRod(upper,shoulder,elbow);
      placeRod(lower,elbow,wrist);
      hand.position.copy(wrist);
      return torso.localToWorld(wrist);
    };
  }
  const right=arm(1),left=arm(-1);
  return (position,facing,reach,grip,brace)=>{
    g.position.copy(position);g.rotation.y=facing;
    torso.rotation.x=.14+.26*reach;
    torso.position.copy(waist).sub(waist.clone().applyEuler(torso.rotation));
    g.updateMatrixWorld(true);
    for(let i=0;i<2;i++){
      const side=i ? .12 : -.12;
      const toe=new T.Vector3(side,.052,i?.095:-.095);
      const knee=new T.Vector3(side,.44,.10+toe.z*.44+.035*reach);
      placeRod(thighs[i],new T.Vector3(side,.83,0),knee);
      placeRod(shins[i],knee,toe);
      shoes[i].position.copy(toe);
    }
    return {rightHand:right(grip),leftHand:left(brace)};
  };
}
function extractor(scene,x,z) {
  box(scene,.56,.34,.43,violet,x,.235,z);
  box(scene,.39,.09,.26,cream,x,.43,z);
  for(const i of [-1,1]) {
    const wheel=cylinder(scene,.11,.08,ink,x+i*.27,.12,z+.08);
    wheel.rotation.z=Math.PI/2;
  }
}
function hose(scene) {
  const sections=Array.from({length:12},()=>rod(scene,.026,0x2d343b));
  return (from,to)=>{
    const start=from.clone().lerp(to,.17);
    const end=from.clone().lerp(to,.69);
    start.y=.18;end.y=.16;start.z+=.24;end.z+=.23;
    const curve=new T.CubicBezierCurve3(from,start,end,to);
    for(let i=0;i<sections.length;i++)placeRod(sections[i],curve.getPoint(i/sections.length),curve.getPoint((i+1.14)/sections.length));
  };
}
function studio(canvas,home) {
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.18;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(35,1,.1,65);
  const angles={yaw:home?.74:.53,pitch:home?.49:.38};
  const initial={...angles};
  const target=new T.Vector3(0,.73,0);
  let pointer;
  const reset=()=>{Object.assign(angles,initial);refresh();};
  function turn(dx,dy){
    angles.yaw-=dx*.009;
    angles.pitch=T.MathUtils.clamp(angles.pitch+dy*.007,.14,.99);
    if(!playing)refresh();
  }
  canvas.tabIndex=0;
  canvas.addEventListener('keydown',event=>{
    const moves={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,14],ArrowDown:[0,-14]};
    const delta=moves[event.key];
    if(delta){event.preventDefault();turn(...delta);}
    if(event.key==='Home'){event.preventDefault();reset();}
  });
  canvas.addEventListener('pointerdown',event=>{
    if(!event.isPrimary||event.button!==0)return;
    pointer={id:event.pointerId,x:event.clientX,y:event.clientY};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if(pointer?.id!==event.pointerId)return;
    turn(event.clientX-pointer.x,event.clientY-pointer.y);
    pointer.x=event.clientX;pointer.y=event.clientY;
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture']){
    canvas.addEventListener(event,()=>{pointer=undefined;});
  }
  scene.add(new T.HemisphereLight(0xf0f7ff,0x778497,1.83));
  const key=new T.DirectionalLight(0xffe6ce,3.3);
  key.position.set(-4,8,4);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-5,right:5,bottom:-5,top:5,near:.1,far:20});
  key.shadow.normalBias=.035;
  scene.add(key);
  const rim=new T.DirectionalLight(0xb2d4ff,2.1);rim.position.set(1,4,-4);scene.add(rim);
  const stage=mesh(scene,new T.CylinderGeometry(3.21,3.28,.13,80),home?0x9ba7ae:0x657785,0,-.078,0);
  stage.castShadow=false;
  const resize=()=>{
    if(!canvas.clientWidth||!canvas.clientHeight) return;
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    camera.aspect=canvas.clientWidth/canvas.clientHeight;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();
  return {scene,render(){
    const radius=10.4;
    camera.position.set(radius*Math.sin(angles.yaw)*Math.cos(angles.pitch),
      target.y+radius*Math.sin(angles.pitch),radius*Math.cos(angles.yaw)*Math.cos(angles.pitch));
    camera.lookAt(target);
    renderer.render(scene,camera);
  }};
}
function garage(scene) {
  const car=0x2a667a, trim=0x25313c, glass=0x577483;
  shell(scene,[[-2.15,.42,.71,.67],[-2.08,.38,.84,.83],[-1.88,.37,.88,.93],[-1.36,.41,.88,.97],[.75,.41,.87,.96],[1.64,.39,.88,.97],[2.07,.42,.82,.86],[2.18,.48,.73,.68]],car);
  shell(scene,[[.53,.78,1.06,.84],[.92,.80,1.05,.90],[1.63,.8,1.00,.92],[2.01,.79,.93,.84],[2.16,.71,.83,.68]],car);
  shell(scene,[[-2.08,.74,.92,.78],[-1.92,.75,1.04,.88],[-1.34,.75,1.13,.91]],car);
  shell(scene,[[-1.39,1.53,1.60,.53],[-1.08,1.63,1.74,.65],[-.65,1.67,1.78,.71],[-.03,1.67,1.78,.69],[.39,1.58,1.70,.57]],car);
  box(scene,1.62,.49,.075,glass,-.46,1.39,-.77).rotation.x=.20;
  const windscreen=box(scene,.043,.71,1.40,glass,.52,1.36,0);
  windscreen.rotation.z=radians(36);
  windscreen.material.roughness=.20;
  box(scene,.048,.037,1.34,trim,.71,1.09,0);
  box(scene,.045,.03,1.32,trim,.34,1.64,0);
  box(scene,.077,.54,1.35,glass,-1.30,1.36,0).rotation.z=radians(-22);
  box(scene,1.62,.07,.07,0xd9dde0,-.40,1.09,-.87);
  box(scene,.37,.13,1.43,trim,2.01,.62,0);
  box(scene,.051,.15,.87,0x15191d,2.16,.78,0,.04);
  for(let strip=0;strip<4;strip++)box(scene,.017,.012,.67,0x82858a,2.187,.725+strip*.029,0,.005);
  box(scene,.027,.063,.33,0xdfe3e5,2.187,.64,0,.015);
  box(scene,.075,.085,1.31,trim,-2.14,.56,0);
  for(const x of [-1.46,1.36])for(const z of [-.93,.93]){
    cylinder(scene,.404,.24,0x21242a,x,.41,z).rotation.x=Math.PI/2;
    const sign=Math.sign(z);
    cylinder(scene,.306,.025,0x121418,x,.41,z+sign*.129).rotation.x=Math.PI/2;
    cylinder(scene,.267,.021,0x828a91,x,.41,z+sign*.15).rotation.x=Math.PI/2;
    cylinder(scene,.225,.025,0x252b30,x,.41,z+sign*.165).rotation.x=Math.PI/2;
    for(let i=0;i<5;i++){
      const angle=i*Math.PI*2/5;
      const spoke=box(scene,.055,.20,.018,0xd4d8dc,x+Math.sin(angle)*.108,.41+Math.cos(angle)*.108,z+sign*.186,.012);
      spoke.rotation.z=-angle;
    }
    cylinder(scene,.071,.02,0xc0c7ca,x,.41,z+sign*.199).rotation.x=Math.PI/2;
  }
  for(const sign of [-1,1]){
    const lamp=box(scene,.13,.079,.43,0xc0d8e2,2.062,.845,sign*.55,.018);
    lamp.rotation.y=sign*.25;
    box(scene,.024,.017,.32,0xc7e8f4,2.134,.861,sign*.54,.006);
    box(scene,.073,.12,.40,0xbb3541,-2.08,.82,sign*.57);
    box(scene,.09,.027,.29,0xf5a7a4,-2.116,.844,sign*.56);
    box(scene,.63,.39,.075,car,-1.14,.87,sign*.89).rotation.z=-.03;
  }
  box(scene,.105,.086,.20,trim,.66,1.25,-.97);
  box(scene,.23,.13,.17,car,.59,1.28,-1.09);
  box(scene,.65,.1,.79,trim,.41,1.05,.11);
  const steering=mesh(scene,new T.TorusGeometry(.117,.023,9,24),trim,.24,1.18,.10);
  steering.rotation.y=Math.PI/2;
  for(const z of [-.42,.42]){
    box(scene,.65,.16,.61,0xbb815c,-.16,.96,z,.073);
    box(scene,.16,.56,.58,0xb7825d,-.49,1.20,z,.073).rotation.z=radians(13);
    box(scene,.12,.18,.32,0xba8360,-.57,1.51,z,.05);
    for(const edge of [-.25,.25])box(scene,.53,.067,.085,0xc99470,-.16,1.035,z+edge,.029);
  }
  box(scene,.47,.12,.19,trim,-.10,.99,0,.046);
  for(const x of [-1.25,.65]) box(scene,.12,.68,.13,car,x,1.38,.83);
  const door=new T.Group(); door.position.set(.66,.91,.92); door.rotation.y=radians(79);scene.add(door);
  box(door,1.16,.47,.101,car,-.57,.045,0,.061);
  box(door,1.08,.36,.065,0x454954,-.57,.095,-.047);
  box(door,.61,.09,.075,0x67636a,-.54,.08,-.09);
  box(door,.25,.045,.02,0xd8d9dc,-.78,.17,-.124);
  box(door,.18,.12,.16,car,-.12,.34,.079);
  box(door,1.10,.09,.085,trim,-.55,.54,0);
  box(door,.08,.54,.085,trim,-1.09,.27,0);
  box(door,.08,.50,.085,trim,-.07,.27,0);
  box(door,.26,.055,.12,0xdfd1f6,-.78,.13,.067);
  extractor(scene,-1.59,1.65);
  const move=worker(scene,0xb94a40);
  const tool=box(scene,.19,.075,.22,0xf1e8ff,0,0,0);
  const handle=rod(scene,.05,trim);
  const flex=hose(scene);
  const marks=Array.from({length:6},(_,i)=>sphere(scene,.053,0x7d638b,-.39+i*.09,1.094,.49+(i%2)*.12,[1,.12,.78]));
  return time=>{
    const phase=(time%6)/6;
    const pass=Math.min(2,Math.floor(phase*3));
    const progress=(phase*3)%1;
    const push=T.MathUtils.smoothstep(progress,.08,.54);
    const pull=T.MathUtils.smoothstep(progress,.66,.97);
    const reach=push-pull;
    const x=-.30+.23*(1-Math.cos(phase*Math.PI*2))/2;
    const tip=new T.Vector3(x,1.063,.69-.24*reach);
    const grip=tip.clone().add(new T.Vector3(0,.24,.31));
    const brace=new T.Vector3(-.50,.98,1.00);
    const {rightHand:hand}=move(new T.Vector3(-.24,0,1.36),Math.PI*.98,reach,grip,brace);
    tool.position.copy(tip);placeRod(handle,tip,hand);
    flex(new T.Vector3(-1.59,.33,1.65),hand);
    marks.forEach((mark,i)=>{
      const lane=Math.min(2,Math.floor(i/2));
      mark.visible=pass<lane||(pass===lane&&push<(i%2?.54:.27));
    });
  };
}
function room(scene) {
  box(scene,5.1,.13,3.8,0xe9ca99,0,.02,0);
  for(let i=0;i<10;i++){
    const z=-1.636+i*.355;
    for(let j=0;j<3;j++){
      const offsets=i%2?[.85,1.79,2.24]:[.5,1.48,2.23];
      const min=j?offsets[j-1]*2-2.5:-2.48;
      const max=j===2?2.48:offsets[j]*2-2.5;
      box(scene,max-min-.016,.014,.337,[0xcbab82,0xd7b68f,0xdbbc94,0xe1c6a1][(i*7+j)%4],(min+max)/2,.089,z,.005);
    }
  }
  box(scene,5.05,2.4,.15,0xced3ca,0,1.22,-1.87);
  box(scene,.15,2.4,3.8,0xb6c4be,-2.48,1.22,0);
  box(scene,4.87,.094,.035,0xe6e1d7,0,.142,-1.785,.01);
  box(scene,.035,.094,3.61,0xe6e1d7,-2.39,.142,-.02,.01);
  box(scene,1.33,.93,.08,0xe9e9df,.55,1.63,-1.765);
  box(scene,1.37,.055,.14,0xe4dbce,.55,1.166,-1.72,.014);
  for(const x of [.28,.82]) box(scene,.47,.65,.06,0x98b8ca,x,1.63,-1.724);
  for(const x of [-1.55,.04])for(const z of [-1.52,-.96])cylinder(scene,.035,.15,0x5f4b39,x,.19,z);
  box(scene,1.94,.39,.81,0x526b67,-.75,.39,-1.23,.15);
  box(scene,.38,.55,.055,0x62656a,-1.37,1.23,-1.76,.015);
  box(scene,.31,.48,.041,0xe9dccc,-1.37,1.23,-1.723,.015);
  box(scene,.27,.39,.055,0x62656a,-.89,1.20,-1.76,.015);
  box(scene,.21,.33,.041,0xb9c6b3,-.89,1.20,-1.723,.015);
  for(const x of [-1.24,-.56]){
    const cushion=box(scene,.37,.37,.12,x<-.9?0xd4b68d:0xd9d3c3,x,.92,-1.31,.1);
    cushion.rotation.x=-.19;cushion.rotation.z=x<-.9?.18:-.14;
  }
  cylinder(scene,.045,1.42,0x616268,1.97,.78,-.66);
  cylinder(scene,.18,.07,0x616268,1.97,.129,-.66);
  mesh(scene,new T.CylinderGeometry(.15,.26,.29,30),0xe5d6b7,1.97,1.48,-.66);
  box(scene,1.96,.79,.25,0x688680,-.75,.63,-1.58);
  for(const x of [-1.63,.13]) box(scene,.25,.55,.84,0x66847e,x,.50,-1.24);
  for(const x of [-1.12,-.38]) box(scene,.66,.146,.52,0x79968d,x,.66,-1.19);
  cylinder(scene,.25,.41,0xc18665,1.76,.29,-1.30);
  for(let i=0;i<5;i++){
    const leaf=sphere(scene,.22,i%2?0x6d9959:0x4e814e,1.76+Math.sin(i*2)*.16,.58+i*.08,-1.3+Math.cos(i*2)*.17,[.64,1.23,.43]);
    leaf.rotation.z=Math.sin(i*2)*.58;
  }
  box(scene,2.93,.035,1.64,0x8a6b55,.13,.11,.60,.015);
  box(scene,2.74,.026,1.44,0xc8ad93,.13,.135,.60,.01);
  for(const z of [-.085,1.285])box(scene,2.72,.009,.023,0xb28e74,.13,.153,z,.004);
  for(const x of [-1.208,1.468])box(scene,.024,.009,1.39,0xb28e74,x,.153,.60,.004);
  extractor(scene,-1.82,.47);
  const move=worker(scene,0xb94a40), flex=hose(scene);
  const head=box(scene,.31,.095,.23,0x674489,0,0,0);
  const pipe=rod(scene,.035,ink);
  const marks=Array.from({length:10},(_,i)=>sphere(scene,.046,0x85698c,-1.05+i*.24,.151,.60+Math.sin(i*3)*.13,[1,.13,.85]));
  return time=>{
    const phase=(time%7.5)/7.5;
    const sweep=Math.sin(phase*Math.PI*2);
    const stroke=(1-Math.cos(phase*Math.PI*6))/2;
    const tip=new T.Vector3(.13-sweep*.54,.192,1.04-.74*stroke);
    const leftGrip=new T.Vector3(.06-sweep*.19,.99,1.37-.17*stroke);
    const {leftHand:hand}=move(new T.Vector3(.08,.08,1.62),Math.PI,stroke,undefined,leftGrip);
    head.position.copy(tip);
    head.rotation.y=sweep*.19;
    placeRod(pipe,tip,hand);
    flex(new T.Vector3(-1.82,.33,.47),hand);
    const cleaned=Math.min(1,phase*1.35);
    marks.forEach((mark,i)=>mark.visible=cleaned<(i+1)/11);
  };
}
const scenes=[];
for(const canvas of document.querySelectorAll('.art canvas')){
  try {
    const home=canvas.id==='scene-home';
    const stage=studio(canvas,home);
    scenes.push({canvas,stage,update:home?room(stage.scene):garage(stage.scene)});
  } catch {
    canvas.hidden=true;
    const message=document.createElement('p');
    message.className='scene-fallback';
    message.textContent='Для просмотра 3D-сцены нужен браузер с WebGL.';
    canvas.after(message);
    canvas.parentElement.querySelector('.scene-tools').hidden=true;
  }
}
let elapsed=0,previous,playing=!motion.matches,frame;
function render(now){
  if(playing&&previous!==undefined) elapsed+=Math.min(now-previous,50)/1000;
  previous=now;
  for(const {canvas,stage,update} of scenes){
    if(canvas.closest('[hidden]')) continue;
    update(playing||elapsed?elapsed:1.32);
    stage.render();
  }
  if(playing) frame=requestAnimationFrame(render);
}
function refresh(){
  cancelAnimationFrame(frame);previous=undefined;frame=requestAnimationFrame(render);
}
motion.addEventListener('change',()=>{playing=!motion.matches;refresh()});
for(const tab of document.querySelectorAll('[role=tab]')){
  tab.addEventListener('click',refresh);tab.addEventListener('focus',refresh);
}
window.addEventListener('resize',refresh);
window.addEventListener('hashchange',refresh);
refresh();
