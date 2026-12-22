import {wingBeat} from './wingMotion';
import {cycleProgress,footfall,golemStep,processionStep,pulseAt,swayAt} from './livingMotion';
import {study} from './passNine';
import {soundWaves} from './soundWaves';
import type {Brush} from './portraitInk';
import {feet,whiskers} from './snowfieldStudies';
import {attach,segment,wyrm} from './wyrmStudies';

const basalt='#38525e',jade='#639998',mint='#a2f7db',rust='#9a502a',amber='#de9040',earth='#6f3926',moss='#688756',coal='#332938',ice='#b6f3ff',blue='#536b8c',silver='#aab6c4',brass='#bc8451',iron='#48505f',carmine='#aa4041';

// Growths remain on the upper lip while the ventral throat stretches.
function shelf(d:Brush){
  const {t,bone,pair,e,oval,p,b,cord,hook,fleck}=d;
  const probe=pulseAt(d.phase,3.1,7),sweep=swayAt(d.phase,1.25);
  pair(s=>{
    for(let i=0;i<4;i++){
      const foot=d.stride===undefined?undefined:footfall(d.stride,s,i,.48);
      const x=-73+i*26+20*(foot?.reach??0),y=70+(foot?-17*foot.lift:d.phase===undefined?7*t:0);
      hook(jade,15,-46+i*24,28,-42+i*23,63,x,y);
    }
    p(basalt,-63,12,-51,52,-26,64,12,56,45,59,69,28,53,7);
  });
  b('#789fa1',7,-49,77,-54,103,0,77,54,7,49);
  const x=57+9*t+9*probe;
  b('#2d2234',19,-43,x+16,-42,x+36,0,x+16,42,19,43);
  for(let i=-3;i<=3;i++)hook(bone,7,x+24-i*i*2,i*11,x+13,i*9,x+8-i*i,i*8);
  const tip=d.phase!==undefined?79+75*probe:d.stride!==undefined?97+7*t:109+t*37;
  const y=d.phase!==undefined?22*sweep:d.stride!==undefined?6*t:18*t;
  cord('#bd6977',10,37,0,78,-5-21*sweep,tip,y);
  oval('#d38089',tip+8,y,13,8,.42*sweep);
  p(basalt,-92,-4,-69,-42,-40,-58,18,-52,43,-31,48,-9,35,11,48,22,24,47,-44,55,-81,33);
  p('#547681',-79,2,-56,-38,-3,-48,29,-29,36,-9,18,6,32,21,16,35,-24,43,-62,25);
  pair(()=>{fleck(mint,26,29,7+3*probe);hook(bone,8,37,21,55,24,61,13)});
  for(const [a,b,r] of [[-42,18,13],[-28,5,8],[-8,28,6],[-33,-27,10],[-59,-9,7]]){
    oval(jade,a,b,r);e(basalt,a+1,b,r*.47);
  }
}

