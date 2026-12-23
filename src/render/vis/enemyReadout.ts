/** One target per local aim. Keep identification at HUD resolution and
 * leave attacks, wards, weak points and pack links at world scale. */
import type { InterfaceStyle } from '../../ui/interfaceStyleConfig';
import type { Settings } from '../../meta/settings';
import { VIS_CFG } from './visConfig';
import { targetFrame, targetSkin, type TargetSkin } from './targetFrame';
import { nearestBody, SEG_CFG, segR, segsHittable } from '../../engine/segments';
import {
  actorAnatomyRig,
  anatomyLobeIndexOfSeg,
  anatomyLobeWorldAt,
  isAnatomySeg,
} from '../../engine/combatAnatomy';
import type { Actor } from '../../engine/actor';
import type { EliteAffixSlot } from '../../engine/eliteAffixes';
import { RARITY_DEFS } from '../../engine/rarity';
import { ELITE_AFFIXES } from '../../data/eliteAffixes';
import { MAGIC_PACKS } from '../../data/magicPacks';
import { MONSTERS } from '../../data/monsters';
import { clamp, mixHex, type Vec2 } from '../../core/math';
import { anatomyCueState } from '../../engine/anatomyCues';
import { drawWardBar } from './combatReadabilityLayer';
import { drawWeakPointBar } from './anatomyCueLayer';
import { rankMark } from './fieldRegalia';
import { type Brush, pose, ramp } from './keeperBrush';
import { panel } from './odysseyBrush';
import { line } from './waymarkBrush';

type Aim=Vec2 & { lockId?:number|null };
type Reveal=(a:Actor,pos:Vec2)=>number;
const layout={enter:.125, extended:500, inset:10, gap:12};

export function canIdentify(a:Actor){
  return !a.dead&&!a.downed&&!a.burrow&&!a.summonReform&&!a.ambushArmed&&a.mirrorHeldBy===undefined;
}

/** The small acquisition margin helps find a first target. To switch, touch
 * another body or lock it explicitly. Favour the incumbent in close overlaps. */
export function pickPointedActor(actors:readonly Actor[],aim:Aim|null,all:boolean,
  visible:Reveal,previous?:Actor,heldSegment:number=SEG_CFG.HEAD){
  if(!aim)return;
  const {acquirePad,overlapBias}=VIS_CFG.combatFocus.targetFocus;
  let score=Infinity,winner:Actor|undefined,alpha=0,pos:Vec2=aim,radius=0,seg:number=SEG_CFG.HEAD;
  let held:Actor|undefined;
  for(const a of actors){
    if(!canIdentify(a))continue;
    if(a.team!=='enemy'&&(!all||!a.defId||!MONSTERS[a.defId]))continue;
    const locked=aim.lockId===a.id;
    if(aim.lockId!=null&&!locked)continue;
    if(a===previous&&a.team==='enemy'&&!locked)held=a;
    const coreR=Math.max(1,a.radius);
    const cdx=a.pos.x-aim.x,cdy=a.pos.y-aim.y;
    const dCore=locked?0:Math.sqrt(cdx*cdx+cdy*cdy);
    const rig=actorAnatomyRig(a);
    const body=(!locked&&dCore>coreR&&(rig||a.worm?.hittable))?nearestBody(a,aim):undefined;
    let point=a.pos,r=coreR,d=dCore,bSeg:number=SEG_CFG.HEAD;
    if(body){
      const br=Math.max(1,body.r);
      const bdx=body.pos.x-aim.x,bdy=body.pos.y-aim.y;
      const bd=Math.sqrt(bdx*bdx+bdy*bdy);
      if(bd-br<dCore-coreR){
        point=body.pos;r=br;d=bd;bSeg=body.seg;
      }
    }
    if(!locked&&d>r+acquirePad)continue;
    const cost=locked?-2:d/r-(a===previous&&d<=r?overlapBias:0);
    if(cost>=score)continue;
    const opacity=visible(a,point);
    if(opacity<=.05)continue;
    score=cost;winner=a;alpha=opacity;pos=point;radius=r;seg=bSeg;
    if(locked)break;
  }
  // Resolve the same coil or anatomy lobe against this frame's positions. A moving
  // creature may replace its position object, and cover can change under a still cursor.
  if(held&&score>1&&winner!==held){
    let p:Vec2|undefined;
    let hr=held.radius;
    if(heldSegment===SEG_CFG.HEAD){
      p=held.pos;
    }else if(isAnatomySeg(heldSegment)){
      const hRig=actorAnatomyRig(held);
      const lw=hRig?anatomyLobeWorldAt(held,hRig,anatomyLobeIndexOfSeg(heldSegment)):null;
      if(lw){p=lw.pos;hr=lw.r;}
      else p=held.pos;
    }else if(segsHittable(held)){
      p=held.worm!.segments[heldSegment];
      hr=segR(held,heldSegment);
    }
    if(p){
      const opacity=visible(held,p);
      if(opacity>.05)return {actor:held,alpha:opacity,pos:p,seg:heldSegment,retained:true,radius:hr};
    }
  }
  if(winner)return {actor:winner,alpha,pos,radius,seg,retained:false};
}

