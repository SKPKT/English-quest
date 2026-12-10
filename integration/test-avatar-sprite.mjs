import assert from 'node:assert/strict';
import {frameRect,directionFromDelta,SPEC,drawAvatar} from './avatar-sprite.mjs';
for (const [direction,row] of Object.entries(SPEC.rows)) {
  assert.deepEqual(frameRect(direction,false,500),{x:0,y:row*128,w:128,h:128});
  assert.deepEqual([0,125,250,375,500].map(t=>frameRect(direction,true,t).x),[128,256,384,0,128]);
}
assert.equal(directionFromDelta(-2,0),'left');assert.equal(directionFromDelta(2,0),'right');assert.equal(directionFromDelta(0,-2),'up');assert.equal(directionFromDelta(0,2),'down');assert.equal(directionFromDelta(0,0,'left'),'left');
let args; const ctx={save(){},restore(){},drawImage(...a){args=a}};drawAvatar(ctx,{},100,200,{direction:'right',moving:true,elapsedMs:0,scale:.5});assert.deepEqual(args.slice(1),[128,256,128,128,68,141,64,64]);
console.log('PASS: all directions, idle, 8 FPS frame mapping, ground-point render and stationary direction');