// The goat and viper also stand alone in the index. Only the two neck
// roots belong to the lion, keeping all three faces independently posed.
function lion(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,l,cord,hook,fleck}=d;
  cord(moss,16,-55,0,-93,-22,-111,-15,-110,15);
  cord('#986646',25,9,-22,-28,-50,-30,-80);
  feet(d,rust,62,56,24,d.stride===undefined?14:32,true,.39);
  const rush=swayAt(d.stride??d.phase,.83);
  oval(rust,-27,0,55,37);
  pair(()=>{hook(amber,14,-8,16,-36,44,-60,22);oval(amber,42,41,19,21)});
  for(let j=-4;j<=4;j++){
    hook(j%2?earth:'#7f3924',29,41,9*j,7,17*j,-35+3*Math.abs(j),15*j+4*t+9*swayAt(d.stride??d.phase,.6*j));
    hook(rust,13,46,9*j,19,11*j,-10,15*j+5*t);
  }
  at(50+10*rush,0,.1*t-.1*rush,()=>{
    pair(()=>{oval(amber,-6,30,13);e(earth,-5,30,8)});
    oval(amber,6,0,34,33);
    pair(()=>{
      l('#542529',10,4,25,20,11);fleck(glow,13,17,5);e(coal,14,17,1.7,3.2);
      hook(bone,7,32,13,53,19,55,8);e('#ffd48e',31,9,13,10);
    });
    whiskers(d,31,9,.71);p(coal,31,-7,41,0,31,7);
  });
  attach(d,'hunt_chimera');
}
function goat(d:Brush){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,b,l,hook,fleck,halo}=d;
  ring('#ebbd68',3,-28,0,54,83,.12*t+(d.phase??0),1,5.3);
  at(0,0,t*.16+.34*swayAt(d.phase,1.52),()=>{
    pair(()=>{
      oval('#bc945e',-20,45,32,15,-.67);
      hook(bone,24,-2,19,-49,140,-103,75);
      hook('#ab8353',10,-8,24,-50,116,-82,84);
      for(let j=0;j<3;j++)l('#bfa274',4,-16-j*9,27+j*14,-1-j*8,39+j*13);
    });
    b('#e1c997',-59,0,-18,-49,27,-41,83,-16,88,0,83,16,27,41,-18,49);
    pair(()=>{
      hook('#a77a4b',13,-14,28,22,35,60,14);
      oval(gold,26,25,11,9);l(dark,6,19,25,32,25);
      hook(bone,13,48,17,92,32,108+6*t,4);
    });
    oval('#956f57',71,0,16,19);pair(()=>e(coal,75,9,6,4));
    hook(bone,17,-24,0,16,-8,50,1);
    fleck(glow,-25,0,10+4*t);halo(gold,-25,0,34+42*pulseAt(d.phase,3));
  });
}
function viper(d:Brush){
  const {t,dark,at,pair,e,oval,p,b,l,hook}=d;
  const bend=swayAt(d.phase,.75), flick=pulseAt(d.phase,2,9)+pulseAt(d.phase,3,12);
  if(d.phase!==undefined)hook(moss,41,-70,0,-18,-39*bend,13,30*bend);
  at(0,30*bend,t*.29+.34*bend,()=>{
    b(moss,-71,0,-48,-43,-3,-50,42,-26,72,-12,72,12,42,26,-3,50,-48,43);
    pair(()=>{
      hook('#384434',14,45,15,-3,21,-64,42);
      oval('#dbd14c',19,24,12,10);e(dark,20,24,3,9);
      l(carmine,5,65,0,102+11*flick,5*t,126+39*flick,13+11*t+14*flick);
    });
    for(let i=0;i<3;i++)p('#adc063',-51+24*i,-10,-30+24*i,0,-51+24*i,10,-60+24*i,0);
  });
}
function blackDog(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck,halo}=d;
  const fur='#474054',mist='#7c728d',ember='#ff6839';
  pair(s=>{
    for(const j of [-1,1]){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j===1?0:1,.61);
      const x=j*61+27*(step?step.reach:d.phase===undefined?j*s*t:0),y=(j>0?51:47)-15*(step?.lift??0);
      cord(fur,16,j*18,18,x-24,y+8,x,y);
      oval('#584f65',x+6,y,15,10);
      for(let i=-1;i<=1;i++)hook(bone,4,x+12,y+6*i,x+25,y+7*i,x+26,y+4*i-2);
    }
  });
  // Loose strips stream at different lengths. One ember breaks away
  // from each ragged end and fades before the next cycle.
  const phase=d.phase??d.stride;
  for(let j=-2;j<=2;j++){
    const ripple=swayAt(phase,1.75+.57*j);
    const x=-139+j*11+13*ripple,y=13*j+33*t+21*ripple;
    hook(j%2?'#615570':coal,23,-33,10*j,-98,15*j+23*t,x,y);
    if(phase!==undefined){
      const u=cycleProgress(phase,1.23*j),r=3.6*Math.sin(Math.PI*u);
      if(r>.1)fleck(ember,x-35*u,y+8*j*u,r);
    }
  }
  b(fur,-86,0,-52,-47,-12,-26,24,-52,70,0,24,52,-12,26,-52,47);
  pair(()=>{
    for(let i=0;i<3;i++)hook(mist,8,13-i*14,14,-15-i*16,39,-42-i*10,25);
    hook('#272530',21,38,19,-3,59,-52,40);
    hook(fur,17,40,30,1,53,-23,44);
  });
  at(51,0,.18*t,()=>{
    pair(()=>{
      p(coal,-12,9,4,31,-28,66,-20,39,-40,43);
      hook('#9d5258',8,-9,20,-9,31,-23,54);
    });
    b('#3c3547',-24,0,-5,-36,27,-23,80,-13,80,13,27,23,-5,36);
    pair(()=>{
      hook(mist,9,0,24,21,29,43,9);
      const flare=pulseAt(d.phase,3.7,6);
      fleck(ember,20,16,7+2*t+3*flare);halo(ember,20,16,22+6*t+21*flare);
      hook(bone,6,43,14,57,28,66,14);
    });
    e('#181724',72,0,8,11);l(fur,4,38,0,54,0);
  });
}
function famine(d:Brush){
  const {t,bone,at,pair,e,oval,p,b,l,cord,hook,fleck}=d;
  const beat=d.stride??d.phase;
  const inhale=pulseAt(d.phase,1.84,3),scent=pulseAt(d.phase,4.35,6);
  pair(s=>{
    const hand=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const heel=d.stride===undefined?undefined:footfall(d.stride,s,1,.7);
    const x=64+(hand?41*hand.reach:beat===undefined?s*t*22:9*inhale-6*s*scent);
    const y=88-19*(hand?.lift??0)+6*inhale;
    const back=heel?29*heel.reach:beat===undefined?s*16*t:0;
    cord('#6b727a',14,-14,16,-84+(heel?.reach??0)*12,48,-78+back,64-12*(heel?.lift??0));
    cord('#877c81',19,-9,27,19*(hand?.reach??0),89,x,y);
    oval(silver,x,y,15,21);
    for(let i=-1;i<=1;i++)hook(bone,8,x+4,y+i*13,x+39,y-4+i*17,x+46,y-18+i*16+8*inhale);
  });
  b('#655565',-94,0,-73,-32,-34,-17,-4,-47,48,0,-4,47,-34,17,-73,32);
  pair(()=>{
    for(let j=0;j<4;j++){
      const expand=12*pulseAt(d.phase,1.45+.19*j,3)+5*swayAt(d.stride,.32*j);
      hook('#a0a1a7',9,-62+15*j,6,-69+16*j,32+expand,-45+15*j,19+expand*.63);
    }
    for(let i=0;i<3;i++)hook(silver,18,5,12+i*9,-37,35+i*15,-71-i*16,22+i*16+t*10+9*swayAt(beat,i*.67));
  });
  at(17+10*scent,0,.1*t+.22*scent+.08*swayAt(d.stride,1.15),()=>{
    pair(()=>{
      cord('#c3b398',10,4,13,11,56,-35,93,-114,118);
      for(let i=0;i<4;i++)hook(bone,9,6-24*i,55+i*17,29-i*24,68+i*20,18-i*25,97+i*14);
      hook(bone,10,-105,115,-129,125,-139,144);
      hook('#aa957c',6,-34,93,-81,91,-94,78);
    });
    p('#dddac6',-33,0,-12,-32,24,-39,35,-21,67,-11,74,0,67,11,35,21,24,39,-12,32);
    pair(()=>{
      e('#392134',23,20,13,8,-.72);fleck('#f1534b',27,19,4);
      for(let i=0;i<3;i++)hook(bone,4,42+i*7,13,50+i*7,23,53+i*7,16);
      hook('#bcdcec',6,69,5,93,27,131+15*t+20*pulseAt(d.phase,3,6),9+8*t);
    });
    p(coal,55,0,67,-6,67,6);l('#969699',3,-18,0,0,4,14,-2,36,0);
  });
}
function roc(d:Brush){
  const {t,bone,gold,glow,at,pair,oval,b,l,cord,hook,fleck}=d;
  const wing=wingBeat(d.phase,3,.91);
  pair(()=>{
    for(let j=0;j<4;j++)hook(j%2?rust:earth,22,-19,6*j,-79,13*j,-126+8*j+8*wing.bank,18*j+5*j*wing.fan);
    at(15,13,(d.phase===undefined?.22*t:.24*wing.sweep)-.1,()=>{
      for(let j=0;j<8;j++){
        const x=24-22*j+wing.tip*(17+1.8*j),y=191-7*j-1.9*j*j+wing.fan*(11-j);
        // Wide vanes, split tips and a chestnut terminal band on each primary.
        const a=17-8*j,bx=12-14*j,by=137-j*9;
        b('#603831',a-12,51,bx-16,by,x-8,y-4,x+6,y+4,x+14,y-20,bx+15,by,a+14,45);
        b(j%2?rust:amber,a-12,58,bx-15,by,x+4,y-33-j*2,bx+12,by,a+12,54);
        l('#efbb76',2.5,a,58,bx,by,x+1,y-19);
      }
      b('#995031',-51,0,32,-20,56,74,38,135,7,78,-53,94,-75,42);
      for(let j=0;j<4;j++)b('#b46230',13-15*j,12,41-18*j,51,35-24*j,88-j*8,4-23*j,75-j*8,-3-19*j,28);
      for(let j=0;j<4;j++)hook(amber,11,19-18*j,7,44-19*j,55,19-24*j,90-j*8);
      hook('#ecc078',12,25,-1,57,58,39,101);
    },1-.12*wing.fold,1-.43*wing.fold);
    const tuck=16*wing.fold;
    cord(amber,13,23,15,72-tuck,47-tuck*.6);
    for(let j=-1;j<=1;j++)hook(bone,8,67-tuck,47+7*j-tuck*.6,95-tuck,58+13*j-tuck*.6,105-tuck,38+11*j-tuck*.6);
  });
  oval(earth,-12,0,64,35);
  pair(()=>{hook(rust,19,26,18,-4,43,-79,18);hook(gold,8,16,9,-20,33,-55,17)});
  for(let i=-2;i<=2;i++)hook(bone,19,39,9*i,-8,12*i,-35,18*i+8*t);
  oval('#f3cf93',46,0,26,26);
  pair(()=>{hook(earth,10,64,10,39,24,18,12);fleck(glow,52,15,5)});
  hook('#de8833',21,63,0,103,-8,99,17);
}
function barrowKing(d:Brush){
  const {t,at,pair,e,oval,p,l,cord,hook,fleck,gem,halo}=d;
  const stone='#646d71',rune='#81e1df';
  const {stride,phase}=d;
  pair(s=>{
    const step=stride===undefined?undefined:golemStep(stride,s);
    const wake=pulseAt(phase,3.1+s*.81,5);
    const x=44+(step?28*step.swing:18*s*t-14*wake);
    const heel=step?-38+37*step.reach:-71,h=step?49-15*step.lift:36+s*t*10;
    cord(iron,30,-4,20,-54,35,heel,h);
    if(step)oval(iron,heel,h,30,17);
    cord(stone,37,-6,39,-11,81,x,88);
    p(iron,x-25,67,x+16,68,x+27,98,x+3,113,x-26,106);
    p('#687379',x-17,73,x+12,75,x+15,97,x-16,101);
    l(brass,4,x-18,67,x-22,102);l('#9fadaa',3,x-12,78,x+12,79);
    for(let j=0;j<4;j++)l(stone,6,x+16,73+9*j,x+26,74+9*j);
    // Plates, rune cuts and the two projecting spurs move as one slab.
    const load=step?step.settle:wake;
    at(step?9*step.swing:-5*wake,10*load,.1*load,()=>{
      p(stone,-61,33,-31,17,5,37,9,85,-18,99,-54,81);
      l('#94a6ab',6,-55,34,-49,76,-18,91,2,81);
      l(rune,4,-39,50,-15,57,-38,69,-20,75,-20,47);
      if(load>.01){halo(rune,-27,61,37*load);l('#e9fffa',3*load,-39,50,-15,57,-38,69,-20,75,-20,47)}
      for(let j=0;j<2;j++)hook(iron,15,-37-j*6,53+17*j,-74,51+20*j,-90+j*6,61+31*j);
    });
  });
  for(let j=0;j<3;j++){
    const x=-70+j*27;
    p('#475153',x,0,x+7,-41,x+35,-48,x+23,0,x+35,48,x+7,41);
    l('#909999',4,x+7,-39,x,0,x+7,39);
  }
  const rise=pulseAt(phase,4.83,5);
  at(32+12*rise,0,.11*t,()=>{
    oval('#3c494f',0,0,40,39);
    p('#919c93',-13,-27,22,-32,43,-19,51,0,43,19,22,32,-13,27);
    pair(()=>{
      e('#222432',25,16,14,10,-.45);fleck(rune,29,15,7);halo(rune,29,15,19);
      p(iron,-26,22,18,28,51,22,24,42,-24,34);
      hook(brass,14,-10,29,-46,79,-81,52);
    });
    for(let i=-2;i<=2;i++)p('#beb9a3',39,6*i,50,6*i-2,55+4*t,6*i+2,43,6*i+4);
    p(iron,-52,0,-24,-36,10,-35,24,0,10,35,-24,36);
    l(brass,7,-48,0,18,0);gem(rune,-7,0,10);
    if(rise>.01)halo(rune,-7,0,41*rise);
  },1.16);
}

