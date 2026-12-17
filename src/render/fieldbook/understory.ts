import {study} from './passSeventeen';
import type {Brush} from './portraitInk';
import {shoot} from './groveMarkers';
import {flute} from './marrowSeams';

const ochre='#d58e43',pine='#254e3c',moss='#6c8e3e',lime='#bedc5c',bark='#895836';
function fern(d:Brush,x:number,y:number,a:number,k=1){
  const {at,pair,l,hook}=d;
  at(x,y,a,()=>{
    for(let i=0;i<5;i++){
      const u=i*13;
      pair(()=>hook(i%2?'#5caa53':'#96b840',10-i,u,0,u+5,19-i*2,u+20,24-i*3));
    }
    hook(moss,12,53,1,75,8,93,0);
    l('#c4d868',3,0,0,34,3,86,0);
  },k);
}
function stalker(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,b,cord,hook,fleck}=d;
  pair(s=>{
    const u=42+t*32*s;
    cord(pine,14,-37,12,-77,43,-62-19*s*t,61);
    cord(moss,15,18,12,-4,47,u,54);
    oval(pine,u,55,17,11);
    for(let j=-1;j<=1;j++)hook(bone,5,u+8,55+j*6,u+31,54+j*8,u+36,46+j*7);
  });
  oval(pine,-19,0,61,38);
  pair(s=>{
    fern(d,11,9,2.42+.17*t*s,1.06);fern(d,-31,9,2.87+.11*t*s,.94);
  });
  fern(d,16,0,3.14+.09*t,1.32);
  at(49+8*t,0,-.12*t,()=>{
    b('#4b753d',-42,0,-10,-38,33,-22,56,0,32,22,-9,36);
    pair(()=>{
      p(pine,-9,22,17,8,32,13,28,19);fleck(glow,20,14,4);
      hook('#96ab41',8,18,9,-3,4,-30,26);
      hook(bone,6,34,11,56,15,60,5);
    });
    e('#322d28',44,0,6,8);
  });
}
function totem(d:Brush,caller=false){
  const {t,dark,gold,glow,at,pair,layer,e,oval,p,b,l,cord,hook,fleck,gem,halo}=d;
  const y=caller?66:55;
  if(caller){
    pair(s=>b(moss,24,0,-13,42,-117,67+s*t*11,-102,5,-117,-3));
    pair(()=>{l('#acc867',4,-86,42,-61,27,-34,26);shoot(d,-41,30,2.01,.79,pine)});
  }
  pair(s=>{
    const x=(s<0?25:44)+10*s*t;
    cord('#996340',14,0,18,-9,y,x,y);
    oval(caller?pine:'#8e7344',-17,y-16,23,15,.51);
    at(x,y,-.08*t,()=>{
      layer('board',()=>{
        if(caller&&s>0){
          cord(bark,7,-139,0,55,0);
          shoot(d,23,0,.33,.89);hook(moss,10,39,0,52,-22,78,-12);
          halo(lime,68,-1,30);fleck('#ffff9c',68,-1,11);
        }else if(caller){
          flute(d,3,0,1.43,.95,'#9fa243',lime);
          for(let i=0;i<4;i++)fleck(glow,58+i*12,i*8-5+14*t,5-i*.8);
        }else if(s>0){
          cord('#a4662d',9,-44,1,105,-4);
          hook('#e2ba6c',8,-40,1,-52,-1,-63,0);
          for(const j of [-32,16,80,99])l(gold,5,j,-7,j,5);
          oval('#482835',106,-4,4,6);
        }else{
          cord(bark,13,-84,3,-8,2);
          for(let i=0;i<3;i++){
            const u=i*10-6;
            l(gold,3,-74,u,-103,u);hook(lime,8,-97,u,-106,u,-115,u+u*.55);
          }
        }
      });
      oval('#c58753',0,0,12);
    });
  });
  oval(caller?'#597b38':'#9c763a',-12,0,53,35);
  pair(s=>{
    fern(d,-21,13,2.72+.13*t*s,.77);
    if(caller){
      flute(d,-29,20,-.91,.67,'#728532',lime);
      fleck(glow,-65,7,4);
    }
  });
  layer('head',()=>at(24+4*t,0,.08*t,()=>{
    if(caller){
      oval('#739b48',-6,0,43,36);
      pair(()=>shoot(d,-28,22,2.41,.74,'#99b755'));
    }
    pair(()=>{
      p(bark,-37,3,-24,35,24,31,48,0);
      p(caller?'#a4c752':'#dfb05e',-26,0,-16,29,17,26,42,0);
      p('#292c2a',-2,22,17,8,28,10,16,22);
      fleck(glow,16,16,5);l(pine,5,-11,6,-18,23);l('#fff0a3',3,24,20,37,7);
    });
    p(pine,-36,0,4,-8,48,0,4,8);gem(ochre,-7,0,9);
    if(caller){
      for(let j=-1;j<=1;j++)fleck(lime,-20,13*j,6);
    }else{oval('#774330',38,0,8);e(dark,41,0,5)}
  }));
}
function strangler(d:Brush){
  const {t,bone,pair,b,cord,hook}=d;
  pair(s=>{
    const y=25*t*s;
    hook(pine,19,-26,16,-116,65+y,-143,19+y);
    cord('#598133',9,-51,19,-28,104+y,85+y,81,107+y,57);
    hook(lime,7,107+y,57,122+y,30,92+y,39);
    for(let j=0;j<3;j++)shoot(d,-31-j*18,10,2.38+j*.34,.94,pine);
  });
  b(moss,-92,0,-49,-60,29,-47,69,0,27,52,-47,56);
  b('#412037',-49,0,-9,-52,55,-36,80,0,55,36,-10,51);
  pair(()=>{
    const y=32+t*12;
    b(moss,-52,1,-21,64,32,65,86,y,54,y-5,0,y-9);
    cord('#8db843',11,-40,0,1,y+11,41,y+4,78,y-10);
    for(let j=0;j<5;j++){
      const x=-19+20*j;
      hook(j%2?'#e8e88b':bone,10,x,y-3,x-1,11+t*6,x+13,(j%2?8:-1)+8*t);
    }
    hook('#a9c54a',7,-39,1,-2,28,-7,76+9*t);
  });
  hook('#d97782',10,-18,0,51,11,108+t*18,-6);
}
study('fern_stalker','Junglekin','frond-backed hunter','a spreading fan of fern pinnae',18,stalker);
study('blowgun_wretch','Junglekin','dart scout','painted wood mask and bound reed',14,d=>totem(d),'reed and quiver');
study('spore_caller','Junglekin','jungle overseer','a green mask and a spore horn',19,d=>totem(d,true),'horn and staff');
study('strangler_maw','Junglekin','creeping vine','interlocking combs and curling snares',26,strangler);
