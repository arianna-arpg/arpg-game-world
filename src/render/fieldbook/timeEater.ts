import {study} from './passNineteen';
import type {Brush} from './portraitInk';
import {fire} from './caldera';

const pitch='#221932',golden='#eec476',smoke='#9380b8';
// Each echo wears the same wound in time, but remembers just one arena phase.
function relic(d:Brush,phase:number){
  const {t,glow,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const robe=['#553478','#675969','#34668a','#984338'][phase];
  const edge=[golden,'#e3d2bc','#8ae6ff','#ff9957'][phase];
  const full=!phase;
  if(full){
    halo('#884fac',0,0,109);
    at(0,0,.28*t,()=>{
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
      const x=49+14*t*s;
      cord(robe,34,-24,21,-39,72,x,63);
      oval('#887584',x,65,29,25);
      for(let j=-1;j<2;j++)oval('#b6a5a2',x+17,65+j*13,13,7);
      hook(edge,13,-36,56,-80,83,-88,34);
    }else if(phase===2){
      for(let i=0;i<3;i++)hook(i===1?edge:robe,14,-5,18,-69,i*29,-99,28+21*i+t*s*12);
      for(let j=0;j<2;j++)ring(edge,3,0,0,72+17*j+6*t,65+17*j+6*t,0,.54,2.24);
    }else{
      for(let j=0;j<3;j++)fire(d,11-j*12,20+j*9,-.39-j*.13,1.19-j*.13);
      hook(edge,9,8,34,-1,60,-65,71);
    }
  });
  b(robe,-108,0,-20,-52,44,-40,82,0,44,40,-20,52);
  pair(()=>{
    hook(phase?edge:smoke,9,53,12,13,55,-90,2);
    hook(robe,10,48,23,95,26,104,4+t*4);
  });
  at(17+7*t,0,0,()=>{
    oval(pitch,0,0,43,35);e('#151329',5,0,36,28);
    halo(edge,5,0,full?41:35);
    at(0,0,(full?-.68:.21)*t,()=>{
      pair(()=>{
        p(pitch,2,0,14,20,-14,20,-3,0);
        l(edge,3,-14,20,14,20,0,0,-14,20);
        p(edge,-9,17,8,17,2,10);
      });
      fleck(glow,0,0,4);
    });
    if(full)ring(edge,3,0,0,46,38,-.13*t,.33,5.6);
  });
}
study('unmade_chronophage','Fracture','the devoured hour','a broken dial suspended around a hollow hood',74,d=>relic(d,0));
study('lesser_brute','Fracture','echo of the body','massive bare hands and a stone shroud',26,d=>relic(d,1));
study('lesser_conjurer','Fracture','echo of drowning','tidal ripples in the blue shroud',23,d=>relic(d,2));
study('lesser_herald','Fracture','echo of brimstone','a shroud trailing tongues of fire',24,d=>relic(d,3));
