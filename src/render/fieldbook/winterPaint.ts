import {hoofPose} from './herdMotion';
import {cycleProgress,footfall,golemStep,processionStep,pulseAt,rimeInclination,swayAt} from './livingMotion';
import {study as plate} from './pageForty';
import type {Brush} from './portraitInk';

const snow='#efffff',steel='#829eaf',lead='#475771',night='#23304c',ice='#95deee',fur='#e1e5dc',blue='#387694';
function shard(d:Brush,x:number,y:number,a:number,k=1){
  const {at,p,wash}=d;
  at(x,y,a,()=>{
    p(ice,-7,0,8,-12,58,0,12,11);
    wash(snow,0,-2,9,-11,56,0,19,-3);
    p('#6796b6',4,3,17,0,52,0,12,10);
  },k);
}
function skull(d:Brush,x:number,y:number,k=1){
  const {t,at,pair,e,p,b,l}=d;
  at(x,y,t*.06,()=>{
    b(fur,-34,-3,-22,-30,11,-25,18,-15,31,-14,31,13,17,16,9,27,-23,28);
    pair(()=>{
      e(night,10,12,11,8,-.52);e(ice,12,11,5,4);
      for(const j of [3,9])l(lead,2,25,j,31,j);
    });
    p(lead,21,-3,19,0,21,3,23,0);
    l(steel,2,-22,-14,-10,-6,-16,-3,-7,2);
  },k);
}
function revenant(d:Brush,n:number){
  const {t,at,pair,oval,p,cord,hook}=d;
  const rider=n===0, bearer=n===2;
  const beat=bearer?undefined:d.phase??d.stride;
  const draft=(rider?12:20)*swayAt(beat,1.38);
  if(bearer){
    pair(s=>{
      const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
      const x=step?-47+34*step.reach:-47,y=step?26-12*step.lift:18;
      cord(fur,8,-12,15,-51,41,x,y);oval(lead,x,y+1,20,12,t*s*.37);
    });
  }else pair(s=>{
    p(rider?blue:lead,16,8,-5,46,-52,35,-98,55+10*s*t+s*draft,-73,24,-114,14*t+draft*.55,-26,2);
    hook(steel,12,-2,37,-55,62,-91,21+10*s*t+s*draft*.73);
    if(!rider){
      shard(d,-36,27,2.47+.29*swayAt(beat,.7*s),.84);
      if(beat!==undefined){
        const u=cycleProgress(beat,s*1.55);
        d.fleck(ice,-71-70*u,33+s*draft+18*u,7*Math.sin(Math.PI*u)**2);
      }
    }
  });
  cord(fur,9,-53,0,34,0);
  pair(s=>{
    for(let j=0;j<3;j++)hook(fur,10,-39+19*j,2,-49+j*19,41,-21+j*19,41);
    oval(rider?'#79b8d1':steel,7,38,18,15);
    if(!rider&&!bearer){
      const reach=21*swayAt(beat,s*1.12),curl=pulseAt(beat,2.3+s*1.12);
      const y=63+s*t*13+13*curl;
      cord(fur,9,12,38,53,49,35+reach*.6,70,84+reach,y);
      for(let j=0;j<3;j++)hook(j===1?ice:fur,7,81+reach,y,105+reach,43+j*17+13*curl,
        114+reach-9*curl,37+j*21+s*t*9+13*curl+13*(1-j)*curl);
    }else{
      const brace=pulseAt(beat,2.15);
      const x=s*((d.stride===undefined?6:8)*swayAt(beat,.45)+7*brace);
      // Keep the fork on the outside of the hound's muzzle.
      const y=(s<0?56:beat===undefined?71:85)+4*swayAt(beat,1.7);
      const tilt=beat!==undefined?.49+.076*swayAt(beat,1.22)-.06*brace
        :t*.1+(bearer?.26*swayAt(d.phase??d.stride,1.42):0);
      cord(fur,10,11,42,-3+x*.45,61,36+x,y);
      if(s<0)hook(steel,11,39+x,y,43+x,y+22,33+x,y+38);
      else at(32+x,y,tilt,()=>{
        cord('#836750',7,rider?-103:-53,0,51,0);
        shard(d,44,0,0,rider?1.31:1.03);
        if(rider)pair(()=>hook(ice,10,43,3,56,28,91,18));
      });
      oval(fur,33+x,y,11,10);
    }
  });
  if(rider)pair(s=>shard(d,1,31,2.75+.11*swayAt(beat,.6*s),1.14));
  at(0,0,(rider?.085:.16)*swayAt(beat,.82),()=>skull(d,rider?39:31,0,rider?.94:1.13));
}
function arcanist(d:Brush,horns:boolean){
  const {t,bone,gold,at,pair,e,oval,p,b,l,cord,hook,fleck,gem,halo}=d;
  const rise=horns?undefined:d.phase??d.stride;
  const heave=pulseAt(rise,2.7);
  if(!horns)processionStep(d,lead,46);
  pair(s=>{
    const reach=s*(14*swayAt(rise,.52)+11*heave);
    b(horns?'#426e82':steel,24,-6,24,28,-31,68,-109,33+12*s*t+12*s*swayAt(rise,1.2),-64,18,-83,-7);
    hook(horns?'#82b2b7':snow,10,-2,20,-26,47,-91,33+t*12*s);
    cord(horns?blue:lead,21,7,22,1+reach*.44,63,38+reach,67+s*t*7);
    oval(steel,40+reach,66+s*t*7,13,12);
    const phase=horns?d.phase??d.stride:undefined;
    if(horns)at(4,19,.07*t+.11*swayAt(phase,s*.75),()=>{
      cord('#ceb58c',8,10,4,27,52,-38,78,-78,77);
      for(let j=0;j<3;j++){
        hook(bone,6,9-j*26,44+j*13,-2-j*29,71,-17-j*30,40+j*11);
        // The outer cords hang from the curved beam between tines.
        const x=10-j*23,y=phase===undefined?53+j*10:[56,68,75][j];
        const angle=phase===undefined?0:.18*t+.42*swayAt(phase,1.35+.54*j+.45*s);
        const length=82+6*j-y;
        const u=x+(phase===undefined?8*t:length*Math.sin(angle)),v=y+length*Math.cos(angle);
        l(gold,3,x,y,u,v-1);
        at(u,v,phase===undefined?-.16*t:-angle,()=>{
          p(gold,-6,-6,6,-6,10,8,-10,8);
          fleck(bone,4*swayAt(phase,1.94+.54*j+.45*s),10,4);
        });
      }
    });
    else if(s===1){
      at(42+reach,72+(rise===undefined?0:s*t*7),-.25+.09*t+.22*swayAt(rise,1.64),()=>{
        cord('#7b6158',7,-110,0,43,0);
        pair(()=>shard(d,26,0,.42,.7));
        halo(ice,56,0,37+21*heave);gem(snow,56,0,18);
        if(rise!==undefined)d.ring(ice,4,56,0,21+8*heave);
      });
    }else{
      for(let i=0;i<3;i++)shard(d,3-i*26,30,1.3+i*.73-.36*pulseAt(rise,2.7+i*.38),.71);
    }
  });
  if(horns)for(let i=-3;i<=3;i++)oval(fur,-11+3*i*i,13*i,17,13);
  else {p(snow,-96,0,-13,-27,32,0,-13,27);gem(ice,-32,0,19)}
  at(0,0,-.135*swayAt(rise,1.23),()=>{
    b(horns?blue:'#afd2df',-29,0,28,-47,66,-23,61,29,21,46);
    oval(night,41,0,22,24);
    pair(()=>{e(ice,46,10,5,3);hook(horns?steel:snow,9,55,26,28,37,7,26)});
    if(horns)gem(gold,17,0,10);
    else halo(ice,47,0,28+12*heave);
  });
}
function saber(d:Brush,x:number,y:number,long:boolean,tilt:number){
  const {t,gold,at,p,l,cord}=d;
  at(x,y,.07*t+tilt,()=>{
    cord(lead,7,-28,0,23,0);
    p(long?ice:steel,17,0,31,-11,long?114:87,0,31,11);
    l(snow,3,24,1,32,-5,long?101:78,0);
    cord(long?gold:night,6,13,-18,21,0,13,18);
  });
}
function court(d:Brush,king:boolean){
  const {t,gold,at,pair,layer,e,oval,ring,p,b,l,cord,hook,fleck,gem}=d;
  const beat=d.phase??d.stride,guard=pulseAt(beat,2.1);
  const roll=swayAt(beat,.83);
  if(king)processionStep(d,lead,53);
  if(king)pair(s=>{
    const billow=s*16*swayAt(beat,1.73+s*.21);
    b('#d4e5f1',13,-8,-19,63,-108,75+12*t*s+billow,-80,4,-99,-17);
    hook(blue,12,-14,42,-42,64,-95,63+11*t*s+billow*.89);
    for(let j=0;j<3;j++){
      const x=-72+j*17,y=24+j*9+billow*(.56-.14*j);
      gem(blue,x,y,8,1.1);
      if(beat!==undefined)fleck(snow,x,y,6*pulseAt(beat,3.85-.43*j,10));
    }
  });
  pair(s=>{
    const shift=s*((d.stride===undefined?6:18)*swayAt(beat,-1.46)-10*guard);
    const x=29+shift,y=73+s*t*8+(king?7:4)*guard;
    cord(lead,23,12,27,-4+shift*.48,62,x,y);
    l(steel,6,7,41,-1+shift*.48,64,x-6,y-2);
    if(!king){
      const boot=d.stride===undefined?undefined:footfall(d.stride,s,0);
      const bx=boot?-52+27*boot.reach:-52,by=boot?37-10*boot.lift:26;
      oval(lead,bx,by,22,15,t*s*.3);cord(steel,14,-13,12,bx+7,by+1);
    }
    if(s===1)saber(d,x,y,king,.16*roll+.09*guard);
    else if(!king)at(x-3,y+3-t,-.1*t-.12*roll,()=>{
      const wave=13*swayAt(beat,1.54),tip=18*swayAt(beat,2.38);
      p(blue,-43,0,-141,-6,-117,21+wave*.7,-143,41+tip,-43,40);
      p(snow,-58,2,-123,1,-91,11+wave*.35,-55,34);
      gem(ice,-89,22+wave*.49,14);
      cord('#967754',7,-136,0,45,0);shard(d,44,0,0,.56);
    });
    else{
      // The shield is carried outboard of the face.
      layer('board',()=>at(x,beat===undefined?73:y,-.1*roll,()=>at(-29,-73,0,()=>{
        p(blue,18,46,65,56,74,91,5,113,-9,78);
        p(steel,21,56,58,62,65,85,14,103,1,79);gem(ice,33,79,20);
      })));
    }
    if(s===1||!king)oval(steel,x+1,y,13,11);
  });
  oval(lead,-8,0,51,44);
  for(let j=0;j<3;j++)cord(steel,10,-38+j*14,-29,-45+j*13,0,-38+j*14,29);
  pair(()=>{
    oval(king?'#52799a':steel,3,43,29,22);
    if(king){
      for(let j=0;j<3;j++)shard(d,10-j*13,38+j*5,2.13+.33*j,.78);
      fleck(gold,19,36,8);
    }else ring('#cddae0',4,3,43,21,16);
  });
  if(!king)at(0,0,.14*roll,()=>{
    oval('#99aebc',29,0,33,29);oval(night,48,0,13,22);
    cord(steel,7,3,0,41,0,59,0);pair(()=>e(ice,51,10,6,3));
  });
  else layer('head',()=>at(0,0,-.12*roll,()=>{
    oval(night,26,0,36,32);
    pair(()=>{
      hook(fur,14,37,24,76,29,78,5);
      hook(steel,24,39,18,20,31,-14,10);
      e(ice,46,10,7,4,-.42);
    });
    shard(d,33,0,3.14,1.26);gem(gold,26,0,10);
  }));
}
function giant(d:Brush){
  const {t,bone,at,pair,e,oval,p,l,cord,hook,gem}=d;
  const beat=d.phase??d.stride;
  const inhale=pulseAt(d.phase,1.76,4),exhale=pulseAt(d.phase,3.34,4);
  const lag=swayAt(beat,1.46);
  pair(s=>{
    const step=d.stride===undefined?undefined:golemStep(d.stride,s);
    const x=47+(step?19*step.swing:s*t*8)-s*14*inhale;
    const y=84-7*inhale+6*(step?.settle??0);
    const boot=-67+23*(step?.reach??0),heel=step?48-12*step.lift:36;
    cord('#455064',25,-22,17,-50,37,boot-2,heel-4);
    oval(lead,boot,heel,25,20,.2*s*t+.24*(step?.lift??0));
    cord('#618699',33,4,46,-3,85,x-2,y+1);
    oval(steel,9,52,36,31);cord(lead,12,34,68,27,98);
    l('#c6dbe0',5,-22,53,10,84,31,59);
    if(s===1)at(x+3,y,t*.12+.19*lag-.21*inhale,()=>{
      cord('#795444',10,-106,0,57,0);
      p('#4c566a',30,-25,71,-33,81,-19,81,23,70,30,30,25);
      cord(steel,9,60,-25,62,22);
      gem(ice,44,0,10);
    });
    oval('#608199',x,y,20,17);
    for(let j=0;j<3;j++)l('#a3c8d6',3,x-3+j*7,y-7,x-5+j*7,y+3);
  });
  oval('#526175',-16,0,57,51);
  for(let j=-1;j<=1;j++)cord(steel,14,-35+18*j,-38,-43+j*18,0,-35+18*j,38);
  // The plumes start at the nostrils, inside the same joint as both tusks.
  at(10*exhale-6*inhale,0,.12*lag,()=>{
    oval('#8db6bf',31,0,40,38);
    pair(()=>{
      hook(fur,20,34,31,15,61,-19,16);
      hook(bone,15,62,24,97,48,98,13);
      hook('#4c7488',14,62,14,45,37,20,21);
      e(night,50,17,10,7,-.44);e(ice,53,16,5,4);e(snow,55,14,2);
      hook(snow,9,42,8,32,22,26,29);
      hook(fur,8,78,7,65,29,34,34);
    });
    oval('#567c8c',68,0,11,13);
    pair(s=>{
      e('#355367',72,7,3+2*inhale,2);l('#354355',3,80,0,78,12);
      if(d.phase===undefined)return;
      for(let i=0;i<5;i++){
        const u=cycleProgress(d.phase,2.38+i*.24+s*.04)*3.45;
        if(u>=1)continue;
        at(72+72*u,7+25*u*u+6*u*Math.sin(i+5*u),0,()=>{
          d.c.globalAlpha*=.64*Math.sin(Math.PI*u)**2;
          d.halo(ice,0,0,9+25*u);d.halo(snow,2,1,6+15*u);
        });
      }
    });
    for(let i=-1;i<=1;i++)shard(d,16,11*i,3.14-i*.22,.72);
  });
}


