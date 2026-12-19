import type { Seat, World } from '../engine/world';
import { borrowedHud } from '../engine/borrowedHud';
import { FACTION_COLORS, GRAFTED_FACTION_COLOR } from '../world/palette';
import { factionShortName } from '../world/traits';
import { mixHex } from '../core/math';
import { bondLife } from './retinueView';
import { ease } from './vis/odysseyBrush';
import { unit } from './vis/waymarkBrush';

export interface Plate {
  x:number; y:number; w:number; h:number; lines:string[];
  open:number; leaving:boolean;
}
export const plateHover=(m:Plate,mouse:{x:number;y:number})=>!m.leaving&&
  Math.abs(mouse.x-m.x)<=m.w/2&&Math.abs(mouse.y-m.y)<=m.h/2
    ?{x:m.x,y:m.y-m.h/2,lines:m.lines}:undefined;

type Cut='plume'|'claw'|'tusk'|'scale'|'sun'|'star'|'shell'|'thorn'|'tide'|'leaf'|'bone'|'ember'|'prism'|'silk';
const shapes:Record<string,[Cut,string]>={
  dire_wolf:['claw','#91bfe2'],sounder_boar:['tusk','#d79c55'],gore_hawk:['plume','#ed5936'],
  bone_serpent:['scale','#90dcac'],ult_woken_hollow:['sun','#ffcb52'],ult_ashen_seraph:['plume','#fff1a1'],
  ult_chitin_queen:['shell','#c785ed'],ult_astral_behemoth:['star','#77bfff'],hive_sovereign:['shell','#9cef75']
};
// Art direction is shared across the entire family. Unlisted bodies inherit
// their own material and pigment without having to register a HUD effect.
const families:Record<string,Cut>={
  undead:'bone',sarcophate:'bone',primeval:'bone',nightkin:'thorn',flesh:'thorn',amalgam:'thorn',
  deep:'tide',riverbound:'tide',abyssal:'tide',galekin:'tide',geyserkin:'tide',
  chitin:'shell',formic:'shell',carven:'leaf',sylvan:'leaf',rootwild:'leaf',bloomkin:'leaf',junglekin:'leaf',
  emberkin:'ember',smoulder:'ember',demon:'ember',starfall:'star',vesperkin:'star',
  seraphic:'plume',magpie:'plume',zephyrid:'plume',rimebound:'prism',mirrorkin:'prism',
  hollowborn:'sun',crusade:'sun',chattel:'tusk',beastkin:'tusk',wild:'claw',gnoll:'claw',
  goblin:'tusk',coilborn:'scale',sirocco:'silk',glimmerkin:'silk'
};
const materials:Record<string,Cut>={verdant:'leaf',bone:'bone',cloth:'silk',chitin:'shell',stone:'prism',metal:'sun',ethereal:'star',flesh:'thorn',fur:'claw',scale:'scale'};
export interface Mantle extends Plate{
  slot:number;pitch:number;count:number;by:number;
  tone:string;cut:Cut;shift:boolean;hp?:number;limit?:number;danger:boolean;
  wound:number;fraction?:number;faction?:string;
}
const forms=new WeakMap<Seat,{last:Mantle;key:string;since:number;seen:number;hit:number;gone?:number}>();
export function mantleView(s:Seat,t:number,bx:number,by:number,width:number,slot:number,gap:number,
  clearance:number,hasMeta:boolean,quiet:boolean):Mantle|undefined {
  const state=borrowedHud(s),p=s.actor;
  let prev=forms.get(s);
  if(prev&&(prev.seen>t||t-prev.seen>1)){forms.delete(s);prev=undefined;}
  // Only the header accepts inspection. The Art face, alternate action,
  // support banks and socket strip keep their existing input rectangles.
  const lip=by-(clearance>30?clearance-2:hasMeta?25:3);
  const geometry={x:bx+width/2,y:lip-13,w:width,h:26,slot,pitch:slot+gap,count:p.skills.length,by};
  if(!state){
    if(!prev)return;
    const age=t-(prev.gone??=t);
    if(quiet||age>=.25){forms.delete(s);return;}
    // The returning hero may have many more slots. Fold the old crown
    // inside the new seat without reskinning any of the restored Arts.
    return {...prev.last,...geometry,w:Math.min(width,prev.last.w),count:0,
      leaving:true,open:prev.last.open*(1-ease(age/.25))};
  }
  const key=[p.id,state.kind,state.since,state.defId].join('/');
  const fresh=prev?.key!==key||prev.gone!==undefined;
  const since=fresh?t:prev!.since;
  const {name,kind,exposed,defId}=state;
  const shift=kind==='shift',faction=p.faction;
  const lines=[name,shift?'Shapeshift':'Possession'+(faction?' · '+factionShortName(faction):'')];
  const span=state.until!==undefined&&state.since!==undefined?state.until-state.since:0;
  const left=state.until===undefined?undefined:Math.max(0,state.until-t);
  if(left!==undefined)lines.push(left.toFixed(1)+' s remaining');
  if(p.hivecallHud?.remaining!==undefined)lines.push(p.hivecallHud.remaining.toFixed(1)+' s remaining');
  const life=exposed?bondLife(exposed.life,exposed.max,exposed.initial,exposed.loss):undefined;
  if(exposed){
    lines.push('Your body · '+Math.ceil(exposed.life)+' / '+Math.ceil(exposed.max));
    if(life?.threshold)lines.push('Forced return at '+Math.floor(life.threshold*exposed.max+1e-6)+' life');
  }
  const hit=fresh?-Infinity:(prev!.last.hp??0)>(life?.hp??0)+.002?t:prev!.hit;
  const shape=shift&&defId?shapes[defId]:undefined;
  const color=/^#[0-9a-f]{6}$/i.test(p.color)?p.color:'#9b92ba';
  const cloth=faction&&FACTION_COLORS[faction];
  const tone=shape?.[1]??(cloth&&cloth!==GRAFTED_FACTION_COLOR?mixHex(cloth,color,.31):color);
  const cut=shape?.[0]??families[faction??'']??materials[p.material??'']??'thorn';
  const last:Mantle={...geometry,cut,tone,lines,faction,shift,leaving:false,
    open:quiet?1:ease((t-since)/.34),wound:quiet?0:1-ease((t-hit)/.42),
    hp:life?.hp,danger:!!life?.danger,limit:life?.threshold,
    fraction:left!==undefined&&span>0?unit(left/span):undefined};
  forms.set(s,{last,key,seen:t,since,hit});
  return last;
}

