import {study as plate} from './pageForty';
import type {Brush} from './portraitInk';
import {wingBeat} from './wingMotion';
import {footfall,grubRing,pulseAt,swayAt} from './livingMotion';
import {soundWaves} from './soundWaves';

const pearl='#ebffff',sea='#66bbaf',jade='#376e72',plum='#51394f';
function glimmer(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,e,oval,b,l,cord,hook,fleck,halo}=d;
  if(n===0){
    const veil=wingBeat(d.phase,3,.77);
    pair(s=>{
      for(let i=0;i<2;i++)at(17,10,.12*t*s-i*.44+.31*(i?veil.tip:veil.sweep),()=>{
        b(i?'#835884':'#ad89ba',7,-3,-39,63,-84,42,-120,57,-78,19,-39,26);
        hook('#f1d2ec',5,-5,13,-37,45,-95,40);
      },1-.14*veil.fold,1-.35*veil.fold);
      const tip=47+t*18+12*swayAt(d.phase,1.4*s);
      cord('#ddbfdc',3,26,8,67,65,88,tip);
      fleck(pearl,88,tip,5+4*pulseAt(d.phase,3+s));
    });
    halo('#e9a6ff',18,0,74+26*pulseAt(d.phase,3));
    b('#e6bfec',-69,12,-17,-14,7,-37,53,-26,64,13,25,34,0,19);
    hook('#fff6fd',27,30,0,-9,-6,-30,9);e(pearl,31,0,14);
  }else if(n===1){
    // Silk, stripes and light share the contracting segments' coordinates.
    const phase=d.phase??d.stride;
    const tail=grubRing(d.phase,d.stride,5).shift;
    const tug=swayAt(phase,1.3);
    l('#f5eeaf',3,-51+tail,0,-112+tail,-10,-119+tail,27+t*11+13*tug);
    for(let i=0;i<6;i++){
      const {shift,swell}=grubRing(d.phase,d.stride,5-i);
      const x=i*24-65+shift,y=phase===undefined?Math.sin(i*.9+t)*8:Math.sin(i*.9)*6;
      at(x,y,.14*Math.cos(i+(phase===undefined?t:0)),()=>{
        pair(()=>hook('#bace7c',9,-6,19,-13,49,-25-shift,46+(phase===undefined?t*6:0)));
        oval(i?'#83a558':'#e6ff89',0,0,22,27+9*Math.sin(.65*i));
        l('#c6d980',5,8,-20,16,-2,8,19);
      },1-.44*swell,1+swell);
    }
    const flash=pulseAt(phase,2.84,5)+.6*pulseAt(phase,3.91,9);
    halo('#cfff65',-65+tail,phase===undefined?8*t:0,52+39*flash);
    oval('#596638',68,0,23,22);
    pair(()=>{hook(bone,7,81,10,103,24,112,14+t*7);fleck(glow,71,15,5)});
  }else if(n===2){
    const beat=wingBeat(d.phase,12,.28);
    pair(s=>{
      for(let i=0;i<3;i++)cord('#675e3e',5,21-i*14,11,44-i*32,41,48-i*38+s*t*9,56-i*5);
      at(14,16,.29*t+.42*beat.sweep,()=>{
        b('#bdc980',5,1,-15,55,-74,93,-60,41,-78,25,-28,11);
        l('#f2edbb',3,-4,9,-29,37,-61,73);l('#8b944e',3,-29,36,-54,31);
      },1-.25*beat.fold,1-.51*beat.fold);
      hook('#cac47c',8,55,12,80,58,106,27+t*13);
      for(let j=0;j<3;j++)hook('#fff3a7',4,66+j*7,26+j*3,65+j*9,45,55+j*12,50+t*5);
    });
    oval('#7c8241',-27,0,63,32);
    for(let j=0;j<3;j++){
      const x=-65+j*21;
      const glowBeat=pulseAt(d.phase,.8+j*.94,8);
      oval('#f5ef97',x,0,13,22+j*2+4*glowBeat);
      halo('#fcff94',x,0,34+Math.cos(t*3-j*2)*9+36*glowBeat);
      if(glowBeat>.01)fleck('#ffffdc',x,0,12*glowBeat);
    }
    oval('#646e39',21,0,22,25);oval('#a9b955',48,0,21);
    pair(()=>fleck(dark,53,14,8));
  }else{
    // A stolen signal dangles just beyond the reach of the folded forelimbs.
    const phase=d.phase??d.stride;
    const flash=pulseAt(phase,1.25,9)+.7*pulseAt(phase,2.55,11);
    const snap=pulseAt(phase,3.47,8);
    pair(s=>{
      for(let i=0;i<3;i++){
        const x=8-i*24;
        const step=d.stride===undefined?undefined:footfall(d.stride,s,i,.21);
        const reach=step?25*step.reach:t*12*s,lift=step?step.lift*16:0;
        const knee=x-12+(step?reach*.5:0);
        cord('#44334b',11,x,10,x-6,50,knee,77-i*8);
        hook('#68485d',14,knee,77-i*8,x-26,87-i*9-lift,x-48+reach,108-i*14-lift);
      }
      const y=61+s*t*9-16*snap;
      cord(plum,15,15,19,43,73,84+10*snap,y);
      hook('#be9383',14,82+10*snap,y+1,110+7*snap,51-17*snap,107,24-21*snap);
    });
    b('#38283f',-100,0,-20,-57,44,-29,60,0,44,29,-20,57);
    for(let i=0;i<3;i++)hook('#75516a',22,18-i*26,0,-1-i*25,-18,-42-i*25,0);
    pair(()=>{fleck(gold,25,21,6);fleck(gold,13,27,4);hook(bone,10,43,18,75,19,72,1)});
    const x=82+10*flash-17*snap,y=9*t+12*swayAt(phase,.8);
    cord('#8e8067',5,7,0,56,-8,x,y);
    halo('#fff581',x,y,57+39*flash);oval('#f8ea7c',x,y,21+4*flash);e('#fffed1',x+2,y,14+6*flash);
  }
}
function mere(d:Brush,n:number){
  const {t,gold,at,pair,e,oval,ring,b,l,hook,fleck,gem,halo}=d;
  const lord=n===2, x=lord?50:22;
  const tide=wingBeat(d.phase,lord?2:3,lord?.35:.68);
  pair(s=>{
    for(let j=0;j<=n;j++)at(x-23,0,j*-.5+.1*t*s+.18*swayAt(d.phase,.8*j),()=>{
      const wave=swayAt(d.phase,1.24+j*.71);
      hook(j%2?sea:jade,19+j*4,-7,9,-49,18+11*wave,-98-j*11,31+t*19+20*s*wave);
    });
    if(n)at(4,21,.22*t+.3*tide.sweep,()=>{
      b(lord?'#559f98':'#4b917e',17,-16,8,39,-45,51,-79,91,-65,32,-18,0);
      hook('#abe4ca',6,1,3,-19,35,-66,66);
      if(lord)for(let i=0;i<3;i++)hook('#a6dbc9',9,6-i*18,13+i*11,-12-i*21,60,-34-i*22+8*tide.tip,67+i*5);
    },1-.11*tide.fold,1-.36*tide.fold);
    if(n===1){
      const tip=41+s*t*12+16*tide.tip;
      l('#afe4cb',3,21,7,62,47,84,tip);fleck(pearl,84,tip,5+3*pulseAt(d.phase,2+s));
    }
  });
  if(lord){
    oval('#38757d',-7,0,83,44);
    for(let i=0;i<4;i++){
      const wake=pulseAt(d.phase,1.45+i*.86,7);
      gem(sea,18-i*21,0,18+6*wake);
      if(wake>.01){halo('#76fff4',18-i*21,0,35*wake);fleck(pearl,18-i*21,0,9*wake)}
    }
  }
  const tilt=(lord?1.12:n?.25:-.36)+(lord?.24:n?.37:.62)*swayAt(d.phase,.96);
  ring('#89d5c4',4,x-10,0,77,24,tilt,3.14,6.29);
  halo('#adffe6',x,0,79+t*7);
  oval('#8bd8ca',x,0,lord?41:35);e(pearl,x+5,-3,24);
  ring('#cefff5',4,x-10,0,77,24,tilt,0,3.15);
  at(x-10,0,tilt,()=>{
    for(const i of [-1,1]){
      const a=d.phase===undefined?i*1.28+t*.5:i*1.28+d.phase*(lord?-1:1);
      if(lord)gem(gold,77*Math.cos(a),24*Math.sin(a),12,a);
      else fleck(pearl,77*Math.cos(a),24*Math.sin(a),5);
    }
  });
}
function frog(d:Brush,moon:boolean){
  const {t,dark,gold,pair,shade,e,oval,ring,b,l,cord,hook,fleck,halo}=d;
  const skin=moon?'#4c9c86':'#759940',lime=moon?'#a2ebca':'#c9d566';
  const kick=pulseAt(d.stride,.87,2),land=pulseAt(d.stride,2.6,4);
  const throat=pulseAt(d.phase,2,3);
  pair(s=>{
    const x=(moon?-101:-80)-12*t-23*kick, y=(moon?66:54)+10*t-20*kick;
    const toe=-26-101*kick,web=80-39*kick,reach=t*s*9+21*land;
    cord(skin,15,-45,26,x,y,toe,web);
    oval(skin,-42-18*kick,42,52,22,-.67-.11*t+.49*kick);
    hook(lime,9,-78,70,-49,29,-19,32);
    cord(skin,11,14,19,14,57,61+reach,69);
    for(const j of [-1,0,1]){
      const X=78+reach-j*8,Y=69+14*j;
      l(lime,5,55+reach,66,X,Y);fleck(lime,X,Y,5);
      l(lime,4,toe-1,web,toe+19-39*kick+j*5,web+4+9*j);
    }
  });
  oval(skin,-9,0,54,39);
  pair(()=>{hook(lime,10,21,26,-11,14,-48,27);for(let i=0;i<3;i++)e(shade(skin),-23+i*14,9+i%2*7,5-i*.8)});
  if(d.phase!==undefined)oval(lime,51,0,18+26*throat,23+10*throat);
  b(skin,8,-41,60,-48,82,0,60,48,8,41,19,0);
  pair(()=>{
    oval(skin,43,34,17,15);
    oval(dark,48,35,12);e(moon?pearl:gold,50,35,7,9);e(dark,51,35,4,7);
    e('#ffffff',54,32,3);e(shade(skin),62,10,4);
    if(moon){hook(sea,17,16,30,-2,73,-37,72+t*10+13*swayAt(d.phase,1.7));hook(lime,10,-71,66,-83,40,-107,22+t*7)}
  });
  l(lime,4,59,-27,79,0,59,27);
  if(moon){halo('#adffe6',16,0,49);fleck(pearl,16,0,13+5*throat);ring('#cefff5',3,12,0,31,11,-.31)}
}
function squirrel(d:Brush){
  const {t,dark,bone,at,pair,oval,b,l,cord,hook,fleck}=d;
  const russet='#b26035';
  const flick=pulseAt(d.phase,1.6,11)-.52*pulseAt(d.phase,2.45,14);
  const spring=swayAt(d.stride,.35),nibble=pulseAt(d.phase,4.1,5);
  at(-42,0,.19*t+.43*flick+.2*swayAt(d.stride,1.2),()=>{
    b(russet,12,21,-95,8,-102,-60,-43,-121,37,-91,11,-44,-18,-52,-28,-32);
    hook('#e49350',22,-36,-19,-102,-83,6,-86);
    hook('#f5d29c',16,-22,-73,8,-97,29,-85);
    for(let i=0;i<3;i++)hook('#a04e2e',13,-64,-12-i*14,-82,-20-i*14,-91,-39-i*14);
  });
  pair(s=>{
    oval(russet,-19-14*spring,26+6*spring,28,13,.35+.45*spring);
    const x=d.phase===undefined&&d.stride===undefined?9*s*t:17*spring+12*nibble;
    cord('#d29358',7,9,17,41+x,39-16*nibble-6*spring);
  });
  oval('#c7763d',-8,0,50,29);hook('#df985a',14,-36,0,-1,-12,14,0);
  at(4*spring-6*nibble,0,.14*swayAt(d.phase,1.1)+.06*swayAt(d.stride,1.7),()=>{
    pair(s=>{
      const ear=pulseAt(d.phase,2.7+s*.26,17);
      hook(russet,20,36,18,15,38,8-13*ear-6*spring,58-6*ear);oval('#e3a065',33,21,14,10);
    });
    oval('#ba6536',44,0,28,25);oval('#f5c78b',62,0,15,13);
    pair(()=>{fleck(dark,53,17,7);l(bone,2,65,8,86,21)});
    fleck(dark,75,0,5);
  });
}

