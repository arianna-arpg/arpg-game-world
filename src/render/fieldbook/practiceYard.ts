import {study} from './passSixteen';
import type {Brush} from './portraitInk';

const paint=['#ba8c55','#de5b2a','#66a8d0','#dfbb2e','#9156bf','#969091'];
const plank='#925838',tie='#d6ae70',oak='#ad7946',iron='#79717a';
function dummy(d:Brush,i:number){
  const {t,at,pair,tint,shade,oval,ring,p,l,cord,fleck}=d;
  const col=paint[i],block=i===5,width=[65,57,70,71,62,72][i];
  at(-29,0,t*.105,()=>{
    const board=block?iron:plank,h=block?25:16;
    p(board,-h,-width,h,-width,h,width,-h,width);
    l(tint(board),4,-h+5,-width+4,-h+5,width-4);
    pair(()=>{
      const y=width-10;
      if(i===2||block){
        p(board,-28,y-15,24,y-15,24,y+13,-28,y+13);
        l(tint(board),3,-24,y-12,20,y-12);
        fleck('#bfb3a0',-9,y,5);
        if(i===2)p('#afdef3',0,y+14,21,y+14,34,y+25);
      }else if(i===1){
        p('#643d34',-21,y-12,21,y-12,16,y+19,-20,y+19);
        l('#d47a47',4,-18,y+8,15,y+8);
      }else{
        oval(i===4?'#715365':oak,0,y,23,17);
        if(i===0)for(let j=-1;j<=1;j++)l(tie,4,j*9,y+10,j*14,y+24);
        if(i===3){
          l('#e1b451',5,-9,y+10,-6,y+31,10,y+31);
          for(let j=0;j<3;j++)cord('#b48741',4,-16,y+7*j,14,y+7*j);
        }
      }
      for(let j=0;j<2;j++)l(tie,4,-h,y-19-j*6,h,y-23-j*6);
    });
    if(i===4)ring(iron,8,51,0,48);
    if(block)p(iron,-29,-33,72,-33,72,33,-29,33);
    else oval(oak,31,0,i===3?45:42,33);
    // A replaceable apron on the front of a plain post.
    const w=block?39:31;
    p(col,11,-w,61,-w,69,-w+7,69,w-7,61,w,11,w);
    l(tint(col),4,15,w-3,15,-w+4,59,-w+4);
    for(const x of [30,52])l(shade(col),2,x,-w+3,x,w-3);
    ring(shade(col),3,42,0,14);fleck(tie,42,0,6);
    pair(()=>fleck('#583733',20,w-8,3));
  });
}
function resonator(d:Brush){
  const {t,at,ring,p,l,fleck,halo}=d;
  const frost='#a5e0ff',light='#e6ffff';
  p('#565766',-76,13,-61,-39,1,-59,62,-30,72,27,48,60,-22,66,-65,49);
  l('#9395a2',6,-60,40,2,67,43,52);
  for(const [x,y,a,k] of [[-51,21,-.6,.62],[48,19,.79,.76],[-27,35,-1.27,.44],[22,35,1.2,.43],[2,14,-.04,1.14]]){
    at(x,y,a,()=>{
      p('#679cc5',-25,-41,0,-104,26,-40,20,17,0,32,-25,20);
      p(frost,-25,-41,0,-103,26,-40,4,-24);
      p(light,0,-102,4,-24,-25,-41);
      p('#4678aa',4,-24,26,-40,20,17,0,32);
      l(light,4,-21,-35,-18,12);
    },k);
  }
  halo(frost,0,-9,57);
  for(let j=0;j<2;j++){
    const r=79+18*j+t*9;
    ring(j?frost:light,3,0,-9,r,r*.48,-.08,.06,3.08);
  }
  for(const s of [-1,1])fleck(light,s*(97+9*t),-8-s*7,5);
}
const ids=['target_dummy','target_dummy_pyre','target_dummy_rime','target_dummy_storm','target_dummy_void','target_dummy_colossus'];
const marks=['straw ends','charred caps','rimy corners','metal loops','iron collar','square blocks'];
ids.forEach((id,i)=>study(id,'Training','practice post',marks[i],i===5?30:18,d=>dummy(d,i)));
study('resonant_crystal','Crystal','sounding quartz','blue spikes and two expanding rings',20,resonator);
