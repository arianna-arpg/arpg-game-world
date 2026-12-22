import {wingBeat} from './wingMotion';
import {swimLine,hoofStep,pulseAt,swayAt} from './livingMotion';
import {study} from './passTen';
import type {Brush} from './portraitInk';
import {feet} from './snowfieldStudies';
const jade='#47877c',pool='#83bbaa',aqua='#a1eadb',white='#ecf9ef',slate='#395962',chalk='#dfcea4',silt='#b29668',copper='#ac623b',ink='#253942';
function moth(d:Brush){
  const {t,at,pair,e,oval,b,l,hook,fleck}=d;
  const w=wingBeat(d.phase,5,.2);
  pair(s=>{
    hook(chalk,5,38,10,59,59,102,46+t*11*s+9*w.tip);
    at(16,13,d.phase===undefined ? .23*t : .31*w.sweep+.08*s*w.bank,()=>{
      at(0,0,.19*(w.tip-w.sweep),()=>{
        b(chalk,9,2,-32,101,-87,91,-71,43,-77,14);
        hook(white,7,-65,62,-75,99,-119+17*w.tip,97+12*w.fan);
      },1,1-.19*w.fold);
      b(white,19,-12,60,91,28,113,-49,88,-35,51,-7,-4);
      l('#cbbd99',5,34,78,16,74,-1,86,-16,75,-33,76);
      oval('#bbc7be',2,52,11,9);e(white,4,54,6);
    },1,1-.47*w.fold);
  });
  oval('#bcad83',-17,0,51,14);oval(white,21,0,22,19);pair(()=>fleck(slate,33,12,5));
}
function gull(d:Brush){
  const {t,gold,at,pair,oval,p,b,l,hook,fleck}=d;
  const w=wingBeat(d.phase,4,.82);
  pair(s=>{
    b(white,-34,2,-128,35+11*w.fan+9*s*w.bank,-87,4,-98,-6+9*s*w.bank);
    at(5,11,d.phase===undefined ? .24*t : .28*w.sweep+.08*w.bank*s,()=>{
      for(let j=0;j<4;j++)hook(slate,15,15-j*10,63,-9-j*9+15*w.tip,137-9*w.fold,-62-j*16+(23-3*j)*w.tip,158-j*16-17*w.fold);
      b('#c3d2d8',-32,-1,40,-11,41,89,-61+19*w.tip,146-16*w.fold,-29,78,-55,46);
      hook(white,14,24,0,48,77,-32+13*w.tip,114-10*w.fold);l(white,6,-16,6,-35,40,-5,82);
    },1,1-.35*w.fold);
  });
  oval(white,-4,0,78,22);oval(white,49,0,26,21);
  p(gold,64,-8,106,-3,91,6,64,9);pair(()=>fleck(ink,58,13,4));
}
function brood(d:Brush,mother:boolean){
  const {t,glow,at,pair,oval,b,l,cord,hook,fleck}=d;
  if(mother){
    pair(s=>{for(const i of [-1,1]){
      const step=d.stride===undefined?undefined:hoofStep(d.stride,s,i===1);
      const reach=step?step.reach:d.phase===undefined?s*t:0;
      const x=53*i,h=66-12*(step?.lift??0),knee=x+10*(step?.reach??0);
      cord(jade,11,23*i,20,knee,h);hook(pool,10,knee,h,knee-16,h+25,x+25*reach,h+32-18*(step?.lift??0));
    }});
  }else{
    const fin=swayAt(d.phase??d.stride,1.2);
    hook(pool,22,-35,0,-69,16,-109,t*45);pair(s=>hook(aqua,10,-62,t*4,-112,33,-126,37+t*32+24*s*fin));
  }
  pair(()=>{
    for(let j=0;j<3;j++)hook(pool,18,9-j*17,23,-19-j*13,69,-55-j*12,48+t*14+14*swayAt(d.phase??d.stride,j*.85));
  });
  oval(jade,-16,0,69,mother?58:39);
  if(mother){
    pair(s=>{for(let i=0;i<3;i++){
      const lag=i*.8+s*1.57,stir=pulseAt(d.phase,lag,8);
      const x=i*24-52+3*swayAt(d.stride,lag),y=26+i%2*11+5*swayAt(d.stride,lag+.73)-3*stir;
      oval('#daeee0',x,y,15+1.4*t);fleck(pool,x+3-4*stir,y,7+stir);
    }});
    l('#92c5ab',8,-73,0,2,0);
  }
  at(mother?47:30,0,.17*t,()=>{
    b(pool,-39,0,-15,-41,35,-28,53,0,35,28,-15,41);
    pair(()=>{l('#4c9386',6,8,30,-13,32,-19,21);oval(ink,23,18,10,8);fleck(glow,25,17,6)});
    l(slate,4,35,-14,42,0,35,14);pair(()=>hook(chalk,5,33,10,44,16,47,8));
  });
}
function lamprey(d:Brush){
  const {t,at,pair,oval,ring,l,cord,hook}=d;
  const flare=pulseAt(d.phase,1.83,3),flick=swayAt(d.stride??d.phase,1.6);
  const y=43+t*46;
  cord('#4c7989',31,41,0,-11,12,-80,-y,-126,-7,-146,39);
  hook('#6ba3aa',29,-143,29,-158,73,-112+22*flick,87+21*t);
  pair(()=>hook('#81c0bd',16,21,14,-15,65,-57,51+t*12));
  oval('#466c7a',29,0,52,36);
  for(let i=0;i<5;i++)l(slate,4,-8+10*i,-16,-12+10*i,0,-8+10*i,16);
  at(66,0,.18*t,()=>{
    oval('#af7873',0,0,34,42);oval('#39212e',3,0,27,34);
    for(let j=0;j<13;j++)at(3,0,j*.483-.2*flare,()=>hook(chalk,7,28,0,18,3,14+t*4+5*flare,2));
    ring('#a35d66',4,2,0,9+t*3+5*flare);
  });
}
function snail(d:Brush){
  const {t,pair,oval,b,l,cord,fleck,gem}=d;
  const push=swayAt(d.stride,1.2);
  b('#7db6b1',-109+10*push,3,3,-41,65,-26,93-9*push,0,65,26,3,41,-75,32+t*14);
  pair(s=>{
    const x=91+12*s*t-10*push+6*swayAt(d.phase,.8*s);
    cord(pool,8,57,12,x,44);oval(aqua,x,44,9);fleck(ink,x+4,46,5);
  });
  oval('#c0dfd6',-14,0,62,52);
  l('#60848c',9,17,40,-45,56,-75,2,-54,-44,12,-54,42,-3,2,29,-46,22,-40,-16,-12,-22,0,1,-18,5);
  for(const [x,y,a,r] of [[-42,-40,.78,37],[-8,-50,1.49,28],[-59,31,-.77,28],[-70,-8,.12,37]]){
    const light=pulseAt(d.phase,x*.04+y*.012,6);
    gem('#7cabca',x,y,r,a);gem('#e8faff',x,y,(.57+.37*light)*r,a);
  }
  fleck('#f5fae3',-17,5,6+2*t);
}
function minnow(d:Brush){
  const {t,glow,at,pair,e,oval,b,l,hook,fleck,phase,stride}=d;
  const beat=stride??phase;
  const line=(x:number)=>swimLine(beat,44-x,176,stride===undefined?26:52);
  const root=line(-41),tip=line(-133),fin=line(26);
  const tailAngle=beat===undefined?.56*t:Math.atan2(root.y-tip.y,92);
  at(-41,root.y,tailAngle,()=>pair(()=>{
    const fan=7*swayAt(beat,2.85);
    b(jade,12,1,-71,-7,-92,56+fan,-18,19);
    hook(aqua,8,-23,3,-38,6,-76,39+.69*fan);
  }));
  pair(s=>{
    const stroke=12*swayAt(beat,.48*s);
    hook(jade,12,26,24+s*fin.y,1,48+stroke,-46,46+stroke+s*line(-46).y);
  });
  b(pool,-81,line(-81).y,-5,-43+line(-5).y,53,-30,86,0,53,30,-5,43+line(-5).y);
  for(let i=0;i<3;i++){
    const x=-16+i*20,middle=-35+i*21,band=line(x);
    const cross=24*Math.sin(band.turn);
    l('#375b64',8,x+cross,-24+band.y,middle,line(middle).y,x-cross,24+band.y);
  }
  pair(()=>{oval(ink,52,19,11);fleck(glow,55,18,7)});
  e(aqua,72,0,7,9+2*pulseAt(phase,2.6,6));
}
function cinder(d:Brush){
  const {t,at,pair,oval,p,b,l,hook,fleck,halo}=d;
  feet(d,'#7e4b37',57,38,13,26,true,.54);
  at(-51,0,.47*t+.25*swayAt(d.phase??d.stride,1.14),()=>{hook('#473339',32,0,0,-52,18,-87,3);hook(copper,14,-43,6,-78,23,-100,-11)});
  oval('#5c423c',-7,0,68,32);
  pair(()=>{
    for(let j=0;j<4;j++){
      const coal=pulseAt(d.phase??d.stride,1.3+j*.67,5);
      hook(j%2?'#864739':'#442f33',18,33-j*15,17,1-j*12,49+9*coal,-32-j*10,28+11*coal);
      if(coal>.01)hook('#ff9746',7*coal,19-j*15,33,1-j*12,42+7*coal,-32-j*10,28+11*coal);
    }
    hook('#df7940',9,28,14,7,31,-41,16);
  });
  at(46,0,t*.17,()=>{
    pair(()=>{
      p('#543b37',10,12,-19,68,-22,24,-7,3);
      hook('#b56b50',13,1,21,-11,31,-17,60);
    });
    b('#775142',-18,0,-5,-29,31,-24,76,0,31,24,-5,29);
    pair(()=>{l('#3e3037',11,3,21,33,8);fleck('#ff9e3a',19,16,6);halo('#fb5712',17,15,15+8*pulseAt(d.phase,1.2,3))});
    oval('#40292e',65,0,7,9);
  });
}
function bladder(d:Brush){
  const {t,at,e,oval,ring,hook,halo}=d;
  const vent=pulseAt(d.phase,4.15,10);
  for(let j=0;j<9;j++)at(0,0,.698*j,()=>{
    const recoil=10*pulseAt(d.phase,4.41+.15*j,11);
    hook('#93633b',13,37,0,84,-32,101+10*Math.sin(j*3)+recoil,17+6*t-recoil);
    hook(silt,7,53,0,79,-5,81,24);
  });
  const k=d.phase===undefined?1+.13*t:1+.15*pulseAt(d.phase,3,2)-.12*vent;
  at(0,0,0,()=>{
    oval('#aa7146',0,0,67,64);oval('#de9045',-6,-7,55,53);
    for(let j=0;j<6;j++)at(0,0,j*1.047,()=>hook('#f1bc74',12,13,0,57,-13,49,38));
    oval(copper,7,-2,23);ring(chalk,6,7,-2,17);e('#653633',7,-2,d.phase===undefined?11+5*t:6+10*vent);
    halo('#ffb137',-14,0,54+40*vent);
  },k);
}
function geyser(d:Brush){
  const {t,at,pair,oval,ring,p,b,l,hook,fleck,gem,halo}=d;
  // Travertine shelves girdle the rear. The opening faces forward and
  // heaves up out of the vent, with twin hinged fang plates on its rim.
  oval(slate,-17,0,81,82);
  pair(s=>{
    for(let j=0;j<5;j++){
      const x=-66+22*j,y=46+22*Math.sin(j*.8);
      b(j%2?jade:pool,x+26,y-34,x+24,y+7,x-24,y+39+s*6*t,x-13,y-16);
      hook('#b3e0cb',11,x+18,y-9,x-15,y+28,x-45,y+25);
    }
    for(let j=0;j<3;j++)gem(j%2?chalk:pool,-75+j*17,19+j*18,39-j*3,-.39-j*.18);
    for(let j=0;j<2;j++)hook('#addec9',8,-25,33+j*12,-138,89,-118-j*17,13+t*28);
  });
  oval('#548f89',3,0,72,79);
  pair(()=>{for(let j=0;j<3;j++)hook('#a8ddc8',9,-46+j*10,13,-32+j*9,42,-43+j*13,52)});
  pair(()=>{
    oval(slate,5,58,18,13,-.28);fleck('#ffcc7b',9,58,9);
    l(aqua,4,-23,48,-11,65,6,70);
  });
  const vent=pulseAt(d.phase,2.13,5),snap=pulseAt(d.phase,3.24,14);
  at(51+12*t+12*vent,0,0,()=>{
    oval('#9ddbc6',0,0,56,63);ring('#d4f5da',6,0,0,49,57);
    at(0,0,0,()=>{
      b('#233641',-56,-15,-13,-63,39,-41,52,0,39,41,-13,63,-56,15);
      for(let q=0;q<3;q++)ring(['#41858a','#459fa1','#82e5ce'][q],5,-2+q*3,0,29-q*9,33-q*10,.21*t+(d.phase??0)*(q+1),-1.8+q*2,3.5+q*2);
      pair(()=>at(0,8*vent-9*snap,.29*vent-.23*snap,()=>{
        p(chalk,-42,16,-25,38,3,49,-11,21,-17,32,-27,12,-31,24);
        for(let j=0;j<3;j++)hook(white,9,9+12*j,43-j*8,10+11*j,29-j*9,4+12*j,24-j*7);
      }));
      halo(aqua,5,0,24+9*t+32*vent);
    },1,.81+.17*t+.17*vent-.36*snap);
  });
}
function crone(d:Brush){
  const {t,pair,ring,p,b,l,cord,hook,fleck}=d;
  const kelp='#547e71',veil='#78afa0',phase=d.phase;
  const rise=pulseAt(phase,2.25,3),turn=-.24+.33*swayAt(phase,.55);
  const rx=41+12*rise,ry=62+9*swayAt(phase,1.86);
  for(let j=-3;j<=3;j++){
    const drift=swayAt(phase,.49*j+1.32);
    hook(j%2?kelp:slate,21,6,9*j,-67,18*j+13*t,-123+j*j*5+12*drift,23*j+33*t+23*drift);
  }
  pair(s=>{
    const h=14*rise+6*swayAt(phase,s);
    cord(kelp,14,0,25,1,74,54+s*19*t,65+h);
    for(let j=-1;j<=1;j++)hook(chalk,5,49+19*s*t,65+h+j*5,82+s*12*t,57+h+j*14,88+14*s*t,72+h+12*j);
    hook(ink,11,-15,11,-74,67,-82,53);
    hook(veil,11,-1,28,-38,109,-112,74+t*s*17);
  });
  ring('#a6c6bb',14,5,0,rx,ry,turn);
  if(phase!==undefined)d.at(5,0,turn,()=>{
    ring('#508e94',7,0,0,rx,ry);
    // Beads follow the deforming ellipse. The outer foam runs ahead.
    for(let i=0;i<3;i++){
      const a=phase*2+i*2*Math.PI/3;
      ring(white,3,0,0,rx+4,ry+4,0,a-.61,a);
      ring(aqua,4,0,0,rx-3,ry-3,0,a-.21,a+.27);
      fleck(white,rx*Math.cos(a),ry*Math.sin(a),6+2*Math.sin(phase+i));
      const lift=13*pulseAt(phase,1+i*2);
      fleck(aqua,(rx+10+lift)*Math.cos(a+.13),(ry+10+lift)*Math.sin(a+.13),3+lift*.15);
    }
  });
  p(kelp,32,33,-22,27,-63,0,-21,-40,38,-18);
  b(ink,11,-33,46,-19,54,4,35,26,7,25,-9,0);
  pair(()=>{hook(veil,11,46,19,26,42,-36,16);fleck('#b3f0c8',25,12,5);l('#8dada1',2,33,20,42,13)});
  hook(chalk,8,28,0,50,2,52,12);
  ring(aqua,4,5,0,rx,ry,turn,-1.4,1.05);
}
study('spring_moth','Winged','spring moth','ivory eyespots and swallow tails',8,moth);
study('scald_gull','Winged','spring gull','bright mantle and ink tips',14,gull);
study('brood_matron','Beast','brood wader','paired banks of eggs',33,d=>brood(d,true));
study('scald_spawn','Beast','fresh hatchling','fin fringe and forked tail',10,d=>brood(d,false));
study('vent_lamprey','Beast','vent lamprey','coiled body and rasp disc',17,lamprey);
study('prism_snail','Beast','prism snail','spiral of crystal spires',21,snail);
study('kettle_minnow','Beast','runoff fish','banded flank and split fin',8,minnow);
study('cinder_jackal','Beast','char scavenger','flame mane and coal snout',21,cinder);
study('kettle_bladder','Fixture','rooted polyp','amber pressure bladder',21,bladder);
study('geysermaw','Mass','vent dweller','swirling throat and hinged teeth',70,geyser);
study('cistern_crone','Upright','scalded naiad','cowl and ring of suspended water',25,crone);