plate('duskveil_dancer','Spirit','dusk flame','flowing double veil',15,d=>glimmer(d,0));
plate('glowworm_grub','Arthropod','glowworm','silk and lantern tail',16,d=>glimmer(d,1));
plate('lampwright','Winged','lamplighter beetle','three beat lantern',13,d=>glimmer(d,2));
plate('false_sovereign','Arthropod','signal mimic','folded hooks and false light',24,d=>glimmer(d,3));
plate('mere_wisp','Spirit','moon mote','rippling orbit',12,d=>mere(d,0));
plate('mere_dancer','Spirit','moon dancer','trailing fins and feelers',17,d=>mere(d,1));
plate('mere_leaper','Beast','moon frog','pearl and webbed knees',17,d=>frog(d,true));
plate('mere_sovereign','Aquatic','mere lord','rune current and sail fins',30,d=>mere(d,2));
plate('squirrel','Beast','red squirrel','curled brush tail',9,squirrel);
plate('reed_frog','Beast','reed frog','striped thighs and toes',9,d=>frog(d,false));

function lake(d:Brush){
  const {t,bone,at,pair,oval,b,cord,hook,fleck}=d;
  const blue='#376778',lip='#90b7ad';
  pair(s=>{
    for(let j=0;j<4;j++)at(-25+19*j,14,.32-j*.57+s*t*.09+.19*swayAt(d.phase,j*1.13+s*.3),()=>{
      const x=-97+9*j,y=56+15*t*s+16*swayAt(d.phase,1.1+j*1.13);
      cord(blue,14-j,-4,2,-41,53,x+9,y);
      hook(blue,14-j,x+11,y,x-40,y-8,x-14,y-42);
      for(let i=0;i<3;i++){
        const u=.08+.38*i;
        if(d.phase===undefined)fleck(lip,-46-i*14,41+i*4+t*6,4);
        else fleck(lip,-41+(x+50)*u,53+(y-53)*u,4);
      }
    });
  });
  oval('#325867',-6,0,79,59);
  pair(()=>{
    hook('#64959d',29,-7,41,-45,85,-76,53);
    for(let j=0;j<3;j++)fleck('#aee8ec',9-j*20,35-j*9,9-j*2);
  });
  // Split vertically like a deep sea trap. Needles mesh along the two banks.
  // Spread the tooth banks before a short, sharp interlock.
  const bite=17*pulseAt(d.phase,2.3,4)-8*pulseAt(d.phase,3.28,23);
  at(37,0,-.03*t,()=>{
    b('#172234',-34,0,-13,-62,48,-70,30,0,48,70,-13,62);
    pair(s=>{
      cord(lip,9,-24,0,-17,51,41,59);hook(lip,8,40,59,54,28,43,8+t*5+bite);
      for(let j=0;j<5;j++){
        const x=-15+j*12,y=27+j*(6+t);
        hook(bone,11,x,y,x+4,y*.56,x+8+s*3,4+j%2*12+bite);
      }
      hook('#6ab8bd',9,-18,9,-7,50,32,48);
    });
  });
}
function wraith(d:Brush){
  const {t,at,pair,e,oval,p,cord,hook,halo}=d;
  const wood='#775235',leaf='#939449';
  const {phase}=d;
  const grasp=pulseAt(phase,3.42,5);
  pair(s=>{
    for(let i=0;i<4;i++)at(-21,8,.27-i*.42+t*.07+.17*swayAt(phase,.67*i+.35*s),()=>{
      const y=35+s*t*14+11*swayAt(phase,.8*i+s*.31);
      cord(wood,11,0,0,-32,37,-61,y);
      hook(wood,11,-60,y,-89,y-17,-109+12*grasp,38+19*swayAt(phase,1+.7*i+.28*s));
      hook(leaf,7,-42,34,-65,52,-56,72+12*swayAt(phase,.57*i));
    });
    at(9,24,t*s*.14-.31*grasp,()=>{
      p(wood,-16,-9,36,11,29,25,73,43,12,40,14,24,-16,21);
      hook('#bc8750',10,14,28,37,36,70,40);
      for(let j=0;j<3;j++)hook(leaf,12,39+j*12,35,38+j*15,65,60+j*15-19*grasp,62-j*11-9*grasp);
    });
  });
  oval('#382937',-6,0,59,41);
  pair(()=>at(0,5*grasp,0,()=>{
    p('#865a3a',-64,0,-79,17,-29,15,-53,33,9,43,54,28,62,9,15,18,-5,5);
    hook('#c9a06c',10,36,24,-14,43,-42,31);
    hook(leaf,14,-36,18,-41,50,-65,52);
    e('#ccf494',31,10,9,4,-.37);halo('#9fde65',30,10,18+19*grasp);
  }));
  hook('#94724c',19,-55,0,-1,-19,21,0);
}
function leech(d:Brush){
  const {t,at,e,oval,l,hook}=d;
  const red='#873949';
  const draw=pulseAt(d.phase,1.7,4),clamp=pulseAt(d.stride,4.8,3);
  const active=d.phase!==undefined||d.stride!==undefined;
  const ringAt=(i:number)=>{
    const {shift,swell}=grubRing(d.phase,d.stride,i);
    return {x:-91+i*20+shift,y:Math.sin((d.phase===undefined?t:.13*t)+i*.69)*18,swell};
  };
  for(let i=0;i<9;i++){
    const {x,y,swell}=ringAt(i);
    oval(i%2?red:'#9b5054',x,y,22,19+17*Math.sin(i*.36)+18*swell,.17*Math.sin(t+i));
  }
  // Grow the sac around the middle rings. Its axis follows their tangent
  // and its sides bulge when the distance between the rings contracts.
  const mid=ringAt(3.65),rear=ringAt(2.65),front=ringAt(4.65),mouth=ringAt(8);
  const angle=active?Math.atan2(front.y-rear.y,front.x-rear.x)*.72:0;
  at(mid.x,active?mid.y-4:-5*t,angle,()=>{
    oval('#5a253b',0,0,42,23+8*draw);oval('#b43c4d',2,0,35,17+8*draw);
    l('#f69385',3,-22,-6,5,-17-8*draw,25,-10);
  },1-.55*mid.swell,1+.69*mid.swell);
  at(mouth.x+8,active?mouth.y:-12,0,()=>{
    oval('#bc6763',1,0,28,34);e('#47172a',5,0,19-6*clamp,24-5*draw);
    for(let i=0;i<3;i++)at(5,0,i*2.094+t*.09,()=>hook('#edad8c',10,18,0,9,-2,3+8*draw-3*clamp,1));
  });
}
function bog(d:Brush){
  const {t,gold,at,pair,b,cord,hook,fleck}=d;
  pair(()=>{
    for(let j=0;j<4;j++)hook('#7a703d',18,j*28-52,28,-77+j*30,83,-107+j*33,79+t*11);
  });
  b('#69583a',-111,20,-73,-64,29,-85,96,-34,92,44,7,80,-67,52);
  const gape=13*pulseAt(d.phase,2.3,4);
  const tongue=pulseAt(d.phase,2.48,9);
  at(9,0,-.09,()=>{
    b('#2b1e24',-77,-23,61,-36,86,-19,44,53,-39,44);
    for(let j=-3;j<=3;j++){
      const x=j*18;
      hook('#b2985c',12,x,36-j*j*2,x+3,18,x-3,-8+(j%2)*8+t*6+gape);
      hook('#e2cf8d',11,x,-29,x-6,-18,x+3,-7+Math.abs(j%2)*9-gape);
    }
    cord('#8d784d',15,-63,-21,-28,59,39,48,74,-18);
    cord('#998352',12,-70,-22,-5,-39,70,-21);
    const tip=101+49*tongue-37*pulseAt(d.phase,3.38,9);
    hook('#91ae48',15,-32,4,21,-23+gape,tip,3+t*13+15*swayAt(d.phase,1.3));
    if(tongue>.02)fleck('#ddf094',tip,3+t*13+15*swayAt(d.phase,1.3),7*tongue);
    for(let i=0;i<4;i++)fleck('#a9ba56',-41+i*28,48-i%2*5,5+i%3*3);
  });
  for(let i=0;i<3;i++)fleck(gold,-56+i*26,-45-i%2*12,8+i%2*3);
}
function light(d:Brush,i:number){
  const {t,glow,at,pair,tint,e,oval,ring,b,hook,fleck,halo}=d;
  const col=['#c5f2a8','#ffab48','#9de4ff','#b496e0'][i],a=[.15,1.12,-.81,-.23][i]+t*.16;
  const phase=d.phase;
  // Keep the four lights on one family of tilted paths. Split at the
  // equator so a passing bead can disappear behind the flame.
  function beads(front:boolean){
    for(let j=0;j<=i;j++){
      const angle=j*1.8+(phase===undefined?t:phase*(i===3?-1:1));
      const depth=Math.sin(angle);
      if((phase===undefined||depth>=0)===front)fleck(pearl,77*Math.cos(angle),29*depth,
        phase===undefined?5:6+2*depth);
    }
  }
  halo(col,0,0,93+t*9);
  at(0,0,a,()=>{
    ring(col,4,0,0,83,30,0,3.14,6.29);
    beads(false);
    if(i===0){
      oval(col,1,0,38,45);e('#fffede',6,1,27,32);
      for(let j=0;j<3;j++){
        const drift=swayAt(phase,.84*j);
        hook(col,6,-23,8-j*10,-57,19*drift,-98-15*drift,20-j*26+t*8+27*swayAt(phase,1.4+.84*j));
      }
    }else if(i===1){
      const flare=pulseAt(phase,1,5)+.76*pulseAt(phase,3.8,9);
      const flick=swayAt(phase===undefined?undefined:3*phase,.5);
      b('#f98342',-50,1,-14,-55+12*flare,32,-29+9*flick,77+31*flare,12+25*flick,30,11,-10,50);
      hook(glow,41,-19,0,4,-17,50+22*flare,4+14*flick);e('#fff5ba',-14,0,15+4*flare);
      hook(col,7,24,-33,40,-38,72-19*flick,-23-21*flare);
    }else if(i===2){
      const draw=pulseAt(phase,2.3,3),release=pulseAt(phase,3.7,6);
      b(col,-80-24*draw,0,17,-37+17*draw,63+10*draw,0,17,37-17*draw);
      hook(pearl,20,19,0,3,-2,-52-28*draw,1);
      pair(()=>hook(col,5,-6,33,-50,50+20*release,-68+14*draw,27+33*release));
    }else{
      const eclipse=swayAt(phase,Math.PI/2);
      oval('#9373bb',0,0,50,24);e('#493557',9+18*eclipse,2,40,17);
      hook('#e4d0fa',9,-30,-8,4,-26,41,-9);
      ring(col,3,0,0,69,25,1.07+t*.2+(phase??0),.4,5.7);
    }
    ring(tint(col),4,0,0,83,30,0,0,3.15);
    beads(true);
  });
}
function surge(d:Brush){
  const {t,dark,glow,at,pair,p,b,l,gem,halo}=d;
  const split=pulseAt(d.phase,2.23,5);
  halo('#ffd351',0,0,108+21*split);
  at(0,0,-.27+t*.08,()=>{
    b('#d89c36',-68,-14,-21,-69,53,-41,83,29,16,64,-49,51);
    p(dark,-72,-20,-13,-14,14,-29,22,-3,78,20,14,9,5,-12,-18,-2);
    p(glow,-87,-21,-15,-11,12,-24,19,1,95,23,15,6,7,-17,-14,-6);
    pair(s=>at(0,16*split,.13*split,()=>{
      p('#ffdf73',-76,34,-51,9,-16,16,3,26,47,21,27,54,-34,53);
      l(glow,4,-56,42,-27,29,0,48,16,31);
      if(d.phase===undefined){
        for(let j=0;j<3;j++)gem('#ffdc62',-61+j*47,66+14*Math.sin(t*s+j),13+j*3,.91*j);
      }
      l('#fffaa9',3,38,31,68,52,59,66,84,87+s*t*13);
    }));
    if(d.phase!==undefined){
      for(let j=0;j<6;j++){
        const a=d.phase+j*Math.PI/3;
        const r=88+14*split+6*Math.sin(2*a+d.phase);
        gem('#ffdc62',1.16*r*Math.cos(a),r*Math.sin(a),13+j%3*3,a+2*d.phase);
      }
    }
  });
}

