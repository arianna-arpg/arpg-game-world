import {study} from './passSeventeen';
import type {Brush} from './portraitInk';
import {citizen,apron,ledger,roll,oak,nut,linen,peach,amber,bronze,ease,pinTool,reach} from './townTrades';
import {pulseAt,swayAt} from './livingMotion';

function matron(d:Brush){
  const {pair,oval,ring,l,cord,hook,fleck}=d;
  const offer=pulseAt(d.phase,2.63,3),wave=pulseAt(d.phase,4.4,5);
  const flutter=wave*Math.sin(5*(d.phase??0));
  citizen(d,{cloth:'#bb7070',skin:peach,hair:'#aea19a',mane:'bun',skirt:'#d4a471',stride:8,
    hand:s=>s>0?[30+36*offer,63-28*offer,-.29*offer]:[26+35*wave,61+11*flutter,.72*flutter-.24*wave],
    look:[22+7*offer,4*(offer-wave),.28*offer-.49*wave],
    back:()=>{apron(d,'#dcb489');pair(()=>l('#4a8c84',5,-89,32,-76,22,-55,16))},
    headwear:()=>{l('#ffedcc',5,1,-27,-10,-7,2,27);hook('#d9bd99',8,-35,7,-66,14,-62,33)},
    hold:s=>{
      if(s>0){
        oval(nut,15,3,29,22);
        for(const [x,y] of [[5,7],[19,10],[30,1]])fleck('#da5243',x,y,7);
        oval('#dfaa56',11,-6,19,9,-.24);l(linen,3,4,-10,7,1);
        ring(bronze,5,15,3,28,21);cord(oak,5,13,-16,22,1,14,24);
      }else{hook(linen,15,4,0,-19,4+9*flutter,-40,16+21*flutter);l('#d7b4a2',3,-7,3,-22,14+8*flutter)}
    }});
}
function crofter(d:Brush){
  const {oval,ring,l,cord,hook}=d;
  const hoist=pulseAt(d.phase,2.34,4),settle=pulseAt(d.phase,3.33,8);
  citizen(d,{cloth:'#687746',skin:amber,hair:oak,width:1.16,back:()=>apron(d,'#8a5937'),
    hand:s=>s<0?[27+33*hoist-8*settle+4*d.t,68+12*hoist,.32*hoist-.18*settle+.065*d.t]:[31-19*hoist,65+11*settle,-.41*hoist],
    look:[22-7*hoist+6*settle+3*swayAt(d.phase,1.4),-5*hoist,-.39*hoist+.17*settle+.055*d.t],
    headwear:()=>{
      oval('#d5a85d',-18,0,37,43);
      oval('#9d632e',-18,0,30,29);oval('#e6bb64',-20,0,25,25);
      ring('#c09143',3,-19,0,18,17);
    },
    hold:s=>{
      if(s>0){oval('#80502c',-9,0,16,12);l('#cc9852',3,-13,10,-15,-10);return}
      for(let j=-1;j<=1;j++){
        cord('#a57834',4,-64,j*7,24,4*j,53,j*17);
        const bend=12*swayAt(d.phase,2.2+.42*j)*hoist-10*settle;
        hook('#f2cd76',13,32,10*j,55,15*j+bend*.38,74,22*j+bend);
      }
      l(oak,8,18,-10,18,11);
    }});
}
function scribe(d:Brush){
  const {gold,at,p,l,hook,gem}=d;
  // Track the nib in page space, lifting it between the two lines.
  const a=d.phase??0,open=ease(a,.22,1.28)-ease(a,4.87,5.99);
  const second=ease(a,2.78,3.24);
  const line=(u:number)=>ease(u,1.29,2.77);
  const u=line(a)-second+line(a-1.96),lift=4*second*(1-second);
  const centerY=7+2*Math.cos(.09)-18*Math.sin(.09);
  const centerX=70+18*Math.cos(.09)+2*Math.sin(.09);
  const ink=(v:number,j:number)=>-7+14*j+1.5*Math.sin(v*6*Math.PI);
  citizen(d,{cloth:'#8679ad',skin:peach,hair:'#e2cfb3',glasses:true,mane:'bun',skirt:'#615679',
    look:[21+8*open,4*open,.26*open+.12*(2*u-1)*open],
    hand:s=>s>0?reach([31,62,-.14],[70,7,-.09],open)
      :reach([36,67,.05],pinTool(centerX-12+24*u,-centerY-ink(u,second)+13*lift,-1.02+.18*u,42,-6),open),
    headwear:()=>{l(oak,4,-47,-24,-35,26);gem(gold,-48,-22,7)},
    hold:s=>{
      if(s>0)at(18,2,.09,()=>{
        ledger(d,oak,open);
        if(open>0){
          d.c.globalAlpha*=open;
          for(let j=0;j<2;j++){
            const end=line(a-j*1.96);
            for(let k=0;k<32&&k/32<end;k++){
              const q=Math.min(end,(k+1)/32),w=k/32;
              l('#49334b',2.1,(24*w-12)/1.17,ink(w,j)/1.17,(24*q-12)/1.17,ink(q,j)/1.17);
            }
          }
        }
      },1.17);
      else{
        hook(linen,19,-3,1,-37,21,-85,14);
        l(bronze,3,-70,16,9,0,37,-4);
        p('#40465a',24,-5,42,-6,34,0);
      }
    }});
}
function patron(d:Brush){
  const {bone,gold,e,oval,ring,cord,hook,gem}=d;
  const drink=pulseAt(d.phase,2.71,3),toast=pulseAt(d.phase,4.85,7);
  const walk=swayAt(d.stride,-Math.PI/2),froth=swayAt(d.stride??d.phase,.77);
  citizen(d,{cloth:'#b97649',skin:peach,hair:'#954927',beard:true,mane:'curl',width:1.18,stride:15,
    walk:d.stride,look:[25-6*drink,7*drink,.29*drink-.18*toast+.055*walk],inFront:1,
    hand:s=>s>0?[35+32*drink+38*toast-8*walk,68-52*drink+6*toast,-.22*drink+.22*toast+.11*walk]
      :[31-20*drink+23*walk,67+7*drink,-.18*walk],
    back:()=>{cord('#8e4833',7,-45,-29,-34,0,-46,31);gem(gold,-45,10,9)},
    hold:s=>{
      if(s<0){oval('#865027',-9,0,16,10);hook(gold,5,-21,-2,-7,-14,11,0);return}
      ring(bronze,6,1,12,10);
      oval(nut,17,0,21,23);ring(bronze,4,17,0,19,21);
      e('#f2b03d',17,0,15);
      for(const [x,y,r] of [[11,-10,9],[23,-7,8],[6,1,7],[24,4,5]])oval(bone,x-3*drink,y+2*froth,r);
    }});
}
function lodger(d:Brush){
  const {bone,gold,pair,ring,p,b,l,cord,fleck}=d;
  const nod=pulseAt(d.phase,2.31,4),wake=pulseAt(d.phase,3.44,8),peek=pulseAt(d.phase,4.63,6);
  const swing=swayAt(d.stride,-Math.PI/2),lag=swayAt(d.stride??d.phase,1.41);
  citizen(d,{cloth:'#568090',skin:amber,hair:'#757182',skirt:'#436878',stride:8,
    walk:d.stride,look:[22+12*nod-6*wake,-9*nod,-.43*nod+.25*wake+.32*peek+.06*swing],
    hand:s=>s>0?[31-18*nod+27*peek-21*swing,63-19*peek,.44*nod-.51*peek-.37*lag]
      :[31+14*nod+7*swing,63-14*nod,.31*nod+.07*swing],
    back:()=>{pair(()=>l(bone,3,-73,33,-22,23));roll(d,'#8db0c1')},
    headwear:()=>{
      const tip=12*lag-12*nod;
      b('#446188',11,-26,-47,-40,-87,-31+tip,-45,21,5,28);
      cord('#adc6d0',7,5,-23,-6,-4,4,27);
      fleck(linen,-74,-27+tip*.72,10);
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