type Kind=EliteAffixSlot|'pack';
interface Tag {label:string;color:string;kind:Kind}
export function targetTags(a:Actor){
  const tags:Tag[]=[];
  const pack=a.magicPack&&MAGIC_PACKS[a.magicPack.mechanic];
  if(pack){
    const role=a.magicPackRole;
    // Donors and recipients can both be powered. Their jobs are different.
    const state=role==='donor'?'Donor':role==='bearer'?
      (pack.bearer?.siphonRadius?(a.magicPackPower?pack.activeLabel:pack.inactiveLabel):'Bearer'):
      role==='member'&&pack.bearer&&!pack.bearer.siphonRadius&&pack.bearer.protectedOthers!==false?'Protected':
      pack.rules.length ? (a.magicPackPower>0?pack.activeLabel:pack.inactiveLabel) : '';
    const power=a.magicPackPower>1?' ×'+a.magicPackPower:'';
    tags.push({label:(state||(!a.name.includes(pack.name)?pack.name:'Pack member'))+power,color:pack.color,kind:'pack'});
  }
  for(const id of a.eliteAffixes??[]){
    const def=ELITE_AFFIXES[id];
    if(def)tags.push({label:def.name,color:def.color,kind:def.slot});
  }
  return tags;
}

// Shape is the affix slot. Colour and wording come from the mechanic.
const marks:Record<Kind,number[]>={
  signature:[-4,4,-2,-1,4,-5,2,1],
  defense:[-4,-4,0,-3,4,-4,4,1,0,5,-4,1],
  commander:[-4,5,-4,-5,4,-5,2,-2,4,1,-3,1,-3,5],
  reactive:[1,-5,-4,1,-1,1,-2,5,4,-1,1,-1],
  empowered:[0,-5,1,-2,5,-1,2,1,2,5,0,3,-3,5,-2,1,-5,-1,-1,-2],
  pack:[0,-5,5,0,0,5,-5,0],
};

export function tagsBelow(c:Brush,tags:Tag[],w:number,s:TargetSkin){
  if(!tags.length)return 0;
  c.font='600 12px '+s.reading;
  const widths=tags.map(t=>Math.ceil(c.measureText(t.label).width)+15);
  const sum=(from:number,to:number)=>widths.slice(from,to).reduce((a,b)=>a+b+layout.gap,-layout.gap);
  const usable=w-18;
  // Balance around the centre. Wrap a long roll before squeezing the type.
  let split=tags.length;
  if(sum(0,split)>usable){
    let best=Infinity;
    for(let i=1;i<tags.length;i++){
      const width=Math.max(sum(0,i),sum(i,tags.length));
      if(width<best){best=width;split=i;}
    }
  }
  const row=(start:number,end:number,y:number)=>{
    const length=sum(start,end);
    const width=Math.min(w,length+22),edge=width/2;
    panel(c,[-edge,y-9,edge,y-9,edge-6,y+9,-edge+6,y+9],s.base,s.edge,.9);
    pose(c,0,y);
    c.scale(Math.min(1,usable/length),1);
    let x=-length/2;
    c.textAlign='left';c.textBaseline='middle';
    for(let i=start;i<end;i++){
      const t=tags[i];
      pose(c,x+5,0);
      panel(c,marks[t.kind],s.marks==='outline'?s.base:t.color,mixHex(t.color,'#fff8e4',.5),s.marks==='outline'?1.35:.8);
      c.restore();
      c.fillStyle=s.text;c.fillText(t.label,x+14,.3);
      x+=widths[i]+layout.gap;
    }
    c.restore();
  };
  row(0,split,46);
  if(split<tags.length)row(split,tags.length,64);
  return split<tags.length?2:1;
}

