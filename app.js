import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const components = [
  {id:"shell",name:"Reinforced shell",icon:"▱",group:"structure",layer:"EXTERIOR / 01",description:"A folded, textured fibreboard enclosure with reinforced corners.",purpose:"Protects the assembly and provides the sorting body.",how:"Load is carried through folded geometry and an internal metal frame.",connections:"Frame, brackets, lid",power:"None",material:"Multi-ply recycled cardboard",position:"Outer enclosure"},
  {id:"lid",name:"Automatic lift lid",icon:"⌃",group:"structure",layer:"ACCESS / 02",description:"A lightweight hinged lid with a pivoting metal linkage.",purpose:"Provides controlled hands-free access.",how:"The servo rotates the linkage to raise or lower the lid.",connections:"Servo, hinges, ultrasonic sensor",power:"Servo supply: 5–6 V DC",material:"Cardboard skin + steel hinge",position:"Top, upper center"},
  {id:"frame",name:"Aluminum support frame",icon:"⌗",group:"structure",layer:"STRUCTURE / 03",description:"A lightweight internal skeleton with removable fasteners.",purpose:"Keeps the enclosure square and mounts the mechanism.",how:"Carries loads around the cardboard shell.",connections:"Shell, hinges, compartments",power:"None",material:"Anodized aluminum",position:"Inside perimeter"},
  {id:"compartments",name:"Dual recycling bays",icon:"▤",group:"structure",layer:"SORTING / 04",description:"Two removable polymer tubs separated by a central guide.",purpose:"Separates paper/plastic from mixed recycling.",how:"The sorter gate guides incoming waste into the selected bay.",connections:"Frame, sorting gate, lid",power:"None",material:"Recycled ABS / HDPE",position:"Lower interior"},
  {id:"hinges",name:"Metal hinge brackets",icon:"⊓",group:"structure",layer:"HARDWARE / 05",description:"Formed stainless brackets and precision hinge pins.",purpose:"Guide lid motion and carry hinge loads.",how:"Pivot pins constrain lateral movement while the servo linkage rotates.",connections:"Lid, frame, servo",power:"None",material:"Stainless steel",position:"Rear upper left/right"},
  {id:"sorting",name:"Sorting gate",icon:"↔",group:"structure",layer:"SORTING / 06",description:"A motorized separator between the two receiving bays.",purpose:"Routes waste to the selected compartment.",how:"A small actuator shifts the gate left or right.",connections:"Servo channel, controller, bays",power:"5 V actuator supply",material:"ABS polymer",position:"Upper interior, center"},
  {id:"ultrasonic",name:"Ultrasonic sensor",icon:"◎",group:"electronics",layer:"SENSING / 07",description:"A paired transducer for echo-based distance measurement.",purpose:"Detects a hand or object near the lid.",how:"The board sends a pulse and measures the reflected echo time.",connections:"Control board TRIG/ECHO",power:"5 V DC, 15 mA",material:"PCB + acoustic transducers",position:"Front upper panel"},
  {id:"servo",name:"Lid servo motor",icon:"↻",group:"electronics",layer:"ACTUATION / 08",description:"A geared positional motor with a short drive linkage.",purpose:"Raises and lowers the automatic lid.",how:"Receives PWM and moves to the commanded angle.",connections:"Controller PWM, lid linkage",power:"5–6 V DC, 500 mA peak",material:"DC motor + steel gears",position:"Rear upper interior"},
  {id:"arduino",name:"Control board",icon:"▦",group:"electronics",layer:"CONTROL / 09",description:"A removable microcontroller board for local automation.",purpose:"Reads sensors and coordinates actuator outputs.",how:"Runs threshold, timing and safety logic from the sensor inputs.",connections:"Sensor, servo, supply",power:"5 V DC, 100 mA",material:"FR-4 PCB + components",position:"Rear control enclosure"},
  {id:"wiring",name:"Signal & power harness",icon:"⌁",group:"electronics",layer:"CONNECTIONS / 10",description:"Colour-coded insulated conductors and keyed plugs.",purpose:"Routes power and control signals between modules.",how:"Low-voltage paths connect the board to sensing and motion parts.",connections:"Board, sensor, servo, supply",power:"5 V DC bus",material:"Copper + PVC insulation",position:"Inside rear/right wall"},
  {id:"capacity",name:"Bay level sensor",icon:"◫",group:"electronics",layer:"MONITOR / 11",description:"A pair of reflective or ultrasonic fill-level indicators.",purpose:"Monitors approximate bay capacity.",how:"Sensors measure reflected distance above each waste bay.",connections:"Control board, dual bays",power:"5 V DC, 20 mA",material:"Optical sensor + PCB",position:"Upper rear of each bay"}
];

