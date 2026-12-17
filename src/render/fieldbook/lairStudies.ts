import {study} from './passNine';
import type {Brush} from './portraitInk';
import {feet} from './snowfieldStudies';
import {taper} from './twilightStudies';
const fur='#a0b1bf',snow='#eff2e8',ice='#98e2fc',rock='#6f7280',earth='#80553b',bark='#795039',leather='#633630',brass='#b48138',rot='#879344',reed='#938b56',aubergine='#5c416b',ash='#4c3b42';

export function mitt(d:Brush,col:string,open:boolean){
  const {bone,oval,cord,hook}=d;
  oval(col,0,0,20,21);
  for(let j=0;j<4;j++){
    const y=10*j-14,x=open?29+6*Math.sin(j):14;
    cord(col,8,7,y*.8,x,y*(open?1.37:1));
    if(open)hook(bone,6,x,y*1.37,x+8,y*1.4,x+10,y*1.2-6);
  }
  oval(col,5,-17,15,7,-.64);
}
function yeti(d:Brush,alpha:boolean){
  const {t,dark,bone,at,pair,tint,shade,e,oval,p,b,l,cord,hook,gem,halo}=d;
  const coat=alpha?snow:fur,face=alpha?'#526183':'#566578',under=shade(coat,.32);
  pair(s=>{
    cord(under,24,-17,16,-50,34,-68,39+11*t*s);
    const x=49+22*t+s*10,y=78-12*t;
    cord(under,42,-22,33,-20,94,x,y);
    for(let j=0;j<4;j++)b(j%2?coat:under,12,26+j*14,-22,24+j*12,-58,57+j*15,-11,60+j*12);
    at(x,y,-.18-.28*s*t,()=>mitt(d,face,true),alpha?1.19:1.03);
    hook(coat,22,0,65,19,90,x-6,y+20);
  });
  oval(coat,-13,0,62,68);
  pair(()=>{
    for(let i=0;i<4;i++){
      b(i%2?coat:tint(coat),23,4+i*12,-27,2+i*11,-70-i%2*20,14*i+7*t,-48,29+i*12,-5,37+i*9);
      hook(coat,16,-10,10+i*11,-34,11+i*9,-66,15+i*15);
      if(alpha){
        const x=-29-i*6,y=10+i*15;
        p('#5383b0',x+18,y-8,x-23,y-21,x-79+i*10,y+12,x-15,y+15,x+21,y+7);
        p(ice,x-3,y-1,x-22,y-17,x-69+i*10,y+10);
        gem(i%2?ice:'#7393b3',x,y,31-i*3,-.52);
      }
    }
  });
  at(34+6*t,0,.09*t,()=>{
    pair(()=>{for(let i=0;i<3;i++)hook(coat,20,17,19,-4,32+i*10,-29+22*i,50+i*3)});
    b(face,-31,0,-15,-36,27,-38,46,-19,49,19,27,38,-15,36);
    oval('#312b3d',32,0,14,24);oval('#76899b',19,0,12,15);
    pair(()=>{l(coat,9,-6,31,4,14,-1,4);l(ice,6,9,22,12,13);e(dark,22,6,4);
      hook(bone,9,33,15,49,23,48,10);
      if(alpha)hook('#a7dcfc',15,0,29,-23,60,-34,51);
    });
    halo(ice,63,0,17+10*t);
  });
}
function hill(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,b,l,cord,hook}=d;
  const skin='#bd8661';
  pair(s=>{
    cord(leather,21,-24,14,-61,34+s*t*13);
    cord(skin,35,-14,31,-21,82,43+16*t*s,66);
    oval('#8d7361',-15,55,30,27);l('#eed7aa',5,-40,60,-11,75,3,62);
    at(42+16*s*t,66,-.22,()=>{
      if(s>0){cord(bark,12,-57,0,58,0);p(rock,44,-17,69,-27,91,-12,95,19,61,28,44,15);l('#b7b1a4',6,63,-16,81,-7,81,10)}
      cord(leather,34,-18,0,-10,0);mitt(d,skin,false);
    });
  });
  b(earth,-74,0,-51,-57,25,-56,49,0,25,56,-51,57);
  l(leather,18,-42,47,-14,-54);l(brass,4,-48,38,-23,-48);
  for(let i=-1;i<=1;i++)hook(bone,10,-28+i*6,i*17,-41+i*5,i*17,-49+i*5,i*17+10);
  at(19,0,.13*t,()=>{
    for(let i=-2;i<=2;i++)hook('#7d4732',19,12,i*12,43,i*25,69,i*15);
    oval(skin,6,0,38,36);pair(()=>{oval(skin,9,33,9,8);l(earth,8,9,24,14,9);e(dark,20,16,4)});
    oval('#d79670',32,0,14,11);l(leather,5,46,-12,51,0,46,12);
    hook(earth,16,-16,19,-41,-2,-8,-31);
  });
}
function hag(d:Brush){
  const {t,bone,at,pair,oval,p,b,cord,hook,fleck,halo}=d;
  const rag='#505936';
  pair(s=>{
    p(rag,24,8,-48,57,-100,38+s*17*t,-69,24,-123,9+s*9*t,-22,0);
    cord(reed,17,-4,28,-16,70,46+14*t*s,61);
    for(let j=-1;j<=1;j++)hook('#c7b689',6,44+14*t*s,62+j*5,67+14*t*s,61+j*15,79+12*t*s,52+j*8);
    hook('#a5a974',10,35,19,-77,82,-93,32+14*t*s);
  });
  at(46+14*t,61,.19*t,()=>{
    cord(bark,10,-134,0,23,0,41,-14,66,-3);hook(bone,8,33,-9,37,-32,59,-23);
    halo('#9cf38c',60,7,32);fleck('#acf293',55,2,9);
  });
  b('#66703f',-81,-14,-26,-57,42,-33,52,0,37,38,-49,46);
  for(let i=-2;i<3;i++)hook(i%2?rag:reed,12,7,i*11,-28,i*23,-89,18*i);
  at(27,0,.18*t,()=>{
    oval('#343529',8,0,31,32);pair(()=>{hook('#cfceb0',12,-4,22,8,45,41,23);fleck('#d6fc8a',19,15,5)});
    hook(reed,19,11,0,47,-9,57,8);fleck('#9a5734',34,5,4);
  });
}
function sphinx(d:Brush){
  const {t,dark,bone,gold,at,pair,oval,p,b,l,cord,hook,gem}=d;
  const ochre='#c99a51';
  cord(ochre,9,-60,0,-125,-17,-98,-77+t*14,-65,-61);hook(earth,17,-68,-61,-60,-51,-76,-44);
  feet(d,ochre,62,39,17,11);
  pair(()=>at(3,18,.21*t,()=>{
    b(brass,-62,0,47,-29,31,59,-67,99,-42,51);
    for(let i=0;i<6;i++)hook(i%2?bone:gold,18,12-i*8,12,2-i*10,57,-59-i*11,95-i*12);
    l('#326979',8,20,17,16,40,-40,54);
  }));
  oval(ochre,-11,0,65,35);for(let j=0;j<3;j++)l(brass,5,-43+j*13,-27,-56+j*13,0,-43+j*13,27);
  at(49,0,.15*t,()=>{
    pair(()=>{p('#326979',-26,0,23,26,-19,51,-44,44);l(gold,5,-26,13,-39,38,-19,45,7,26)});
    p(bone,-27,-21,9,-30,39,-19,48,0,39,19,9,30,-27,21);
    pair(()=>{p(dark,2,23,22,15,13,9);l(brass,4,27,13,33,7)});
    gem('#238996',-15,0,13);p(gold,16,-4,33,0,16,4);
  });
}
function fumelung(d:Brush){
  const {t,dark,bone,glow,pair,e,oval,b,l,hook,fleck,halo}=d;
  feet(d,'#66723d',51,64,17,14);
  oval('#626939',-7,0,71,52);
  pair(s=>{
    for(let i=0;i<3;i++){
      const x=-55+27*i;
      oval(i%2?'#96a74c':rot,x,26,21,31+t*8);
      l('#bac26f',4,x-7,22,x-11,30,x-6,44);
    }
    oval('#627231',-45,26,17,12);e(dark,-45,26,11,8);
    hook('#bac762',8+4*t,-48,26,-80,64,-114,47+s*29*t);
  });
  b('#8c984a',3,-29,60,-36,96,-18,96,18,60,36,3,29);
  pair(()=>{e('#4c462a',47,20,10,7);fleck(glow,51,19,5)});
  oval('#3e2a30',86,0,13,23);
  for(let j=-2;j<=2;j++)hook(bone,5,78,7*j,89,6*j,93,8*j);
  halo('#d3e246',98,0,25+14*t);
}
function taperwight(d:Brush){
  const {t,dark,bone,at,pair,oval,p,cord,hook,fleck}=d;
  pair(s=>{
    p(ash,32,0,-39,57,-105,40+t*s*14,-77,25,-129,0,-29,0);
    cord(bone,9,0,29,-12,58,46+20*t*s,52);
    for(let i=-1;i<=1;i++)hook(bone,5,46+20*t*s,52,65+20*t*s,53+i*12,74+16*s*t,45+i*9);
    for(let i=0;i<4;i++)hook('#ddd0ae',8,-55+i*17,2,-71+i*19,33,-44+i*16,37);
  });
  cord(bone,8,-73,0,19,0);oval('#3c3038',28,0,33);
  oval(dark,43,0,22,27);pair(()=>fleck('#ffad48',50,12,6));
  at(-12,0,Math.PI,()=>{cord('#efd9a8',22,0,0,46+21*t,0);taper(d,53+21*t,0,.88)});
}
function sap(d:Brush){
  const {t,dark,gold,glow,at,pair,e,oval,p,b,cord,hook,fleck}=d;
  feet(d,bark,52,55,15,19);
  oval('#81603a',-5,0,68,41);
  for(let j=0;j<4;j++){
    const x=-48+j*25;
    p(j%2?'#9f7c47':'#796239',x-22,0,x,-39,x+25,-29,x+12,0,x+25,29,x,39);
  }
  pair(()=>{for(let i=0;i<3;i++)oval('#819440',i*23-32,32,12,9)});
  at(52,0,t*.15,()=>{
    pair(()=>{cord('#c1ac6e',6,8,15,-9,49,-61,76);hook('#d6be81',6,-21,55,-19,67,-8,78)});
    b('#a78249',-27,0,1,-25,53,-11,53,11,1,25);pair(()=>e(dark,18,14,5));oval(ash,47,0,8,11);
  });
  oval('#eea532',-51,0,21,25);fleck(glow,-50,-6,10);
  hook('#f4bb45',14,-54,0,-89,14,-109,19*t);fleck(gold,-118,22*t,7);
}
function bloom(d:Brush,nocturnal:boolean){
  const {t,gold,at,e,oval,ring,p,b,cord,hook,fleck,gaze,halo}=d;
  const open=(t+1)/2;
  for(let i=0;i<8;i++)at(0,0,.785*i+.07*t,()=>{
    hook(nocturnal?bark:'#986790',12,23,0,79,-31,110,21+13*t);
    if(nocturnal){
      p('#645044',18,0,27,-26,64,-18,71,8,39,26);
      at(8,0,0,()=>{
        b(i%2?'#515478':'#666790',0,0,44,-30,91,-19,121,0,91,10,28,26);
        hook('#87abc1',8,21,4,66,-14,125,0);
      },.31+.68*open,.61+.22*open);
    }else oval('#b581ab',47,0,35,23,.34);
  });
  if(nocturnal){
    oval('#36344b',0,0,41,41);ring('#84b6bb',4,0,0,27);
    for(let i=0;i<6;i++)at(0,0,i*1.047,()=>hook('#928eb4',11,39,0,54,12,48+open*45,0));
    cord('#6c8882',6,0,0,61,-36,82+13*open,7);
    fleck('#aaf4d7',82+13*open,7,11+4*t);halo('#73ffe5',82+13*open,7,32+14*t);
  }else{
    oval('#ce9ebe',-4,0,70,63+t*6);
    for(let j=0;j<5;j++){
      const x=-48+j*18,y=j%2*24-25;
      cord(aubergine,14,x+8,y+16,x,y-4);oval('#ebc7ca',x,y-4,11,9);e(aubergine,x,y-4,6);
    }
    for(let j=-2;j<=2;j++)gaze(44-j*j*6,j*15,10-2*Math.abs(j),j%2?gold:'#b76aa0');
    ring('#f4cae0',4,-4,0,60,55,0,1.35,3.2);
  }
}
function bull(d:Brush){
  const {t,dark,bone,gold,at,pair,e,oval,ring,b,l,cord,hook}=d;
  pair(s=>{
    cord(leather,27,-22,11,-63,37+s*t*9);
    cord(earth,32,-14,23,-7,71,49+14*t*s,74);
    at(46+14*t*s,74,-.12,()=>{mitt(d,earth,false);oval(rock,-17,0,14,22);l(brass,6,-24,-15,-22,17)});
  });
  oval('#633e2f',-3,0,68,61);
  for(let i=-3;i<=3;i++)hook(i%2?leather:earth,26,13,10*i,-54,18*i,-90+3*i*i,23*i);
  at(26+6*t,0,.12*t,()=>{
    pair(()=>{hook(bone,23,7,29,-5,95,-81,87);hook('#d6b588',11,-76,86,-112,78,-68,41);
      oval(earth,28,27,19,11,.64)});
    b('#945439',-34,0,-15,-41,29,-30,65,0,29,30,-15,41);
    pair(()=>{l('#512a2b',10,2,24,25,12);l('#ff6229',5,12,23,25,15);l('#e7c08f',5,-11,5,8,17)});
    oval('#c48265',50,0,19,22);pair(()=>e(dark,58,10,6,4));ring(gold,4,69,0,9);
  });
}
study('yeti','Beast','mountain ape','long grasping arms and grey shag',43,d=>yeti(d,false));
study('yeti_alpha','Beast','den elder','white mantle and glacial spines',64,d=>yeti(d,true));
study('hill_giant','Upright','hill wrestler','stone club and trophy teeth',62,hill);
study('mire_hag','Upright','fen crone','witch light and tangled hair',21,hag);
study('vault_sphinx','Winged','carved lion','lapis collar and gilded flight feathers',38,sphinx);
study('fumelung','Beast','gas beast','breathing flanks and twin vents',29,fumelung);
study('taperwight','Spirit','burning skeleton','taper set in the spine',26,taperwight);
study('sapbleeder','Beast','bark grazer','weeping resin knot',29,sap);
study('bloom_matron','Mass','fungal mother','vent pipes and gilled rim',39,d=>bloom(d,false));
study('nightbloom','Mass','night flower','bud opening around a luminous lure',33,d=>bloom(d,true));
study('maze_bull','Upright','labyrinth bull','returning horns and painted brow',50,bull);
