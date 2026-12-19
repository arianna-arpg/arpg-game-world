import type { Actor, CastingState } from '../../engine/actor';
import { castingCompletion, MULTITUDE_LIMIT } from '../../engine/castingCues';
import { instanceChannel, instanceMods, instanceOvercharge, skillContextTags } from '../../engine/skills';
import { overchargeStageCap } from '../../engine/supportBanks';
import { type Brush, arc, pale, pi, pose, sides, cos, tau } from './keeperBrush';
import { ease, oval, panel, thread } from './odysseyBrush';
import { gleam, gold, line, night } from './waymarkBrush';

type Bank = { kind:'bank'; amount:number; capacity?:number; window:boolean; spark:number };
type Train = { kind:'train'; amount:number; latest:number };
type Flow = { voice?:Voice; kind:'pulse'|'gather'|'sand'; hold?:number; phase:number };
type Figure = (Bank|Train|Flow)&{ enter:number };
const lastPress=new WeakMap<CastingState,{count:number;at:number}>();
const unit=(v:number)=>Math.max(0,Math.min(1,v));

/** The clock is the native meter. These ornaments report only accepted
 * presses, paid stages or the actual channel state. Replicas may lack a
 * stage cap or channel definition, so never infer one from the art name. */
export function castFigure(a:Actor,quiet:boolean):Figure|undefined {
  const cs=a.casting;
  if(!cs)return;
  if(cs.mode==='multitude'){
    const amount=Math.min(MULTITUDE_LIMIT,Math.max(1,cs.presses??1));
    let mark=lastPress.get(cs);
    if(!mark||mark.count!==amount||cs.elapsed<mark.at){
      mark={count:amount,at:cs.elapsed};
      lastPress.set(cs,mark);
    }
    return {kind:'train',amount,enter:quiet?1:ease(cs.elapsed/.13),latest:quiet?1:ease((cs.elapsed-mark.at)/.15)};
  }
  if(cs.mode==='overcharge'){
    const spec=cs.renderOnly?undefined:instanceOvercharge(cs.inst);
    const capacity=spec?overchargeStageCap(a,spec,skillContextTags(cs.inst.def),instanceMods(cs.inst)):undefined;
    const age=cs.sinceStage??Infinity,amount=Math.max(0,cs.stage??0);
    // A replica with no capacity or earned stages has only its timing bar.
    if(capacity===undefined&&!amount)return;
    return {kind:'bank',amount,capacity,enter:quiet?1:ease((cs.channelTime??cs.elapsed)/.14),
      spark:amount&&!quiet?1-ease(age/.24):0,
      window:amount>0&&(cs.sparkWindow??0)>0&&age<=(cs.sparkWindow??0)};
  }
  if(cs.mode!=='channel')return;
  const hold=castingCompletion(a);
  const brim=hold!==undefined&&!cs.renderOnly&&(cs.gather??instanceChannel(cs.inst))?.brim;
  const age=cs.channelTime;
  return {voice:hold===undefined?pulseVoice(cs):undefined,kind:hold===undefined?'pulse':brim?'gather':'sand',hold,
    phase:quiet?.52:cs.total>0?unit(1-(cs.pulseTimer??0)/cs.total):1,
    enter:quiet||age===undefined?1:ease(age/.16)};
}

export function castFigureRise(f?:Figure){
  if(f?.kind==='bank')return (f.capacity??f.amount)>8?16:10;
  return f?.kind==='train'?10:4;
}

function train(c:Brush,f:Train,w:number,color:string){
  const pitch=(w+1)/MULTITUDE_LIMIT;
  const full=f.amount===MULTITUDE_LIMIT;
  // Three tied sheaves. A longer spine at every fifth tooth makes the
  // whole volley countable without widening the meter.
  for(let j=0;j<MULTITUDE_LIMIT;j++){
    const live=j<f.amount,k=j===f.amount-1?f.latest:1;
    const x=(j+.5)*pitch-w/2;
    pose(c,x,-2);
    const h=(j%5===4?9:6.6)+(1-k)*2;
    if(live){
      panel(c,[-1,0,-1,-h*.48,1,-h,1,-1],full?gold:color,night,.65);
      line(c,1,-h,.2,-1,full||k<.8?pale:'#eee4cf',.86);
    }else oval(c,0,-1.7,.85,1.4,'#645748');
    c.restore();
  }
}

function bank(c:Brush,f:Bank,w:number,color:string){
  const n=Math.max(1,f.amount,f.capacity??0);
  const rows=n>8?2:1,cols=Math.min(8,Math.ceil(n/rows));
  const pitch=Math.min(11,(w+2)/cols);
  const full=f.capacity!==undefined&&f.amount>=f.capacity;
  for(let j=0;j<cols*rows&&j<n;j++){
    const slot=j%cols;
    const x=(slot-(cols-1)/2)*pitch;
    const lit=unit(f.amount*Math.min(1,(rows*cols)/n)-j);
    const flare=j===f.amount-1?f.spark:0;
    pose(c,x,-5.8-Math.floor(j/cols)*6-flare*1.6);
    const rw=pitch*.47,ink=full||f.window?'#fff3b9':gold;
    const diamond=[-rw,0,0,-3.4,rw,0,0,3.4];
    panel(c,diamond,night,lit?'#ffe699':'#938275',.8);
    if(lit){
      if(lit<1){c.beginPath();c.rect(-rw,3.4-lit*6.8,2*rw,lit*6.8);c.clip();}
      panel(c,[-rw+.5,0,0,-2.8,rw-.5,0,0,2.8],ink,ink,.5);
      panel(c,[-rw+.5,0,rw-.5,0,0,2.6],color,'#be7726',.4);
      if(flare)gleam(c,0,-1,flare*3,pale);
    }
    c.restore();
  }
}