plate('lake_horror','Aquatic','undertow trap','long interlocking teeth',35,lake);
plate('root_wraith','Tree','root spirit','split bark and grasping roots',22,wraith);
plate('mire_leech','Coiled','blood leech','distended sac and three jaws',16,leech);
plate('mire_maw','Mass','bog ambush','sideways jaws and bile tongue',25,bog);
plate('pale_light','Spirit','dew light','green streamers',11,d=>light(d,0));
plate('fen_flame','Spirit','bog flame','orange wick',11,d=>light(d,1));
plate('grave_light','Spirit','cold flame','blue spindle',11,d=>light(d,2));
plate('gloam_light','Spirit','eclipse','purple double orbit',11,d=>light(d,3));
plate('surge_echo','Spirit','quickening','live rift and orbiting shards',21,surge);

function slag(d:Brush){
  const {t,glow,pair,e,oval,p,b,l,cord,hook,halo}=d;
  const basalt='#603942',ember='#fc7929';
  pair(s=>{
    const grasp=pulseAt(d.phase,2.35+.44*s,6);
    const x=75+(d.stride===undefined?t*s*12+14*grasp:s*31*Math.cos(d.stride));
    cord(basalt,20,-7,27,-2,73,x-15,81);
    cord(ember,7,-5,47,16,75,x-19,78);
    oval('#903f37',x-7,73,24,16,-.33);
    for(let j=0;j<3;j++)hook(j===1?ember:basalt,12,x+j*9-16,66+j*6,x+44+j*6,52,x+17+j*10,20+j*8-13*grasp);
  });
  b('#d54f26',-105,4,-57,-69,32,-55,84,0,32,55,-57,69);
  for(let j=0;j<3;j++){
    const heat=pulseAt(d.phase??d.stride,3.8-j*.98,6);
    const x=-29+j*24-9*heat;
    p(basalt,x,0,x-37,-42,x+11,-29,x+20,0,x+9,28,x-43,45);
    hook(ember,11,x+6,0,x-28,1,x-57,16);
    l('#ffa638',3+4*heat,x+10,-21,x+18,0,x+6,18);
    if(heat>.01)halo(ember,x,0,38*heat);
  }
  pair(()=>{
    hook(basalt,19,56,8,40,42,18,40);
    halo(ember,46,20,27);e(glow,46,20,10,5,-.7);
    hook('#ffc053',10,-21,49,-77,69,-113,31+t*14);
  });
}
function voidFish(d:Brush){
  const {t,at,pair,e,oval,b,cord,hook,fleck,halo}=d;
  const fish='#67518b',lamp='#e4bcff';
  at(-51,0,t*.23,()=>{
    b('#544177',0,0,-82,-46,-59,0,-82,45);
    pair(()=>hook('#a489c4',6,-13,0,-32,6,-65,32));
  });
  pair(()=>hook('#9777bb',33,1,34,-35,91,-74,64+t*15));
  oval(fish,-4,0,76,55);
  b('#241d3e',22,4,35,-52,88,-29,91,33,36,49);
  pair(()=>{
    for(let j=0;j<4;j++)hook('#c1b1cf',8,43+j*12,33,50+j*11,21,53+j*9,8+j%2*11);
    fleck(pearl,19,32,9);fleck('#45314d',23,31,5);
  });
  for(let i=0;i<3;i++)hook('#9273a8',12,-32+i*13,-24,-64+i*15,2,-23+i*13,21);
  pair(s=>{
    const phase=d.phase===undefined?undefined:d.phase+(s<0?Math.PI:0);
    const y=49+t*15*s,x=114+(phase===undefined?0:14*Math.cos(phase));
    const flash=phase===undefined?0:pulseAt(phase);
    cord('#a380c9',5,-13,7,21,91,94,87,x,y);
    halo(lamp,x,y,30+26*flash);oval(lamp,x,y,10+5*flash,14);e(pearl,x+1,y,5,9);
  });
}
function chanter(d:Brush){
  const {t,gold,glow,at,pair,e,oval,ring,l,cord,hook,halo}=d;
  const clay='#915039',fire='#ff9343';
  const beat=d.phase??d.stride,chant=pulseAt(d.phase,1.92,6);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=step?-61+28*step.reach:-67+s*t*9,y=step?37-10*step.lift:28;
    cord('#603c36',18,-11,12,-50,34,x,y-1);oval('#382e36',x,y,19,15);
    at(2,36,.22*t-.31*chant+.12*swayAt(beat,s*1.2),()=>{
      cord(clay,21,1,0,11,44,56,40);
      oval('#513845',30,40,11,16);l(gold,4,30,26,28,52);
      for(let i=0;i<3;i++)hook('#c9895a',9,52,40,69,32+i*6,85-i*5,23+i*13);
      halo(fire,68,40,40+14*chant);hook(fire,15,64,39,59,17,84+11*chant,10+12*swayAt(beat,1.03*s));
    });
  });
  oval('#5e3f37',-14,0,49,37);
  pair(()=>{oval(clay,-7,43,29,24);hook(fire,16,-1,42,-26,47,-55,40)});
  for(let i=0;i<4;i++)cord('#dba56f',6,-46+i*9,-21,-37+i*8,0,-46+i*9,21);
  at(7*chant,0,.1*swayAt(d.stride,.8),()=>{
    oval('#a55839',20,0,32,34);
    for(let j=-1;j<=1;j++)hook('#ed9040',16,14,17*j,-11,21*j,-36,25*j);
    oval('#513234',43,0,19,25);
    pair(()=>{e(glow,44,14,6,4,-.42);hook('#ffc062',6,37,9,42,3,53,4)});
    halo(fire,61,0,27+21*chant);e('#ffe990',58,0,6+5*chant,10+t*3+6*chant);
    if(beat===undefined)ring('#ffd08b',3,63,0,20+t*8,26,0,-.9,.9);
  });
  soundWaves(d,'shriek',63,'#ffd08b');
}
function whelk(d:Brush){
  const {t,dark,pair,oval,b,l,hook,fleck}=d;
  const skin='#8ebcac';
  const phase=d.phase??d.stride;
  const reach=14*swayAt(d.stride),gather=13*swayAt(d.stride,2.18);
  b(skin,-97+gather,0,-29,-52,92+reach,-30,107+reach,0,93+reach,28,-35,50);
  d.at(reach,0,0,()=>{
    pair(s=>{
      hook('#b3debb',10,60,12,101,19,111,57+s*t*13+16*swayAt(phase,s*1.6));
      hook(jade,12,40,13,78,34,100,26+s*t*6);
  });
  oval('#a2cdb2',66,0,26,23);pair(()=>fleck(dark,77,13,6));
  });
  // Shell and spiral ride together above the extending foot.
  d.at(5*swayAt(d.stride,1),0,.06*swayAt(phase,.86),()=>{
    for(let i=3;i>=0;i--){
      const x=-9-i*26,r=55-12*i;
      oval(i%2?'#5a9483':'#70aa96',x,0,r*.85,r);
      pair(()=>hook('#a7d5bd',15,x,r*.7,x-11,r+1,x-27,r+11));
    }
    const swirl=[];
    for(let i=0;i<44;i++){const a=i*.26+.1*t,r=4+i*.87;swirl.push(-9+r*.88*Math.cos(a),r*Math.sin(a))}
    l('#3f6966',10,...swirl);l('#d1e4bd',5,...swirl);
  });
}
function snowHead(d:Brush){
  const {t,pair,oval,b,hook,fleck}=d;
  const paddle=swayAt(d.stride??d.phase,1.2)*(d.stride===undefined ? .4 : 1);
  oval('#c5dfec',6,0,82,61);
  pair(()=>{
    hook('#92c7df',20,4,43,-39,55,-97+27*paddle,82+t*12+16*paddle);
    fleck('#1e405b',34,32,11);
    for(let j=0;j<3;j++)hook('#faffff',14,-3,46-j*19,-41,47-j*20,-86+14*paddle,54-j*20+11*paddle);
  });
  b('#375473',39,0,80,-48,99,-12,85,0,99,12,80,48);
  pair(()=>{hook(pearl,17,54,8,75,47,109,22+t*7);hook('#69c5dc',8,69,7,83,23,91,12)});
  hook('#f4ffff',23,-46,0,14,-9,67,0);
}
function snowTail(d:Brush,i:number,end:boolean){
  const {t,pair,oval,hook,fleck}=d;
  const fin=swayAt(d.phase,i*.86);
  oval('#accadd',1,0,77,56);
  pair(()=>hook('#ecffff',27,3,30,-25,56,-76+22*fin,48+9*t+19*fin));
  for(let j=-1;j<2;j++)hook('#e1f4fc',22,28,j*24,-22,j*13,(end?-128:-70),j*(29+10*fin)+t*6+(end?28:5)*fin);
  if(i%2)fleck('#85b1d5',-6,0,9);
}

plate('magma_lurker','Mass','slag ambusher','two long grasping forearms',29,slag);
plate('void_angler','Aquatic','deep angler','paired luminous lures',28,voidFish);
plate('ruin_chanter','Upright','ruin singer','ember crest and channeling hands',20,chanter);
plate('tide_whelk','Aquatic','sea snail','single stepped spiral',21,whelk);
plate('snow_swimmer','Coiled','snow burrower','forked snowplow and powder flukes',14,snowHead,snowTail);
