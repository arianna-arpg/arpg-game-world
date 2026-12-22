import {footfall,pulseAt,swayAt} from './livingMotion';
import {wingBeat} from './wingMotion';
import {plate} from './expedition';
import type {Brush} from './portraitInk';

const linen='#fff2cd',pearl='#f7f7f1',silver='#9cabb4',bronze='#ab7536',honey='#f3c469',dusk='#393548',plum='#885061';
function pinion(d:Brush,x:number,y:number,rot:number,k:number,color=linen,n=6,strokes=2,delay=0){
  const {t,gold,at,tint,l,hook}=d;
  // The secondary fan catches the stroke after the long feathers.
  const phase=d.phase??d.stride;
  const w=wingBeat(phase===undefined?undefined:phase-delay,strokes,.48);
  at(x,y,rot+(phase===undefined?t*.13:.21*w.sweep+.065*w.bank),()=>{
    for(let i=n-1;i>=0;i--){
      const len=74+i*9-2*i*w.fold;
      hook(i%2?color:tint(color,.5),15,6-i*4,7,-4-i*10,len*.57,-15-i*(15+1.9*w.fan)+(7+i)*w.tip,len-i*i*2);
    }
    hook(color,23,-7,2,29,41,-11+10*w.tip,68);
    l(gold,4,1,0,8,34,-17+6*w.tip,52);
  },k,k*(1-.27*w.fold));
}
function haloRing(d:Brush,x:number,y:number,r:number,col=honey){
  const {t,at,ring,gem}=d;
  ring(bronze,6,x,y,r,r*.92);
  ring(col,3,x,y,r,r*.92);
  if(d.phase===undefined){
    for(let j=0;j<3;j++)at(x,y,j*2.094+.3*t,()=>gem(linen,r,0,6));
    return;
  }
  // Put the lights on the ellipse, including at the short axis.
  for(let j=0;j<3;j++){
    const a=j*2*Math.PI/3-d.phase,u=x+r*Math.cos(a),v=y+.92*r*Math.sin(a);
    d.halo(col,u,v,10+9*pulseAt(d.phase,j*2*Math.PI/3));
    gem(linen,u,v,6,a);
  }
}
function eye(d:Brush,x:number,y:number,k:number,col=honey,offset=0){
  const {t,at,e,oval,b}=d;
  at(x,y,.08*t,()=>{
    b(pearl,-29,0,-7,-26,12,-23,33,0,12,22,-7,27);
    // Shift fixation without closing the lid. Rim eyes scan in sequence.
    const scan=d.phase===undefined?0:Math.tanh(3*Math.sin(d.phase*2-offset));
    const u=5*swayAt(d.phase,offset),v=7*scan;
    oval(col,3+.65*u,.68*v,17);
    e(dusk,7+u,v,10-2*pulseAt(d.phase,offset,6));e(pearl,11+u,v-4,4);
  },k);
}
function mote(d:Brush,watch:boolean){
  const {t,pair,oval,hook,fleck,halo}=d;
  pair(()=>{
    pinion(d,8,19,watch?.08:-.24,watch?1.24:.82,watch?'#e3ecff':linen,watch?8:5,watch?2:5);
    if(watch)hook(silver,8,3,36,-68,89,-146,46+t*13+12*swayAt(d.phase,1.2));
  });
  haloRing(d,28,0,watch?46:43,watch?pearl:honey);
  if(watch){oval(silver,16,0,41,37);eye(d,21,0,1.5,'#89a4bf')}
  else{
    halo('#fff78a',22,0,60+t*8+17*pulseAt(d.phase,2));
    oval('#ffe590',22,0,32);pair(()=>fleck(pearl,37,10,6));
  }
}
function wheel(d:Brush,greater:boolean){
  const {t,gold,at,oval,ring,l,hook,gem,halo}=d;
  const n=greater?8:5,turn=d.phase;
  halo('#ffe28a',0,0,84+t*12);
  if(greater){
    for(let j=0;j<3;j++)at(0,0,j*2.094+(turn===undefined ? .12*t : turn),()=>{
      const wave=(i:number)=>turn===undefined?6*Math.sin(i+t):(.8+2.1*i)*Math.sin(3*turn-.62*i+j*2.094);
      for(let i=0;i<4;i++)ring(i%2?gold:bronze,5,66+15*i,wave(i),10,6);
      gem(gold,126,turn===undefined?3:wave(4),13);
      hook('#f3974f',17,41,43,31,79,-19-9*swayAt(turn,j),94);
    });
    for(let j=0;j<3;j++)ring(linen,6,0,0,82,30,j*1.047-(turn??.23*t));
  }
  oval(greater?bronze:gold,0,0,49,greater?49:39);
  haloRing(d,0,0,70);
  at(0,0,turn===undefined ? .37*t : greater ? -turn : turn,()=>{
    for(let i=0;i<n;i++)at(0,0,i*Math.PI*2/n,()=>{
      if(greater)l(gold,5,12,1,71,0);
      gem(honey,70,0,29);eye(d,70,0,.61,honey,i*2*Math.PI/n);
    });
  });
  if(greater)eye(d,0,0,1.32);
  else for(const j of [-1,0,1])eye(d,j===0?13:-11,j*18,.62,honey,j*.6);
}
function robe(d:Brush,cloth:string,spread:number,length:number){
  const {t,gold,at,pair,shade,b,l,hook}=d;
  const phase=d.phase??d.stride;
  pair(s=>at(0,0,t*s*.08,()=>{
    const hem=9*swayAt(phase,1.1+s*.47);
    b(cloth,29,-8,11,37,-length,spread+hem,-length*.78,13,-length,-12);
    hook(shade(cloth,.18),12,-12,11,-41,23,-length*.89,spread*.69+.7*hem);
    l(gold,4,3,22,-35,31,-length*.84,spread*.84+.8*hem);
  }));
  hook(linen,24,5,0,-44,-6,-length,2+t*9+10*swayAt(phase,1.7));
}
function veil(d:Brush,x:number,col:string,style:number){
  const {t,gold,glow,at,pair,e,oval,l,hook,fleck}=d;
  at(x,0,.06*t,()=>{
    oval(col,0,0,31,29);
    if(style===0){
      oval(dusk,14,0,21,22);pair(()=>fleck(glow,20,9,4));
      hook(linen,11,23,18,10,33,-18,11);
    }else if(style===1){
      oval('#f2d8ac',10,0,18,22);pair(()=>l(dusk,4,15,6,14,13));l(bronze,3,23,-4,23,4);
      pair(()=>hook(col,14,3,20,-18,36,-47,20));
    }else{
      pair(()=>{hook(dusk,9,17,4,14,20,0,22);e(glow,14,11,4,2,-.5)});
      hook(gold,10,32,0,11,-3,-33,0);
    }
  });
}
function trumpet(d:Brush,x:number,y:number,a:number,k:number,delay=0){
  const {t,gold,at,e,oval,ring,b,cord}=d;
  const note=pulseAt(d.phase,delay,7);
  at(x,y,a+.08*t-.13*note,()=>{
    cord(bronze,9,-45,0,20,0);ring(gold,6,6,8,24,15);
    b(honey,0,1,44,-8,61,-25,61,25,42,9);
    oval(bronze,57,0,9,23);e('#643a2e',59,0,5,17);
    if(d.phase===undefined)ring('#ffefc6',3,56,0,27+8*t,31,0,-.87,.87);
    else{
      d.halo(linen,58,0,11+29*note);
      for(let i=0;i<3;i++){
        const wave=pulseAt(d.phase,delay+.36*(i+1),9);
        d.c.save();d.c.globalAlpha*=wave;
        ring('#ffefc6',3,56,0,17+i*11+6*wave,23+i*7,0,-.93,.93);
        d.c.restore();
      }
    }
  },k);
}
function proclamation(d:Brush,voice:boolean){
  const {t,gold,pair,oval,ring,cord,hook}=d;
  pair(s=>{
    pinion(d,-15,21,voice?.16:.41,voice?1.15:1,linen,voice?7:5);
    if(voice)pinion(d,4,19,-.56,.78,honey,5,2,.6);
    cord(voice?plum:bronze,13,0,15,15,47,51,52);
    if(!voice&&s<0){oval(linen,51,52,11,8);hook(honey,7,51,52,72,67,82,55)}
    if(voice||s===1)trumpet(d,53,54,voice?.25:-.29,voice?.88:1.2,voice?2+s*.6:1.3);
  });
  robe(d,voice?plum:'#dad0aa',voice?55:36,voice?137:88);
  haloRing(d,12,0,43);
  if(voice){
    for(let j=-2;j<=2;j++)hook(gold,10,-5,j*6,-65,j*35,-122,j*40+13*swayAt(d.phase,j*.59));
    oval(dusk,26,0,34,28);eye(d,33,0,1.05);
    for(let j=0;j<2;j++)ring(gold,3,52,0,27+j*13+t*7+14*pulseAt(d.phase,3.45+.52*j,6),43+j*15,0,-1,1);
  }else veil(d,27,linen,0);
}
function guard(d:Brush,light:boolean){
  const {t,gold,at,pair,layer,oval,ring,p,l,cord,hook,gem}=d;
  const metal=light?'#d4ab50':silver;
  pair(s=>{
    const push=(light?17:11)*s*swayAt(d.stride);
    const incline=push*.012+(.05*swayAt(d.phase,s*.7));
    pinion(d,-21,26,light?.66:.28,light?.7:.86,light?honey:pearl,light?4:6);
    cord(metal,18,4,24,-2+.6*push,57,41+push,68);
    if(s===1)oval(bronze,39+push,68,11,10);
    oval(metal,-1,37,24,19);l(linen,4,-15,43,4,54,15,40);
    if(s===1)at(46+push,68,.12*t+incline,()=>{
      cord(bronze,6,-107,0,57,0);gem(linen,62,0,29);
      if(!light)pair(()=>hook(gold,7,22,3,47,21,68,11));
    });
    else layer('board',()=>at(46+push,76,-.11*t+incline,()=>{
      if(light){
        p(honey,-29,0,-10,-22,26,-14,42,0,21,19,-14,23);
        gem(pearl,6,0,16);
      }else{
        oval(silver,0,0,37,33);ring(linen,5,0,0,28);oval(gold,3,0,14);
      }
      if(d.phase!==undefined)d.halo(linen,4,0,7+22*pulseAt(d.phase,light?1:3,6));
    }));
  });
  for(let j=0;j<3;j++){
    const shift=5*swayAt(d.stride,j*.42);
    cord(metal,11,-44+j*14+shift,-30,-53+j*14,0,-44+j*14-shift,30);
  }
  haloRing(d,23,0,35);
  layer('head',()=>veil(d,24,metal,2));
  if(light)hook(linen,11,9,0,-62,-14,-106,1+t*14);
}
function lance(d:Brush){
  const {t,gold,at,pair,cord,hook,gem}=d;
  pair(()=>{pinion(d,0,11,.94,1.03,linen,6,3);hook(gold,12,26,21,-52,25,-128,64+t*11+11*swayAt(d.phase,1.7))});
  robe(d,'#cf9f49',25,101);
  haloRing(d,14,0,33);veil(d,16,pearl,2);
  hook('#d68f41',14,5,-6,-55,-41,-103,-17+t*10);
  at(34+11*pulseAt(d.phase,2.6),35,.07*t,()=>{
    cord(bronze,7,-104,0,101,0);gem(pearl,105,0,40);
    if(d.phase!==undefined)d.halo(linen,105,0,5+30*pulseAt(d.phase,2.7,7));
    pair(()=>hook(gold,9,55,3,77,20,102,15));
  });
}
function balance(d:Brush,tribune:boolean){
  const {t,gold,at,pair,e,oval,p,l,cord,gem}=d;
  const phase=d.phase??d.stride;
  if(tribune)pair(()=>pinion(d,-5,19,.22,1.02,honey,6));
  else pair(()=>{oval(dusk,-56,27,23,12,t*.2);oval(silver,4,37,24,21)});
  robe(d,tribune?'#cc8941':'#c9c4b9',tribune?50:68,85);
  haloRing(d,31,0,36);
  veil(d,29,tribune?bronze:pearl,tribune?1:2);
  // The pans hang from the beam and lag its tilt as the load settles.
  const tilt=phase===undefined ? .15*t : (tribune ? .33 : .24)*t;
  at(tribune?-24:-5,0,tilt,()=>{
    cord(bronze,8,0,-95,0,95);
    pair(s=>{
      const lag=phase===undefined?0:-s*(tilt+.14*swayAt(phase,1));
      const x=48*Math.cos(lag),y=77+48*Math.sin(lag);
      l(gold,4,0,94,x+1,y);l(gold,4,0,54,x+1,y);
      at(x,y,lag,()=>{
        oval('#deb66a',0,0,13,26);e('#79553a',3,0,6,18);
        if(phase!==undefined)d.halo(linen,0,0,6+19*pulseAt(phase,s*1.57));
      });
    });
    gem(gold,0,0,13);
  });
  if(!tribune)at(62+11*swayAt(d.stride,1),47,-.14,()=>{
    p(plum,-26,-18,26,-18,26,18,-26,18);gem(gold,0,0,13);
  });
}
function dawn(d:Brush){
  const {t,gold,at,pair,p,l,cord,hook}=d;
  for(let j=0;j<13;j++)at(0,0,j*.483+(d.phase??t*.09),()=>hook(j%2?honey:linen,9,35,0,71,12,107+j%3*9+14*pulseAt(d.phase,j*.483,6),15));
  pair(()=>{
    pinion(d,6,30,-.19,1.03,linen,6);
    pinion(d,-7,26,.68,.93,honey,5,2,.65);
  });
  robe(d,'#d99043',38,119);haloRing(d,0,0,53);
  pair(()=>{for(let j=0;j<4;j++)hook('#a27c2d',11,21-j*14,37,-11-j*14,63,-28-j*14,50)});
  veil(d,19,'#d19d47',1);
  cord(bronze,11,7,24,56,51);at(97,42,-.19,()=>{p(silver,-49,-8,28,-8,58,0,28,8,-49,8);l(pearl,4,-48,1,48,0)});l(gold,5,56,21,62,69);
}
function liturgy(d:Brush,n:number){
  const {t,gold,glow,at,pair,oval,ring,p,l,cord,hook,fleck,halo}=d;
  const lamp=n===0,song=n===1,book=n===2;
  const phase=d.phase??d.stride;
  if(song)pair(()=>pinion(d,-5,18,.76,.68,linen,4));
  if(book)pair(s=>{
    for(let j=0;j<2;j++)hook(j?linen:'#94acbb',14,3,21,-35,43+j*32,-122,27+j*58+t*s*22+13*swayAt(phase,.89+j));
  });
  robe(d,[honey,'#efd399','#c1d2dc','#b39165'][n],lamp?64:song?39:56,91);
  pair(s=>{
    cord(lamp?bronze:silver,12,4,18,22,62,book?86:49,book?30:66);
    if(s===-1&&!lamp&&!book){oval(gold,50,66,10,9);hook(linen,8,51,69,74,74,88,55)}
    if(lamp&&s===-1){
      ring(gold,6,48,68,18,21);
      fleck(linen,49,68,9);
    }
  });
  haloRing(d,21,0,37);
  veil(d,27,[linen,'#ba9252',pearl,'#99866c'][n],lamp||song?1:0);
  if(lamp){
    at(54,72,t*.18+.2*swayAt(phase,.76),()=>{
      ring(bronze,6,0,0,35,29);oval('#825134',2,0,28,21);
      const wick=phase===undefined?0:Math.sin(phase*4)+.48*Math.sin(phase*7);
      halo('#ffe075',0,0,63+9*wick);
      hook('#ffbc4f',29,15,2,-26,23,-42+6*wick,-8+9*swayAt(phase));
      fleck(glow,8,0,14+2*wick);
      pair(()=>l(bronze,4,-19,19,0,12,23,18));
    });
  }else if(song){
    at(76,45,-.65+t*.08,()=>{
      // Pluck from one side to the other. Keep both ends of each
      // string tied to the lyre while its middle vibrates.
      for(let j=-2;j<=2;j++){
        if(phase===undefined){l(linen,3,-26,j*7,23,j*9);continue}
        const delay=1.05*(j+2),note=pulseAt(phase,delay,13);
        l(linen,3,-26,j*7,0,j*8+8*note*Math.sin(13*(phase-delay)),23,j*9);
        halo(glow,2,j*8,2+15*note);fleck(glow,23,j*9,1+3*note);
      }
      cord(bronze,6,23,-28,23,28);
      pair(()=>{cord(gold,8,-30,0,-22,28,0,17,26,29);ring(gold,4,28,29,7)});
    });
  }else if(book)at(95,0,.11*t,()=>{
    p(plum,-29,-50,30,-46,30,46,-29,50);
    pair(()=>{
      p(linen,-23,0,25,0,25,39,-21,43);
      for(let j=0;j<4;j++)l('#8c6753',2,-14+8*j,7,-15+8*j,32);
    });
    if(phase!==undefined){
      // Turn a single leaf about the binding and settle it onto the text.
      const u=phase/(2*Math.PI);
      const edge=40*Math.cos(Math.PI*u),curl=9*Math.sin(Math.PI*u);
      d.c.save();d.c.globalAlpha*=Math.sin(Math.PI*u)**2;
      p(pearl,-23,0,25,0,25+curl,edge,-21+curl,edge);
      for(let j=0;j<4;j++)l(bronze,2,-14+8*j,edge*.16,-15+8*j+curl,edge*.8);
      d.c.restore();
    }
    l(gold,4,-21,0,48,0);
  });
  else{
    const swing=swayAt(phase,.85);
    for(let j=0;j<7;j++){
      const u=j/7;
      ring(gold,3,44-j*14+7*u*swing,67+18*Math.sin(j*.43)+8*t+24*u*swing,9,6);
    }
    at(-56+7*swing,82+9*t+24*swing,.15*t-.21*swing,()=>{
      oval(bronze,0,0,26,21);ring(gold,4,0,0,20,13);
      for(let i=0;i<3;i++)hook('#ded9c3',8,-16,i*9-8,-49,27,-69,21*i-21+14*swayAt(phase,i*.5+2));
      if(phase!==undefined)halo(honey,0,0,13+21*pulseAt(phase,2));
    });
    pair(s=>at(-35,1,.55+.26*swayAt(phase,s*.5),()=>{cord(gold,6,-16,0,28,0);ring(gold,5,-21,0,9);l(gold,4,22,0,22,11)}));
  }
}
function ark(d:Brush){
  const {t,gold,glow,pair,ring,p,l,cord,gem,halo}=d;
  const phase=d.stride??d.phase;
  pair(s=>{
    // Alternate front and rear supports against the middle one.
    for(let j=-1;j<=1;j++){
      const foot=d.stride===undefined?undefined:footfall(d.stride,s,j+1);
      const x=j*47+(foot?19*foot.reach:phase===undefined?9*s*t:0);
      const y=65-(foot?13*foot.lift:0);
      cord(bronze,11,j*41,27,x,y);
      if(phase!==undefined)gem(honey,x,y,10);
    }
    for(let j=0;j<4;j++)ring(gold,5,j*30-51,60+7*Math.sin(j+t)+5*swayAt(phase,j*.73+s),19,9);
    gem(pearl,9*swayAt(phase,s),90+9*t,14,1.57);
  });
  p('#a47a41',-84,-43,66,-43,90,-19,90,29,65,43,-84,43);
  p(linen,-73,-39,57,-39,76,-18,76,19,57,39,-73,39);
  for(const x of [-46,39])cord(bronze,12,x,-43,x,43);
  l(gold,5,-83,0,80,0);haloRing(d,-4,0,35);
  gem(bronze,0,0,25);gem(pearl,0,0,14);halo(glow,0,0,34+t*9+16*pulseAt(phase,3));
}
function gloria(d:Brush){
  const {t,gold,at,pair,e,oval,ring,cord,gem,halo}=d;
  pair(()=>{
    pinion(d,-21,27,.14,.92,honey,5);
    cord(gold,11,4,31,58,70,87,31);
  });
  robe(d,'#bb803f',55,83);veil(d,11,linen,1);
  haloRing(d,-12,0,46);
  at(91,0,d.phase??.34*t,()=>{
    for(let j=0;j<6;j++)at(0,0,j*1.047,()=>{
      const note=pulseAt(d.phase,j*1.047,12);
      if(d.phase!==undefined)halo(linen,49+10*note,0,8+18*note);
      gem(linen,49+10*note,0,12+5*note);
    });
    ring(gold,5,0,0,39+5*t);oval(honey,0,0,24);halo('#ffe985',0,0,62+16*swayAt(d.phase,1.2));e(pearl,0,0,14);
  });
}
plate('cherub_wisp','Spirit','choir light','short pinions',12,d=>mote(d,false));
plate('ophan_wheel','Spirit','watching wheel','eyes on a revolving rim',23,d=>wheel(d,false));
plate('herald_of_the_choir','Winged','trumpeter','flared horn',24,d=>proclamation(d,false));
plate('lampad_of_the_vigil','Spirit','votive bearer','hand lantern and veil',20,d=>liturgy(d,0));
plate('power_of_the_bastion','Upright','marble infantry','round pavise and fork',24,d=>guard(d,false));
plate('radiant_sentinel','Upright','light guard','gilt kite guard',17,d=>guard(d,true));
plate('throne_of_the_law','Spirit','lattice throne','three radiant chains',31,d=>wheel(d,true));
plate('virtue_lance','Winged','diving lancer','swept feathers and long point',23,lance);
plate('dominion_scales','Upright','judge','stone robe book and scales',27,d=>balance(d,false));
plate('watcher_unblinking','Winged','watchful eye','silver pinions',16,d=>mote(d,true));
plate('principality_of_dawn','Winged','dawn archon','laurel and morning rays',37,dawn);
plate('aureole_tribune','Winged','magistrate','balance across shoulders',21,d=>balance(d,true));
plate('seraphal_lyrist','Winged','forum musician','curved golden lyre',18,d=>liturgy(d,1));
plate('chorister_of_the_veil','Spirit','veil singer','open hymnal and sashes',23,d=>liturgy(d,2));
plate('censer_warden','Upright','aisle keeper','keys and censer',21,d=>liturgy(d,3));
plate('reliquary_ark','Construct','walking reliquary','chain bound marble chest',23,ark);
plate('gloria_cantor','Winged','sun singer','ring of six lights',26,gloria);
plate('voice_of_the_throne','Winged','seraph herald','double trumpet and mantle',43,d=>proclamation(d,true));
