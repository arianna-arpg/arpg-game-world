import {wingBeat} from './wingMotion';
import {footfall,pulseAt,swayAt} from './livingMotion';
import {study} from './passSixteen';
import type {Brush} from './portraitInk';

const fawn='#b39372',pink='#cd9081',cream='#f5ddb1',ash='#6a6264',buff='#afa092',umber='#5f4639';
function hare(d:Brush){
  const {t,dark,bone,at,pair,e,oval,b,l,hook,fleck}=d;
  const spring=pulseAt(d.stride,.64,3),reach=pulseAt(d.stride,2.45,3);
  const bound=d.phase===undefined?t:0;
  oval(cream,-89-10*spring,5*swayAt(d.phase,1),19);
  pair(s=>{
    const x=-52-20*bound-13*spring;
    oval(fawn,x+9,32,32,19,.31);
    hook(bone,17,x,37,x-23,46,x-30,35+7*s*bound-10*spring);
    oval(bone,38+16*bound+21*reach,32,23,10);
  });
  oval(fawn,-27,0,60,41);
  hook(cream,14,-72,-4,-46,-25,-13,-19);
  at(42+10*t,0,.09*t,()=>{
    oval('#cfb18b',0,0,38,34);
    pair(s=>{
      at(-19,13,-.30-.18*t*s+.32*pulseAt(d.phase,1+s*.51,11)+.29*spring,()=>{
        b(fawn,17,6,-16,7,-59,37,-105,52,-82,11,-28,-12);
        hook(pink,13,-8,3,-44,7,-92,44);
        l(bone,4,-10,6,-42,13,-75,33);
      });
      fleck(dark,20,20,7);oval(cream,34,7,14,10);
    });
    e(umber,44+4*pulseAt(d.phase,4.8,12),0,5,6);
  });
}
// The diagonal legs reach and gather in opposite pairs.
export function paws(d:Brush,col:string,feet:string,k=1,reach=23){
  const {t,bone,pair,oval,l,cord}=d;
  pair(s=>{
    for(const j of [-1,1]){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j===1?0:1,k>1 ? .64 : .18);
      const stance=d.phase===undefined?t:0;
      const x=j*47-13,y=39*k-13*(step?.lift??0);
      const u=x+j*9+reach*(step?step.reach:stance*j*s),v=u+j*20+(step?5*step.lift:9*s*stance);
      cord(col,15*k,x,16,x-19,y,u,y+8);
      oval(col,x-10,y-10,26*k,15*k,.43*j);
      cord(feet,9*k,u,y+8,v,y+3);
      oval(feet,v,y+4,10*k,8*k);
      for(const i of [-1,0,1])l(bone,2.8,v+5,y+4+i*4,v+11,y+3+i*5);
    }
  });
}
export function muzzle(d:Brush,col:string,light:string,eye:string,ears=true){
  const {dark,pair,e,oval,p,b,hook,fleck}=d;
  b(col,-44,0,-17,-41,23,-28,42,-10,46,16,8,37,-35,27);
  pair(()=>{
    if(ears){
      p(col,3,21,-36,47,-32,15,-22,6);
      p(umber,-6,22,-29,39,-24,17);
    }
    p(light,39,10,16,11,-4,31,24,26);
    e(dark,17,17,8,5,-.35);fleck(eye,21,16,3.8);
    hook(light,7,18,10,7,8,-6,16);
  });
  b(light,7,0,34,-12,57,-15,70,0,57,15,32,12);
  oval(dark,58,0,9,12);
}
function wolf(d:Brush){
  const {t,at,pair,p,b,hook}=d;
  const y=21+19*t+21*swayAt(d.phase??d.stride,1.38);
  hook(ash,27,-60,1,-110,-14,-167,y);hook(buff,13,-74,2,-111,0,-159,y);
  hook(cream,11,-131,y*.61,-150,y-1,-166,y);
  paws(d,ash,buff);
  b(ash,-105,0,-69,-39,-31,-24,13,-46,38,0,7,45,-32,25,-68,38);
  pair(()=>{
    hook(buff,15,-26,4,-57,30,-91,15);
    p('#857974',37,7,2,43,-28,49,-16,30,-59,35,-38,4);
    hook(cream,9,15,17,-3,32,-41,31+6*pulseAt(d.phase,2.2,4));
  });
  hook('#453d43',15,22,0,-32,-10,-82,0);
  at(45+7*t+8*pulseAt(d.phase,3.6,5),0,.14*t,()=>muzzle(d,buff,cream,'#ffba5a'));
}
function skitter(d:Brush){
  const {t,dark,bone,at,pair,oval,b,cord,hook,fleck}=d;
  const sand='#d0a456',sun='#ffe09a',beat=d.phase??d.stride;
  pair(s=>{
    for(let j=0;j<3;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j,.25);
      const x=-53+j*43,dx=step?25*step.reach:d.phase===undefined?15*s*t*(j%2?-1:1):0;
      const u=1.43*x+dx,h=59-14*(step?.lift??0);
      cord(umber,7,x,21,u,h);
      hook(sand,7,u,h,u+3,h+28,u-19,h+42-11*j);
    }
    // Each feeler tests the ground twice. Its gold tip is the last joint.
    const tap=pulseAt(d.phase,2+s,11)+.66*pulseAt(d.phase,2.7+s,16);
    const sweep=swayAt(beat,s*.94);
    const x=117+9*sweep-21*tap,y=51+t*s*14+16*tap;
    cord(sand,4,48,9,94,30+16*sweep,x,y);fleck(sun,x,y,6);
  });
  oval(umber,-11,0,74,53);
  for(let i=0;i<3;i++)at(-49+i*31+6*swayAt(beat,1.5-i*.64),0,0,()=>{
    const w=i===0?45:51;
    b(i===1?'#b78345':sand,-40,1,-16,-w-10,21,-w,3,0,21,w,-16,w+10);
    hook(sun,7,6,-w+5,-14,-11,-8,29);
  });
  oval(sand,45,0,29,28);
  pair(()=>{fleck(dark,56,18,7);hook(bone,10,62,12,83,23,93,5)});
}
function thicket(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,hook,fleck}=d;
  const moss='#66764b',reed='#a0ac71';
  hook(moss,22,-46,5,-116,56*t,-161,-24*t+27*swayAt(d.phase??d.stride,1.2));
  paws(d,moss,'#a6986f',1.16,20);
  oval(moss,-20,0,76,42);
  for(let i=0;i<5;i++){
    const x=18-19*i;
    pair(()=>{
      p(i%2?reed:moss,x+28,3,x,34,x-32,51+9*pulseAt(d.phase,1+i*.66,4),x-16,16);
      hook(bone,10,x+17,6,x+6,31,x-6,59-i*3+15*pulseAt(d.phase,1+i*.66,4));
    });
  }
  for(let i=0;i<4;i++)hook('#e0d5a2',12,17-i*22,0,-10-i*22,7,-25-i*22,1);
  at(49+8*t,0,.1*t,()=>{
    p(moss,-43,-11,-28,-44,26,-26,67,0,21,30,-34,41);
    pair(()=>{
      hook(reed,14,10,13,-8,33,-49,52);
      p(dark,5,21,19,10,39,8,22,23);fleck('#ff9b48',23,15,5);
      hook(bone,9,36,14,53,29,73,6);
    });
    e(umber,48,0,11,9);
  });
}
function vulture(d:Brush){
  const {t,dark,bone,at,pair,oval,p,b,l,hook,fleck}=d;
  const quill='#765b4d',pale='#d9bf95';
  const w=wingBeat(d.phase,4,.86),search=pulseAt(d.phase,3.18,4);
  for(let i=-2;i<=2;i++)hook(quill,14,-33,5*i,-68,i*10,-87,(14+6*search)*i+12*w.bank);
  pair(s=>{
    hook('#b17d43',7,1,14,35,47,53,39+4*s*t);
    at(-5,21,.23*t+.32*w.sweep+.1*s*w.bank,()=>{
      for(let j=0;j<6;j++){
        const x=-76+j*19+13*w.tip,y=87+j*(7+w.fan*2)+8*t;
        p(j%2?quill:'#937465',-19,21,x-7,y-20,x,y,x+15,y-21,22,17);
        l(pale,2,x+2,y-15,x*.54,40);
      }
      b(fawn,-39,2,-65,64,-32,76,0,97,29,69,35,7);
      for(let j=0;j<3;j++)hook(pale,10,13-j*16,16,16-j*21,47,-11-j*16,75-j*9);
    },1,1-.32*w.fold-.15*s*w.bank);
  });
  oval('#aa896e',-16,0,53,27);hook(quill,12,7,0,-26,-11,-68,0);
  const turn=.09*t+.46*swayAt(d.phase,1.9),reach=21*search;
  if(d.phase!==undefined)d.cord(pink,18,12,0,39,5*w.bank,24+(41+reach)*Math.cos(turn),(41+reach)*Math.sin(turn));
  at(24+reach*Math.cos(turn),reach*Math.sin(turn),turn,()=>{
    pair(()=>{hook(bone,21,30,4,7,27,-13,29);l(quill,4,6,4,-3,21)});
    oval(pink,44,0,23,18);pair(()=>fleck(dark,48,13,5));
    hook(cream,19,56,0,92,-4,80,19);
    hook(umber,8,75,4,86,9,80,20);
  });
}
study('meadow_hare','Beast','meadow hare','white scut and long pink-lined ears',8,hare);
study('plains_wolf','Beast','plains wolf','silver ruff and cream-tipped brush',17,wolf);
study('sand_skitterer','Arthropod','sand skitterer','sandy plates and long feelers',15,skitter);
study('thicket_stalker','Beast','thicket stalker','ivory barbs and low leaf-green haunches',23,thicket);
study('dune_vulture','Beast','dune vulture','bare neck, hooked bill and fanned primaries',15,vulture);