export function lifePercent(life:number){
  return (life>0&&life<1?clamp(Math.round(life*100),1,99):life*100)+'%';
}

/** Shared life treatment, with the boss's original meter bounds. */
export function enemyLife(c:Brush,a:Actor,left:number,y:number,w:number,h:number,life:number,trail=life){
  const warded=a.untargetable;
  c.save();
  c.fillStyle='#080811';c.fillRect(left-1,y-1,w+2,h+2);
  c.fillStyle='#281b27';c.fillRect(left,y,w,h);
  if(trail>life&&!warded){c.fillStyle='#88493e';c.fillRect(left,y,w*trail,h);}
  const fill=c.createLinearGradient(0,y,0,y+h);
  fill.addColorStop(0,warded?'#a6abba':'#ff997c');
  fill.addColorStop(.21,warded?'#7d8192':'#db403a');
  fill.addColorStop(.76,warded?'#4b5060':'#9c1d2a');
  fill.addColorStop(1,warded?'#333645':'#641120');
  c.fillStyle=fill;c.fillRect(left,y,w*life,h);
  if(life>0&&life<1)line(c,left+w*life,y,left+w*life,y+h,'#ffefc5',1);
  drawWeakPointBar(c,anatomyCueState(a).weakpoints,left,y,w,h,life);
  if(warded)drawWardBar(c,left,y,w,h,a.wardCueProfile);
  c.restore();
}

/** Measure in the selected typeface. Prefer the name to the optional
 * species. Two natural lines at most, with no horizontal type scaling. */
export function fitEnemyTitle(c:Brush,title:string,detail:string,width:number){
  const fits=(s:string)=>c.measureText(s).width<=width;
  if(detail&&fits(title+detail))return [title+detail];
  if(fits(title))return [title];
  const first=(s:string,suffix='')=>{
    const chars=Array.from(s);
    let low=0,high=chars.length;
    while(low<high){
      const m=Math.ceil((low+high)/2);
      if(fits(chars.slice(0,m).join('')+suffix))low=m;else high=m-1;
    }
    return chars.slice(0,low).join('');
  };
  const head=first(title);
  let split=head.length;
  // Prefer a word boundary, including a space immediately after the fit.
  let best=Infinity;
  for(let i=head.length;i>0;i--){
    if(!/\s/.test(title[i])||!fits(title.slice(i).trimStart()))continue;
    const imbalance=Math.abs(i-title.length/2);
    if(imbalance<best){split=i;best=imbalance;}
  }
  if(best===Infinity&&!/\s/.test(title[split])&&head.lastIndexOf(' ')>head.length*.65)
    split=head.lastIndexOf(' ');
  if(/[,.;:!?]/.test(title[split]??''))split=head.lastIndexOf(' ')>0?head.lastIndexOf(' '):split;
  const tail=title.slice(split).trimStart();
  return [title.slice(0,split).trimEnd(),fits(tail)?tail:first(tail,'…').trimEnd()+'…'];
}

export function paintEnemyPlate(c:Brush,a:Actor,width:number,trail:number,owner?:string,style?:InterfaceStyle){
  const tags=targetTags(a),s=targetSkin(style);
  const w=Math.floor(Math.min(width,layout.extended)/2)*2;
  if(w<100)return;
  const b=w/2,bar=w-22,left=-bar/2;
  const tier=a.rarity??'normal',rank=RARITY_DEFS[tier]??RARITY_DEFS.normal;
  const life=clamp(a.life/Math.max(1,a.maxLife()),0,1);
  c.textBaseline='middle';
  const rankFont='bold 12px '+s.reading;
  c.font=rankFont;
  const label=rank.label;
  const margin=w<230?24:w<320?46:Math.max(50,Math.ceil(c.measureText(label).width)+35);
  const species=MONSTERS[a.defId??'']?.name;
  const title=label&&a.name.startsWith(label+' ')?a.name.slice(label.length+1):a.name;
  const detail=species&&title!==species&&!a.magicPack&&!a.nemesis?'  ·  '+species:'';
  let heading='bold '+(w<320?13:14)+'px '+s.heading;
  c.font=heading;
  let lines=fitEnemyTitle(c,title,detail,w-2*margin);
  const offset=w>=230&&w<320&&lines.length>1?-10:0;
  if(lines[1]?.endsWith('…')){
    heading='bold 12px '+s.heading;
    c.font=heading;
    lines=fitEnemyTitle(c,title,'',w-2*margin-2*offset);
  }
  const extra=(lines.length-1)*16,mid=11+extra/2;
  targetFrame(c,s,b,owner,extra);
  if(rank.ring&&tier!=='normal')rankMark(c,tier,-b+17,mid,1.13);
  c.font=rankFont;
  c.fillStyle=rank.ring?mixHex(rank.ring,'#ffffff',.25):s.light;
  c.textAlign='left';
  if(label&&w>=320)c.fillText(label,-b+28,mid);
  c.textAlign='right';c.fillStyle=s.title;
  if(w>=230)c.fillText(lifePercent(life),b-13,mid);
  c.font=heading;c.textAlign='center';
  lines.forEach((line,i)=>c.fillText(line,offset,11+i*16));
  c.save();c.translate(0,extra);
  enemyLife(c,a,left,20,bar,12,life,trail);
  tagsBelow(c,tags,w,s);
  c.restore();
}