function skater(d:Brush){
  const {t,at,pair,e,oval,p,b,l,cord,hook,stride,phase}=d;
  const beat=stride??phase;
  pair(s=>{
    // Push out on one blade while the other recovers under the hips.
    const step=stride===undefined?undefined:footfall(stride,s,0);
    const edge=step?.reach??0;
    const lift=step?step.lift**2:0;
    const angle=beat===undefined?-.15+s*.24*t:-.15+.24*edge+.36*lift;
    at(1,12,angle,()=>{
      const push=step?23*edge:0;
      cord(steel,15,-4,0,-55+.45*push,49,-83+push,47);
      oval(blue,-45+.45*push,34,17,10,-.57);
      at(push,0,0,()=>{
        p(ice,-119,54,-83,36,-20,63,-74,55);
        l(snow,3,-105,51,-81,40,-41,55);
      });
    });
    // Counterbalance the extension with the opposite shard arm.
    const arm=beat===undefined?angle:-.15-.36*edge+.19*swayAt(phase,s*.72);
    at(1,12,arm,()=>{
      cord(blue,11,19,12,-1,57,36,70);
      oval(night,34,70,11,9);
      shard(d,40,68,-.28,1.22);
    });
  });
  b('#4e89ac',-77,0,-9,-20,14,-38,49,0,14,38,-9,20);
  pair(()=>hook(snow,8,21,22,2,28,-33,10));
  at(0,0,.14*swayAt(beat,1.27),()=>{
    oval(steel,34,0,24,19);
    pair(()=>{e(night,45,8,8,4,-.37);e(ice,48,8,4,2)});
    hook(ice,19,32,0,-1,-29,-66,-15+t*10+14*swayAt(stride,.55));
  });
}
function ram(d:Brush){
  const {t,bone,at,pair,e,oval,ring,p,cord,hook,gem}=d;
  pair(s=>{
    for(const k of [-1,1]){
      const step=hoofPose(d,s,k,20,10*s*t*k);
      const x=k*48+step.reach,y=63-11*step.lift;
      cord(night,17,k*34,28,k*37,64,x,y);
      oval(steel,x+3*k,y-1,15,12);
    }
  });
  oval('#647e95',-14,0,83,52);
  for(let i=0;i<3;i++){
    const x=-53+i*27+5*swayAt(d.stride??d.phase,(2-i)*.87);
    cord(i===2?steel:'#9db3c4',20,x,-41,x-23,0,x,41);
    pair(()=>shard(d,x,31,2.3,.65));
  }
  pair(()=>{
    oval(lead,33,34,35,27);
    at(42+5*swayAt(d.stride??d.phase,.4),55,.13*t,()=>{
      ring('#584d53',24,0,0,35,30,0,-1.6,3.59);
      ring('#d8c9a8',18,0,0,35,30,0,-1.6,3.59);
      ring(bone,5,0,0,40,34,0,-1.6,3.59);
      hook('#c7b99a',17,-31,-14,-16,-35,-5,1);
    });
  });
  oval('#627489',65,0,36,29);oval(night,95,0,14,17);
  pair(()=>{hook(steel,12,81,16,65,34,11,8);e(ice,82,13,7,4,-.31);e(steel,101,7,4)});
  p('#acc5d5',21,0,64,-19,83,0,64,19);gem(snow,57,0,16);
}
function bier(d:Brush){
  const {t,pair,oval,p,l,cord,fleck,gem,halo}=d;
  pair(()=>{
    cord('#343644',12,-89,55,84,55,111,43);
    cord(steel,5,-84,56,85,56,109,44);
    for(const j of [-1,1])cord(lead,10,53*j,31,53*j,66);
    for(let i=0;i<5;i++)shard(d,-74+29*i,36,1.77,.3+.14*(i%2));
  });
  p('#504143',-93,-31,49,-45,89,-24,89,24,49,45,-93,31);
  p('#a5c3cb',-88,-28,47,-40,82,-20,82,20,47,40,-88,28);
  for(let i=-2;i<=2;i++)l('#7d9da5',3,-83,i*10,69,i*11);
  for(const x of [-71,0,55]){
    cord(lead,7,x,-32,x,32);
    pair(()=>fleck(fur,x,28,4));
  }
  oval(night,-40,0,31,26);gem(snow,32,0,18);halo(ice,-40,0,31+t*13);
}
function heart(d:Brush){
  const {t,ring,p,gem,halo}=d;
  const tilt=.9+.15*t+(d.phase??0);
  const beat=pulseAt(d.phase,1.1,4);
  halo(ice,0,0,94+t*6+18*beat);
  ring(ice,5,0,0,89,29,tilt,3.14,6.29);
  for(let i=-1;i<=1;i++)shard(d,-27,i*25,3.14-i*.36,.85);
  p('#659ebc',-64,0,-25,-43,28,-46,72,0,20,47,-19,42);
  p(ice,-46,0,-19,-35,20,-30,47,0,17,30,-23,33);
  gem(snow,6,0,35+15*beat,0);ring(snow,4,0,0,89,29,tilt,0,3.14);
  if(d.phase!==undefined)d.at(0,0,tilt,()=>d.pair(s=>gem(snow,88*s,0,10)));
}
function winter(d:Brush){
  const {t,phase,at,pair,oval,hook,fleck,halo}=d;
  // A calving shelf. Dark cavity under the snow, lit from inside.
  oval('#344761',0,0,84,67);
  for(let i=0;i<17;i++){
    const a=i*.3696;
    const drift=phase===undefined?0:Math.sin(phase-2*a);
    at(Math.cos(a)*(55+13*drift),Math.sin(a)*(47+13*drift),a,()=>{
      shard(d,0,0,.18*Math.sin(i+t)+.26*drift,.7+.29*Math.sin(i*2.7+t));
    });
  }
  oval('#d0e2e7',0,0,79,63);
  for(let i=-2;i<=2;i++)shard(d,3,20*i,3.14-.34*i,1.51-.13*Math.abs(i)+.08*Math.sin(i+t));
  oval('#426282',34,0,44,48);oval('#192739',43,0,34,39);
  pair(()=>{
    for(let j=0;j<4;j++)hook(fur,9,47-j*14,42-j*2,60-j*12,52,70-j*14,31);
    hook(snow,11,26,17,42,27,58,11);
    fleck(ice,52,14,5);halo(ice,49,14,15+t*6);
    for(let j=0;j<4;j++){
      if(phase===undefined)fleck(snow,58-32*j,84+j%2*15+t*15,3+j%2);
      else {
        const u=(phase/(2*Math.PI)+j*.25)%1;
        fleck(snow,74-181*u,63+43*u+11*Math.sin(9*u+j),7*Math.sin(Math.PI*u));
      }
    }
  });
  hook(ice,11,37,0,59,5,75,-8);
}
function wick(d:Brush,matron:boolean){
  const {t,at,pair,e,oval,ring,p,hook,fleck,halo}=d;
  const a=(matron?.21:-.88)+t*.18;
  const frost=pulseAt(d.phase,2.44,5);
  pair(s=>{
    if(matron){
      for(let j=0;j<3;j++){
        const spread=pulseAt(d.phase,1.78+.48*j+.12*s,5);
        hook('#678aab',14,-13,16,-62+j*37,23+13*spread,
          -77+j*52+s*t*7+(j-1)*18*spread,79-j*10+27*spread);
      }
      fleck(ice,-75,50,6+4*frost);
    }else{
      p(lead,-13,12,-59,21,-66,1,-109,14+t*16+24*s*swayAt(d.phase,1.65),-57,-8,-50,11);
    }
  });
  // The far half passes behind the face. Keep the shafts and sparks on one plane.
  const motes=(near:boolean)=>{
    if(d.phase===undefined)return;
    for(let j=0;j<3;j++){
      const angle=d.phase*(matron?1:2)+j*Math.PI*2/3,depth=Math.sin(angle);
      if((depth>=0)===near)at(0,0,a,()=>fleck(snow,79*Math.cos(angle),35*depth,6+2*depth));
    }
  };
  ring(ice,5,0,0,79,35,a,3.14,6.29);
  if(matron&&d.phase!==undefined)ring('#a4bdd2',4,0,0,85,43,rimeInclination(t,d.phase),Math.PI,2*Math.PI);
  motes(false);
  oval('#2e4057',5,0,55,43);
  pair(()=>{
    e(ice,40,17,8,6,-.61);halo(ice,40,17,20);
    if(matron)hook('#81b8ce',15,29,30,-42,62,-46,6);
  });
  ring(ice,5,0,0,79,35,a,0,3.14);
  if(matron){
    pair(()=>{hook(steel,10,-5,33,-15,51,-39,66+15*frost);fleck(ice,-39,66+15*frost,6)});
    ring('#a4bdd2',4,0,0,85,43,rimeInclination(t,d.phase),0,d.phase===undefined?6.284:Math.PI);
  }
  if(d.phase===undefined){
    for(const j of [0,2,4])at(0,0,a,()=>fleck(snow,79*Math.cos(j+t),35*Math.sin(j+t),5));
  }else motes(true);
}

