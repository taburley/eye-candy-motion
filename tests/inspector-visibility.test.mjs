import test from 'node:test';
import assert from 'node:assert/strict';
import {revealDelta} from '../skills/eye-candy-motion/assets/inspector-visibility.mjs';

const pane={paneStart:16,paneEnd:374,leadingInset:121,trailingInset:4};
test('a physically visible button can be obscured by a pinned label',()=>{
  assert.equal(revealDelta({...pane,itemStart:33,itemEnd:110}),-104);
  assert.equal(revealDelta({...pane,itemStart:137,itemEnd:214}),0);
});
test('a distant link reveals the trailing edge without moving the page',()=>{
  assert.equal(revealDelta({...pane,itemStart:572,itemEnd:650}),280);
});
test('a partially visible item keeps an already valid position',()=>{
  assert.equal(revealDelta({...pane,itemStart:310,itemEnd:370}),0);
  assert.equal(revealDelta({...pane,itemStart:312,itemEnd:374}),4);
});
test('oversize content aligns its leading edge, invalid panes stay still',()=>{
  assert.equal(revealDelta({...pane,itemStart:200,itemEnd:550}),63);
  assert.equal(revealDelta({...pane,itemStart:1,itemEnd:2,paneEnd:70}),0);
  assert.equal(revealDelta({...pane,itemStart:NaN,itemEnd:150}),0);
});
