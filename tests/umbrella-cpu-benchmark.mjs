import fs from 'node:fs/promises';
import os from 'node:os';
import {performance} from 'node:perf_hooks';
import {umbrellas} from '../src/data.js';
import {createUmbrella as before} from './fixtures/umbrella-before.js';
import {createUmbrella as after} from '../src/umbrella.js';
const dispose=g=>{const m=new Set();g.traverse(o=>{o.geometry?.dispose();if(o.material)m.add(o.material)});m.forEach(x=>x.dispose());};
const stats=values=>{const a=[...values].sort((a,b)=>a-b);return {mean:a.reduce((a,b)=>a+b,0)/a.length,p50:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)]};};
const samples={before:[],after:[]},runs=[];
for(const mode of ['before','after','after','before']){
 let model=(mode==='before'?before:after)(umbrellas[0],null,1),values=[];
 for(let i=-120;i<600;i++){
  const amount=(1+Math.cos((i+120)/60*Math.PI*2))/2,t=performance.now();
  if(mode==='before'){const next=before(umbrellas[0],null,amount);dispose(model);model=next;}else model.userData.setOpen(amount);
  const duration=performance.now()-t;if(i>=0){values.push(duration);samples[mode].push(duration);}
 }
 dispose(model);runs.push({mode,...stats(values)});
}
const result={metric:'CPU model update only; no browser, WebGL, GPU or rAF included',conditions:{runtime:process.version,cpu:os.cpus()[0].model,type:umbrellas[0].name,texture:null,sequence:'ABBA',warmupPerRun:120,samplesPerRun:600,trajectory:'(1+cos(frame/60*2*PI))/2'},before:stats(samples.before),after:stats(samples.after),runs};
result.meanReductionPercent=100*(1-result.after.mean/result.before.mean);
await fs.writeFile(new URL('../reports/umbrella-cpu-results.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
