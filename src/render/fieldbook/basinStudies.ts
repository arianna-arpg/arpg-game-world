import {study as refine} from './passEleven';
import {study} from './passTen';
import type {Brush} from './portraitInk';
import {claw} from './drylandStudies';
import {feet} from './snowfieldStudies';
const jade='#47877c',pool='#83bbaa',aqua='#a1eadb',white='#ecf9ef',flint='#64564f',slate='#395962',chalk='#dfcea4',silt='#b29668',copper='#ac623b',ink='#253942';

// The Geyserkin repeat a split sea-green crest, chalk cuffs and a pale
// cheek stripe. Leave the back clear on the pressure-pack carrier.
function crest(d:Brush,hood:boolean){
  const {dark,pair,e,p,b,l,hook,fleck}=d;
  if(hood){
    p(jade,-61,2,-22,-28,17,-32,36,-12,36,12,17,32,-22,28);
    pair(()=>hook(pool,11,25,21,1,39,-40,9));
    b(ink,24,-28,42,0,24,28,1,21,5,-21);
    pair(()=>{fleck(aqua,24,12,5);l(chalk,3,-42,5,-15,16,-3,10)});
  }else{
    pair(()=>{hook(pool,15,11,18,-31,61,-72,33);hook(white,8,4,17,-24,33,-55,11)});
    b(pool,-36,0,-4,-32,32,-20,46,0,32,20,-4,32);
    pair(()=>{l(jade,12,4,24,22,11);fleck(dark,17,16,6);e(slate,36,6,2)});
    p(chalk,-63,0,-14,-11,12,0,-14,11);
  }
}
function steam(d:Brush,x:number,y:number,k:number){
  const {t,at,hook}=d;
  at(x,y,.25*t,()=>{
    for(let i=-1;i<=1;i++)hook(i?'#9bc5c1':white,i?9:16,0,0,-27,21*i+13*t,-80,-22*i+21*t);
  },k);
}
// Bent, wading hind limbs. Different loads change the width and stride.
function stilts(d:Brush,length:number,width:number,stride:number){
  const {pair,t,cord,oval,l,hook}=d;
  pair(s=>{
    const x=-length+s*t*stride,y=width-6*s*t;
    cord(jade,15,-14,11,-40,y);
    cord(pool,10,-40,y,x,y-11);
    oval(chalk,-40,y,10,9);l(chalk,6,x+29,y-3,x+31,y-17);
    for(let j=-1;j<=1;j++)hook(pool,6,x,y-11,x+3,y+9*j,x+24,y+16*j);
  });
}
function keepers(d:Brush,drum:boolean,long=false){
  const {t,gold,at,pair,e,oval,ring,b,l,cord,hook,fleck,halo}=d;
  const wool=drum?'#426a60':'#36545c';
  pair(s=>{
    const x=39+t*s*13;
    if(!long)oval(flint,-46+14*s*t,36,21,12);
    cord(jade,22,-11,32,0,65,x,60);
    l(chalk,8,x-14,49,x-13,71);oval(pool,x,60,11,13);
  });
  if(drum){
    b(wool,34,0,-29,-61,-78,-40,-82,0,-78,40,-29,61);
    pair(()=>{hook(jade,14,8,25,-41,45,-72,18);l(chalk,4,-50,18,-61,27,-49,32)});
    at(44,-65,-.38-.34*t,()=>{
      cord(copper,7,-37,0,49,0);oval(chalk,50,0,14,11);
    });
    at(34,69,.12*t,()=>{
      oval(copper,-16,0,37);oval('#704436',0,0,39);oval(chalk,2,0,32);
      ring(silt,5,1,0,22);e('#976449',2,0,10+3*t);
      for(let i=0;i<10;i++)at(0,0,.628*i,()=>fleck(gold,35,0,3));
    });
  }else{
    for(let j=-2;j<=2;j++)hook(j%2?jade:wool,32,5,j*18,-57,23*j,-120+11*j*j,25*j+10*t);
    pair(()=>l(chalk,4,6,38,-31,31,-59,40,-86,30+t*8));
    at(39+13*t,60,-.08+.16*t,()=>{
      cord(flint,9,-139,0,64,0);pair(()=>hook(chalk,8,47,0,61,35,89,11));
      oval(aqua,72,0,13,11);halo('#98feda',74,0,29);steam(d,63,2,.55);
    });
    steam(d,41-13*t,-62,.95);
  }
  pair(()=>{b(pool,-29,9,-43,38,-16,58,17,42,26,20);l(chalk,5,-31,32,-17,49,7,40)});
  at(13,0,t*.15,()=>crest(d,true));
}
function walkers(d:Brush,n:number,long=false){
  const {t,bone,at,pair,e,oval,ring,p,l,cord,hook}=d;
  const hop=n===2,stilt=!n;
  pair(s=>{
    if(!long){
      const x=stilt?-125+23*t*s:hop?-75-16*t:-69+22*t*s,y=stilt?91:hop?64:45;
      const knee=stilt?-38:hop?-15:-42;
      cord(jade,hop?25:15,-14,11,knee,y);
      cord(stilt?pool:jade,stilt?10:17,knee,y,x,y-11);
      oval(chalk,knee,y,10,9);
      if(stilt)l(chalk,6,knee-47,y,knee-45,y-16);
      if(hop){
        oval(slate,x,y-11,15,16);e(aqua,x-3,y-11,8);
        steam(d,x-6,y-11,.64+.11*t);
      }else{
        for(let j=-1;j<=1;j++)hook(pool,6,x,y-11,x+3,y+9*j,x+24,y+16*j);
      }
    }
    cord(pool,12,15,25,14,48,50+16*s*t,58);
    for(let j=-1;j<=1;j++)hook(chalk,6,46+16*s*t,58+j*6,65+16*s*t,60+j*9,69+16*s*t,53+j*8);
  });
  oval(jade,-10,0,stilt?47:41,hop?44:30);
  pair(()=>{for(let j=0;j<3;j++)hook('#84b7a0',13,17-j*14,11,0-j*15,39,-12-j*16,38)});
  if(hop){
    oval('#345663',-33,0,20,30);ring(chalk,5,-39,0,11,20);e(aqua,-42,0,6,12);
  }else at(52+16*t,58,.17*t-.07,()=>{
    cord(silt,7,-136,0,73,0);
    if(stilt){
      pair(()=>hook(bone,7,43,0,52,28,93,15));
      p(chalk,51,0,83,-8,123,0,83,8);
    }else{
      p('#dfd6b7',12,0,43,-15,74,-9,117,0,74,9,43,15);
      l(white,4,28,0,63,-6,109,0);
    }
  });
  if(n===1){
    pair(()=>{oval(silt,-29,17,42,15);l(flint,6,-52,5,-52,30);l(flint,6,-14,6,-14,29)});
    oval(slate,-22,0,27,12);l(pool,3,-41,0,-3,0);
  }
  at(28+5*t,0,.16*t,()=>crest(d,false),hop?.85:1);
}