const stage = document.querySelector("#model-stage");
const canvas = document.querySelector("#three-canvas");
const xrayToggle = document.querySelector("#xray-toggle");
const viewState = document.querySelector("#view-state");
const stageNote = document.querySelector("#stage-note");
let selectedId = null;
let shellObjects = [];
let internalObjects = [];
let lidGroup, sortingGate, sensorRing, boardGroup;
let capacityLevel = {paper:32,mixed:48};
const shellMaterials = new WeakMap();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a231e);
scene.fog = new THREE.Fog(0x1a231e, 8, 16);

const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(5.8,4.2,7.2);

const renderer = new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const controls = new OrbitControls(camera,canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 4;
controls.maxDistance = 13;
controls.minPolarAngle = 0.12;
controls.maxPolarAngle = Math.PI;
controls.target.set(0,1.55,0);

scene.add(new THREE.HemisphereLight(0xe6eee3,0x273229,1.8));
const key = new THREE.DirectionalLight(0xfff1d2,4.2);
key.position.set(5,8,6); key.castShadow=true;
key.shadow.mapSize.set(2048,2048); key.shadow.camera.left=-6; key.shadow.camera.right=6; key.shadow.camera.top=6; key.shadow.camera.bottom=-6;
scene.add(key);
const rim = new THREE.DirectionalLight(0x9abca6,2);
rim.position.set(-5,4,-5); scene.add(rim);

const floor = new THREE.Mesh(new THREE.CircleGeometry(5.2,64),new THREE.MeshStandardMaterial({color:0x172019,roughness:.82,metalness:.05}));
floor.rotation.x=-Math.PI/2; floor.position.y=-1.15; floor.receiveShadow=true; scene.add(floor);
const grid = new THREE.GridHelper(10,20,0x52624f,0x344139);
grid.position.y=-1.14; grid.material.transparent=true; grid.material.opacity=.32; scene.add(grid);

function canvasTexture(base,accent,speckled=false) {
  const c=document.createElement("canvas"); c.width=c.height=256;
  const ctx=c.getContext("2d"); ctx.fillStyle=base; ctx.fillRect(0,0,256,256);
  for(let i=0;i<650;i++){const x=Math.random()*256,y=Math.random()*256;ctx.fillStyle=speckled?(Math.random()>.5?"rgba(80,55,35,.10)":"rgba(255,246,220,.12)"):"rgba(255,255,255,.025)";ctx.fillRect(x,y,Math.random()*2+0.3,Math.random()*2+0.3);}
  if(speckled){ctx.strokeStyle=accent;ctx.globalAlpha=.12;for(let i=0;i<18;i++){ctx.beginPath();ctx.moveTo(Math.random()*256,Math.random()*256);ctx.lineTo(Math.random()*256,Math.random()*256);ctx.stroke();}}
  const tex=new THREE.CanvasTexture(c); tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(2,2); tex.colorSpace=THREE.SRGBColorSpace; return tex;
}
const cardboardTexture=canvasTexture("#b98a57","#6f4d32",true);
const cardboard=new THREE.MeshStandardMaterial({color:0xc69b68,map:cardboardTexture,roughness:.74,metalness:.02});
const cardboardEdge=new THREE.MeshStandardMaterial({color:0xa97849,roughness:.8});
const metal=new THREE.MeshStandardMaterial({color:0xb6bdb7,roughness:.28,metalness:.82});
const darkMetal=new THREE.MeshStandardMaterial({color:0x27332e,roughness:.35,metalness:.72});
const green=new THREE.MeshStandardMaterial({color:0x91a66d,roughness:.48,metalness:.05});
const blue=new THREE.MeshStandardMaterial({color:0x70a29a,roughness:.42,metalness:.05});
const plastic=new THREE.MeshStandardMaterial({color:0x26352f,roughness:.32,metalness:.18});
const boardMat=new THREE.MeshStandardMaterial({color:0x24533f,roughness:.45,metalness:.12});

function roundedBox(w,h,d,r,mat) {
  const shape=new THREE.Shape();
  const x=-w/2,y=-h/2;
  shape.moveTo(x+r,y);shape.lineTo(x+w-r,y);shape.quadraticCurveTo(x+w,y,x+w,y+r);shape.lineTo(x+w,y+h-r);shape.quadraticCurveTo(x+w,y+h,x+w-r,y+h);shape.lineTo(x+r,y+h);shape.quadraticCurveTo(x,y+h,x,y+h-r);shape.lineTo(x,y+r);shape.quadraticCurveTo(x,y,x+r,y);
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:r*.18,bevelThickness:r*.18});
  geometry.center(); return new THREE.Mesh(geometry,mat);
}
function tag(mesh,id,kind="shell"){mesh.userData.component=id;mesh.userData.kind=kind;internalObjects.push(mesh);return mesh;}
function addMesh(parent,mesh,id,kind){if(id){tag(mesh,id,kind);}parent.add(mesh);return mesh;}