plate('hoarfrost_lancer','Upright','couched rider','ice fork and blue glass',16,d=>revenant(d,0));
plate('hoarfrost_wight','Upright','hoarfrost dead','thin claws and split train',17,d=>revenant(d,1));
plate('glacier_shaman','Upright','antler mystic','chime strings and ermine',20,d=>arcanist(d,true));
plate('winter_herald','Upright','winter standard','forked banner and kettle helm',23,d=>court(d,false));
plate('frost_giant','Upright','tusked giant','iron maul and heavy fists',65,giant);
plate('winter_king','Upright','warlord','rune train and ice crest',41,d=>court(d,true));
plate('rime_skater','Upright','lake dancer','blade shins',18,skater);
plate('rime_wrecker','Beast','glacial ram','curled horns and plate',25,ram);
plate('frost_bier','Construct','funeral sledge','coffin on runners',30,bier);
plate('bier_bearer','Part','bound bearer','rail grip and ice blade',13,d=>revenant(d,2));
plate('heart_of_winter','Part','winter relic','orbiting ice',15,heart);
plate('avalanche_herald','Upright','mountain herald','glacial staff and white hood',26,d=>arcanist(d,false));
plate('the_long_winter','Spirit','walking glacier','ice shelf over a hollow',69,winter);
plate('rimewick','Spirit','ember snuffer','forked trail',13,d=>wick(d,false));
plate('rimewick_matron','Spirit','cold clutch','frozen legs and two orbits',25,d=>wick(d,true));
