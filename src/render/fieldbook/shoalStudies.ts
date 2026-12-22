import {wingBeat} from './wingMotion';
import {study} from './passNine';
import {footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {deer,feet,whiskers} from './snowfieldStudies';
import {claw,dove} from './drylandStudies';
import {spiral,swift} from './dripstoneStudies';
const flesh='#c77583',wine='#813c53',purple='#64516f',light='#cdf6ff',bronze='#af7a3e',rust='#ae612f';
function moth(d:Brush,n:number){
  const {t,gold,glow,at,pair,oval,ring,b,l,hook,fleck,gem,halo}=d;
  const fire=!n,star=n===2,wing=['#cf602c','#abd0e4','#7475b9'][n],edge=[wine,'#637d9e','#353457'][n],lamp=['#ff8439','#b0eaff','#d0bfff'][n];
  const phase=d.phase;
  const fold=phase===undefined?0:pulseAt(phase,4.7,fire?1.5:2.8);
  const flare=phase===undefined?0:pulseAt(phase,.7,3);
  pair(s=>{
    at(4,8,.18+t*.22+.23*fold,()=>{
      if(fire)oval('#ae5037',-42,34,41,24,-.74);
      else {
        const v=phase===undefined?0:20*Math.cos(phase+.45*s);
        oval(wing,-36,29,34,18,-.59);hook(edge,24,-25,29,-67,20,-96+16*s*t,(star?93:50)+v);
      }
      b(edge,19,-5,73,89,33,100,-15,77,-35,39,-27,6);
      b(wing,17,1,56,79,31,89,-3,70,-21,41,-17,10);
      if(star){
        for(const [x,y,r] of [[12,33,6],[21,69,8],[-3,52,4],[29,52,3]]){
          const glint=phase===undefined?0:pulseAt(phase,.1*y,6);
          gem('#fffde2',x,y,r+5*glint);
        }
        l('#c8c3fb',2,12,33,-3,52,21,69);
      }else if(fire){
        oval(wine,13,53,16);fleck(glow,13,53,10+5*flare);l(gold,4,-31,39,-47,48,-59,45);
      }else{hook(light,16,-8,16,2,57,36,85);ring('#d7fcff',4,-47,34,10)}
    },1,.87+.21*t-.29*fold);
    if(phase!==undefined&&fire){
      const u=(phase/(2*Math.PI)+(s>0?0:.5))%1;
      fleck(glow,-33-77*u,12+34*u*u,5*Math.sin(u*Math.PI));
    }
    hook(wing,5,35,7,65,53,83,36+s*14*t);
  });
  oval(edge,-5,0,50,14);oval(wing,28,0,22,19);fleck(lamp,-29,0,12);halo(lamp,-29,0,32+8*t+25*flare);
}
function puff(d:Brush,polyp:boolean){
  const {t,at,e,oval,ring,cord,hook,fleck,gaze}=d;
  const col=polyp?flesh:'#a0be69';
  if(polyp)for(let i=0;i<7;i++){
    const rise=d.phase===undefined?12*Math.sin(i+t):19*Math.cos(i*Math.PI*2/7-d.phase);
    at(0,0,.898*i+.06*t,()=>oval(i%2?flesh:'#ae566a',57+rise,0,35,24));
  }
  oval(col,0,0,67+5*t,polyp?48:62);
  if(polyp){
    for(let j=0;j<3;j++)gaze(29+7*j,16*j-15,j===1?11:7,'#e79461',false,d.phase===undefined?undefined:d.phase-.58*j);
    hook('#ea9f91',12,-21,19,1,58,46,29+11*t);
  }else{
    ring('#d4ea92',6,1,0,57,50,.18,2.95,5.25);
    for(let j=0;j<5;j++)fleck('#e4ef9f',18+42*Math.cos(2*j),58*Math.sin(2*j),7-j%3);
  }
  for(let i=0;i<3;i++){
    const lift=!polyp||d.phase===undefined?0:15*pulseAt(d.phase,i*1.8);
    const x=-43+25*i+t*8,y=-30+18*(i%2)-lift;
    cord(col,20,x+10,y+31,x,y);oval(polyp?'#efabb1':'#c6e994',x,y,15,12);e(polyp?wine:'#546339',x,y,9,7);
    if(!polyp){
      if(d.phase===undefined)fleck('#d2ed93',x-19-6*i,y-35-15*t,5-i*.6);
      else {
        const u=(d.phase/(2*Math.PI)+i/3)%1;
        fleck('#edffad',x-59*u+10*Math.sin(7*u),y-68*u,8*Math.sin(u*Math.PI));
      }
    }
  }
}
function bugs(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,tint,shade,e,oval,p,b,l,hook,fleck,gem,halo}=d;
  const mite=!n,fly=n===1,jewel=n===3,col=[purple,'#86413e','#d1bb98','#199e87'][n];
  pair(s=>{
    for(let i=0;i<(mite?4:3);i++){
      const x=mite?-37+i*27:-35+i*34;
      const step=d.stride===undefined?undefined:footfall(d.stride,s,i,mite?.38:0);
      const twitch=mite?pulseAt(d.phase,1.1+i*.71+s*.37,10):0;
      const h=13*(step?.lift??0)+14*twitch;
      const delta=step?21*step.reach:fly||d.phase===undefined?18*t*s*(i%2?1:-1):11*twitch;
      const knee=x*1.36+4*i+9*(step?.reach??0),end=x*1.73+delta,leg=fly?'#906552':col;
      l(leg,mite?5:7,x,6,knee,53-h*.4);
      l(leg,mite?5:7,knee,53-h*.4,end,(mite?89:71)-h);
      if(!fly)fleck(tint(col),knee,53-h*.4,5);
    }
    if(mite){
      const arc=swayAt(d.phase??d.stride,s*1.08);
      hook(col,5,37,10,99,29+18*arc,114-14*arc,73+s*t*14+13*arc);
    }
    else if(jewel){hook('#87cfb8',6,56,14,78,65,108,51+14*t*s)}
    else if(!fly){hook(shade(col),11,53,14,101,30,91,6+t*4*s+15*pulseAt(d.phase,.7,7)+4*swayAt(d.phase,.9))}
  });
  if(mite){
    const flex=swayAt(d.phase??d.stride,.72);
    oval('#977890',-13,0,57,35+4*flex);oval(purple,38,0,25,22);
    for(let i=0;i<3;i++)l('#473348',5,-43+23*i,-29-3*flex,-56+23*i+6*flex,1,-39+23*i,26+3*flex);
    pair(()=>fleck('#d9aec4',51,12,6));return;
  }
  if(fly){
    oval(col,-15,0,57,34);oval('#754f45',26,0,35);
    pair(s=>{
      const buzz=d.phase===undefined?0:Math.sin(2*d.phase+.14*s);
      at(15,16,-.41-.36*t+.31*buzz,()=>{
        b('#c3baa4',9,4,-20,-13,-114,6,-99,36,-63,34);
        l('#807470',3,-93,18,-40,18,5,2);l('#807470',2,-36,17,-57,2);
      },1,1+.11*t*s-.22*buzz);
      oval('#ca332a',50,19,23,21);l('#fd9c76',4,44,28,37,21,38,14);
    });return;
  }
  oval(shade(col),-26,0,51,34);
  oval(shade(col),48,0,32,29);oval(col,14,0,37,43);
  pair(()=>fleck(dark,60,21,6));
  pair(s=>at(0,0,-(jewel?.31:.13)*pulseAt(d.phase,1.95+s*.22,jewel?3:6),()=>{
    if(jewel)b(col,13,2,3,53,-55,46,-119,3,-78,1);
    else b(col,13,2,3,53,-33,56,-88,26,-78,1);
    l(tint(col,.51),5,0,22,-21,jewel?39:48,-58,jewel?26:31);
    if(jewel){p('#4cd5a3',-9,9,-48,5,-68,23,-25,31);gem(gold,-28,21,10)}
    else{l('#a1896e',4,-34,2,-42,40);for(let j=0;j<3;j++)e(bone,-17-18*j,15+j*3,6)}
  }));
  if(jewel){gem('#6bfce6',15,0,25,.12*t);halo('#5cffe5',15,0,29+16*pulseAt(d.phase,1))}
  else p(bone,12,-26,42,0,12,26,1,0);
}
function smallFur(d:Brush,thief:boolean){
  const {t,dark,bone,gold,at,pair,tint,e,oval,p,b,l,cord,hook,fleck}=d;
  const coat=thief?'#a4784c':'#52434b',x=t*23;
  const sweep=swayAt(d.phase??d.stride,1.3);
  if(thief){
    cord(coat,12,-41,0,-114,x,-167,-48+x,-138,-84+x,-104+13*sweep,-69+x,-117+17*sweep,-43+x);
    l('#533c35',13,-134,-84+x,-108+13*sweep,-68+x,-117+17*sweep,-44+x);
    for(let j=0;j<3;j++)l('#573e34',7,-75-j*18,x*.6-4*j,-78-j*18,9+x*.6-4*j);
  }else cord(coat,13,-52,0,-103,17,-159,x*2-6,-151+16*sweep,-20+x-32*sweep);
  feet(d,coat,48,thief?44:39,15,18,false,thief ? .29 : .61);
  b(coat,-81,0,-64,-39,4,-21,42,-33,56,0,42,33,4,21,-64,39);
  l(tint(coat,.26),7,-61,-9,-22,-19,16,-11);
  if(!thief)pair(()=>{hook('#9b8492',10,9,9,-4,28,-12,18);l('#30283a',5,-36,27,-27,15)});
  at(51,0,.24*t,()=>{
    pair(s=>{
      const turn=10*pulseAt(d.phase,2+s*.42,12);
      p(coat,-22,8,-26-turn,thief?41:45,10,22);p('#ca8b80',-16,18,-21-turn*.7,35,-4,20);
    });
    oval(coat,0,0,32,29);
    if(thief){oval(bone,12,0,23,27);pair(()=>oval('#382636',9,15,17,12,.52))}
    pair(()=>{fleck(thief?gold:'#aff163',14,14,6);oval(thief?bone:'#78616a',24,7,9,8)});
    if(!thief)whiskers(d,23,8,.95);
    e(thief?dark:'#dc9187',30,0,5,6);
  });
}
study('cinder_moth','Winged','ember moth','fiery eyespots and abdomen',8,d=>moth(d,0));
study('spore_puff','Mass','free cap','pollen and open vents',12,d=>puff(d,false));
study('wandering_polyp','Mass','flesh colony','rolling lobes and red tubes',15,d=>puff(d,true));
study('scuttle_mite','Arthropod','membrane mite','long angular legs',8,d=>bugs(d,0));
study('blister_fly','Winged','glut fly','veined wings and red eyes',8,d=>bugs(d,1));
study('bone_scarab','Arthropod','ossuary beetle','bone plates and curved pincers',9,d=>bugs(d,2));
study('soul_moth','Winged','gauze moth','pale swallowtails',8,d=>moth(d,1));
study('manor_mouser','Beast','house cat','green eyes and crooked tail',15,d=>smallFur(d,false));
function school(d:Brush,soul:boolean){
  const {t,dark,at,pair,e,p,b,l,hook,halo}=d;
  const scale=soul?'#8cafe1':'#adced7';
  function fish(){
    const beat=soul&&d.phase!==undefined?2*d.phase:undefined;
    const bend=swayAt(beat,.85),flick=swayAt(beat,1.64);
    pair(s=>{
      hook(scale,14,-43,12*s*bend,-64,22+22*s*bend,-83,36+s*(14*t+34*flick));
      p('#669bb4',17,6,9-15*s*swayAt(beat),32+6*s*bend,-12,12);
    });
    b(scale,-54,16*bend,-1,-27,46,-17,62,0,46,17,-1,27);
    l(light,4,-32,8*bend,0,-11,25,-7);
    pair(()=>e(soul?light:dark,34,11,5));
  }
  if(soul){
    const wake=d.phase===undefined?undefined:2*d.phase;
    pair(s=>hook('#a2c8ff',8,0,9,-86,28+23*s*swayAt(wake,1.6),-131,
      t*s*33+32*s*swayAt(wake,2.8)+15*swayAt(d.phase,.6)));
    fish();halo('#a6eafa',27,0,33);
  }else{
    for(const [x,y,k] of [[-40,48,.46],[-63,-37,.45],[26,51,.34],[-8,-55,.35],[46,-36,.42],[25,3,.68]]){
      if(d.phase===undefined)at(x+t*y*.35,y*(1+t*.37),.12*Math.sin(x+t),fish,k);
      else {
        // A turn travels from the lead fish to the stragglers.
        const wave=d.phase+.021*x+.007*y;
        at(x+15*Math.cos(wave),y*(1+.26*Math.sin(wave))+9*Math.sin(wave),
          .38*Math.cos(wave)+.12*Math.sin(3*wave),fish,k);
      }
    }
  }
}
function jelly(d:Brush){
  const {t,at,oval,ring,l,halo}=d;
  const thrust=d.phase===undefined?0:pulseAt(d.phase,0,3);
  for(let j=-3;j<=3;j++){
    const y=j*12;
    const wave=(lag:number,fallback:number)=>d.phase===undefined?fallback:Math.sin(d.phase-lag+.24*j);
    l(j%2?'#74aaba':light,j%2?4:7,4,y,-49,y*(1.48-.6*thrust)+15*wave(.5,t),
      -88,y*1.17+13*wave(1.9,-t),-144+5*j*j,y*1.82+24*wave(3.3,t));
  }
  at(18+16*thrust,0,0,()=>{
    oval('#6597ac',0,0,61,66);ring(light,5,0,0,57,63);
    for(let i=0;i<4;i++)at(0,0,i*1.57+.13*t,()=>ring('#bbe3ec',7,24,0,15,13,0,-2.5,2.5));
    halo('#8ceaff',0,0,74+23*thrust);
  },1-.1*t+.12*thrust,1+.12*t-.24*thrust);
}
function hermit(d:Brush,hoard:boolean){
  const {t,dark,bone,gold,at,pair,e,oval,cord,fleck,gem,halo}=d;
  const col=hoard?bronze:rust;
  pair(s=>{
    for(let j=0;j<3;j++){
      const foot=d.stride===undefined?undefined:footfall(d.stride,s,j,.24);
      const dx=foot?24*foot.reach:d.phase===undefined?s*t*14:0;
      cord(col,8,-43+j*26,22,-42+j*31+(foot?.reach??0)*9,56,-68+j*32+dx,79-16*(foot?.lift??0));
    }
    const hide=pulseAt(d.phase,2.2,hoard?9:4);
    const pinch=pulseAt(d.phase,s>0?4.1:5.2,15);
    const x=55-22*hide+11*pinch,y=53-13*hide;
    cord(col,10,18,20,31,56,x-3,y+3);
    claw(d,x,y,-.34+t*s*.18-.36*hide,s>0?.66:1.1,hoard?gold:'#de9354',false,pinch);
    const eye=70-36*hide+5*swayAt(d.phase,s);
    cord(col,7,29,9,eye,20);fleck(dark,eye+1,21,8);e(bone,eye+3,20,3);
  });
  oval(col,23,0,32,28);
  // Gem, studs and spiral ride one pivot as the animal ducks inside.
  const live=d.stride??d.phase;
  at(-29+21*pulseAt(d.phase,2.2,hoard?9:4),8*swayAt(d.stride,.64),live===undefined?0:.12*t,()=>{
    at(0,0,live===undefined?.12*t:0,()=>spiral(d,0,0,hoard?'#edb241':'#e5bb80',.91));
    if(hoard){
      for(let i=0;i<6;i++)at(0,0,1.047*i+(live===undefined?.13*t:0),()=>{
        gem(i%2?'#e99b32':'#ffe688',55,0,14);
        const glint=pulseAt(live,.64*i+2.75,20);
        if(glint>.01)halo('#fff5bf',55,0,20*glint);
      });
      gem('#49ddd0',0,0,24);halo('#ffdd63',0,0,30+21*pulseAt(live,3.7,6));
    }
  });
}
function canopy(d:Brush){
  const {t,dark,gold,at,pair,oval,b,hook,fleck}=d;
  const w=wingBeat(d.phase,5,.38);
  for(let j=-2;j<=2;j++)hook(j%2?'#3975ba':'#62aee1',18,-26,j*6,-94,j*13+8*w.bank,-151+j*j*13,j*(17+6*w.fan)+14*t+14*swayAt(d.phase,1.3+j*.27));
  pair(s=>at(6,13,.52+.32*(d.phase===undefined?t:w.sweep)+.063*s*w.bank,()=>{
    b('#296e54',-32,4,23,-12,44,72,-47,62);
    for(let j=0;j<4;j++){
      hook(j%2?'#388cc0':'#275981',19,17-j*11,35,16-j*11,81,-23-j*16+(19-2*j)*w.tip,109-10*j-11*w.fold);
      hook('#71c463',16,12-j*11,16,10-j*11,44,-6-j*15+10*w.tip,76-j*8-6*w.fold);
    }
  },1,1-.37*w.fold));
  oval('#469851',1,0,61,26);oval('#51ad65',39,0,31,28);
  pair(()=>fleck(dark,52,17,6));hook(gold,24,57,0,98,-8,80,22);
  for(let j=-1;j<2;j++)hook('#db4437',12,31,7*j,10,14*j,-9+7*w.fan,17*j);
}
study('silver_shoal','Beast','shoaling fish','six scattering silver bodies',10,d=>school(d,false));
study('moon_jelly','Mass','moon jelly','four loops and drifting tentacles',15,jelly);
study('hermit_scuttler','Arthropod','hermit crab','spiral shell and uneven claws',11,d=>hermit(d,false));
study('gilded_scuttler','Arthropod','treasure crab','gilt spiral and emerald',14,d=>hermit(d,true));
study('jewel_beetle','Arthropod','gem beetle','faceted emerald wing cases',8,d=>bugs(d,3));
study('soul_minnow','Spirit','river minnow','trailing silver gauze',8,d=>school(d,true));
study('canopy_screecher','Winged','jungle parrot','hooked bill and blue train',14,canopy);
study('ruin_tailthief','Beast','masked thief','curled prehensile tail',14,d=>smallFur(d,true));
study('pale_hart','Beast','ghost stag','white mane and pale antlers',25,d=>deer(d,true));
study('gleam_dove','Winged','sun dove','light ring and gilded primaries',10,d=>dove(d,true));
study('star_moth','Winged','celestial moth','constellation spots',9,d=>moth(d,2));
study('zephyr_darter','Winged','wind darter','streaming tail and glass wings',9,d=>swift(d,2));