const machine=new THREE.Group(); machine.position.y=-.95; scene.add(machine);

// Main reinforced fibreboard enclosure
const body=roundedBox(3.65,3.15,.22,.12,cardboard); body.position.set(0,1.58,.06); body.castShadow=true; body.receiveShadow=true; addMesh(machine,tag(body,"shell"),null,null);
const side=roundedBox(.22,3.15,2.55,.11,cardboard); side.position.set(1.72,1.58,-1.18); side.castShadow=true; side.receiveShadow=true; addMesh(machine,tag(side,"shell"),null,null);
const sideLeft=side.clone(); sideLeft.position.x=-1.72; machine.add(sideLeft); tag(sideLeft,"shell");
shellObjects.push(body,side,sideLeft);

// Lid assembly
lidGroup=new THREE.Group(); lidGroup.position.set(0,3.18,-.1);
const lid=roundedBox(3.45,.22,2.62,.12,cardboard); lid.position.set(0,.05,-.1); lid.rotation.x=.03; lid.castShadow=true;
addMesh(lidGroup,tag(lid,"lid"),null,null); shellObjects.push(lid);
for(const x of [-1.32,1.32]){const edge=new THREE.Mesh(new THREE.BoxGeometry(.09,.22,2.65),cardboardEdge);edge.position.set(x,.02,-.1);lidGroup.add(edge);}
machine.add(lidGroup);

// Internal frame
for(const x of [-1.48,1.48]){
  const post=new THREE.Mesh(new THREE.BoxGeometry(.09,2.55,.09),metal);post.position.set(x,1.45,-1.48);post.castShadow=true;addMesh(machine,post,"frame","internal");
}
for(const y of [.42,2.72]){
  for(const z of [-1.48,-.25]){
    const rail=new THREE.Mesh(new THREE.BoxGeometry(3.0,.09,.09),metal);rail.position.set(0,y,z);rail.castShadow=true;addMesh(machine,rail,"frame","internal");
  }
}
// Dual bays
const bayPaper=roundedBox(1.38,1.5,1.92,.1,blue);bayPaper.position.set(-.72,.6,-.72);bayPaper.castShadow=true;addMesh(machine,tag(bayPaper,"compartments","internal"),null,null);
const bayMixed=roundedBox(1.38,1.5,1.92,.1,green);bayMixed.position.set(.72,.6,-.72);bayMixed.castShadow=true;addMesh(machine,tag(bayMixed,"compartments","internal"),null,null);
// bay fill indicators
const paperFill=new THREE.Mesh(new THREE.BoxGeometry(1.2,.36,1.74),new THREE.MeshStandardMaterial({color:0x9bc2b4,roughness:.6,transparent:true,opacity:.8}));
paperFill.position.set(-.72,.34,-.72);machine.add(paperFill);tag(paperFill,"capacity","internal");
const mixedFill=paperFill.clone();mixedFill.material=new THREE.MeshStandardMaterial({color:0xb3bc85,roughness:.6,transparent:true,opacity:.8});mixedFill.position.x=.72;machine.add(mixedFill);tag(mixedFill,"capacity","internal");

// Sorting gate
sortingGate=new THREE.Group(); sortingGate.position.set(0,2.2,-1.65);
const gate=new THREE.Mesh(new THREE.BoxGeometry(1.6,.08,.85),plastic);gate.rotation.x=.12;gate.castShadow=true;sortingGate.add(tag(gate,"sorting","internal"));machine.add(sortingGate);

