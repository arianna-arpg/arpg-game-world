import {study} from './passEleven';
import {pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const plum='#723850',sinew='#ac5069',marrow='#d5ae8b',rift='#381e3c',iris='#e89ae0';

// The dead remain separate along one flexing, exposed spinal cord.
function remnant(d:Brush,x:number,y:number,a:number,k:number){
  const {bone,at,pair,e,p,b,l,fleck}=d;
  at(x,y,a,()=>{
    b(bone,-28,-17,-4,-28,15,-16,31,-12,28,13,11,16,0,27,-29,18);
    pair(()=>{e(rift,7,11,8,6);fleck(iris,9,10,3)});
    p(plum,11,0,17,-3,17,3);
    for(let i=-1;i<=1;i++)l(marrow,2,23,5*i,29,5*i);
  },k);
}
function leviathan(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  // This is a single painted spine. Send the bend back from the skull,
  // keeping each pair of ribs on its own vertebra as the tail whips.
  const phase=d.stride??d.phase;
  const bend=(i:number)=>phase===undefined?29*Math.sin(i*.62-.35+t*.87)
    :(d.stride===undefined?18:39)*Math.sin(phase+i*.51-.35);
  const knots=Array.from({length:12},(_,i)=>[-214+i*21,bend(i)*(1-i*.063),.29+i*.063]);
  for(let i=0;i<11;i++){
    const [x,y,k]=knots[i],[X,Y]=knots[i+1];
    cord(plum,47*k,x,y,X,Y);
    at(x,y,Math.atan2(Y-y,X-x),()=>{
      pair(s=>{
        hook(marrow,12,0,2,10,49,-22,47+(s===1?4:0));
        hook(bone,8,0,6,8,43,-11,43);
      });
      oval(bone,0,0,14,12);
    },k);
  }
  function rake(x:number,y:number,X:number,Y:number,s:number){
    cord(sinew,15,x,y,(x+X)*.5-25,Y,X,Y);
    hook(marrow,12,x,y,(x+X)*.5-25,Y,X,Y);
    at(X,Y,.23*t+.32*swayAt(phase,x*.02),()=>{
      oval(bone,0,0,10,13);
      for(let j=-1;j<=1;j++)hook(bone,7,4,j*6,22,15*j,34-j*j*5,9*j-6*s);
    },s>0?1:.78);
  }
  const reach=(delay:number)=>22*swayAt(d.stride,delay);
  rake(-84,-15,-56+12*t+reach(1.3),-82,-1);rake(-24,23,52+12*t+reach(3.7),89,1);
  rake(32,-33,93-14*t+reach(.1),-86,1);
  b(plum,-120,0,-47,-39,-9,-62,62,-58,106,0,47,69,-18,42);
  pair(s=>{
    hook(sinew,23,-71,10,8,85,83,22);
    for(let i=0;i<4;i++){
      const x=-75+25*i;
      hook(i%2?marrow:bone,14,x,0,x-29,45+i*15,x+19,39+i*9+t*5*s+11*pulseAt(phase,3.1-i*.52,5));
    }
    hook(bone,18,4,26,-8,80,-73,95+7*t*s);
  });
  for(let j=0;j<5;j++)oval(bone,-86+j*23,5*Math.sin(j+.5*t),15,12);
  remnant(d,-44,-37,-.82+.27*swayAt(phase,1.6),.71);
  remnant(d,3,42,.39+.23*swayAt(phase,.4),.83);
  remnant(d,-16,-51,-.43+.21*swayAt(phase,1),.57);
  at(55,0,.09*t,()=>{
    const gap=32+t*9+17*pulseAt(phase,2.2,5);
    b(rift,-37,-32,40,-gap-10,102,0,40,gap+10,-36,38);
    l(sinew,10,-17,1,19,2,46,1,77,-9,113,9+17*t);
    pair(s=>{
      hook(bone,24,-5,31,43,gap+28,103,gap*.43);
      for(let j=0;j<6;j++){
        const x=19+13*j,y=gap+4-j*j*.63;
        hook(bone,7,x,y,x-1,y-11,x-8,y-(j%2?12:20));
      }
      hook(marrow,17,-17,24,11,81,78,67+s*6*t);
      p(bone,-39,4,-21,32,1,46,35,37,16,17,38,9,13,4,-7,-3);
      e(rift,4,26,14,9,-.21);fleck(iris,8,25,6);
    });
    p(bone,-38,0,-9,-17,22,-4,40,0,22,4,-9,17);
    l(plum,3,-22,0,-3,-6,2,1,21,0);
  });
}
study('ult_ossuary_leviathan','Beast','grave leviathan','many graves along one spine',59,leviathan);
