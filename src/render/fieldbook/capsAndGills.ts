import {study} from './passNineteen';
import type {Brush} from './portraitInk';

const biscuit='#e6bc72',umber='#78452e',ivory='#ffe9b9',stem='#e4c799',rust='#b76838',red='#d94237',moss='#788d43',spore='#e2eb89';
function cap(d:Brush,x:number,y:number,k:number,col:string,kind:number){
  const {t,at,pair,tint,e,oval,b,l,hook}=d;
  at(x,y,.043*t,()=>{
    // A broad elliptical cut through the underside leaves room for the face.
    oval(umber,10,0,52,69);
    e(biscuit,19,0,40,64);
    for(let j=-6;j<=6;j++){
      const a=j*.2;
      l(umber,3,5,0,14+45*Math.cos(a),61*Math.sin(a));
    }
    b(col,-83,0,-60,-59,-7,-78,31,-61,57,0,31,61,-7,78,-60,59);
    hook(tint(col,.65),10,-68,-4,-61,-58,4,-65);
    pair(()=>hook(tint(col,.38),5,40,0,38,41,17,61));
    for(const [u,v,r] of [[-47,-18,10],[-26,25,7],[8,-40,6],[14,10,10],[-30,-47,5],[-5,51,6],[-9,-14,12]].slice(0,[4,2,3,1,7][kind])){
      e(kind===4?ivory:tint(col,.52),u,v,r,r*.83,.3);
      e(tint(ivory),u-2,v-2,r*.46);
    }
  },k);
}
function folk(d:Brush,n:number){
  const {t,dark,glow,at,pair,e,oval,p,l,cord,hook,fleck,halo}=d;
  const col=[biscuit,rust,'#d59249','#915030',red][n],brute=n===3,lord=n===4;
  if(lord||n===2){
    pair(()=>{
      p(lord?'#9d3131':umber,53,21,-28,80,-103,72,-131,14,-26,0);
      for(let i=0;i<3;i++)hook(lord?red:biscuit,12,-37,16,-61,12+i*12,-124+i*8,14+i*22);
    });
  }
  pair(s=>{
    const x=(brute?57:34)+12*s*t,y=brute?77:68;
    cord(umber,14,-22,13,-66+13*t*s,29);
    oval(stem,-69+13*t*s,28,17,10);
    if(n===0)return;
    cord(stem,brute?26:13,17,23,-3,y,x,y);
    oval(brute?rust:stem,x,y,brute?25:12,brute?18:10);
    if(brute){
      for(let j=0;j<3;j++)hook(ivory,10,x+8,y-11+11*j,x+40,y-11+11*j,x+48,43+14*j);
    }
    if(n===2||lord)for(let i=0;i<3;i++)fleck(spore,-38+i*27,90-8*i+9*s*t,5-i);
  });
  if(n===1){
    at(33+12*t,68,-.23+.17*t,()=>{
      cord(umber,9,-15,0,51,0);p('#b3b4a0',2,-8,51,-8,81,0,48,9,2,8);
      hook(ivory,6,4,4,55,6,82,0);l(umber,6,2,-13,2,13);
    });
  }
  if(n===2){
    at(34-12*t,-68,.12*t,()=>{
      cord(umber,8,-85,0,42,0);
      oval(biscuit,51,0,15,15);halo(spore,54,0,31);fleck(glow,54,0,11);
    });
  }
  const head=n===0?40:47;
  at(head+4*t,0,.04*t,()=>{
    oval(brute?rust:stem,0,0,44,brute?45:34);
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
  if(lord)for(let j=0;j<8;j++)at(-14,0,j*.785+t*.22,()=>fleck(ivory,99,0,4+j%2*2));
}
function spores(d:Brush){
  const {t,glow,fleck,halo}=d;
  for(let i=0;i<21;i++){
    const a=i*2.4+t*.43,r=10+i*4,x=Math.cos(a)*r-10*t,y=Math.sin(a)*r;
    halo(i%2?moss:spore,x,y,54-i*1.5);
    fleck(i%3?spore:glow,x,y,3+i%6);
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
    oval('#9eaf57',x,y,r+2*t,r);
    b('#82924c',x-13,y-10,x+17,y-16,x+23,y+6,x-8,y+14);e('#4e4729',x+15,y-3,r*.26,r*.43,-.35);ring(spore,3,x+15,y-3,r*.26,r*.43,-.35);
    fleck(spore,x+25+5*t,y-7,3);
  }
  for(let j=0;j<4;j++)fleck(spore,61+j*12+10*t,-18-j*11+t*8,7-j);
}
study('mushroomling','Bloom','button mushroom','honey cap above a small pale stem',12,d=>folk(d,0));
study('myconid_warrior','Bloom','rank mushroom','russet war cap and a low blade',20,d=>folk(d,1));
study('myconid_capcaller','Bloom','spore caller','cluster of young caps beside a glowing staff',20,d=>folk(d,2));
study('bolete_brute','Bloom','shelf fungus','tiered shoulders and digging claws',28,d=>folk(d,3));
study('amanita_sovereign','Bloom','red parasol','milk spots and a pleated scarlet veil',37,d=>folk(d,4));
study('spore_drifter','Bloom','spore cloud','drifting points in yellow haze',17,spores);
study('spore_sac','Fixture','rooted nursery','a cluster of opening spore vents',23,sac);
