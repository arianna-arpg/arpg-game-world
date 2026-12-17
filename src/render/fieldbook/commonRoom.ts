import {study} from './passSeventeen';
import type {Brush} from './portraitInk';
import {citizen,apron,ledger,roll,oak,nut,linen,peach,amber,bronze} from './townTrades';

function matron(d:Brush){
  const {pair,oval,ring,l,cord,hook,fleck}=d;
  citizen(d,{cloth:'#bb7070',skin:peach,hair:'#aea19a',mane:'bun',skirt:'#d4a471',stride:8,
    back:()=>{apron(d,'#dcb489');pair(()=>l('#4a8c84',5,-89,32,-76,22,-55,16))},
    headwear:()=>{l('#ffedcc',5,1,-27,-10,-7,2,27);hook('#d9bd99',8,-35,7,-66,14,-62,33)},
    hold:s=>{
      if(s>0){
        oval(nut,15,3,29,22);
        for(const [x,y] of [[5,7],[19,10],[30,1]])fleck('#da5243',x,y,7);
        oval('#dfaa56',11,-6,19,9,-.24);l(linen,3,4,-10,7,1);
        ring(bronze,5,15,3,28,21);cord(oak,5,13,-16,22,1,14,24);
      }else{hook(linen,15,4,0,-19,4,-40,16);l('#d7b4a2',3,-7,3,-22,14)}
    }});
}
function crofter(d:Brush){
  const {oval,ring,l,cord,hook}=d;
  citizen(d,{cloth:'#687746',skin:amber,hair:oak,width:1.16,back:()=>apron(d,'#8a5937'),
    headwear:()=>{
      oval('#d5a85d',-18,0,37,43);
      oval('#9d632e',-18,0,30,29);oval('#e6bb64',-20,0,25,25);
      ring('#c09143',3,-19,0,18,17);
    },
    hold:s=>{
      if(s>0){oval('#80502c',-9,0,16,12);l('#cc9852',3,-13,10,-15,-10);return}
      for(let j=-1;j<=1;j++){
        cord('#a57834',4,-64,j*7,24,4*j,53,j*17);
        hook('#f2cd76',13,32,10*j,55,15*j,74,22*j);
      }
      l(oak,8,18,-10,18,11);
    }});
}
function scribe(d:Brush){
  const {gold,at,p,l,hook,gem}=d;
  citizen(d,{cloth:'#8679ad',skin:peach,hair:'#e2cfb3',glasses:true,mane:'bun',skirt:'#615679',
    headwear:()=>{l(oak,4,-47,-24,-35,26);gem(gold,-48,-22,7)},
    hold:s=>{
      if(s>0)at(18,2,.09,()=>ledger(d,oak),1.17);
      else{
        hook(linen,19,-3,1,-37,21,-85,14);
        l(bronze,3,-70,16,9,0,37,-4);
        p('#40465a',24,-5,42,-6,34,0);
      }
    }});
}
function patron(d:Brush){
  const {bone,gold,e,oval,ring,cord,hook,gem}=d;
  citizen(d,{cloth:'#b97649',skin:peach,hair:'#954927',beard:true,mane:'curl',width:1.18,stride:15,
    back:()=>{cord('#8e4833',7,-45,-29,-34,0,-46,31);gem(gold,-45,10,9)},
    hold:s=>{
      if(s<0){oval('#865027',-9,0,16,10);hook(gold,5,-21,-2,-7,-14,11,0);return}
      ring(bronze,6,1,12,10);
      oval(nut,17,0,21,23);ring(bronze,4,17,0,19,21);
      e('#f2b03d',17,0,15);
      for(const [x,y,r] of [[11,-10,9],[23,-7,8],[6,1,7],[24,4,5]])oval(bone,x,y,r);
    }});
}
function lodger(d:Brush){
  const {bone,gold,pair,ring,p,b,l,cord,fleck}=d;
  citizen(d,{cloth:'#568090',skin:amber,hair:'#757182',skirt:'#436878',stride:8,
    back:()=>{pair(()=>l(bone,3,-73,33,-22,23));roll(d,'#8db0c1')},
    headwear:()=>{
      b('#446188',11,-26,-47,-40,-87,-31,-45,21,5,28);
      cord('#adc6d0',7,5,-23,-6,-4,4,27);
      fleck(linen,-74,-27,10);
    },hold:s=>{
      if(s>0){
        ring('#bd8950',5,3,3,12);cord(bronze,4,13,4,39,4);l(gold,5,30,3,30,15,38,15);
      }else{
        p('#b5cde0',-7,-14,29,-14,32,12,-8,16);
        l(bone,6,-1,-10,5,15);l('#596681',4,16,-10,20,11);
      }
    }});
}
study('townsfolk_resident_matron','Townsfolk','market matron','silver bun and a basket of bread',17,matron,'basket');
study('townsfolk_resident_crofter','Townsfolk','field hand','broad straw brim and bundled wheat',18,crofter,'wheat');
study('townsfolk_resident_scribe','Townsfolk','resident scribe','reading lenses and a long quill',17,scribe,'quill and ledger');
study('townsfolk_patron','Townsfolk','inn regular','russet beard and a foaming mug',18,patron,'mug');
study('townsfolk_lodger','Townsfolk','weary lodger','a room key and a folded quilt',17,lodger,'key and linens');
