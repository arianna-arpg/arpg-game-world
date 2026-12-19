import type { DoctrineBlock } from '../../engine/battleDoctrines';
import { type Brush, bone, brass, dusk, ember, fly, glint, panel, paw, pi, pose, ramp, sides, sin, thread } from './callingBrush';

// A refusal is local to the pressed face. Keep its binding and neighbours clear.
export function drawDoctrineBlock(c: Brush, block: DoctrineBlock, x: number, y: number, size: number, t: number) {
  const reason = block.kind;
  const arrive = ramp(t, 0, .14), release = ramp(t, .62, 1), fold = ramp(t, .22, .72);
  pose(c, x + size/2, y + size/2, 0, arrive * (1-release));
  const scale = size/48;
  c.scale(scale, scale);
  c.lineJoin = c.lineCap = 'round';
  c.fillStyle = '#130f17df';
  c.beginPath(); c.roundRect(-21,-21,42,42,6); c.fill();
  c.lineWidth = 1.6; c.strokeStyle = '#fa7561'; c.stroke();
  const heat = '#ff7964';
  if (reason === 'meter') {
    // A broken battlement over the empty Breach bank.
    for (const s of sides) {
      pose(c, s*(1+fold*2), -6+fold*2, s*fold*.13);
      c.scale(s,1);
      panel(c,[1,-9,5,-9,5,-5,9,-5,9,-9,13,-9,13,7,1,7,4,2,1,0,4,-4],brass,bone,1);
      thread(c,6,1,9,1,12,1,dusk,1.5);
      c.restore();
    }
    if (block.capacity <= 8) {
      const pitch = Math.min(9,32/Math.max(1,block.capacity)), half = pitch*.375;
      for (let i=0;i<block.capacity;i++) {
        const a = (i-(block.capacity-1)/2)*pitch;
        panel(c,[a-half,7,a+half,7,a+half,14,a-half,14],i<block.count?ember:dusk,heat,1.4);
      }
    } else {
      // The same width becomes a continuous bar for high-capacity meters.
      c.fillStyle = ember; c.fillRect(-15,7,30*block.count/block.capacity,7);
      c.strokeStyle = heat; c.strokeRect(-15,7,30,7);
    }
  } else if (reason === 'companions') {
    pose(c,0,-1+fold*2,-.15*fold);
    c.scale(1.92,1.92);
    paw(c,0,0,0,1,'#cbe198');
    c.restore();
  } else if (reason === 'minions') {
    for (const s of sides) {
      pose(c,s*(8+fold*2),s*(7+fold*3),s*.3);
      c.scale(.92,.98);
      fly(c,0,0,0,t,.96);
      c.restore();
    }
    fly(c,0,-1,0,t,.64);
  } else if (reason === 'cairn') {
    const slide = ramp(t,.21,.64);
    for (let i=0;i<3;i++) {
      const w = 14-i*3;
      pose(c,i===2?slide*8:-i*2,8-9*i+(i===2?slide*4:0),i===2?.58*slide:0);
      panel(c,[-w,2,-w+3,-4,w-4,-5,w,0,w-1,4,-w+1,4],'#90755c',bone,1);
      thread(c,-w+3,-2,1,-5,w-4,-3,bone,1.8);
      c.restore();
    }
  } else if (reason === 'sprout' || reason === 'growth') {
    const tip = -6+fold*5;
    thread(c,0,11,-4,0,0,tip-4,'#ccf4a6',2.3);
    for (const s of sides) {
      pose(c,0,tip,s*(fold*.89-.35));
      c.scale(s,1);
      c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(3,-12,15,-5); c.quadraticCurveTo(9,6,0,0);
      c.fillStyle = '#65b477'; c.fill(); c.strokeStyle = '#c2e393'; c.lineWidth = 1; c.stroke();
      c.restore();
      thread(c,0,9,s*4,11,s*7,14,brass,1.6);
    }
  } else {
    // The grant itself was withdrawn. Two ends of a torn banner.
    for (const s of sides) {
      pose(c,s*(1+fold*3),0,s*fold*.15);
      c.scale(s,1);
      panel(c,[1,-11,10,-11,10,11,2,6,5,1,1,-3,4,-7],'#974453',bone,1);
      thread(c,0,-12,6,-12,13,-12,brass,2.5);
      c.restore();
    }
  }
  if (reason !== 'meter') {
    const end = -12+24*ramp(t,.10,.34);
    thread(c,-12,12,-12,12,end,-end,dusk,4.8);
    thread(c,-12,12,-12,12,end,-end,heat,2.6);
    glint(c,end,-end,3*sin(pi*ramp(t,.1,.39)),bone);
  }
  c.restore();
}
