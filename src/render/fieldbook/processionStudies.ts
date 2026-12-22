import {study} from './passEight';
import type {Brush} from './portraitInk';
import {render} from './art';
import {voyage} from './passEight';
import {next} from './pageForty';
import {atlas} from './portraitInk';
import {taper} from './twilightStudies';
import {firelight,wheelBands} from './vigilMotion';
import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import {chain} from './omensStudies';
const wood='#8f5837',metal='#646169',red='#862c47',brass='#b57b3b',lapis='#426d81',moss='#779552',ice='#baf5ff';

// Keep the actual socket locations, orientation and child radius ratio even
// when viewing the cropped portrait. Unlike a prop, each part has its own plate.
export function fittings(d:Brush,id:string){
  for(const joint of d.sockets){
    const k=joint.scale;
    const part=voyage.get(joint.monster)??atlas.get(joint.monster)!;
    d.at(100*joint.dx,100*joint.dy,joint.rot??0,()=>part.paint(d),k,joint.dy<0?-k:k);
  }
}
function carried(d:Brush,n:number){
  const {t,dark,bone,gold,glow,at,pair,oval,ring,p,l,cord,fleck}=d;
  const phase=d.phase??d.stride;
  if(!n){
    pair(()=>{
      cord(wood,11,-89,51,111,51);cord(gold,6,50,47,50,97);
      p('#996241',-77,41,62,41,85,67,-74,58);l(gold,4,-72,51,72,56);
      if(phase!==undefined){
        const x=66*Math.cos(phase);
        fleck(glow,x,53.5+x*5/144,4+2*t);
      }
    });
    p(brass,-92,-47,74,-47,97,-28,97,28,74,47,-92,47);
    p('#e1bb71',-84,-39,73,-39,88,-23,88,23,73,39,-84,39);
    p(lapis,-79,-32,-10,-32,7,0,-10,32,-79,32);
    at(46+6*swayAt(phase,1.55),0,.04*t+.09*swayAt(phase,.79),()=>{
      oval('#9d6437',1,0,37,34);p(gold,-29,-38,12,-35,35,-18,35,18,12,35,-29,38);
      for(let j=-1;j<2;j++)l(lapis,5,-19+10*j,-33,-19+10*j,33);
      pair(()=>l(dark,5,12,25,17,8));l(brass,6,14,0,38,0);
    });
    fittings(d,'canopic_palanquin');
  }else if(n===1){
    pair(s=>{
      const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
      const x=step?-49+32*step.reach:-53,y=step?39-17*step.lift:31+13*t*s;
      cord('#c09e6e',16,-21,18,x,y);
      if(step)oval('#e6ce9a',x,y,21,12,.3*step.lift);
      cord('#d3b784',17,-13,22,2-9*swayAt(d.stride),55,40+(step&&s>0?0:10*t*s),53);
    });
    oval('#b99462',-9,0,58,42);for(let j=0;j<3;j++)l(bone,10,-55+14*j,-25,-22+14*j,31);
    oval('#e0cea5',34,0,32,31);l('#492d31',13,43,-22,48,0,43,22);
    pair(()=>fleck(glow,45,12,4));l('#bc985e',5,25,-27,14,0,20,25);
    cord(wood,10,-87,55,84,54);fleck(glow,84,54,11);oval(bone,d.stride===undefined?41+t*10:41,54,11);
  }else{
    ring(gold,4,0,0,95,65,-.5+.22*t+(d.phase??0),2.2,5.34);
    oval('#cc9650',-11,0,65,54);
    pair(()=>ring(gold,6,4,50,21,16));
    for(const x of [-46,-30,16])ring(lapis,7,x+8*swayAt(d.phase,x*.032),0,14,x===-46?40:49,0,1.6,4.7);
    if(d.phase!==undefined)d.halo('#79f8fa',39,0,37+18*t);
    oval(gold,29,0,26,42);oval('#fae6b4',49,0,25,30);fleck(brass,76,0,10);
    ring(gold,4,0,0,95,65,-.5+.22*t+(d.phase??0),5.34,8.5);
  }
}
function hearse(d:Brush,n:number){
  const {c,t,gold,pair,oval,ring,p,b,l,cord,hook,fleck,gem,halo}=d;
  const phase=d.phase??d.stride;
  if(!n){
    const flutter=swayAt(phase,1.52);
    pair(()=>{
      for(const x of [-62,58]){
        oval(metal,x,62,31,14);l(gold,4,x-22,66,x+22,66);fleck(wood,x,65,8);
      }
      cord(brass,9,-105,51,97,51);cord(brass,9,55,47,55,91);
      p(red,-99,42,-89,76+7*flutter,-56,57,-19,72+6*swayAt(phase),15,55,45,79-7*flutter,92,48);
    });
    p('#502839',-102,-45,89,-45,89,45,-102,45);
    for(let j=-1;j<2;j++)l(red,19,-90,j*26,76,j*26);
    pair(()=>{l(gold,4,-99,43,82,43);for(const x of [-61,54]){oval('#3c3344',x,63,28,13);l('#908892',5,x-19,60,x+20,60);wheelBands(d,x,63,22,3,'#d79864');fleck(gold,x,63,6)}});
    chain(d,24,-35,6,1.57+.12*flutter);
    p(metal,39,-36,79,-34,87,0,79,34,39,36);ring(gold,4,62,0,18);gem('#d33b69',62,0,16);
    pair(s=>{hook('#ce4855',18,-55,42,-93,55,-122,62+s*t*23+9*flutter);l(gold,3,-60,43,-91,54,-116,60+s*t*19+8*flutter)});
    fittings(d,'blood_cortege');
  }else if(n===1){
    ring(gold,7,-71,0,21);p(brass,-61,-39,-32,-52,46,-47,72,0,46,47,-32,52,-61,39);
    p('#463044',-42,-36,34,-33,40,32,-42,36);
    b('#e2b5dd',-43,-4,-18,-36,29,-25,40,0,16,28,-33,24);
    const {lean,lift,curl}=firelight(d);
    hook('#ffdfb7',22,12,0,-3,17+6*curl,-28-9*lift,16*t+14*lean);
    fleck('#fff2ca',3+t*8,6*lean,19+5*lift);halo('#ffb99f',4,0,53+19*lift);
    pair(()=>l(gold,6,-54,29,31,27,61,6));
  }else{
    render(c,'reliquary_casket','seventh',96,t,0);
    const throb=pulseAt(phase,2.1,6)+.6*pulseAt(phase,3,12);
    chain(d,-54,-25,8,.42+.11*swayAt(phase,1.6));gem('#ad3145',-4,0,14+t*2+6*throb);
    if(throb>.01)halo('#ff4565',-4,0,42*throb);
    fleck(gold,-5,0,5+4*throb);
  }
}
function shed(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,e,oval,ring,p,b,l,cord,hook,fleck,gem}=d;
  if(n===0){
    const phase=d.stride??d.phase, ripple=swayAt(phase,.85),hood=pulseAt(phase,1.1,2);
    ring('#506736',28,-5,0,75+7*ripple,65-7*ripple);ring('#9db570',14,-6,0,73+7*ripple,65-7*ripple);
    pair(()=>{cord(moss,26,-42,37,24,65,35,101);for(let j=0;j<3;j++)hook('#c1cb9a',15,-18,29+j*12,-93,33,-120+10*ripple,20+j*16+12*t+19*swayAt(phase,j*.87))});
    oval(moss,-3,0,66,53);
    at(54+10*ripple,9*swayAt(d.stride),.13*t,()=>{
      pair(()=>p('#587642',0,0,-39,54+16*hood,-1,61+21*hood,45,21));
      b('#a6be73',-42,0,-6,-40,61,-16,61,16,-6,40);
      pair(()=>{p(dark,3,21,23,10,29,19);e(gold,19,16,4);hook(bone,9,48,12,80,20,67,7)});
      gem('#4f793b',-11,0,16);
    });
    pair(()=>{for(let i=0;i<4;i++)gem('#94af67',-53+17*i,31+8*swayAt(phase,.85*i),11,.52+.37*ripple)});
    fittings(d,'sloughed_colossus');
  }else if(n===1){
    for(let j=-2;j<=2;j++)hook(j%2?'#dedab5':'#9dba87',21,31,12*j,-13,19*j-9*swayAt(d.phase,.73*j),-106+10*Math.abs(j),26*j+18*t+23*swayAt(d.phase,.73*j+1.2));
    for(let i=0;i<3;i++)p(i%2?'#98b273':'#bcca92',i*22-28,-37,i*22+6,-33,i*22+18,2,i*22+4,36,i*22-26,41,i*22-14,2);
    for(let j=-1;j<2;j++)fleck(moss,22,23*j,6);
  }else{
    cord(moss,20,-78,0,-29,-12,4,0);
    for(const [x,y,r] of [[-20,-31,35],[-27,25,41],[28,5,49]]){
      const swell=pulseAt(d.phase,y<0?0:x<0?2.1:4.2,3);
      at(x,y,0,()=>{
        oval('#adcf40',0,0,r+t*3);l('#67913a',3,-r*.8,10,0,4,6,-15);fleck('#f2fa9e',6,-14,r*.2);
      },1+.23*swell,1+.19*swell);
    }
  }
}
function fruit(d:Brush,n:number){
  const {t,dark,bone,glow,at,pair,shade,e,oval,b,l,cord,hook,fleck,gem}=d;
  if(n===0){
    const phase=d.phase??d.stride;
    pair(s=>{
      const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
      const x=7+t*14*s+(step?41*step.reach:0),y=55-(step?19*step.lift:0);
      cord('#7b533b',30,-34,32,-58,59,x,y);
      if(step)for(let j=-1;j<2;j++)hook('#96633a',11,x,y,x+19,y+7*j,x+34,y+12*j);
      for(let i=0;i<3;i++)hook(moss,13,-37,16,-98,29,-118,48*i*.66+s*13*t+19*swayAt(phase,i*.72));
    });
    oval('#97964d',0,0,85,65);
    for(let j=-2;j<=2;j++)cord(j%2?'#8c603c':'#aa794a',19,-43+9*j,-46,-22+12*j+10*swayAt(phase,j*.78),10,-15+17*j,50);
    b('#bcd177',-8,0,9,-58,82,-48,94,0,82,48,9,58);
    pair(()=>{l('#526638',6,59,26,68,12);fleck(glow,66,16,4);oval('#e1e9a0',23,25,12,8)});
    pair(()=>{b('#6c8a46',-29,25,14,37,40,72,-9,54);l(bone,4,-11,39,27,61);fleck('#eeecab',46,39,6)});
    l('#86963e',6,73,-27,89,0,73,27);
    fittings(d,'fruiting_titan');
  }else{
    const plague=n===1,col=plague?'#aecd5a':'#d59e39';
    oval(shade(col),-2,0,79,73);for(let j=-4;j<=4;j++)l(bone,5,-47,0,69*Math.cos(.36*j),65*Math.sin(.36*j));
    oval(col,-11,0,75,64);
    if(plague){
      for(let j of [-1,1]){
        const x=-63+t*10,y=j>0?53:-41;
        if(d.phase!==undefined){
          for(let k=0;k<3;k++){
            const u=cycleProgress(d.phase,(j>0?0:Math.PI)+.4*k);
            const size=Math.sin(Math.PI*u)**2;
            if(size>.005)fleck('#ebff86',x-72*u,y+j*(45*u+12*Math.sin(6*u+k)),8*size);
          }
        }
        cord('#768c30',24,-8,25*j,x,y);oval('#8caa49',x,y,16);e(dark,x,y,9+6*pulseAt(d.phase,j>0?0:Math.PI));
        l('#daea8d',4,x-12,y-10,x-6,y-16,x+9,y-12);
        fleck('#deed9d',21,25*j,8);
      }
    }else for(let j=0;j<7;j++)at(-12,0,.898*j+.09*t,()=>{
      const thrust=pulseAt(d.phase,.898*j,10);
      oval('#a77630',41,0,14+4*thrust);gem('#fbe49c',57+15*thrust,0,23+13*thrust);
    });
  }
}
function powder(d:Brush,n:number){
  const {t,dark,bone,gold,at,pair,oval,ring,p,l,cord,fleck}=d;
  if(!n){
    pair(()=>{
      oval(metal,-12,59,55,15);
      cord(wood,12,-30,27,-30,92);cord(wood,10,-90,49,88,49);
      // The keg racks cover the back half of each rim. Keep the treads
      // outboard of the rails so the roll is readable beneath a full load.
      wheelBands(d,-12,65,46,2,'#e2ccaa');
    });
    p(wood,-89,-44,86,-44,86,44,-89,44);
    for(let j=-2;j<=2;j++)cord('#b28351',13,-81,16*j,81,16*j);
    cord(metal,7,-74,-43,-74,43);cord(metal,7,70,-43,70,43);
    cord(wood,8,-47,0,-94,-59);p('#a54a33',-93,-57,-71,-31,-124,-29+12*swayAt(d.phase??d.stride,.6),-117,-39,-138,-54+t*12+14*swayAt(d.phase??d.stride,1.5));
    fittings(d,'powder_wagon');
  }else if(n===1){
    p('#724b36',-88,-48,82,-48,82,48,-88,48);
    for(let s of [-1,1]){
      const x=s*40;
      oval(metal,x,0,39);oval('#b58350',x,0,30);
      for(let j=-1;j<=1;j++)l(wood,4,x+13*j,-21,x+13*j,21);
      fleck(dark,x+9,-6,6);
    }
    pair(()=>l('#d8a45c',8,-85,46,75,46));
    const tip=-66+24*t+9*swayAt(d.phase,1.27);
    cord('#c0b68e',6,-31,-6,-38,-61,-79,tip);
    if(d.phase!==undefined){
      const spark=pulseAt(d.phase*5,.9,3);
      d.halo('#ff7827',-79,tip,16+17*spark);fleck('#ffdd7e',-79,tip,5+4*spark);
    }
  }else{
    oval(metal,-11,0,71,70);ring(gold,5,-11,0,63);
    at(-11,0,.44*swayAt(d.phase,1.18),()=>at(11,0,0,()=>{
      pair(()=>cord(wood,21,-23,14,-28,47,36,47));
      oval('#825337',-11,0,39,42);oval(dark,11,0,22,33);pair(()=>l(bone,6,20,10,18,19));
      at(23,40,-.32+t*.24,()=>{cord('#444451',25,-42,0,81,0);l(gold,6,65,-13,65,13);oval(dark,82,0,7,16)});
    }));
  }
}
function prism(d:Brush,drop:boolean){
  const {t,gold,glow,at,pair,oval,ring,p,l,cord,fleck,gem,halo}=d;
  if(drop){
    ring(gold,7,-72,0,17);p('#59433e',-56,0,-19,-48,38,-37,82,0,38,37,-19,48);
    l(gold,6,-56,0,-19,-48,38,-37,82,0,38,37,-19,48,-56,0);
    gem('#ecf5b7',10,0,52);halo('#fdffba',11,0,46+t*16);gem('#fffce7',5+24*swayAt(d.phase,1),0,21+7*pulseAt(d.phase,1,8));
  }else{
    // Flex the suspension inside the three fixed pendant sockets.
    for(let j=0;j<3;j++)at(0,0,j*2.094,()=>{
      cord(brass,7,8,19,40,91+11*swayAt(d.phase,2.094*j),83,37);
      gem('#d8ffbb',81,40,14+7*pulseAt(d.phase,2.094*j));
    });
    ring(brass,9,0,0,61);ring(gold,4,0,0,54);
    pair(()=>chain(d,9,10,7,.71));chain(d,-9,0,7,Math.PI);
    for(let i=0;i<8;i++){
      const a=d.phase===undefined?.785*i+.14*t:Math.PI*i/4+d.phase;
      at(0,0,a,()=>gem('#d7e8ac',28,0,24+6*pulseAt(d.phase,i*Math.PI/4,6)));
    }
    oval(brass,0,0,21);fleck(glow,0,0,13);halo('#ecffb0',0,0,37);
    fittings(d,'chandelier_warden');
  }
}
function altar(d:Brush,n:number){
  const {t,bone,gold,at,pair,oval,ring,p,l,cord,fleck,gem,halo}=d;
  if(!n){
    pair(s=>{
      cord(brass,12,0,21,30,93);
      if(d.phase===undefined)for(const j of [-1,1])oval('#775441',j*41+11*t*s,59,18,12);
      else halo('#ffdb82',-18,61,40+7*swayAt(d.phase,s*.35));
    });
    p(brass,-58,-78,68,-78,68,78,-58,78);p(bone,-52,-73,63,-73,63,73,-52,73);
    p('#855d34',-62,-65,-10,-65,-10,65,-62,65);
    for(let i=-2;i<=2;i++){l(gold,5,-59,i*25,-13,i*25);taper(d,19,25*i,.55,.92*i)}
    fittings(d,'vigil_altarpiece');
  }else if(n===1){
    oval(brass,-55,0,23,31);cord('#eddbb4',41,-53,0,25,0);
    l('#fff3d9',7,-43,-9,24,-9);taper(d,18,0,1.53);
  }else{
    pair(s=>{p('#a44032',-36,4,-106,19+t*s*12,-84,39+8*swayAt(d.phase,.6),-98,60+t*s*12+12*swayAt(d.phase,1.4),-28,46);l(gold,4,-50,34,-87,49+t*s*12+11*swayAt(d.phase,1.4))});
    oval(brass,0,0,77);ring(gold,6,0,0,67);ring('#794931',6,0,0,32);
    for(let i=0;i<4;i++){
      const angle=d.phase===undefined?i*1.571+.23*t:(i*Math.PI-d.phase)/2;
      at(0,0,angle,()=>gem(gold,49,0,14));
    }
    fleck(gold,1,0,24);halo('#ffd671',-3,0,32+t*14);
  }
}
function frozen(d:Brush,n:number){
  const {t,pair,cord,hook,gem,halo}=d;
  if(n===0){
    pair(()=>{cord('#7992a2',10,53,40,50,95);for(let j=0;j<4;j++)hook(ice,8,-70+j*24,49,-61+j*24,58,-71+j*24+11*swayAt(d.phase??d.stride,j*.65),77+5*t+5*swayAt(d.phase??d.stride,j*.65+.7))});
    next.get('frost_bier')!.paint(d);fittings(d,'frost_bier');
  }else if(n===1){
    next.get('bier_bearer')!.paint(d);
    pair(()=>{hook('#7aafc3',14,-18,13,-46,35,-75,44+t*9+13*swayAt(d.phase??d.stride,.78));gem(ice,-31,24,12)});
  }else{
    next.get('heart_of_winter')!.paint(d);
    pair(()=>gem(ice,8,40+7*swayAt(d.phase,.54),24,.65+.14*t));halo('#8cfcff',0,0,37);
  }
}
study('canopic_palanquin','Construct','dynastic litter','carved funerary mask',19,d=>carried(d,0));
study('palanquin_bearer','Part','linen bearer','pole and gold cap',11,d=>carried(d,1));
study('regents_urn','Part','canopic jar','lapis bands',10,d=>carried(d,2));
study('blood_cortege','Construct','night hearse','crimson drapery and wheels',34,d=>hearse(d,0));
study('cortege_lantern','Part','corpse light','gilt cage',13,d=>hearse(d,1));
study('reliquary_casket','Part','court strongbox','garnet and chains',15,d=>hearse(d,2));
study('sloughed_colossus','Coiled','idol of shed skin','split hood and molted fringe',21,d=>shed(d,0));
study('molt_husk','Part','cast scales','translucent streamers',11,d=>shed(d,1));
study('venom_gland','Part','toxin sacs','green vesicles',10,d=>shed(d,2));
study('fruiting_titan','Mass','walking orchard','bark and twin caps',20,d=>fruit(d,0));
study('plague_cap','Part','sickly bolete','pair of spore vents',11,d=>fruit(d,1));
study('dart_cap','Part','dart fungus','radial spines',11,d=>fruit(d,2));
study('powder_wagon','Construct','powder cart','side racks and swallowtail',20,d=>powder(d,0));
study('powder_keg_rack','Part','twin barrels','hoops and cord',10,d=>powder(d,1));
study('wagon_gunner','Part','hooded bandit','swivel platform',11,d=>powder(d,2));
study('chandelier_warden','Construct','chandelier','filigree and chain',28,d=>prism(d,false));
study('gleam_pendant','Part','crystal pendant','gilt setting',10,d=>prism(d,true));
study('vigil_altarpiece','Construct','candle altar','ivory slab and votive row',31,d=>altar(d,0));
study('altar_taper','Part','long candle','lit taper',11,d=>altar(d,1));
study('vigil_seal','Part','oath disc','quartered gold',13,d=>altar(d,2));
study('frost_bier','Construct','glacial bier','rimed runners and rail grips',20,d=>frozen(d,0));
study('bier_bearer','Part','sledge bearer','shard shoulders',11,d=>frozen(d,1));
study('heart_of_winter','Part','frozen relic','orbiting ice prism',10,d=>frozen(d,2));