// The horn watch and the storm court share wool, brass and peened steel.
// An open hood marks a sleeper. The awake thegn wears a closed ridge helm.
function thegn(d:Brush,awake:boolean){
  const {t,bone,gold,at,pair,e,oval,p,b,l,cord,hook,fleck,halo}=d;
  const robe=awake?'#395380':'#6c6377';
  const {stride,phase}=d;
  const nod=awake?0:pulseAt(phase,2.7,3)-.52*pulseAt(phase,3.85,14);
  const charge=awake?pulseAt(phase,2.45,6):0;
  const reach=(s:number)=>stride===undefined?s*t*13+9*charge-12*nod:18*golemStep(stride,s).swing;
  const gripY=56+9*nod-8*charge;
  pair(s=>{
    const step=stride===undefined?undefined:golemStep(stride,s);
    oval(iron,-28+(step?33*step.reach:t*s*20),step?45-11*step.lift:38,25,15);
    const x=52+reach(s);
    cord(robe,24,-4,31,12,58,x-3,gripY+1);
    oval(iron,x,gripY,16,18);l(brass,5,x-18,gripY-16,x-18,gripY+14);
  });
  if(awake){
    const hem=16*swayAt(stride,1.45);
    p(robe,3,-44,-110,-51+hem,-94,-22+hem,-128,-18+hem,-103,3+hem,-112,38+hem,-27,40,26,27);
    pair(s=>hook('#7195c6',10,-9,7,-64,12,-100,28+t*6+s*hem));
    at(50+reach(1),gripY,t*.19+.37*charge,()=>{
      cord(iron,8,-59,0,67,0);p(silver,49,-19,83,-15,91,0,83,15,49,19);
      l(ice,5,64,-14,77,0,66,15);halo(ice,78,0,28);
      const arc=charge+.42*pulseAt(stride,2,5);
      if(arc>.01){
        const bend=8*swayAt(phase??stride,2.3);
        halo(ice,71,0,49*arc);
        l('#ecffff',4*arc,64,-14,46,-35*arc,32+bend,-7,19,-18*arc,7,0);
        l(ice,3*arc,66,15,55,32*arc,47-bend,12,36,19*arc,24,0);
      }
    });
  }else{
    b(robe,30,0,-32,-53,-98,-41,-103,0,-98,41,-32,53);
    pair(()=>{l('#ab998c',4,-78,35,-86,18,-84,0);hook('#534d66',13,10,17,-31,48,-73,24)});
    at(52+reach(1),gripY,.12*t+.42*nod+.19*swayAt(stride,1.06),()=>{
      hook(bone,29,46,9,-2,-20,-52,26);oval(brass,44,9,8,17,-.4);e(earth,47,9,5,12,-.4);
    });
  }
  pair(()=>{
    p(awake?silver:'#887e8e',-44,30,-14,19,19,38,7,70,-29,67);
    l(brass,5,-38,29,-26,61,6,65);fleck(gold,0,51,5);
  });
  at(20+7*t-14*nod,8*nod,.11*t+.22*nod-.15*charge,()=>{
    if(awake){
      oval(iron,5,0,33,35);pair(()=>{l(coal,10,11,23,25,8);fleck(ice,21,14,5)});
      p('#95aabe',-44,0,-10,-37,24,-29,14,-14,39,0,14,14,24,29,-10,37);
      l('#d9e6e6',6,-35,0,29,0);hook(brass,10,4,0,-38,9,-73,0);
    }else{
      oval('#82798b',0,0,36,33);oval('#332d42',15,0,18,28);
      pair(()=>{hook('#ad9ea3',11,30,26,1,34,-13,17);l('#c7ad7a',3,21,8,24,16,22,20)});
      l('#5c4f60',3,-30,0,-9,-3,-4,5);
    }
  });
}
function conductor(d:Brush){
  const {t,pair,oval,p,l,halo}=d;
  const charge=pulseAt(d.phase,2.8,6),pulse=8+4*t+27*charge;
  oval('#594b4a',-24,0,49,39);
  p('#5c89a5',-64,-24,8,-21,54,-12,54,12,8,21,-64,24);
  l('#c4e3f4',7,-59,-15,41,-7);
  for(const x of [-50,-10,26]){
    const spark=pulseAt(d.phase,1.85+x*.02,8);
    l(brass,9,x,-23,x-7,0,x,23);
    if(spark>.01)halo(ice,x,0,45*spark);
  }
  p('#96daff',23,0,44,-24,68,-18,95,0,68,18,44,24);
  p('#efffff',31,0,58,-11,93,0,58,7);
  pair(()=>{l(ice,4+5*charge,57,15,47,32+pulse,27+13*charge,28,4,42+pulse)});
  halo(ice,60,0,31+pulse);
}
function elder(d:Brush,storm:boolean){
  const {t,dark,bone,gold,glow,at,pair,e,oval,p,b,l,cord,hook,fleck,gem,halo}=d;
  const robe=storm?'#4e729e':'#858795',wool=storm?'#bccfe2':'#cec9bc';
  const call=storm?0:pulseAt(d.phase,3.1,3);
  const light=storm?0:pulseAt(d.phase,4.02,5)+.28*pulseAt(d.stride,2.8,2);
  const hand=(s:number)=>{
    if(storm)return 44+16*t*s+23*pulseAt(d.phase,2.8,4);
    if(d.stride!==undefined)return 44+20*golemStep(d.stride,s).swing;
    return 44+16*t*s+(s<0?33*call:12*light);
  };
  if(!storm)processionStep(d,iron,50);
  pair(s=>{
    const x=hand(s),y=71+(s<0?3*call:0);
    cord(robe,33,-19,39,6,76,x,y);
    oval(silver,x,y,19,18);l(brass,6,x-17,y-17,x-17,y+17);
    b(wool,26,23,-25,18,-51,44,-27,81,-6,87,15,69);
    l(robe,5,-41,39,-22,74,0,78);gem(storm?ice:gold,-6,60,9);
  });
  if(storm){
    pair(()=>{
      p('#364e76',11,9,-45,19,-111,60+21*swayAt(d.phase,.67),-95,27,-138,9+17*swayAt(d.phase,1.55),-18,-7);
      l(blue,6,-26,18,-50,30,-103,50);
      const arc=pulseAt(d.phase,2.8,5);
      l(ice,3+6*arc,-9,33,-36,58,-68+13*arc,45,-77,66,-109,75+15*t+23*arc);
    });
    oval(blue,-36,0,55,35);
  }else{
    b(robe,-74,-43,-4,-47,30,0,-4,47,-74,43,-90,0);
    pair(()=>hook(wool,15,2,11,-47,41,-73,22));
    at(hand(1),72,.23*t+.3*light,()=>{
      cord('#875635',10,-111,0,70,0);oval(brass,77,0,21,16);fleck(glow,82,0,10+4*light);halo(gold,82,0,29+44*light);
      if(light>.01)d.ring(glow,3*light,77,0,20+11*light);
    });
    at(hand(-1)+23*call,-71+13*call,-.23*t-.37*call,()=>{
      hook(bone,45,27,-15,-45,-32,-81,20);
      oval(brass,25,-14,13,25,-.1);oval(earth,28,-14,8,19);e(dark,31,-14,4,12);
      const phase=d.phase;
      if(phase!==undefined)at(31,-14,0,()=>soundWaves({...d,phase:phase-.44},'horn',0,glow),.74);
    });
  }
  at(storm?31:23,-4*call,.1*t-.17*call,()=>{
    for(let j=-3;j<=3;j++)hook(wool,18,16,9*j,49,17*j,storm?79-9*Math.abs(j):61-4*Math.abs(j),12*j+t*5);
    oval(storm?'#5e7498':'#b7a18b',-1,0,34,31);
    pair(()=>{
      hook('#282a3d',16,-7,26,14,28,24,6);
      hook('#f0eee1',10,18,7,3,25,-33,28);hook(wool,10,24,6,43,17,53,28);
    });
    if(storm){
      pair(()=>hook('#8ebadd',14,1,16,-9,52,-43,68));
      gem(ice,-5,0,10);halo(ice,-5,0,23+42*pulseAt(d.phase,2.8,5));
    }else{
      oval('#d5d2ca',-10,0,21,23);
      l(bone,5,-21,-11,-9,0,-18,12);
    }
    pair(()=>{e(coal,16,17,11,8,-.48);fleck(storm?ice:glow,18,16,6)});
    oval(storm?blue:'#ae8271',28,0,10,9);
  });
  if(storm)attach(d,'stormcrown_caller');
}
study('shelf_lurker','Mass','shelf ambusher','stone lip and sticky tongue',29,shelf);
study('hunt_chimera','Beast','threefold quarry','lion and two living grafts',26,lion);
study('chimera_goat_head','Beast','blessing goat','gilt arc and horn ridges',12,goat);
study('chimera_serpent_tail','Beast','venom viper','slit pupils and flicking tongue',11,viper);
study('hunt_knucker','Coiled','river wyrm','frilled jaws and trailing barbels',41,d=>wyrm(d,3),(d,i,tip)=>segment(d,i,tip,3));
study('hunt_barghest','Beast','spectral hound','ember eyes and fraying pelt',32,blackDog);
study('hunt_wendigo','Beast','starving hunter','rimed antlers and exposed ribs',39,famine);
study('hunt_roc','Winged','quarry eagle','wing fingers and ivory hackles',83,roc);
study('hunt_draugr','Upright','barrow colossus','runic pauldrons and grave mask',67,barrowKing);
study('sleepless_warden','Upright','horn watch','watch horn and beacon staff',54,d=>elder(d,false));
study('horn_thegn','Upright','dozing sentry','deep cowl and horn',30,d=>thegn(d,false));
study('stormcrown_caller','Upright','storm caller','forked mantle and conductor',22,d=>elder(d,true));
study('levin_rod','Fixture','conductor','bronze bands and levin tip',12,conductor);
study('levin_thegn','Upright','storm guard','crested steel and blue cloak',32,d=>thegn(d,true));