// Hinges and servo
for(const x of [-1.42,1.42]){
  const hinge=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.62,16),metal);hinge.rotation.z=Math.PI/2;hinge.position.set(x,3.05,-1.45);hinge.castShadow=true;addMesh(machine,hinge,"hinges","internal");
  const screw=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.012,12),darkMetal);screw.position.set(x,3.05,-1.13);screw.rotation.x=Math.PI/2;machine.add(screw);
}
const servo=new THREE.Mesh(roundedBox(.55,.38,.42,.06,plastic).geometry,plastic);servo.position.set(.95,2.74,-1.42);servo.castShadow=true;addMesh(machine,servo,"servo","internal");
const servoShaft=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.22,16),metal);servoShaft.rotation.z=Math.PI/2;servoShaft.position.set(.95,2.74,-1.12);addMesh(machine,servoShaft,"servo","internal");

// Sensor
const sensor=new THREE.Group(); sensor.position.set(-.9,2.82,.18);
for(const x of [-.16,.16]){
  const ring=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,.09,24),metal);ring.rotation.x=Math.PI/2;ring.position.x=x;sensor.add(ring);
  const face=new THREE.Mesh(new THREE.CircleGeometry(.085,24),new THREE.MeshStandardMaterial({color:0x182824,roughness:.3}));face.rotation.x=-Math.PI/2;face.position.set(x,-.055,.04);sensor.add(face);
}
sensorRing=sensor;machine.add(tag(sensor,"ultrasonic","internal"));

// Board
boardGroup=new THREE.Group();boardGroup.position.set(.72,1.55,-1.66);
const board=new THREE.Mesh(new THREE.BoxGeometry(.88,.58,.08),boardMat);board.castShadow=true;boardGroup.add(tag(board,"arduino","internal"));
for(let i=0;i<4;i++){const chip=new THREE.Mesh(new THREE.BoxGeometry(.12,.16,.05),darkMetal);chip.position.set(-.28+i*.17,.14,.06);boardGroup.add(chip);}
for(let i=0;i<5;i++){const pin=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.12,8),metal);pin.position.set(-.38+i*.19,-.32,.07);pin.rotation.z=Math.PI/2;boardGroup.add(pin);}
machine.add(boardGroup);

// Wiring
function tube(points,color,r=.018){
  const curve=new THREE.CatmullRomCurve3(points);const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,36,r,8,false),new THREE.MeshStandardMaterial({color,roughness:.38,metalness:.08}));
  addMesh(machine,mesh,"wiring","internal");mesh.castShadow=true;return mesh;
}
tube([new THREE.Vector3(-.9,2.78,.1),new THREE.Vector3(-.65,2.3,-.4),new THREE.Vector3(.72,1.68,-1.48)],0xe5a45d,.025);
tube([new THREE.Vector3(.95,2.7,-1.1),new THREE.Vector3(.72,2.2,-1.35),new THREE.Vector3(.72,1.7,-1.55)],0xdacb70,.025);
tube([new THREE.Vector3(.72,1.5,-1.5),new THREE.Vector3(.25,1.2,-1.5),new THREE.Vector3(-.9,1.1,-1.5)],0x6da58a,.02);

const allPickables=[];
machine.traverse(o=>{if(o.isMesh){o.castShadow=o.castShadow||false;o.receiveShadow=true;if(o.userData.component)allPickables.push(o);} });

function setXray(enabled){
  stage.classList.toggle("xray",enabled);
  xrayToggle.setAttribute("aria-pressed",String(enabled));viewState.textContent=enabled?"X-RAY / INTERNALS":"EXTERIOR";
  stageNote.textContent=enabled?"Internal assembly revealed · select a component":"Drag to rotate · scroll or pinch to zoom";
  for(const o of shellObjects){
    if(!shellMaterials.has(o))shellMaterials.set(o,o.material);
    o.material=enabled?new THREE.MeshPhysicalMaterial({color:0xaac5b2,transparent:true,opacity:.18,roughness:.12,metalness:.05,side:THREE.DoubleSide,depthWrite:false}):shellMaterials.get(o);
  }
  internalObjects.forEach(o=>{
    if(o.userData.kind==="internal") o.visible=enabled;
  });
  // lid, shell and external sensor remain external
  lid.visible=true;
  sensor.visible=enabled;
}
setXray(false);

