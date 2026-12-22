import {study} from './passNineteen';
import {pulseAt} from './livingMotion';
import type {Brush} from './portraitInk';

const currant='#7d3540',copper='#bf5845',amber='#ec9564',bile='#a8c737',lemon='#e1f568',gall='#687f30';
function slick(d:Brush,volt:boolean,small:boolean){
  const {t,glow,at,tint,oval,b,wash,l,cord,hook,fleck,gaze,halo}=d;
  const body=volt?bile:copper,edge=volt?lemon:amber,low=volt?gall:currant;
  const phase=d.phase;
  const x=6*t,y=phase===undefined?9*t:14*Math.cos(phase);
  // The smaller ooze shares one end of its parent's contour and the same trailing wake.
  b(low,-127,27+y,-57,24,-68,-14,-19,-44,35,-33,63,19,-31,48,-71,41);
  l(edge,5,-55,29,-78,38+y,-109,32+y);
  fleck(body,-105,52+y,7);
  if(!small){
    for(const [u,v,r] of [[-58,-22,24],[-14,-49,21],[41,-31,30],[-40,36,32],[22,41,24]]){
      const bulge=phase===undefined?0:Math.sin(phase-Math.atan2(v,u));
      oval(body,u-x+u*.17*bulge,v+y*.45+v*.17*bulge,r*(1+.19*bulge),r*.84);
    }
    hook(low,17,-8,31,-54,106,-101,41+y);
    hook(edge,6,-13,38,-55,94,-92,53+y);
  }
  if(volt&&!small){
    cord(gall,16,0,15,-24,61,35,76,69,39+12*t);
    oval(body,64,43+12*t,16,14);
    l(glow,3,34,57,54,42,49,53,68,45+12*t);
  }
  at(x,0,.09*t,()=>{
    b(body,-67,13,-37,-51,18,-65,65,-33,87,5,55,47,11,56,-56,37);
    wash(edge,-55,3,-23,-43,32,-50,56,-28,74,3,42,31,-21,42);
    l(tint(edge,.68),5,-41,-6,-28,-30,6,-38);
    if(!small){
      l(low,4,-51,14,-4,2,4,11,32,-5);l(low,3,-6,5,-13,-18,12,-29);
      for(const [u,v,r] of [[-23,26,8],[4,16,13],[-2,-21,10],[36,33,7]]){
        gaze(u,v,r,low);
      }
    }
    gaze(42,-4,small?18:21,low);
    for(let j=0;j<3;j++)fleck(edge,-36+j*14,-10+j*7,4+j%2);
  },(small?.84:1)*(phase===undefined?1:1+.13*t),(small?.84:1)*(phase===undefined?1:1-.13*t));
  if(volt){
    if(small)gaze(2,18,8,low);
    const z=small?30:58;
    const discharge=phase===undefined?0:pulseAt(phase*2,0,6);
    l('#fcffa1',5+3*discharge,-83,23+y,-42,-3-18*discharge,-44,10,4,2);
    l('#fffedc',3+3*discharge,12,-z,53,-z-y,40,-z-10-13*discharge,81,-22-y);
    halo(lemon,-45,6,26+28*discharge);fleck(glow,81,-22-y,5+5*discharge);
    if(discharge>.1)halo('#f4ffa1',81,-22-y,42*discharge);
  }
}
study('lesser_ooze','Glut','red slick','a single eye trailing a thin wake',13,d=>slick(d,false,true));
study('viscous_ooze','Glut','budding slick','uneven lobes and a curling wake',25,d=>slick(d,false,false));
study('galvanic_ooze','Glut','charged slick','lime blisters joined by electrical arcs',26,d=>slick(d,true,false));
study('galvanic_globule','Glut','shed globule','a bright charged daughter cell',12,d=>slick(d,true,true));
