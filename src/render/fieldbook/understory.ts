import {study} from './passSeventeen';
import type {Brush} from './portraitInk';
import {cycleProgress,hoofStep,processionStep,pulseAt,swayAt} from './livingMotion';
import {shoot} from './groveMarkers';
import {flute} from './marrowSeams';

const ochre='#d58e43',pine='#254e3c',moss='#6c8e3e',lime='#bedc5c',bark='#895836';
function fern(d:Brush,x:number,y:number,a:number,k=1,phase?:number){
  const {at,pair,l,hook}=d;
  at(x,y,a,()=>{
    for(let i=0;i<5;i++){
      const u=i*13;
      const fold=pulseAt(phase,1.26+i*.57,5);
      pair(()=>hook(i%2?'#5caa53':'#96b840',10-i,u,0,u+5+6*fold,19-i*2,u+20+7*fold,24-i*3-10*fold));
    }
    hook(moss,12,53,1,75,8,93,0);
    l('#c4d868',3,0,0,34,3,86,0);
  },k);
}
function stalker(d:Brush){
  const {t,bone,glow,at,pair,e,oval,p,b,cord,hook,fleck}=d;
  pair(s=>{
    const fore=d.stride===undefined?undefined:hoofStep(d.stride,s,true);
    const hind=d.stride===undefined?undefined:hoofStep(d.stride,s,false);
    const u=42+(fore?29*fore.reach:t*32*s),v=55-16*(fore?.lift??0);
    const haunch=hind?25*hind.reach:-19*s*t;
    cord(pine,14,-37,12,-77+(hind?haunch*.6:0),43,-62+haunch,61-15*(hind?.lift??0));
    cord(moss,15,18,12,-4,47,u,v-1);
    oval(pine,u,v,17,11);
    for(let j=-1;j<=1;j++)hook(bone,5,u+8,v+j*6,u+31,v-1+j*8,u+36,v-9+j*7);
  });
  oval(pine,-19,0,61,38);
  pair(s=>{
    const phase=d.phase??d.stride;
    fern(d,11,9,2.42+.17*t*s-.31*pulseAt(d.phase,2.1+s*.32,4),1.06,phase);
    fern(d,-31,9,2.87+.11*t*s-.25*swayAt(phase,1.19),.94,phase);
  });
  fern(d,16,0,3.14+.09*t+.17*swayAt(d.phase??d.stride,1.73),1.32,d.phase);
  at(49+8*t,0,-.12*t,()=>{
    b('#4b753d',-42,0,-10,-38,33,-22,56,0,32,22,-9,36);
    pair(()=>{
      p(pine,-9,22,17,8,32,13,28,19);fleck(glow,20,14,4);
      hook('#96ab41',8,18,9,-3,4,-30,26);
      hook(bone,6,34,11,56,15,60,5);
    });
    e('#322d28',44,0,6,8);
  });
}
function totem(d:Brush,caller=false){
  const {t,dark,gold,glow,at,pair,layer,e,oval,p,b,l,cord,hook,fleck,gem,halo}=d;
  const y=caller?66:55,beat=d.phase??d.stride;
  const focus=caller?0:1-(1-pulseAt(d.phase,2.78,2))**5;
  const breath=caller?0:pulseAt(d.phase,2.88,14);
  const bloom=caller?pulseAt(d.phase,3.65,5):0;
  const mask=.08*t-.16*focus+.16*bloom;
  processionStep(d,'#996340',caller?52:40);
  if(caller){
    pair(s=>b(moss,24,0,-13,42,-117,67+s*t*11,-102,5,-117,-3));
    pair(()=>{l('#acc867',4,-86,42,-61,27,-34,26);shoot(d,-41,30,2.01,.79,pine)});
  }
  pair(s=>{
    // Sight along the mask. Slide the grip towards the curved mouthpiece
    // so the reed meets the aperture without stretching the arm.
    const lift=s>0?focus:0;
    const a=-.08*t+.19*swayAt(beat,1+s*.6)*(1-lift)+lift*(mask+.16+.08*t);
    // Tilt the far end up as the wrist rises. Project the entire reed,
    // including its puff, through the same transform as the mouthpiece.
    const grip=28*lift,projection=1-.27*lift;
    const reach=(63-grip)*projection;
    const carry=(s<0?25:44)+(d.stride===undefined?10*s*t:-17*s*Math.cos(d.stride-.34));
    const x=carry*(1-lift)+(24+4*t+41*Math.cos(mask)+reach*Math.cos(a))*lift;
    const hand=y*(1-lift)+(41*Math.sin(mask)+reach*Math.sin(a))*lift;
    cord('#996340',14,0,18,-9,y,x,hand);
    oval(caller?pine:'#8e7344',-17,y-16,23,15,.51);
    at(x,hand,a,()=>{
      layer('board',()=>{
        if(caller&&s>0){
          cord(bark,7,-139,0,55,0);
          shoot(d,23,0,.33,.89);hook(moss,10,39,0,52,-22,78,-12);
          if(beat!==undefined){
            for(let j=-2;j<=2;j++)at(68,-1,j*(.28+.76*bloom)+.13*t,()=>{
              const tip=14+14*bloom,spread=3+4*bloom;
              b(j%2?moss:lime,3,0,tip*.68,-spread,tip,0,tip*.68,spread);
            });
          }
          halo(lime,68,-1,30+17*bloom);fleck('#ffff9c',68,-1,11+3*bloom);
        }else if(caller){
          flute(d,3,0,1.43,.95,'#9fa243',lime);
          if(beat===undefined)for(let i=0;i<4;i++)fleck(glow,58+i*12,i*8-5+14*t,5-i*.8);
          else for(let i=0;i<7;i++){
            const u=cycleProgress(beat,1.31+i*.34)*1.93;
            if(u>=1)continue;
            at(40+72*u,-5+u*29*Math.sin(i+5*u),0,()=>{
              d.c.globalAlpha*=Math.sin(Math.PI*u)**2*(d.phase===undefined?.55:1);
              halo(lime,0,0,12);fleck(glow,0,0,5-2*u);
            });
          }
        }else if(s>0){
          at(grip*projection,0,0,()=>{
            cord('#a4662d',9,-44,1,105,-4);
            hook('#e2ba6c',8,-40,1,-52,-1,-63,0);
            for(const j of [-32,16,80,99])l(gold,5,j,-7,j,5);
            oval('#482835',106,-4,4,6);
            if(d.phase!==undefined)for(let i=-1;i<=1;i++){
              const u=cycleProgress(d.phase,2.8+i*.12)*5;
              if(u>=1)continue;
              at(106+37*u,-4+17*u*i,0,()=>{
                d.c.globalAlpha*=.58*Math.sin(Math.PI*u)**2;
                halo('#d5ef91',0,0,7+9*u);
              });
            }
          },projection,1);
        }else{
          cord(bark,13,-84,3,-8,2);
          for(let i=0;i<3;i++){
            const u=i*10-6+3*swayAt(beat,.7+i*.4);
            l(gold,3,-74,u,-103,u);hook(lime,8,-97,u,-106,u,-115,u+u*.55);
          }
        }
      });
      oval('#c58753',0,0,12);
    });
  });
  oval(caller?'#597b38':'#9c763a',-12,0,53,35);
  pair(s=>{
    fern(d,-21,13,2.72+.13*t*s,.77,beat);
    if(caller){
      flute(d,-29,20,-.91,.67,'#728532',lime);
      fleck(glow,-65,7,4);
    }
  });
  layer('head',()=>at(24+4*t,0,mask,()=>{
    if(caller){
      oval('#739b48',-6,0,43,36);
      pair(()=>shoot(d,-28,22,2.41,.74,'#99b755'));
    }
    pair(()=>{
      p(bark,-37,3,-24,35,24,31,48,0);
      p(caller?'#a4c752':'#dfb05e',-26,0,-16,29,17,26,42,0);
      p('#292c2a',-2,22,17,8,28,10,16,22);
      fleck(glow,16,16,5);l(pine,5,-11,6,-18,23);l('#fff0a3',3,24,20,37,7);
    });
    p(pine,-36,0,4,-8,48,0,4,8);gem(ochre,-7,0,9);
    if(caller){
      for(let j=-1;j<=1;j++)fleck(lime,-20,13*j,6);
    }else{oval('#774330',38,0,8+3*breath);e(dark,41,0,5+2*breath)}
  }));
}
function strangler(d:Brush){
  const {t,bone,pair,b,cord,hook}=d;
  const phase=d.stride??d.phase;
  const bite=pulseAt(phase,4.4,7);
  pair(s=>{
    const y=25*t*s,reach=swayAt(d.stride,s*1.3),curl=swayAt(phase,s*1.3+.82);
    const x=107+y+20*reach-17*bite,end=57+26*curl;
    hook(pine,19,-26,16,-116,65+y,-143+26*reach,19+y+14*curl);
    cord('#598133',9,-51,19,-28,104+y,85+y+17*reach,81,x,end);
    hook(lime,7,x,end,x+15+13*curl,end-27,x-15,end-18+13*curl);
    for(let j=0;j<3;j++)shoot(d,-31-j*18,10,2.38+j*.34+.26*swayAt(d.stride,s*1.4+j*.7),.94,pine);
  });
  b(moss,-92,0,-49,-60,29,-47,69,0,27,52,-47,56);
  b('#412037',-49,0,-9,-52,55,-36,80,0,55,36,-10,51);
  pair(()=>{
    const y=32+t*12-9*bite;
    b(moss,-52,1,-21,64,32,65,86,y,54,y-5,0,y-9);
    cord('#8db843',11,-40,0,1,y+11,41,y+4,78,y-10);
    for(let j=0;j<5;j++){
      const x=-19+20*j;
      hook(j%2?'#e8e88b':bone,10,x,y-3,x-1,11+t*6,x+13,(j%2?8:-1)+8*t-5*bite);
    }
    hook('#a9c54a',7,-39,1,-2,28,-7,76+9*t);
  });
  hook('#d97782',10,-18,0,51,11,108+t*18-38*bite,-6+14*swayAt(phase,.4));
}
study('fern_stalker','Junglekin','frond-backed hunter','a spreading fan of fern pinnae',18,stalker);
study('blowgun_wretch','Junglekin','dart scout','painted wood mask and bound reed',14,d=>totem(d),'reed and quiver');
study('spore_caller','Junglekin','jungle overseer','a green mask and a spore horn',19,d=>totem(d,true),'horn and staff');
study('strangler_maw','Junglekin','creeping vine','interlocking combs and curling snares',26,strangler);
