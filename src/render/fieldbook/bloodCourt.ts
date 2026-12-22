import {cycleProgress,footfall,pulseAt,swayAt} from './livingMotion';
import {wingBeat} from './wingMotion';
import {study} from './passTwenty';
import type {Brush} from './portraitInk';

const red='#ab2e48',wine='#641c36',velvet='#47263d',chalk='#eed3c4',ash='#372433',moon='#f86b65';
// A suggestion of bats lifts from the Countess's train once it opens.
// These are little shadows in the velvet, fading close to the hem.
function hemShadow(d:Brush,x:number,y:number,start:number){
  if(d.phase===undefined)return;
  const u=cycleProgress(d.phase,start)*1.87;
  if(u>=1)return;
  const {at,pair,p,e}=d;
  const stroke=Math.sin(28*u);
  at(x+101*u,y+69*u+15*Math.sin(4*u),.62+.34*Math.sin(6*u),()=>{
    d.c.globalAlpha*=Math.sin(Math.PI*u)**1.3;
    d.halo(red,0,0,36);
    pair(()=>{
      const tip=22+10*stroke;
      p('#25162f',3,0,11,9,9,tip,-3,tip-7,-11,12,-7,6,-13,0);
      d.hook(moon,2.8,1,1,14,10,9,tip);
      d.hook('#c24a69',2,7,8,0,12,-9,12);
    });
    e(ash,0,0,9,4);e('#ffc39d',6,0,2);
  });
}
function vampire(d:Brush,role:'court'|'starved'|'hunt'|'lady'|'clergy'){
  const {t,at,pair,b,p,hook,e,oval,l,cord,gem,fleck,bone,gold}=d;
  const clergy=role==='clergy',hunt=role==='hunt',lady=role==='lady',starved=role==='starved';
  const cloth=clergy?red:hunt?'#3d344e':starved?'#c69189':wine;
  const {phase,stride}=d,beat=stride??phase;
  const bow=role==='court'?pulseAt(phase,2.52,4):0;
  const flare=lady?pulseAt(phase,2.39,4):0;
  const drain=clergy?pulseAt(phase,2.98,4):0;
  const hunger=starved?pulseAt(phase,2.03,12)+.73*pulseAt(phase,3.23,18):0;
  const stalk=hunt?pulseAt(phase,2.68,4):0;
  // All five lead with the same shoulder. Formal sleeves check the reach,
  // whereas the two feral poses throw their weight past the fingertips.
  const arm=stride===undefined?t:-Math.cos(stride-.32);
  const staffX=59-13*arm+20*drain,staffY=55+12*drain;
  pair(s=>{
    const step=stride===undefined||lady?undefined:footfall(stride,s,0);
    const foot=step?(starved?22:25)*step.reach:13*s*t;
    const heel=step?(starved?43:48)-11*step.lift:28;
    const ankle=-83+foot;
    cord(ash,16,-14,21,step?-57+foot*.55:-62,30,ankle,heel);
    if(step)oval(ash,ankle,heel,16,9,.36*step.lift);
    const staff=clergy&&s<0;
    const x=staff?staffX:(hunt?102:starved?81:59)+(hunt?20:13)*s*arm
      +11*hunger+s*(13*stalk-11*flare-18*drain)+17*bow;
    const y=staff?staffY:(lady?77:62)+s*7+17*flare+8*stalk-11*hunger-(s>0?36*bow:0);
    cord(cloth,lady?21:15,6,30,-6,y+7,x,y);
    oval(chalk,x,y,12,9);
    if(starved||hunt)for(let i=-1;i<=1;i++){
      const flex=11*pulseAt(phase,(hunt?2.75:2.04)+s*.37+i*.25,11);
      hook(bone,5,x+3,y+i*6,x+28,y+i*12,x+36-flex,y+i*11-4-flex+5*swayAt(stride,i*.4+s));
    }
    else l(lady?gold:ash,6,x-13,y-10,x-13,y+10);
  });
  if(starved){
    oval('#b77d76',-18,0,57,35+5*pulseAt(phase,1.92,6));
    for(let i=0;i<4;i++){
      const rib=9*pulseAt(phase,1.47+i*.23,9)+5*swayAt(stride,.41*i);
      pair(()=>hook('#eab4a1',8,-55+16*i,1,-45+16*i,29+rib,-28+16*i,32+rib*.54));
    }
    for(let j=0;j<6;j++)e('#865056',-59+j*11,3*swayAt(beat,.38*j),4);
  }else{
    const tail=lady?121:hunt?90:99;
    b(cloth,27,-43,-64,-42,-tail,-17,-tail,28,12,52,40,21);
    pair(s=>{
      const drift=s*swayAt(beat,1.74+.26*s);
      if(lady){
        const tip=73+32*flare+16*drift,fold=12*flare+5*drift;
        b(velvet,28,6,-66,32+fold,-124,tip,-95,3,-56,-4);
        hook(red,14,11,24,-55,20+fold,-120,tip-6);
        hook('#e5ae72',4,7,19,-61,23+fold,-116,tip-13);
        hemShadow(d,-108,tip-7,2.12+.31*s);
      }else if(hunt){
        p(ash,32,33,-21,49,-127,48+9*t+19*drift,-84,14,-109,3);
        hook('#736078',7,3,29,-56,41,-110,39+10*t+17*drift);
      }else{
        hook(clergy?gold:'#c58679',7,11,34,-45,32,-tail+11,19+10*drift);
      }
      p(clergy?wine:velvet,32,7,5,53,-51,61,-8,30);
    });
    if(clergy)l('#eeaf66',7,-93,0,12,0);
    else if(!lady&&!hunt)hook(chalk,16,11,1,-36,7,-68,13*swayAt(beat,1.5));
  }
  const glance=hunt?.32*pulseAt(phase,1.3,11)-.29*pulseAt(phase,3.62,14):0;
  const turn=.09*t+.27*bow-.24*drain+.19*flare+glance;
  at((hunt?58:43)+14*hunger+11*stalk-13*bow,0,turn,()=>{
    pair(()=>p(chalk,0,16,-23,46,18,26));
    b(starved?'#d7a397':chalk,-37,-22,14,-36,44,-18,50,0,41,20,-26,31);
    if(!starved){
      b(ash,-49,0,-31,-48,21,-32,6,-20,21,0,6,21,21,33,-23,44);
      if(hunt)pair(s=>{
        const wind=13*s*swayAt(beat,1.33);
        hook('#68526a',13,3,21,-32,46,-77,21+wind);hook('#9585a0',6,-16,4,-37,4,-64,16+wind);
      });
      if(!clergy)pair(()=>hook('#7a5267',6,-35,9,-26,31,-2,27));
    }
    pair(s=>{
      e('#822138',25,14,8,6,-.3);e(moon,28,14,4);e('#ffeac1',29,13,1.9);
      p(bone,38,6,57,11+3*t+4*hunger,37,15);
      if(lady){
        hook(ash,19,-13,28,-29,65,-93,57+9*t+14*s*swayAt(beat,1.22));
        fleck(gold,0,32,6);
      }
    });
    e(wine,42,0,5+6*hunger,8+4*hunger);
    if(starved)hook(red,5,41,4,49,20,36-9*hunger,29+t*6);
    if(bow>0)d.halo(red,41,0,1+16*bow);
    if(lady){l(gold,4,-1,-33,-33,0,-1,33);oval(gold,-19,0,13);fleck('#ed385c',-18,0,10)}
    if(clergy){
      p(red,7,-27,-29,-32,-79,-16,-62,0,-79,16,-29,32,7,27);
      l(gold,5,5,-26,1,0,5,26);gem(gold,-34,0,20);
      gem(wine,-34,0,13);
    }
  });
  if(clergy)at(staffX,-staffY,.12*t-.23*drain+.15*swayAt(stride,.55),()=>{
    cord('#875032',7,-108,0,32,0);oval(chalk,0,0,9,10);oval(gold,35,0,17);fleck(wine,36,0,13);
    if(phase===undefined)return;
    for(let j=-1;j<=1;j++){
      const u=cycleProgress(phase,1.16+j*.46)*3;
      if(u>=1)continue;
      at(36+54*(1-u),j*39*(1-u)+13*Math.sin(Math.PI*u),0,()=>{
        d.c.globalAlpha*=Math.sin(Math.PI*u);
        d.halo(red,0,0,14);fleck(moon,0,0,5);
      });
    }
    d.halo(moon,36,0,1+29*pulseAt(phase,3.37,6));
  });
}
function thrall(d:Brush){vampire(d,'court')}
function lady(d:Brush){vampire(d,'lady')}
function feeding(d:Brush){vampire(d,'starved')}
function hunter(d:Brush){vampire(d,'hunt')}
function cardinal(d:Brush){vampire(d,'clergy')}
function wolf(d:Brush){
  const {t,pair,b,p,oval,hook,cord,fleck,dark,bone,at,phase,stride}=d;
  const fur='#886051',ruff='#ba8960',beat=stride??phase;
  const track=pulseAt(phase,2.6,6),lash=swayAt(beat,1.43);
  hook(fur,19,-47,0,-125,-29+13*lash,-139,23+27*t-24*lash);
  oval('#664744',-28,0,58,34);
  const turn=.18*swayAt(phase,.48)+.08*swayAt(stride,.75);
  const nose=7*track+4*swayAt(stride,1.1);
  pair(s=>{
    const front=stride===undefined?undefined:footfall(stride,s,0);
    const back=stride===undefined?undefined:footfall(stride,s,1,.63);
    const reach=front?32*front.reach:phase===undefined?20*t*s:6*s*track;
    const x=65+reach,y=79-16*(front?.lift??0);
    cord(fur,20,-29,11,-67,47,-88+(back?22*back.reach:phase===undefined?t*14*s:0),49-12*(back?.lift??0));
    cord(fur,28,4,34,-26+(front?.reach??0)*17,85,x,y);
    oval(ruff,x,y,19,16);
    for(let j=-1;j<=1;j++)hook(bone,8,x+10,y-1+j*9,x+36,y-2+12*j,x+40,y-10+12*j);
    for(let j=0;j<4;j++){
      const flare=12*pulseAt(phase,2.45+j*.32,6)+8*swayAt(stride,.35*j+s);
      hook(j%2?fur:ruff,24,29,9+j*11,-36,4+j*15,-63+j*5,9+j*19+flare);
    }
    at(nose,0,s*turn,()=>{
      const ear=9*pulseAt(phase,1.1+s*.2,15);
      p('#624141',53,17,2-ear,49,16,9);
      p('#ca8771',45,20,12-ear,41,24,14);
    });
  });
  at(nose,0,turn,()=>{
    b(fur,3,-6,32,-41,65,-28,80,-12,109,-10,106,14,73,19,39,35,3,18);
    pair(()=>{hook(ruff,14,86,10,58,27,38,25);fleck('#fbbc44',58,16,6);p(bone,82,10,96,20,99,9)});
    hook('#a67a5e',11,56,1,38,-2,16,1);
    oval(dark,101,0,12,13);
  });
}
function bat(d:Brush){
  const {t,pair,at,p,hook,cord,oval,fleck,bone}=d;
  const w=wingBeat(d.phase,5,.43);
  pair(s=>at(0,9,d.phase===undefined ? .19*t : .32*w.sweep+.063*s*w.bank,()=>{
    const wrist=18*w.sweep,dx=27*w.tip,dy=24*w.fold;
    p(red,32,0,52+wrist,73,9+dx,134-dy,-7+dx*.62,93-dy*.65,-53+dx*.35,85-dy*.4,-44,62,-91,36,-56,14,-68,0);
    cord('#db5b5d',7,21,0,51+wrist,71,9+dx,133-dy);
    for(const [x,y] of [[-51+dx*.35,84-dy*.4],[-90,36],[-65,0]])hook('#ed8781',6,48+wrist,68,6,59,x,y);
  },1,d.phase===undefined?1-.25*t:1-.42*w.fold));
  oval(wine,-5,0,60,22);
  pair(s=>p(red,62,13,18+7*w.fan+5*s*w.bank,49,27,7));
  oval('#a62e40',47,0,29,26);
  pair(()=>{fleck('#ffe885',57,14,5);p(bone,67,5,84,10,64,15)});
}
study('vampire_thrall','Nightkin','house thrall','a sharp hairline and ivory lapels',19,thrall);
study('vampire_countess','Nightkin','countess','garnet hair clasp, earrings and a split velvet train',24,lady);
study('werewolf','Nightkin','wolf in mid rake','a raised hackle, long muzzle and heavy clawed hands',26,wolf);
study('crimson_bat','Nightkin','blood bat','crimson membrane stretched over finger bones',13,bat);
study('feeding_thrall','Nightkin','starved thrall','exposed spine, bare scalp and stained chin',18,feeding);
study('night_hunter','Nightkin','night hunter','slate hunting coat and outstretched talons',20,hunter);
study('blood_cardinal','Nightkin','cardinal','a divided mitre and garnet staff',22,cardinal);
