import type { BuffRow } from '../../engine/buffPresentation';
import { MIREILLE_XP_BUFF_MULT, MIREILLE_XP_BUFF_SEC, type World, type Seat } from '../../engine/world';
import { FACTION_COLORS, FALLBACK_FACTION_COLOR } from '../../world/palette';
import { factionShortName } from '../../world/traits';
import { FACTION_HERALDRY } from '../../data/campaignArt';
import { mixHex } from '../../core/math';
import { paintCampaignDevice } from './campaignStandard';
import { drawBuffTile } from './buffIcons';
import { type Brush, pale, pose, sides, sin, pi } from './keeperBrush';
import { ease, panel, thread } from './odysseyBrush';
import { bead, gleam, gold, line, night } from './waymarkBrush';
import type { Plate } from '../mantleView';

export function studyBuff(remaining:number):BuffRow|undefined{
  if(!(remaining>0))return;
  return {kind:'buff',id:'mireille_study',decoration:'book',label:'Traveller’s Rest',duration:MIREILLE_XP_BUFF_SEC,remaining,
    look:{subject:'star',pose:'native',color:'#9be0bb'},
    details:['Mireille’s blessing','+'+Math.round(MIREILLE_XP_BUFF_MULT*100)+'% experience']};
}

// Kept for the pre-glimmer paired review. Live motion belongs to buffFlow.
type TileArgs=Parameters<typeof drawBuffTile>;
const books=new WeakMap<Seat,{last:number;since:number;expiry:number}>();
// Reopen the book when the blessing renews, keeping its place in the
// timed row lit. A real lapse starts a fresh fade-in.
export function studyPlate(seat:Seat,t:number,row:BuffRow,rect:TileArgs[2],quiet:boolean):Plate{
  const old=books.get(seat),remaining=row.remaining!;
  const since=old&&t>=old.last&&t<=old.expiry?old.since:t-(row.duration!-remaining);
  books.set(seat,{since,last:t,expiry:t+remaining});
  return {x:rect.x+rect.w/2,y:rect.y+rect.h/2,w:rect.w,h:rect.h,lines:[row.label],leaving:false,
    open:quiet?1:ease(Math.min(t-since,remaining)/.25)};
}
export function drawBlessing(c:Brush,m:Plate,row:BuffRow,rect:TileArgs[2],skin:TileArgs[5],timers:boolean,scale:number|undefined,t:number,quiet:boolean){
  pose(c,0,0,0,m.open);
  drawBuffTile(c,row,rect,undefined,undefined,skin,timers,scale);
  drawStudyPages(c,m.x,m.y,row,t,quiet);
  c.restore();
}
export function drawStudyPages(c:Brush,x:number,y:number,row:BuffRow,t:number,quiet:boolean){
  const elapsed=row.duration!-row.remaining!;
  const turn=quiet?1:ease(elapsed/.62),glow=sin(turn*pi);
  pose(c,x,y-1);
  // The book opens within the player's timed buff bezel. Leave its
  // expiry bar and optional numeric clock completely clear.
  for(const s of sides){
    pose(c,0,4);c.scale(s*(.38+.62*turn),1);
    panel(c,[0,0,1,-6,8,-8,8,-1,2,1],'#467561',night);
    panel(c,[0,-1,1,-6,7,-7,7,-2,2,0],'#ffe0a1','#835837',.7);
    line(c,2,-4,5,-5,'#875635',.9);line(c,2,-2,5,-3,'#875635',.9);
    c.restore();
  }
  if(glow>.001)thread(c,0,4,-3,-7,7-14*turn,-4,pale,1.7);
  gleam(c,0,-5,1.9+.35*sin(3*t)+glow,'#c5ffe0');
  c.restore();
}

interface Leader {id:string;value:number}
interface Ribbon extends Plate { leader:Leader;change:number;previous?:Leader }
const banners=new WeakMap<World,{leader:Leader;previous?:Leader;since:number;last:number}>();
export function standingView(world:World,x:number,y:number,quiet:boolean):Ribbon|undefined{
  const top=world.clientSeatId==='p0'?world.sim.reputation.entries()[0]:world.netLeadingFavor;
  const t=world.time;
  let v=banners.get(world);
  if(v&&(v.last>t||t-v.last>1)){banners.delete(world);v=undefined;}
  const id=top?.[0]??'',value=top?.[1]??0;
  if(!id&&!v)return;
  if(!v||v.leader.id!==id||v.leader.value!==value){
    v={leader:{id,value},previous:v?.leader,since:t,last:t};
    banners.set(world,v);
  }
  v.last=t;
  const change=quiet?1:ease((t-v.since)/.58);
  if(!id&&change===1){banners.delete(world);return;}
  const swap=!!v.previous?.id&&v.previous.id!==id;
  const open=swap?Math.abs(2*change-1):v.previous?.id?1:change;
  const leader=swap&&change<.5?v.previous!:v.leader;
  if(!leader.id)return;
  return {x:x+26,y:y+3,w:52,h:30,lines:[factionShortName(leader.id),'Favor · '+leader.value],
    leader,change,previous:v.previous,open,leaving:leader.id!==id};
}

export function drawStanding(c:Brush,m:Ribbon,t:number){
  const {id,value}=m.leader,crest=FACTION_HERALDRY[id],color=FACTION_COLORS[id]??FALLBACK_FACTION_COLOR;
  const grow=m.previous?.id===id?Math.sign(value-m.previous.value):0;
  const shadow=mixHex(color,night,.56),edge=mixHex(color,pale,.37);
  pose(c,m.x,m.y-1,0,m.open);c.lineJoin='round';
  for(const s of sides){
    pose(c,s*5,1);c.scale(s*m.open,1);
    const sway=sin(2*t+s);
    panel(c,[0,-8,19,-6+sway,15,0,19,7+sway,0,4],shadow,night);
    line(c,3,-5,15,-4+sway,edge,1.2);
    line(c,4,3,14,4+sway,edge,1);
    c.restore();
  }
  pose(c,0,-12);c.scale(1,.1+.9*m.open);
  panel(c,[-12,1,12,1,11,18,0,26,-11,18],shadow,night,2);
  panel(c,[-10,2,10,2,9,17,0,23,-9,17],color,edge,.95);
  line(c,-14,1,14,1,gold,1.6);
  for(const s of sides)bead(c,s*14,1,1.8,gold);
  pose(c,0,11);c.scale(.86,.86);
  if(crest)paintCampaignDevice(c,crest,color);
  else{
    panel(c,[-7,-6,7,-6,5,3,0,9,-5,3],shadow,pale);
    gleam(c,0,-1,4,pale);
  }
  c.restore();c.restore();
  if(grow&&m.change<1){
    for(const s of sides)gleam(c,s*(10+9*m.change),grow*(8-16*m.change),3*sin(m.change*pi),grow>0?gold:'#ff9860');
  }
  c.restore();
}
