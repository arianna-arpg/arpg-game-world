import {study as plate} from './pageForty';
import type {Brush} from './portraitInk';

const pearl='#ebffff',sea='#66bbaf',jade='#376e72',plum='#51394f';
function glimmer(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,e,oval,b,l,cord,hook,fleck,halo}=d;
  if(n===0){
    pair(s=>{
      for(let i=0;i<2;i++)at(17,10,.12*t*s-i*.44,()=>{
        b(i?'#835884':'#ad89ba',7,-3,-39,63,-84,42,-120,57,-78,19,-39,26);
        hook('#f1d2ec',5,-5,13,-37,45,-95,40);
      });
      cord('#ddbfdc',3,26,8,67,65,88,47+t*18);
      fleck(pearl,88,47+t*18,5);
    });
    halo('#e9a6ff',18,0,74);
    b('#e6bfec',-69,12,-17,-14,7,-37,53,-26,64,13,25,34,0,19);
    hook('#fff6fd',27,30,0,-9,-6,-30,9);e(pearl,31,0,14);
  }else if(n===1){
    l('#f5eeaf',3,-51,0,-112,-10,-119,27+t*11);
    for(let i=0;i<6;i++){
      const x=i*24-65,y=Math.sin(i*.9+t)*8;
      at(x,y,.14*Math.cos(i+t),()=>{
        pair(()=>hook('#bace7c',9,-6,19,-13,49,-25,46+t*6));
        oval(i?'#83a558':'#e6ff89',0,0,22,27+9*Math.sin(.65*i));
        l('#c6d980',5,8,-20,16,-2,8,19);
      });
    }
    halo('#cfff65',-65,8*t,52);oval('#596638',68,0,23,22);
    pair(()=>{hook(bone,7,81,10,103,24,112,14+t*7);fleck(glow,71,15,5)});
  }else if(n===2){
    pair(s=>{
      for(let i=0;i<3;i++)cord('#675e3e',5,21-i*14,11,44-i*32,41,48-i*38+s*t*9,56-i*5);
      at(14,16,.29*t,()=>{
        b('#bdc980',5,1,-15,55,-74,93,-60,41,-78,25,-28,11);
        l('#f2edbb',3,-4,9,-29,37,-61,73);l('#8b944e',3,-29,36,-54,31);
      });
      hook('#cac47c',8,55,12,80,58,106,27+t*13);
      for(let j=0;j<3;j++)hook('#fff3a7',4,66+j*7,26+j*3,65+j*9,45,55+j*12,50+t*5);
    });
    oval('#7c8241',-27,0,63,32);
    for(let j=0;j<3;j++){
      const x=-65+j*21;
      oval('#f5ef97',x,0,13,22+j*2);
      halo('#fcff94',x,0,34+Math.cos(t*3-j*2)*9);
    }
    oval('#646e39',21,0,22,25);oval('#a9b955',48,0,21);
    pair(()=>fleck(dark,53,14,8));
  }else{
    // A stolen signal dangles just beyond the reach of the folded forelimbs.
    pair(s=>{
      for(let i=0;i<3;i++){
        const x=8-i*24;
        cord('#44334b',11,x,10,x-6,50,x-12,77-i*8);
        hook('#68485d',14,x-12,77-i*8,x-26,87-i*9,x-48+t*12*s,108-i*14);
      }
      cord(plum,15,15,19,43,73,84,61+s*t*9);
      hook('#be9383',14,82,62+s*t*9,110,51,107,24);
    });
    b('#38283f',-100,0,-20,-57,44,-29,60,0,44,29,-20,57);
    for(let i=0;i<3;i++)hook('#75516a',22,18-i*26,0,-1-i*25,-18,-42-i*25,0);
    pair(()=>{fleck(gold,25,21,6);fleck(gold,13,27,4);hook(bone,10,43,18,75,19,72,1)});
    cord('#8e8067',5,7,0,56,-8,82,9*t);
    halo('#fff581',82,9*t,57);oval('#f8ea7c',82,9*t,21);e('#fffed1',84,9*t,14);
  }
}
function mere(d:Brush,n:number){
  const {t,gold,at,pair,e,oval,ring,b,l,hook,fleck,gem,halo}=d;
  const lord=n===2, x=lord?50:22;
  pair(s=>{
    for(let j=0;j<=n;j++)at(x-23,0,j*-.5+.1*t*s,()=>{
      hook(j%2?sea:jade,19+j*4,-7,9,-49,18,-98-j*11,31+t*19);
    });
    if(n)at(4,21,.22*t,()=>{
      b(lord?'#559f98':'#4b917e',17,-16,8,39,-45,51,-79,91,-65,32,-18,0);
      hook('#abe4ca',6,1,3,-19,35,-66,66);
      if(lord)for(let i=0;i<3;i++)hook('#a6dbc9',9,6-i*18,13+i*11,-12-i*21,60,-34-i*22,67+i*5);
    });
    if(n===1){
      l('#afe4cb',3,21,7,62,47,84,41+s*t*12);fleck(pearl,84,41+s*t*12,5);
    }
  });
  if(lord){
    oval('#38757d',-7,0,83,44);
    for(let i=0;i<4;i++)gem(sea,18-i*21,0,18);
  }
  const tilt=lord?1.12:n?.25:-.36;
  ring('#89d5c4',4,x-10,0,77,24,tilt,3.14,6.29);
  halo('#adffe6',x,0,79+t*7);
  oval('#8bd8ca',x,0,lord?41:35);e(pearl,x+5,-3,24);
  ring('#cefff5',4,x-10,0,77,24,tilt,0,3.15);
  at(x-10,0,tilt,()=>{
    for(const i of [-1,1]){
      const a=i*1.28+t*.5;
      if(lord)gem(gold,77*Math.cos(a),24*Math.sin(a),12,a);
      else fleck(pearl,77*Math.cos(a),24*Math.sin(a),5);
    }
  });
}
function frog(d:Brush,moon:boolean){
  const {t,dark,gold,pair,shade,e,oval,ring,b,l,cord,hook,fleck,halo}=d;
  const skin=moon?'#4c9c86':'#759940',lime=moon?'#a2ebca':'#c9d566';
  pair(s=>{
    const x=(moon?-101:-80)-12*t, y=(moon?66:54)+10*t;
    cord(skin,15,-45,26,x,y,-26,80);
    oval(skin,-42,42,52,22,-.67-.11*t);
    hook(lime,9,-78,70,-49,29,-19,32);
    cord(skin,11,14,19,14,57,61+t*s*9,69);
    for(const j of [-1,0,1]){
      const X=78+t*s*9-j*8,Y=69+14*j;
      l(lime,5,55+t*s*9,66,X,Y);fleck(lime,X,Y,5);
      l(lime,4,-27,80,-7+j*5,84+9*j);
    }
  });
  oval(skin,-9,0,54,39);
  pair(()=>{hook(lime,10,21,26,-11,14,-48,27);for(let i=0;i<3;i++)e(shade(skin),-23+i*14,9+i%2*7,5-i*.8)});
  b(skin,8,-41,60,-48,82,0,60,48,8,41,19,0);
  pair(()=>{
    oval(skin,43,34,17,15);
    oval(dark,48,35,12);e(moon?pearl:gold,50,35,7,9);e(dark,51,35,4,7);
    e('#ffffff',54,32,3);e(shade(skin),62,10,4);
    if(moon){hook(sea,17,16,30,-2,73,-37,72+t*10);hook(lime,10,-71,66,-83,40,-107,22+t*7)}
  });
  l(lime,4,59,-27,79,0,59,27);
  if(moon){halo('#adffe6',16,0,49);fleck(pearl,16,0,13);ring('#cefff5',3,12,0,31,11,-.31)}
}
function squirrel(d:Brush){
  const {t,dark,bone,at,pair,oval,b,l,cord,hook,fleck}=d;
  const russet='#b26035';
  at(-42,0,.19*t,()=>{
    b(russet,12,21,-95,8,-102,-60,-43,-121,37,-91,11,-44,-18,-52,-28,-32);
    hook('#e49350',22,-36,-19,-102,-83,6,-86);
    hook('#f5d29c',16,-22,-73,8,-97,29,-85);
    for(let i=0;i<3;i++)hook('#a04e2e',13,-64,-12-i*14,-82,-20-i*14,-91,-39-i*14);
  });
  pair(s=>{oval(russet,-19,26,28,13,.35);cord('#d29358',7,9,17,41+t*9*s,39)});
  oval('#c7763d',-8,0,50,29);hook('#df985a',14,-36,0,-1,-12,14,0);
  pair(()=>{hook(russet,20,36,18,15,38,8,58);oval('#e3a065',33,21,14,10)});
  oval('#ba6536',44,0,28,25);oval('#f5c78b',62,0,15,13);
  pair(()=>{fleck(dark,53,17,7);l(bone,2,65,8,86,21)});
  fleck(dark,75,0,5);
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
    for(let j=0;j<4;j++)at(-25+19*j,14,.32-j*.57+s*t*.09,()=>{
      const x=-97+9*j,y=56+15*t*s;
      cord(blue,14-j,-4,2,-41,53,x+9,y);
      hook(blue,14-j,x+11,y,x-40,y-8,x-14,y-42);
      for(let i=0;i<3;i++)fleck(lip,-46-i*14,41+i*4+t*6,4);
    });
  });
  oval('#325867',-6,0,79,59);
  pair(()=>{
    hook('#64959d',29,-7,41,-45,85,-76,53);
    for(let j=0;j<3;j++)fleck('#aee8ec',9-j*20,35-j*9,9-j*2);
  });
  // Split vertically like a deep sea trap. Needles mesh along the two banks.
  at(37,0,-.03*t,()=>{
    b('#172234',-34,0,-13,-62,48,-70,30,0,48,70,-13,62);
    pair(s=>{
      cord(lip,9,-24,0,-17,51,41,59);hook(lip,8,40,59,54,28,43,8+t*5);
      for(let j=0;j<5;j++){
        const x=-15+j*12,y=27+j*(6+t);
        hook(bone,11,x,y,x+4,y*.56,x+8+s*3,4+j%2*12);
      }
      hook('#6ab8bd',9,-18,9,-7,50,32,48);
    });
  });
}
function wraith(d:Brush){
  const {t,at,pair,e,oval,p,cord,hook,halo}=d;
  const wood='#775235',leaf='#939449';
  pair(s=>{
    for(let i=0;i<4;i++)at(-21,8,.27-i*.42+t*.07,()=>{
      const y=35+s*t*14;
      cord(wood,11,0,0,-32,37,-61,y);
      hook(wood,11,-60,y,-89,y-17,-109,38);
      hook(leaf,7,-42,34,-65,52,-56,72);
    });
    at(9,24,t*s*.14,()=>{
      p(wood,-16,-9,36,11,29,25,73,43,12,40,14,24,-16,21);
      hook('#bc8750',10,14,28,37,36,70,40);
      for(let j=0;j<3;j++)hook(leaf,12,39+j*12,35,38+j*15,65,60+j*15,62-j*11);
    });
  });
  oval('#382937',-6,0,59,41);
  pair(()=>{
    p('#865a3a',-64,0,-79,17,-29,15,-53,33,9,43,54,28,62,9,15,18,-5,5);
    hook('#c9a06c',10,36,24,-14,43,-42,31);
    hook(leaf,14,-36,18,-41,50,-65,52);
    e('#ccf494',31,10,9,4,-.37);halo('#9fde65',30,10,18);
  });
  hook('#94724c',19,-55,0,-1,-19,21,0);
}
function leech(d:Brush){
  const {t,at,e,oval,l,hook}=d;
  const red='#873949';
  for(let i=0;i<9;i++){
    const x=-91+i*20,y=Math.sin(t+i*.69)*18;
    oval(i%2?red:'#9b5054',x,y,22,19+17*Math.sin(i*.36),.17*Math.sin(t+i));
  }
  oval('#5a253b',-18,-5*t,42,23);oval('#b43c4d',-16,-5*t,35,17);
  l('#f69385',3,-40,-6-5*t,-13,-17-5*t,7,-10-5*t);
  at(77,-12,0,()=>{
    oval('#bc6763',1,0,28,34);e('#47172a',5,0,19,24);
    for(let i=0;i<3;i++)at(5,0,i*2.094+t*.09,()=>hook('#edad8c',10,18,0,9,-2,3,1));
  });
}
function bog(d:Brush){
  const {t,gold,at,pair,b,cord,hook,fleck}=d;
  pair(()=>{
    for(let j=0;j<4;j++)hook('#7a703d',18,j*28-52,28,-77+j*30,83,-107+j*33,79+t*11);
  });
  b('#69583a',-111,20,-73,-64,29,-85,96,-34,92,44,7,80,-67,52);
  at(9,0,-.09,()=>{
    b('#2b1e24',-77,-23,61,-36,86,-19,44,53,-39,44);
    for(let j=-3;j<=3;j++){
      const x=j*18;
      hook('#b2985c',12,x,36-j*j*2,x+3,18,x-3,-8+(j%2)*8+t*6);
      hook('#e2cf8d',11,x,-29,x-6,-18,x+3,-7+Math.abs(j%2)*9);
    }
    cord('#8d784d',15,-63,-21,-28,59,39,48,74,-18);
    cord('#998352',12,-70,-22,-5,-39,70,-21);
    hook('#91ae48',15,-32,4,21,-23,101,3+t*13);
    for(let i=0;i<4;i++)fleck('#a9ba56',-41+i*28,48-i%2*5,5+i%3*3);
  });
  for(let i=0;i<3;i++)fleck(gold,-56+i*26,-45-i%2*12,8+i%2*3);
}
function light(d:Brush,i:number){
  const {t,glow,at,pair,tint,e,oval,ring,b,hook,fleck,halo}=d;
  const col=['#c5f2a8','#ffab48','#9de4ff','#b496e0'][i],a=[.15,1.12,-.81,-.23][i]+t*.16;
  halo(col,0,0,93+t*9);
  at(0,0,a,()=>{
    ring(col,4,0,0,83,30,0,3.14,6.29);
    if(i===0){
      oval(col,1,0,38,45);e('#fffede',6,1,27,32);
      for(let j=0;j<3;j++)hook(col,6,-23,8-j*10,-57,0,-98,20-j*26+t*8);
    }else if(i===1){
      b('#f98342',-50,1,-14,-55,32,-29,77,12,30,11,-10,50);
      hook(glow,41,-19,0,4,-17,50,4);e('#fff5ba',-14,0,15);
      hook(col,7,24,-33,40,-38,72,-23);
    }else if(i===2){
      b(col,-80,0,17,-37,63,0,17,37);
      hook(pearl,20,19,0,3,-2,-52,1);
      pair(()=>hook(col,5,-6,33,-50,50,-68,27));
    }else{
      oval('#9373bb',0,0,50,24);e('#493557',9,2,40,17);
      hook('#e4d0fa',9,-30,-8,4,-26,41,-9);
      ring(col,3,0,0,69,25,1.07+t*.2,.4,5.7);
    }
    ring(tint(col),4,0,0,83,30,0,0,3.15);
    for(let j=0;j<=i;j++)fleck(pearl,77*Math.cos(j*1.8+t),29*Math.sin(j*1.8+t),5);
  });
}
function surge(d:Brush){
  const {t,dark,glow,at,pair,p,b,l,gem,halo}=d;
  halo('#ffd351',0,0,108);
  at(0,0,-.27+t*.08,()=>{
    b('#d89c36',-68,-14,-21,-69,53,-41,83,29,16,64,-49,51);
    p(dark,-72,-20,-13,-14,14,-29,22,-3,78,20,14,9,5,-12,-18,-2);
    p(glow,-87,-21,-15,-11,12,-24,19,1,95,23,15,6,7,-17,-14,-6);
    pair(s=>{
      p('#ffdf73',-76,34,-51,9,-16,16,3,26,47,21,27,54,-34,53);
      l(glow,4,-56,42,-27,29,0,48,16,31);
      for(let j=0;j<3;j++)gem('#ffdc62',-61+j*47,66+14*Math.sin(t*s+j),13+j*3,.91*j);
      l('#fffaa9',3,38,31,68,52,59,66,84,87+s*t*13);
    });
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
    const x=75+t*s*12;
    cord(basalt,20,-7,27,-2,73,x-15,81);
    cord(ember,7,-5,47,16,75,x-19,78);
    oval('#903f37',x-7,73,24,16,-.33);
    for(let j=0;j<3;j++)hook(j===1?ember:basalt,12,x+j*9-16,66+j*6,x+44+j*6,52,x+17+j*10,20+j*8);
  });
  b('#d54f26',-105,4,-57,-69,32,-55,84,0,32,55,-57,69);
  for(let j=0;j<3;j++){
    const x=-29+j*24;
    p(basalt,x,0,x-37,-42,x+11,-29,x+20,0,x+9,28,x-43,45);
    hook(ember,11,x+6,0,x-28,1,x-57,16);
    l('#ffa638',3,x+10,-21,x+18,0,x+6,18);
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
    const y=49+t*15*s;
    cord('#a380c9',5,-13,7,21,91,94,87,114,y);
    halo(lamp,114,y,30);oval(lamp,114,y,10,14);e(pearl,115,y,5,9);
  });
}
function chanter(d:Brush){
  const {t,gold,glow,at,pair,e,oval,ring,l,cord,hook,halo}=d;
  const clay='#915039',fire='#ff9343';
  pair(s=>{
    cord('#603c36',18,-11,12,-50,34,-67+s*t*9,27);oval('#382e36',-67+s*t*9,28,19,15);
    at(2,36,.22*t,()=>{
      cord(clay,21,1,0,11,44,56,40);
      oval('#513845',30,40,11,16);l(gold,4,30,26,28,52);
      for(let i=0;i<3;i++)hook('#c9895a',9,52,40,69,32+i*6,85-i*5,23+i*13);
      halo(fire,68,40,40);hook(fire,15,64,39,59,17,84,10);
    });
  });
  oval('#5e3f37',-14,0,49,37);
  pair(()=>{oval(clay,-7,43,29,24);hook(fire,16,-1,42,-26,47,-55,40)});
  for(let i=0;i<4;i++)cord('#dba56f',6,-46+i*9,-21,-37+i*8,0,-46+i*9,21);
  oval('#a55839',20,0,32,34);
  for(let j=-1;j<=1;j++)hook('#ed9040',16,14,17*j,-11,21*j,-36,25*j);
  oval('#513234',43,0,19,25);
  pair(()=>{e(glow,44,14,6,4,-.42);hook('#ffc062',6,37,9,42,3,53,4)});
  halo(fire,61,0,27);e('#ffe990',58,0,6,10+t*3);
  ring('#ffd08b',3,63,0,20+t*8,26,0,-.9,.9);
}
function whelk(d:Brush){
  const {t,dark,pair,oval,b,l,hook,fleck}=d;
  const skin='#8ebcac';
  b(skin,-97,0,-29,-52,92,-30,107,0,93,28,-35,50);
  pair(s=>{
    hook('#b3debb',10,60,12,101,19,111,57+s*t*13);
    hook(jade,12,40,13,78,34,100,26+s*t*6);
  });
  oval('#a2cdb2',66,0,26,23);pair(()=>fleck(dark,77,13,6));
  for(let i=3;i>=0;i--){
    const x=-9-i*26,r=55-12*i;
    oval(i%2?'#5a9483':'#70aa96',x,0,r*.85,r);
    pair(()=>hook('#a7d5bd',15,x,r*.7,x-11,r+1,x-27,r+11));
  }
  const swirl=[];
  for(let i=0;i<44;i++){const a=i*.26+.1*t,r=4+i*.87;swirl.push(-9+r*.88*Math.cos(a),r*Math.sin(a))}
  l('#3f6966',10,...swirl);l('#d1e4bd',5,...swirl);
}
function snowHead(d:Brush){
  const {t,pair,oval,b,hook,fleck}=d;
  oval('#c5dfec',6,0,82,61);
  pair(()=>{
    hook('#92c7df',20,4,43,-39,55,-97,82+t*12);
    fleck('#1e405b',34,32,11);
    for(let j=0;j<3;j++)hook('#faffff',14,-3,46-j*19,-41,47-j*20,-86,54-j*20);
  });
  b('#375473',39,0,80,-48,99,-12,85,0,99,12,80,48);
  pair(()=>{hook(pearl,17,54,8,75,47,109,22+t*7);hook('#69c5dc',8,69,7,83,23,91,12)});
  hook('#f4ffff',23,-46,0,14,-9,67,0);
}
function snowTail(d:Brush,i:number,end:boolean){
  const {t,pair,oval,hook,fleck}=d;
  oval('#accadd',1,0,77,56);
  pair(()=>hook('#ecffff',27,3,30,-25,56,-76,48+9*t));
  for(let j=-1;j<2;j++)hook('#e1f4fc',22,28,j*24,-22,j*13,(end?-128:-70),j*29+t*6);
  if(i%2)fleck('#85b1d5',-6,0,9);
}

plate('magma_lurker','Mass','slag ambusher','two long grasping forearms',29,slag);
plate('void_angler','Aquatic','deep angler','paired luminous lures',28,voidFish);
plate('ruin_chanter','Upright','ruin singer','ember crest and channeling hands',20,chanter);
plate('tide_whelk','Aquatic','sea snail','single stepped spiral',21,whelk);
plate('snow_swimmer','Coiled','snow burrower','forked snowplow and powder flukes',14,snowHead,snowTail);
