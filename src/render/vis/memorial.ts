import type { World } from '../../engine/world';
import { CLASSES } from '../../data/classes';
import { transitRing } from '../../data/transit';
import { ARTWORK_CATALOGUES, artworkUrl } from '../../ui/artworkCatalogues';
import { abilityArtworkImage } from '../abilityArtworkCache';
import { VIS_CFG } from './visConfig';
import { portraitSubjectOf, portraitTile } from './portrait';
import { type Brush, arc, brass, pale, pi, pose, sides, sin, tau } from './keeperBrush';
import { ease, oval, panel, thread } from './odysseyBrush';
import { gold, line, night, gleam } from './waymarkBrush';
import { mixHex } from '../../core/math';

type Remains=World['playerCorpses'][number];
const cfg=VIS_CFG.memorial;
const classes=new Map(CLASSES.map(c=>[c.id,c]));

// The gallery paintings share a high, right-of-centre composition.
// Exceptions record a focal point in the decoded square, in fractions.
const focal:Record<string,readonly [number,number,number]>={
  hivecaller:[.54,.28,.55], warrior:[.74,.31,.51], rogue:[.77,.30,.48],
  warlord:[.76,.32,.47], breaker:[.73,.31,.55], brawler:[.73,.30,.53], wallwright:[.72,.27,.44],
  berserker:[.53,.40,.77], guardian:[.69,.31,.60], juggernaut:[.71,.31,.57],
  cleric:[.68,.25,.53], tamer:[.65,.23,.46], vanguard:[.75,.28,.47],
  sentinel:[.67,.39,.72], trapper:[.65,.27,.54], ascetic:[.65,.24,.47],
  matador:[.61,.28,.56], falconer:[.50,.31,.60], runeweaver:[.63,.26,.50],
  spellblade:[.82,.28,.36], cryomancer:[.81,.23,.38],
};
export function memorialArt(id:string){
  const source=ARTWORK_CATALOGUES.class?.[id]?.src;
  return source&&artworkUrl(source);
}
function glass(c:Brush,id:string,image:HTMLCanvasElement,r:number){
  const [cx,cy,side]=focal[id]??[.74,.26,.52];
  const d=image.width*side;
  const crop=(f:number)=>Math.min(image.width-d,Math.max(0,image.width*f-d*.5));
  c.save();c.beginPath();c.arc(0,0,r,0,tau);c.clip();
  c.drawImage(image,crop(cx),crop(cy),d,d,-r,-r,2*r,2*r);
  c.globalCompositeOperation='screen';
  c.globalAlpha*=.30;
  c.drawImage(image,crop(cx),crop(cy),d,d,-r,-r,2*r,2*r);
  c.restore();
}
interface Wake {at:number; seen:number; peak:number; shut?:number; spent?:number; waiting?:boolean; painted?:number}
const candles=new WeakMap<Remains,Wake>();

/** Only opening follows the real reclaim clock. The recoil is visual and
 * never retains a fraction of the dwell on the next attempt. */
export function memorialState(m:Remains,t:number,quiet:boolean,progress:number){
  const u=Math.max(0,Math.min(1,progress));
  let h=candles.get(m);
  if(!h||quiet||t<h.at||t-h.at>1){
    h={at:t,seen:t,peak:u,spent:m.reclaimed?t-cfg.release:undefined};
    candles.set(m,h);
  }
  h.at=t;
  if(m.reclaimed)h.spent??=t;
  else if(u>0){h.peak=u;h.shut=undefined;}
  else h.shut??=t;
  const open=m.reclaimed?1:h.shut===undefined?ease(u):ease(h.peak)*(1-ease((t-h.shut)/cfg.close));
  const release=!m.reclaimed?0:quiet?1:ease((t-h.spent!)/cfg.release);
  return {open,release,enter:quiet?1:.55+.45*ease((t-h.seen)/cfg.enter)};
}

export function memorialName(m:Remains){
  const name=classes.get(m.who.classId)?.name??m.who.classId;
  const given=m.who.charName;
  return (given&&given!==name?given+' · ':'Fallen ')+name+' · Lv '+m.who.level;
}

export interface MemorialLabel {
  c:Remains; roof:number; width:number; text:string; inspect:boolean; alpha:number;
}

/** A ring holds at most three records. Reserve the glass and candles
 * before stacking nearby inscriptions, even for coincident old drops. */
export function memorialLabels(rows:MemorialLabel[]){
  const placed:(MemorialLabel&{y:number})[]=[];
  for(const row of rows.sort((a,b)=>b.c.pos.y-a.c.pos.y||a.c.recordIndex-b.c.recordIndex)){
    const x=row.c.pos.x;
    let y=row.roof;
    for(;;){
      const above=rows.find(o=>Math.abs(o.c.pos.x-x)<row.width/2+23&&y>o.roof&&y<o.c.pos.y+22);
      if(above){y=above.roof;continue;}
      const label=placed.find(o=>Math.abs(y-o.y)<15&&Math.abs(x-o.c.pos.x)<(row.width+o.width)/2+6);
      if(!label)break;
      y=label.y-15;
    }
    placed.push({...row,y});
  }
  return placed;
}

