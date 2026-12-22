import {cycleProgress,footfall,springLegs,pulseAt,swayAt} from './livingMotion';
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
// A fresh plume grows from the vent and thins out past the nozzle.
function plume(d:Brush,x:number,y:number,angle:number,phase:number,scale:number){
  d.at(x,y,angle,()=>{
    const alpha=d.c.globalAlpha;
    for(let i=0;i<7;i++){
      const u=cycleProgress(phase,.25*i);
      const px=-85*u,py=13*u*Math.sin(9*u+i*.73);
      d.c.globalAlpha=alpha*4*u*(1-u)**2;
      d.halo(aqua,px,py,13+21*u);
      d.e(i%2?pool:white,px,py,4+11*u,3+10*u);
    }
  },scale);
}
// Bent, wading hind limbs. Different loads change the width and stride.
function stilts(d:Brush,length:number,width:number,stride:number){
  const {pair,t,cord,oval,l,hook}=d;
  pair(s=>{
    if(d.stride!==undefined||d.phase!==undefined){
      const foot=d.stride===undefined?undefined:footfall(d.stride,s,0);
      const lift=foot?foot.lift**2:0,reach=(foot?.reach??0)*stride*1.55;
      const x=-length+reach,y=width-25*lift;
      const knee=-40+.4*reach+16*lift+4*swayAt(d.phase,.34*s);
      const cuff=knee+.6*(x-knee);
      cord(jade,15,-14,11,knee,y);
      cord(pool,10,knee,y,x,y-11);
      oval(chalk,knee,y,10,9);l(chalk,6,cuff,y+1,cuff+2,y-16);
      d.at(x,y-11,.46*lift,()=>{
        for(let j=-1;j<=1;j++)hook(pool,6,0,0,3,11+9*j,24,11+16*j);
      });
      return;
    }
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
  const beat=d.stride??d.phase;
  const strike=beat===undefined||!drum?undefined:2*beat-(d.stride===undefined?4.4:0);
  const hit=pulseAt(strike,0,10);
  const wrist=(s:number)=>drum&&beat!==undefined?57+5*swayAt(beat,s)+4*hit:39+t*s*13;
  const span=drum&&beat!==undefined?45:60;
  pair(s=>{
    const x=wrist(s);
    if(!long)oval(flint,-46+14*s*t,36,21,12);
    cord(jade,22,-11,32,0,65,x,span);
    l(chalk,8,x-14,span-11,x-13,span+11);oval(pool,x,span,11,13);
  });
  if(drum){
    b(wool,34,0,-29,-61,-78,-40,-82,0,-78,40,-29,61);
    pair(()=>{hook(jade,14,8,25,-41,45,-72,18);l(chalk,4,-50,18,-61,27,-49,32)});
    if(beat===undefined)at(44,-65,-.38-.34*t,()=>{
      cord(copper,7,-37,0,49,0);oval(chalk,50,0,14,11);
    });
    const dx=beat===undefined?34:wrist(1)+17,dy=beat===undefined?69:span-4;
    at(dx,dy,.12*t,()=>{
      oval(copper,-16,0,37);oval('#704436',0,0,39);oval(chalk,2,0,32);
      ring(silt,5,1,0,22);e('#976449',2,0,10+3*t);
      for(let i=0;i<10;i++)at(0,0,.628*i,()=>fleck(gold,35,0,3));
      if(strike!==undefined){
        const u=cycleProgress(strike);
        d.c.globalAlpha*=Math.sin(Math.PI*u)**2*(1-u);
        ring(white,3,2,0,10+23*u);
      }
    });
    // Solve the beater angle from the two grips so both downbeats land
    // in the centre of the skin, even when the shoulders trade places.
    if(beat!==undefined){
      const x=wrist(-1),ax=dx+2-x,ay=dy+span;
      const swing=(.83+.13*swayAt(strike,.21))*(1-hit);
      at(x,-span,Math.atan2(ay,ax)-swing,()=>{
        const reach=Math.hypot(ax,ay);
        cord(copper,7,-23,0,reach,0);oval(chalk,reach,0,14,11-2*hit);
        oval(pool,0,0,10,11);
      });
    }
  }else{
    for(let j=-2;j<=2;j++)hook(j%2?jade:wool,32,5,j*18,-57,23*j,-120+11*j*j,25*j+10*t);
    pair(()=>l(chalk,4,6,38,-31,31,-59,40,-86,30+t*8));
    at(39+13*t,60,-.08+.16*t,()=>{
      cord(flint,9,-139,0,64,0);pair(()=>hook(chalk,8,47,0,61,35,89,11));
      oval(aqua,72,0,13,11);halo('#98feda',74,0,29+13*pulseAt(beat,1.4));
      if(beat===undefined)steam(d,63,2,.55);
      else plume(d,72,0,-.24,beat-.65,.93);
    });
    if(beat===undefined)steam(d,41-13*t,-62,.95);
    else plume(d,wrist(-1),-60,.28,beat-3.45,1.3);
  }
  pair(()=>{b(pool,-29,9,-43,38,-16,58,17,42,26,20);l(chalk,5,-31,32,-17,49,7,40)});
  at(13,0,t*.15,()=>crest(d,true));
}
function walkers(d:Brush,n:number,long=false){
  const {t,bone,at,pair,e,oval,ring,p,l,cord,hook}=d;
  const hop=n===2,stilt=!n;
  const beat=stilt||hop||long?d.stride??d.phase:undefined;
  const spring=hop&&d.stride!==undefined?springLegs(d.stride):undefined;
  const grip=(s:number)=>beat===undefined?16*s*t:hop
    ?13*(spring?.tuck??0)-12*(spring?.load??0)+4*swayAt(d.phase,s)
    :s*(15*swayAt(d.stride,1.32)+5*swayAt(d.phase,.9));
  pair(s=>{
    if(!long){
      const step=stilt&&d.stride!==undefined?footfall(d.stride,s,0):undefined;
      const lift=step?step.lift**2:0;
      const reach=step?38*step.reach:beat===undefined?23*t*s:0;
      const kick=spring?25*spring.kick-18*spring.load:beat===undefined?16*t:0;
      const x=stilt?-125+reach:hop?-75-kick:-69+22*t*s;
      const y=stilt?91-24*lift:hop?64-19*(spring?.tuck??0)+9*(spring?.load??0):45;
      const knee=stilt?-38+(step?reach*.42+13*lift:0):hop?-15-.29*(spring?kick:0):-42;
      cord(jade,hop?25:15,-14,11,knee,y);
      cord(stilt?pool:jade,stilt?10:17,knee,y,x,y-11);
      oval(chalk,knee,y,10,9);
      if(stilt){
        const cuff=beat===undefined?knee-47:knee+.54*(x-knee);
        l(chalk,6,cuff,y,cuff+2,y-16);
      }
      if(hop){
        oval(slate,x,y-11,15,16);e(aqua,x-3,y-11,8);
        if(beat===undefined)steam(d,x-6,y-11,.64+.11*t);
        else {
          // Pressure peaks just after takeoff. Fade the jets as the heels tuck.
          const release=spring?.22:2.5+s*.28;
          const vent=pulseAt(beat,release,6);
          const scale=spring?1:.62;
          at(x-6,y-11,0,()=>{
            const opacity=d.c.globalAlpha;
            d.c.globalAlpha=opacity*(.17+.72*vent);
            steam(d,0,0,.21+.7*vent);
            for(let j=0;j<6;j++){
              const u=j/5;
              d.c.globalAlpha=opacity*(1-.54*u)*pulseAt(beat,release+.91*u,6);
              d.halo(white,-5-72*u,9*u*swayAt(beat,s+u),10+13*u);
            }
          },scale);
        }
      }else{
        for(let j=-1;j<=1;j++)hook(pool,6,x,y-11,x+3,y+9*j,x+24,y+16*j);
      }
    }
    const hand=grip(s);
    cord(pool,12,15,25,14,48,50+hand,58);
    for(let j=-1;j<=1;j++)hook(chalk,6,46+hand,58+j*6,65+hand,60+j*9,69+hand,53+j*8);
  });
  oval(jade,-10,0,stilt?47:41,hop?44:30);
  pair(()=>{for(let j=0;j<3;j++)hook('#84b7a0',13,17-j*14,11,0-j*15,39,-12-j*16,38)});
  if(hop){
    const charge=pulseAt(d.phase,1.85,4)+(spring?.load??0);
    oval('#345663',-33,0,20,30);ring(chalk,5,-39,0,11+3*charge,20+4*charge);e(aqua,-42,0,6+4*charge,12+6*charge);
  }else at(52+grip(1),58,(long&&beat!==undefined?.055:.17)*t-.07,()=>{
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
    pair(s=>{
      if(beat!==undefined)plume(d,-70,17,.21,beat-(s>0?0:Math.PI),.95);
      oval(silt,-29,17,42,15);l(flint,6,-52,5,-52,30);l(flint,6,-14,6,-14,29);
    });
    oval(slate,-22,0,27,12);l(pool,3,-41,0,-3,0);
  }
  at(28+5*t+6*(spring?.tuck??0),0,.16*t+.11*swayAt(beat,1.4),()=>crest(d,false),hop?.85:1);
}

function sinter(d:Brush,n:number,tidal=false){
  const {t,at,pair,oval,ring,p,b,l,cord,hook,fleck,gem}=d;
  const big=n===2,clock=n===1,col=clock?'#b37846':big?'#acaba0':silt;
  const phase=d.phase??d.stride;
  pair(s=>{
    for(let j=0;j<4;j++){
      const step=d.stride!==undefined?footfall(d.stride,s,j,.42):undefined;
      const lift=step?14*step.lift:0,reach=step?step.reach*(big?23:19):0;
      const rest=phase===undefined?t*s:0;
      const x=-55+j*24,k=x*1.48+7*rest+.47*reach,y=(big?78:60)-.38*lift;
      cord(col,big?12:7,x,21,k,y);
      hook(chalk,big?11:7,k,y,k-9,y+19-lift*.62,k-31+14*rest+.53*reach+(step?8-3*j:0),y+23-5*j-lift*.62);
    }
    const large=clock&&s>0;
    const tick=clock&&phase!==undefined?Math.tanh(3*swayAt(phase*(d.stride===undefined?3:1))):t;
    const brace=big?pulseAt(phase,3.75,4):0;
    const y=large?83:big?80-13*brace:64,x=big?48+19*brace:43;
    cord(col,big?23:16,11,34,19,y,x,y);
    const turn=(large?.57:.17)*s*tick-.27*brace;
    claw(d,x,y,-.32+turn,large?1.35:big?1.09:clock?.58:.86,big?'#ced7cf':chalk,true);
    if(big){
      gem('#84c2bb',x+2,y,13,.7-.27*brace);
      if(brace>.01)d.halo('#aefbee',x+2,y,24*brace);
    }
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
    for(let j=0;j<3;j++){
      const charge=pulseAt(phase,1.1+j*.78,7);
      const x=-45+31*j;
      gem(['#6e9da4','#8ccbc3','#b5daca'][j],x,0,39+6*charge,.16*t);
      if(charge>.01)d.halo('#b5fffa',x,0,38*charge);
    }
  }else{
    oval('#f1e7c9',-17,0,49,37);ring('#b39870',6,-17,0,38,28);
    const pressure=pulseAt(phase,1.6,6);
    oval(slate,-42,0,16+6*pressure,21+4*pressure);
    if(phase===undefined)steam(d,-45,0,.94);
    else{
      d.c.save();d.c.globalAlpha*=.36+.64*pressure;
      steam(d,-45,0,.42+.52*pressure);d.c.restore();
      for(let j=0;j<3;j++){
        const u=cycleProgress(phase,1.51+j*.38);
        if(u>.52)continue;
        d.c.save();d.c.globalAlpha*=Math.sin(u*Math.PI/.52)**2;
        const x=-56-147*u,y=(j-1)*(10+39*u)+16*Math.sin(phase-j);
        d.e('#b9e2df',x,y,6+20*u,5+15*u);
        d.e(white,x-3,y-3,3+11*u,3+6*u);d.c.restore();
      }
    }
  }
}
function hopper(d:Brush,i=0){
  const {t,dark,at,pair,oval,b,hook,fleck}=d;
  // Each member of the file leaps after its neighbour. Land on the
  // unmodified trail and fold the fins back through the airborne phase.
  const leap=pulseAt(d.stride,i*1.54,3),breath=swayAt(d.phase,i*1.83);
  const turn=d.stride===undefined?t:swayAt(d.stride,i*1.54);
  at(0,-39*leap,.19*turn*(i%2?1:-1),()=>{
    pair(()=>{hook('#95a766',15,4,18,-37,41+9*breath,-13-32*leap,62-24*leap+9*breath);oval('#d1c56d',20,19,12,13)});
    b('#9b9c48',-47,0,-26,-27,19,-24,39,0,19,24,-26,27);
    pair(()=>fleck(dark,24,16,7));hook('#bfba67',10,-5,0,-18,6,-37,14*breath);
  },1+.17*leap,1-.13*leap+.055*breath);
}
function haze(d:Brush,beast:boolean){
  const {t,at,pair,e,ring,l,hook,fleck,halo}=d;
  const col=beast?'#a1c5c6':'#d9e4df';
  if(beast){
    pair(s=>{
      const cast=pulseAt(d.phase,s>0?.3:3.4,4);
      hook('#8caeb8',13,-13,23,40,101-49*cast,124+21*t+23*cast,32+22*t*s-23*cast);
      steam(d,15,17,1+.2*t*s+.25*cast);
    });
    for(let i=-2;i<=2;i++){
      const wave=d.phase===undefined?undefined:2*d.phase-.41*i;
      hook(i%2?pool:col,22,16,i*12,-67,i*32+21*swayAt(wave),
        -132+12*i*i+12*swayAt(wave,1),23*i+31*t+26*swayAt(wave,1.8));
    }
  }else{
    steam(d,-17,0,.94);
    if(d.phase!==undefined)for(let i=0;i<2;i++){
      const u=cycleProgress(d.phase,i*Math.PI);
      d.c.save();
      d.c.globalAlpha*=.84*Math.sin(Math.PI*u);
      at(-28-89*u,23*swayAt(d.phase,i*Math.PI+.5),-6*u,()=>{
        ring(col,8-5*u,0,0,12+20*u,11+14*u,0,0,5.2);
        e(white,0,0,6+10*u);
      });
      d.c.restore();
    }
    ring('#8dbecc',4,0,0,78,32,.66+.22*t,2,6);
  }
  at(beast?24:0,0,0,()=>{
    for(let j=0;j<7;j++)at(0,0,j*.9+.38*t,()=>{
      const swell=swayAt(d.phase,j*.9);
      e(col,21+5*swell,0,24+6*t,22+4*swell);
    });
    halo(white,0,0,61);
    if(beast)pair(()=>{l(slate,9,3,19,21,8);fleck(aqua,13,13,5)});
    else{e(white,4,0,26);ring(aqua,4,0,0,78,32,.66+.22*t,0,2.1)}
  });
}

function plateBack(d:Brush,wallow:boolean){
  const {t,bone,gold,at,pair,shade,e,oval,p,b,l,hook,fleck}=d;
  const col=wallow?'#77815e':'#af8553',upper=wallow?'#a7af83':'#d9b775';
  feet(d,col,58,wallow?67:53,wallow?24:19,17,true);
  const heave=pulseAt(d.phase,1.7,3);
  if(!wallow)hook(col,27,-35,0,-117,14,-144,26+43*t+23*swayAt(d.stride,.93));
  oval(col,-18,0,78,wallow?68:51);
  for(let i=0;i<4;i++){
    const x=-67+i*26,y=(wallow?59:44)+6*pulseAt(d.phase,2+i*.48,4);
    p(upper,x-23,0,x-5,-y*.83,x+16,-y,x+5,0,x+16,y,x-5,y*.83);
    l(col,4,x+7,-y*.78,x-3,0,x+7,y*.78);
    if(wallow)hook('#c4c49a',13,x-5,0,x,7,x+22,0);
    else fleck('#eb944b',x-5,0,6+4*pulseAt(d.phase,1+.63*i,5));
  }
  at(46+(wallow?17:9)*t-7*heave,0,.11*t,()=>{
    pair(()=>{if(wallow){oval(col,10,31,21,13,.5);hook(bone,13,39,16,85,61+10*heave,94,13+11*heave)}});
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
  at(-29,0,.63*t,()=>hook(col,35,5,0,-69,0,-115,29+26*swayAt(d.phase??d.stride,.91)));
  oval(col,0,0,56,28);
  pair(()=>{for(let i=0;i<4;i++)e('#80452c',-33+i*16,i%2?9:16,5+3*pulseAt(d.phase,.68*i,6))});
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
