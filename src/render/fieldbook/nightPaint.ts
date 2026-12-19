import {plate,type Brush} from './portraitInk';

const dusk='#403749',fog='#897991',blood='#9f263f',cold='#aeeaff';
function carrion(d:Brush,n:number){
  const {t,bone,gold,at,pair,shade,oval,p,b,l,hook,fleck}=d;
  const condor=n===0,color=condor?'#775c48':'#36354b';
  pair(()=>{
    at(-6,14,-.14*t,()=>{
      for(let j=0;j<6;j++){
        const w=condor?33:24;
        hook(j%2?shade(color,.28):color,w,18-j*4,47,-17-j*14,70,-6-j*19,127-j*j*2);
      }
      b(color,-37,5,4,-8,36,41,26,83,-14,74,-47,44);
      for(let j=0;j<3;j++)hook(condor?'#d1ba91':'#605e7a',15,5,13+j*11,-27,28+j*17,-55,18+j*25);
    });
    hook(color,25,-27,6,-64,16,-92,condor?14:34);
  });
  oval(color,-8,0,56,25);
  if(condor)for(let i=0;i<9;i++)at(26,0,.698*i,()=>oval(bone,19,1,15,13));
  oval(condor?'#ad6554':color,49,0,25,21);
  pair(()=>fleck(gold,60,12,5));
  if(!condor)pair(()=>hook('#55546a',14,12,18,-13,47,-53,49));
  if(condor)hook('#e5c58e',20,66,-4,102,-2,84,17);
  else{p('#191721',66,-12,112,0,66,12);l(fog,3,68,-6,97,0)}
}
function highland(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,shade,e,oval,p,b,l,cord,hook,fleck,gem}=d;
  const elk=n===2,toad=n===1,fur=elk?'#916347':toad?'#85994e':'#817567';
  pair(s=>{
    const dx=s*8*t;
    if(toad){
      oval('#91a44c',-38,47,49,21,-.6);
      cord('#586f38',12,-68,71,-5,50,-42,82);
      cord(fur,12,26,33,13,77,60+dx,68);
      for(let j=-1;j<2;j++)hook('#b7c36e',6,55+dx,68,69,64+j*8,77+dx,65+12*j);
    }else for(const x of [-49,18]){
      cord(shade(fur),elk?18:28,x,21,x-14,49,x+dx,elk?48:61);
      oval(fur,x+dx,elk?46:61,17,13);
    }
  });
  oval(fur,-22,0,elk?70:68,elk?34:54);
  if(elk){
    hook(bone,21,-66,3,-93,1,-109,-8);
    pair(()=>{
      hook('#694535',27,14,19,-29,40,-60,19);
      at(43,19,t*.05,()=>{
        cord('#dfc69a',9,0,0,-11,54,-75,81,-131,67);
        for(let j=0;j<5;j++)hook(bone,9,-16-j*22,40+Math.min(35,j*17),-10-j*27,75+j*7,-7-j*29,82+j*7);
      });
    });
  }else if(toad){
    for(const [x,y,r] of [[-57,3,8],[-21,27,7],[-8,-9,10],[-41,-19,8],[-32,11,4]])fleck('#596b37',x,y,r);
  }else{
    for(const [x,y,r] of [[-60,24,29],[-61,-18,34],[-18,-37,28],[2,31,34],[-24,2,41],[16,-12,24]]){
      at(x,y,.13*t,()=>{
        p('#635e5a',-r,0,-r*.2,-r,r,-r*.3,r*.7,r*.6,-r*.51,r*.82);
        p('#a29782',-r,0,-r*.2,-r,r,-r*.3,r*.27,r*.14);
        l('#d2c4a9',3,-r*.63,-r*.18,-r*.2,-r*.72,r*.48,-r*.36);
      });
    }
  }
  at(48+3*t,0,.07*t,()=>{
    b(elk?'#684739':fur,-43,0,-28,toad?-66:-31,29,toad?-50:-23,53,0,29,toad?50:23,-28,toad?66:31);
    if(toad)l('#484932',5,27,-34,51,0,27,34);
    pair(()=>{
      if(elk)hook(fur,16,1,18,-19,46,-32,36);
      if(toad){oval('#aec164',9,34,15);e(gold,12,34,10);e(dark,13,34,3,9)}
      else{e(dark,11,17,6,5);e(elk?bone:glow,12,16,3)}
    });
    if(!elk&&!toad){gem('#a09379',-15,0,19);pair(()=>l('#53483e',4,9,10,-6,21))}
    if(!toad)oval(dark,41,0,10,elk?13:9);
  });
}
function lamp(d:Brush,x:number,y:number,k:number,light:string){
  const {t,bone,at,pair,oval,ring,b,l,hook,halo}=d;
  at(x,y,.15*t,()=>{
    const metal=light==='#ffae40'?'#aa5d2d':'#78738a';
    ring(metal,7,-35,0,22,19);
    if(light)halo(light,0,0,83);
    b(metal,-39,-26,7,-40,46,-24,46,24,7,40,-39,26);
    oval(light||'#242132',1,0,32,24);
    if(light)hook(bone,17,12,0,-8,-23,-27,6+t*6);
    pair(()=>l(metal,6,-30,17,6,9,36,17));
    l(metal,10,-33,-29,-33,29);l(metal,9,35,-21,35,21);
  },k);
}
function shades(d:Brush,n:number){
  const {t,dark,gold,at,pair,e,oval,ring,p,b,l,hook,fleck,gem,halo}=d;
  const water=n===4,river=n===5||n===6,witch=n===1,mint=river||water?cold:witch?'#6bd6ce':'#baffcf';
  if(n<2||n===5){
    halo(mint,0,0,89+8*t);
    for(let j=0;j<3;j++)hook(mint,12+j*6,14,j*16-13,-49,-46+j*39,-83+12*j,j*35-39+t*19);
    halo(mint,9,0,50);e('#f0ffff',12,0,22+4*t);
    if(river)ring(cold,6,3,0,35,60,.7+.29*t);
    else if(witch){
      for(let i=0;i<2;i++)ring(mint,4,0,0,62+i*17,60+i*12,.56*t+3*i,-1,2.96);
      at(27,58,.25*t,()=>{fleck(gold,19,0,8);b(gold,-16,0,-9,-13,15,-22,15,22,-9,13)});
    }else for(let i=0;i<3;i++)ring('#85dec1',3,0,0,59+i*10,41+i*11,.44*t+i*2.1,-1,.62);
  }else if(n===2){
    pair(()=>{hook(dusk,21,-5,13,-39,62,-86,48+14*t);hook('#58465d',29,-25,12,-59,23,-105,2)});
    oval('#3a334e',7,0,59,43);
    b('#201729',-18,0,40,-39,70,-6,55,38,31,24);
    pair(()=>{halo(cold,37,15,19);e(cold,38,14,9,6,-.46)});
    l('#95c4e5',4,56,-10,61,-2,54,4,58,11);
  }else if(n===3){
    halo('#9587c1',0,0,94);
    for(let i=0;i<5;i++)at(0,0,i*1.257+.36*t,()=>{
      ring(fog,3,0,0,69,72,.3,-.7,.2);
      if(i===1){ring(gold,5,75,12,8);l(gold,6,75,5,75,-22,81,-21)}
      else if(i%2)gem('#bbc9cf',72,4,21,1.2);
      else p('#a47554',62,-23,85,-9,78,29,61,19);
    });
    pair(()=>{hook('#b9b4dd',16,21,9,-13,60,-59,13);e(cold,17,12,6,11,.4)});
  }else if(water){
    pair(()=>{hook('#75c6e5',9,46,50,-7,91,-69,77+t*7);hook('#628aaa',6,-47,46,-73,73,-108,11)});
    oval('#5a7988',0,0,84,78);oval('#264759',0,0,72,68);
    for(let j=0;j<9;j++)at(0,0,j*.698,()=>{
      gem('#88aaba',79,0,13,1.57);
      if(j%2)ring('#91cfe9',4,0,0,46+t*7,46+t*7,0,-.43,.63);
    });
    for(let j=0;j<3;j++)at(0,0,j*2.094+.3*t,()=>{
      halo(cold,24,0,49);hook('#75c0cf',16,22,1,58,-49,-13,-61);fleck('#e3faff',24,0,10);
    });
  }else if(n===7){
    lamp(d,0,0,1.43,'#ffae40');
    pair(()=>{hook('#f3a955',10,-51,15,-79,22,-91,42+t*17);e(dark,25,8,6,3)});
  }else if(n===8){
    hook('#706479',14,-23,0,-39,-67,-75,-34+t*11);
    for(let j=0;j<4;j++)oval(j%2?dusk:'#514a60',-63+j*23,18*Math.cos(j*2.1+t),20+j*3);
    oval('#241f30',28,0,36,32);pair(()=>fleck('#dad0f7',47,12,6));
    hook('#a38ca9',8,46,0,74,-7,91,10+t*12);fleck('#ee9261',91,10+t*12,6);
  }
}
function shroud(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,layer,shade,e,oval,ring,b,l,cord,hook,fleck,gem}=d;
  const far=n===1,hag=n===2,wick=n===3,dead=n===4;
  const hue=far?'#506f83':hag?'#747851':n===0?'#677387':dead?'#393243':'#5a4568';
  if(far){ring(cold,4,9,0,59,50);pair(()=>hook('#7596b3',19,12,22,-43,92,-109,69+t*12))}
  if(hag)pair(()=>hook('#a9b395',11,21,23,-27,69,-57,51+t*8));
  if(n)b(hue,-95,0,-78,-49,0,-44,21,-25,24,24,-29,40,-77,48);
  if(!n||far)for(let i=-2;i<=2;i++)hook(i%2?shade(hue,.23):hue,28,14,i*14,-55,i*27,-97+(i%2)*13,i*21+t*11);
  else pair(()=>hook(hag?'#969377':fog,9,4,21,-39,41,-89,17+t*6));
  pair(s=>{
    cord(hue,18,-3,30,3,60,51+8*t*s,59);
    oval(hag?'#c3b797':far||!n?'#98c8d3':fog,53+8*t*s,58,11,9);
    if(!n)for(let i=-1;i<=1;i++)hook(cold,5,51+8*t*s,58+i*6,74,58+i*9,86+6*t*s,45+i*8);
  });
  if(far){
    cord('#967956',7,-86,-61,88,-61);
    gem('#a5d4d5',83,-61,26);
    layer('board',()=>{oval('#35526c',47,69,30,24);ring(gold,4,47,69,22,18);fleck(cold,47,69,9)});
  }
  if(hag||dead){
    cord('#976b46',8,-74,61,81,61);
    if(dead){ring('#ad9266',6,81,42,18,19,0,-1.67,1.56);lamp(d,91,20,.43,'')}
    else{oval(bone,86,60,15,19);e(dark,90,53,5);e(dark,90,67,5)}
  }
  if(wick)lamp(d,65,63,.72,'#b494ee');
  if(dead)for(let j=0;j<3;j++)ring(fog,5,-48+j*13,0,17,41,0,1.5,4.9);
  layer('head',()=>at(24,0,.08*t,()=>{
    b(hue,-52,0,-13,-44,39,-29,56,0,39,29,-13,44);
    e('#221f30',22,0,22,26);
    if(hag){
      oval('#a9a06c',20,0,21,24);hook('#c7b888',12,24,0,63,-8,58,12);
      pair(()=>hook('#bbc0ae',13,26,21,7,38,-29,29));
    }
    if(wick)pair(()=>hook('#94769e',8,25,25,-8,42,-42,7));
    if(!n)l('#485468',8,-23,-10,9,39,31,28);
    if(!dead)pair(()=>fleck(far?gold:wick?'#d5bdfb':glow,28,11,5));
    if(far)pair(()=>hook(cold,9,36,24,-12,43,-40,21));
  }));
}

