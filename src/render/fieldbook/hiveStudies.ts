import {study} from './passSeven';
import {footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const honey='#df9e45',russet='#8c5033',straw='#ffda84',amber='#ffb31f',acid='#c6d86e',milk='#f4e2b6',slate='#756656';
function legs(d:Brush,n:number){
  const {t,pair,cord,hook}=d;
  pair(s=>{
    for(let j=-1;j<=1;j++){
      if(n===2&&j===1||n===6&&j===-1)continue;
      const foot=d.stride===undefined?undefined:footfall(d.stride,s,j+1);
      const delta=foot?21*foot.reach:d.phase===undefined?12*t*s*(j?-1:1):0;
      const x=25*j,y=(n===1?70:n===3?56:48)-12*(foot?.lift??0);
      cord(russet,n===3?11:6,x,14,x+18*j+delta,y);
      hook(straw,n===3?12:7,x+j*18+delta,y,x+30*j+delta,y+31,x+52*j+delta+(j?0:-28),y+20);
    }
  });
}
function carapace(d:Brush,x:number,w:number,col=honey){
  const {oval,l}=d;
  oval(col,x,0,55,w);
  for(let j=-1;j<=1;j++){
    const u=x+22*j;
    l(russet,5,u-8,w*.78,u+14,0,u-8,-w*.78);
    l(straw,3,u-4,w*.78,u+18,0,u-4,-w*.78);
  }
}
function head(d:Brush,x:number,long=false){
  const {t,dark,pair,oval,hook,fleck}=d;
  pair(s=>{
    const sweep=swayAt(d.phase,1.25*s);
    hook(honey,6,x+9,9,x+49,31,x+37+s*t*7+17*sweep,56-9*sweep);
    if(!long)hook(russet,14,x+12,13,x+45,27,x+49,2+t*s*6+17*pulseAt(d.phase,2,5));
  });
  oval(honey,x,0,22,26);
  pair(()=>fleck(dark,x+10,17,7));
}
function bug(d:Brush,n:number){
  const {t,dark,glow,at,pair,oval,p,b,cord,hook,fleck}=d;
  legs(d,n);
  if(n===1){
    pair(s=>{
      hook(straw,21,-9,18,-63,54+s*t*16,-128,43);
      const y=91+s*t*9-17*pulseAt(d.phase,2.8,3);
      cord(honey,14,22,15,19,63,61,y);
      hook(straw,14,61,y,85,67,117,24);
    });
  }
  if(n===3)pair(s=>{
    const rake=pulseAt(d.phase,s*1.44,3);
    at(44-19*rake,37+8*rake,.14*s*t+.34*rake,()=>{
      b(russet,-13,-16,38,-23,77,-10,37,23,-9,22);
      for(let j=-1;j<=1;j++)hook(milk,13,36,j*11,63,j*12,80,j*12-9);
    });
  });
  carapace(d,-22,n===1?27:n===3?51:42,n===4?'#b68856':honey);
  head(d,36,n===1||n===2||n===3);
  if(n===1)hook(milk,21,40,0,101,1,149,-11+t*9+16*swayAt(d.phase,1.15));
  if(n===2){
    pair(s=>{
      const fill=pulseAt(d.phase,.46*s,3);
      oval('#9a7734',-33,30,31+6*fill,28+7*fill);
      oval(acid,-30,30,25+6*fill,23+t*3+7*fill);
    });
    p(honey,27,21,101,10,101,-10,27,-21);oval(russet,102,0,11,14);
    fleck(acid,108+5*t,0,9+5*pulseAt(d.phase,2.1));
  }
  if(n===2)pair(()=>fleck(dark,39,23,6));
  if(n===3)for(let j=-1;j<=1;j++)hook(slate,13,-44,29*j,-24,31*j,13,21*j);
  if(n===4)pair(s=>{
    cord(russet,9,-10,16,-33,62,-92,54,-103,19);
    const rock=swayAt(d.phase,.72*s);
    oval(milk,-57+6*rock,42+t*4*s,21,15,-.35+.24*rock);
    oval(milk,-87,27-t*4*s-7*rock,22,13,.52-.28*rock);
    hook(straw,11,-98,13,-64,52,-11,38);
    fleck(glow,-24,25,8);
  });
}
function mother(d:Brush,i=-1,end=false){
  const {t,at,pair,oval,hook,gem}=d;
  const swell=pulseAt(d.phase,.83*i,3);
  if(end)pair(()=>hook(straw,21,-18,20,-51,42+17*swell,-91,6+14*swell));
  if(i<0){
    legs(d,3);
    const gape=23*pulseAt(d.phase,1.9,4);
    pair(()=>{hook(russet,26,51,19,131,73+17*t,136,1+gape);hook(straw,10,82,33,135,48,135,4+gape)});
    head(d,52,true);
  }
  at(-7,0,0,()=>carapace(d,0,55),1.24,1+.14*swell);
  if(i<0)for(let j=-1;j<=1;j++)gem(slate,-5,26*j,31);
  else pair(()=>oval(milk,-23+8*swell,30+6*swell,15,9+4*swell));
}
function comb(d:Brush,cache:boolean){
  const {t,glow,at,oval,p,b,fleck}=d;
  if(cache){
    b(honey,-83,-12,-31,-29,6,-51,54,-43,52,-10,96,22,50,51,0,32,-33,50,-73,31);
    for(const [x,y,r] of [[-43,1,27],[39,16,23],[22,-23,21],[0,8,33]])oval(amber,x,y,r,r+t*3);
    fleck(glow,68,-16,11);oval(straw,-38,-30,14);oval(honey,-83,23,18);
  }else{
    for(let i=0;i<8;i++)at(0,0,.785*i,()=>p(russet,36,-23,107+9*pulseAt(d.phase,.785*i),0,41,16));
    oval(honey,0,0,76,72);
    for(let i=0;i<7;i++)at(0,0,.898*i,()=>{
      oval(i%2?straw:milk,62+11*pulseAt(d.phase,.898*i),0,17,15);
      p(russet,27,-12,46,-20,55,0,45,20,27,12);
    });
    const vent=pulseAt(d.phase,3,3);
    oval(straw,0,0,46);oval('#59302b',1,0,29+t*4+9*vent);fleck(amber,7,9,12+6*vent);
  }
}
function flight(d:Brush,n:number){
  const {t,glow,at,pair,oval,ring,b,l,cord,hook,fleck}=d;
  const heavy=n===2,phase=d.phase??d.stride;
  const beat=phase===undefined?0:Math.sin(phase*(heavy||n===4?1:2));
  const lag=phase===undefined?0:Math.cos(phase*(heavy||n===4?1:2));
  if(n!==3&&n!==0)legs(d,n===4?6:1);
  const w=heavy?46:n===1?35:20;
  oval(russet,-17,0,60,w);
  if(heavy){
    oval(amber,-49,0,63,51+5*t+7*lag);
    for(let i=-1;i<2;i++)ring(straw,4,-52+i*22,0,14,43,0,-1.3,1.3);
    if(phase===undefined)fleck(glow,-103,24+t*6,10);
    else {
      const u=phase/(Math.PI*2);
      fleck(glow,-103-42*u,24+t*6+17*u*u,12*Math.sin(Math.PI*u));
    }
  }else for(let j=-1;j<2;j++)l(straw,5,-29+j*18,-w*.83,-13+j*18,0,-29+j*18,w*.83);
  pair(s=>{
    const a=[.72,.92,.55,.37,.57,1.14][n];
    const len=[91,130,92,157,116,127][n];
    const sweep=[.34,.23,.27,.15,.25,.29][n]*beat;
    at(6,15,-a-.19*t+sweep,()=>{
      for(let j=0;j<(n===4?1:2);j++)at(0,0,j*(.43+.21*lag),()=>{
        b(j?straw:milk,18,1,-24,-16,-len*.6,-19,-len,0,-len*.51,9,-14,15);
        l(honey,3,0,0,-len*.88,0);
      });
    });
    if(n===4){
      const extend=d.stride===undefined?pulseAt(d.phase,2.1,6):Math.max(0,s*lag);
      const tip=5+s*t*27-50*extend,y=86+13*extend;
      cord(russet,19,12,19,-73,67);cord(honey,9,-73,67,tip,y);
      hook(milk,8,tip,y,37-42*extend,93,47-50*extend,73);
    }
    if(n===5)for(let j=0;j<5;j++){
      const comb=pulseAt(phase,j*.7,6);
      hook(russet,9,-32+12*j,19,-42+11*j,43,-45+12*j,58+10*t+19*comb);
    }
  });
  head(d,45,true);
  if(n===3)pair(s=>hook(straw,6,-41,7,-108,22-11*lag*s,-166,11+t*14+17*lag*s));
  if(n===1)pair(s=>oval(milk,-29+5*lag*s,23,19,12,.35*lag*s));
  if(n===5)pair(()=>hook(straw,6,56,5,137,43,73,77+t*15));
}
study('chitin_drone','Arthropod','hive runner','hooked jaws',14,d=>bug(d,0));
study('chitin_lancer','Arthropod','piercing lancer','forward horn and high elbows',17,d=>bug(d,1));
study('chitin_spitter','Arthropod','bile spitter','acid reservoirs',19,d=>bug(d,2));
study('chitin_burrower','Arthropod','tunnel breaker','broad foreclaws',26,d=>bug(d,3));
study('chitin_broodtender','Arthropod','clutch carrier','eggs in curved cradles',22,d=>bug(d,4));
study('brood_sovereign','Arthropod','brood sovereign','serrated jaw and egg train',34,d=>mother(d),mother);
study('hive_node','Fixture','hive mound','open vent and wax cells',34,d=>comb(d,false));
study('chitin_wingling','Winged','young flier','stub wings',10,d=>flight(d,0));
study('chitin_alate','Winged','seeding alate','double wings and eggs',21,d=>flight(d,1));
study('chitin_replete','Winged','living larder','dripping amber bulb',18,d=>flight(d,2));
study('royal_cache','Fixture','jelly hoard','amber droplets in wax',16,d=>comb(d,true));
study('chitin_skimmer','Winged','fast skimmer','twin trailing filaments',13,d=>flight(d,3));
study('chitin_saltant','Arthropod','springing locust','folding hind limbs',20,d=>flight(d,4));
study('chitin_stridulant','Winged','singing cicada','paired wing combs',17,d=>flight(d,5));
