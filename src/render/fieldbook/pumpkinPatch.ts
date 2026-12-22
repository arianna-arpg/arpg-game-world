import {study} from './passTwenty';
import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const rind='#a2471f',bright='#f08827',hay='#edbe66',leaf='#82903f',bark='#724630',seed='#4e2230';
function jack(d:Brush,x:number,r:number,cut:'small'|'split'|'royal'|'sewn'|'grin'){
  const {t,at,pair,wash,oval,hook,l,b,p,glow,dark,halo}=d;
  const ripe=cut!=='sewn',royal=cut==='royal';
  const flame=pulseAt(d.phase,x*.12,5)+.47*pulseAt(d.phase,x*.12+1.25,10);
  at(x,0,t*.075+(ripe?.074:.23)*swayAt(d.phase,x*.11),()=>{
    // Five ribs curve away from a single recessed stalk.
    oval(rind,0,0,70,68);
    for(let j=-2;j<=2;j++){
      const w=67-Math.abs(j)*10;
      b(ripe?j%2?'#d5641d':bright:'#b27341',-59,0,-w,j*29-18,19,j*36-20,w,j*20,w-11,j*29+17,-6,j*33+18);
      wash(ripe?'#ffb444':hay,-51,0,-23,31*j-18,26,27*j-12,-21,28*j-5);
    }
    pair(()=>{
      hook(leaf,16,-39,1,-64,28,-81,30+6*t+15*swayAt(d.phase,1.72));
      if(cut==='sewn'){
        l(dark,7,0,14,18,34);l(dark,7,3,36,18,15);
      }else{
        p(seed,-15,38,17,11,26,39);halo('#ffba38',13,28,19+4*t+26*flame);
        p(glow,-4,34,15,19,20,35);
      }
    });
    if(cut==='split'){
      p(seed,27,-46,53,-22,42,-15,66,-6,58,24,27,46,38,18,25,7,41,-10);
      hook('#ffbe39',8+10*flame,40,24,56,3,41,-24);
    }else if(royal||cut==='grin'){
      p(seed,26,-43,45,-25,39,-16,49,-7,42,4,51,14,28,43,56,30,65,-11);
      l(glow,5+6*flame,49,-26,60,0,46,25);
    }else{
      l(seed,5,41,-22,54,1,41,22);
      for(let i=-1;i<=1;i++)l(seed,4,44-i*i*4,i*13,56-i*i*5,i*13);
    }
    hook('#586336',19,-45,0,-89,-18,-87,17);
  },r);
}
function gourd(d:Brush){
  const {t,pair,cord,hook}=d;
  pair(s=>{
    for(const i of [-1,1]){
      const foot=d.stride===undefined?undefined:footfall(d.stride,s,i===1?0:1);
      const x=i*55+(foot?26*foot.reach:d.phase===undefined?i*11*t*s:0),h=21*(foot?.lift??0);
      cord('#566430',9,12*i,26,x,64-h*.4,x-9,92-h);
      hook(leaf,7,x-10,88-h,x+7,108-h,x+19,95-h+(d.phase===undefined?s*11*t:6*swayAt(d.phase,i+s)));
    }
  });
  jack(d,2,1.02,'small');
}
function lurker(d:Brush){
  const {t,at,cord,hook}=d;
  for(let j=0;j<8;j++)at(0,0,j*.785+.17*t,()=>{
    // Project the local reach of a radial vine onto the direction of travel.
    const step=d.stride===undefined?undefined:footfall(d.stride,1,j,.19);
    const a=j*.785+.17*t,reach=23*(step?.reach??0);
    const u=(j%2?113:99)+reach*Math.cos(a)-16*(step?.lift??0);
    const v=(j%3?1:-1)*(31+19*t)+16*swayAt(d.phase,.785*j)-reach*Math.sin(a);
    cord(j%2?leaf:'#616329',12,35,0,72,-22,81,v,u,v);
    hook(hay,8,u,v,u+20,v-8,u+17,v-24);
  });
  jack(d,0,1.08,'split');
}
export function bundle(d:Brush,x:number,y:number,a:number,r:number){
  const {t,at,cord,l,hook}=d;
  at(x,y,a,()=>{
    cord(bark,18,-36,0,16,0);
    for(let j=-3;j<=3;j++)hook(j%2?hay:'#b48440',7,-10,j*2,23,j*5,41+j%3*4,j*9+6*t+10*swayAt(d.phase,j*.59+x*.021));
    l(bark,8,-3,-11,-3,11);l(hay,4,-9,-11,-9,11);
  },r);
}
function watcher(d:Brush){
  const {t,p,pair,cord,hook,l}=d;
  p('#714032',-12,0,-74,-61,-68,-17,-115,14*swayAt(d.phase,1),-73,26,-89,48+13*swayAt(d.phase,1.8),-23,36);
  cord(bark,13,-111,0,32,0);
  pair(s=>{
    cord(bark,10,-5,7,-12+s*7*t,99);
    bundle(d,-12+s*7*t,93,1.6,.74);
    bundle(d,-76,19,2.58,.69);
    hook('#a5623d',10,-13,6,-25,46,-9,77);
  });
  l(hay,4,-13,-57,-7,-57);
  jack(d,24,.68,'sewn');
}
function sower(d:Brush){
  const {t,pair,cord,b,hook,ring,e,at}=d;
  b('#ac5c2d',35,0,-28,-43,-108,-54,-93,6,-108,57,-9,45);
  pair(s=>{
    hook(hay,9,21,17,-57,18,-83,42);
    cord(bark,13,21,22,-19,74,36+s*9*t,74);
  });
  bundle(d,32-9*t,-74,.3,.56);
  at(75+9*t,75+14*swayAt(d.phase,1.2),.22*t+.32*swayAt(d.phase,.54),()=>{
    ring(hay,4,-18,0,27,19);
    jack(d,0,.36,'grin');
    for(let j=0;j<3;j++){
      if(d.phase===undefined)e(hay,-35-j*19,15+j*6+6*t,4);
      else{
        const u=cycleProgress(d.phase,2.094*j);
        e(hay,-20-95*u,9+33*u*u+6*t,6*Math.sin(Math.PI*u),4*Math.sin(Math.PI*u),4*u);
      }
    }
  });
  jack(d,30,.66,'grin');
}
function effigy(d:Brush){
  const {t,pair,cord,p,hook,l}=d;
  pair(s=>{
    bundle(d,-72,33,2.91,.97);
    const fist=23*pulseAt(d.phase,1.4*s,4);
    cord(bark,31,-3,23,-39,83,30+8*t*s+fist,84-fist*.52);
    bundle(d,37+8*t*s+fist,85-fist*.52,-.08-.012*fist,1.3);
    for(let j=0;j<3;j++)hook(hay,11,-6,42+10*j,-52,84,-69,46+j*12);
    p('#8f6034',19,3,-16,59,-93,54,-80,0);
    for(let j=0;j<3;j++)l(hay,4,-69+j*15,4,-57+j*15,27,-66+j*15,54);
  });
  jack(d,38,.83,'sewn');
}
function king(d:Brush){
  const {t,pair,p,hook,cord,bone,gold}=d;
  pair(()=>{
    p('#8a2836',3,3,-17,66,-122,63,-91,24,-135,0);
    hook(gold,7,-12,37,-85,21,-119,61);
    cord(bark,13,17,40,-11,81,41,84);
    for(let j=0;j<3;j++)hook(j%2?leaf:'#61662b',16,-5,27,-67,38+j*14,-102,16+j*24+9*t+14*swayAt(d.phase,j*.94));
  });
  pair(()=>hook(gold,5,-4,55,-69,60,-113,40+16*t));
  bundle(d,39,81,-.34,.73);
  d.at(41,-84,.23*swayAt(d.phase,1.35),()=>{
    cord(bark,9,-138,5,-12,-9,44+9*t,-16);
    hook(bone,16,44+9*t,-16,124,26,95,101+13*t);
  });
  jack(d,35,1.05,'royal');
  pair(()=>{
    hook(leaf,13,-13,39,-14,87,-68,88+9*t);
    hook(gold,7,-38,74,-79,91,-66,108+10*t);
  });
}
study('gourdling','Carven','walking gourd','four sprouting vine legs and a stitched smile',12,gourd);
study('patch_lurker','Carven','creeping squash','eight winding roots beneath a split rind',19,lurker);
study('scarecrow_watcher','Carven','field scarecrow','a crossbar, straw fingers and crossed stitches',19,watcher);
study('lantern_sower','Carven','seed keeper','a second lit gourd shedding golden seeds',21,sower);
study('harvest_effigy','Carven','bound sheaves','bales of straw with heavy bundled fists',33,effigy);
study('carven_king','Carven','lord of harvest','a hooked reaping blade and living vine regalia',36,king);