plate('crag_condor','Winged','mountain soarer','bald head and ruff',20,d=>carrion(d,0));
plate('carrion_crow','Winged','raven feathers','long coal beak',11,d=>carrion(d,1));
plate('boulderback','Beast','stone hide','river boulders',32,d=>highland(d,0));
plate('marsh_toad','Beast','split haunches','golden eyes',12,d=>highland(d,1));
plate('taiga_elk','Beast','taiga stag','spreading tines',30,d=>highland(d,2));
plate('will_o_wisp','Spirit','swamp vapor','faint rings',8,d=>shades(d,0));
plate('widdershin_wisp','Spirit','counterturn','witching bell',13,d=>shades(d,1));
plate('gloomling','Spirit','knot of night','crooked smile',11,d=>shades(d,2));
plate('poltergeist','Spirit','household vortex','stolen key',16,d=>shades(d,3));
plate('lorn_shade','Spirit','tattered shroud','reaching hands',14,d=>shroud(d,0));
plate('soul_wellspring','Fixture','river spring','three rising souls',21,d=>shades(d,4));
plate('soul_mote','Spirit','loose soul','tilted orbit',6,d=>shades(d,5));
plate('farshore_warden','Upright','keeper of the crossing','oar and obol',25,d=>shroud(d,1));
plate('grave_hag','Upright','crone','bone staff',20,d=>shroud(d,2));
plate('hollow_lantern','Spirit','living lantern','amber cage',17,d=>shades(d,7));
plate('snuffwick','Spirit','spent wick','smoke curls',13,d=>shades(d,8));
plate('wick_keeper','Upright','lantern thief','stolen violet light',19,d=>shroud(d,3));
plate('hollow_shepherd','Upright','warden of the dark','unlit lamp',26,d=>shroud(d,4));

