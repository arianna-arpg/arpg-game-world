import {study} from './passTen';
import type {Brush} from './portraitInk';
const steel='#6e7383',ochre='#b37531',sun='#f8d05d',white='#fff6cf',bronze='#9e6636',iron='#3f3c52',coal='#2c2139',sage='#7e9d87',mist='#d6ebd3',violet='#9962d9',amethyst='#65439c';

// Mask layers keep head and shield independently testable throughout a turn.
function honor(d:Brush,cairn:boolean){
  const {t,bone,gold,glow,at,pair,layer,oval,p,b,l,cord,hook,fleck,gem}=d;
  const col=cairn?sage:'#ae8243',trim=cairn?mist:gold;
  if(cairn){
    pair(s=>{
      for(let i=0;i<4;i++)hook(bone,9,-69+i*17,3,-69+i*19,41,-44+i*16,41);
      cord(bone,11,-3,17,-18,69,32+s*t*12,75);
      cord(mist,6,-19,68,32+s*t*12,58);
      for(let i=0;i<3;i++)hook(bone,7,31+s*t*12,59+7*i,62+s*t*13,51+12*i,61+s*t*13,62+9*i);
      p(col,-39,26,-14,15,14,38,-5,57,-31,56);hook(mist,15,-15,43,-45,66,-81,72);
    });
    p('#535956',-79,0,-50,-25,-1,-22,21,0,-1,22,-50,25);l(bone,8,-71,0,0,0);
    pair(()=>{for(let j=0;j<4;j++)hook(bone,7,-70+j*16,2,-74+j*15,26,-47+j*15,31)});
  }else{
    p('#8b3034',-86,-46,31,-25,26,22,-102,53,-87,14,-108,-14);
    pair(s=>{
      cord(iron,18,-7,28,-13,60,42+s*t*10,62);oval(col,41+s*t*10,63,14);
      p(col,-46,29,-10,17,16,37,4,64,-37,54);
      l(trim,5,-40,30,-34,48,2,58);gem(white,-8,42,9);
    });
    at(42+10*t,62,.13*t,()=>{
      cord(ochre,8,-32,0,67,0);p(steel,44,-14,76,-14,90,0,76,14,44,14);l(gold,5,54,-12,55,12);
    });
    oval(steel,-19,0,43,34);
  }
  layer('head',()=>at(21,0,.12*t,()=>{
    if(cairn){
      b(bone,-36,0,-14,-36,12,-36,27,-18,40,-14,40,14,27,18,12,36,-14,36);
      pair(()=>{oval(coal,10,16,10,9);fleck('#99efc8',12,15,4);l('#977b5b',3,32,6,41,6)});
      p(coal,15,0,25,-5,25,5);
    }else{
      oval(iron,0,0,31);pair(()=>fleck(glow,23,12,5));
      p(gold,-33,0,-10,-34,23,-27,12,-13,35,0,12,13,23,27,-10,34);
      pair(()=>{l(iron,8,23,18,15,10);fleck(glow,19,12,4)});
      b('#ab4131',5,0,-34,-17,-80,-14,-104,14+t*14,-35,9);
      hook('#f68449',9,-16,-2,-62,-13,-88,5+t*9);
    }
  }));
  layer('board',()=>at(35-12*t,-85,t*.16,()=>{
    if(cairn){
      p(sage,-39,-20,-19,-35,33,-29,47,11,10,30,-36,19);
      p('#a4b49f',-31,-15,-18,-26,33,-21,37,9,7,23,-31,13);
      l('#505d56',5,-23,18,-10,2,2,5,-1,-12,10,-27);gem(mist,9,0,11);
    }else{
      b('#883235',-44,-27,41,-27,52,-4,41,27,-44,27,-49,0);
      pair(()=>{l(gold,4,-40,20,33,20,44,8);hook(sun,10,-1,4,-23,20,-39,0)});
      oval(bronze,0,0,13);fleck(glow,0,0,7);
    }
  }));
}
function hollow(d:Brush){
  const {t,gold,glow,at,pair,e,oval,ring,p,cord,hook,halo}=d;
  for(let j=-2;j<=2;j++)hook(j%2?ochre:sun,19,-22,11*j,-56,j*24,-127+9*j*j,j*29+t*34);
  pair(s=>{
    cord(bronze,21,-17,28,-22,63,39+16*s*t,68);
    oval(gold,-25,42,30,23);ring(ochre,6,-26,44,15);
    for(let j=-1;j<=1;j++)hook(white,8,37+16*s*t,68+7*j,61+15*s*t,70+14*j,76+12*s*t,57+9*j);
  });
  oval(ochre,-16,0,44);ring(gold,5,-8,0,62,36,t*.17);
  at(25,0,t*.16,()=>{
    pair(()=>{hook(gold,18,3,22,13,102,84,72);hook(white,10,24,70,63,94,92,51)});
    p(gold,-40,0,-9,-33,26,-25,46,0,26,25,-9,33);
    oval('#3b2932',9,0,24,22);ring(white,4,9,0,23);
    e(glow,9,0,7+t*3);halo(sun,9,0,28);
  });
}
function radiant(d:Brush,n:number){
  const {t,gold,glow,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const solar=!n,choir=n===1,ash=n===2,flame=n===3;
  const mantle=solar?sun:choir?'#e0c6a2':ash?'#ad8262':white;
  pair(s=>{
    at(6,25,(choir?.63:ash?.28:flame?.1:-.1)+.23*t,()=>{
      if(solar){
        for(let j=0;j<8;j++)hook(j%2?sun:white,j%2?8:13,0,7,38-j*15,72,89-j*29,96+43*Math.sin(j*.5));
      }else{
        for(let j=0;j<6;j++){
          const x=32-j*27,y=(flame?156:119)-j*8;
          b(ash?'#765752':gold,-j*6,0,x-29,y-9,x,y+8,x+14,y-40,16,4);
          hook(ash?'#ebb761':white,17,6-j*9,16,x+11,y-63,x-7,y);
          if(flame)hook('#ff9b39',7,x-1,y-22,x-26,y+9,x-13,y+26+t*18);
        }
        hook(mantle,37,9,0,44,79,-61,86);
      }
    });
    if(choir){
      at(-21,19,.28*t-.32,()=>{for(let j=0;j<4;j++)hook(white,18,0,9,-36,75,-111-j*17,44-j*13)});
    }
    if(ash||flame){
      const x=40+s*14*t;
      cord(ochre,12,-3,24,12,54,x,58);oval(mantle,x,58,10);
      if(s===1)at(x,58,t*.32,()=>{
        if(ash){
          l(gold,3,0,0,43,11,63,12);l(white,3,0,0,51,-9,63,-10);
          oval(bronze,66,0,18,19);ring(gold,4,66,0,12);fleck('#ff9f4a',69,0,9);halo('#fd8133',69,0,28);
          for(let j=0;j<3;j++)hook('#c7b5a2',7,75,0,91,18+j*9,108,3+j*12+15*t);
        }else{
          p(white,16,-8,66,-10,120,0,66,10,16,8);
          l(gold,7,-27,0,20,0);l(ochre,6,19,-20,23,20);halo('#ffde65',69,0,23);
        }
      });
    }
  });
  for(let j=-2;j<=2;j++)hook(j%2?gold:mantle,25,17,j*11,-38,24*j,-125+j*j*16,16*j+17*t);
  if(choir)pair(()=>at(0,41,0,()=>{
    oval(bronze,0,0,19,16);oval(white,3,0,13,11);e(iron,9,0,5+2*t);
  }));
  if(ash){
    ring(gold,5,9,0,52);oval(mantle,14,0,36,32);oval(coal,29,0,20,24);
    pair(()=>fleck('#ffb454',36,10,5));
  }else if(solar){
    ring(gold,6,17,0,65);ring(white,3,17,0,53);
    for(let i=0;i<8;i++)at(17,0,i*.785+.25*t,()=>gem(white,58,0,10));
    e('#995426',16,0,37);gem(glow,17,0,41);halo(sun,16,0,46);
  }else{
    oval(ochre,27,0,32,31);
    p(mantle,-5,0,15,-28,50,-17,65,0,50,17,15,28);
    pair(()=>{l(iron,5,31,16,45,9);hook(white,12,6,17,-19,33,-51,31)});
    if(choir){e(iron,51,0,6,4+3*t);ring(glow,4,20,0,59,71)}
    else{for(let j=-1;j<=1;j++)hook('#ffd24a',12,15,12*j,-8,17*j,-85+10*j,23*j+13*t);pair(()=>l(coal,5,34,14,42,10));halo(white,19,0,24)}
  }
}

function revenant(d:Brush,n:number){
  const {t,bone,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const knight=!n,wraith=n===1,cloth=knight?'#354948':wraith?amethyst:'#3f417e',light=knight?'#91ecae':wraith?'#d5a2fa':'#abb7ff';
  for(let i=-2;i<=2;i++)hook(i%2?iron:cloth,32,12,12*i,-67,i*29,-119+9*i*i,29*i+23*t);
  pair(s=>{
    const x=48+19*t*s;
    if(n===2){
      for(let j=0;j<4;j++)at(-7,33,.22*j+.17*t,()=>{
        gem(j%2?light:'#5454b7',-42+j*23,43+j*6,33,.62-j*.39);
      });
    }else{
      cord(knight?steel:violet,14,1,22,-7,64,x,68);oval(iron,x,68,13,12);
      if(knight){
        p(iron,-37,23,8,26,23,58,-23,78,-48,48);l(sage,6,-40,45,-20,68,18,54);
        for(let j=0;j<5;j++)ring(steel,3,-49+j*18,46+7*Math.sin(j),12,6);
      }else{
        hook(light,12,-2,35,-18,81,-107,102+t*17*s);
        hook(white,11,x,68,x+47,85,x+52,43);
      }
    }
  });
  if(knight){
    at(45+19*t,69,.16*t,()=>{
      cord(steel,10,-29,0,28,0);l(sage,8,21,-18,21,18);p(steel,24,0,43,-12,110,0,43,12);l(light,4,31,0,101,0);
    });
    pair(()=>{cord(bone,7,25,16,4,58,-74,92);for(let j=0;j<3;j++)hook(bone,7,6-22*j,54+14*j,19-18*j,76+15*j,13-18*j,90+13*j)});
    oval(coal,18,0,35);p(steel,-27,0,-7,-33,40,-25,17,-12,52,0,17,12,40,25,-7,33);
    pair(()=>fleck(light,38,13,5));gem(light,6,0,10);
  }else if(wraith){
    ring(light,4,17,0,50,40,.35*t);
    b(violet,-71,0,12,-50,57,-28,57,28,12,50);oval(coal,28,0,26,29);
    pair(()=>{fleck(light,38,12,5);hook(mist,7,20,22,-37,48,-64,21)});
    for(let j=0;j<3;j++)l(white,3,-26+j*13,-26,-38+j*12,0,-26+j*13,26);
  }else{
    oval('#151c3b',-9,0,49);ring(light,5,-9,0,49,42,.73*t);
    pair(()=>hook('#8188ce',10,36,12,-3,81,-85,27));
    b('#dfddf7',-7,0,8,-21,36,-24,47,0,36,24,8,21);
    pair(()=>e(coal,29,12,8,6,-.4));gem('#6c6fc8',8,0,9);
    cord('#535190',12,4,22,9,60,43,61);oval(light,34,61,8);
    at(45,61,.18*t,()=>{cord('#535997',8,-147,0,33,0);gem(light,44,0,22);halo(light,44,0,41)});
  }
}
study('ult_woken_hollow','Upright','awakened vessel','sunken face and high swept horns',26,hollow);
study('ult_solar_archon','Winged','solar manifestation','eight moving gems in a corona',35,d=>radiant(d,0));
study('ult_choir_seraph','Winged','choir seraph','three singing masks and paired fans',38,d=>radiant(d,1));
study('ult_imperial_legionary','Upright','honor guard','red horsehair and imperial scutum',24,d=>honor(d,false));
study('ult_charnel_dreadknight','Upright','dreadknight','osseous tines and a grave blade',30,d=>revenant(d,0));
study('ult_reborn_wraith','Spirit','choir wraith','open halo and two pale hooks',26,d=>revenant(d,1));
study('ult_twilight_archon','Spirit','void archon','suspended crystal arc and dead moon',37,d=>revenant(d,2));
study('ult_ashen_seraph','Winged','ashen seraph','smoke censer and burnt quills',33,d=>radiant(d,2));
study('ult_whiteflame_seraph','Winged','whiteflame seraph','lit sword and white fire',37,d=>radiant(d,3));
study('ult_ossuary_warden','Upright','ossuary sentinel','knotted ribs and cairn slab',34,d=>honor(d,true));
