import {study} from './passNineteen';
import type {Brush} from './portraitInk';
import {cycleProgress,pulseAt,swayAt} from './livingMotion';
import {fire} from './caldera';

const pitch='#221932',golden='#eec476',smoke='#9380b8';
// Each echo wears the same wound in time, but remembers just one arena phase.
function relic(d:Brush,phase:number){
  const {t,glow,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const robe=['#553478','#675969','#34668a','#984338'][phase];
  const edge=[golden,'#e3d2bc','#8ae6ff','#ff9957'][phase];
  const full=!phase;
  const clock=d.phase;
  const wake=full?undefined:clock;
  if(full){
    halo('#884fac',0,0,109);
    at(0,0,clock===undefined?.28*t:-clock/4,()=>{
      for(let j=0;j<12;j++)at(0,0,j*Math.PI/6,()=>{
        ring(smoke,6,0,0,91,91,0,.1,.42);
        gem(j%3?smoke:edge,92,0,j%3?7:14);
      });
    });
  }
  pair(s=>{
    if(full){
      hook(robe,18,-6,23,-56,37,-96,2+t*s*13);
      hook(smoke,6,-5,23,-58,42,-98,t*s*13);
      p(robe,23,21,2,60,-62,75,-29,39,-92,58,-41,12);
      gem(edge,-18,49,6);
    }else if(phase===1){
      // Heave the stone hand first. Each knuckle closes a little later.
      const offset=s>0?1.46:4.62,clench=pulseAt(wake,offset,5);
      const x=49+14*t*s+15*clench,y=65-12*clench+5*swayAt(wake,offset);
      cord(robe,34,-24,21,-39,72,x,y-2);
      oval('#887584',x,y,29,25);
      for(let j=-1;j<2;j++){
        const grip=pulseAt(wake,offset+.22+.14*j,6);
        oval('#b6a5a2',x+17-6*grip,y+j*(13-3*grip),13,7,-j*.24*grip);
      }
      hook(edge,13,-36,56,-80,83,-88+14*swayAt(wake,offset+.76),34);
    }else if(phase===2){
      for(let i=0;i<3;i++){
        const roll=swayAt(wake,i*.8);
        hook(i===1?edge:robe,14,-5,18,-69,i*29+11*roll,-99-13*roll,28+21*i+t*s*12+10*roll);
      }
      if(wake===undefined){
        for(let j=0;j<2;j++)ring(edge,3,0,0,72+17*j+6*t,65+17*j+6*t,0,.54,2.24);
      }else for(let j=0;j<3;j++){
        const u=cycleProgress(wake*2,j*2*Math.PI/3),radius=42+74*u;
        d.c.save();d.c.globalAlpha*=Math.sin(Math.PI*u)**2;
        ring(edge,4-2*u,0,0,radius,radius-7,0,.54,2.24);
        d.c.restore();
      }
    }else{
      for(let j=0;j<3;j++){
        const delay=j*1.62+s*.89;
        const lick=swayAt(wake===undefined?undefined:wake*4,delay);
        fire(d,11-j*12,20+j*9,-.39-j*.13+.15*lick,1.19-j*.13+.18*swayAt(wake,delay)-.08*lick);
        if(wake!==undefined){
          const u=cycleProgress(wake*2,delay);
          const r=3.8*Math.sin(Math.PI*u)**2;
          if(r>.05)e(edge,-45-80*u,46+j*11+11*lick,r*1.5,r);
        }
      }
      hook(edge,9,8,34,-1,60,-65,71+12*swayAt(wake,s));
    }
  });
  const drift=(phase===1?7:18)*swayAt(wake,1.2);
  b(robe,-108,drift,-20,-52,44,-40,82,0,44,40,-20,52);
  pair(s=>{
    hook(phase?edge:smoke,9,53,12,13,55,-90,2+s*drift);
    hook(robe,10,48,23,95,26,104,4+t*4);
  });
  at(17+7*t,0,0,()=>{
    oval(pitch,0,0,43,35);e('#151329',5,0,36,28);
    halo(edge,5,0,full?41:35);
    // Drain for three quarters of a turn. Flip the full lower bulb back
    // to the top over the remaining quarter without resetting the sand.
    const elapsed=clock===undefined?0:clock/(2*Math.PI);
    const pour=Math.min(1,elapsed*4/3),flip=Math.max(0,elapsed*4-3);
    // Ease the first grains in so the stream is invisible at both ends of the turn.
    const drain=full?pour:pour*pour*(3-2*pour);
    const angle=clock===undefined?(full?-.68:.21)*t:Math.PI*flip*flip*(3-2*flip);
    at(0,0,wake===undefined?angle:angle+Math.PI/2,()=>{
      pair(s=>{
        if(wake===undefined){
          p(pitch,2,0,14,20,-14,20,-3,0);
          l(edge,3,-14,20,14,20,0,0,-14,20);
        }else{
          // A half-turn must restore the same outline on the refill frame.
          p(pitch,2,0,14,20,-14,20,-2,0);
          d.c.beginPath();d.c.moveTo(-14,20);d.c.lineTo(14,20);
          d.c.lineTo(0,0);d.c.closePath();d.c.strokeStyle=edge;d.c.lineWidth=3;d.c.stroke();
        }
        if(clock===undefined)p(edge,-9,17,8,17,2,10);
        else {
          const fill=s>0?drain:1-drain;
          const y=18*Math.sqrt(1-fill),w=y*.58;
          if(full){
            if(fill>0)p(edge,-10,18,10,18,w,y,-w,y);
            if(s>0&&drain<1)l(glow,2,0,0,0,y);
          }else{
            d.c.beginPath();d.c.moveTo(-10,18);d.c.lineTo(10,18);
            d.c.lineTo(w,y);d.c.lineTo(-w,y);d.c.closePath();
            d.c.fillStyle=edge;d.c.fill();
            if(s>0&&pour<1){
              d.c.save();d.c.globalAlpha*=Math.min(1,12*pour,12*(1-pour));
              l(glow,2,0,0,0,y);
              d.c.restore();
            }
          }
        }
      });
      if(wake===undefined)fleck(glow,0,0,4);
    });
    if(wake!==undefined)fleck(glow,0,0,4);
    if(full)ring(edge,3,0,0,46,38,-.13*t,.33,5.6);
  });
}
study('unmade_chronophage','Fracture','the devoured hour','a broken dial suspended around a hollow hood',74,d=>relic(d,0));
study('lesser_brute','Fracture','echo of the body','massive bare hands and a stone shroud',26,d=>relic(d,1));
study('lesser_conjurer','Fracture','echo of drowning','tidal ripples in the blue shroud',23,d=>relic(d,2));
study('lesser_herald','Fracture','echo of brimstone','a shroud trailing tongues of fire',24,d=>relic(d,3));
