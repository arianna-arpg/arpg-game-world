import {study} from './passEight';
import type {Brush} from './portraitInk';
import {snake,harvest} from './frontierStudies';
import {footfall,pulseAt,swayAt} from './livingMotion';

// Travel a bend down a fixed length of leather. The tip is the last
// link of the lash, so it cannot part from the wrist as the loop opens.
function lash(d:Brush,hide:string){
  const beat=d.phase??d.stride;
  if(beat===undefined){
    d.l('#d38951',5,26,1,80+14*d.t,13,68+12*d.t,50,26,61,-39,43,-60,61);
    d.hook(hide,5,-60,61,-78,72,-84,50);
    return;
  }
  let x=26,y=1;
  const line=[x,y];
  for(let i=0;i<16;i++){
    const u=i/15;
    const roll=pulseAt(d.phase,2.2+1.73*u,7);
    const arc=.16+2.91*(.5-.5*Math.cos(Math.PI*Math.min(1,1.43*u)));
    const angle=arc*(1-.85*roll)+.31*swayAt(beat,4.3*u)+.48*Math.sin(9*u);
    x+=11*Math.cos(angle);y+=11*Math.sin(angle);
    line.push(x,y);
    if(i===15)d.at(x,y,angle,()=>d.hook(hide,5,0,0,16,8,24,-6));
  }
  d.l('#d38951',5,...line);
}

// One continuous silhouette. The leather straps carry the lash across
// a bare forearm, with a single iron pauldron on the leading shoulder.
function taskmaster(d:Brush){
  const {t,dark,bone,gold,at,pair,e,oval,ring,p,b,l,cord,hook,fleck}=d;
  const skin='#79984d',iron='#657075',hide='#9a5937',paint='#b53e2c';
  const wind=pulseAt(d.phase,1.86,5),flick=pulseAt(d.phase,2.83,10);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride+Math.PI/2,s,0);
    const heel=step?-63+step.reach*29:-63,height=step?51-11*step.lift:39+9*t*s;
    cord('#583b32',23,-19,21,-54,30,heel,height);
    oval('#382936',heel+1,height-1,20,13,-.44);
    const x=45+s*(15*t-23*wind+26*flick+8*swayAt(d.stride));
    cord(skin,31,-11,24,1,72,x-3,66);
    at(x,67,-.22+(s>0?.21*t+.69*wind-.24*flick:0),()=>{
      if(s>0){
        cord(hide,7,-9,-3,28,1);
        lash(d,hide);
      }
      oval(hide,-15,0,13,19);
      l(gold,4,-19,-15,-18,15);
      oval(skin,6,1,18,16);
      for(let i=-1;i<2;i++)l('#495a34',3,10,8*i,19,8*i+1);
    });
  });
  b('#56332f',-59,-16,-45,-57,18,-49,46,0,18,49,-45,57,-59,16);
  pair(()=>{l('#372431',7,-47,25,-18,13,6,29);l('#b67d4f',3,-46,22,-20,11,2,25)});
  cord(hide,12,-44,38,-34,0,-28,-42);
  p('#80543b',-50,1,-38,-10,-25,-4,-29,12,-44,12);
  fleck(gold,-37,2,5);
  p(iron,-38,-28,-50,-58,-15,-86,12,-80,21,-47,-2,-34);
  l('#a6bbc0',6,-40,-59,-11,-77,6,-74);
  for(let i=0;i<3;i++)fleck(gold,-36+14*i,-48-8*i,4);
  oval(skin,-6,50,25,22);
  l(paint,8,-13,34,-6,54,-13,69);
  at(19+4*t+8*flick,0,.08*t+.22*wind-.18*flick,()=>{
    pair(()=>{
      p(skin,7,16,-63,65,-21,16);
      p('#b27654',-7,23,-48,55,-15,21);
      ring(gold,4,-34,44,6);
    });
    b(skin,-30,0,-21,-34,8,-40,36,-25,57,-17,57,17,36,25,8,40,-21,34);
    b('#99a753',22,-21,60,-19,63,-8,63,8,60,19,22,21);
    l(dark,5,44,-17,52,0,44,17);
    pair(()=>{
      l(paint,7,-11,28,6,27,26,24);
      p(dark,2,11,28,6,16,22);
      e('#ffcc59',18,14,5,4);
      hook(bone,9,50,16,48,24,33,22);
      l('#506331',4,1,21,7,12,21,7);
    });
    p('#9caf58',12,-4,33,-10,52,0,33,10,12,4);
    l('#cad57e',3,19,-2,32,-6,45,0);pair(()=>e('#46552c',35,6,3,1.9));
    l('#adc16b',5,-10,-13,-17,0,-12,11);
  });
}

study('hobgoblin_taskmaster','Upright','lash captain','iron shoulder and red cheek stripes',23,taskmaster);
study('skinshed_dervish','Beast','molting dancer','serrated scutes grown into sickles',18,d=>snake(d,false,true));
study('crowfeather_piper','Upright','crow scarecrow','hooked bill and splayed straw fingers',20,d=>harvest(d,0,true));