const raycaster=new THREE.Raycaster();const pointer=new THREE.Vector2();
canvas.addEventListener("pointerup",event=>{
  if(event.target!==canvas)return;
  const rect=canvas.getBoundingClientRect();pointer.x=((event.clientX-rect.left)/rect.width)*2-1;pointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
  raycaster.setFromCamera(pointer,camera);const hits=raycaster.intersectObjects(machine.children,true);
  for(const hit of hits){let id=hit.object.userData.component;if(!id){let p=hit.object.parent;while(p&&p!==machine&&!id){id=p.userData.component;p=p.parent;} }if(id){selectComponent(id);break;}}
});

function selectComponent(id){
  const c=components.find(x=>x.id===id);if(!c)return;selectedId=id;
  if(["frame","compartments","hinges","ultrasonic","servo","arduino","wiring","sorting","capacity"].includes(id))setXray(true);
  document.querySelectorAll(".part-item").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.component===id)));
  document.querySelectorAll("#inventory-list .inventory-row").forEach(r=>r.classList.toggle("selected",r.dataset.component===id));
  machine.traverse(o=>{
    if(o.isMesh){o===o;o.userData.originalEmissive=o.userData.originalEmissive??(o.material?.emissive?.clone());if(o.userData.component===id&&o.material?.emissive)o.material.emissive.set(0x4d6641);}
  });
  document.querySelector("#detail-kicker").textContent=c.layer;
  document.querySelector("#detail-title").textContent=c.name;
  document.querySelector("#detail-index").textContent=String(components.indexOf(c)+1).padStart(2,"0");
  document.querySelector("#detail-description").textContent=c.description;
  document.querySelector("#detail-purpose").textContent=c.purpose;
  document.querySelector("#detail-how").textContent=c.how;
  document.querySelector("#detail-connections").textContent=c.connections;
  document.querySelector("#detail-power").textContent=c.power;
  document.querySelector("#detail-material").textContent=c.material;
  document.querySelector("#detail-position").textContent=c.position;
}

function createLists(){
  for(const c of components){
    const host=document.querySelector(c.group==="structure"?"#structure-list":"#electronics-list");
    const b=document.createElement("button");b.type="button";b.className="part-item";b.dataset.component=c.id;b.setAttribute("aria-pressed","false");
    b.innerHTML=`<span class="item-index">${String(components.indexOf(c)+1).padStart(2,"0")}</span><span class="item-icon">${c.icon}</span><span class="item-name">${c.name}</span><span class="item-chevron">›</span>`;
    b.addEventListener("click",()=>selectComponent(c.id));host.append(b);
  }
  const inv=document.querySelector("#inventory-list");
  components.forEach((c,i)=>{
    const r=document.createElement("button");r.type="button";r.className="inventory-row";r.dataset.component=c.id;
    r.innerHTML=`<span>${String(i+1).padStart(2,"0")}</span><i>${c.icon}</i><div><strong>${c.name}</strong><small>${c.material}</small></div><b>${c.position}</b>`;
    r.addEventListener("click",()=>{selectComponent(c.id);closeModal(document.querySelector("#inventory-modal"));});inv.append(r);
  });
}
createLists();

xrayToggle.addEventListener("click",()=>setXray(xrayToggle.getAttribute("aria-pressed")!=="true"));
document.querySelector("#camera-reset").addEventListener("click",()=>resetCamera());
document.querySelector("#reset-button").addEventListener("click",resetAll);

function resetCamera(){
  camera.position.set(5.8,4.2,7.2);controls.target.set(0,1.55,0);controls.update();
}
function resetAll(){
  setXray(false);lidGroup.rotation.x=0;sortingGate.rotation.z=0;capacityLevel={paper:32,mixed:48};updateCapacity();
  document.querySelector("#status-text").textContent="SIMULATION IDLE";document.querySelector("#status-led").className="";
  resetCamera();
  document.querySelectorAll(".part-item").forEach(b=>b.setAttribute("aria-pressed","false"));
}

