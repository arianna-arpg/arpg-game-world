import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';

const night='#2c203c',silk='#513b61',edge='#9976a2',star='#ffdbff',steel='#b8bbd3';
function hood(d:Brush,role:'whisper'|'speaker'|'footpad'){
  const {t,pair,b,p,l,cord,hook,oval,e,halo,gem}=d;
  const lord=role==='speaker',quick=role==='footpad';
  if(quick)pair(s=>{
    cord(night,16,1,16,-66+t*s*13,33);
    hook(silk,19,13,14,-33,46,-111,32+s*t*17);
  });
  else{
    p(silk,32,0,-14,-47,-125,-59,-97,-15,-135,1,-93,19,-111,47,-14,51);
    pair(()=>hook(edge,7,11,17,-48,31,-109,43));
    if(lord){
      for(let i=-2;i<=2;i++)hook(night,22,-7,i*12,-51,i*51,-128+11*Math.abs(i),i*48+11*t);
      pair(()=>{p('#977499',-12,43,-43,88,-73,92,-36,58);gem(star,-32,62,7,-.9)});
    }
  }
  pair(s=>{
    const x=39+s*t*12,y=lord?86:quick?54:69;
    cord(silk,14,3,29,-16,y,x,y);oval('#9c819d',x,y,10,8);
    if(quick)hook(steel,14,x+2,y,82,y+8,113,y-14*s*t);
    else if(lord)gem('#b67eb1',x+13,y,26,.32*t);
    else for(let j=-1;j<=1;j++)hook(star,4,x,y+j*5,64,y+j*11,69+9*t*s,y+13*j-7);
    hook(silk,17,13,26,-3,63,-63,68+t*15*s);
  });
  b(quick?'#463151':silk,-71,4,5,-61,60,-43,78,10,40,52);
  b('#170f26',10,-1,46,-41,77,-24,75,21,44,32);
  pair(()=>{
    hook(edge,5,70,18,38,42,-6,23);
    if(lord){l(star,4,41,12,53,19);l('#d3b3c0',3,22,16,-9,43,-46,45)}
    else{halo('#dd9ad6',53,13,11);e(star,54,13,quick?6:4,quick?4:7)}
  });
}
function foot(d:Brush){hood(d,'footpad')}
function whisper(d:Brush){hood(d,'whisper')}
function speaker(d:Brush){hood(d,'speaker')}
study('umbral_footpad','Umbral','footpad','a low hood above two forward blades',18,foot);
study('umbral_whisper','Umbral','shadow whisper','a peaked robe and outspread pale fingers',20,whisper);
study('speaker_of_dusk','Umbral','speaker','a fan of shadow and two violet seals',27,speaker);
