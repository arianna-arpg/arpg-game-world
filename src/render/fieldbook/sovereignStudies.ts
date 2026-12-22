import {hoofPose} from './herdMotion';
import {cycleProgress,flagFold,footfall,processionStep,pulseAt,swayAt} from './livingMotion';
import {study} from './passEight';
import type {Brush} from './portraitInk';
import {atlas} from './portraitInk';
import {next} from './pageForty';
import {fittings} from './processionStudies';
import {chain,folio} from './omensStudies';

const bark='#81533c',leaf='#649550',copper='#af6e45',silver='#98a8ad',steel='#596071',blood='#892c48',mauve='#735278',ice='#aff3ff',night='#383047',lapis='#32647f';
function skull(d:Brush,x:number,y:number,r:number){
  const {t,dark,bone,at,pair,e,p,b,l,fleck}=d;
  at(x,y,.09*t,()=>{
    b(bone,-41,0,-21,-38,19,-34,27,-19,43,-14,43,14,27,19,19,34,-21,38);
    pair(()=>{e(dark,13,14,12,9,-.37);fleck(ice,16,14,4);l('#a28c77',3,34,9,42,9)});
    p(dark,21,0,30,-4,30,4);l('#bbab93',3,-29,-7,-13,-1,-18,4,-7,12);
  },r);
}
function host(d:Brush,n:number){
  const {t,dark,bone,gold,pair,e,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const queen=n===2,robe=queen?mauve:night;
  const phase=queen?d.phase:d.phase??d.stride;
  const toll=n===0?pulseAt(phase,2.67,6):0;
  const veil=(i:number)=>swayAt(phase,i*.64);
  if(n){
    pair(s=>{
      b(robe,13,0,18,60,-41,72,-122,55+s*(22*t+14*veil(2)),-99,9,-121,0);
      l(queen?'#ba8ab9':gold,5,2,53,-42,65,-106,46+s*(17*t+11*veil(2)));
      if(queen){
        for(let i=0;i<3;i++)hook(i%2?'#9276ac':'#d9bdd8',12,3,25,-60,67+i*30,-137+i*15+11*veil(i),63+i*14+s*(21*t+24*veil(i+3)));
        hook('#cca9ca',21,-9,5,-74,24,-144,4+s*(13*t+23*veil(4)));
      }
    });
  }
  pair(s=>{
    const lift=swayAt(phase,s>0?.73:queen?2.37:3.87);
    const x=45+17*t*s+8*lift,y=(n?71:88)+14*lift;
    cord(bone,n?11:16,-27,19,-39,y,4,y+7);
    cord(bone,n?10:14,0,y+6,x,y);
    if(!n)cord('#ac987e',6,0,y+18,x,y+10);
    oval(bone,x,y,14,15);
    for(let i=-1;i<3;i++)hook(bone,7,x+3,y+i*7-3,x+29,y+11*i,x+30,y+5*i-3);
    if(!n){
      const step=16*s*swayAt(d.stride,1.51);
      cord('#ac927a',9,-38,52,-16,76);
      cord(bone,16,-39,15,-74+step*.5,28,-69+step,56+t*s*7);
      skull(d,-38+4*lift,69+5*toll,.45);
    }
    if(n){
      if(queen){
        chain(d,x,y,3,.04);
        const flare=pulseAt(phase,s>0?2.5:4.14,6);
        d.at(x+20,y,.21*lift,()=>{
          p(night,0,-17,28,-19,41,0,28,19,0,17);
          fleck('#b0e6ff',19,0,12+6*flare);halo('#8fbbff',19,0,30+43*flare);
        });
      }else{
        // Swing each bell about its own wrist, clapper just behind the stroke.
        const delay=s>0?1.44:1.44+Math.PI;
        d.at(x,y,.58*swayAt(phase,delay),()=>{
          chain(d,0,0,3,.04);
          p(copper,17,-11,37,-15,52,-24,52,24,17,11);
          l(gold,5,51,-22,51,22);
          fleck(bone,59,12*swayAt(phase,delay+.68),8);
        });
      }
    }
  });
  cord('#ccbda2',17,-73,0,19,0);
  pair(()=>{for(let i=0;i<5;i++)hook(i===3?'#bfaa8c':bone,n?9:13,-54+i*18,2,-68+i*18,44,-38+i*16,47+3*i+10*toll)});
  if(n===0){
    d.at(-18-7*toll,10*swayAt(phase,1.25),.35*swayAt(phase,1.02),()=>{
      oval('#775333',0,0,25,22);
      ring(gold,6,0,0,20);e(dark,6,0,11);
      fleck(gold,9,7*swayAt(phase,1.97),6);
    });
  }else if(queen){
    pair(()=>{p('#533f66',-10,0,-37,44,-5,70,25,23);l('#d9aadb',5,-19,42,1,55,24,30);gem('#c6e7ff',-6,38,12)});
    ring('#deb8df',4,34,0,48);for(let i=-2;i<=2;i++)gem('#f8d7dd',15-Math.cos(i*.62)*30,42*Math.sin(i*.62),14,i*.52);
  }else{
    pair(()=>{hook(gold,10,27,15,21,54,-53,72);hook('#bfa689',16,10,24,-2,40,-61,42)});
  }
  if(queen){
    pair(s=>{b('#543b62',-53,12,-18,2,7,19,24,54,-23,78,-67,61);l('#c18ab0',5,-52,54,-18,69,25,36);
      for(let j=0;j<3;j++)hook('#9975a7',9,-32,42,-71,38+j*19,-107+j*14,56+j*18+s*(18*t+19*veil(j+2)))});
  }
  skull(d,39+6*toll,queen?0:6*swayAt(phase,1.95),n===0?1.16:.94);
  if(queen){
    pair(()=>{l('#92667e',5,15,13,31,32,50,32);gem('#d8a8dc',32,27,8,.33)});
    p('#b07899',-2,0,12,-21,23,0,12,21);gem(ice,10,0,9);
  }
}
function apis(d:Brush){
  const {t,dark,gold,pair,e,oval,ring,p,l,cord,hook,fleck}=d;
  const phase=d.stride??d.phase;
  pair(s=>{for(const j of [-1,1]){
    const step=hoofPose(d,s,j,21,14*s*j*t);
    const x=52*j+step.reach;
    cord('#a58b61',27,42*j,18,48*j,44,x,phase===undefined?49:59-12*step.lift);
  }});
  oval('#bca474',-12,0,86,52);
  for(let i=-2;i<=1;i++){
    const x=28*i+3*swayAt(phase,.68*i);
    ring('#ecdaac',10,x,0,12,48,-.23,1.55,4.75);
    if(phase!==undefined)d.halo(gold,x-11,0,3+26*pulseAt(phase,(i+2)*.63,6));
  }
  fleck(gold,-49,0,15);
  pair(()=>{hook('#e6d3a3',24,51,16,51,108,129,92+t*10);ring(brassColor,6,55,42,14,6)});
  p('#867c71',24,-28,68,-39,107,-20,111,20,68,39,24,28);
  p('#b3a595',28,-19,74,-31,85,0,74,31,28,19);
  pair(()=>{p(dark,57,28,83,12,64,11);e(gold,69,17,4+3*pulseAt(phase,2.8));e(dark,99,11,5,6)});l(gold,6,43,0,91,0);
}
function snake(d:Brush){
  const {t,bone,gold,pair,oval,b,l,hook,gaze,gem}=d;
  const phase=d.stride??d.phase;
  const flare=pulseAt(phase,.6,2),dart=pulseAt(phase,3.2,14)+pulseAt(phase,4.1,16);
  const reach=phase===undefined?0:38*dart-21;
  d.at(0,0,0,()=>pair(()=>{b('#44733d',-85,0,-52,94,29,78,73,0);l('#aac66c',10,-41,52,0,61,10,35);oval('#263f2e',-24,34,18,12)}),1,1+.36*flare);
  b('#75a351',-67,0,-5,-56,87,-35,98,0,87,35,-5,56);
  gem('#b7ca70',-22,0,33);pair(()=>{gaze(43,24,12,gold,true,d.phase);hook(bone,11,82,19,111,19,108,6)});
  l(blood,4,95,0,126+reach,11*t,138+reach,12*t-6);l(blood,3,124+reach,11*t,136+reach,12*t+6);
}
function section(d:Brush,i:number,tip:boolean){
  const {t,pair,oval,l,hook,gem}=d;
  const wave=swayAt(d.phase,i*.71);
  if(tip)hook(leaf,56,0,0,-134,5,-175,t*60+64*wave);
  d.c.scale(1,1+.09*wave);
  oval(i%2?'#50773c':'#5f8e41',0,0,81,60);pair(()=>l('#b7c578',9,-5,49,-36,26,-42,0));gem('#385f3a',2,0,33);
}
function warcry(d:Brush,gnoll:boolean){
  const {t,dark,bone,gold,at,pair,e,oval,ring,p,b,l,cord,hook,fleck}=d;
  const fur=gnoll?'#b56a37':'#955534';
  const beat=d.phase??d.stride;
  const feint=gnoll?pulseAt(d.phase,2.54,5):0,lag=swayAt(beat,1.23);
  const heave=gnoll?0:pulseAt(d.phase,2.54,3),brace=gnoll?0:pulseAt(d.phase,3.82,6);
  pair(s=>{
    const step=d.stride!==undefined?footfall(d.stride+Math.PI/2,s,0):undefined;
    cord('#583933',25,-35,19,step?-64+29*step.reach:-64,step?46-12*step.lift:32+s*12*t+12*feint);
    const pull=gnoll?pulseAt(d.phase,2.53+s*.57,7):s>0?heave:brace;
    const load=gnoll?0:s>0?.48*heave-.43*brace:.31*brace;
    at(13*s*swayAt(d.stride)-15*pull+22*brace*s,53+8*pull,t*s*.19+.42*pull+.13*s*lag+load,()=>{
      cord(fur,gnoll?21:33,-33,-24,-16,25,43,18);
      oval('#513238',44,18,18,14);
      if(gnoll){hook(silver,13,48,18,83,21,109,4);l(gold,4,54,4,57,29)}
      else if(s>0){cord(bark,12,-53,19,79,19);p(steel,69,-7,99,-10,103,48,68,42);l(gold,5,77,1,79,37)}
      else{hook(bone,22,63,22,85,-3,32,-19);ring(gold,5,63,22,14,8)}
    });
    for(let j=0;j<4;j++)hook(j%2?fur:'#563735',24,8,j*8,-38,33,-98+j*15-12*feint,j*(22+7*feint)+t*s*12+8*s*lag);
    if(!gnoll){oval(steel,-14,48,33,26);l(gold,6,-39,40,-15,65,11,56)}
  });
  if(gnoll)hook(fur,19,-32,0,-111,-7+12*lag,-120,46+t*25+26*swayAt(beat,1.95));
  oval(fur,-9,0,59,43);
  // The ears, paint, tusks and muzzle turn together above the spotted neck.
  at(8*feint+16*brace-8*heave,0,-.19*lag+.08*feint-.17*heave+.14*brace,()=>{
    pair(()=>{oval(fur,24,29,18,14,.57);e('#562e31',23,31,8)});
    if(!gnoll){
      pair(()=>{hook(bone,26,25,23,-12,106,104,120+(beat===undefined?t*10:0));ring(bark,5,21,42,13,6);
        for(let i=0;i<3;i++)hook('#6f412c',13,-11,11+i*8,-52,21,-66,27+i*9)});
      l('#50332c',12,-29,-38,-12,6,-37,38);ring(gold,4,-20,0,12);
    }
    b(gnoll?'#c88042':'#9d633d',3,0,31,-40,58,-30,100,-13,100,13,58,30,31,40);
    pair(()=>{p(dark,38,22,65,9,59,21);fleck(gold,53,17,4);l(blood,6,9,14,26,21);hook(bone,7,79,15,84,23,91,17)});
    if(gnoll)oval('#392737',95,0,12,15);
    else{
      b('#c69169',61,-14,86,-23,99,-19,99,19,86,23,61,14);pair(()=>e(dark,88,9,6+2*brace,4+2*brace,.6));
      l('#e7c393',7,17,0,63,0);
    }
  });
  if(gnoll)for(let i=0;i<7;i++)e('#522f29',-40+i*6,(i%3-1)*16,5,6);
}
const brassColor='#c1924d';
function gut(d:Brush,n:number){
  const {t,gold,pair,oval,l,cord,hook,gaze}=d;
  if(n===0){
    const reach=26*swayAt(d.stride,-1.57)+17*pulseAt(d.phase,1.6,6);
    hook('#bd6860',24,-3,42,59+reach,129,121+reach,74+25*t);
    hook('#95484b',14,-41,-40,-64,-104,29-reach,-89+t*21);
  }
  atlas.get(['gutwall_titan','glut_incarnate','maw_entire'][n])!.paint(d);
  if(!n){
    const surge=pulseAt(d.phase??d.stride,4.13,5);
    oval('#d78568',-24,35,37+t*4+6*surge,24+10*surge);
    l(blood,4,-50,41,-35,25-9*surge,-20,35,-8,27);gaze(-54,-17,13,gold,false,d.phase);
  }else if(n===1){
    for(const [x,y,r] of [[-50,-25,10],[-37,-8,6],[-22,-50,12],[-12,28,7]])
      gaze(x,y,r,'#bd552b',false,d.phase===undefined?undefined:d.phase-.04*y);
    const reach=d.phase===undefined?0:Math.cos(d.phase);
    hook('#db6872',13,53,25,102,65,109+16*reach,17+23*t);l('#741e37',5,-1,55,22,76,49,70);
  }else{
    pair(s=>{
      cord('#a54853',16,-52,30,-45+16*swayAt(d.phase,s),81,-20,95);
      for(let j=0;j<3;j++){
        const rake=pulseAt(d.phase,3.8+.38*j+.25*s,6);
        hook('#dda095',8,46,23+j*7,66+12*rake,60,87+7*j-18*rake,48+9*t-23*rake);
      }
    });
    fittings(d,'maw_entire');gaze(-24,-19,15,gold,false,d.phase);gaze(-53,8,8,gold,false,d.phase===undefined?undefined:d.phase-1.7);
  }
}
function trees(d:Brush,king:boolean){
  const {t,dark,glow,at,pair,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  pair(s=>{
    // Adjacent roots take turns supporting the trunk. The root tips
    // tuck in on recovery while the shoulder follows the planted side.
    for(let i=0;i<4;i++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i,.54);
      const lift=step?.lift??0;
      const drift=step?step.reach*(king?18:24):0;
      const spread=d.phase===undefined&&!step?t*s*19:10*swayAt(d.phase,.61*i+s)-19*lift;
      hook(i%2?bark:'#ac7644',16,-16,10,-101+.25*drift,7+23*i+6*lift,-104+i*31+drift,28+i*21+spread);
    }
    const swing=d.stride===undefined?s*11*t:19*s*Math.cos(d.stride);
    cord(bark,16,-21,26,-30,76,27+swing,61);
    const bend=d.stride===undefined?0:swing*.6;
    for(let i=-1;i<2;i++)hook(bark,7,24+swing,61,54+bend,66+10*i,59+swing,53+13*i);
    cord(leaf,5,-62,15,-81,41,-57,71,-13,69);
  });
  oval(bark,-1,0,59,53);for(let j=-2;j<=2;j++)cord(j%2?'#805334':'#a77749',15,-46,18*j,3,13*j,47,17*j);
  ring('#d1a466',6,-13,0,33,38);ring(bark,6,-13,0,19,26);
  if(king){
    // Bloom, unfurl, turn, freeze. The wreath stays in its four
    // quarters so each material remains legible during the march.
    for(let j=0;j<16;j++)at(-6,0,j*.393+.11*t,()=>{
      const peak=(15-j+.5)*Math.PI/8;
      const wave=pulseAt(d.phase,peak,9)+.26*swayAt(d.stride,peak);
      if(j<4)gem(ice,64+7*wave,0,35+11*wave,.16*wave);
      else if(j<8)oval(j%2?'#df7031':'#ae412f',63+14*wave,0,29,12,.34+.63*wave);
      else if(j<12)hook('#67ac41',22+6*wave,37,0,74,-17-22*wave,92+16*wave,14-18*wave);
      else{
        for(let i=0;i<4;i++)oval('#e8a3a5',69+8*wave+(10+5*wave)*Math.cos(i*1.57),(11+5*wave)*Math.sin(i*1.57),9+3*wave);
        fleck(glow,69+8*wave,0,6+3*wave);
      }
    });
    for(let i=-2;i<=2;i++)oval(i%2?'#db6b21':'#ec9036',42,i*13,41-4*i*i,14);
    pair(()=>p(dark,34,25,58,9,53,23));l(dark,5,67,-18,72,-10,65,0,74,8,68,19);
    cord(leaf,9,5,0,-23,1,-36,21);
  }else{
    pair(()=>{hook(leaf,25,-26,21,-75,59,-91,24+t*13);hook(leaf,16,-17,35,-5,68,17,60);p(dark,24,29,49,10,45,25);fleck('#e6f480',40,20,5)});
    const bud=pulseAt(d.phase,2.63,5);
    const hand=d.stride===undefined?t*11:19*Math.cos(d.stride);
    at(33+hand,62,t*.21-.22*bud,()=>{
      cord(bark,9,-107,0,68,0);
      if(d.phase!==undefined)pair(()=>hook(leaf,11,51,1,66,10+23*bud,82,9+19*bud));
      ring(leaf,7,70,0,17);fleck(glow,74,0,14+4*bud);halo('#e1ec56',74,0,28+18*bud);
    });
  }
}
function tribunal(d:Brush){
  const {t,bone,gold,glow,at,pair,layer,oval,ring,p,b,l,cord,hook,fleck,gem}=d;
  const verdict=pulseAt(d.phase,3.9,5);
  pair(s=>{
    b('#c89140',12,20,0,94,-84,83,-101,42);
    for(let i=0;i<6;i++)hook(i%2?bone:'#f3d688',21,3,18,-55,37+i*11,-123+17*i-13*swayAt(d.phase,.58*i),33+16*i+10*t*s+12*verdict);
    l(gold,6,-32,44,-39,70,-6,101);
    cord('#ede0bd',17,3,24,10,62,48+s*t*8,75);
  });
  ring(gold,5,-8,0,74);ring(bone,3,-8,0,64);
  if(d.phase!==undefined){
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,lit=pulseAt(d.phase,a*.52,9);
      gem(glow,-8+69*Math.cos(a),69*Math.sin(a),4+5*lit,a);
    }
  }
  p('#fff1be',42,0,-46,-44,-92,0,-46,44);
  pair(()=>{l('#bf873b',5,-73,0,-43,28,-2,10);l(gold,3,-48,14,-4,2);fleck(bone,-39,28,6)});
  l(gold,6,-76,0,-37,0);gem(gold,-36,0,18);
  layer('board',()=>{
    at(49+8*t,80,-.26-.13*swayAt(d.phase),()=>{
      folio(d);
      if(d.phase!==undefined)d.halo(glow,0,0,6+27*pulseAt(d.phase,1.4));
    });
    at(48-8*t,-76,.15*t,()=>{p(gold,-23,-21,27,-17,44,0,27,17,-23,21);gem(bone,6,0,22);ring(glow,4,7,0,29+8*verdict);if(d.phase!==undefined)d.halo(glow,7,0,5+38*verdict)});
  });
  layer('head',()=>{
    oval('#bb8542',28,0,34,37);p('#fff4cb',7,-28,41,-26,66,0,41,26,7,28);
    pair(()=>l('#785741',6,24,19,39,10));l(gold,4,11,0,51,0);
  });
}
function toll(d:Brush){
  const {t,dark,gold,glow,at,pair,oval,ring,p,l,cord,fleck}=d;
  const beat=d.phase??d.stride;
  const aim=pulseAt(d.phase,2.74,3),check=pulseAt(d.phase,3.39,15);
  const shift=23*aim-27*check+10*swayAt(d.stride);
  processionStep(d,bark,50);
  pair(s=>{
    const hand=50+s*(t*9+shift);
    cord(steel,27,-10,32,-2,71,hand+1,63);oval('#c78655',hand,63,13);
    oval('#8a7d62',-15,47,34,26);ring(gold,5,-16,48,24,18);
  });
  p('#774531',-81,-29,3,-48,43,0,2,48,-81,29);l(gold,5,-51,-37,-51,37);
  const fold=flagFold(d,.68),seam=flagFold(d,.25);
  cord(bark,8,-48,26,-48,-85);p('#b07443',-47,-82,-94,-89+fold,-118,-79+t*11+flagFold(d,1),-97,-48+fold,-48,-43);
  l(gold,5,-65,-80+seam,-65,-52+seam);
  for(let j=0;j<5;j++){
    const knock=pulseAt(d.phase,3.5+.18*j,27);
    cord('#ba9659',6,-49+j*11-6*knock,4+j*9,-39+j*11,-8+j*9);
  }
  at(-50,0,.23*swayAt(beat,1.08)+.4*check,()=>{
    p('#925430',-28,-4,4,-2,0,39,-30,35);l(gold,4,-20,0,-21,36);fleck(gold,-6,18,5);
  });
  pair(()=>{l('#afb4b6',5,-29,37,-12,26,4,36);fleck(gold,-7,57,5)});
  at(-5*check,0,.25*aim+.08*swayAt(beat),()=>{
    oval('#a06d43',23,0,38,34);oval(dark,41,0,22,31);pair(()=>l(glow,6,48,8,45,17));
    l('#83453d',9,25,-27,32,0,25,27);fleck(gold,29,0,7);
  });
  at(50+9*t+shift,63,.18*t+.38*(swayAt(beat,1.4)*(1-aim)+check),()=>{
    cord(bark,24,-71,0,11,0);cord(steel,19,-15,0,76,0);for(const x of [-11,53,68])l(gold,5,x,-12,x,12);
  });
}
function dynast(d:Brush){
  const {t,dark,bone,gold,pair,e,oval,ring,p,l,cord,hook,fleck,gem}=d;
  const time=d.phase??d.stride;
  const unseal=pulseAt(d.phase,3.6,4);
  // Keep each knuckle line on the moving fist, even as the lid slides.
  const hand=(s:number)=>time===undefined?10*s*t:16*unseal+7*swayAt(time,s*.67);
  pair(s=>{
    const swing=swayAt(time,1.7+s*.48),spread=12*unseal+5*swing;
    cord('#ccad72',24,-31,25,-25,67,44+hand(s),69);
    oval('#ecce98',44+hand(s),69,17);
    d.at(0,spread,0,()=>{
      oval('#b58341',-45,60,26,24);ring(lapis,5,-45,60,17);fleck(gold,-45,60,12);
    });
    hook('#cab27b',12,33,19,-7,92+spread,-108-13*unseal,99+t*s*12+17*swing);
  });
  p('#9f7037',-96,-32,-28,-58,55,-39,86,0,55,39,-28,58,-96,32);
  p('#f2da9a',-88,-26,-25,-47,47,-29,65,0,47,29,-25,47,-88,26);
  for(let j=0;j<3;j++){
    const spark=pulseAt(time,1.41+.52*j,9);
    l(lapis,6,-68+j*16,-30,-56+j*16,0,-68+j*16,30);
    if(spark>.01)l('#b3f6ff',5*spark,-68+j*16,-30,-56+j*16,0,-68+j*16,30);
  }
  const lid=19*unseal+5*swayAt(d.stride);
  if(unseal>.01){
    l(lapis,16*unseal,-17,-37,-17,37);
    d.halo('#73deff',-15,0,57*unseal);
    l('#d8ffff',5*unseal,-17,-32,-17,32);
  }
  d.at(lid,0,0,()=>{
    p(gold,-21,-43,42,-39,71,0,42,39,-21,43);
    pair(()=>{p(lapis,-17,29,-55,57,26,49,42,28);hook('#77552c',13,18,26,-2,55,-86,67);e(dark,29,15,6,12,.48);l(bone,4,29,12,26,19)});
  });
  pair(s=>{
    l('#f3bd64',6,-73,27,-54,40,-32,42);fleck(bone,-51,31,4);
    d.at(time===undefined?0:hand(s),0,0,()=>{
      l('#99622d',4,31,57,19,68,27,81);for(let i=-1;i<2;i++)l('#855832',3,44+i*7,60,44+i*7,75);
    });
    d.at(lid,0,0,()=>{
      l('#f9e8a9',5,-9,13,17,27,40,25);l('#ad6329',4,42,16,55,12);
    });
  });
  l('#5d4751',4,-66,0,-47,0,-34,0);gem(lapis,-4+lid,0,15);l(copper,8,35+lid,0,64+lid,0);
}
function orbit(d:Brush,n:number){
  const {t,gold,at,pair,oval,ring,p,cord,hook,fleck,gem,halo}=d;
  const colors=['#ff8649','#99e8ff','#efea79'];
  const phase=n===1?d.phase:undefined;
  // Draw the far half of each path behind the core, the near half over it.
  // Ember, frost and lightning keep their own shape as they cross.
  function satellites(front:boolean){
    if(phase===undefined)return;
    for(let j=0;j<3;j++)at(0,0,2.094*j+t*.29,()=>{
      const a=phase+2*Math.PI*j/3;
      if(front)ring(colors[j],3,0,0,98,44,0,0,Math.PI);
      if((Math.sin(a)>=0)!==front)return;
      at(98*Math.cos(a),44*Math.sin(a),a,()=>{
        halo(colors[j],0,0,34);
        if(j===0)hook(colors[j],23,0,0,-12,-15,-3,-38);
        if(j===1)for(let i=0;i<3;i++)gem(ice,0,0,19,i*Math.PI/3);
        if(j===2)p(colors[j],-22,6,5,-16,3,-3,22,-8,-6,17,-2,4);
        fleck('#fff9e2',0,0,j?6:11);
      },1+.18*Math.sin(a));
    });
  }
  if(n>=3){
    const hue=colors[n-3];
    const note=pulseAt(d.phase,(n-3)*2*Math.PI/3,5);
    const spin=d.phase??0;
    oval(night,0,0,39);ring(silver,8,0,0,40);
    if(n===3){
      pair(()=>hook(copper,18,-39,21,16,92,73,29));
      for(let j=-1;j<2;j++)hook(j?'#ed623c':'#ffbc54',34,-17,17*j,35,33*j+15*swayAt(d.phase,j),92-36*Math.abs(j)+22*note,27*j+t*14+24*swayAt(d.phase,j+1));
    }else if(n===4){
      for(let i=0;i<7;i++)at(0,0,i*.895+spin,()=>gem(i%2?ice:'#669ec3',41+17*note,0,47-9*(i%2)));
      gem('#efffff',0,0,44+9*note,.7+.19*t-spin);
    }else{
      pair(()=>hook(gold,19,-31,21,46,84,73,28));
      ring(gold,5,0,0,72,49,.46+.25*t+2*spin);
      at(0,0,.32*swayAt(d.phase===undefined?undefined:spin*4),()=>{
        p(hue,-53,0,29,-39,10,-8,64,-20,-21,37,-3,5);
      },1+.41*note);
    }
    halo(hue,0,0,57+t*13+49*note);return;
  }
  if(n===2){
    pair(()=>cord(silver,8,0,0,70,85));cord(silver,8,0,0,-95,0);
    ring(ice,4,0,0,61);ring(silver,3,0,0,55,92,-.2+.27*t-(d.phase??0));
    // The three mounts stay fixed. Each impulse arrives at a facet on its downbeat.
    if(d.phase!==undefined){
      const sockets=[[70,85],[70,-85],[-95,0]];
      for(let j=0;j<3;j++){
        const u=cycleProgress(d.phase,j*2*Math.PI/3-1.35)*2*Math.PI/1.35;
        if(u>=1)continue;
        const [x,y]=sockets[j],r=.36+.64*u;
        fleck(colors[j],x*r,y*r,12*Math.sin(Math.PI*u));
      }
    }
  }else{
    // On the unsplit elemental the stones are still tethered. Spin
    // the three arms together, passing the charge to one tip at a time.
    const turn=n===0?d.phase:undefined;
    for(let j=0;j<3;j++)at(0,0,2.094*j+t*.29+(turn??0),()=>{
      if(n===1){
        ring(colors[j],4,0,0,98,44);
        if(phase===undefined){gem(colors[j],91,0,22,.45);gem(colors[j],-91,0,13)}
      }else{
        const charge=pulseAt(turn,-j*2*Math.PI/3-1.16,9);
        const x=30+10*charge,y=70+23*charge;
        hook(silver,9,-26,0,-50,74,x+5,y+1);
        if(charge>0)halo(colors[j],x,y,47*charge);
        gem(colors[j],x,y,25+7*charge,.76-(turn??0));
      }
    });
  }
  satellites(false);
  oval('#7299b8',0,0,n?49:56);oval('#d2eeef',0,0,n?42:50);
  if(n===1)for(let j=0;j<6;j++)at(0,0,1.047*j-.25*t,()=>p(colors[j%3],6,0,35,-14,28,13));
  else{pair(()=>gem('#efffff',21,23,20,.49));ring('#f5ffff',4,1,0,35,67,.8+.29*t,3,6.25)}
  if(n===2){
    ring('#5086ab',4,0,0,30);
    for(let i=0;i<3;i++)at(0,0,i*2.094+.83+.16*t+(d.phase??0),()=>gem(colors[i],27,0,12,.7));
  }
  fleck('#ffffff',0,0,14);halo(ice,0,0,56);
  satellites(true);
  if(n===2)fittings(d,'first_chord');
}
function winter(d:Brush,herald:boolean){
  const {t,pair,ring,hook,gem}=d;
  if(herald){
    const beat=d.phase??d.stride;
    pair(s=>{for(let i=0;i<3;i++){
      const start=2.55+i*.39+s*.24,crack=pulseAt(beat,start,7);
      const x=-58+i*21-13*crack,y=83+t*12+22*crack;
      hook(ice,16,0,30,-34,78,x,y);
      if(beat!==undefined){
        const u=cycleProgress(beat,start);
        if(u>.02&&u<.43)d.gem('#d5ffff',x-94*u,y+97*u,7*Math.sin(Math.PI*u/.45)**2,.82+6*u);
      }
    }});
    next.get('avalanche_herald')!.paint(d);
    // The live ring travels with the gem in the underlying staff painter.
    if(beat===undefined)ring(ice,4,77,58,21);
    gem('#d5ffff',-4,0,13);
  }else{
    pair(s=>{for(let i=0;i<5;i++){
      const gust=d.phase===undefined?t*s:Math.sin(d.phase-i*.7+s*.54);
      hook('#75a0be',13,-21,24,-112,11+22*i,-117+i*18,39+i*20+gust*18);
    }});
    next.get('the_long_winter')!.paint(d);
    ring(ice,4,31,0,49,46,.2*t,.83,5.35);
    pair(()=>{for(let j=0;j<3;j++)gem('#e0fcff',-63+27*j,43+j*16,18,.6)});
  }
}
study('gnoll_ravener','Beast','lone gnoll','spotted hackles and curved blades',24,d=>warcry(d,true));
study('barrow_colossus','Upright','giant skeleton','bell inside ribs',46,d=>host(d,0));
study('beastkin_warbringer','Upright','tribal warlord','swept horns and war maul',36,d=>warcry(d,false));
study('gutwall_titan','Mass','gut titan','grasping tendon and pulsing sac',46,d=>gut(d,0));
study('triune_elemental','Spirit','triune core','three elemental satellites',29,d=>orbit(d,0));
study('avalanche_herald','Upright','avalanche caller','mantle of icicles',27,d=>winter(d,true));
study('sepulcher_apis','Beast','stone bull','gold bands and carved mask',42,apis);
study('vast_constrictor','Coiled','great cobra','hood spots and tapering scale bands',30,snake,section);
study('ossuarch_of_the_host','Upright','funeral conductor','horns and matched bells',40,d=>host(d,1));
study('toll_king','Upright','road lord','bandolier and toll pennant',36,toll);
study('season_king','Upright','four seasons','gourd and seasonal boughs',46,d=>trees(d,true));
study('glut_incarnate','Mass','distended gut','blisters and split tongue',57,d=>gut(d,1));
study('dawn_tribunal','Winged','solar judge','book and sun guard',46,tribunal);
study('elemental_concordance','Spirit','attunement core','three intersecting orbits',50,d=>orbit(d,1));
study('heartwood_shepherd','Upright','walking bole','leafy roots and healing staff',31,d=>trees(d,false));
study('morthessa_unburied','Spirit','shrouded queen','veil and corpse lamps',71,d=>host(d,2));
study('maw_entire','Mass','feeding organ','lash fringe and two nurseries',66,d=>gut(d,2));
study('first_chord','Spirit','threefold chord','three mounted prisms',30,d=>orbit(d,2));
study('chord_facet_ember','Part','ember crystal','copper flame cage',13,d=>orbit(d,3));
study('chord_facet_rime','Part','rime crystal','seven ice petals',13,d=>orbit(d,4));
study('chord_facet_storm','Part','storm crystal','suspended bolt',13,d=>orbit(d,5));
study('the_long_winter','Spirit','calving shelf','arc of ice and glacial wake',70,d=>winter(d,false));
study('first_dynast','Upright','living sarcophagus','horned mask and lapis inlay',55,dynast);
