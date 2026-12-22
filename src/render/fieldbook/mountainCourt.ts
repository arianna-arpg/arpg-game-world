import {study,mounts} from './passThirteen';
import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const shale='#635248',sand='#b08b5d',chalk='#eed19a',coal='#49343b',lava='#f97429',basalt='#814334',snow='#e0ffff',ice='#88cfdc',floe='#4e82a0',abyss='#24405a',cloud='#514268',bolt='#ead4ff',lilac='#9877be';
// The fracture runs across the upper plane and ends at a step in the cliff.
function block(d:Brush,col:string,x:number,y:number,w:number,h:number,a=0){
  const {at,p,tint,shade,l}=d;
  at(x,y,a,()=>{
    p(shade(col,.4),-48,-12,-34,-30,16,-36,43,-17,46,13,23,34,-26,32,-48,11);
    p(col,-48,-12,-33,-31,12,-36,38,-19,21,15,-21,21);
    l(tint(col,.51),5,-39,-17,-30,-26,8,-31,21,-24);
    l(shade(col),3,28,19,21,15,9,3,13,-3);
  },w/94,h/70);
}
function prism(d:Brush,col:string,x:number,y:number,u:number,v:number,w:number){
  const {at,p,tint,shade}=d;
  at(x,y,Math.atan2(v-y,u-x),()=>{
    const h=Math.hypot(u-x,v-y);
    p(shade(col),-6,0,6,-w,h,0,8,w);
    p(col,-6,0,6,-w,h,0,12,1);
    p(tint(col,.72),6,-w,h,0,14,-w*.47);
  });
}
function knuckle(d:Brush){
  const {t,gold,l,fleck}=d;
  block(d,shale,-22,0,128,145,-.1*t);
  for(let i=-1;i<=1;i++){
    const x=36-13*Math.abs(i)+12*t+15*pulseAt(d.phase,1.8+i*.52,6);
    block(d,sand,x,50*i,109,57,i*.1);
    l(chalk,5,x-29,50*i-13,x+8,50*i-17,x+29,50*i-6);
    fleck(gold,x+24,50*i+3,6);
  }
  block(d,'#946640',-45,46,83,55,.48+t*.12-.35*pulseAt(d.phase,2.8,6));
}
function cragmaw(d:Brush){
  const {t,gold,glow,at,pair,p,l,halo}=d;
  pair(()=>{
    // Overlapping rock strata extend beneath the independent fists.
    block(d,shale,-14,100,91,69,.48);
    block(d,sand,-27,96,76,63,.45);
    block(d,shale,27,130,112,54,.37);
    for(let j=0;j<2;j++)block(d,sand,7+25*j,116+13*j,32,58,.49);
    prism(d,chalk,-31,87,-84,124+6*t,12);
  });
  block(d,shale,-3,0,196,172);
  for(let i=0;i<4;i++){
    const fault=pulseAt(d.phase,3.7-.81*i,5);
    const x=-75+i*33-7*fault,h=[77,103,91,67][i]+12*fault;
    block(d,i%2?'#c49c69':sand,x,0,60,h*2,-.07*i);
    l(shale,4,x-10,-h*.63,x+4,-h*.23,x-6,0,x+5,h*.35,x-5,h*.62);
    l(gold,2+5*fault,x-6,-h*.49,x+8,-h*.15,x,2);
    if(fault>.01)halo('#ffce63',x,0,55*fault);
  }
  pair(()=>{
    prism(d,chalk,-38,35,-99,69+6*t,11);
    block(d,shale,58,26,80,52,-.32);
    block(d,sand,46,44,62,29,-.28);
    p(coal,43,31,77,17,88,24,62,38);
    l(glow,7,53,31,82,23);halo(gold,72,25,17);
    prism(d,chalk,77,37,112,24+t*8+15*pulseAt(d.phase,1.5),8);
  });
  at(68+5*t+14*pulseAt(d.phase,1.2),0,0,()=>{block(d,sand,0,0,68,48);p(shale,3,-9,27,-13,34,0,26,12,0,8)});
  mounts(d,'primeval_cragmaw');
}
function caldera(d:Brush){
  const {t,glow,at,pair,e,oval,p,b,l,hook,fleck,halo}=d;
  pair(s=>{
    for(const j of [-1,1]){
      const foot=d.stride===undefined?undefined:footfall(d.stride,s,j===1?0:1,.6);
      const x=j*59+(foot?23*foot.reach:d.phase===undefined?8*t*j*s:0);
      const lift=16*(foot?.lift??0);
      block(d,coal,x,75-lift,70,58,j*-.32);
      for(let i=-1;i<=1;i++){
        block(d,basalt,x+20,78+15*i-lift,49,18,-.28+i*.1);
        fleck(lava,x+34,77+15*i-lift,4);
      }
    }
  });
  block(d,coal,-8,0,204,171);
  pair(()=>{
    block(d,basalt,61,28,73,58,-.6);
    prism(d,'#f7af58',68,43,102,26,9);
    l(glow,6,75,28,89,20);halo(lava,80,23,21);
  });
  block(d,coal,85,0,51,43);l(lava,5,98,-13,93,-9,103,5,98,11);
  // A breached outer wall lets the molten wake flow out of the rear.
  at(-22,0,.09*t,()=>{
    const phase=d.phase??d.stride;
    const surge=pulseAt(phase,2.32,5)+.55*pulseAt(phase,4.95,6);
    e(lava,0,0,73,71);
    for(let i=-4;i<=4;i++)at(0,0,i*.638+.046*swayAt(phase,.58*i),()=>{
      block(d,i%2?basalt:'#a85432',62,0,50,38,.05*t);
      prism(d,coal,47,0,77,9,14);
    });
    for(const s of [-1,0,1])hook(lava,s?10:19,-15,s*17,-63,s*32,-104-t*7-21*surge,s*15+12*swayAt(phase,s));
    b('#ffbf42',-49,-9,-27,-35,24,-36,41,-8,30,27,-18,39,-31,14);
    for(let j=0;j<5;j++)at(0,0,j*1.257,()=>{
      p(basalt,46,-14,56,-3,41,9,21,3);
      l(glow,3,34,-2,45,6,59,-2);
    });
    b(lava,21,0,4,19,-32,15,-24,-13,12,-22);
    for(const [x,y,w] of [[-14,4,8],[12,16,5],[6,-9,7]])oval(glow,x,y,w+t*2);
    halo(lava,2,0,56+33*surge);
    if(phase!==undefined)for(let j=0;j<4;j++){
      const u=cycleProgress(phase,j*1.55);
      fleck(glow,-19-102*u,10*(j-1.5)+8*Math.sin(phase+j),7*Math.sin(u*Math.PI));
    }
  });
}
function procession(d:Brush){
  const {t,glow,at,pair,e,b,l,hook,fleck}=d;
  // A bent swimming spine, with a pair of big forward icebreakers.
  at(-68,10*swayAt(d.phase,2.7),-.22*t+.38*swayAt(d.phase,3.6),()=>{
    b(floe,38,-54,-59,-42,-116,20,-58,9,1,48,53,41);
    pair(()=>prism(d,ice,-25,18,-98,47,15));
  });
  pair(s=>at(0,0,.24*swayAt(d.phase,s*.48),()=>{
    b(floe,34,16,2,83,-77,90+t*12,-37,49,-62,20);
    for(let j=0;j<3;j++)prism(d,ice,-17+j*22,40,-64+j*22,83-j*4+t*7,11);
  }));
  for(let i=0;i<4;i++){
    const x=-80+i*40;
    const y=(13-i*3)*swayAt(d.phase,2.5-.65*i);
    block(d,i===3?'#aadfe2':ice,x,y,85,[73,107,126,111][i]);
    if(i!==3)prism(d,snow,x,y,x-47,y,16);
  }
  at(49+t*6,0,.11*swayAt(d.phase),()=>{
    pair(()=>{
      hook(snow,20,4,34,48,111,107,55-t*9);
      hook(ice,7,15,52,52,93,89,68-t*4);
      block(d,floe,22,27,63,42,-.08);
      e(abyss,36,32,12,7,-.3);fleck(glow,40,32,4.6);
      prism(d,snow,6,25,-33,64,10);
    });
    block(d,'#abdfe7',43,0,63,47);pair(()=>l(abyss,4,55,13,63,9));
  });
}
function thessara(d:Brush){
  const {t,at,pair,e,ring,p,l,gem,halo}=d;
  // A snowflake geode with a clear inner refuge.
  for(let i=0;i<6;i++)at(0,0,i*Math.PI/3+.52,()=>{
    const bloom=pulseAt(d.phase,i*Math.PI/3,5);
    const x=(i%3===0?142:111)+t*7+19*bloom;
    block(d,abyss,52,0,80,59);
    prism(d,ice,50,0,x,0,17);
    pair(()=>prism(d,floe,67,7,95,37+14*bloom,8));
    if(bloom>.03)halo('#cefeff',x-10,0,26*bloom);
  });
  at(0,0,t*.1-(d.phase??0),()=>{
    ring(abyss,31,0,0,59);
    for(let j=0;j<12;j++)at(0,0,j*.524,()=>{
      p(j%2?ice:snow,43,-11,62,-16,76,-6,63,14,43,11);
      l('#fafaff',4,47,-9,46,7);
    });
    for(let j=0;j<6;j++)at(0,0,j*1.047,()=>{
      prism(d,floe,57,0,90,0,8);
      l(snow,3,38,0,48,-4,66,0);
    });
    e(abyss,0,0,43);ring(ice,2,0,0,35+3*t);
    pair(()=>p('#66a8d0',-25,0,-9,22,7,26,27,0,3,6,-4,2));
    gem(snow,2,0,19+t*3,1.57+(d.phase??0));halo(ice,0,0,28+17*pulseAt(d.phase,2,4));
  });
}
function orun(d:Brush){
  const {t,gold,glow,at,pair,ring,p,l,hook,halo}=d;
  const charge=pulseAt(d.phase,2.15,9)+.64*pulseAt(d.phase,2.88,35);
  for(let i=0;i<3;i++){
    const x=-94-14*i;
    hook(i===1?lilac:cloud,21,-33,0,x,17+i*29,x-8,31*i-36+t*19+30*swayAt(d.phase,i*.89));
  }
  pair(s=>{
    const x=6*s*t;
    block(d,cloud,x-35,66,82,58,-.31);
    block(d,lilac,x+16,65,73,68,.48);
    for(let i=0;i<3;i++)prism(d,i===1?bolt:lilac,12-i*23,58,-28-i*29,112-i*9,14);
    hook(lilac,26,46,37,42,134,136,77+t*12-16*charge);
    hook(bolt,9,57,51,58,121,123,85+t*10-14*charge);
  });
  block(d,'#645081',-19,0,152,125);
  ring(cloud,13,-32,0,43,38);ring(bolt,4,-32,0,33,28);
  for(let i=0;i<6;i++)at(-28,0,i*1.047+.23*t+(d.phase??0),()=>prism(d,bolt,27,0,54,8,6));
  pair(s=>{
    l(bolt,3+3*charge,50,78,72,85+6*s*t,80,71,110,88+s*9*t-12*charge);
    if(charge>.02){
      halo('#c3a4ff',106,71,42*charge);
      l('#f6eeff',4*charge,110,88+s*9*t-12*charge,89,52,105,58,76,29);
    }
    l('#bc9af1',4,-47,24,-30,8,-28,17,-9,0);
  });
  at(49+6*t,0,0,()=>{
    block(d,cloud,0,0,100,96);
    pair(()=>{
      p(lilac,-27,21,-42,52,12,43,35,24,8,26);
      p(glow,3,26,34,19,20,32);halo(gold,25,19,16);
      p(bolt,-37,42,-10,59,-24,59,11,88,-2,64,13,64);
      prism(d,lilac,39,22,59,13,6);
    });
    block(d,'#6b5687',33,0,53,33);
    p(cloud,42,0,53,-12,62,0,53,12);
  });
}
study('primeval_cragmaw','Colossus','Cragmaw','folded escarpment and two breakable fists',126,cragmaw);
study('primeval_cragmaw_fist','Fixture','orogen fist','three knuckle slabs and folded thumb',55,knuckle);
study('titan_cindergait','Colossus','walking volcano','breached caldera and heavy basalt feet',166,caldera);
study('titan_istral','Colossus','glacial leviathan','icebreaking tusks and tapering flukes',141,procession);
study('sovereign_rimeheart','Colossus','glasswinter geode','six crystalline spines around a sheltered heart',129,thessara);
study('sovereign_stormcrown','Colossus','storm beast','forked lightning and two swept horns',148,orun);
