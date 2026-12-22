import {study} from './passTwentyOne';
import type {Brush} from './portraitInk';
import {citizen,iron,silver,peach,amber,inkhair,oak,linen} from './townTrades';
import {lamp} from './wickRoad';
import {pulseAt,swayAt} from './livingMotion';

const leaf='#587458',reed='#af8643',hat='#edc985';
function crofter(d:Brush){
  const {t,oval,ring,hook,cord,l,gold}=d;
  citizen(d,{cloth:reed,skin:peach,hair:oak,cuffs:linen,
    back:()=>{
      oval(oak,-46,0,27,41);
      for(let i=-2;i<=2;i++){
        const y=i*15;
        cord(hat,4,-42,y,-105,y+2*i);
        hook(gold,10,-95,y,-116,y,-122,y+6*i);
      }
      l('#c38e51',7,-76,-37,-80,35);
    },
    headwear:()=>{oval(hat,-29,0,43,48);oval('#dba65d',-27,0,26,33);ring('#8d5339',5,-27,0,26,33)},
    hold:s=>{
      if(s<0)return;
      cord(oak,6,-84,0,46,0);
      for(let j=-1;j<=1;j++)hook(hat,11,36,j*6,69,12*j,88+t*8,20*j);
    }});
}
function guard(d:Brush){
  const {b,l,oval,p,gem,cord,ring,gold,pair}=d;
  citizen(d,{cloth:leaf,skin:amber,hair:inkhair,width:1.09,
    headwear:()=>{
      b('#526674',-51,2,-28,-43,11,-37,13,35,-27,41);
      l(silver,6,6,-31,12,0,6,31);l('#94a6a9',6,-39,1,10,0);
    },
    back:()=>pair(()=>{oval('#536871',-24,42,21,15,.31);l(silver,3,-38,43,-10,50)}),
    hold:s=>{
      if(s>0){
        cord(oak,7,-120,0,52,0);p(silver,33,0,56,-10,82,0,56,10);gem(iron,56,0,10);
      }else{
        oval('#38595b',-33,6,42,25);ring(gold,4,-33,6,39,22);
        gem(silver,-33,6,15);
      }
    }});
}
function lantern(d:Brush){
  const {t,cord,ring,l,oval}=d;
  citizen(d,{cloth:'#807c49',skin:peach,hair:'#7a563e',beard:true,skirt:'#695f38',
    headwear:()=>{oval('#855335',-13,0,26,38);l('#d09456',5,3,-34,10,0,3,32)},
    hold:s=>{
      if(s<0){cord(oak,7,-110,0,56,0);ring('#aa723f',6,52,-14,14,15,0,-2.7,1.6)}
      else lamp(d,25,0,.12*t,.92,'#ffc965');
    }});
}
function reeve(d:Brush){
  const {p,l,ring,cord,oval,fleck,gold}=d;
  const beat=d.phase??d.stride,tug=pulseAt(d.phase,2.8,5);
  const slack=13*swayAt(beat,1.3);
  citizen(d,{cloth:'#a86136',skin:amber,hair:'#6c4b3b',mane:'braid',glasses:true,
    stride:d.stride===undefined?10:23,walk:d.stride,
    back:()=>{
      p(oak,-84,-34,-37,-40,-37,40,-84,34);
      l('#c88750',7,-76,-27,-72,0,-76,27);fleck(gold,-60,0,6);
    },
    headwear:()=>{oval(oak,-19,0,31,40);oval('#945534',-16,0,22,31);l(linen,4,1,-24,6,1,1,24)},
    hold:s=>{
      if(s<0)d.at(0,0,.54*tug+.18*swayAt(beat,.7),()=>{
        ring(linen,6,21+9*tug,2,27+9*tug,21-6*tug);
        ring('#ca9254',4,22+8*tug,2,20+8*tug,14-5*tug);
        if(beat===undefined)cord(linen,4,7,17,-38,20);
        else cord(linen,4,7,15-5*tug,-17,25+slack,-48+13*tug,16+slack);
      });
      else d.at(0,0,-.36*tug+.16*swayAt(d.stride,1.2),()=>{
        cord(oak,6,-12,0,37,0);oval('#ce8548',34,0,21,12);
      });
    }});
}
study('crofter','Freehold','grain farmer','a straw brim, wheat pack and gathering fork',19,crofter);
study('village_warden','Freehold','village watch','a steel cap, green surcoat and small side shield',20,guard);
study('croft_warden','Freehold','keeper of the fold','a crooked stick and a warm amber lamp',19,lantern);
study('drove_reeve','Freehold','fold reeve','a leather folio and loop of pale rope',19,reeve);
