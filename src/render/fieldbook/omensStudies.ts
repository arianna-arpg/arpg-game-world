import {study} from './passEight';
import {firelight,shedEmber} from './vigilMotion';
import {cycleProgress,footfall,processionStep,pulseAt,swayAt,swingChain} from './livingMotion';
import {scribeMotion} from './scribeMotion';
import type {Brush} from './portraitInk';
const ink='#393044',ivory='#e2d1bc',sea='#a7d5e2',steel='#647993',carmine='#9d475c',skin='#ca888b';
export function folio(d:Brush){
  const {bone,gold,pair,p,b,l}=d;
  p('#723f37',-25,-34,27,-34,27,34,-25,34);
  pair(()=>{b(bone,-21,0,-24,26,21,34,22,5,5,-2);for(let i=-1;i<2;i++)l('#945846',2,i*10,8,i*10,23)});
  l(gold,4,-25,0,29,0);
}
export function chain(d:Brush,x:number,y:number,length:number,a:number,phase?:number,swing=.3){
  const {dark,at,ring}=d;
  if(phase!==undefined)return swingChain(x,y,length,14,a,phase,swing,(j,u,v,angle)=>{
    ring(dark,7,u,v,10,j%2?3:7,angle);
    ring('#a69d94',3.6,u,v,10,j%2?3:7,angle);
  });
  at(x,y,a,()=>{for(let j=0;j<length;j++){
    const q=Math.sin(j*.68)*6;
    ring(dark,7,j*14,q,10,j%2?3:7);ring('#a69d94',3.6,j*14,q,10,j%2?3:7);
  }});
}
function lodge(d:Brush,n:number){
  const {t,bone,gold,at,pair,tint,shade,e,oval,ring,p,b,l,cord,hook,fleck,gaze,gem,halo}=d;
  const phase=n>=2?d.phase??d.stride:undefined;
  const bless=n===3?pulseAt(d.phase,2.2,6):0;
  if(n===3)processionStep(d,ink,46);
  const desk=n===1?scribeMotion(d,'hex'):undefined;
  if(desk)processionStep(d,ink,45);
  const cloth=['#a46988','#6b6389','#50365f','#993f4c'][n],edge=tint(cloth,.44);
  pair(s=>{
    const trail=desk?10*s*swayAt(d.stride,1.12):0;
    p(shade(cloth),36,0,-23,48,-98,37+s*t*13+trail,-75,0);
    l(edge,4,-87,31+s*t*10+trail,-43,36,-20,30);
    const [x,y]=desk?.hand(s)??[46+t*s*10+17*s*bless,58];
    cord(cloth,28,-10,22,-6,62,x-4,y);
    oval(n?ivory:skin,x,y,12,10);
  });
  b(cloth,57,0,6,-58,-71,-38,-88,0,-71,38,6,58);
  pair(s=>{
    l(edge,4,2,41,-29,48,-66,28);l(shade(cloth),5,-23,24,-48,23,-75,6);
    if(desk){
      const [x,y]=desk.hand(s);
      l(edge,4,-4,55,(x-10)/2,38+y/2,x-14,y+7);
    }else l(edge,4,-4,55,12,68,29,67);
  });
  if(n===0||n===3){
    p(n? '#c17c55':'#d9a4aa',21,-24,21,25,-69,28,-80,-20);
    for(let j=-1;j<=1;j++)l(n?carmine:'#b36481',3,-22,0,-45,19*j,-64,10*j);
  }
  if(n===0){
    pair(s=>{
      const phase=d.phase??d.stride,x=57+s*t*10,h=102+13*swayAt(phase,s*1.52);
      cord('#c98697',6,-29,24,-28,h,x,58);
      fleck('#f4bbbb',-13,66+(h-102)*.5,6);
      if(phase!==undefined){
        // The brush's cord rounds its bend at the midpoint, then ends straight.
        const u=cycleProgress(phase,s*1.57),q=2*u,v=1-q;
        const X=u<.5?-29*v*v-56*q*v+(x-28)*q*q/2:(x-28)/2+(x+28)*(u-.5);
        const Y=u<.5?24*v*v+2*h*q*v+(h+58)*q*q/2:(h+58)/2+(58-h)*(u-.5);
        fleck('#fff2cf',X,Y,7*Math.sin(u*Math.PI));
      }
    });
  }else if(desk){
    desk.paint(()=>folio(d));
  }else if(n===1){
    at(53+t*10,62,-.35,()=>folio(d));
    at(44-t*10,-58,.32+t*.18,()=>{hook('#baa3d7',17,-7,0,-42,10,-64,-20);cord(ink,4,-16,0,42,0);l('#d7affa',4,42,0,59,9,75,-3,60,-16,46,-11)});
  }else if(n===2){
    pair(s=>{
      const lag=phase===undefined?undefined:phase-1.38*s;
      chain(d,-42,25,8,.37+.12*t*s,lag,.19);
      const tip=chain(d,45+t*s*10,59,5,.29+s*t*.19,lag,.48);
      if(tip)gem(gold,tip.x,tip.y,13,tip.tangent);
      else gem(gold,94+s*t*7,87,13);
    });
    chain(d,-22,-39,6,1.58,phase,.12);
  }else if(phase!==undefined){
    const tip=chain(d,46+t*10+17*bless,58,3,.36+.44*bless,phase-.6,.56)!;
    at(tip.x,tip.y,tip.tangent*.75,()=>{
      const fire=firelight(d,1.5),flare=pulseAt(phase,2.89);
      oval('#ac7045',13,0,22,18);
      ring(gold,5,13,0,15);
      const h=23+5*fire.lift+12*flare;
      hook('#d1ff70',14,16,0,16+h*.65,10*fire.lean,16+h,12*fire.curl);
      halo('#d1ff70',19,0,24+19*flare);
      shedEmber(d,24,0,1.69,50,5);
    });
    const left=46-t*10-17*bless;
    at(left,-58,-.43*bless+.17*swayAt(phase,1.4),()=>{
      hook(bone,14,-2,0,41,0,51,-20);
    });
  }else{
    chain(d,40+t*10,59,3,.04);oval('#ac7045',80+t*10,60,22,18);ring(gold,5,80+t*10,60,15);halo('#d1ff70',86+t*10,60,24);
    hook(bone,14,44-t*10,-58,87,-58,97,-78);
  }
  at(19+5*t,0,.1*t+.12*swayAt(phase,1.47),()=>{
    b(cloth,-50,-5,-13,-42,40,-32,48,0,40,32,-13,42);
    oval(ink,24,0,18,29);
    l(edge,7,23,-30,0,-20,-4,5,11,28,27,30);
    if(n===0)for(const [x,y,r] of [[22,0,8],[29,14,5],[29,-13,6]])gaze(x,y,r,'#da7493');
    else if(n===3){b('#d69a75',11,-22,44,-17,44,17,11,22);pair(()=>e(ink,24,10,4,7));gem(gold,6,0,10)}
    else{pair(()=>fleck(n===2?'#fa945e':'#d1bfff',25,11,4));if(n===2)l('#c29a93',5,37,-22,42,0,37,22)}
  });
}
function tick(d:Brush){
  const {t,pair,oval,ring,cord,hook}=d;
  pair(s=>{
    for(let i=0;i<4;i++){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i,.21);
      const sway=d.phase===undefined&&step===undefined?s*t:0;
      cord('#be8bb0',5,-51+24*i,23,-71+34*i+9*(step?.reach??0),75+sway*15,
        -57+32*i+22*(step?.reach??0),90+sway*10-17*(step?.lift??0));
    }
    hook('#d698c5',6,21,19,79,92,105+11*swayAt(d.phase,s*1.4),31+22*t*s);
  });
  oval('#945e92',-22,0,68,50);
  for(let i=0;i<3;i++)ring('#c98abc',5,-46+i*24,0,12,41+5*i,0,1.6,4.7);
  oval('#cf9cbd',40,0,35,32);
  pair(s=>{
    oval('#573b62',58,18,17);
    // A tick can take four strides a second. Keep the hypnotic turns for
    // rest and let the rings rock through small arcs while it scurries.
    for(let i=0;i<3;i++){
      const turn=d.stride===undefined?t+(d.phase??0)*(3-i):.63*Math.sin(d.stride-.64*i);
      ring('#ffe5fb',3,58,18,5+4*i,5+4*i,turn+i,0,4.75);
    }
    if(d.phase!==undefined)d.fleck('#fff5e3',58,18,2+4*pulseAt(d.phase,s,6));
  });
}
function polyps(d:Brush){
  const {t,e,oval,ring,b,cord,hook,gaze}=d;
  const flesh='#899553';
  const phase=d.stride??d.phase;
  let order=0;
  b(flesh,-93,0,-58,-58,54,-52,90,0,34,64,-84,50);
  for(const [x,y,r] of [[-36,-30,14],[-22,33,21],[12,-6,24],[11,-42,12],[-49,5,12]]){
    const lag=order++*1.257,feed=pulseAt(phase,lag,4);
    const X=x-28+(phase===undefined?t:swayAt(phase,lag))*r-15*feed;
    const Y=y*1.53+17*swayAt(phase,lag+1.4);
    const lip=phase!==undefined&&r===24?X-9:X;
    cord(flesh,r*1.55,x,y,lip,Y);
    // The lip and its opening turn together at the end of the tube.
    d.at(lip,Y,.53*swayAt(phase,lag),()=>{
      oval('#c6c574',0,0,r,r*.77);
      e('#532e3a',0,0,r*.67,r*(.44-.32*feed));
      ring('#f5d699',3,0,0,r*.57,r*(.37-.3*feed));
    },1+.14*feed);
  }
  for(const [x,y,r] of [[51,-19,9],[47,8,17],[63,24,6]])gaze(x,y,r,'#c1b64b',false,d.phase===undefined?undefined:d.phase+y*.015);
  hook(flesh,12,52,36,87,57,114+17*swayAt(d.stride,.72),30+t*19);
}
function sentinel(d:Brush){
  const {t,pair,layer,oval,hook,gaze}=d;
  pair(s=>{for(let i=0;i<4;i++)hook('#ac7c68',9,-48+i*23,36,-66+i*31,93,5+i*27,76+s*23*t)});
  oval('#76423a',7,0,26,47);
  layer('board',()=>{
    for(let i=0;i<3;i++){
      const slide=d.phase===undefined?0:10*Math.sin(d.phase-i*.62);
      oval(['#86574e','#b57e69','#d3aa86'][i],-60+i*13+slide,0,36,73-6*i);
    }
  });
  layer('head',()=>{oval('#9c6652',51,0,43,54);gaze(58+3*t,0,36,'#c38335',true,d.phase)});
}
function meridian(d:Brush){
  const {t,pair,oval,ring,hook,gaze}=d;
  const {phase,stride}=d,beat=phase??stride;
  const wave=(j:number)=>swayAt(beat,(4-j)*.81);
  const bend=(j:number)=>beat===undefined?9*t*(2-j):(stride===undefined?5:12)*wave(j);
  const nose=bend(4),reach=10*pulseAt(beat,2.5);
  const base=beat===undefined?0:nose,drift=beat===undefined?0:bend(1);
  pair(s=>{
    for(let i=0;i<3;i++){
      const trail=beat===undefined?t*24:(stride===undefined?13:30)*swayAt(beat,4.8+.52*i);
      hook('#b0b89c',14,4,14,-51,28*i+s*drift,-136,trail*s+37*i);
    }
    const gather=22*pulseAt(beat,2+s*.52,6);
    hook('#a4a478',21,43+reach,19+s*base,71,78+s*base,107+reach,72+t*22*s-gather);
  });
  for(let j=0;j<5;j++){
    const x=-78+30*j+(j===4?reach:8*swayAt(stride,(4-j)*.81-1.5));
    const y=bend(j),r=33+16*Math.sin(j*.84)+6*wave(j);
    oval('#81967b',x,y,38,r);ring('#bdc3a2',6,x,y,26,r*.91,0,-1.26,1.26);
  }
  for(const [x,y] of [[60,-20],[71,-6],[64,10]])gaze(x+reach,y+nose,7,'#8aa8a1');
  hook('#d9dbb3',17,68+reach,nose,96+reach,-11*t,129+reach,6*t+22*swayAt(beat,1));
}
function mirror(d:Brush,n:number){
  const {t,gold,at,pair,e,oval,ring,p,b,l,cord,hook}=d;
  if(!n){
    pair(s=>{
      const offset=s>0?0:Math.PI;
      const pour=swayAt(d.phase,offset+1.4);
      for(let j=0;j<2;j++){
        const wave=swayAt(d.phase,offset+2.1+j);
        hook(steel,11,-26,j*21,-77,j*42+16*pour,-110+13*pour,59*j+s*t*20+22*wave);
      }
      at(14,46,t*s*.38+.19*pour,()=>{
        cord(sea,14,-37,-28,1,1,27,0);
        const x=84+21*pour,y=24-14*pour;
        hook('#e8f8ff',14-4*pour,24,0,69,-1,x,y);
        if(d.phase!==undefined){
          // Keep the travelling reflection on the same quadratic as the edge.
          const u=cycleProgress(d.phase,offset),v=1-u;
          const a=24*v*v+138*u*v+x*u*u,b=-2*u*v+y*u*u;
          const glint=Math.sin(Math.PI*u)**2;
          if(glint>.01){e('#a6e6fb',a,b,7*glint,3);d.halo('#d8faff',a,b,21*glint)}
        }
      });
    });
    oval('#afbecf',-7,0,68,42);oval('#e3edf4',18,0,43,37);
    pair(()=>l(ink,7,45,19,50,9));
  }else if(n===1){
    for(let j=-3;j<=3;j++)at(7,j*13,.29*j+t*.09,()=>{
      p(steel,13,-13,-94+6*Math.abs(j),-18,-67,9,16,13);
      p(j%2?'#acc6d5':'#cde9f3',12,-11,-90+6*Math.abs(j),-15,-58,-3,4,4);
    });
    for(let j=-1;j<=1;j++){
      const note=d.phase===undefined?0:pulseAt(d.phase,j*2*Math.PI/3,4);
      at(33-Math.abs(j)*25+13*note,j*(44+6*note),.43*j,()=>{
        p('#e4eaf3',-23,-19,7,-23,35,-8,41,0,32,13,-19,23);
        pair(()=>e(ink,0,10,9,4,.44));e(steel,21,0,9,5+2*t+6*note);
        if(note>0){
          d.halo(sea,21,0,33*note);
          ring('#d9faff',3*note,32,0,10+12*note,15+12*note,0,-1.1,1.1);
        }
      });
    }
  }else{
    const {stride}=d,beat=stride??d.phase;
    const guard=pulseAt(d.phase,2.12,5),counter=swayAt(beat,.98);
    ring('#92b7bf',4,-20,0,76);
    if(beat!==undefined){
      // Two reflections run in opposite directions around the same rim.
      pair(()=>ring('#eaffff',5,-20,0,76,76,0,beat-.21,beat+.21));
    }
    if(stride!==undefined)pair(s=>{
      const x=-51+21*t*s,y=31-7*Math.max(0,s*Math.cos(stride));
      cord(ink,18,-5,20,x,y);oval(steel,x,y,17,11);
    });
    pair(s=>{
      b(s>0?steel:ink,-86+14*s*counter,0,-40,79,26,48,35,-5);
      cord('#586581',21,1,21,-21*s,56,28*s+13*t+s*12*guard,63-s*10*guard);
    });
    at(26+13*t+12*guard,62-10*guard,-.2-.28*t+.43*guard,()=>{
      p(sea,0,-7,75,-7,106,0,75,8,0,8);l(gold,6,6,-16,6,16);
      if(beat!==undefined){
        const u=cycleProgress(beat,1.55);
        e(ivory,15+79*u,0,10*Math.sin(Math.PI*u)**2,2.3);
      }
    });
    at(0,0,-.16*counter-.18*guard,()=>{
      oval(ink,19,0,41,38);oval(ivory,41,0,26,29);
      p('#272539',30,-28,64,0,18,0);pair(()=>e(sea,43,13,5,8));
    });
  }
}
function starfall(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,p,b,cord,hook,fleck,gem,halo}=d;
  if(!n){
    const beat=d.stride??d.phase;
    const rise=pulseAt(d.phase,2.73,3),catching=pulseAt(d.phase,4.18,10);
    const lift=14*rise-9*catching;
    processionStep(d,ink,51);
    for(let j=-4;j<=4;j++)at(12,0,.43*j,()=>{
      const heat=pulseAt(beat,3.14+.32*j,6);
      hook(gold,16,-46,0,-86,0,(j%2?-96:-124)-17*heat,0);
    });
    pair(s=>{
      const x=55+t*s*13+s*lift;
      b('#aa5930',-96,0,-90,62,14,49,49,0);cord('#ce7d34',27,-17,16,4,54,x,53);oval(bone,x+4,53,12);
    });
    ring(gold,8,1,0,58);oval('#ce833d',17,0,39,36);oval('#60323b',36,0,18,24);
    fleck(glow,41,0,11);halo('#ffd873',41,0,27);
    if(beat===undefined){
      fleck('#fa6c3a',76+13*t,57,21);hook(gold,16,73+13*t,49,63,28,97,17);
    }else{
      // A captive ember lifts free of the palm and falls back into it.
      const fire=firelight(d);
      const x=76+13*t+lift+37*rise,y=57+12*swayAt(beat,1.12);
      at(x,y,.28*fire.lean,()=>{
        hook(gold,19,2,-7,-6,-34,15+15*fire.curl,-42-18*rise);
        hook('#ff9134',12,-5,2,-21,-6,-27-14*fire.lift,-29);
        halo('#ff8037',0,0,28+18*rise+19*catching);
        fleck('#fa6c3a',0,0,20+3*catching);
        fleck(glow,4,-3,9+3*fire.lift);
        for(let j=0;j<3;j++)shedEmber(d,-7,6*j-9,2.1*j,54,4);
      });
    }
  }else if(n===1){
    const {phase,stride}=d,beat=stride??phase;
    const seek=pulseAt(phase,3.85,4);
    const stretch=swayAt(stride,.17);
    hook('#9474a2',21,-62,0,-106,16*stretch,-148,40*t+26*swayAt(beat,1.34));
    pair(s=>{
      for(const j of [-1,1]){
        const step=stride===undefined?null:footfall(stride,s,j===1?0:1,.58);
        const x=j*59+(step?25*step.reach:phase===undefined?16*s*t*j:0);
        cord('#b789ad',16,j*43,12,j*57+7*(step?.reach??0),39,x,51-13*(step?.lift??0));
      }
    });
    b('#a07791',-95,0,-59,-39,-23,-20,16,-52,60,-29,77,0,60,29,16,52,-23,20,-59,39);
    for(let i=0;i<4;i++){
      const flash=pulseAt(beat,1.05+.72*(3-i),7),x=-51+25*i;
      gem('#d9c0e8',x,0,23+3*flash);
      if(beat!==undefined){halo('#ffe1ff',x,0,25*flash+2);e('#fff6ff',x,0,6*flash+.1)}
    }
    at(6*stretch+7*seek,0,.16*seek+.068*swayAt(stride,.42),()=>{
    pair(()=>p('#cc99b6',63,20,20,48,28,16));
    b('#d5abcd',34,0,60,-33,83,-26,94,-12,116,-11,116,11,94,12,83,26,60,33);
    pair(()=>{p('#835986',59,19,30,41,42,16);e(dark,74,15,5,7,.5);hook(bone,5,93,12,94,19,89,19)});oval(ink,108,0,11,13);
    });
  }else if(d.phase!==undefined){
    const phase=d.phase,tilt=.43+.54*Math.sin(phase),span=39+17*Math.cos(phase);
    const look=15*Math.sin(phase-.9),focus=pulseAt(phase,2.3,6);
    // Draw each half of the tilted loop at its own depth. Both jewels
    // share its local pole coordinates, even at the narrowest projection.
    const hoop=(front:boolean)=>at(-7,0,tilt,()=>{
      const lo=front?-Math.PI/2:Math.PI/2;
      ring(sea,5,0,0,span,92,0,lo,lo+Math.PI);
      for(let j=0;j<2;j++){
        const a=2*phase+j*Math.PI;
        if((Math.cos(a)>0)===front)fleck('#edfcff',span*Math.cos(a),92*Math.sin(a),6);
      }
    });
    pair(s=>{
      const x=15+s*t*14;
      cord(steel,14,-13,28,-30,59,x,72);oval(ink,x+4,72,22,11);
    });
    hoop(false);
    oval('#34374e',-9,0,64,58);
    oval(steel,34,0,42);oval('#373852',44,0,28);
    halo('#8fd8ff',51,look,38+16*focus);fleck('#daf8ff',51,look,14+6*focus);
    hoop(true);
    at(-7,0,tilt,()=>pair(()=>gem(sea,0,92,15,.44)));
  }else{
    pair(s=>{cord(steel,14,-13,28,-30,59,15+s*t*24,72);oval(ink,19+s*t*24,72,22,11)});
    oval('#34374e',-9,0,64,58);ring(sea,5,-7,0,42,92,.43);
    oval(steel,34,0,42);oval('#373852',44,0,28);halo('#8fd8ff',51,0,38);fleck('#daf8ff',51,0,17);
    pair(s=>gem(sea,-36+s*12*t,84,15,.44));
  }
}
study('caul_midwife','Upright','swaddled mender','looped veins and lined apron',20,d=>lodge(d,0));
study('dream_tick','Arthropod','long feelers','twin hypnosis whorls',13,tick);
study('hex_scrivener','Upright','ink scribe','quill and open grimoire',19,d=>lodge(d,1));
study('goetic_binder','Upright','bound summoner','weighted chains',21,d=>lodge(d,2));
study('ninth_haruspex','Upright','ritual reader','smoldering censer and apron',20,d=>lodge(d,3));
study('polyp_shepherd','Mass','colony','nest of feeding tubes',24,polyps);
study('gaze_warden','Mass','living eye','layers of protective flesh',19,sentinel);
study('meridian_crawler','Beast','ringed crawler','gossamer wake',22,meridian);
study('quicksilver_shade','Spirit','liquid duelist','two mercury blades',17,d=>mirror(d,0));
study('glass_choir','Spirit','shard choir','three singing masks',21,d=>mirror(d,1));
study('the_antipode','Upright','mirror knight','bisected mask and counterturn',23,d=>mirror(d,2));
study('meteor_herald','Upright','solar prophet','meteor in the palm',21,d=>starfall(d,0));
study('perigee_hound','Beast','glass hound','spine of amethyst facets',19,d=>starfall(d,1));
study('aphelion_watcher','Construct','orbital lens','polar loop and cold light',19,d=>starfall(d,2));