function skull(c:Brush){
  oval(c,0,-1,4.4,3.8,'#eee0c0');arc(c,0,-1,4.4,3.8,0,tau,night,1);
  panel(c,[-2.6,0,2.6,0,2,4,-2,4],'#eee0c0',night,.65);
  for(const s of sides)oval(c,s*1.7,-.8,1.15,1.3,night);
  line(c,0,1.6,0,3.8,'#594950',.8);
}

/** A weathered headstone, hinged reliquary leaves and two votives. On
 * recovery clear the foreground for the existing open pack and real loot. */
export function drawMemorial(c:Brush,m:Remains,time:number,quiet:boolean,progress:number){
  const {open:u,release:q,enter}=memorialState(m,time,quiet,progress);
  const cls=classes.get(m.who.classId),t=quiet?0:time;
  const color=cls?.color??'#98a1bb',lit=mixHex(color,pale,.47);
  pose(c,m.pos.x,m.pos.y,0,enter);
  c.lineJoin='round';c.lineCap='round';
  oval(c,0,6,22,7,'rgba(12,9,18,.55)');
  const stone='#504855',cut='#92838a';
  // The plinth stays behind when the light goes out.
  panel(c,[-19,6,-15,-1,13,-3,19,2,17,8,4,10,-13,9],stone,night,1.7);
  line(c,-15,1,12,-1,cut,2);
  if(q===1){c.restore();return {alpha:0,roof:m.pos.y};}
  pose(c,0,0,0,1-q);
  panel(c,[-14,3,-15,-22,-11,-29,0,-34,11,-29,15,-22,14,3],stone,night,2);
  panel(c,[-12,1,-12,-22,-9,-27,0,-31,10,-26,12,-21,11,2],night,cut,1.5);
  for(const s of sides){
    pose(c,12*s,-6,s*u*.67);c.scale(s,1);
    panel(c,[-2,5,-2,-17,0,-21,3,-17,4,3],mixHex(color,night,.65),brass,1);
    line(c,1,-16,1,-3,lit,1.2);
    c.restore();
  }
  const y=-17-u*13-q*18;
  pose(c,0,y);
  const size=11+u*4;
  oval(c,0,0,size,size,night);arc(c,0,0,size,size,0,tau,lit,1.3);
  const art=abilityArtworkImage(memorialArt(m.who.classId));
  // Blend from the class model only if the painting wasn't ready on entry.
  const wake=candles.get(m)!;
  if(!art){wake.waiting=true;wake.painted=undefined;}
  if(art&&wake.waiting)wake.painted??=time;
  const blend=!art?0:quiet||wake.painted===undefined?1:ease((time-wake.painted)/cfg.enter);
  if(blend<1&&cls?.look){
    const tile=portraitTile(portraitSubjectOf({shape:'circle',radius:VIS_CFG.portrait.seats.classRadius,
      color,look:cls.look}),{size:48});
    c.drawImage(tile,-size,-size,size*2,size*2);
  }else if(!art)skull(c);
  if(art){
    pose(c,0,0,0,blend);glass(c,m.who.classId,art,size-.3);c.restore();
  }
  const v=m.reclaimed?1:progress;
  const orbit=size+2.3;
  arc(c,0,0,orbit,orbit,0,tau,night,2.7);
  arc(c,0,0,orbit,orbit,0,tau,brass,.85);
  if(v>0){
    const ring=transitRing('corpse_reclaim'),end=v*tau-pi*.5;
    arc(c,0,0,orbit,orbit,-pi*.5,end,ring.color??gold,(ring.width??3)*.78);
    gleam(c,Math.cos(end)*orbit,sin(end)*orbit,2.2,pale);
  }
  c.restore();
  for(const s of sides){
    const x=s*16,flame=5+u*6+sin(t*7+s);
    panel(c,[x-2.3,5,x-2,-3,x+2,-3,x+2.3,5],'#dbc49f',night,1);
    oval(c,x,-5,4,6,'rgba(255,166,52,.19)');
    panel(c,[x-2,-5,x+sin(5*t+s),-5-flame,x+2,-5,x,-3],gold,'#ad5925',.7);
    oval(c,x,-5,1.2,2,pale);
    if(u>.005){
      const k=quiet?.56:(t*1.26+(s+1)*.25)%1;
      thread(c,x,-7,s*(24+u*4),y+7,s*size,y,lit,.85*u);
      pose(c,s*(16+sin(k*pi)*6),-7+(y+7)*k,0,u*sin(pi*k));
      gleam(c,0,0,2.3,pale);c.restore();
    }
  }
  pose(c,0,1);skull(c);c.restore();
  c.restore();c.restore();
  return {alpha:enter*(1-q),roof:m.pos.y-Math.max(40,7+size-y)};
}
