import {study} from './passTwentyOne';
import {footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const bone='#e8d5aa',cream='#fff1c8',mud='#655047',moss='#888357',pitch='#372831';
function mite(d:Brush){
  const {t,pair,hook,cord,oval,at,fleck}=d;
  const {phase,stride}=d,beat=phase??stride;
  const bite=pulseAt(phase,1.36,12)+.76*pulseAt(phase,2.21,12);
  pair(s=>{
    for(let j=0;j<4;j++){
      const step=stride===undefined?null:footfall(stride,s,j,.46);
      const twitch=pulseAt(phase,3.4+.43*j+.3*s,11);
      const x=j*33-56+10*(step?.reach??0),y=67+7*(j%2)-12*(step?.lift??0)-6*twitch;
      cord('#a9916b',8,x*.55,13,x,y);
      hook(bone,7,x,y,x-11,89,x-22+(step?13*step.reach:phase===undefined?s*t*13:15*twitch),y+20);
    }
  });
  for(let j=0;j<4;j++){
    const x=-65+j*33+4*swayAt(beat,1.9-.47*j);
    oval(j===3?'#b69f78':bone,x,0,32,44+6*Math.sin(j*1.4));
    hook(cream,8,x-11,-36,x-24,-4,x-9,36);
  }
  at(54+8*bite,0,.12*t,()=>pair(()=>{
    hook(bone,16,0,16,43,45,62,beat===undefined?11+11*t:19-16*bite+7*swayAt(stride,1.2));
    fleck(pitch,2,19,8);
  }));
}
function hatch(d:Brush,x:number,y:number,r:number,a:number){
  const {t,at,e,oval,l}=d;
  at(x,y,a,()=>{
    oval('#b8a582',0,0,31,23);e(pitch,1,0,24,17);
    l(bone,11,-12,5,-2,-11,15+6*t,-3);
    for(let j=-1;j<=1;j++)l('#a7845b',2,j*6-2,-9,j*6+1,0);
    oval(mud,13+6*t,-4,6);
  },r);
}
function midden(d:Brush){
  const {b,at,cord,oval,e,hook}=d;
  b(mud,-93,-8,-64,-69,3,-91,78,-49,96,14,32,87,-55,69);
  for(let j=0;j<7;j++)at(0,0,.9*j,()=>{
    oval('#716040',63,4,24,26);
    if(j%2){
      cord(bone,10,47,5,96,-4);oval(bone,95,-8,8);oval(bone,97,1,7);
    }else hook(moss,16,68,16,94,18,92,-11);
  });
  // Only the occupants writhe. Each rim stays anchored in the midden.
  const grub=(delay:number)=>d.phase===undefined?d:{
    ...d,t:1.25*swayAt(d.phase*2,delay)+.57*swayAt(d.phase,delay+.44),
  };
  hatch(grub(0),-28,-24,1.13,-.48);
  hatch(grub(2.18),5,33,.93,.25);
  hatch(grub(4.6),40,-17,.68,-.4);
  oval(bone,-32,15,14,13);e(pitch,-26,10,4);e(pitch,-29,21,4);
}
function shambler(d:Brush){
  const {t,pair,p,hook,at,cord,oval,l,b,e,dark,glow}=d;
  const {stride,phase}=d;
  const twitch=pulseAt(phase,2.87,11);
  pair(s=>{
    const foot=stride===undefined?null:footfall(stride,s,0);
    const x=57+(foot?-22*foot.reach:s*19*t),y=68+s*7;
    const step=foot?(s>0?22:10)*foot.reach:phase===undefined?9*t*s:0;
    cord(mud,21,-16,11,-74+step,37-8*(foot?.lift??0));
    cord('#777553',17,-6,22,-38,y+12,x,y);
    oval(moss,x,y,14,11);
    for(let j=-1;j<=1;j++)hook(bone,6,x+8,y+5*j,x+31,y+8*j,x+36,y+11*j-5);
  });
  p('#55443d',21,-42,-67,-55,-52,-26,-99,-8,-67,5,-89,40,18,49);
  b('#817b56',-89,-24,-5,-61,50,-30,47,30,-10,60,-73,24);
  // The brood moves inside the stitched pockets, independently of the gait.
  const beat=phase??stride;
  const grub=(delay:number)=>beat===undefined?d:{...d,t:swayAt(beat*2,delay)+.45*swayAt(beat,delay*.6)};
  hatch(grub(0),-42,-20,1.08,.45);
  hatch(grub(2.17),-20,19,.86,-.59);
  hatch(grub(4.6),1,-32,.5,1);
  at(46+6*twitch,5,.25+.08*t-.22*twitch+.09*swayAt(stride,.54),()=>{
    b('#aba481',-44,0,-14,-41,39,-32,36,27,-13,38);
    pair(()=>e(dark,14,15,10,7));e(glow,16,15,5);
    l(pitch,9,28,-14,21,3,32,14);
    for(let i=0;i<3;i++)l(bone,4,29,-9+7*i,41,-5+7*i);
    hook(mud,13,-9,-27,16,-45,28,-21);
  });
}
study('grave_mite','Undead','grave mite','eight legs beneath bands of ivory shell',8,mite);
study('marrow_midden','Fixture','bone midden','larvae wriggle from three holes among loose bones',24,midden);
study('barrow_shambler','Undead','walking brood','a slack jaw and fresh larvae in a torn burial shirt',28,shambler);
