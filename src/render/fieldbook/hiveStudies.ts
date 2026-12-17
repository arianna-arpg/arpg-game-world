import {study} from './passSeven';
import type {Brush} from './portraitInk';

const honey='#df9e45',russet='#8c5033',straw='#ffda84',amber='#ffb31f',acid='#c6d86e',milk='#f4e2b6',slate='#756656';
function legs(d:Brush,n:number){
  const {t,pair,cord,hook}=d;
  pair(s=>{
    for(let j=-1;j<=1;j++){
      if(n===2&&j===1||n===6&&j===-1)continue;
      const x=25*j,delta=12*t*s*(j?-1:1);
      const y=n===1?70:n===3?56:48;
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
    hook(honey,6,x+9,9,x+49,31,x+37+s*t*7,56);
    if(!long)hook(russet,14,x+12,13,x+45,27,x+49,2+t*s*6);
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
      cord(honey,14,22,15,19,63,61,91+s*t*9);
      hook(straw,14,61,91+s*t*9,85,67,117,24);
    });
  }
  if(n===3)pair(s=>{
    at(44,37,.14*s*t,()=>{
      b(russet,-13,-16,38,-23,77,-10,37,23,-9,22);
      for(let j=-1;j<=1;j++)hook(milk,13,36,j*11,63,j*12,80,j*12-9);
    });
  });
  carapace(d,-22,n===1?27:n===3?51:42,n===4?'#b68856':honey);
  head(d,36,n===1||n===2||n===3);
  if(n===1)hook(milk,21,40,0,101,1,149,-11+t*9);
  if(n===2){
    pair(()=>{oval('#9a7734',-33,30,31,28);oval(acid,-30,30,25,23+t*3)});
    p(honey,27,21,101,10,101,-10,27,-21);oval(russet,102,0,11,14);fleck(acid,108+5*t,0,9);
  }
  if(n===2)pair(()=>fleck(dark,39,23,6));
  if(n===3)for(let j=-1;j<=1;j++)hook(slate,13,-44,29*j,-24,31*j,13,21*j);
  if(n===4)pair(s=>{
    cord(russet,9,-10,16,-33,62,-92,54,-103,19);
    oval(milk,-57,42+t*4*s,21,15,-.35);
    oval(milk,-87,27-t*4*s,22,13,.52);
    hook(straw,11,-98,13,-64,52,-11,38);
    fleck(glow,-24,25,8);
  });
}
function mother(d:Brush,i=-1,end=false){
  const {t,at,pair,oval,hook,gem}=d;
  if(end)pair(()=>hook(straw,21,-18,20,-51,42,-91,6));
  if(i<0){
    legs(d,3);
    pair(()=>{hook(russet,26,51,19,131,73+17*t,136,1);hook(straw,10,82,33,135,48,135,4)});
    head(d,52,true);
  }
  at(-7,0,0,()=>carapace(d,0,55),1.24,1);
  if(i<0)for(let j=-1;j<=1;j++)gem(slate,-5,26*j,31);
  else pair(()=>oval(milk,-23,30,15,9));
}
function comb(d:Brush,cache:boolean){
  const {t,glow,at,oval,p,b,fleck}=d;
  if(cache){
    b(honey,-83,-12,-31,-29,6,-51,54,-43,52,-10,96,22,50,51,0,32,-33,50,-73,31);
    for(const [x,y,r] of [[-43,1,27],[39,16,23],[22,-23,21],[0,8,33]])oval(amber,x,y,r,r+t*3);
    fleck(glow,68,-16,11);oval(straw,-38,-30,14);oval(honey,-83,23,18);
  }else{
    for(let i=0;i<8;i++)at(0,0,.785*i,()=>p(russet,36,-23,107,0,41,16));
    oval(honey,0,0,76,72);
    for(let i=0;i<7;i++)at(0,0,.898*i,()=>{
      oval(i%2?straw:milk,62,0,17,15);
      p(russet,27,-12,46,-20,55,0,45,20,27,12);
    });
    oval(straw,0,0,46);oval('#59302b',1,0,29+t*4);fleck(amber,7,9,12);
  }
}
function flight(d:Brush,n:number){
  const {t,glow,at,pair,oval,ring,b,l,cord,hook,fleck}=d;
  const heavy=n===2;
  if(n!==3&&n!==0)legs(d,n===4?6:1);
  const w=heavy?46:n===1?35:20;
  oval(russet,-17,0,60,w);
  if(heavy){
    oval(amber,-49,0,63,51+5*t);
    for(let i=-1;i<2;i++)ring(straw,4,-52+i*22,0,14,43,0,-1.3,1.3);
    fleck(glow,-103,24+t*6,10);
  }else for(let j=-1;j<2;j++)l(straw,5,-29+j*18,-w*.83,-13+j*18,0,-29+j*18,w*.83);
  pair(s=>{
    const a=[.72,.92,.55,.37,.57,1.14][n];
    const len=[91,130,92,157,116,127][n];
    at(6,15,-a-.19*t,()=>{
      for(let j=0;j<(n===4?1:2);j++)at(0,0,j*.43,()=>{
        b(j?straw:milk,18,1,-24,-16,-len*.6,-19,-len,0,-len*.51,9,-14,15);
        l(honey,3,0,0,-len*.88,0);
      });
    });
    if(n===4){
      cord(russet,19,12,19,-73,67);cord(honey,9,-73,67,5+s*t*27,86);
      hook(milk,8,5+s*t*27,86,37,93,47,73);
    }
    if(n===5)for(let j=0;j<5;j++)hook(russet,9,-32+12*j,19,-42+11*j,43,-45+12*j,58+10*t);
  });
  head(d,45,true);
  if(n===3)pair(()=>hook(straw,6,-41,7,-108,22,-166,11+t*14));
  if(n===1)pair(()=>oval(milk,-29,23,19,12));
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
