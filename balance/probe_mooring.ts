// node --import tsx balance/probe_mooring.ts
import assert from 'node:assert/strict';
import { Timeflow } from '../src/engine/timeflow';

const flow=new Timeflow();
const cast=()=>flow.hold({id:'skill',kind:'skill',actors:{exceptIds:[1]},scale:0,
  duration:2,hud:{clockMotif:'dial',label:'Time Stop'}});
cast();
const first=flow.visibleHold()!;
assert.equal(flow.overlay(),first.hud);
assert.equal(flow.beginFrame(.5),1);
assert.equal(flow.remainingHold(first),.75);
flow.holdSurface('menu:vocation');
assert.equal(flow.visibleHold()?.hud?.clockMotif,'vocation');
assert.equal(flow.remainingHold(flow.visibleHold()!),null);
assert.equal(flow.beginFrame(3),0);
assert.equal(flow.remainingHold(first),.75);
flow.releaseKind('menu');
assert.equal(flow.visibleHold(),first);
cast();
const renewed=flow.visibleHold()!;
assert.notEqual(first,renewed);
assert.equal(flow.remainingHold(renewed),1);
flow.hold({id:'silent',kind:'script',scale:1});
assert.equal(flow.visibleHold(),renewed);
flow.holdSurface('harvest');
assert.equal(flow.overlay()?.clockMotif,'harvest');
assert.equal(flow.beginFrame(.25),0);
flow.release('harvest');
assert.equal(flow.remainingHold(renewed),.875);
flow.beginFrame(1.75);
assert.equal(flow.overlay(),null);
flow.release('silent');
flow.allowHold=()=>false;
assert(!flow.holdSurface('menu:vocation'));
assert.equal(flow.visibleHold(),undefined);
console.log('Held time, replacement, menu pause, unpaused policy and expiry passed.');
