import type { Seat } from '../engine/world';
import { HIVECALL } from '../engine/hivecall';
import { ASSAULT } from '../engine/assault';
import { liveActorPortrait } from './actorPortrait';
import { portraitTile } from './vis/portrait';
import { unit } from './vis/waymarkBrush';

export const RETINUE = { slotWidth:54, height:38, bondHeight:46, tether:124, cameo:66,
  enter:.26, retire:.2, change:.38, warning:.08 };

type Signal = {kind:'signal'; hits:number; fraction:number; cap:number};
type Hive = {kind:'hive'; active:boolean; lock:number; queen:boolean; crown?:number;
  form?:number; hatch?:number; incubation?:number; emerged?:boolean};
type Bond = {kind:'bond'; face:HTMLCanvasElement; shift:boolean; fraction?:number;
  hp?:number; threshold?:number; danger:boolean};
type State = Signal | Hive | Bond;
export type RetinueMark = State & {
  x:number; y:number; w:number; height:number; lines:string[];
  enter:number; pulse:number; leaving:boolean;
};
type Trail = { start:number; change:number; seen:number; mark:RetinueMark };
type Frame = { at:number; entries:Map<object,Trail> };
const history = new WeakMap<Seat,Frame>();
const none:RetinueMark[]=[];
const seconds=(v:number)=>Math.max(0,v).toFixed(1)+' s';

// Cooldowns and an incubating replacement are independent of Sovereignty.
// A pending shell must stay visible on both sides of the transformation.
export function broodView(h:NonNullable<Seat['actor']['hivecallHud']>,royal:boolean,toggled:boolean){
  const queen=h.remaining!==undefined;
  const active=h.active??(toggled||h.rebirth!==undefined);
  const crown=royal&&!queen?unit(h.meter/HIVECALL.meterMax):undefined;
  const form=queen?unit(h.remaining!/HIVECALL.duration):undefined;
  const incubation=h.rebirth!==undefined && h.rebirthDuration && h.rebirthDuration>0
    ? unit(1-h.rebirth/h.rebirthDuration) : undefined;
  const lock=h.ready??0;
  const state:Hive={kind:'hive',active,queen,crown,form,lock,hatch:h.rebirth,incubation};
  const lines=['Hivecall'];
  if(queen)lines.push('Sovereign form · '+seconds(h.remaining!));
  else if(royal)lines.push('Sovereignty · '+Math.floor(h.meter)+' / '+HIVECALL.meterMax);
  if(h.rebirth!==undefined)lines.push('Next hatch · '+seconds(h.rebirth));
  else if(!active)lines.push('Swarm inactive');
  else lines.push('Swarm active');
  if(lock>0)lines.push('Recovering · '+seconds(lock));
  return {state,lines};
}

export function bondLife(life:number,max:number,initial:number,loss:number){
  const hp=unit(life/Math.max(1,max));
  const limit=max>0&&loss>0?initial/max-loss:0;
  const threshold=limit>0?unit(limit):undefined;
  return {hp,threshold,danger:hp<.25||hp-(threshold??0)<=RETINUE.warning};
}

function changed(a:State,b:State){
  if(a.kind==='signal'&&b.kind==='signal')return a.hits!==b.hits;
  if(a.kind==='bond'&&b.kind==='bond')return (a.hp??0)-(b.hp??0)>.002;
  if(a.kind==='hive'&&b.kind==='hive')return a.active!==b.active||a.queen!==b.queen||
    (a.lock>0)!==(b.lock>0)||(a.hatch===undefined)!==(b.hatch===undefined)||
    (b.hatch??0)>(a.hatch??0)+.04||(b.crown??0)-(a.crown??0)>.05||a.crown!==1&&b.crown===1;
  return true;
}

