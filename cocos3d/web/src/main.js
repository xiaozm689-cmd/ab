import * as THREE from 'three';
import './style.css';
import levelData from '../../assets/data/levels.json';

const stage=document.querySelector('#stage'),toast=document.querySelector('#toast');
const levelLabel=document.querySelector('#level'),timerLabel=document.querySelector('#timer'),statusLabel=document.querySelector('#status');
const scene=new THREE.Scene();scene.background=new THREE.Color('#f5f2ec');
const camera=new THREE.OrthographicCamera(-4.25,4.25,5.4,-5.4,.1,100);
camera.position.set(6,10,6);camera.lookAt(0,0,0);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;stage.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0xb7b0a5,2.1));
const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(-4,9,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const boardGroup=new THREE.Group();scene.add(boardGroup);
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),dragPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hit=new THREE.Vector3();
const colorMat=c=>new THREE.MeshStandardMaterial({color:c,roughness:.36,metalness:.02});
const mats={};
let levelIndex=0,level,pieces=[],selected=null,dragStart=null,dragWorld=null,cameraDrag=null,seconds=120,clock=0,complete=false;\nconst cameraTarget=new THREE.Vector3(0,0,0);let cameraSpherical=new THREE.Spherical().setFromVector3(camera.position.clone().sub(cameraTarget));
const cell=1,half=3;
function mat(c){return mats[c]||(mats[c]=colorMat(c))}
function roundedBlock(w,d,h,c){const geo=new THREE.BoxGeometry(w,h,d);const mesh=new THREE.Mesh(geo,mat(c));mesh.castShadow=true;mesh.receiveShadow=true;return mesh}
function showToast(t){toast.textContent=t;toast.classList.add('show');clearTimeout(showToast.t);showToast.t=setTimeout(()=>toast.classList.remove('show'),1500)}
function worldX(x){return x-half+0.5} function worldZ(y){return y-half+0.5}
function footprint(p){const w=p.shape==='square'?(p.size||2):p.axis==='h'?(p.len||2):1;const d=p.shape==='square'?(p.size||2):p.axis==='v'?(p.len||2):1;return {w,d}}
function occupied(x,y,except){for(const p of pieces){if(p===except)continue;const {w,d}=footprint(p);if(x<p.x+w&&x+1>p.x&&y<p.y+d&&y+1>p.y)return true}return false}
function clearBoard(){while(boardGroup.children.length){const o=boardGroup.children.pop();o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose()}}
function addBoard(){const base=new THREE.Mesh(new THREE.BoxGeometry(6.18,.24,6.18),new THREE.MeshStandardMaterial({color:'#e4dfd5',roughness:.82}));base.position.y=-.17;base.receiveShadow=true;base.castShadow=true;boardGroup.add(base);
 const top=new THREE.Mesh(new THREE.PlaneGeometry(6,6),new THREE.MeshStandardMaterial({color:'#fbfaf7',roughness:.9}));top.rotation.x=-Math.PI/2;top.position.y=-.035;top.receiveShadow=true;boardGroup.add(top);
 const grid=new THREE.GridHelper(6,6,'#d7d2c8','#e6e1d8');grid.position.y=-.018;boardGroup.add(grid);
 // Rounded raised rim, with four colored exit channels.
 const rimMat=new THREE.MeshStandardMaterial({color:'#c9c3b8',roughness:.55});
 for(const [x,z,w,d] of [[0,-3.08,6.25,.16],[0,3.08,6.25,.16],[-3.08,0,.16,6.25],[3.08,0,.16,6.25]]){const r=new THREE.Mesh(new THREE.BoxGeometry(w,.22,d),rimMat);r.position.set(x,.04,z);r.castShadow=true;boardGroup.add(r)}
 for(const g of level.gates){const c=mat(g.color);let x=0,z=0,w=1.65,d=.16;if(g.side==='top'||g.side==='bottom'){x=worldX(g.lane+g.length/2-.5);z=g.side==='top'?-3.08:3.08;w=g.length*.78}else{z=worldZ(g.lane+g.length/2-.5);x=g.side==='left'?-3.08:3.08;d=g.length*.78}const m=new THREE.Mesh(new THREE.BoxGeometry(w,.12,d),c);m.position.set(x,.09,z);boardGroup.add(m)}
}
function drawPiece(p){const {w,d}=footprint(p);const group=new THREE.Group();const body=roundedBlock(w*.9,d*.9,.38,p.color);body.position.y=.23;group.add(body);
 const emoji=p.color==='#F05263'?'🍎':p.color==='#32B978'?'🍉':p.color==='#F2B83F'?'🥭':'🍇';
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d');ctx.font='150px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(emoji,128,134);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const face=new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w,d)*.58,Math.min(w,d)*.58),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}));face.rotation.x=-Math.PI/2;face.position.y=.435;group.add(face);
 group.position.set(worldX(p.x+(w-1)/2),0,worldZ(p.y+(d-1)/2));group.userData.piece=p;boardGroup.add(group);p.mesh=group;p.w=w;p.d=d}