function nightBeast(d:Brush,n:number){
  const {t,bone,gold,at,pair,shade,e,oval,b,l,cord,hook,fleck}=d;
  const wolf=!n,horse=n===2,color=wolf?'#70595a':horse?'#453a48':'#514460';
  hook(color,wolf?28:15,-53,0,-117,-41,-127,27+t*19);
  pair(s=>{
    for(const j of [-1,1]){
      const x=j*38+s*8*t;
      cord(color,j>0&&wolf?24:14,j*22,23,x-j*22,55,x+j*33,horse?38:62);
      oval(shade(color,.16),x+j*33,horse?38:62,12,10);
      if(j===1&&!horse)for(let k=0;k<3;k++)hook(bone,6,x+23,53+k*9,x+45,52+k*10,x+51,44+k*9);
    }
  });
  oval(color,-18,0,60,wolf?41:31);oval(color,19,0,39,36);
  if(wolf)pair(()=>{for(let j=0;j<4;j++)hook(j%2?'#a48b7e':'#88716c',18,33,9+j*9,-9,28+j*11,-67+j*14,19+j*14)});
  if(horse){
    cord(fog,18,22,0,63,0);pair(()=>l('#a0866f',4,-21,33,72,21));
  }
  at(horse?73:43,0,.09*t,()=>{
    pair(()=>hook(color,24,0,14,-17,27,wolf?-31:-15,horse?33:48));
    b(color,-24,0,5,-34,28,-22,56,0,29,23,2,34);
    if(!horse)pair(()=>{hook(color,21,6,19,-5,49,-26,43);hook('#9f7674',8,-2,27,-5,37,-17,40)});
    if(wolf||horse)oval(wolf?'#b19a87':dusk,39,0,21,13);
    pair(()=>{l(wolf?gold:'#bedafc',5,9,17,21,9);if(!horse)hook(bone,6,28,16,47,21,46,7)});
    oval('#211b29',wolf||horse?55:38,0,7,8);
  });
  if(horse){
    pair(()=>hook('#453a48',14,81,13,86,33,104,29));
    b('#302739',-91,0,-24,-44,21,-26,19,35,-51,37);
    cord('#907760',6,-44,-48,89,-48);hook('#c6bfbd',17,83,-47,99,-35,102,-3);
    oval('#5d516b',0,0,32);e('#171729',16,0,16,21);
    pair(()=>fleck('#b4c6f0',22,8,4));hook(fog,10,2,19,-31,47,-76,6);
  }
}
function bat(d:Brush){
  const {t,dark,bone,glow,at,pair,e,oval,p,cord,hook}=d;
  pair(()=>at(0,10,-.19*t,()=>{
    p('#862237',15,-6,39,50,10,118,-6,89,-49,87,-36,53,-75,42,-38,26,-42,5);
    for(const [x,y] of [[10,118],[-39,79],[-61,39],[-38,6]])hook('#d84a52',9,28,43,17,y*.81,x,y);
    cord('#c54955',7,10,0,40,37,25,81,10,116);
    hook(bone,5,32,43,46,44,49,34);
  }));
  oval('#80293d',-9,0,52,21);
  pair(()=>{hook('#b74556',19,26,15,13,34,31,49)});
  oval('#bf4351',38,0,22,19);pair(()=>{e(dark,49,10,5);e(glow,50,10,3);hook(bone,5,55,7,69,7,67,1)});
}
function vampire(d:Brush,n:number){
  const {t,bone,gold,at,pair,e,oval,ring,p,b,wash,l,cord,hook,fleck,gem}=d;
  const lady=n===1,feeding=n===2,hunt=n===3,priest=n===4,pall=n===5;
  const coat=feeding?'#aa807b':hunt||pall?dusk:lady?'#70243f':priest?'#a02037':'#763844',skin=feeding?'#c99f94':'#e7cfbe';
  const face=feeding?38:pall?45:28;
  if(lady)pair(()=>hook('#b3395a',31,6,8,-74,121,-108,57+t*9));
  if(lady||priest||hunt)b(coat,-93,0,-88,-48,14,-45,26,0,14,45,-88,48);
  pair(s=>{
    oval(dusk,-47+9*t*s,23,22,13);
    cord(coat,feeding?18:21,-13,27,9,56,52+t*s*9,50);
    oval(skin,53+t*s*9,50,12,10);
    if(feeding||hunt)for(let j=0;j<3;j++)hook(bone,6,54+t*s*9,43+j*7,81,43+j*11,93,38+j*9);
    if(lady||priest)hook(coat,lady?43:31,4,23,-41,60,-98,30+12*t*s);
    if(hunt)hook('#43364a',26,16,20,-59,64,-105,8+t*s*16);
  });
  oval(coat,-14,0,51,39);
  if(!feeding&&!pall)pair(()=>{
    hook(lady?'#db4764':priest?gold:skin,11,12,22,-28,29,-57,5);
    hook(blood,18,30,17,-20,63,-42,36);
  });
  if(feeding){for(let j=0;j<4;j++)ring('#d9a698',6,-49+j*13,0,15,28,0,1.67,4.65)}
  at(face,0,.08*t,()=>{
    pair(()=>hook(skin,13,-6,17,-18,29,-11,38));
    oval(skin,0,0,33,28);
    pair(()=>{
      e('#642334',15,12,8,5,-.41);e('#ff4b4f',17,11,4);
      hook(bone,7,27,11,46,10,42,5);
    });
    e(blood,30,0,4,7);
    if(!feeding)b(hunt?'#332740':'#39212d',8,0,-8,-13,12,-35,-34,-31,-43,0,-34,31,12,35,-8,13);
    if(lady)pair(()=>{hook('#d55366',13,-13,21,-66,35,-78,59);e('#ef9892',6,19,4)});
    if(lady){pair(()=>{hook('#221924',20,-15,19,-89,61,-101,9+7*t);fleck(gold,-4,29,5)});fleck(blood,-19,0,10)}
    if(hunt){pair(()=>hook('#664568',17,-15,25,-31,62,-82,33));wash('#432e45',18,0,28,-21,43,0,27,22)}
    if(priest){
      p(blood,5,-28,-70,-33,-52,0,-70,33,5,28);
      l(gold,4,-55,-26,-4,-22,-4,22,-55,26);gem(gold,-27,0,13);
    }
    if(hunt)pair(()=>{hook('#ab7d82',11,7,22,-14,52,-43,52);e('#f8bb89',16,11,2.5)});
    if(feeding)for(let j=0;j<3;j++)fleck(blood,25-j*4,17+j*3,4-j*.6);
  });
  if(priest){
    cord('#986645',6,-61,-64,62,-64);
    ring(gold,5,74,-64,16);fleck(blood,74,-64,9);
  }
  if(pall)at(-27,0,.03*t,()=>{
    p('#643f35',-68,-21,18,-35,42,-24,42,24,18,35,-68,21);
    p('#926044',-59,-16,16,-28,33,-18,33,18,16,28,-59,16);
    l(gold,6,-45,0,22,0);l(gold,5,8,-15,8,15);
  });
}
function coach(d:Brush){
  const {t,dark,pair,e,oval,p,b,l,fleck}=d;
  pair(()=>{
    for(const x of [-48,39]){
      oval('#281e29',x,53,27,12);l('#897575',5,x-19,52,x+19,52);
      fleck('#a18167',x+8*t,52,6);
    }
    lamp(d,71,52,.46,cold);
  });
  p('#332332',-79,-49,54,-49,78,-27,78,27,54,49,-79,49);
  b('#503447',-69,-42,54,-42,54,42,-69,42);
  pair(()=>{l('#ae8e78',4,-71,42,48,42,63,28);l(dark,6,-48,41,-48,0);l(dusk,6,18,39,18,0)});
  oval('#e4d4b4',50,0,21,24);pair(()=>e(dark,56,10,7));
  p('#cdb998',58,-12,77,-10,77,10,58,12);pair(()=>l(dark,3,68,4,77,4));
}
function nest(d:Brush){
  const {t,at,e,oval,hook}=d;
  oval('#442a32',0,0,76,64);
  for(let j=0;j<16;j++)at(0,0,j*.393,()=>hook(j%2?'#ad7351':'#714233',11,41,-46,73,-8,67,69));
  for(const [x,y] of [[-29,-14],[12,25],[16,-19]]){
    oval('#e6c7a1',x,y,24,17,.57+t*.11);
    e('#b66755',x-6,y+6,5,3);e('#a65852',x+9,y-4,3);
  }
  hook(blood,17,-29,44,49,0,46,-37+t*8);
}

plate('bloodwing_nest','Fixture','bloodwing clutch','stained eggs',21,nest);
plate('dusk_rider','Beast','spectral cavalier','mounted reaper',26,d=>nightBeast(d,2));
plate('vampire_thrall','Upright','vampire servant','widows peak',19,d=>vampire(d,0));
plate('vampire_countess','Upright','night court','flowing dark hair',20,d=>vampire(d,1));
plate('werewolf','Beast','wolfkin','ruff and long claws',23,d=>nightBeast(d,0));
plate('crimson_bat','Winged','crimson bat','scalloped membranes',11,bat);
plate('feeding_thrall','Upright','starveling','bloodied fangs',17,d=>vampire(d,2));
plate('night_hunter','Upright','midnight stalker','masked lower face',19,d=>vampire(d,3));
plate('blood_cardinal','Upright','blood prelate','split crimson mitre',20,d=>vampire(d,4));
plate('gloom_coach','Fixture','night carriage','skull and cold lamps',34,coach);
plate('pallbearer','Upright','undertaker','strapped coffin',22,d=>vampire(d,5));
plate('murk_prowler','Beast','low prowler','high ears',17,d=>nightBeast(d,1));
