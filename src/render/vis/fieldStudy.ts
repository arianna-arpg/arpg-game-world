import { MONSTERS } from '../../data/monsters';
import { SKILLS } from '../../data/skills';
import type { StudyForm } from '../../data/fieldStudyArt';
import { drawIllustratedSkillIcon } from '../skillIcons';
import { portraitTile } from './portrait';
import { bestiarySubject } from '../bestiaryPortrait';
import type { EffectVoiceFlash } from './effectVoice';
import { ease, thread, panel, oval } from './odysseyBrush';
import { arc, rod, local, gem, type Brush } from './vocationBrush';

const ink='#312934', paper='#dec99f', vellum='#f2deaf', brass='#dcae61', iron='#8595a3', hide='#76503d', mint='#b8ebe0';
const ramp=(t:number,start:number,width:number)=>ease((t-start)/width);
const wave=(t:number,start:number,width:number)=>Math.sin(Math.PI*ramp(t,start,width));
function page(c:Brush,span:number){
  for(const s of [-1,1]){
    panel(c,[0,-6,span*s,-8,(span+1)*s,6,2*s,8,0,7],hide,ink,1.25);
    panel(c,[0,-6,(span-.9)*s,-7.5,(span-.8)*s,4.6,1.4*s,6.7,0,6],s<0?paper:vellum,ink,.6);
  }
  rod(c,0,-5.5,0,6.1,'#886b57',.85);
}
function impression(c:Brush,id:string|undefined,x:number,y:number,size:number){
  const def=id&&MONSTERS[id];
  if(!def)return;
  const subject=bestiarySubject(def);
  c.drawImage(portraitTile(subject,{size:36}),x-size/2,y-size/2,size,size);
}
function stolenArt(c:Brush,id:string|undefined,size:number){
  const def=id&&SKILLS[id];
  if(def)drawIllustratedSkillIcon(c,def,-size/2,-size/2,size);
}
type Plate=(c:Brush,t:number,id?:string)=>void;
const plates:Record<StudyForm,Plate>={
  mastery(c,t,id){
    const turn=ramp(t,.04,.43),stamp=ramp(t,.36,.26);
    local(c,-4,-23+3*(1-turn),-.12+.09*turn,()=>{
      page(c,2.3+14*turn);
      c.save();c.globalAlpha*=stamp;impression(c,id,8,-.8,17);c.restore();
      for(let i=0;i<3;i++){const u=ramp(t,.16+i*.085,.23);rod(c,-12.5*turn,-3.5+i*2.5,-12.5*turn+u*(6.5-i*1.15),-3.5+i*2.5,'#907c62',.68);}
      c.save();c.globalAlpha*=stamp;
      local(c,-11,7+2*stamp,-.18,()=>{panel(c,[-2,0,2,0,2,5,0,3.6,-2,5],'#973f44',ink,.6);oval(c,0,0,2.5,2.4,brass);});c.restore();
    });
  },
  bounty(c,t){
    const strip=ramp(t,.025,.28),strike=ramp(t,.25,.25),wind=ramp(t,.70,.25);
    local(c,-17,8,-.16,()=>{
      const length=3+(1-wind)*strip*12;
      panel(c,[-7,-length,6,-length,7,length,3,length-1,0,length,-4,length-1,-7,length],vellum,ink,1.1);
      rod(c,-7,-length+1.1,6,-length+1.1,hide,2.2);
      for(let j=0;j<3;j++)rod(c,-4,-length+4+j*1.9,3-j,-length+4+j*1.9,'#937b62',.8);
      c.save();c.globalAlpha*=strike;oval(c,0,4.5,4.4,3.4,'#943c39');rod(c,-2,4.7,-.3,6,brass,1);rod(c,-.3,6,2.5,3,brass,1);c.restore();
      const lift=1-ramp(t,.2,.22)+ramp(t,.47,.25);
      c.save();c.globalAlpha*=wave(t,.05,.65);
      local(c,2+4*lift,3-11*lift,-.13,()=>{rod(c,0,0,0,-5,hide,3.2);oval(c,0,-6,2.2,1.6,brass);rod(c,-3,0,3,0,brass,2.3);});c.restore();
    });
  },
  witnessed(c,t,id){
    const open=wave(t,.025,.94),etch=ramp(t,.22,.33);
    c.beginPath();c.moveTo(-13,0);c.quadraticCurveTo(0,-14*open,13,0);c.quadraticCurveTo(0,14*open,-13,0);
    c.closePath();c.fillStyle='#494156';c.fill();c.strokeStyle='#d9bdeb';c.lineWidth=1.55;c.stroke();
    c.save();c.clip();c.globalAlpha*=etch;stolenArt(c,id,12);c.restore();
    for(let i=0;i<3;i++){const u=wave(t,.15+i*.075,.38);c.save();c.globalAlpha*=u;
      rod(c,-8+i*6,-7*open,-9+i*6,-(8+3*u)*open,vellum,.95);c.restore();}
  },
  captured(c,t,id){
    const close=ramp(t,.12,.44),pulse=wave(t,.39,.40);
    for(const s of [-1,1])local(c,s*(11-5.6*close),0,s*(.28-.25*close),()=>{
      panel(c,[s*2,-8,-s*3,-6,-s*3,6,s*2,8,s*4,4,s*2,3,s*2,-3,s*4,-4],iron,ink,1.15);
      rod(c,s*.2,-5,s*.2,5,brass,.95);
    });
    c.save();c.globalAlpha*=ramp(t,.10,.32);stolenArt(c,id,9+3*close);c.restore();
    for(const s of [-1,1]){c.save();c.globalAlpha*=pulse;thread(c,s*4,-6,s*7,-10,s*10,-11,'#ffdb9b',1.25);c.restore();}
  },
  clasped(c,t){
    const recoil=wave(t,.19,.48);
    local(c,0,-1+2*recoil,-.22+.1*recoil,()=>{
      panel(c,[-9,-6,8,-6,10,-4,10,7,-8,8,-10,6],hide,ink,1.2);
      rod(c,-7,6,8,5,paper,1.1);
      for(let j=0;j<4;j++)arc(c,-6+j*4,-3+j*1.7,3,1.5,-.4,Math.PI*1.7,iron,1.35);
      arc(c,2,-.6,2.5,3,Math.PI,Math.PI*2,brass,1.7);panel(c,[-1,0,5,0,5,5,-1,5],brass,ink,.8);
    });
  },
  bound(c,t,id){
    const seat=ramp(t,.1,.49),laced=ramp(t,.54,.31);
    page(c,9+seat);impression(c,id,1,-13+12*seat,14+2*seat);
    for(const s of [-1,1]){
      thread(c,s*9,5,s*(10-4*laced),-8*laced,s*(9-7*laced),-4*laced,mint,1.65);
      gem(c,s*(9-7*laced),-4*laced,1.3,1.6,brass);
    }
  },
  released(c,t,id){
    const loosen=ramp(t,.04,.40),drift=ramp(t,.2,.6);
    page(c,10-3*drift);
    for(const s of [-1,1])thread(c,s*8,4,s*(5+8*loosen),-4,s*(1+14*loosen),-4-2*loosen,mint,1.6);
    c.save();c.globalAlpha*=1-.60*drift;impression(c,id,5*drift,-1-14*drift,14+4*drift);c.restore();
  },
  recovered(c,t){
    const part=ramp(t,.07,.38),settle=ramp(t,.65,.28);
    local(c,0,-7,0,()=>{
      panel(c,[-11,-2,-7,-6,6,-6,11,-2,9,7,-7,8,-11,4],hide,ink,1.3);
      panel(c,[-10,-2,-6,-6,6,-6,10,-2,4,1,-5,1],ink,hide,.8);
      for(const s of [-1,1])thread(c,s*1,-4,s*5,-4-6*part,s*(8+3*part),-2-5*part,paper,1.35);
      // An empty equipment roll unfolds beside the real drops. Its folds never invent loot.
      const unroll=ramp(t,.22,.47);
      panel(c,[-8,4,7,4,8+2*unroll,5+7*unroll,2,6+6*unroll,-7,5+7*unroll], '#a17f5b',ink,.85);
      for(let j=0;j<3;j++)thread(c,-4+j*4.5,5,-5+j*4.5,7+2*unroll,-4.5+j*4.5,5+5*unroll,hide,.7);
      rod(c,-4,3+settle,5,3+settle,brass,1.2);
    });
  },
};
/** The Tracker's guide is propped beside the fire; its covers follow the real reading dwell. */
export function paintTrackerGuide(c:Brush,pos:{x:number;y:number},progress:number,strength:number){
  c.save();c.translate(pos.x-23,pos.y+16);c.rotate(-.19);
  c.globalAlpha*=strength;
  oval(c,1,3.7,10,4.4,'#514933');
  rod(c,-5,1,-5,5,hide,1.5);rod(c,6,.5,7,4.5,hide,1.6);
  const opened=ease(progress);
  c.scale(.72,.72);page(c,2.8+7.5*opened);
  if(opened>0){
    c.save();c.globalAlpha*=opened;
    for(const side of [-1,1]){oval(c,side*5,-2,1.0,1.6,hide);oval(c,side*7,-3,.74,.92,hide);oval(c,side*3.2,-3,.72,.9,hide);}
    rod(c,2,2,7,1.2,hide,.65);c.restore();
  }
  // A feather holds the place while the outer cover lowers.
  local(c,4.5,2,-.47-.53*opened,()=>{
    rod(c,0,0,0,-10,brass,.75);
    panel(c,[0,-2,-2,-5,-1,-10,1,-13,2,-8,1.4,-5],vellum,hide,.55);
    rod(c,0,-2,.6,-11,hide,.5);
  });c.restore();
}
export function paintFieldStudy(c:Brush,f:EffectVoiceFlash,t:number,form:StudyForm){
  c.save();c.translate(f.pos.x,f.pos.y);
  c.globalAlpha*=ramp(t,0,.11)*(1-ramp(t,.80,.20));
  if(form==='witnessed'||form==='captured')c.scale(1.18,1.18);
  plates[form](c,t,f.studySubject);c.restore();
}
