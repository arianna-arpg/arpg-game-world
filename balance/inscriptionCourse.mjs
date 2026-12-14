import {trialList,runTrial} from './inscriptionTrials.mjs';
import {drawSupportRail} from '../src/render/vis/supportRail';
import {skillBarSupportMarks, SUPPORT_LINK_SECONDS, SUPPORT_PULSE_SECONDS} from '../src/engine/supportPresentation';

let entries;
export function begin(ids){
  window.requestAnimationFrame=()=>0;
  __game.account().ledger.prologue_lived=1;
  __game.devStartRun('warrior');__game.ui.hideAll();__game.step(120);__game.hold(true);
  entries=trialList(ids);
  return entries.length;
}
const skin={rail:'#142328',trim:'#e7bd79'};
function buffer(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d',{willReadFrequently:true});
}
function countDifferent(a,b){
  let n=0;
  for(let j=0;j<a.length;j+=4)
    if(Math.max(Math.abs(a[j]-b[j]),Math.abs(a[j+1]-b[j+1]),Math.abs(a[j+2]-b[j+2]),Math.abs(a[j+3]-b[j+3]))>8)n++;
  return n;
}

// Freeze the resolving scene and scrub only its effect clock. Capture the
// real actor layer and the hotbar in two crops. No event can be manufactured
// here. The control removes the subject only, keeping neighboring sockets.
function capture(w,p,inst,m,report){
  const r=__game.renderer, ctx=r.ctx, now=w.time;
  const row=skillBarSupportMarks(w,p)[p.skills.indexOf(inst)];
  const slot=row.findIndex(t=>t.id===m.id), live=row[slot];
  if(!live||!live.serving||!!m.fired!==!!live.fired||live.useAt!==m.useAt)throw Error('stale hotbar');
  const event=!!live.fired, inactive=!event&&live.lit===false;
  const frames=report?12:4, width=180,height=112;
  const sheet=buffer(frames*width,height), c=buffer(width,height), world=buffer(width,height);
  const time=event?live.pulse.at:live.useAt, span=event?SUPPORT_PULSE_SECONDS:SUPPORT_LINK_SECONDS;
  const center=live.pulse?.x!==undefined?live.pulse:p.pos;
  const control=row.map((mark,i)=>i!==slot?mark:{...mark,pulse:undefined,useAt:undefined});
  const rail=(set,t)=>{
    c.clearRect(0,0,width,height);c.save();
    c.translate(width/2, event?98:76);c.scale(3,3);
    drawSupportRail(c,set,-26,0,52,skin,'engraved',3,t);
    c.restore();return c.getImageData(0,0,width,height).data;
  };
  const layers=(t,omit)=>{
    world.clearRect(0,0,width,height);
    world.save();world.translate(width/2,height/2);world.scale(2,2);world.translate(-center.x,-center.y);
    try{
      w.time=t;
      if(omit)p.supportPresentation={[inst.def.id]:control};
      r.drawInscriptionEvents(p,w);
    }finally{
      world.restore();p.supportPresentation=undefined;w.time=now;
    }
    return world.getImageData(0,0,width,height).data;
  };
  let bar=0,site=0,animation=0,prior;
  try{
    r.ctx=world;
    for(let i=0;i<frames;i++){
      const t=time+span*(i+.25)/frames;
      const blank=rail(control,t),pixels=rail(row,t);
      bar=Math.max(bar,countDifferent(blank,pixels));
      if(prior)animation=Math.max(animation,countDifferent(prior,pixels));
      prior=pixels;
      const off=layers(t,true),on=layers(t,false);
      site=Math.max(site,countDifferent(off,on));
      if(report){
        const x=i*width;
        sheet.save();sheet.beginPath();sheet.rect(x,0,width,height);sheet.clip();
        if(event){
          // Show world and hotbar next to each other at comparable magnification.
          const offset=live.pulse.x===undefined?p.radius+12:0;
          sheet.drawImage(world.canvas,x-43+2*offset,21);
          sheet.drawImage(c.canvas,x+43,-2);
        }else sheet.drawImage(c.canvas,x,0);
        sheet.restore();
      }
    }
    const late=time+span+.01;
    if(countDifferent(rail(control,late),rail(row,late))||countDifferent(layers(late,true),layers(late,false)))
      throw Error('expired cue still visible');
    return {event,inactive,bar,site,animation,image:report?sheet.canvas.toDataURL('image/webp',.96):undefined};
  }finally{r.ctx=ctx;w.time=now}
}
export function inspect(from,n,report){
  return entries.slice(from,from+n).map(row=>{
    try{
      const result=runTrial(row,(...args)=>capture(...args,report));
      const c=result.captures;
      if(!c)result.error='no feedback';
      else if(result.expected!=='exploratory' && (result.expected==='resolved')!==result.fired)
        result.error='unexpected feedback for '+result.expected+' case';
      else if(result.expected!=='exploratory' && c.inactive)result.error='fixture never opened its gate';
      else if(c.inactive?(c.site||c.bar):(!c.bar||!c.animation||c.event!==!!c.site))result.error='incorrect layer or missing motion';
      return result;
    }catch(e){return {id:row.id,error:e.stack}}
  });
}