/** One seat's live selection. Empty ground keeps the readout and outline
 * together without moving the actual aim or consuming the free-aim cursor. */
export class TargetReadout {
  private focus?:ReturnType<typeof pickPointedActor>;
  private owner?:Actor;
  private since=0;
  private last=0;
  private lastPointed=0;
  private alpha=0;
  private trail=0;
  private scope?:object;
  get target(){return this.focus?.actor;}
  get point(){return this.focus?.pos;}
  get active(){return !!this.focus;}
  get pointed(){return !!this.focus&&!this.focus.retained;}
  belongsTo(hero:Actor){return this.owner===hero;}

  clear(){this.focus=undefined;}

  track({zone,groundCacheToken,time,actors,awakeActorPool}:{
    zone:object;groundCacheToken?:object;time:number;actors:readonly Actor[];awakeActorPool?:()=>readonly Actor[];
  },owner:Actor,aim:Aim|null,
    visible:Reveal,{all=false,quiet=false,mode='brief'}:{all?:boolean;quiet?:boolean;mode?:Settings['targetFocus']}={}){
    const scopeToken=groundCacheToken??zone;
    const pool=awakeActorPool?awakeActorPool():actors;
    if(this.scope!==scopeToken||this.owner!==owner||time<this.last)this.clear();
    this.scope=scopeToken;
    this.owner=owner;
    const hit=owner.dead||owner.downed?undefined:pickPointedActor(pool,aim,all,visible,this.target,this.focus?.seg);
    if(!hit||hit.actor.team!=='enemy'){
      this.clear();
      return hit; // Non-hostile inspection is hover-only.
    }
    if(!hit.retained)this.lastPointed=time;
    else if(aim&&mode==='brief'){
      const {breakGap,holdSec,fadeSec}=VIS_CFG.combatFocus.targetFocus;
      const elapsed=time-this.lastPointed;
      const gap=Math.hypot(aim.x-hit.pos.x,aim.y-hit.pos.y)-hit.radius;
      if(gap>breakGap||elapsed>=holdSec+(quiet?0:fadeSec)){
        this.clear();
        return;
      }
      // Use the same fade for the outline and plate. Retained frames never
      // renew the clock, even when the simulation renders twice per tick.
      if(elapsed>holdSec)hit.alpha*=1-ramp(elapsed,holdSec,holdSec+fadeSec);
    }
    const a=hit.actor,life=clamp(a.life/Math.max(1,a.maxLife()),0,1);
    if(this.target!==a){
      this.since=this.target?time-layout.enter:time;
      this.trail=life;
    }else this.trail=quiet?life:Math.max(life,this.trail-(time-this.last)*.76);
    this.alpha=hit.alpha*(quiet?1:.55+.45*ramp(time-this.since,0,layout.enter));
    this.focus=hit;
    this.last=time;
    return hit;
  }
  paint(c:Brush,x:number,y:number,width:number,boss?:Actor,owner?:string,style?:InterfaceStyle){
    const a=this.target;
    if(!a||a===boss||this.alpha<=0)return;
    pose(c,x,y-3*(1-this.alpha),0,this.alpha);
    paintEnemyPlate(c,a,width-layout.inset*2,this.trail,owner,style);
    c.restore();
  }
}