export interface Clutch extends Plate { count:number; room:number }
type EggTrail={id:number;since:number;seen:number;plate:Clutch};
const eggs=new WeakMap<Seat,Map<number,EggTrail>>();
export function clutchViews(w:World,s:Seat,bx:number,bottom:number,slot:number,gap:number,quiet:boolean):Clutch[]{
  const p=s.actor,t=w.time,out:Clutch[]=[];
  const ledger=eggs.get(s)??new Map<number,EggTrail>();
  const view=w.viewRectFor(p);
  for(let i=0;i<p.skills.length;i++){
    const g=p.skills[i],species=g?.def.throng?.monsterId;
    if(!g||!species)continue;
    let best,nearest=Infinity;
    // Same story, affinity and availability as collection. No radar for
    // other floors, other players' species or undiscovered offscreen finds.
    for(const a of w.actors){
      if(!a.throngEgg||a.dead||a.throngWild!==species||p.tier!==a.tier)continue;
      const {x,y}=a.pos;
      if(x<view.x||y<view.y||x>view.x+view.w||y>view.y+view.h)continue;
      const d=(p.pos.x-x)**2+(p.pos.y-y)**2;
      if(d<nearest){best=a;nearest=d;}
    }
    if(!best)continue;
    const count=best.throngEgg!,cap=w.throngRecruitCap(p,g);
    const held=p.throngRosterHud?.[g.def.id]??w.throngRosterCount(p,g);
    const room=Math.max(0,Math.min(count,cap-held));
    const old=ledger.get(i);
    const since=old&&old.id===best.id&&t>=old.seen&&t-old.seen<1?old.since:t;
    const plate:Clutch={x:bx+i*(slot+gap)+slot/2,y:bottom-19,w:slot,h:38,count,room,
      lines:['Volatile Clutch',count+' inside · room for '+room,held+' / '+cap+' in the brood'],
      open:quiet?1:ease((t-since)/.2),leaving:false};
    out.push(plate);ledger.set(i,{since,seen:t,id:best.id,plate});
  }
  for(const [i,v] of ledger){
    if(v.seen===t)continue;
    const age=t-v.seen;
    if(quiet||age<0||age>=.23||!p.skills[i]?.def.throng)ledger.delete(i);
    else out.push({...v.plate,x:bx+i*(slot+gap)+slot/2,w:slot,y:bottom-19,leaving:true,open:v.plate.open*(1-ease(age/.23))});
  }
  if(ledger.size)eggs.set(s,ledger);else eggs.delete(s);
  return out;
}
