import {study} from './passTwentyOne';
import {pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const iron='#45546c',nickel='#91a6b3',steel='#d9e5e9',night='#19263b',ice='#9af7ff';
function blade(d:Brush,x:number,y:number,size:number,a:number){
  const {at,p,cord,l}=d;
  at(x,y,a,()=>{
    cord(iron,8,-24,0,8,0);
    p(nickel,0,-9,21,-13,91,0,18,13,0,9);
    p(steel,0,-9,21,-13,91,0,2,0);
    l(iron,7,0,-19,1,19);
  },size);
}
function harness(d:Brush,grand:boolean){
  const {t,pair,p,at,hook,b,l,oval,halo,gem,gold}=d;
  const rim=grand?gold:nickel;
  pair(s=>{
    const x=57+s*12*t,y=grand?87:69;
    if(grand)hook(iron,26,-40,33,-91,75,-125,78+9*s*t);
    p(iron,-9,29,-66,43,-94,22,-64,0,-4,8);
    hook(rim,8,-19,20,-39,47,-85,25);
    at(-5,grand?61:52,.09*t*s,()=>{
      p(iron,-31,-7,18,-24,30,5,9,25,-24,21);
      p(nickel,-30,-4,15,-18,22,4,-18,8);
      l(rim,5,-21,16,6,21,24,10);
    });
    if(s===1)blade(d,x-8,y,grand?1.04:.86,-.12+.18*t);
    at(x,y,-.13*s,()=>{
      oval(nickel,0,0,16,14);
      for(let j=-1;j<=1;j++)l(iron,3,1,j*6,13,j*6);
      l(rim,6,-12,-11,-12,11);
    });
  });
  p(night,-82,0,-28,-30,2,0,-28,30);gem(ice,-39,0,14);halo(ice,-39,0,18);
  b(nickel,-3,-11,15,-38,57,-38,86,-2,62,37,19,37);
  p(night,39,-31,75,-18,81,0,74,19,39,30);
  pair(()=>{l(ice,4,58,11,61,19);hook(rim,9,49,32,17,39,-1,12);
    if(grand)hook(gold,14,29,25,1,56,-39,25)});
  p(rim,2,0,42,-7,81,0,43,7);l(steel,3,14,-1,61,-1);
}
function vanguard(d:Brush){harness(d,false)}
function train(d:Brush,i:number,tip:boolean){
  const {at,t,halo,ring}=d;
  const swivel=d.phase===undefined?.38+.36*t:d.phase-i*Math.PI/4;
  at(0,0,(i%2?1:-1)*swivel,()=>{
    halo(ice,0,0,64);
    if(tip)ring(nickel,7,-9,0,36);
    blade(d,-29,0,1.02,0);
  });
}
function swarm(d:Brush){
  const {t,pair,halo}=d;
  pair(s=>{
    const fan=d.phase===undefined?0:Math.cos(d.phase)*s;
    blade(d,14+19*fan,44+12*t,.94,.19*t-.21*fan);
  });
  halo(ice,0,0,39);
  blade(d,37+10*t,0,1.12,0);
}
function shield(d:Brush){
  const {t,pair,oval,p,l,e,halo}=d;
  const glance=swayAt(d.phase,1.3),blink=pulseAt(d.phase,1.25,20);
  pair(s=>oval(nickel,8+9*s*t,73+7*swayAt(d.phase,.9*s),24,17));
  p(iron,-124,0,-45,-62,35,-78,76,-45,82,39,39,76,-41,63);
  p(steel,-110,0,-33,-58,29,-65,67,-38,69,37,31,64,-34,52);
  p('#687e94',-94,0,-28,-47,30,-55,55,-31,58,32,32,54,-28,44);
  pair(s=>{
    l(iron,6,-38,9,42,39);
    const x=34+s*5*glance,y=18-s*1.5*glance;
    e(night,34,18,14,6,-.31);halo(ice,x,y,15-11*blink);
    e(ice,x,y,8,4-3.6*blink,-.31);
  });
  oval(nickel,-30,0,25+4*pulseAt(d.phase,2.4));l(steel,5,-2,0,51,0);
}
function unworn(d:Brush){harness(d,true)}
study('hollow_vanguard','Hollowborn','empty harness','a blue ember suspended between loose steel plates',21,vanguard);
study('blade_swarm','Hollowborn','living blades','a flying trident of blades followed by four spinning knives',14,swarm,train);
study('shield_anima','Hollowborn','animated kite shield','a raised boss beneath a watchful ridge',21,shield);
study('the_unworn','Hollowborn','embossed harness','swept brass cheek guards and trailing waist plates',32,unworn);
