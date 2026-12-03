import * as THREE from '../vendor/three.module.js';
let atlasPromise;
export function loadTextures(){
  return atlasPromise??=new Promise((resolve,reject)=>{
    const image=new Image(); image.onload=()=>{
      const textures=Array.from({length:8},(_,i)=>{
        const c=document.createElement('canvas');c.width=c.height=512;
        c.getContext('2d').drawImage(image,(i%4)*image.width/4,Math.floor(i/4)*image.height/2,image.width/4,image.height/2,0,0,512,512);
        const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
      });resolve(textures);
    };image.onerror=()=>reject(new Error('纹样图片加载失败，请刷新页面。'));image.src=new URL('../assets/patterns.png',import.meta.url).href;
  });
}
const up=new THREE.Vector3(0,1,0);
function rod(a,b,r,mat){
  const delta=new THREE.Vector3().subVectors(b,a);
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.85,delta.length(),10),mat);
  mesh.userData.rod={a,b,length:delta.length()};
  mesh.position.copy(a).add(b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,delta.normalize());return mesh;
}
export function createUmbrella(spec,texture,amount=1){
  const group=new THREE.Group();
  const wood=new THREE.MeshStandardMaterial({color:'#85451e',roughness:.42});
  const bamboo=new THREE.MeshStandardMaterial({color:'#ba7e38',roughness:.54});
  const dark=new THREE.MeshStandardMaterial({color:'#623e25',roughness:.7});
  const thread=new THREE.MeshStandardMaterial({color:'#b13b2c',roughness:.85});
  const material=new THREE.MeshPhysicalMaterial({map:texture,color:spec.tint,side:THREE.DoubleSide,roughness:.72,metalness:0,transmission:.045,thickness:.035,transparent:false,sheen:.18,sheenColor:new THREE.Color('#ffe4ae'),emissive:'#d4a24e',emissiveIntensity:.055});
  const top=spec.shaft*.46;
  let angle=.075+amount*1.28;
  const point=(t,theta,offset=0)=>{
    const radius=spec.length*t*Math.sin(angle);
    const height=top-spec.length*t*Math.cos(angle)-spec.rise*t*t*amount;
    const vector=new THREE.Vector3(Math.cos(theta)*radius,height+offset,Math.sin(theta)*radius);
    vector.umbrellaPoint={t,theta,offset};return vector;
  };
  const sectors=spec.ribs*4,rings=14,positions=[],uv=[],indices=[];
  for(let j=0;j<=rings;j++)for(let i=0;i<=sectors;i++){
    const t=j/rings,theta=i/sectors*Math.PI*2,p=point(t,theta);
    // The paper bows gently between ribs, retaining visible folds while opening.
    p.y-=Math.sin(i/4*Math.PI)**2*t*(.014+.026*(1-amount));
    positions.push(p.x,p.y,p.z);uv.push(.5+Math.cos(theta)*t*.49,.5+Math.sin(theta)*t*.49);
  }
  for(let j=0;j<rings;j++)for(let i=0;i<sectors;i++){
    const a=j*(sectors+1)+i,b=a+sectors+1;indices.push(a,b,a+1,b,b+1,a+1);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  group.add(new THREE.Mesh(geometry,material));
  let collarY=top-spec.length*(.92-.48*amount);
  const collarPoint=offset=>{const vector=new THREE.Vector3(0,collarY+offset,0);vector.collarOffset=offset;return vector;};
  for(let i=0;i<spec.ribs;i++){
    const theta=i/spec.ribs*Math.PI*2;
    for(let j=0;j<6;j++)group.add(rod(point(j/6,theta,-.02),point((j+1)/6,theta,-.02),spec.length>.18?.011:.009,bamboo));
    group.add(rod(collarPoint(0),point(.57,theta,-.028),.009,bamboo));
    // A continuous bound edge follows the canopy, rather than a detached ring.
    group.add(rod(point(1,theta),point(1,(i+1)/spec.ribs*Math.PI*2),.009,dark));
  }
  group.add(rod(new THREE.Vector3(0,top+.1,0),new THREE.Vector3(0,top-spec.shaft,0),.027,wood));
  group.add(rod(new THREE.Vector3(0,top-spec.shaft-.18,0),new THREE.Vector3(0,top-spec.shaft+.24,0),.065,wood));
  group.add(rod(collarPoint(-.07),collarPoint(.07),.065,dark));
  group.add(rod(new THREE.Vector3(0,top-.065,0),new THREE.Vector3(0,top+.045,0),.075,wood));
  // Turned bands add definition to the handle and sliding hub from the underside.
  for(let i=0;i<8;i++){
    const band=new THREE.Mesh(new THREE.TorusGeometry(.066,.004,5,24),dark);
    band.rotation.x=Math.PI/2;band.position.y=top-spec.shaft-.15+i*.045;group.add(band);
  }
  for(const y of [collarY-.065,collarY+.065]){
    const band=new THREE.Mesh(new THREE.TorusGeometry(.066,.008,6,24),bamboo);
    band.rotation.x=Math.PI/2;band.position.y=y;band.userData.collarOffset=y-collarY;group.add(band);
  }
  const handleBottom=top-spec.shaft-.18;
  for(let i=0;i<6;i++)group.add(rod(new THREE.Vector3(.02*Math.cos(i),handleBottom, .02*Math.sin(i)),new THREE.Vector3(.045*Math.cos(i),handleBottom-.25,.045*Math.sin(i)),.008,thread));
  group.userData.canopyMaterial=material;
  const movingRods=group.children.filter(mesh=>{const r=mesh.userData.rod;return r&&(r.a.umbrellaPoint||r.b.umbrellaPoint||r.a.collarOffset!==undefined||r.b.collarOffset!==undefined);});
  const movingBands=group.children.filter(mesh=>mesh.userData.collarOffset!==undefined);
  const delta=new THREE.Vector3();
  geometry.attributes.position.setUsage(THREE.DynamicDrawUsage);
  geometry.attributes.normal.setUsage(THREE.DynamicDrawUsage);
  function updateEndpoint(vector){
    const p=vector.umbrellaPoint;
    if(p){const radius=spec.length*p.t*Math.sin(angle);vector.set(Math.cos(p.theta)*radius,top-spec.length*p.t*Math.cos(angle)-spec.rise*p.t*p.t*amount+p.offset,Math.sin(p.theta)*radius);}
    else if(vector.collarOffset!==undefined)vector.y=collarY+vector.collarOffset;
  }
  // Keep all meshes, materials, UVs and indices alive while the slider moves.
  group.userData.setOpen=value=>{
    amount=THREE.MathUtils.clamp(value,0,1);angle=.075+amount*1.28;
    collarY=top-spec.length*(.92-.48*amount);
    const positions=geometry.attributes.position;
    let vertex=0;
    for(let j=0;j<=rings;j++)for(let i=0;i<=sectors;i++){
      const t=j/rings,theta=i/sectors*Math.PI*2,radius=spec.length*t*Math.sin(angle);
      const y=top-spec.length*t*Math.cos(angle)-spec.rise*t*t*amount-Math.sin(i/4*Math.PI)**2*t*(.014+.026*(1-amount));
      positions.setXYZ(vertex++,Math.cos(theta)*radius,y,Math.sin(theta)*radius);
    }
    positions.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere();
    for(const mesh of movingRods){
      const r=mesh.userData.rod;updateEndpoint(r.a);updateEndpoint(r.b);
      delta.subVectors(r.b,r.a);mesh.scale.y=delta.length()/r.length;
      mesh.position.copy(r.a).add(r.b).multiplyScalar(.5);mesh.quaternion.setFromUnitVectors(up,delta.normalize());
    }
    for(const band of movingBands)band.position.y=collarY+band.userData.collarOffset;
  };
  return group;
}
function disposeModel(group){if(!group)return;const materials=new Set();group.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material)});materials.forEach(m=>m.dispose());}
function makeScene(){
  const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xfff7dc,0x9a7351,1.8));
  const key=new THREE.DirectionalLight(0xffe4b1,2.8);key.position.set(3,5,4);scene.add(key);
  const rim=new THREE.DirectionalLight(0xffdfac,2.8);rim.position.set(-3,2,-4);scene.add(rim);
  const fill=new THREE.DirectionalLight(0xfff2dc,1.65);fill.position.set(-2,-3,3);scene.add(fill);return scene;
}
export async function renderThumbnails(specs){
  const textures=await loadTextures();
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setSize(420,350);renderer.setPixelRatio(1);renderer.setClearColor(0x000000,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=makeScene(),camera=new THREE.PerspectiveCamera(37,420/350,.1,30);camera.position.set(1.4,2.5,4.6);camera.lookAt(0,-.25,0);
  const results=[];
  for(const spec of specs){const model=createUmbrella(spec,textures[spec.pattern]);model.rotation.z=-.36;const fit=Math.max(spec.length/1.7,spec.shaft/2.8);camera.position.set(1.4*fit,2.5*fit,4.6*fit);camera.lookAt(0,-.25,0);scene.add(model);renderer.render(scene,camera);results.push(renderer.domElement.toDataURL('image/png'));scene.remove(model);disposeModel(model);}
  renderer.dispose();renderer.forceContextLoss();return results;
}
export async function createViewer(container,spec,pattern){
  const textures=await loadTextures(),renderer=new THREE.WebGLRenderer({alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x000000,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  const scene=makeScene(),camera=new THREE.PerspectiveCamera(39,1,.1,50);camera.position.set(0,.1,5.4);camera.lookAt(0,0,0);
  const pivot=new THREE.Group();pivot.position.y=-.38;scene.add(pivot);let currentSpec=spec,currentPattern=pattern,currentAmount=1,targetAmount=1,auto=false,model;
  const baseQuaternion=new THREE.Quaternion().setFromEuler(new THREE.Euler(-1,0,-.65,'ZYX'));pivot.quaternion.copy(baseQuaternion);
  function rebuild(){const next=createUmbrella(currentSpec,textures[currentPattern],currentAmount);const fit=Math.max(currentSpec.length/1.7,currentSpec.shaft/2.8);next.scale.setScalar(1/fit);pivot.add(next);if(model){pivot.remove(model);disposeModel(model);}model=next;}
  rebuild();container.append(renderer.domElement);const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','三维古伞：拖动或方向键自由旋转，加减键缩放');
  const ro=new ResizeObserver(()=>{const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(39/2))/Math.min(1,camera.aspect)));camera.updateProjectionMatrix();});ro.observe(container);
  const pointers=new Map();let pinch=0;
  function rotate(dx,dy){const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(dy*.008,dx*.008,0));pivot.quaternion.premultiply(q).normalize();}
  function zoom(delta){camera.position.z=THREE.MathUtils.clamp(camera.position.z+delta,4.7,12);}
  canvas.addEventListener('pointerdown',e=>{canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const [a,b]=[...pointers.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y);}});
  canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;const prev=pointers.get(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1)rotate(e.clientX-prev.x,e.clientY-prev.y);else{const[a,b]=[...pointers.values()];const distance=Math.hypot(a.x-b.x,a.y-b.y);zoom((pinch-distance)*.015);pinch=distance;}});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>pointers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY*.003);},{passive:false});
  canvas.addEventListener('keydown',e=>{const moves={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]};if(moves[e.key]){e.preventDefault();rotate(...moves[e.key]);}if(e.key==='+'||e.key==='=')zoom(-.3);if(e.key==='-')zoom(.3);});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();const msg=document.createElement('div');msg.textContent='三维显示已暂停，请刷新页面恢复。';msg.className='loading error';container.append(msg);});
  let last=0,frame;
  function tick(time){frame=requestAnimationFrame(tick);if(document.hidden)return;const dt=Math.min((time-last)/1000,.05);last=time;if(Math.abs(currentAmount-targetAmount)>.001){currentAmount=THREE.MathUtils.lerp(currentAmount,targetAmount,Math.min(1,dt*9));if(Math.abs(currentAmount-targetAmount)<.002)currentAmount=targetAmount;model.userData.setOpen(currentAmount);}if(auto&&!pointers.size){pivot.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(up,dt*.19));}renderer.render(scene,camera);}
  frame=requestAnimationFrame(tick);
  return {setType(next){currentSpec=next;rebuild();},setPattern(index){currentPattern=index;model.userData.canopyMaterial.map=textures[index];model.userData.canopyMaterial.needsUpdate=true;},setOpen(value){targetAmount=value;},setAuto(value){auto=value;},reset(){pivot.quaternion.copy(baseQuaternion);camera.position.z=5.4;},dispose(){cancelAnimationFrame(frame);ro.disconnect();disposeModel(model);renderer.dispose();}};
}

