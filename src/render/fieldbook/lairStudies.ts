import {study} from './passNine';
import type {Brush} from './portraitInk';
import {cycleProgress,golemStep,hoofStep,processionStep,pulseAt,swayAt} from './livingMotion';
import {feet} from './snowfieldStudies';
import {taper} from './twilightStudies';
const fur='#a0b1bf',snow='#eff2e8',ice='#98e2fc',rock='#6f7280',earth='#80553b',bark='#795039',leather='#633630',brass='#b48138',rot='#879344',reed='#938b56',aubergine='#5c416b',ash='#4c3b42';

export function mitt(d:Brush,col:string,open:boolean,spread=0){
  const {bone,oval,cord,hook}=d;
  oval(col,0,0,20,21);
  for(let j=0;j<4;j++){
    const y=10*j-14,x=open?29+6*Math.sin(j):14+(15+6*Math.sin(j))*spread;
    cord(col,8,7,y*.8,x,y*(open?1.37:1+.37*spread));
    if(open)hook(bone,6,x,y*1.37,x+8,y*1.4,x+10,y*1.2-6);
  }
  oval(col,5,-17,15,7,-.64);
}
function yeti(d:Brush,alpha:boolean){
  const {t,dark,bone,at,pair,tint,shade,e,oval,p,b,l,cord,hook,gem,halo}=d;
  const coat=alpha?snow:fur,face=alpha?'#526183':'#566578',under=shade(coat,.32);
  const beat=d.stride??d.phase;
  const breath=pulseAt(d.phase,alpha?3.4:2.85,4);
  pair(s=>{
    const hind=d.stride===undefined?undefined:hoofStep(d.stride,s,false);
    const hand=d.stride===undefined?undefined:hoofStep(d.stride,s,true);
    const heel=hind?18*hind.reach:0;
    cord(under,24,-17,16,-50+heel*.5,34,-68+heel,beat===undefined?39+11*t*s:53-12*(hind?.lift??0));
    const lift=hand?hand.lift:pulseAt(d.phase,alpha?3.7+s*.52:2.3+s*1.2,7);
    const reach=hand?(alpha?31:39)*hand.reach:beat===undefined?22*t:12*lift-9*breath;
    const x=49+reach+s*10,y=beat===undefined?78-12*t:80-19*lift+8*breath;
    const elbow=beat===undefined?0:reach*.43;
    cord(under,42,-22,33,-20+elbow,94-9*lift,x,y);
    for(let j=0;j<4;j++){
      const drag=elbow-9*swayAt(beat,.28*j+s*.58);
      b(j%2?coat:under,12,26+j*14,-22,24+j*12,-58+drag,57+j*15-11*lift,-11+drag,60+j*12-8*lift);
    }
    const wrist=beat===undefined?-.28*s*t:.29*lift-.17*swayAt(beat,s);
    at(x,y,-.18+wrist,()=>mitt(d,face,true),alpha?1.19:1.03);
    hook(coat,22,0,65,19+elbow,90-9*lift,x-6,y+20);
  });
  oval(coat,-13,0,62,68);
  pair(s=>{
    for(let i=0;i<4;i++){
      b(i%2?coat:tint(coat),23,4+i*12,-27,2+i*11,-70-i%2*20,14*i+7*t,-48,29+i*12,-5,37+i*9);
      hook(coat,16,-10,10+i*11,-34,11+i*9,-66,15+i*15);
      if(alpha){
        const x=-29-i*6+6*swayAt(beat,.4*i+s*.74),y=10+i*15+8*breath;
        p('#5383b0',x+18,y-8,x-23,y-21,x-79+i*10,y+12,x-15,y+15,x+21,y+7);
        p(ice,x-3,y-1,x-22,y-17,x-69+i*10,y+10);
        gem(i%2?ice:'#7393b3',x,y,31-i*3,-.52);
      }
    }
  });
  at(34+6*t+8*breath,0,.09*t+.1*swayAt(beat,1.1),()=>{
    pair(()=>{for(let i=0;i<3;i++)hook(coat,20,17,19,-4,32+i*10,-29+22*i,50+i*3)});
    b(face,-31,0,-15,-36,27,-38,46,-19,49,19,27,38,-15,36);
    oval('#312b3d',32,0,14,24);oval('#76899b',19,0,12,15);
    pair(()=>{l(coat,9,-6,31,4,14,-1,4);l(ice,6,9,22,12,13);e(dark,22,6,4);
      hook(bone,9,33,15,49,23,48,10);
      if(alpha)hook('#a7dcfc',15,0,29,-23,60,-34,51);
    });
    if(beat===undefined)halo(ice,63,0,17+10*t);
    else {
      // Two diffuse trails emerge at the nostrils. Delay the pressure
      // peak down each trail so the breath disperses away from the head.
      const release=d.stride===undefined?(alpha?3.76:3.21):.75;
      const strength=d.stride===undefined?.66:.34;
      pair(s=>{
        d.c.save();
        const opacity=d.c.globalAlpha;
        for(let j=0;j<6;j++){
          const u=j/5,plume=pulseAt(beat,release+u*.95,4);
          d.c.globalAlpha=opacity*strength*plume*(1-.57*u);
          halo(ice,42+u*(alpha?51:40),6+u*(11+4*swayAt(beat,s*.6+u)),10+u*17);
        }
        d.c.restore();
      });
    }
  });
}
function hill(d:Brush){
  const {t,dark,bone,at,pair,e,oval,p,b,l,cord,hook}=d;
  const skin='#bd8661',beat=d.phase??d.stride;
  const reach=pulseAt(d.phase,2.41,6),lag=swayAt(beat,1.18);
  pair(s=>{
    const step=d.stride===undefined?undefined:golemStep(d.stride,s);
    const foot=-61+27*(step?.reach??0),heel=step?47-13*step.lift:34+s*t*13;
    cord(leather,21,-24,14,foot,heel);
    if(step)oval(leather,foot,heel,20,14,.32-.36*step.lift);
    const x=42+(step?23*step.swing:16*s*t)-s*21*reach;
    const y=66+8*reach+7*(step?.settle??0);
    cord(skin,35,-14,31,-21,82,x+1,y);
    oval('#8d7361',-15,55,30,27);l('#eed7aa',5,-40,60,-11,75,3,62);
    at(x,y,-.22+s*.19*lag+.37*reach,()=>{
      if(s>0){cord(bark,12,-57,0,58,0);p(rock,44,-17,69,-27,91,-12,95,19,61,28,44,15);l('#b7b1a4',6,63,-16,81,-7,81,10)}
      cord(leather,34,-18,0,-10,0);mitt(d,skin,false,s<0?pulseAt(d.phase,2.12,7):0);
    });
  });
  b(earth,-74,0,-51,-57,25,-56,49,0,25,56,-51,57);
  l(leather,18,-42,47,-14,-54);l(brass,4,-48,38,-23,-48);
  for(let i=-1;i<=1;i++){
    const swing=swayAt(beat,1.2+.28*i);
    hook(bone,10,-28+i*6,i*17,-41+i*5,i*17+4*swing,-49+i*5,i*17+10+11*swing);
  }
  at(19+9*reach,0,.13*t-.37*reach+.08*lag,()=>{
    for(let i=-2;i<=2;i++)hook('#7d4732',19,12,i*12,43,i*25,69,i*15+7*swayAt(beat,1.8+i*.2));
    oval(skin,6,0,38,36);pair(()=>{oval(skin,9,33,9,8);l(earth,8,9,24,14,9);e(dark,20,16,4)});
    oval('#d79670',32,0,14,11);l(leather,5,46,-12,51,0,46,12);
    hook(earth,16,-16,19,-41,-2,-8,-31);
  });
}
function hag(d:Brush){
  const {t,bone,at,pair,oval,p,b,cord,hook,fleck,halo}=d;
  const rag='#505936',beat=d.phase??d.stride;
  const gather=pulseAt(d.phase,1.64,4),cast=pulseAt(d.phase,3.38,4);
  const reach=d.stride===undefined?14*t+17*cast-10*gather:20*Math.cos(d.stride+.43);
  processionStep(d,reed,47);
  pair(s=>{
    p(rag,24,8,-48,57,-100,38+s*17*t,-69,24,-123,9+s*9*t,-22,0);
    const x=46+reach*s;
    cord(reed,17,-4,28,-16,70,x,61);
    for(let j=-1;j<=1;j++){
      const curl=s<0?pulseAt(d.phase,1.82+j*.31,8):0;
      hook('#c7b689',6,x-2,62+j*5,x+21,61+j*15,x+33-2*t*s-14*curl,52+j*8-10*curl);
    }
    hook('#a5a974',10,35,19,-77,82,-93,32+14*t*s);
  });
  at(46+reach,61,.19*t-.22*cast,()=>{
    cord(bark,10,-134,0,23,0,41,-14,66,-3);hook(bone,8,33,-9,37,-32,59,-23);
    const glow=9*swayAt(beat,1.41);
    halo('#9cf38c',60+18*cast,7+glow,32+15*gather);
    fleck('#acf293',55+18*cast,2+glow,9+4*gather);
    if(d.phase!==undefined)for(let i=0;i<5;i++){
      const u=cycleProgress(d.phase,2.61+i*.24)*2.3;
      if(u>=1)continue;
      at(55+18*cast+u*55,2+glow+u*23*Math.sin(6*u+i),0,()=>{
        d.c.globalAlpha*=Math.sin(Math.PI*u)**2;
        halo('#c8ff87',0,0,12);fleck('#e2ffaf',0,0,4);
      });
    }
  });
  b('#66703f',-81,-14,-26,-57,42,-33,52,0,37,38,-49,46);
  for(let i=-2;i<3;i++)hook(i%2?rag:reed,12,7,i*11,-28,i*23,-89,18*i+17*swayAt(beat,1.3+i*.37));
  at(27+7*cast,0,.18*t+.24*cast,()=>{
    oval('#343529',8,0,31,32);pair(()=>{hook('#cfceb0',12,-4,22,8,45,41,23);fleck('#d6fc8a',19,15,5)});
    hook(reed,19,11,0,47,-9,57,8);fleck('#9a5734',34,5,4);
  });
}
function sphinx(d:Brush){
  const {t,dark,bone,gold,at,pair,oval,p,b,l,cord,hook,gem}=d;
  const ochre='#c99a51';
  const beat=d.stride??d.phase,watch=pulseAt(d.phase,2.4,5);
  const tail=swayAt(beat,1.3),lash=swayAt(beat,2.1);
  cord(ochre,9,-60,0,-125,-17+16*tail,-98,-77+t*14,-65+18*tail,-61+23*lash);
  at(18*tail,23*lash,0,()=>hook(earth,17,-68,-61,-60,-51,-76,-44));
  feet(d,ochre,62,d.stride===undefined?39:46,17,d.stride===undefined?11:30,false,'march');
  pair(s=>at(3,18,.21*t-.27*watch+.1*s*swayAt(d.stride,1.2),()=>{
    b(brass,-62,0,47,-29,31,59,-67,99,-42,51);
    for(let i=0;i<6;i++)hook(i%2?bone:gold,18,12-i*8,12,2-i*10,57,-59-i*11,95-i*12);
    l('#326979',8,20,17,16,40,-40,54);
  },1,1+.16*watch-.25*swayAt(d.stride,.4)**2));
  oval(ochre,-11,0,65,35);for(let j=0;j<3;j++)l(brass,5,-43+j*13,-27,-56+j*13,0,-43+j*13,27);
  at(49+7*watch,0,.15*t+.26*swayAt(d.phase,.9),()=>{
    pair(()=>{p('#326979',-26,0,23,26,-19,51,-44,44);l(gold,5,-26,13,-39,38,-19,45,7,26)});
    p(bone,-27,-21,9,-30,39,-19,48,0,39,19,9,30,-27,21);
    pair(()=>{p(dark,2,23,22,15,13,9);l(brass,4,27,13,33,7)});
    gem('#238996',-15,0,13);p(gold,16,-4,33,0,16,4);
  });
}
// Exhaled motes leave the socket once and fade before the next breath.
// Keep the plume close to the body, clear of the combat effect layer.
function exhale(d:Brush,phase:number|undefined,start:number,x:number,y:number,dx:number,dy:number,col:string,size:number){
  if(phase===undefined)return;
  for(let j=0;j<3;j++){
    const u=cycleProgress(phase,start+j*.34)*2.8;
    if(u>=1)continue;
    const bend=(j-1)*u*.25;
    d.at(x+dx*u-dy*bend,y+dy*u+dx*bend,0,()=>{
      d.c.globalAlpha*=.65*Math.sin(Math.PI*u)**2;
      d.e(col,0,0,size*(.4+u));
      d.halo(col,0,0,size*(2.8+u));
    });
  }
}
function fumelung(d:Brush){
  const {t,dark,bone,glow,pair,e,oval,b,l,hook,fleck,halo}=d;
  const phase=d.stride??d.phase;
  feet(d,'#66723d',51,64,17,14,false,'march');
  oval('#626939',-7,0,71,52);
  pair(s=>{
    for(let i=0;i<3;i++){
      const x=-55+27*i;
      const fill=phase===undefined?t:swayAt(phase,(2-i)*.55+s*.28);
      d.at(x,26,0,()=>{
        oval(i%2?'#96a74c':rot,0,0,21,31+8*fill);
        l('#bac26f',4,-7,-4,-11,4,-6,18+6*swayAt(phase,(2-i)*.55+s*.28));
      });
    }
    const open=pulseAt(phase,3.55+s*.28,5);
    oval('#627231',-45,26,17,12);e(dark,-45,26,11+4*open,8+3*open);
    if(phase===undefined)hook('#bac762',8+4*t,-48,26,-80,64,-114,47+s*29*t);
    else{
      hook('#bac762',7+6*open,-48,26,-65,43,-77-29*open,42+18*open);
      exhale(d,phase,3+s*.28,-62,39,-71,29,'#c9db64',8);
    }
  });
  b('#8c984a',3,-29,60,-36,96,-18,96,18,60,36,3,29);
  pair(()=>{e('#4c462a',47,20,10,7);fleck(glow,51,19,5)});
  oval('#3e2a30',86,0,13,23);
  for(let j=-2;j<=2;j++)hook(bone,5,78,7*j,89,6*j,93,8*j);
  halo('#d3e246',98,0,25+14*t);
}
function taperwight(d:Brush){
  const {t,dark,bone,at,pair,oval,p,cord,hook,fleck}=d;
  pair(s=>{
    const reach=swayAt(d.phase,s*1.4),hem=swayAt(d.phase,2+s*.6);
    p(ash,32,0,-39,57,-105+10*hem,40+t*s*14+16*hem,-77,25,-129,16*s*swayAt(d.phase,2.7),-29,0);
    const x=46+20*t*s,y=52+10*reach;
    cord(bone,9,0,29,-12,58,x,y);
    for(let i=-1;i<=1;i++)hook(bone,5,x,y,x+19,y+1+i*12,74+16*s*t-7*reach,y-7+i*(9-3*reach));
    for(let i=0;i<4;i++){
      const rib=swayAt(d.phase,1.8-.46*i);
      hook('#ddd0ae',8,-55+i*17,2,-71+i*19,33+5*rib,-44+i*16,37+5*rib);
    }
  });
  cord(bone,8,-73,0,19,0);oval('#3c3038',28,0,33);
  oval(dark,43,0,22,27);pair(()=>fleck('#ffad48',50,12,6));
  const length=d.phase===undefined?46+21*t:46;
  at(-12,0,Math.PI+.23*swayAt(d.phase,1.2),()=>{
    cord('#efd9a8',22,0,0,length,0);taper(d,length+7,0,.88);
  });
}
function sap(d:Brush){
  const {t,dark,gold,glow,at,pair,e,oval,p,b,cord,hook,fleck}=d;
  const {stride,phase}=d,beat=stride??phase;
  const resin=pulseAt(beat,2.45,4),bow=pulseAt(phase,4.59,4);
  feet(d,bark,52,55,15,19,false,'march');
  oval('#81603a',-5,0,68,41);
  for(let j=0;j<4;j++){
    const x=-48+j*25+4*swayAt(beat,1.6-.52*j);
    p(j%2?'#9f7c47':'#796239',x-22,0,x,-39,x+25,-29,x+12,0,x+25,29,x,39);
  }
  pair(()=>{for(let i=0;i<3;i++)oval('#819440',i*23-32+4*swayAt(beat,1.6-.52*i),32,12,9)});
  at(52-9*bow,0,t*.15-.09*bow,()=>{
    pair(()=>{cord('#c1ac6e',6,8,15,-9,49,-61,76);hook('#d6be81',6,-21,55,-19,67,-8,78)});
    b('#a78249',-27,0,1,-25,53,-11,53,11,1,25);pair(()=>e(dark,18,14,5));oval(ash,47,0,8,11);
  });
  const x=-51+4*swayAt(beat,1.6);
  oval('#eea532',x,0,21+5*resin,25+4*resin);fleck(glow,x+1,-6,10+2*resin);
  if(beat===undefined){
    hook('#f4bb45',14,-54,0,-89,14,-109,19*t);fleck(gold,-118,22*t,7);
  }else{
    // Form a bead, stretch its thread, then let the drop fall clear.
    const u=cycleProgress(beat,.56),hang=Math.min(1,u/.63);
    const fall=Math.max(0,(u-.63)/.37),y=17*swayAt(beat,1.03);
    const tip=x-29-32*hang,neck=Math.min(1,hang*3)*(1-Math.min(1,fall*4));
    hook('#f4bb45',9+4*neck,x,0,x-26,11,x-29+(tip-x+29)*neck,y*neck);
    const size=12*Math.sin(Math.PI*u);
    if(size>.1)e(gold,tip-29*fall*fall,y,size,size*.78);
  }
}
function bloom(d:Brush,nocturnal:boolean){
  const {t,gold,at,e,oval,ring,p,b,cord,hook,fleck,gaze,halo}=d;
  const phase=d.stride??d.phase;
  const open=phase===undefined?(t+1)/2:pulseAt(phase,2.65,1.7);
  for(let i=0;i<8;i++)at(0,0,.785*i+.07*t,()=>{
    const drift=swayAt(phase,i*.785);
    const spread=phase===undefined?open:pulseAt(phase,2.65+.78*Math.sin(i*.785),1.7);
    hook(nocturnal?bark:'#986790',12,23,0,79,-31,110+17*drift,21+13*t+24*drift);
    if(nocturnal){
      p('#645044',18,0,27,-26,64,-18,71,8,39,26);
      at(8,0,.15*drift,()=>{
        b(i%2?'#515478':'#666790',0,0,44,-30,91,-19,121,0,91,10,28,26);
        hook('#87abc1',8,21,4,66,-14,125,0);
      },.31+.68*spread,.61+.22*spread);
    }else oval('#b581ab',47+9*drift,0,35,23,.34+.25*drift);
  });
  if(nocturnal){
    oval('#36344b',0,0,41,41);ring('#84b6bb',4,0,0,27);
    for(let i=0;i<6;i++)at(0,0,i*1.047,()=>hook('#928eb4',11,39,0,54,12,48+open*45,0));
    const x=82+13*open+22*swayAt(phase,1.22),y=7+36*swayAt(phase,2.8);
    const glow=phase===undefined?t:open*2-1;
    cord('#6c8882',6,0,0,61,-36,x,y);
    fleck('#aaf4d7',x,y,11+4*glow);halo('#73ffe5',x,y,32+14*glow);
  }else{
    oval('#ce9ebe',-4,0,70,63+t*6);
    for(let j=0;j<5;j++){
      const x=-48+j*18,y=j%2*24-25;
      const breath=pulseAt(phase,j*.87,5),tip=x+7*swayAt(phase,j*.87),h=y-4-13*breath;
      cord(aubergine,14,x+8,y+16,tip,h);oval('#ebc7ca',tip,h,11,9);e(aubergine,tip,h,6+2*breath);
      exhale(d,phase,j*.87-.24,tip,h,-24,-51,'#ffd6c4',4.1);
    }
    for(let j=-2;j<=2;j++)gaze(44-j*j*6,j*15,10-2*Math.abs(j),j%2?gold:'#b76aa0',false,d.phase===undefined?undefined:d.phase-.25*j);
    ring('#f4cae0',4,-4,0,60,55,0,1.35,3.2);
  }
}
function bull(d:Brush){
  const {t,dark,bone,gold,at,pair,e,oval,ring,b,l,cord,hook}=d;
  pair(s=>{
    cord(leather,27,-22,11,-63,37+s*t*9);
    cord(earth,32,-14,23,-7,71,49+14*t*s,74);
    at(46+14*t*s,74,-.12,()=>{mitt(d,earth,false);oval(rock,-17,0,14,22);l(brass,6,-24,-15,-22,17)});
  });
  oval('#633e2f',-3,0,68,61);
  for(let i=-3;i<=3;i++)hook(i%2?leather:earth,26,13,10*i,-54,18*i,-90+3*i*i,23*i);
  at(26+6*t,0,.12*t,()=>{
    pair(()=>{hook(bone,23,7,29,-5,95,-81,87);hook('#d6b588',11,-76,86,-112,78,-68,41);
      oval(earth,28,27,19,11,.64)});
    b('#945439',-34,0,-15,-41,29,-30,65,0,29,30,-15,41);
    pair(()=>{l('#512a2b',10,2,24,25,12);l('#ff6229',5,12,23,25,15);l('#e7c08f',5,-11,5,8,17)});
    oval('#c48265',50,0,19,22);pair(()=>e(dark,58,10,6,4));ring(gold,4,69,0,9);
  });
}
study('yeti','Beast','mountain ape','long grasping arms and grey shag',43,d=>yeti(d,false));
study('yeti_alpha','Beast','den elder','white mantle and glacial spines',64,d=>yeti(d,true));
study('hill_giant','Upright','hill wrestler','stone club and trophy teeth',62,hill);
study('mire_hag','Upright','fen crone','witch light and tangled hair',21,hag);
study('vault_sphinx','Winged','carved lion','lapis collar and gilded flight feathers',38,sphinx);
study('fumelung','Beast','gas beast','breathing flanks and twin vents',29,fumelung);
study('taperwight','Spirit','burning skeleton','taper set in the spine',26,taperwight);
study('sapbleeder','Beast','bark grazer','weeping resin knot',29,sap);
study('bloom_matron','Mass','fungal mother','vent pipes and gilled rim',39,d=>bloom(d,false));
study('nightbloom','Mass','night flower','bud opening around a luminous lure',33,d=>bloom(d,true));
study('maze_bull','Upright','labyrinth bull','returning horns and painted brow',50,bull);