function redraw(){for(const p of pieces){if(p.mesh){boardGroup.remove(p.mesh);p.mesh.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material?.map)o.material.map.dispose()})}}pieces.forEach(drawPiece)}
function loadLevel(i){levelIndex=i%levelData.levels.length;level=levelData.levels[levelIndex];pieces=level.pieces.map(p=>({...p}));complete=false;selected=null;seconds=120;clock=0;levelLabel.textContent='第 '+(levelIndex+1)+' 关';timerLabel.textContent='02:00';statusLabel.textContent='拖动方块开始挑战';clearBoard();addBoard();redraw()}
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);const aspect=w/h;const viewH=Math.max(9.6,8.2/aspect);camera.left=-viewH*aspect/2;camera.right=viewH*aspect/2;camera.top=viewH/2;camera.bottom=-viewH/2;camera.updateProjectionMatrix();renderer.render(scene,camera)}
function screenToBoard(e){const r=renderer.domElement.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width*2-1;pointer.y=-((e.clientY-r.top)/r.height*2-1);raycaster.setFromCamera(pointer,camera);return raycaster.ray.intersectPlane(dragPlane,hit)?hit.clone():null}
function pick(e){const r=renderer.domElement.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width*2-1;pointer.y=-((e.clientY-r.top)/r.height*2-1);raycaster.setFromCamera(pointer,camera);const meshes=[];pieces.forEach(p=>p.mesh?.traverse(o=>{if(o.isMesh)meshes.push(o)}));const found=raycaster.intersectObjects(meshes,false).find(v=>v.object.parent?.userData.piece||v.object.parent?.parent?.userData.piece);if(!found)return null;let o=found.object;while(o&&!o.userData.piece)o=o.parent;return o?.userData.piece||null}
function canPlace(p,x,y){const {w,d}=footprint(p);if(x<0||y<0||x+w>6||y+d>6)return false;for(let yy=y;yy<y+d;yy++)for(let xx=x;xx<x+w;xx++)if(occupied(xx,yy,p))return false;return true}
function pointerDown(e){if(complete)return;renderer.domElement.setPointerCapture?.(e.pointerId);const p=pick(e);if(!p){cameraDrag={x:e.clientX,y:e.clientY};return}selected=p;dragStart={x:p.x,y:p.y,world:screenToBoard(e)};dragWorld=dragStart.world;p.mesh.scale.setScalar(1.055);statusLabel.textContent='松开手指确认位置'}
function pointerMove(e){if(cameraDrag&&!selected){const dx=e.clientX-cameraDrag.x,dy=e.clientY-cameraDrag.y;cameraDrag.x=e.clientX;cameraDrag.y=e.clientY;cameraSpherical.theta-=dx*.006;cameraSpherical.phi=THREE.MathUtils.clamp(cameraSpherical.phi+dy*.006,.45,1.35);camera.position.setFromSpherical(cameraSpherical).add(cameraTarget);camera.lookAt(cameraTarget);return}if(!selected||!dragStart)return;const pos=screenToBoard(e);if(!pos)return;dragWorld=pos;const dx=pos.x-dragStart.world.x,dz=pos.z-dragStart.world.z;const {w,d}=footprint(selected);const targetX=Math.max(0,Math.min(6-w,dragStart.x+Math.round(dx)));const targetY=Math.max(0,Math.min(6-d,dragStart.y+Math.round(dz)));let x=dragStart.x;const sx=Math.sign(targetX-x);while(x!==targetX&&canPlace(selected,x+sx,dragStart.y)){x+=sx}selected.x=x;let y=dragStart.y;const sy=Math.sign(targetY-y);while(y!==targetY&&canPlace(selected,selected.x,y+sy)){y+=sy}selected.y=y;selected.targetX=worldX(selected.x+(w-1)/2);selected.targetZ=worldZ(selected.y+(d-1)/2)}
function gateExit(p,release){if(!release)return false;const {w,d}=footprint(p);for(const g of level.gates){if(g.color!==p.color)continue;if(g.side==='left'&&release.x< -3.12&&p.x===0&&p.y>=g.lane&&p.y+d<=g.lane+g.length)return true;if(g.side==='right'&&release.x>3.12&&p.x+w===6&&p.y>=g.lane&&p.y+d<=g.lane+g.length)return true;if(g.side==='top'&&release.z< -3.12&&p.y===0&&p.x>=g.lane&&p.x+w<=g.lane+g.length)return true;if(g.side==='bottom'&&release.z>3.12&&p.y+d===6&&p.x>=g.lane&&p.x+w<=g.lane+g.length)return true}return false}
function pointerUp(e){if(cameraDrag&&!selected){cameraDrag=null;return}if(!selected)return;const p=selected;const release=e?screenToBoard(e):dragWorld;p.mesh.scale.setScalar(1);if(gateExit(p,release)){boardGroup.remove(p.mesh);pieces=pieces.filter(q=>q!==p);statusLabel.textContent='漂亮！成功出逃';showToast('方块成功出逃！');if(pieces.length===0){complete=true;statusLabel.textContent='挑战成功！';showToast('恭喜通关！')}}else{statusLabel.textContent='继续寻找同色出口'}selected=null;dragStart=null;redraw()}
renderer.domElement.addEventListener('pointerdown',pointerDown);renderer.domElement.addEventListener('pointermove',pointerMove);renderer.domElement.addEventListener('pointerup',pointerUp);renderer.domElement.addEventListener('pointercancel',pointerUp);\nrenderer.domElement.addEventListener('wheel',e=>{e.preventDefault();cameraSpherical.radius=THREE.MathUtils.clamp(cameraSpherical.radius+e.deltaY*.008,8,18);camera.position.setFromSpherical(cameraSpherical).add(cameraTarget);camera.lookAt(cameraTarget)},{passive:false});
document.querySelector('#restart').addEventListener('click',()=>loadLevel(levelIndex));document.querySelector('#next').addEventListener('click',()=>loadLevel(levelIndex+1));
const clockTimer=setInterval(()=>{if(!complete&&seconds>0){seconds--;timerLabel.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');if(seconds===0){statusLabel.textContent='时间到，重新挑战吧';showToast('时间到！')}}},1000);
const observer=new ResizeObserver(resize);observer.observe(stage);loadLevel(0);resize();
function animate(){requestAnimationFrame(animate);for(const p of pieces){if(p.mesh&&p!==selected&&p.targetX!==undefined){p.mesh.position.x=THREE.MathUtils.damp(p.mesh.position.x,p.targetX,18,1/60);p.mesh.position.z=THREE.MathUtils.damp(p.mesh.position.z,p.targetZ,18,1/60)}}renderer.render(scene,camera)}animate();
window.addEventListener('pagehide',()=>clearInterval(clockTimer));