// Function tester
const functionPanel=document.querySelector("#function-panel");
document.querySelector("#function-toggle").addEventListener("click",()=>{
  const open=functionPanel.classList.toggle("open");functionPanel.setAttribute("aria-hidden",String(!open));document.querySelector("#function-toggle").innerHTML=open?"CLOSE FUNCTION TESTER <span>⌃</span>":"OPEN FUNCTION TESTER <span>⌄</span>";
});
document.querySelector("#function-close").addEventListener("click",()=>{functionPanel.classList.remove("open");functionPanel.setAttribute("aria-hidden","true");});
function setStatus(text){document.querySelector("#status-text").textContent=text;document.querySelector("#status-led").className="active";}
document.querySelectorAll("[data-test]").forEach(b=>b.addEventListener("click",()=>runTest(b.dataset.test)));

let lidTween=null,sortTween=null;
function runTest(type){
  if(type==="hand"){
    setStatus("HAND DETECTED · 18 cm");selectComponent("ultrasonic");lidTween={start:performance.now(),duration:800,target:-.9};
  }else if(type==="lid"){
    setStatus("SERVO CYCLE · 90°");lidTween={start:performance.now(),duration:1800,target:-.95,cycle:true};
  }else if(type==="sort"){
    setStatus("SORT GATE · ROUTING");selectComponent("sorting");setXray(true);sortTween={start:performance.now(),duration:900,target:Math.random()>.5?-.55:.55};
  }else{
    setStatus("CAPACITY UPDATED");capacityLevel={paper:Math.min(96,capacityLevel.paper+14),mixed:Math.min(96,capacityLevel.mixed+9)};updateCapacity();selectComponent("capacity");
  }
}
function updateCapacity(){
  paperFill?.scale.set(1,Math.max(.12,capacityLevel.paper/32),1);
  mixedFill?.scale.set(1,Math.max(.12,capacityLevel.mixed/48),1);
  document.querySelector("#paper-level").textContent=`${capacityLevel.paper}%`;document.querySelector("#mixed-level").textContent=`${capacityLevel.mixed}%`;
  document.querySelector("#paper-bar").style.width=`${capacityLevel.paper}%`;document.querySelector("#mixed-bar").style.width=`${capacityLevel.mixed}%`;
}

// Modals
function openModal(el){el.classList.add("open");el.setAttribute("aria-hidden","false");}
function closeModal(el){el.classList.remove("open");el.setAttribute("aria-hidden","true");}
document.querySelector("#wiring-button").addEventListener("click",()=>openModal(document.querySelector("#wiring-modal")));
document.querySelector("#inventory-button").addEventListener("click",()=>openModal(document.querySelector("#inventory-modal")));
document.querySelectorAll("[data-close-modal]").forEach(b=>b.addEventListener("click",()=>closeModal(b.closest(".modal-backdrop"))));
document.querySelectorAll(".modal-backdrop").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)closeModal(m);}));
document.querySelectorAll(".wire-node").forEach(n=>n.addEventListener("click",()=>{
  document.querySelectorAll(".wire-node").forEach(x=>x.classList.remove("active"));n.classList.add("active");
  const status={power:"5 V DC supply — feeds control board and actuators",board:"Control board — coordinates sensor input and PWM output",sensor:"Ultrasonic sensor — TRIG and ECHO connected to MCU",servo:"Servo motor — PWM command plus 5 V power"}[n.dataset.wire];
  document.querySelector("#wire-status").textContent=status;
}));

function resize(){
  const rect=stage.getBoundingClientRect();renderer.setSize(rect.width,rect.height,false);camera.aspect=rect.width/rect.height;camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);resize();


function animate(time){
  requestAnimationFrame(animate);
  controls.update();
  if(lidTween){
    const p=Math.min(1,(time-lidTween.start)/lidTween.duration);
    if(lidTween.cycle){
      lidGroup.rotation.x=p<.28?THREE.MathUtils.lerp(0,lidTween.target,p/.28):p<.65?lidTween.target:THREE.MathUtils.lerp(lidTween.target,0,(p-.65)/.35);
    }else lidGroup.rotation.x=THREE.MathUtils.lerp(0,lidTween.target,p);
    if(p>=1){lidTween=null;if(lidTween?.cycle)setStatus("SERVO CYCLE COMPLETE");}
  }
  if(sortTween){
    const p=Math.min(1,(time-sortTween.start)/sortTween.duration);sortingGate.rotation.z=THREE.MathUtils.lerp(0,sortTween.target,Math.sin(p*Math.PI*.5));
    if(p>=1)sortTween=null;
  }
  // subtle sensor pulse
  if(sensorRing){sensorRing.scale.setScalar(1+Math.sin(time*.004)*.015);}
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);
