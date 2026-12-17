import {study,mounts} from './passThirteen';
import type {Brush} from './portraitInk';
import {cranium,ribs,limbs} from './bladeCourt';

const rot='#818953',bruise='#5b4646',blood='#904051',scab='#5d293d',copper='#b37b49',mint='#a6f9dd',silver='#aab5bc',iron='#4e5360',old='#ede3ba',wood='#794a37';
export function flesh(d:Brush,kind:number){
  const {t,at,pair,dark,glow,p,b,l,cord,fleck,hook,oval}=d;
  const crawler=kind===2,grave=kind===1,fed=kind===3,skin=[rot,'#989164','#797c49','#a5a370'][kind];
  if(crawler){
    for(let i=-1;i<=1;i++)cord(bruise,8,-21,i*13,-84,i*26,-106,i*21,-143+13*i,i*29+t*10);
    ribs(d,-39,3,.87);
  }else{
    pair(s=>{
      const leg=-86+s*t*14;
      cord(bruise,19,-22,17,leg+16,28,leg,20);
      p('#494236',leg+13,25,leg,34,leg-16,28,leg-11,13,leg+9,12);
    });
  }
  pair(s=>{
    const reach=(crawler?95:s<0?67:49)+t*s*(crawler?31:22),y=crawler?64:grave?s<0?71:45:s<0?58:71;
    const elbow=crawler?29:-12+11*s*t+(grave?13*s:0);
    // Elbow facets and exposed tendons break up the skin.
    p(skin,18,15,-27,21,crawler?0:-40,51,elbow-8,y+5,elbow+7,y+6,elbow+18,42);
    cord(bruise,9,elbow,y,reach,y-6);
    p(skin,elbow-6,y-9,elbow+13,y-13,reach+8,y-12,reach+4,y,elbow-2,y+7);
    l(old,4,elbow+7,y+2,reach-5,y-1);
    p(skin,reach-8,y-11,reach+12,y-16,reach+18,y-1,reach+2,y+3);
    for(const j of [-1,0,1])hook(old,5,reach+9,y+j*6-6,reach+24,y+j*12-12,reach+32-j*j*3,y+j*14-4);
    if(grave||s===1)for(const j of [5,16])l('#c3b085',6,elbow+j,y-10,elbow+j-5,y+6);
  });
  p(skin,24,0,10,-40,-34,-50,-81,-23,-64,-12,-84,29,-47,27,-29,46,8,33);
  if(grave){
    p(bruise,-80,54,-61,11,-101,-8,-52,-19,-75,-43,-34,-37,13,-12,-1,29,-27,47);
    for(let i=0;i<3;i++)l('#c5ae86',7,-43-i*9,27-i*9,3-i*7,-19-i*2);
  }else if(fed){
    b(skin,24,0,1,-68,-61,-65,-102,-27,-89,45,-33,67,10,56);
    for(let i=-1;i<=1;i++)l('#6a6652',6,-64+i*18,-40,-61+i*17,0,-75+i*19,35);
    for(const i of [-1,1])oval(bruise,-27,i*44,19,13);
  }else{
    p(bruise,-17,8,-14,-32,-43,-43,-61,-15,-48,21);
    for(let j=0;j<3;j++)hook(old,6,-25-12*j,8,-13-12*j,-19,-25-12*j,-41+j*3);
  }
  at(crawler?10:27,fed?-6:3,.11*t+(grave?.21:-.08),()=>{
    p(skin,-36,-8,-21,-30,8,-38,36,-21,38,19,24,32,-6,33,-29,21);
    p(dark,23,-18,48,-13,50,10,30,19,20,4);
    for(let i=-1;i<=1;i++)p(old,26,8*i-3,33+(fed?8:2),8*i,26,8*i+4);
    p(skin,38,-18,48,-13,52+t*6,13,41,15);
    // The watch meter owns the glowing eyes of the sleeping ghoul.
    pair(()=>{
      if(fed)l(bruise,4,8,19,19,14,22,9);
      else {p(bruise,7,24,5,11,23,7,23,20);fleck(glow,15,14,5)}
    });
    p(bruise,-31,9,-20,29,-8,31,-11,18,-7,11);
    l(old,3,-25,7,-20,17,-13,12);
    if(grave)l('#d5c493',7,-17,-26,-5,-7,-9,28);
  },fed?1.08:.93);
}
function standard(d:Brush){
  const {t,gold,at,p,l,cord,gem}=d;
  const wave=16*t;
  cord(wood,9,25,-78,25,78);
  for(const i of [-1,1])gem(gold,25,i*85,14,1.57);
  p(scab,26,-64,-75,-52+wave,-117,-63+wave,-86,-30+wave,-128,7+wave,-79,7+wave,-100,59+wave,25,63);
  p(blood,22,-56,-57,-47+wave,-84,-11+wave,-47,-10+wave,-89,44+wave,22,54);
  l(copper,5,10,-55,10,50);
  at(-30,wave*.38,.09*t,()=>{gem(old,0,0,29,1.57);gem(scab,0,0,15,1.57)});
}
function tank(d:Brush){
  const {t,pair,oval,ring,p,cord,gem,halo}=d;
  pair(()=>cord(copper,9,-32,48,-25,86,16,88,31,49));
  p(iron,-80,-42,-46,-65,47,-65,79,-39,79,39,47,65,-46,65,-80,42);
  p('#509691',-62,-36,-31,-51,50,-46,65,-21,65,26,40,46,-48,45,-61,29);
  for(const i of [-1,0,1])cord(mint,9,-43,23*i,37+9*t,23*i);
  for(const i of [-1,1])cord(silver,12,45*i,-53,53*i,0,45*i,53);
  oval(iron,-5,0,29,31);ring(copper,6,-5,0,26);
  gem(mint,-4,0,18+6*t);halo(mint,-4,0,32);
}
function rank(d:Brush,n:number){
  const {t,bone,gold,glow,at,pair,shade,ring,p,l,cord,hook,fleck,gem,halo}=d;
  const healer=n===1,flag=n===2,warden=n===3,red=n===4;
  const accent=[gold,mint,'#ff8057',mint,'#ff5075'][n];
  if(red)pair(s=>{
    // Feed the thread back from each wrist through the exposed ribs.
    p(scab,11,2,-32,32,-100,73+s*11*t,-67,26,-76,6,-32,-4);
    l(blood,7,-12,20,-54,31,-90,62+s*10*t);
    l(copper,3,-41,32,-69,43,-93,66+s*10*t);
    const hand=55+t*18+8*s;
    cord(blood,6,-44,8,-71,85,24,100,hand,62);
    const q=29+t*13;
    fleck('#fe8299',q,87-t*3,6);
  });
  if(healer)pair(s=>{
    const col='#9daf99';
    p(shade(col),9,1,-19,36,-78,56,-69,36,-110+s*8*t,37,-72,17,-98,3,-24,-5);
    l(col,7,-34,17,-67,27,-88,30+s*6*t);
  });
  ribs(d,0,4,1.06);
  if(flag||warden){
    cord(wood,10,-7,1,-87,0);
    mounts(d,flag?'hollow_bannerman':'cistern_warden');
    pair(()=>l(copper,5,-53,8,-25,34,8,34));
  }
  limbs(d,s=>red?[55+t*18+s*8,59,-.13*t]:[s<0?23-15*t:40+16*t,s<0?51:55,.22*t],s=>{
    if(red){
      l(gold,5,-4,-10,-4,10);
      pair(()=>hook(bone,6,4,5,19,22,42,8));
      gem(accent,22,0,12+3*t);halo(blood,22,0,20);return;
    }
    if(s<0){
      if(healer) {fleck(mint,23,0,10);halo(mint,23,0,25)}
      else if(warden){ring(copper,5,20,0,14);cord(mint,5,31,0,50,11)}
      else for(let j=-1;j<=1;j++)hook(bone,4,7,j*5,22,j*10,28,j*8+5);
    }else if(healer){
      cord(wood,7,-84,0,46,0);
      ring(copper,6,56,0,18);fleck(glow,56,0,12);halo(mint,56,0,28)
    }else{
      l(wood,8,-14,0,21,0);l(copper,7,13,-15,13,15);
      const tip=flag?68:83;
      p(silver,18,-7,tip-19,-9,tip,0,30,7,18,6);l(bone,3,21,-4,tip-6,0);
    }
  });
  at(31,0,-.07*t,()=>{
    if(red){
      p(scab,-3,-24,-43,-25,-73,0,-39,29,5,31);
      p(blood,-8,-16,-62,0,-9,16);gem(gold,-39,0,9);
    }
    cranium(d,accent,1.02);
    if(healer)pair(()=>hook('#78a088',7,-24,2,-30,24,-3,33));
    if(flag){p(iron,-26,-30,-8,-35,-3,34,-25,31,-41,3);l(silver,4,-18,-26,-25,-2,-15,28)}
    if(red)l(gold,5,-11,-31,-6,0,-11,27);
    if(warden)ring(copper,4,18,-15,12);
  });
}
study('zombie','Upright','shambling dead','split forearms and exposed left ribs',18,d=>flesh(d,0));
study('grave_shambler','Upright','grave shambler','tattered winding cloth and head wrap',19,d=>flesh(d,1));
study('zombie_crawler','Beast','crawling dead','trailing spine and extended hands',14,d=>flesh(d,2));
study('skeleton_warrior','Upright','skeletal warrior','bare ribs and single blade',15,d=>rank(d,0));
study('skeletal_cleric','Upright','skeletal cleric','sage stole and votive staff',15,d=>rank(d,1));
study('hollow_bannerman','Upright','hollow bannerman','iron cap and a breakable pennant',17,d=>rank(d,2));
study('war_banner_mast','Fixture','war banner','ragged swallowtail and brass finials',11,standard);
study('cistern_warden','Upright','cistern warden','bronze yoke and a removable soul tank',18,d=>rank(d,3));
study('soul_cistern','Fixture','soul cistern','luminous chambers and iron cage',10,tank);
study('transfusion_acolyte','Upright','transfusion acolyte','returning blood threads and twin talons',16,d=>rank(d,4));
study('gorged_ghoul','Upright','gorged ghoul','distended seams and drooping jaw',23,d=>flesh(d,3));
