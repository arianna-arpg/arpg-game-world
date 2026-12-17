import {study} from './passTwelve';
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
  pair(s=>{
    const x=s*t*21;
    oval(bruise,-46-x,48,43,27,.35);
    cord(skin,31,-3,42,-24,84,32+x,89);
    at(36+x,89,.19*t*s,()=>{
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
  at(43,2,.12*t,()=>cranium(d,'#f1b856',1.12));
  at(3,-44,-.45-.08*t,()=>cranium(d,hot,.57));
  for(let j=0;j<3;j++)hook(bone,10,2,25+j*9,-14,56+j*5,-41,63+j*6);
}
function burning(d:Brush,x:number,y:number,col=hot,k=1){
  const {t,glow,at,b,hook}=d;
  at(x,y,0,()=>{
    for(let i=-2;i<=2;i++)hook(i%2?rust:col,17,0,i*9,-41,i*17,-72+8*i*i,11*i+t*14);
    b(col,-39,-27,6,-35,43,0,17,32,-43,20,-25,0);
    hook(glow,31,19,0,-4,-17,-52,7+t*15);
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
    ring(brass,6,-65,0,19);burning(d,16,0,'#ffac44',1.19);
    b(glow,-3,0,24,-22,58,-14,58,14,24,22);
    pair(()=>{e(coal,42,10,6,4,-.38);hook(gold,6,-54,9,-21,34,8,18)});
    gem(gold,-51,0,12);
  }else{
    burning(d,-13,0,hot,1.37);
    pair(()=>hook('#ff9f42',18,-13,31,-17,52,-57,55+t*11));
    at(19,0,t*.13,()=>{
      cranium(d,hot,1.06);
      pair(()=>{
        hook(bone,12,22,20,54,40+10*t,68,8+6*t);
        hook(bone,6,46,25+5*t,56,21,51,13);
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
  for(let i=-2;i<=2;i++)hook(i%2?robe:silk,26,7,12*i,-39,26*i,-132+14*Math.abs(i),30*i+14*t);
  p(robe,-101,0,-61,-11,-78,-33,-24,-52,42,-28,42,28,-27,48,-94,40,-55,16);
  pair(()=>hook(violet,7,-11,32,-58,33,-104,55+t*9));
  if(reaper)ribs(d,-7,3);
  else{gem(violet,-37,1,24);gem(robe,-37,1,16);fleck('#f5dcff',-37,1,6)}
  limbs(d,s=>[33+s*15*t,60,.15*s*t],s=>{
    if(reaper&&s<0){
      cord(wood,7,-129,0,41,0);
      hook('#c5bcdb',22,42,16,86,-42,31,-109);
      hook(iron,7,51,8,79,-32,48,-82);
      gem(violet,42,2,12);
    }else if(!reaper&&s<0)pages(d);
    else if(!reaper){
      ring(violet,4,14,1,20,20,0,1+t,6+t);
      gem('#dfb2fb',14,1,23,.5*t);
    }else for(let j=-1;j<=1;j++)hook(bone,5,8,j*6,24,j*13,32,9*j-5);
  });
  at(25,0,t*.11,()=>{
    b(silk,-66,0,3,-49,37,-24,47,0,37,24,3,49);
    oval(coal,11,0,26,27);
    if(reaper)cranium(d,violet,.87);
    else pair(()=>{hook(violet,6,-39,2,-3,48,35,20);fleck('#ffdbfc',26,11,5)});
  });
}
function jar(d:Brush){
  const {t,bone,at,pair,oval,ring,b,l,cord,gem,halo}=d;
  pair(()=>ring(brass,9,4,43,22,13,-.18));
  b(tan,-76,-29,-17,-53,31,-40,51,0,31,40,-17,53,-76,29);
  oval(bone,10,0,28,40);oval(brass,28,0,13,33);
  for(const x of [-61,-48])cord(brass,7,x,-33,x,33);
  l(brass,8,-60,0,13,0);
  gem(robe,-23,0,22);gem(violet,-23,0,14);halo(violet,-24,0,20+8*t);
  at(43,0,t*.07,()=>cranium(d,violet,.8));
}
const dyes=['#765455','#b3432e','#436da2','#6953a1','#506a45',robe];
function school(d:Brush,n:number){
  const {t,bone,gold,at,pair,e,oval,ring,p,l,cord,hook,fleck,gem,halo}=d;
  const col=dyes[n],aura=[gold,hot,sea,'#d3c5ff',toxin,violet][n];
  if(n){
    const width=n===5?58:43,len=n===1?111:n===4?91:85;
    p(col,22,0,-7,-width,-len+4,-width-5*t,-len+16,-15,-len-15,6,-len+29,14,-len,width+4,-9,width);
    pair(()=>hook(aura,6,-14,36,-49,width,-len+9,width-9));
  }
  if(n===2)pair(()=>{for(let j=0;j<3;j++)gem(j===0?ice:sea,-4-26*j,34+13*j,27,.77+j*.44)});
  if(n===3)pair(()=>{hook('#968bcf',13,1,24,-34,71,-98,82);hook(gold,8,-30,54,-66,55,-89,66+t*7)});
  if(n===4)for(let j=0;j<3;j++){oval(reed,-27-j*19,-40,11,17,.21);fleck(toxin,-29-j*19,-44,6)}
  ribs(d,-8,n?4:3,n===5?1.17:.97);
  limbs(d,s=>[32+s*t*13,n===0?67:62,.16*s*t],s=>{
    if(!n){
      if(s===1){cord(wood,8,-18,0,48,0);burning(d,46,0,hot,.42)}
      return;
    }
    if(s<0){
      if(n===5)pages(d);
      if(n===4){oval(reed,14,0,14);fleck(toxin,18,2,10);l(brass,6,18,-8,29,-19)}
      if(n===3)hook(gold,8,-106,2,-8,13,35,-8);
      if(n===1)burning(d,14,0,hot,.51);
      if(n===2)gem(ice,9,0,20,t);
      return;
    }
    cord(n===2?iron:wood,7,-124,0,47,0);
    if(n===1){
      burning(d,60,0,hot,.79);pair(()=>hook(brass,10,31,0,45,39,79,13));l(gold,6,41,-17,41,17);
    }else if(n===2){
      for(let j=-1;j<=1;j++)gem(j?sea:ice,61,19*j,j?21:32,.45*j);
    }else if(n===3){
      pair(()=>hook(brass,7,26,0,49,26,83,22));
      l(violet,6,75,-21,48,0,73,-2,55,19);fleck(ice,60,0,5);
    }else if(n===4){
      ring(brass,6,59,15,22,22,0,-2.5,1.6);cord(wood,3,59,36,59,50);
      oval(toxin,60,52,14);halo(toxin,64,56,21);
    }else{at(58,0,.19,()=>cranium(d,violet,.58));pair(()=>hook(gold,6,23,6,52,35,71,20))}
  });
  if(!n){
    oval(wood,-55,0,33);ring(brass,5,-55,0,28);l(brass,4,-82,0,-27,0);
    at(8,-64,.16*t,()=>{
      p(iron,-49,-18,-43,17,32,24,32,-24);
      l(brass,8,-26,-17,-26,17);oval(iron,34,0,16,26);e(coal,36,0,11,19);fleck(hot,37,1,7+3*t);
    });
  }
  at(22,0,t*.11,()=>{
    if(n===1||n===4||n===2){oval(col,-6,0,39,38);pair(()=>hook(aura,9,19,32,-9,45,-59,9))}
    cranium(d,aura,n===5?1.05:.89);
    if(n===4){p(tan,19,0,29,-12,64,0,29,12);l(wood,3,27,0,57,0)}
    if(n===5){
      pair(()=>{for(let j=0;j<3;j++)hook(bone,11,-19,7+j*11,-38,19+j*13,-41-j*10,28+j*11)});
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
  pair(s=>{for(const j of [-1,1])chunk(j*33+t*18*s*j,49,.8)});
  chunk(-13,0,1.76);chunk(36,0,1.03);
  pair(()=>fleck(glow,51,10,5));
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
