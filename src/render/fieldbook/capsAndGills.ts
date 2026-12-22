import {study} from './passNineteen';
import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const biscuit='#e6bc72',umber='#78452e',ivory='#ffe9b9',stem='#e4c799',rust='#b76838',red='#d94237',moss='#788d43',spore='#e2eb89';
function cap(d:Brush,x:number,y:number,k:number,col:string,kind:number){
  const {t,at,pair,tint,e,oval,b,l,hook}=d;
  const hopping=kind===0&&d.stride!==undefined;
  const motion=d.phase??d.stride,tilt=hopping?0:swayAt(motion,x*.03+y*.015);
  const inhale=swayAt(motion,1.4+kind*.57);
  // The cap lags the launch and spreads a beat after the body lands.
  const squash=hopping?pulseAt(d.stride,3.91,5):0;
  at(x+6*inhale-9*squash,y,hopping?0:.043*t+.13*tilt,()=>{
    // A broad elliptical cut through the underside leaves room for the face.
    oval(umber,10,0,52,69);
    e(biscuit,19,0,40,64);
    for(let j=-6;j<=6;j++){
      const a=j*(.2+.058*inhale);
      l(umber,3,5,0,14+45*Math.cos(a),61*Math.sin(a));
    }
    const lip=57-18*pulseAt(d.phase,2.43+kind*.7,3);
    b(col,-83,0,-60,-59,-7,-78,31,-61,lip,0,31,61,-7,78,-60,59);
    hook(tint(col,.65),10,-68,-4,-61,-58,4,-65);
    pair(()=>hook(tint(col,.38),5,40,0,38,41,17,61));
    for(const [u,v,r] of [[-47,-18,10],[-26,25,7],[8,-40,6],[14,10,10],[-30,-47,5],[-5,51,6],[-9,-14,12]].slice(0,[4,2,3,1,7][kind])){
      const spot=r+3*pulseAt(d.phase,(u+v)*.05,6);
      e(kind===4?ivory:tint(col,.52),u,v,spot,spot*.83,.3);
      e(tint(ivory),u-2,v-2,r*.46);
    }
  },k*(1-.12*squash),k*(1+.07*inhale+.13*squash));
}
function folk(d:Brush,n:number){
  const {t,dark,glow,at,pair,e,oval,p,l,cord,hook,fleck,halo}=d;
  const col=[biscuit,rust,'#d59249','#915030',red][n],brute=n===3,lord=n===4;
  if(lord||n===2){
    pair(()=>{
      p(lord?'#9d3131':umber,53,21,-28,80,-103,72,-131,14,-26,0);
      for(let i=0;i<3;i++)hook(lord?red:biscuit,12,-37,16,-61,12+i*12,-124+i*8,14+i*22+14*swayAt(d.phase,i*.72));
    });
  }
  // The button has no feet, even when its stride releases into idle.
  if(n!==0)pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=(brute?57:34)+12*s*t,y=brute?77:68;
    // The rear foot must clear the brim during stance, especially under a veil.
    const heel=step?26*step.reach-(lord||brute||n===2?24:11):d.phase===undefined?13*t*s:0;
    const sole=step?(lord||brute||n===2?77:51)-18*step.lift:28;
    cord(umber,14,-22,13,-66+heel,sole+1);
    oval(stem,-69+heel,sole,17,10);
    cord(stem,brute?26:13,17,23,-3,y,x,y);
    oval(brute?rust:stem,x,y,brute?25:12,brute?18:10);
    if(brute){
      for(let j=0;j<3;j++)hook(ivory,10,x+8,y-11+11*j,x+40,y-11+11*j,x+48-21*pulseAt(d.phase,s+.71*j,6),43+14*j);
    }
    if(n===2||lord)for(let i=0;i<3;i++){
      if(d.phase===undefined)fleck(spore,-38+i*27,90-8*i+9*s*t,5-i);
      else{
        const u=cycleProgress(d.phase,2.1*i+s);
        fleck(spore,-38+i*27-48*u,69-8*i+47*u,7*Math.sin(Math.PI*u));
      }
    }
  });
  if(n===1){
    at(33+12*t,68,-.23+.17*t+.34*pulseAt(d.phase,.68,4),()=>{
      cord(umber,9,-15,0,51,0);p('#b3b4a0',2,-8,51,-8,81,0,48,9,2,8);
      hook(ivory,6,4,4,55,6,82,0);l(umber,6,2,-13,2,13);
    });
  }
  if(n===2){
    at(34-12*t,-68,.12*t-.19*swayAt(d.phase,1),()=>{
      cord(umber,8,-85,0,42,0);
      oval(biscuit,51,0,15,15);halo(spore,54,0,31+24*pulseAt(d.phase,1.7));fleck(glow,54,0,11+6*pulseAt(d.phase,1.7));
    });
  }
  const head=n===0?40:47;
  const recoil=n===0?pulseAt(d.stride,3.64,5):0;
  at(head+4*t-7*recoil,0,.04*t,()=>{
    oval(brute?rust:stem,0,0,44-5*recoil,(brute?45:34)+4*recoil);
    pair(()=>{
      fleck(dark,28,15,brute?7:5);
      if(brute||n===1)hook(umber,7,24,6,12,24,4,26);
      else e('#cf8f66',17,20,5,3);
      if(lord)hook(ivory,9,1,14,15,33,9,50);
    });
  });
  if(brute){
    for(const j of [-1,1])cap(d,-41,50*j,.68,rust,3);
  }
  cap(d,n===0?-12:-20,0,[.94,.91,.96,1.01,1.16][n],col,n);
  if(n===2)for(let j=0;j<3;j++)cap(d,-29-22*j,38+6*j,.25+j*.056,rust,1);
  if(lord)for(let j=0;j<8;j++)at(-14,0,j*.785+t*.22,()=>fleck(ivory,99+17*pulseAt(d.phase,j*.785),0,4+j%2*2));
}
function spores(d:Brush){
  const {t,phase,glow,fleck,halo}=d;
  for(let i=0;i<21;i++){
    // The loose outer spores eddy against the bright central cloud.
    const a=i*2.4+(phase===undefined?t*.43:i<10?phase:-phase);
    const swell=phase===undefined?0:Math.sin(phase*2-i*.8);
    const r=10+i*4+13*swell,x=Math.cos(a)*r-10*t,y=Math.sin(a)*r;
    halo(i%2?moss:spore,x,y,54-i*1.5+11*swell);
    fleck(i%3?spore:glow,x,y,3+i%6+2*swell);
  }
}
function sac(d:Brush){
  const {t,at,e,oval,ring,b,hook,fleck}=d;
  for(let i=0;i<9;i++)at(0,0,i*.698,()=>{
    hook(umber,10,35,1,72,8,99+i%3*7,-18);
    hook(biscuit,4,58,0,77,-21,83,-29);
  });
  oval(moss,-4,0,69,62);
  for(const [x,y,r] of [[-30,26,33],[-26,-25,26],[6,-20,36],[33,21,29],[-5,22,19]]){
    const vent=pulseAt(d.phase,(x+y)*.05,5);
    oval('#9eaf57',x,y,r+2*t+7*vent,r+5*vent);
    b('#82924c',x-13,y-10,x+17,y-16,x+23,y+6,x-8,y+14);e('#4e4729',x+15,y-3,r*.26+5*vent,r*.43,-.35);ring(spore,3,x+15,y-3,r*.26+5*vent,r*.43,-.35);
    fleck(spore,x+25+5*t,y-7,3);
  }
  for(let j=0;j<4;j++){
    if(d.phase===undefined)fleck(spore,61+j*12+10*t,-18-j*11+t*8,7-j);
    else{
      const u=cycleProgress(d.phase,j*1.57);
      fleck(spore,47+66*u,-9-56*u+9*swayAt(d.phase,j), (9-j)*Math.sin(Math.PI*u));
    }
  }
}
study('mushroomling','Bloom','button mushroom','honey cap above a small pale stem',12,d=>folk(d,0));
study('myconid_warrior','Bloom','rank mushroom','russet war cap and a low blade',20,d=>folk(d,1));
study('myconid_capcaller','Bloom','spore caller','cluster of young caps beside a glowing staff',20,d=>folk(d,2));
study('bolete_brute','Bloom','shelf fungus','tiered shoulders and digging claws',28,d=>folk(d,3));
study('amanita_sovereign','Bloom','red parasol','milk spots and a pleated scarlet veil',37,d=>folk(d,4));
study('spore_drifter','Bloom','spore cloud','drifting points in yellow haze',17,spores);
study('spore_sac','Fixture','rooted nursery','a cluster of opening spore vents',23,sac);