function sinter(d:Brush,n:number,tidal=false){
  const {t,at,pair,oval,ring,p,b,l,cord,hook,fleck,gem}=d;
  const big=n===2,clock=n===1,col=clock?'#b37846':big?'#acaba0':silt;
  pair(s=>{
    for(let j=0;j<4;j++){
      const x=-55+j*24,k=x*1.48+7*t*s,y=big?78:60;
      cord(col,big?12:7,x,21,k,y);
      hook(chalk,big?11:7,k,y,k-9,y+19,k-31+t*s*14,y+23-5*j);
    }
    const large=clock&&s>0,y=large?83:big?80:64,x=big?48:43;
    cord(col,big?23:16,11,34,19,y,x,y);
    claw(d,x,y,-.32+(large?.57:.17)*s*t,large?1.35:big?1.09:clock?.58:.86,big?'#ced7cf':chalk,true);
    if(big)gem('#84c2bb',50,y,13,.7);
  });
  b(col,-79,0,-64,-44,-12,-63,51,-38,63,0,51,38,-12,63,-64,44);
  pair(()=>{
    cord(col,9,38,11,68,24);fleck(ink,68,24,9);
    for(let j=0;j<3;j++){
      const x=20-27*j;
      p(chalk,x+15,12,x+9,42,x-22,56,x-9,20);
      if(big)gem(j%2?'#aad9dd':'#7bbeb9',x-10,39,23,-.83);
    }
  });
  if(tidal){
    // Each moult leaves another russet crescent. The two unequal claws
    // tick in opposition. No instrument is mounted on the animal.
    b('#c1814b',-82,0,-59,-49,8,-48,47,-23,36,0,47,23,8,48,-59,49);
    pair(()=>{
      hook('#eec784',14,-57,11,-20,58,38,24);
      hook(copper,11,-44,6,-15,38,28,15);
      for(let j=0;j<3;j++)fleck(chalk,15-j*18,26-j*2,4-j*.6);
      hook(flint,5,45,9,69,0,88,16+t*4);
    });
    b('#794332',-72,0,-16,-14,45,0,-16,14);
    hook('#efc779',8,-54,0,-10,-1,31,0);
  }else if(clock){
    oval(chalk,-11,0,43);ring(copper,4,-11,0,34);
    for(let j=0;j<8;j++)at(-11,0,.785*j,()=>l(flint,3,27,0,34,0));
    at(-11,0,t*.7,()=>hook(flint,8,0,0,15,-3,29,0));fleck(copper,-11,0,7);
  }else if(big){
    for(let j=0;j<3;j++)gem(['#6e9da4','#8ccbc3','#b5daca'][j],-45+31*j,0,39,.16*t);
  }else{
    oval('#f1e7c9',-17,0,49,37);ring('#b39870',6,-17,0,38,28);
    oval(slate,-42,0,16,21);steam(d,-45,0,.94);
  }
}
function hopper(d:Brush,i=0){
  const {t,dark,at,pair,oval,b,hook,fleck}=d;
  at(0,0,.19*t*(i%2?1:-1),()=>{
    pair(()=>{hook('#95a766',15,4,18,-37,41,-13,62);oval('#d1c56d',20,19,12,13)});
    b('#9b9c48',-47,0,-26,-27,19,-24,39,0,19,24,-26,27);
    pair(()=>fleck(dark,24,16,7));hook('#bfba67',10,-5,0,-18,6,-37,0);
  });
}
function haze(d:Brush,beast:boolean){
  const {t,at,pair,e,ring,l,hook,fleck,halo}=d;
  const col=beast?'#a1c5c6':'#d9e4df';
  if(beast){
    pair(s=>{hook('#8caeb8',13,-13,23,40,101,124+21*t,32+22*t*s);steam(d,15,17,1+.2*t*s)});
    for(let i=-2;i<=2;i++)hook(i%2?pool:col,22,16,i*12,-67,i*32,-132+12*i*i,23*i+31*t);
  }else{
    steam(d,-17,0,.94);ring('#8dbecc',4,0,0,78,32,.66+.22*t,2,6);
  }
  at(beast?24:0,0,0,()=>{
    for(let j=0;j<7;j++)at(0,0,j*.9+.38*t,()=>e(col,21,0,24+6*t,22));
    halo(white,0,0,61);
    if(beast)pair(()=>{l(slate,9,3,19,21,8);fleck(aqua,13,13,5)});
    else{e(white,4,0,26);ring(aqua,4,0,0,78,32,.66+.22*t,0,2.1)}
  });
}

