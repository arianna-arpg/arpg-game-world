import type {expedition} from './expedition';
import {wingBeat} from './wingMotion';
import {footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

// Restore the complete Roster 1–4 edition, including the original pose rig.
export const selectedOpening=new Set([
  'wax_footman','wickling','wax_chandler','chandler_queen','candle_shrine',
  'speaker_of_dusk','hollow_vanguard','the_unworn','shepherds_hound','the_bellwether',
  'broken_ewe','wool_sheep','plow_ox','crofter','village_warden',
  'croft_warden','starfall_shardling','starfall_prism','gravity_warden','fallen_star',
  'smoulderling','the_ashmother','magpie_snatch','magpie_shrikeblade','the_magpie_king',
  'awakened_custodian',
]);

const moon='#f9ffb5',lime='#dced77',moss='#788842',pine='#475038';
function glimmer(d:Brush){
  const {t,pair,at,p,oval,e,halo,ring}=d;
  const glint=pulseAt(d.phase,1.8,6);
  pair(s=>at(-3,15,.1*s*t+.19*s*swayAt(d.phase,1.2),()=>{
    p(moss,8,-8,-77,2,-124,27,-34,23);
    p(lime,-2,1,-112,25,-45,15);
  }));
  // A moving ring crosses behind the glass bead and returns over its edge.
  const tilt=.26*t-.32+.32*swayAt(d.phase,.8);
  ring(lime,6,14,0,32,104,tilt,Math.PI/2,Math.PI*1.5);
  oval(moss,16,0,60,56);
  e(lime,20,0,53,50);e(moon,33,0,37+5*t+7*glint,40+5*glint);
  halo(lime,40,0,82+8*t+30*glint);
  e('#ffffe4',47,-17,13,9,-.64);
  ring(moon,7,14,0,32,104,tilt,-Math.PI/2,Math.PI/2);
}
function courtier(d:Brush){
  const {pair,at,b,hook,cord,t,oval,fleck,halo,l,e}=d;
  // Both fans open from one thorax. Short overlapping coverts close the
  // gap at the root while the outer primaries swing through the pulse.
  const fan=wingBeat(d.phase,6,.8);
  pair(s=>at(-10,13,.20*t+.3*fan.sweep,()=>{
    for(let j=4;j>=0;j--){
      const x=41-29*j+13*fan.tip+8*(j-2)*fan.fold;
      const y=128-6*(j-2)**2-41*fan.fold+5*(j-2)*fan.fan;
      b(j%2?'#a9c460':'#c4dd7e',-16,1,x*.53-24,y*.6,x-7,y-10,x+2,y+17,x*.5+28,y*.56,7,3);
      hook(j%2?lime:moon,13,0,14,x*.55+6,y*.6,x,y-2);
    }
    for(let j=0;j<3;j++)hook(moss,18,0,0,-12*j,46,5-25*j,68+5*s*t-16*fan.fold);
    l(lime,4,-9,6,-33,25,-53,59);
  }));
  oval(pine,-19,0,53,22);
  for(let j=0;j<3;j++)oval(j===2?moon:lime,-56+j*20,0,13,17+j*3);
  halo(lime,-45,0,58+7*t+26*pulseAt(d.phase,3));
  pair(s=>{
    const y=48+8*s*t+12*swayAt(d.phase,1.7);
    cord(moss,4,41,11,69,22,98,y);
    fleck(moon,98,y,7);
  });
  b(moss,9,0,25,-29,62,-16,67,0,62,16,25,29);
  pair(()=>fleck('#271f29',46,15,8));
  e(moon,29,-2,17,9);
}

const chert='#b77b45',sand='#e2b565',ivory='#ffe4a3',onyx='#402736';
function scorpion(d:Brush){
  const {pair,t,at,cord,hook,oval,b,l,fleck}=d;
  // Sweep the tail along one flank so the sting clears the back plates.
  const bend=14*t;
  const joints=[[-42,0],[-74,-6],[-100,-27],[-107,-63],[-88,-95],[-54,-112],[-22+(d.phase===undefined&&d.stride===undefined?bend:0),-107]];
  const phase=d.stride??d.phase;
  // Propagate the bend down the chain, preserving each link's length.
  if(phase!==undefined){
    const rest=joints.map(p=>p.slice());
    for(let i=1;i<joints.length;i++){
      const a=.055*i*swayAt(phase,i*.49),dx=rest[i][0]-rest[i-1][0],dy=rest[i][1]-rest[i-1][1];
      joints[i]=[joints[i-1][0]+dx*Math.cos(a)-dy*Math.sin(a),joints[i-1][1]+dy*Math.cos(a)+dx*Math.sin(a)];
    }
  }
  for(let i=1;i<joints.length;i++){
    const [x,y]=joints[i],[a,b]=joints[i-1];
    cord(chert,19,a,b,x,y);oval(sand,x,y,17,12,Math.atan2(y-b,x-a));
  }
  at(joints[6][0]+5,joints[6][1]+5,.19*t+.35*swayAt(phase,3.5),()=>{
    oval(chert,3,0,21,14,.53);hook(onyx,15,11,5,36,16,21,39);
  });
  pair(s=>{
    for(let j=0;j<4;j++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j,.26);
      const delta=step?16*step.reach:d.phase===undefined?(j%2?1:-1)*8*s*t:0;
      const x=-44+j*23,k=x*1.35+delta,h=12*(step?.lift??0);
      cord(chert,7,x*.66,21,k,56-Math.abs(j-1.5)*5-h*.4);
      hook(sand,9,k,50-h*.4,k+6,63-h,k+15,74-4*j-h);
    }
    cord(chert,12,34,18,56,52,76,52);
    at(75+9*s*t,53,.13*t,()=>{
      b(sand,-14,0,-4,-19,24,-24,46,-15,20,15,-2,17);
      hook(chert,16,15,8,50,21,67,1);
      hook(ivory,13,20,-11,57,-29+8*t,68,-6+5*t-17*pulseAt(d.phase,s*.7,6));
    });
  });
  oval(chert,-6,0,61,32);
  for(let i=0;i<4;i++){
    const x=-49+i*18,w=23+i*2;
    b(sand,x-11,0,x,-w,x+17,-w,x+9,0,x+18,w,x,w);
    l(ivory,3,x+1,-13,x+4,0,x+1,13);
  }
  oval(sand,34,0,26,26);
  pair(()=>{fleck(onyx,44,11,6);hook(chert,10,50,7,71,10,68,1)});
}
function ant(d:Brush,index=0){
  const {pair,t,at,cord,l,oval,hook,fleck}=d;
  const stride=d.stride!==undefined?Math.sin(d.stride-index*2.3)
    :d.phase!==undefined?0:Math.sin(index*2.3+t*1.2);
  const scan=swayAt(d.phase,index*1.62);
  at(0,0,.09*stride,()=>{
    pair(s=>{
      for(let j=-1;j<=1;j++){
        const foot=d.stride===undefined?undefined:footfall(d.stride-index*2.3,s,j+1);
        const x=j*42+(foot?foot.reach*19:(j===0?-1:1)*s*stride*11),y=42-10*(foot?.lift??0);
        cord('#714234',8,j*14,7,x,y);
        l('#e0a062',5,x,y,x+10*j+6*(foot?.reach??0),y+21);
      }
      l('#e3a060',6,64,12,80,33+8*scan*s,104,39+7*stride*s+26*scan*s);
    });
    oval('#633638',-49,0,49,36);
    hook('#c67b46',11,-23,-15,-51,-33,-83,-9);
    oval('#af603b',9,0,22,25);oval('#c47b44',55,0,29,28);
    pair(()=>fleck(onyx,67,17,8));
  });
}
const basalt='#572e38',rust='#99483d',lava='#ff942c',hot='#ffdf70';
function mantle(d:Brush,i:number,tip:boolean){
  const {t,pair,oval,hook,b,l,e}=d;
  // A single heat wave runs down the simulated links. Leave the path to the worm controller.
  const surge=pulseAt(d.phase,.4+i*.82,6);
  // The rear plates taper but their spacing stays constant. Each local
  // +x axis already points at the preceding plate, even through a bend.
  if(d.phase!==undefined&&i>=3){
    const reach=86+22*(i-3);
    d.p(basalt,38,-31,reach,-14,reach,14,38,31);
    d.l(lava,16,42,0,reach,0);
    d.l(hot,3+6*surge,55,0,reach-2,0);
  }
  if(tip)pair(s=>hook(rust,32,-10,12,-86,39,-131,12+t*10+s*26*swayAt(d.phase,1.9)));
  oval(lava,1,0,74,59);
  b(basalt,-83,0,-54,-63,3,-77,50,-53,55,-12,36,1,60,39,0,70,-51,66);
  b(rust,-70,1,-51,-44,4,-61,34,-42,8,-9,28,36,-35,49);
  l(lava,7,-47,-56,-59,-28,-50,-11,-67,7,-53,41);
  l(hot,3+7*surge,-50,-28,-50,-11,-67,7);
  if(surge>.01)d.halo('#ff9235',-39,0,57*surge);
  l(lava,5,49,-33,20,-12,31,-4,4,13);
  l(hot,3,48,-33,21,-12);
  const side=i%2?1:-1;
  e(lava,-29,24*side,9+2*t);e(hot,-30,23*side,5+4*surge);
  pair(()=>hook(rust,22,9,48,-5,67,-41,81));
}
function swimmer(d:Brush){
  const {t,pair,hook,b,oval,l,fleck,halo}=d;
  const surge=pulseAt(d.phase,.4,6);
  pair(s=>{
    const sweep=18*swayAt(d.phase,1.1*s);
    hook(rust,29,-29,31,-68,81,-98,86+10*t+sweep);
    hook(lava,9,-33,39,-63,69,-83,76+10*t+sweep);
  });
  b(basalt,-83,-29,-41,-77,39,-81,98,-44,113,8,88,61,2,82,-82,52);
  b('#cd5a31',-65,-43,1,-75,65,-57,92,0,72,48,3,72,-66,42);
  b(lava,-54,0,-48,-51,34,-49,64,0,23,44,-42,51);
  pair(()=>{
    oval('#362337',48,46,23,17,-.56);
    fleck(hot,53,44,12);d.e(onyx,57,44,4,7,.20);
    hook(rust,17,35,36,-24,36,-44,17);
    l(hot,5,-65,31,-27,18,-13,21,-3,8);
  });
  l(basalt,10,72,-36,95+9*t,-15,90+9*t,17,72,36);
  l(hot,4,79,-28,95+9*t,-10,87+9*t,19);
  halo(lava,-24,0,47+8*t+32*surge);fleck(hot,-22,0,7+8*surge);
}

export const finishing:typeof expedition=new Map([
  ['glimmerling',{family:'Glimmerkin',frame:'light mote',mark:'a tilted hoop around a tailed bead of light',radius:7,paint:glimmer}],
  ['glimmer_courtier',{family:'Glimmerkin',frame:'court lantern',mark:'two fans of pale quills and a banded lamp',radius:12,paint:courtier}],
  ['sand_scorpion',{family:'Chitin',frame:'scorpion',mark:'a hooked tail raised along the left flank',radius:12,paint:scorpion}],
  ['ant_trail',{family:'Wild',frame:'ant column',mark:'ten copper ants walking out of step',radius:5,paint:ant,section:ant,continuous:true}],
  ['magma_swimmer',{family:'Elemental',frame:'magma swimmer',mark:'a blunt hot snout and cracked basalt scales',radius:16,paint:swimmer,section:mantle,continuous:true}]
]);
