import * as THREE from '../vendor/three.module.js';
import {umbrellas} from '../src/data.js';
import {createUmbrella as before} from './fixtures/umbrella-before.js';
import {createUmbrella as after,loadTextures} from '../src/umbrella.js';
const output=document.querySelector('#results'),button=document.querySelector('#start');
const dispose=g=>{const materials=new Set();g.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material)});materials.forEach(m=>m.dispose());};
const stats=values=>{const a=[...values].sort((a,b)=>a-b);return {mean:a.reduce((a,b)=>a+b,0)/a.length,p50:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],max:a.at(-1)};};
button.onclick=async()=>{
 button.disabled=true;
 const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(640,560);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;document.querySelector('#stage').replaceChildren(renderer.domElement);
 const scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xfff7dc,0x9a7351,1.8));
 for(const [color,power,x,y,z] of [[0xffe4b1,2.8,3,5,4],[0xffdfac,2.8,-3,2,-4],[0xfff2dc,1.65,-2,-3,3]]){const l=new THREE.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);}
 const camera=new THREE.PerspectiveCamera(39,640/560,.1,50);camera.position.set(0,.1,5.4);camera.lookAt(0,0,0);
 const pivot=new THREE.Group();pivot.position.y=-.38;pivot.quaternion.setFromEuler(new THREE.Euler(-1,0,-.65,'ZYX'));scene.add(pivot);
 const texture=(await loadTextures())[0],spec=umbrellas[0],runs=[];
 const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 let hidden=false;const visibility=()=>{if(document.hidden)hidden=true;};document.addEventListener('visibilitychange',visibility);
 try{
  for(const mode of ['before','after','after','before']){
   let model=(mode==='before'?before:after)(spec,texture,1);pivot.add(model);const update=[],work=[],interval=[];let previous;
   for(let i=-40;i<120;i++){
    const stamp=await frame();if(document.hidden||hidden)throw new Error('页面曾进入后台，结果无效，请保持页面可见后重新测试。');
    const amount=(1+Math.cos((i+40)/60*Math.PI*2))/2,start=performance.now();
    if(mode==='before'){const next=before(spec,texture,amount);pivot.add(next);pivot.remove(model);dispose(model);model=next;}else model.userData.setOpen(amount);
    const updated=performance.now();renderer.render(scene,camera);const end=performance.now();
    if(i>=0){update.push(updated-start);work.push(end-start);interval.push(stamp-previous);}previous=stamp;
   }
   runs.push({mode,updateMs:stats(update),updateAndRenderSubmitMs:stats(work),rafIntervalMs:stats(interval),geometries:renderer.info.memory.geometries});pivot.remove(model);dispose(model);output.textContent=JSON.stringify({status:'测试中',runs},null,2);
  }
  // Pixel comparison uses identical renderer/camera/textures and several poses.
  const gl=renderer.getContext(),pixels=[];
  for(const amount of [0,.25,.5,.75,1]){
   const buffers=[];
   for(const mode of ['before','after']){const m=mode==='before'?before(spec,texture,amount):after(spec,texture,1);if(mode==='after')m.userData.setOpen(amount);pivot.add(m);renderer.render(scene,camera);const data=new Uint8Array(640*560*4);gl.readPixels(0,0,640,560,gl.RGBA,gl.UNSIGNED_BYTE,data);buffers.push(data);pivot.remove(m);dispose(m);}
   let max=0,sum=0,changed=0;for(let i=0;i<buffers[0].length;i++){const d=Math.abs(buffers[0][i]-buffers[1][i]);max=Math.max(max,d);sum+=d;if(d>2)changed++;}pixels.push({amount,maxChannelDifference:max,meanChannelDifference:sum/buffers[0].length,channelsAbove2:changed});
  }
  output.textContent=JSON.stringify({status:'完成',conditions:{canvas:[640,560],pixelRatio:1,type:spec.name,pattern:'牡丹',warmupFrames:40,measuredFrames:120,sequence:'ABBA',userAgent:navigator.userAgent},runs,pixels,note:'work 是主线程更新+提交渲染耗时，不是独立 GPU 耗时；rAF 间隔受屏幕刷新率与系统调度影响。'},null,2);
 }catch(e){output.textContent=e.message;}finally{document.removeEventListener('visibilitychange',visibility);renderer.dispose();button.disabled=false;}
};