function plateBack(d:Brush,wallow:boolean){
  const {t,bone,gold,at,pair,shade,e,oval,p,b,l,hook,fleck}=d;
  const col=wallow?'#77815e':'#af8553',upper=wallow?'#a7af83':'#d9b775';
  feet(d,col,58,wallow?67:53,wallow?24:19,17,true);
  if(!wallow)hook(col,27,-35,0,-117,14,-144,26+43*t);
  oval(col,-18,0,78,wallow?68:51);
  for(let i=0;i<4;i++){
    const x=-67+i*26,y=wallow?59:44;
    p(upper,x-23,0,x-5,-y*.83,x+16,-y,x+5,0,x+16,y,x-5,y*.83);
    l(col,4,x+7,-y*.78,x-3,0,x+7,y*.78);
    if(wallow)hook('#c4c49a',13,x-5,0,x,7,x+22,0);
    else fleck('#eb944b',x-5,0,6);
  }
  at(46+(wallow?17:9)*t,0,.11*t,()=>{
    pair(()=>{if(wallow){oval(col,10,31,21,13,.5);hook(bone,13,39,16,85,61,94,13)}});
    b(col,-16,0,-3,-36,41,-31,71,0,41,31,-3,36);
    pair(()=>{l(shade(col),9,11,23,30,14);fleck(gold,24,18,5)});
    if(wallow){oval(upper,51,0,19,24);pair(()=>e(ink,59,11,5,4))}
    else{pair(()=>e(ink,53,7,3));hook(upper,11,4,0,14,-4,36,0)}
  });
}
function poolNewt(d:Brush){
  const {t,gold,at,pair,e,oval,hook,fleck}=d;
  const col='#ecae55';
  feet(d,'#bd742d',36,41,10,16);
  at(-29,0,.63*t,()=>hook(col,35,5,0,-69,0,-115,29));
  oval(col,0,0,56,28);
  pair(()=>{for(let i=0;i<4;i++)e('#80452c',-33+i*16,i%2?9:16,5)});
  oval('#efbf70',54,0,28,28);pair(()=>{oval(gold,69,19,10);fleck(ink,72,20,6)});
}
study('vent_shaman','Upright','vent shaman','fuming fork and chalk-edged hood',23,d=>keepers(d,false));
study('stilt_strider','Upright','wading sentry','stilt joints and three tines',31,d=>walkers(d,0));
study('kettleback','Arthropod','travertine crab','open steam reservoir',25,d=>sinter(d,0));
study('mudpot_skipper','Coiled','skipper file','separate hopping mud fish',6,d=>hopper(d),(d,i)=>hopper(d,i));
study('steam_wisp','Spirit','steam wisp','rising curl and thin orbit',9,d=>haze(d,false));
study('tempo_drummer','Upright','tempo keeper','hide drum and lifted beater',22,d=>keepers(d,true));
study('clock_crab','Arthropod','clockcrab','dial shell and snapping claw',14,d=>sinter(d,1));
study('scald_basker','Beast','sunning lizard','copper lozenges and heavy tail',30,d=>plateBack(d,false));
study('pool_newt','Beast','rim newt','ember freckles and limber tail',10,poolNewt);
study('scald_wallower','Beast','sulphur tank','moss plates and reaching tusks',40,d=>plateBack(d,true));
study('scald_lancer','Upright','sinter lancer','double pressure pack',24,d=>walkers(d,1));
study('vaporling','Spirit','bank lurker','streaming body and lash arms',17,d=>haze(d,true));
study('spout_hopper','Upright','spout hopper','twin steaming heels',17,d=>walkers(d,2));
study('terrace_warden','Arthropod','terrace warden','sinter chevrons and gem claws',32,d=>sinter(d,2));
refine('vent_shaman','Upright','vent shaman','chalk cuffs and fuming fork',27,d=>{
  stilts(d,137,100,17);keepers(d,false,true);
});
refine('tempo_drummer','Upright','tempo keeper','high knees and hide drum',26,d=>{
  stilts(d,119,99,23);keepers(d,true,true);
});
refine('scald_lancer','Upright','sinter lancer','long stride and twin pressure tanks',29,d=>{
  stilts(d,143,91,25);walkers(d,1,true);
});
refine('clock_crab','Arthropod','clockcrab','russet growth crescents and ticking claws',14,d=>sinter(d,1,true));
