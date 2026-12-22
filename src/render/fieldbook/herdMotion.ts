import type {Brush} from './portraitInk';
import {hoofStep,pulseAt} from './livingMotion';

// Each painting has its own footprint and signed windup/strike pose.
// During an idle the body can breathe without shuffling the hooves.
export function hoofPose(d:Brush,side:number,end:number,range:number,signed:number){
  if(d.stride===undefined)return {reach:d.phase===undefined?signed:0,lift:0};
  const step=hoofStep(d.stride,side,end===1);
  return {reach:range*step.reach,lift:step.lift};
}

// Swing a chain of fixed-length links from the muzzle. A delayed bend
// travels down the trunk and turns back through the last third. Draw each
// skin crease across the local tangent so it stays on the moving hide.
export function swingTrunk(d:Brush,hide:string,crease:string,root:number,width:number,length:number,
  bias:number,sweep:number,turn:number){
  const phase=d.stride??d.phase;
  if(phase===undefined)return;
  const path=[root,0],links=14;
  const amplitude=sweep*(d.stride===undefined ? .58 : 1);
  const curl=turn*(.26+.74*pulseAt(phase,1.9,2));
  let x=root,y=0;
  for(let i=1;i<=links;i++){
    const u=i/links;
    const wave=amplitude*Math.sin(phase-1.7*u)*Math.sin(Math.PI*.85*u);
    const angle=bias*u+wave-curl*Math.max(0,3*u-2)**2;
    x+=length/links*Math.cos(angle);
    y+=length/links*Math.sin(angle);
    path.push(x,y);
  }
  d.cord(hide,width,...path);
  for(let i=2;i<=10;i+=2){
    const x=path[2*i],y=path[2*i+1];
    const a=Math.atan2(path[2*i+3]-path[2*i-1],path[2*i+2]-path[2*i-2]);
    const dx=Math.sin(a)*width*.36,dy=Math.cos(a)*width*.36;
    d.l(crease,3,x+dx,y-dy,x-dx,y+dy);
  }
}
