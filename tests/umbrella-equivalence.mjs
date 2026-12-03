import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.module.js';
import {umbrellas} from '../src/data.js';
import {createUmbrella as before} from './fixtures/umbrella-before.js';
import {createUmbrella as after} from '../src/umbrella.js';
let maxPositionError=0,maxNormalError=0,cases=0;
const dispose=g=>{const materials=new Set();g.traverse(o=>{o.geometry?.dispose();if(o.material)materials.add(o.material)});materials.forEach(m=>m.dispose());};
for(const spec of umbrellas)for(const initial of [0,1]){
  const actual=after(spec,null,initial);
  const ids=actual.children.map(m=>[m.uuid,m.geometry.uuid,m.material.uuid]);
  for(const amount of [1,.9,.75,.5,.25,.1,0,.25,.5,.75,1]){
    actual.userData.setOpen(amount);const expected=before(spec,null,amount);
    assert.equal(actual.children.length,expected.children.length);
    actual.updateMatrixWorld(true);expected.updateMatrixWorld(true);
    for(let i=0;i<actual.children.length;i++){
      const a=actual.children[i],b=expected.children[i];
      assert.deepEqual([a.uuid,a.geometry.uuid,a.material.uuid],ids[i]);
      assert.deepEqual(a.geometry.index?.array,b.geometry.index?.array);
      assert.deepEqual(a.geometry.attributes.uv.array,b.geometry.attributes.uv.array);
      assert.equal(a.material.type,b.material.type);assert.equal(a.material.color.getHex(),b.material.color.getHex());
      const normalA=new THREE.Matrix3().getNormalMatrix(a.matrixWorld),normalB=new THREE.Matrix3().getNormalMatrix(b.matrixWorld);
      for(let v=0;v<a.geometry.attributes.position.count;v++){
        const p=new THREE.Vector3().fromBufferAttribute(a.geometry.attributes.position,v).applyMatrix4(a.matrixWorld);
        const q=new THREE.Vector3().fromBufferAttribute(b.geometry.attributes.position,v).applyMatrix4(b.matrixWorld);
        maxPositionError=Math.max(maxPositionError,p.distanceTo(q));
        const n=new THREE.Vector3().fromBufferAttribute(a.geometry.attributes.normal,v).applyNormalMatrix(normalA);
        const m=new THREE.Vector3().fromBufferAttribute(b.geometry.attributes.normal,v).applyNormalMatrix(normalB);
        maxNormalError=Math.max(maxNormalError,n.distanceTo(m));
      }
    }
    dispose(expected);cases++;
  }
  dispose(actual);
}
assert.ok(maxPositionError<1e-5,`position error ${maxPositionError}`);
assert.ok(maxNormalError<1e-5,`normal error ${maxNormalError}`);
console.log(JSON.stringify({cases,maxPositionError,maxNormalError,stableMeshGeometryMaterialIds:true},null,2));
