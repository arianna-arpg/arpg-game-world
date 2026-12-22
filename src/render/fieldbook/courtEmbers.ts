import {study} from './passTwelve';
import {cycleProgress,footfall,processionStep,pulseAt,swayAt} from './livingMotion';
import {firelight,shedEmber} from './vigilMotion';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';
const coal='#37273a',iron='#625869',brass='#b68447',wood='#684138',tan='#b6966f',violet='#ad91e6',robe='#563d79',silk='#8660ae',hot='#fc762b',rust='#bc3927',sea='#8bdaf1',ice='#e6fcfa',toxin='#b6dc65',reed='#587547';
function seam(d:Brush,x:number,y:number,a:number,n:number){
  const {bone,at,l}=d;
  at(x,y,a,()=>{
    l(wood,4,0,0,n*10,0);
    for(let i=0;i<n;i++)l(bone,3,10*i,-6,10*i+6,6);
  });
}
function graft(d:Brush){
  const {t,bone,at,pair,oval,ring,cord,hook}=d;
  const skin='#ad7e6a',bruise='#855865';
  const phase=d.phase??d.stride;
  const twitch=pulseAt(phase,1.32,12)-.64*pulseAt(phase,2.1,15);
  pair(s=>{
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const x=step?-step.reach*(s>0?24:32):s*t*21;
    const y=89+(step?10*step.lift:5*swayAt(phase,1.5+s));
    oval(bruise,-46-x,48,43,27,.35-.15*(step?.lift??0));
    cord(skin,31,-3,42,-24+(phase===undefined?0:x*.45),y-5,32+x,y);
    at(36+x,y,.19*t*s-.14*twitch,()=>{
      oval(bruise,0,0,s===1?38:28,27);
      for(let j=-1;j<=1;j++)oval(skin,s===1?24:15,14*j,16,10,-.2*j);
      seam(d,-8,-22,1.6,4);
    });
  });
  oval(skin,-13,0,77,69);
  oval(bruise,-47,7,41,52);
  seam(d,-62,-35,.83,8);seam(d,-6,57,-1.36,8);
  cord(wood,13,-58,37,18,-43);cord(wood,9,-61,-36,14,52);
  ribs(d,-16,3,1.12);
  ring(iron,6,-23,4,18);
  at(43+5*swayAt(phase,.9),2,.12*t-.23*pulseAt(phase,2.81),()=>cranium(d,'#f1b856',1.12));
  at(3+8*twitch,-44-5*twitch,-.45-.08*t+.51*twitch,()=>cranium(d,hot,.57));
  for(let j=0;j<3;j++)hook(bone,10,2,25+j*9,-14,56+j*5,-41,63+j*6);
}
function burning(d:Brush,x:number,y:number,col=hot,k=1,kindled=false){
  const {t,glow,at,b,hook}=d;
  at(x,y,0,()=>{
    const lit=kindled&&(d.phase!==undefined||d.stride!==undefined);
    for(let i=-2;i<=2;i++){
      const flame=lit?firelight(d,i*1.31):undefined;
      const x=-72+8*i*i-16*(flame?.lift??0);
      const y=11*i+(flame?19*flame.lean+11*flame.curl:t*14);
      hook(i%2?rust:col,17,0,i*9,-41,i*17+7*(flame?.curl??0),x,y);
      if(lit&&i%2)shedEmber(d,x+4,y,i*1.52,32,4);
    }
    b(col,-39,-27,6,-35,43,0,17,32,-43,20,-25,0);
    const core=lit?firelight(d,.8):undefined;
    hook(glow,31,19,0,-4,-17,-52-14*(core?.lift??0),7+(core?16*core.lean:t*15));
  },k);
}
function ember(d:Brush,caged:boolean){
  const {t,bone,gold,glow,at,pair,e,ring,p,b,cord,hook,gem}=d;
  if(caged){
    pair(()=>{
      p(iron,-62,0,-41,48,41,55,75,28,49,58,-50,60,-81,0);
      cord(brass,9,-65,6,-46,46,23,51);
      hook(bone,11,17,52,48,54,66,20);
    });
    ring(brass,6,-65,0,19);burning(d,16,0,'#ffac44',1.19,true);
    b(glow,-3,0,24,-22,58,-14,58,14,24,22);
    const blink=pulseAt(d.phase,4.6,46);
    pair(()=>{e(coal,42,10,6-5*blink,4,-.38);hook(gold,6,-54,9,-21,34,8,18)});
    gem(gold,-51,0,12);
  }else{
    const bite=pulseAt(d.phase,1.7,12)+.8*pulseAt(d.phase,2.86,16);
    burning(d,-13,0,hot,1.37,true);
    pair(s=>hook('#ff9f42',18,-13,31,-17,52,-57-13*bite,55+t*11+14*swayAt(d.phase,s*1.4)));
    at(19+15*bite,0,t*.13,()=>{
      cranium(d,hot,1.06);
      pair(()=>{
        const gape=d.phase===undefined?0:10-16*bite;
        hook(bone,12,22,20,54,40+10*t+gape,68,8+6*t+gape);
        hook(bone,6,46,25+5*t+gape*.6,56,21+gape,51,13+gape);
      });
    });
  }
}
function pages(d:Brush){
  const {bone,pair,p,b,l}=d;
  pair(()=>{p(wood,-24,0,-19,25,20,29,22,0);b(bone,-21,-1,-15,22,22,25,21,2);for(let j=-1;j<=1;j++)l(wood,2,8*j,5,8*j,16)});
}
function wraith(d:Brush,reaper=false){
  const {t,bone,at,pair,oval,ring,p,b,cord,hook,fleck,gem}=d;
  const phase=d.phase;
  const read=reaper?.74*pulseAt(phase,2.2,2):pulseAt(phase,1.6,5);
  const cast=reaper?.61*pulseAt(phase,4.2,3):pulseAt(phase,3.94,6);
  for(let i=-2;i<=2;i++){
    const hem=swayAt(phase,i*.55+1.8);
    hook(i%2?robe:silk,26,7,12*i,-39,26*i+13*swayAt(phase,.55*i),-132+14*Math.abs(i)+13*hem,30*i+14*t+18*hem);
  }
  p(robe,-101,0,-61,-11,-78,-33,-24,-52,42,-28,42,28,-27,48,-94,40,-55,16);
  pair(s=>hook(violet,7,-11,32,-58,33,-104,55+t*9+(reaper?14*swayAt(phase,1.8+s):0)));
  if(reaper)ribs(d,-7,3);
  else{gem(violet,-37,1,24);gem(robe,-37,1,16);fleck('#f5dcff',-37,1,6)}
  limbs(d,s=>s<0?[33-15*t+17*read,60-7*read,-.15*t-.32*read]:
    [33+15*t+24*cast,60+10*cast,.15*t+.44*cast],s=>{
    if(reaper&&s<0){
      cord(wood,7,-129,0,41,0);
      hook('#c5bcdb',22,42,16,86,-42,31,-109);
      hook(iron,7,51,8,79,-32,48,-82);
      gem(violet,42,2,12);
    }else if(!reaper&&s<0){
      pages(d);
      if(phase!==undefined){
        const page=Math.tanh(3*Math.cos(phase));
        at(0,0,0,()=>{
          p(bone,-20,0,-16,21,19,24,21,0);
          for(let i=-1;i<=1;i++)d.l(wood,2,i*8,5,i*8,16);
        },1,page);
      }
    }else if(!reaper){
      const turn=phase??0;
      ring(violet,4,14,1,20+9*cast,20+9*cast,0,1+t+turn,6+t+turn);
      gem('#dfb2fb',14,1,23+4*cast,.5*t+turn);
      if(cast>.001)d.halo('#e6baff',14,1,47*cast);
    }else for(let j=-1;j<=1;j++)hook(bone,5,8,j*6,24,j*13,32-7*cast,9*j*(1-.7*cast)-5);
  });
  at(25,0,t*.11-.28*read+.21*cast,()=>{
    b(silk,-66,0,3,-49,37,-24,47,0,37,24,3,49);
    oval(coal,11,0,26,27);
    if(reaper)cranium(d,violet,.87);
    else pair(()=>{hook(violet,6,-39,2,-3,48,35,20);fleck('#ffdbfc',26,11,5)});
  });
}
function jar(d:Brush){
  const {t,bone,at,pair,oval,ring,b,l,cord,gem,halo}=d;
  const unseal=pulseAt(d.phase,2.7,5),echo=pulseAt(d.phase,3.68,8);
  pair(s=>ring(brass,9,4,43+3*unseal,22,13,-.18+.25*swayAt(d.phase,s*.34)));
  b(tan,-76,-29,-17,-53,31,-40,51,0,31,40,-17,53,-76,29);
  oval(bone,10,0,28,40);oval(brass,28,0,13,33);
  for(const x of [-61,-48])cord(brass,7,x,-33,x,33);
  l(brass,8,-60,0,13,0);
  gem(robe,-23,0,22);gem(violet,-23,0,14+4*unseal);halo(violet,-24,0,20+8*t+22*unseal);
  if(d.phase!==undefined){
    const phase=d.phase;
    // The straps stay fixed. A pulse rises through the seal and lifts the lid.
    for(const x of [-61,-48])pair(s=>{
      const u=cycleProgress(phase,x===-61?.4:.86)*4;
      if(u<1)fleckSoul(x,s*31*(1-u),u);
    });
    if(unseal>.01){
      halo(violet,43,0,39*unseal);
      ring('#e6cfff',3*unseal,43,0,10,28+4*unseal);
    }
    for(let i=-1;i<=1;i++){
      const u=cycleProgress(phase,2.26+.31*i)*2.35;
      if(u<1)fleckSoul(49+81*u,22*i+13*u*Math.sin(phase*3+i),u);
    }
  }
  at(43+18*unseal-4*echo,0,t*.07+.21*unseal-.12*echo,()=>cranium(d,violet,.8));

  function fleckSoul(x:number,y:number,u:number){
    const size=Math.sin(Math.PI*u)**2;
    if(size<.005)return;
    halo(violet,x,y,16*size);d.fleck('#f7dfff',x,y,5*size);
  }
}
const dyes=['#765455','#b3432e','#436da2','#6953a1','#506a45',robe];
function school(d:Brush,n:number){
  const {t,bone,gold,at,pair,e,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  const phase=n===0?d.phase??d.stride:undefined;
  const raise=n===0?pulseAt(d.phase,2.36,5):0;
  const cradle=12*raise+6*swayAt(phase,1.22);
  const beat=n?d.phase??d.stride:undefined;
  const call=n?pulseAt(d.phase,2.13,5):0;
  const reply=n?pulseAt(d.phase,3.36,6):0;
  const swing=n?12*swayAt(d.stride,-1.57):0;
  const col=dyes[n],aura=[gold,hot,sea,'#d3c5ff',toxin,violet][n];
  if(n){
    const width=n===5?58:43,len=n===1?111:n===4?91:85;
    const hem=12*swayAt(beat,1.45);
    processionStep(d,coal,width+6);
    p(col,22,0,-7,-width,-len+4,-width-5*t+hem,-len+16,-15,-len-15,6+hem,-len+29,14,-len,width+4+hem,-9,width);
    pair(s=>hook(aura,6,-14,36,-49,width+s*hem*.42,-len+9,width-9+s*hem));
  }
  if(n===2)pair(s=>{
    for(let j=0;j<3;j++){
      const bloom=pulseAt(beat,1.67+.47*j+.22*s,6);
      const x=-4-26*j,y=34+13*j+10*bloom;
      gem(j===0?ice:sea,x,y,27+7*bloom,.77+j*.44-.42*bloom);
      if(bloom>.01)fleck(ice,x-5,y+16,5*bloom);
    }
  });
  if(n===3)pair(s=>{
    const flare=pulseAt(beat,1.86+.38*s,7),tip=82+18*flare;
    hook('#968bcf',13,1,24,-34,71,-98,tip);
    hook(gold,8,-30,54,-66,55,-89,66+t*7+9*flare);
    if(flare>.01){
      halo(aura,-98,tip,25*flare);
      l(ice,4*flare,-98,tip,-76,tip-7,-95,tip-12,-89,66+t*7+9*flare);
    }
  });
  if(n===4)for(let j=0;j<3;j++){
    const fizz=pulseAt(beat,1.2+.47*j,8),x=-27-j*19;
    oval(reed,x,-40,11,17,.21);fleck(toxin,x-2,-44-5*fizz,6+2*fizz);
  }
  ribs(d,-8,n?4:3,n===5?1.17:.97);
  // Let the off hand lead. The staff follows the gesture a beat later.
  limbs(d,s=>{
    if(!n)return [32+s*t*13+(s<0?cradle:0),67+6*raise,.16*s*t-.32*raise*s];
    const lift=s<0?call:reply;
    return [32+s*(t*13-swing)+19*lift,62+(s<0?-9:7)*lift,.16*s*t+.25*s*lift-.012*s*swing];
  },s=>{
    if(!n){
      if(s===1){cord(wood,8,-18,0,48,0);burning(d,46,0,hot,.42+.17*pulseAt(phase,2.91,7))}
      return;
    }
    if(s<0){
      if(n===5){
        pages(d);
        if(beat!==undefined){
          const u=cycleProgress(beat,.75);
          if(u<.46){
            // Turn one leaf about its spine. Hide the edge as it crosses upright.
            const angle=Math.PI*u/.46,edge=21*Math.cos(angle),lift=9*Math.sin(angle);
            d.wash('#fff4ce',-21,0,-16+lift,edge,20+lift,edge+2,21,0);
            if(lift>.01)l(violet,2.5,-16+lift,edge,20+lift,edge+2);
            for(let i=-1;i<=1;i++)l(wood,1.8,8*i,0,8*i+lift*.8,edge*.76);
            if(lift>.01)halo(violet,4,0,3*lift);
          }
        }
      }
      if(n===4)at(0,0,.6*call,()=>{
        oval(reed,14,0,14);fleck(toxin,18,2,10);l(brass,6,18,-8,29,-19);
        if(beat!==undefined){
          const u=cycleProgress(beat,1.8);
          if(u<.5)fleck(toxin,29+52*u,-19+65*u*u,6*Math.sin(2*Math.PI*u)**2);
        }
      });
      if(n===3)hook(gold,8,-106,2,-8,13,35,-8);
      if(n===1)burning(d,14,0,hot,.51+.21*call,true);
      if(n===2)gem(ice,9,0,20+8*call,t+.54*call);
      return;
    }
    cord(n===2?iron:wood,7,-124,0,47,0);
    if(n===1){
      burning(d,60,0,hot,.79+.19*reply,true);
      pair(()=>hook(brass,10,31,0,45,39,79,13));l(gold,6,41,-17,41,17);
      if(reply>.01)halo(hot,60,0,41*reply);
    }else if(n===2){
      for(let j=-1;j<=1;j++)gem(j?sea:ice,61,19*j+8*j*reply,j?21:32+7*reply,(.45+.33*reply)*j);
    }else if(n===3){
      pair(()=>hook(brass,7,26,0,49,26,83,22));
      if(beat===undefined){l(violet,6,75,-21,48,0,73,-2,55,19);fleck(ice,60,0,5)}
      else{
        const bend=13*Math.sin(beat*(d.phase===undefined?2:7)),spark=pulseAt(beat,3.29,9);
        const arc=[81,-22,52+bend,-7,79-bend,5,61+bend,12,81,22];
        l(violet,9,...arc);l(ice,2+3*spark,...arc);
        halo(aura,69,0,17+29*spark);fleck(ice,68,0,5+4*spark);
      }
    }else if(n===4){
      ring(brass,6,59,15,22,22,0,-2.5,1.6);
      if(beat===undefined){
        cord(wood,3,59,36,59,50);oval(toxin,60,52,14);halo(toxin,64,56,21);
      }else at(59,36,.68*swayAt(beat,1.53),()=>{
        cord(wood,3,0,0,0,14);oval(toxin,1,16,14);halo(toxin,5,20,21+12*reply);
      });
    }else{
      at(58,0,.19+.29*reply,()=>cranium(d,violet,.58));
      pair(()=>hook(gold,6,23,6,52,35,71,20));
      if(reply>.01)halo(violet,58,0,41*reply);
    }
  });
  if(!n){
    oval(wood,-55,0,33);ring(brass,5,-55,0,28);l(brass,4,-82,0,-27,0);
    const grip=phase===undefined?0:13*t;
    at(8+cradle-grip,-64-6*raise,.16*t-.26*raise+.15*swayAt(d.stride,1.08),()=>{
      p(iron,-49,-18,-43,17,32,24,32,-24);
      l(brass,8,-26,-17,-26,17);oval(iron,34,0,16,26);e(coal,36,0,11,19);fleck(hot,37,1,7+3*t+4*pulseAt(phase,2.62));
    });
  }
  at(22,0,t*.11-.26*raise-.26*call+.18*reply,()=>{
    if(n===1||n===4||n===2){oval(col,-6,0,39,38);pair(()=>hook(aura,9,19,32,-9,45,-59,9))}
    cranium(d,aura,n===5?1.05:.89);
    if(n===4){p(tan,19,0,29,-12,64,0,29,12);l(wood,3,27,0,57,0)}
    if(n===5){
      pair(s=>{for(let j=0;j<3;j++){
        const fan=pulseAt(beat,2.65+.33*j+.15*s,6);
        hook(bone,11,-19,7+j*11,-38,19+j*13,-41-j*10-14*fan,28+j*11+12*fan);
      }});
      l(brass,7,-21,-26,-27,1,-21,26);gem(violet,-20,0,11);
    }
  });
}
function rubble(d:Brush){
  const {t,bone,glow,at,pair,p,l,fleck}=d;
  function chunk(x:number,y:number,s:number){
    at(x,y,t*.16,()=>{
      p('#92806b',-33,0,-17,-23,13,-27,29,-8,19,17,2,27,-28,17);
      p('#c3ac87',-33,0,-17,-23,13,-27,19,-7,-5,14);l(bone,3,-15,-20,11,-23);
    },s);
  }
  pair(s=>{
    for(const j of [-1,1]){
      const step=d.stride===undefined?undefined:footfall(d.stride,s,j>0?0:1,.35);
      const settle=pulseAt(d.phase,2+j*.5+s*.4,5);
      const x=step?23*step.reach:(d.phase===undefined?t*18*s*j:3*s*t);
      const toe=j*33+x,y=49+11*settle-16*(step?.lift??0);
      if(d.phase!==undefined||step)d.cord('#71604e',16,j*17,19,toe,y);
      chunk(toe,y,.8);
    }
  });
  chunk(-13-6*pulseAt(d.phase,2.2),0,1.76);
  const tilt=swayAt(d.phase??d.stride,1.25);
  at(9*tilt,6*swayAt(d.phase),.16*tilt,()=>{
    chunk(36,0,1.03);
    pair(()=>fleck(glow,51,10,5));
  });
}

study('court_abomination','Upright','stitched giant','paired skulls and sutured fists',30,graft);
study('court_ember','Spirit','biting ember','separated flame jaws',13,d=>ember(d,false));
study('court_vigil_flame','Spirit','caged vigil','brass cradle and candle face',14,d=>ember(d,true));
study('court_hex_wraith','Spirit','hexwoven shade','loose thread and spindle',18,d=>wraith(d));
study('court_reaper_wraith','Spirit','soul reaver','ragged cowl and reaping hook',20,d=>wraith(d,true));
study('skeletal_phylactery','Fixture','soul vessel','bound jar and skull lid',16,jar);
study('skeletal_mortarman','Upright','mortarman','cast tube and fuse',17,d=>school(d,0));
study('skeletal_pyromancer','Upright','cinder scholar','split cowl and brazier',17,d=>school(d,1));
study('skeletal_cryomancer','Upright','rime scholar','shoulder prisms',17,d=>school(d,2));
study('skeletal_stormcaller','Upright','storm scholar','conductor yoke and arc',18,d=>school(d,3));
study('skeletal_venomancer','Upright','plague scholar','glass retort and long beak',17,d=>school(d,4));
study('ossuary_lich','Upright','bone regent','splayed bone diadem and codex',24,d=>school(d,5));
study('rubblekin','Beast','rubblekin','quartz feet and stone brows',12,rubble);