type Voice='mend'|'host'|'round'|'fire'|'cold'|'lightning'|'chaos'|'physical'|'neutral';

function pulseVoice(cs:CastingState):Voice{
  const tags=cs.inst.def.tags;
  if(tags?.includes('heal'))return 'mend';
  if(tags?.includes('minion'))return 'host';
  if(tags?.includes('munition'))return 'round';
  for(const type of ['cold','fire','lightning','chaos','physical'] as const){
    if(cs.damageTags?cs.damageTags.includes(type):tags?.includes(type))return type;
  }
  return 'neutral';
}

function pulse(c:Brush,voice:Voice,color:string,beat:number){
  // The outer waves breathe on the pulse clock. Keep the centre still
  // enough to recognise the work even when pulses are very fast.
  for(const s of sides){
    pose(c,s*beat,0);c.scale(s,1);
    thread(c,5,-4,8,0,5,4,night,2.8);
    thread(c,5,-4,8,0,5,4,color,1.2);
    c.restore();
  }
  oval(c,0,0,4.7,5.8,night);
  switch(voice){
    case 'fire':
      panel(c,[-3,3,-3,-2,-1,0,1,-6,4,1,2,4,-1,5],color,'#ffcd7d',.8);
      oval(c,0,2,1.2,2,pale);break;
    case 'cold':
      for(let i=0;i<3;i++){pose(c,0,0,i*pi/3);line(c,0,-4.6,0,4.6,'#c5f4ff',1.25);c.restore();}
      oval(c,0,0,1.6,1.6,color);break;
    case 'chaos':
      panel(c,[-4,0,0,-4,4,0,0,4],color,pale,.85);
      oval(c,0,0,1.25,2.7,night);break;
    case 'lightning':
      panel(c,[2,-5,-3,1,0,1,-2,5,3,-1,0,-1],color,pale,.9);break;
    case 'physical':
      panel(c,[-1.2,2,-1.2,-2,0,-5,1.2,-2,1.2,2],pale,pale,.6);
      line(c,0,2,0,5,color,1.6);line(c,-3,2,3,2,gold,1.6);break;
    case 'round':
      for(const s of sides){
        pose(c,s*2,0);panel(c,[-1.3,3,-1.3,-2,0,-4,1.3,-2,1.3,3],gold,night,.6);
        line(c,-1.3,4,1.3,4,pale,1);c.restore();
      }break;
    case 'host':
      oval(c,0,-1,4,3.6,pale);
      for(const s of sides)oval(c,s*1.7,-1,1,1.3,night);
      line(c,-1.5,3,1.5,3,color,2);break;
    case 'mend':
      line(c,-3,0,3,0,'#91ffd2',2.6);line(c,0,-3.5,0,3.5,'#91ffd2',2.6);break;
    case 'neutral':gleam(c,0,0,2.7,pale);break;
  }
}

function flow(c:Brush,f:Flow,w:number,h:number,color:string){
  const k=f.phase,beat=1-ease(k/.45);
  pose(c,w/2+10,h/2);
  if(f.kind==='pulse'){
    pulse(c,f.voice??'neutral',color,beat);
  }else if(f.kind==='sand'){
    const fill=f.hold??0;
    panel(c,[-5,-7,5,-7,2,0,5,7,-5,7,-2,0],night,'#d1bc90',.9);
    for(const s of sides)line(c,-5,s*7,5,s*7,fill>=1?gold:pale,1.4);
    const grain=fill>=1?gold:color;
    if(fill<1){
      panel(c,[-3*(1-fill),-5*(1-fill),3*(1-fill),-5*(1-fill),0,0],grain,grain,.65);
      oval(c,0,k*5,1,1.1,pale);
    }
    if(fill>0)panel(c,[-3,5,0,5-5*fill,3,5],grain,grain,1);
    if(fill===1)gleam(c,0,0,3,pale);
  }else{
    const f0=f.hold??0;
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      thread(c,0,6,8,4,7,-3,night,3.5);
      thread(c,0,6,8,4,7,-3,gold,1.6);c.restore();
    }
    oval(c,0,0,4,4,night);arc(c,0,0,4,4,0,tau,'#756666',1);
    oval(c,0,0,3.7*f0,3.7*f0,f0>=1?gold:color);
    gleam(c,0,0,f0>=1?2.7:1.1,pale);
    if(f0<1)oval(c,3*cos(k*tau),-9+6*k,1,1,pale);
  }
  c.restore();
}

export function drawCastFigure(c:Brush,f:Figure,x:number,y:number,w:number,h:number,color:string){
  pose(c,x+w/2,y,0,.35+.65*f.enter);
  c.lineCap=c.lineJoin='round';
  if(f.kind==='train')train(c,f,w,color);
  else if(f.kind==='bank')bank(c,f,w,color);
  else flow(c,f,w,h,color);
  c.restore();
}
