import assert from 'node:assert/strict';
import test from 'node:test';
import {beltFrame, trendSegments} from '../skills/eye-candy-motion/assets/motion.mjs';

test('reported stop, stale observation, and missing input remain distinguishable', () => {
  assert.equal(beltFrame({time: 100, speedMps: 0}, 100).state, 'stopped');
  const stale = beltFrame({time: 100, speedMps: 1}, 111);
  assert.deepEqual([stale.state,stale.speedMps,stale.observedAt,stale.animate], ['stale',1,100,false]);
  for (const invalid of [null, {time: 101, speedMps: 1}, {time: 99, speedMps: -1}, {time: 99, speedMps: null}]) {
    assert.deepEqual([beltFrame(invalid,100).state,beltFrame(invalid,100).speedMps], ['unavailable',null]);
  }
});

test('motion preferences and visual saturation preserve the original measurement', () => {
  for (const options of [{paused:true}, {reducedMotion:true}]) {
    const frame = beltFrame({time: 8, speedMps: 3}, 18, options);
    assert.deepEqual([frame.state,frame.speedMps,frame.visualFraction,frame.animate], ['running',3,1,false]);
  }
  const frame = beltFrame({time: 8,speedMps: 0.5}, 8);
  assert.deepEqual([frame.visualFraction,frame.animate],[0.25,true]);
});

test('time gaps, missing values, and clock resets break a line without changing recorded times', () => {
  const data = [[1,1],[2,0],[7,1],[8,null],[9,2],[1,1]].map(([time,speedMps])=>({time,speedMps}));
  assert.deepEqual(trendSegments(data,3).map(segment=>segment.map(r=>r.time)), [[1,2],[7],[9],[1]]);
});