// All positions use virtual HUD units. The dedicated lane sits just above
// the actual top of the addendum. Each signal stays inside its own slot.
export function retinueView(seat:Seat,t:number,left:number,width:number,slot:number,gap:number,bottom:number,quiet:boolean,detached=false){
  const p=seat.actor,home=detached?seat.home:undefined,ride=home?p.possession:undefined;
  let frame=history.get(seat);
  if(!frame&&!ride&&!p.assaultHud&&!p.hivecallHud)return none;
  if(!frame||frame.at>t||t-frame.at>1){
    frame={at:t,entries:new Map()};history.set(seat,frame);
  }
  frame.at=t;
  const trails=frame.entries,out:RetinueMark[]=[];
  function put(key:object,state:State,x:number,w:number,lines:string[]){
    const previous=trails.get(key);
    const moved=previous&&Math.abs(previous.mark.x-x)>slot;
    const start=moved?t:previous?.start??t;
    if(state.kind==='hive'&&previous?.mark.kind==='hive'&&state.hatch===undefined&&state.active){
      state.emerged=previous.mark.hatch!==undefined||!!previous.mark.emerged&&!changed(previous.mark,state)&&t-previous.change<RETINUE.change;
    }
    const change=!previous||changed(previous.mark,state)?t:previous.change;
    const height=state.kind==='bond'?RETINUE.bondHeight:RETINUE.height;
    const mark={...state,x,y:bottom-height/2,w,height,lines,
      enter:quiet?1:unit((t-start)/RETINUE.enter),
      pulse:quiet?1:unit((t-change)/RETINUE.change),leaving:false};
    trails.set(key,{mark,start,change,seen:t});
    out.push(mark);
  }
  if(p.assaultHud||p.hivecallHud)for(let i=0;i<p.skills.length;i++){
    const g=p.skills[i];if(!g)continue;
    const x=left+i*(slot+gap)+slot/2,w=Math.min(RETINUE.slotWidth,slot);
    if(g.def.id==='command_assault'&&p.assaultHud){
      const {hits,progress}=p.assaultHud,cap=ASSAULT.maxHits;
      put(g,{kind:'signal',hits,cap,fraction:unit(progress)},x,w,
        ['Patient Signal',hits+(hits===1?' hit':' hits')+' on the next command',
         hits>=cap?'Fully charged':Math.floor(progress*100)+'% toward another hit']);
    }
    if(g.def.hivecall&&p.hivecallHud){
      const {state,lines}=broodView(p.hivecallHud,!!g.treeNodes?.includes('royal_guard'),p.summonToggles.has(g.def.id));
      put(g,state,x,w,lines);
    }
  }
  if(home&&ride){
    const shift=ride.kind==='shift',exposed=ride.huskMode==='stands';
    const lines=[p.name,shift?'Shapeshift':'Possession'];
    const remaining=ride.until===undefined?undefined:Math.max(0,ride.until-t);
    const fraction=remaining!==undefined&&ride.embodiedAt!==undefined?
      unit(remaining/Math.max(.001,ride.until!-ride.embodiedAt)):undefined;
    if(remaining!==undefined)lines.push('Remaining · '+seconds(remaining));
    const max=home.maxLife();
    const life=exposed?bondLife(home.life,max,ride.huskLifeAt,ride.huskLostFrac):undefined;
    if(life){
      lines.push('Your body · '+Math.ceil(home.life)+' / '+Math.ceil(max));
      if(life.threshold)lines.push('Forced return at '+Math.floor(life.threshold*max+1e-6)+' life');
    }
    // Prefer a clear stretch next to the return skill. Very small bars
    // can always stack the portrait above an occupied seat.
    const room=out.reduce((right,m)=>Math.min(right,m.x-m.w/2-4),left+width);
    const w=Math.min(exposed?RETINUE.tether:RETINUE.cameo,room-left>=54?room-left:width);
    const x=left+(room-left>=54?room-left:width)/2;
    const face=portraitTile(liveActorPortrait(p),{size:36});
    put(ride,{kind:'bond',face,shift,fraction,danger:false,...life},x,w,lines);
    if(room-left<54&&out.length>1)out[out.length-1].y-=RETINUE.height;
  }
  for(const [key,trail] of trails){
    if(trail.seen===t)continue;
    const age=(t-trail.seen)/RETINUE.retire,m=trail.mark;
    if(quiet||age>=1||m.x-m.w/2<left||m.x+m.w/2>left+width||
      out.some(a=>Math.abs(a.x-m.x)<(a.w+m.w)/2)){trails.delete(key);continue;}
    out.push({...m,y:bottom-m.height/2,leaving:true,enter:m.enter*unit(1-age)});
  }
  if(!trails.size)history.delete(seat);
  return out;
}
