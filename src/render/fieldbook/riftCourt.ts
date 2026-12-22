import {cycleProgress,footfall,golemStep,processionStep,pulseAt,swayAt,swingChain} from './livingMotion';
import {study} from './passEighteen';
import type {Brush} from './portraitInk';
import {talons} from './pitImps';

const wine='#6a2234',red='#b3343e',scarlet='#e64a37',coal='#391e30',tip='#ffc084';
function dread(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,cord,hook}=d;
  const beat=d.phase??d.stride;
  const scent=pulseAt(d.phase,2.2,5);
  processionStep(d,wine,44);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,1);
    const brace=pulseAt(d.phase,1.7+s*.46,8),curl=step?.lift??brace;
    const x=61+(step?27*step.reach:11*s*t-18*brace),y=71-14*curl;
    const flare=17*brace+10*s*swayAt(d.stride,.64);
    p(wine,3,25,-48,79,-108,83+flare,-57,43,-119,40+flare*.64,-52,11);
    hook(red,13,-8,27,-55,36,-113,39+flare*.64);
    cord(red,26,-17,35,12,72+7*curl,x,y);
    // The dewclaw and the three long talons turn on the same wrist.
    at(x,y,-.48*curl,()=>{
      talons(d,0,0,-.25,1.17,red,bone);
      hook(bone,11,0,12,-16,21,-33,7);
    });
  });
  oval(wine,-13,0,56,43);
  pair(()=>{oval(red,-6,39,28,21,.42);hook(tip,15,-5,47,-30,78,-56,61)});
  at(38+6*t+12*scent,0,.14*swayAt(beat,1.2),()=>{
    p(wine,-38,-27,10,-38,49,-21,58,0,49,21,10,38,-38,27);
    pair(()=>{
      hook(bone,17,2,26,15,67,66,41);
      p(red,-23,8,19,3,45,11,-7,16,-32,40);
      p(coal,7,24,18,12,41,10,28,23);e(glow,24,16,7,3,-.31);
      p(tip,37,23,44,16,53,32);
    });
    p(red,-19,0,9,-9,46,0,9,9);
  });
}
function warlord(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,b,l,cord,hook}=d;
  const beat=d.phase??d.stride;
  const inhale=pulseAt(d.phase,1.56,6),snarl=pulseAt(d.phase,2.68,9);
  const head=45+5*t+7*snarl-8*inhale,turn=.095*swayAt(beat,1.9);
  processionStep(d,wine,60);
  oval(wine,-16,0,70,57+6*inhale);
  pair(s=>{
    const step=d.stride===undefined?undefined:golemStep(d.stride,s);
    const x=47+(step?28*step.swing:12*t*s-14*inhale);
    const y=76+13*inhale-15*(step?.curl??0);
    oval(red,-31,45+8*inhale,42,29,.46);
    cord(red,38,-19,51,-5,74+8*inhale,x,y+3);
    talons(d,x,y,-.11-.26*(step?.curl??snarl),1.28,red,bone);
    for(let j=0;j<3;j++)hook(wine,19,-19-j*13,56-j*21,-48,62-j*17,-88-j*11,60-j*23);
    // Keep each scimitar horn, its bands and tip on the skull pivot.
    at(beat===undefined?45:head,0,s*turn,()=>{
      hook(coal,33,-15,28,-71,106,-165,61);
      hook(tip,17,-100,74,-129,79,-165,61);
      for(let j=0;j<3;j++)l('#a66452',3,-44-11*j,38+j*6,-33-11*j,57+j*6);
      hook('#fe7750',9,-24,19,-59,30,-103,13);
    });
  });
  at(head,0,turn,()=>{
    b(wine,-47,-23,-21,-45,33,-34,61,-24,62,24,33,34,-21,45,-47,23);
    const jaw=19*snarl+4*pulseAt(d.stride,2.4,5);
    p(coal,48,-27,58+jaw,0,48,27,30,0);
    if(jaw>.01){
      d.halo(scarlet,53+jaw*.4,0,jaw);
      l(tip,Math.min(4,jaw*.36),55+jaw*.65,-7,59+jaw*.84,0,55+jaw*.65,7);
    }
    pair(()=>{
      hook(iron,15,-13,30,-46,62,-60,29);
      p(red,-35,35,-17,5,12,1,38,12,3,17);
      p(coal,27,8,40,8,26,23,3,24,15,11);
      e(glow,23,16,9,5,-.3);e(coal,26,15,2,5);
      hook(scarlet,10,37,29,15,43,-10,27);
      hook(bone,9,51+jaw*.38,19,36+jaw*.25,37,23,28);
      p(tip,46+jaw*.21,6,53+jaw*.4,9,43+jaw*.29,14);
    });
    p(red,-36,0,-7,-10,38,0,-7,10);
    p(wine,25,0,40,-7,47,0,40,7);
  });
}
const iron='#673333';
function whelp(d:Brush){
  const {t,bone,gold,glow,pair,oval,p,b,cord,hook,fleck}=d;
  pair(s=>{
    const fore=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const rear=d.stride===undefined?undefined:footfall(d.stride,s,1,.76);
    const stance=d.phase===undefined&&d.stride===undefined?11*t*s:0;
    const x=55+19*(fore?.reach??0),y=49+stance-13*(fore?.lift??0);
    const u=-77+15*(rear?.reach??0),v=40+stance-12*(rear?.lift??0);
    cord('#ae4933',17,-21,15,-58,v+9,u,v);
    cord(scarlet,14,28,17,31,48,x,y+1);
    talons(d,x+2,y,-.5,.52,scarlet);
    const heat=pulseAt(d.phase,1.82+s*.43,4)+pulseAt(d.stride,.76+(s<0?0:Math.PI),6);
    if(heat>.01)d.halo('#ff892e',u-10,v-4,18*heat);
    fleck(gold,u-10,v-4,5+2*heat);
  });
  oval('#ca5331',-16,0,50,41+6*pulseAt(d.phase,1.5,4));
  b('#ec713c',-23,-33,44,-52,78,-9,71,21,18,48,-27,34);
  pair(()=>{
    hook(bone,15,-6,28,-22,48,-37,62+9*pulseAt(d.phase,1.5,4));
    fleck(coal,43,21,10);fleck(glow,45,20,6);
    p(coal,54,5,62,0,66,16);p(bone,55,6,63,10,55,17);
  });
  for(let i=0;i<3;i++)hook(iron,10,-17-12*i,2,-39-12*i,-10,-43-i*15,0);
}
function gorger(d:Brush){
  const {t,bone,at,pair,oval,b,l,cord,hook,gaze}=d;
  const meat='#cc4251',pink='#ff8674';
  const phase=d.stride??d.phase;
  const lick=pulseAt(phase,2.2,5);
  pair(s=>{
    const y=s===1?71:53,x=s===1?31:62;
    const scan=swayAt(phase,s*1.26);
    const X=x+8*s*t+17*scan;
    // Keep the shorter stalk clear of the twisted mouth at full reach.
    const Y=phase===undefined?y+3:(s>0?90:77)+12*swayAt(phase,s*1.26+.9);
    const pull=swayAt(d.stride,s*Math.PI/2);
    cord(wine,21,-13,25,-37+8*pull,y,-3+23*pull,y);
    oval(meat,-10+23*pull,y,21,14);
    cord(meat,11,9,18,x-32,y+16,X,Y);
    // The lid closes over a solid bulb, so a blink cannot erase the end of the stalk.
    const radius=s===1?15:12;
    if(phase!==undefined)oval(wine,X,Y,radius*1.16,radius*1.1);
    gaze(X,Y,radius,wine,false,d.phase===undefined?undefined:d.phase+s*1.47);
  });
  at(0,0,0,()=>{
    b(meat,-100,-1,-69,-63,4,-53,66,-32,65,35,-25,67,-81,45);
    for(const [x,y,r] of [[-62,-9,24],[-51,20,22],[-26,-25,24],[-12,26,23],[7,-11,31]])oval(meat,x,y,r,r*.83);
    l(wine,5,-36,-49,-53,-19,-31,9,-46,48);
    for(let i=0;i<6;i++)l(coal,4,-52+6*Math.cos(i),-43+15*i,-32+8*Math.cos(i),-37+15*i);
  },1+.055*swayAt(d.stride,1),1+.06*swayAt(phase,.85));
  at(52,3,.22+.16*swayAt(phase,1.3),()=>{
    oval('#ac293f',0,0,42,44);
    b(coal,-18,-32,35,-37,42,-4,10,41,-38,34,-17,4);
    hook(pink,16,-26,23,22,16-32*lick,66+22*lick,34+12*t-54*lick);
    for(let j=0;j<4;j++){
      hook(bone,8,-12+j*13,-26,-14+j*14,-18,-6+j*11,-6+j*3);
      hook(tip,7,-24+j*13,27,-21+j*13,19,-18+j*14,5);
    }
  });
}
function cantor(d:Brush){
  const {t,dark,bone,gold,glow,at,pair,e,oval,ring,p,b,l,cord,hook}=d;
  const russet='#9c4631',ash='#54323b',beat=d.phase??d.stride;
  const chant=pulseAt(d.phase,2.3,5),swing=swayAt(d.stride,1.2);
  processionStep(d,ash,39);
  pair(s=>at(0,0,.106*s*swing,()=>{
    p(russet,26,0,-2,42,-77,62,-98,50,-72,41,-103,22,-80,0);
    p('#d07c3e',13,18,-79,52,-72,32,-97,24);
    l(gold,4,-58,45,-49,33,-73,16);
  }));
  const grip=43+16*swing+10*chant;
  cord(ash,15,7,28,grip,53);
  let x=78+11*t,y=54-19*t,tilt=-.27*t;
  if(beat===undefined)l(gold,4,44,54,63,73,x,y);
  else{
    const chain=swingChain(grip,53,7,8,.42,beat,.85,(i,u,v,a)=>{
      ring(gold,3,u,v,6,i%2?2:4,a);
    });
    x=chain.x;y=chain.y;tilt=chain.tangent*.52;
  }
  at(x,y,tilt,()=>{
    oval('#875037',0,0,17,21);
    for(let i=-1;i<2;i++)l(glow,3,7,i*9,-6,i*9);
    ring(gold,4,0,0,16,20);
    if(beat===undefined){
      for(let j=1;j<4;j++)e('#ac8a77',-17-j*9,j*7+7*t,7-j);
    }else{
      d.halo('#f59341',0,0,22+24*chant);
      for(let j=0;j<5;j++){
        const u=cycleProgress(beat,j*1.257);
        d.c.save();d.c.globalAlpha*=(1-u)**2;
        e('#d7b2a1',-12-66*u,9+19*u*Math.sin(7*u+beat),5+12*u);
        d.c.restore();
      }
    }
  });
  pair(()=>{
    oval(russet,9,38,28,17,.55);
    hook(bone,17,9,34,-14,68,-48,65);
  });
  b('#d28442',-57,0,13,-46,48,-33,64,0,48,33,13,46);
  oval(ash,38,0,25,26);
  pair(()=>{hook(gold,7,13,0,14,26,46,27);e(glow,44,12,5,3,-.18)});
  e(dark,53,0,5+5*chant,6+t*3+4*chant);
}
function jailer(d:Brush){
  const {t,bone,glow,at,pair,oval,ring,p,b,l,cord,hook,fleck}=d;
  const phase=d.phase??d.stride;
  const strain=pulseAt(d.phase,1.58,5),release=pulseAt(d.phase,2.96,7);
  oval(wine,-7,0,57,33);
  pair(s=>{
    const x=49+s*t*16-12*strain+9*release;
    const y=64+17*strain+7*swayAt(d.stride,s*1.5);
    cord(red,19,-13,20,-30,56,x,y);
    oval(red,-13,32,27,16,.57);
    talons(d,x,y,-.34+.19*strain,.88,red);
    for(let i=0;i<3;i++)ring('#baa08c',5,x-21-i*7,y-i,6,15);
    hook(bone,14,13,25,-48,69,-84,26);
    // Start at the moving cuff, then trail the links round to the spine.
    for(let i=0;i<=11;i++){
      const q=i/11,a=1.32+q*(Math.PI-1.32);
      const u=Math.cos(a)*102+(x-52)*(1-q)**2;
      const wave=10*swayAt(phase,q*3-.26*s)*Math.sin(Math.PI*q);
      const v=Math.sin(a)*(94-17*(1-q)**5-7*t*s*Math.sin(Math.PI*q))+(y-64)*(1-q)**2+wave;
      ring(i%2?'#b5a594':'#857f80',5,u,v,13,i%2?8:5,a+1.57);
    }
  });
  at(32+4*t-9*strain+6*release,0,.11*swayAt(phase,1.19),()=>{
    b(red,-41,-21,2,-40,41,-22,62,0,40,22,0,40,-41,21);
    pair(()=>{
      hook(coal,12,-15,14,-42,37,-58,12);
      p(wine,36,7,16,3,-21,22,-1,28,14,15);
      p(coal,34,8,14,13,7,25,29,19);fleck(glow,22,15,5);
      l(coal,4,48,0,43,12,29,23);
      hook(bone,7,41,12,50,19,51,24);
    });
    hook(scarlet,10,-14,0,7,1,34,0);
  });
}
study('dread_fiend','Legion','taloned fiend','upturned horns and long ivory fists',26,dread);
study('balor_warlord','Legion','wingless rift tyrant','great swept horns and a heavy biting jaw',53,warlord);
study('ash_whelp','Legion','cinder cub','short tusks and cooling heels',12,whelp);
study('bloodgorger','Legion','sutured flesh','uneven eyestalks and a twisting tongue',30,gorger);
study('brimstone_cantor','Legion','ashfall priest','an ochre cowl and swinging censer',21,cantor);
study('chained_tormentor','Legion','tether fiend','chained wrists and long swept horns',24,jailer);
