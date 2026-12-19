import type { Actor } from './actor';
import { STATUS_DEFS, type ActiveStatus } from './status';

/** For continuously sampled, non-damaging footing only. Timed spells and
 * entry effects still take their own ordinary duration and attribution. */
export interface FootingPolicy {
  /** Seconds until the remaining drag reaches zero, before recovery stats. */
  release: number;
  /** Contacts in one group replace each other without an intermediate tail. */
  group?: string;
  priority?: number;
}

interface Contact {
  next?: string;
  label: string;
  status?: ActiveStatus;
  elapsed: number;
  span: number;
}

/** Regions, grids and moving patches report contact, then resolve once
 * per simulation step. Only affected bodies participate in this sweep. */
export class FootingContacts {
  private readonly bodies = new Map<Actor, Map<string,Contact>>();

  touch(actor:Actor, id:string, label:string):void {
    const policy=STATUS_DEFS[id]?.footing;
    if(!policy){actor.applyStatus(id,0,1,label);return;}
    // A refresh must respect newly gained immunity as well as first contact.
    if (!STATUS_DEFS[id].beneficial && actor.sheet.get('debuffImmunity') > 0) return;
    let contacts=this.bodies.get(actor);
    if(!contacts)this.bodies.set(actor,contacts=new Map());
    const group=policy.group??id;
    let row=contacts.get(group);
    if(!row)contacts.set(group,row={label,elapsed:0,span:0});
    if(row.next){
      const priority=STATUS_DEFS[row.next].footing?.priority??0;
      const delta=(policy.priority??0)-priority;
      if(delta<0 || (delta===0 && id>=row.next))return;
    }
    row.next=id;
    row.label=label;
  }

  resolve(dt:number):void {
    for(const [actor,contacts] of this.bodies){
      for(const [group,row] of contacts){
        const next=actor.dead?undefined:row.next;
        row.next=undefined;
        let s=row.status;
        // A cleanse or a separately timed hit can have replaced our instance.
        if(s&&!actor.statuses.includes(s))row.status=s=undefined;
        if(s&&(actor.dead||(next&&s.id!==next))){
          actor.removeStatusInstance(s);
          row.status=s=undefined;
        }
        if(next){
          if(!s){
            // Preserve an Art's control window, including its cast potency.
            if(actor.statuses.some(v=>v.id===next)||!actor.applyStatus(next,0,1,row.label)){
              contacts.delete(group);continue;
            }
            s=actor.statuses.find(v=>v.id===next);
            if(!s){contacts.delete(group);continue;}
            row.status=s;
            row.span=s.remaining;
          }
          if(s.footing!==1)this.setWeight(actor,s,1);
          s.statusDuration=s.remaining=row.span;
          row.elapsed=0;
        }else{
          if(s){
            row.elapsed+=dt;
            const def=STATUS_DEFS[s.id];
            // Use the same affliction recovery scaling as the initial grant.
            const span=(def.footing?.release??0)*row.span/def.duration;
            if(row.elapsed+1e-8<span){
              s.statusDuration=span;
              s.remaining=span-row.elapsed;
              this.setWeight(actor,s,(s.remaining/span)**2);
              continue;
            }
            actor.removeStatusInstance(s);
          }
          contacts.delete(group);
        }
      }
      if(!contacts.size)this.bodies.delete(actor);
    }
  }

  private setWeight(actor:Actor,s:ActiveStatus,weight:number):void {
    const mods=STATUS_DEFS[s.id].mods;
    if(mods&&s.footing!==undefined)actor.sheet.setSource('status:'+s.id,
      weight===1?mods:mods.map(m=>({...m,value:m.value*weight})));
    s.footing=weight;
  }
}
