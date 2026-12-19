import { STATUS_DEFS, type ActiveStatus } from '../../engine/status';
import { skillContextTags, type SkillInstance } from '../../engine/skills';
import { afflictionMotif, type AfflictionOverlayMode, type RimMaterial } from '../../data/afflictionCues';
import { shade } from './color';

type Lock = {
  id:string;
  tags: NonNullable<(typeof STATUS_DEFS)[string]['forbidsTags']>;
  form?: RimMaterial['form'];
  color: string;
  weight: number;
};

/** Called once per bar, including couch seats. The same resolved tags as
 * Actor.tagsForbidden cover granted tags and future selective restrictions. */
export function slotBindings(statuses:ActiveStatus[],mode:AfflictionOverlayMode,quiet:boolean){
  if(mode==='off')return;
  let locks:Lock[]|undefined;
  for(const s of statuses){
    const def=STATUS_DEFS[s.id];
    const tags=def?.forbidsTags;
    if(!tags?.length||s.remaining<=0||!def.screenCue)continue;
    const form=afflictionMotif(def.screenCue.motif??'generic').material?.form;
    if(!form)continue;
    const u=quiet||mode==='still'||s.remainingKnown===false?1:Math.max(.5,Math.min(1,s.remaining/.12));
    const weight=u*u*(3-2*u);
    const existing=locks?.find(row=>row.id===s.id);
    if(existing)existing.weight=Math.max(existing.weight,weight);
    else (locks??=[]).push({id:s.id,tags,form,color:def.screenCue.color??def.color,weight});
  }
  return locks;
}

/** A refresh can replace the timer or the entire snapshot. Track entry
 * by actor and restriction, independent of the remaining duration. */
export class SlotBindingDisplay {
  private readonly shown=new WeakMap<object,{at:number,locks:Lock[]}>();
  sample(actor:{statuses:ActiveStatus[]},now:number,mode:AfflictionOverlayMode,quiet:boolean){
    const rows=slotBindings(actor.statuses,mode,quiet);
    if(!rows||quiet||mode==='still'){
      this.shown.delete(actor);
      return rows;
    }
    const old=this.shown.get(actor);
    const dt=old?now-old.at:0;
    for(const row of rows){
      const prev=dt>=0 && dt<1?old?.locks.find(l=>l.id===row.id):undefined;
      row.weight=Math.min(row.weight,prev?prev.weight+dt/.14:.23);
    }
    this.shown.set(actor,{at:now,locks:rows});
    return rows;
  }
}
export function restrictionsFor(locks:Lock[],inst:SkillInstance){
  const tags=skillContextTags(inst);
  return locks.filter(lock=>lock.tags.some(t=>tags.has(t)));
}

/** Short inlaid bindings leave the key, upper counters and socket row free.
 * A multi-tag Art can have several bindings, each with its own clock. */
export function drawSlotBindings(c:CanvasRenderingContext2D,locks:Lock[],inst:SkillInstance,x:number,y:number,size:number){
  const matches=restrictionsFor(locks,inst);
  if(!matches.length)return;
  c.save();c.translate(x+size*.5,y+size*.53);c.scale(size/44,size/44);c.rotate(-.48);
  c.lineCap='round';c.lineJoin='round';
  const line=(paint:string,width:number,...points:number[])=>{
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let n=2;n<points.length;n+=2)c.lineTo(points[n],points[n+1]);
    c.strokeStyle=paint;c.lineWidth=width;c.stroke();
  };
  for(const [i,{form,color,weight}] of matches.entries()){
    const d=16*weight,light=shade(color,.65),dark='#140e19';
    c.save();c.translate(0,9*(i-(matches.length-1)*.5));c.globalAlpha*=weight;
    if(form==='sword'){
      for(const [p,w] of [[dark,6],[color,3]] as const){
        line(p,w,-d,1,-6,1,-4,-2);line(p,w,4,2,6,-1,d,-1);line(p,w,-10,-4,-10,5);
      }
      line(light,1.3,6,-2,d,-2);
    }else{
      const vine=form==='roots';
      for(const [p,w] of [[dark,6],[color,3]] as const){
        line(p,w,-d,0,-6,vine?-2:0,6,vine?2:0,d,0);
        if(vine){
          line(p,w,-7,-2,-11,-6,-15,-5);line(p,w,6,2,10,6,15,5);
        }else for(const j of [-8,0,8])line(p,w*.72,j-2,-5,j+2,5);
      }
      if(vine){
        c.fillStyle=light;c.beginPath();c.ellipse(4,-3,4,2,-.85,0,2*Math.PI);c.fill();
      }
      line(light,1.3,-d,-1,-6,vine?-3:-1,6,vine?1:-1,d,-1);
    }
    c.restore();
  }
  c.restore();
}
