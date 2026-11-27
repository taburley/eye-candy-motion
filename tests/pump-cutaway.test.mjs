import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3} from '../skills/eye-candy-motion/assets/pump-cutaway/vendor/three.module.min.js';
import {buildRig,driveReading} from '../skills/eye-candy-motion/assets/pump-cutaway/rig.mjs';

const bounds=mesh=>new Box3().setFromObject(mesh,true);
const dimensions=mesh=>bounds(mesh).getSize(new Vector3()).toArray();
function near(actual,expected,tolerance=.01){
  assert.ok(Math.abs(actual-expected)<=tolerance,'Measured '+actual+' mm, expected '+expected+' ± '+tolerance+' mm');
}

test('transformed mesh vertices reproduce independent pump drawing dimensions',()=>{
  const {measures,groups,spin}=buildRig();
  for(const [mesh,expected] of [[measures.plateDiameter,[11,280,280]],[measures.shaftDiameter,[354,40,40]],
    [measures.motorDiameter,[310,202,202]],[measures.baseLength,[1170,36,430]]]){
    dimensions(mesh).forEach((actual,i)=>near(actual,expected[i]));
  }
  near(bounds(groups.motor.getObjectByName('Motor shaft stub')).min.x-bounds(measures.shaftDiameter).max.x,12);
  const vanes=spin[0].children.filter(mesh=>mesh.name.startsWith('Swept vane '));
  assert.equal(vanes.length,7);
  assert.ok(vanes.every(mesh=>dimensions(mesh)[0]>26));
});

test('exploded layout moves physical groups independently and restores the installed alignment',()=>{
  const rig=buildRig();const installed=bounds(rig.measures.plateDiameter);
  assert.equal(rig.groups.cover.visible,false);
  rig.setView('exploded');
  assert.equal(rig.groups.cover.visible,true);
  near(bounds(rig.measures.plateDiameter).min.x,installed.min.x-112);
  near(rig.groups.motor.position.x,225);
  rig.setView('assembled');assert.equal(rig.groups.cover.visible,true);
  near(bounds(rig.measures.plateDiameter).min.x,installed.min.x);near(rig.groups.motor.position.x,0);
});

test('fresh stopped, overdue and unavailable feedback remain separately represented',()=>{
  assert.ok(driveReading('running').speed>0);
  assert.equal(driveReading('stopped').rpm,0);
  assert.equal(driveReading('stale').rpm,null);assert.match(driveReading('stale').age,/11:58:30/);
  assert.equal(driveReading('unknown').rpm,null);
  for(const state of ['stopped','stale','unknown','unexpected'])assert.equal(driveReading(state).speed,0);
});

test('two bearing races share the shaft centerline and the split frame exposes both sets of rolling elements',()=>{
  const {groups,measures,setView}=buildRig();
  const frame=groups.bearings,shaftCenter=bounds(measures.shaftDiameter).getCenter(new Vector3());
  const races=frame.children.filter(mesh=>mesh.name==='Bearing inner race');
  assert.equal(races.length,2);
  const centers=races.map(mesh=>bounds(mesh).getCenter(new Vector3()));
  for(const center of centers){near(center.y,shaftCenter.y);near(center.z,shaftCenter.z);}
  near(Math.abs(centers[0].x-centers[1].x),40);
  const foot=bounds(frame.getObjectByName('Bearing foot'));
  const deck=bounds(measures.baseLength);
  near(foot.min.y,deck.max.y);
  assert.ok(foot.min.x>=deck.min.x&&foot.max.x<=deck.max.x&&foot.min.z>=deck.min.z&&foot.max.z<=deck.max.z);
  assert.equal(frame.children.filter(mesh=>mesh.name==='Bearing ball').length,20);
  assert.equal(frame.getObjectByName('Upper bearing housing').visible,false);
  setView('assembled');
  assert.equal(frame.getObjectByName('Upper bearing housing').visible,true);
});
