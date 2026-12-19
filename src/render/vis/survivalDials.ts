import type { Seat, World } from '../../engine/world';
import { SURVIVAL_DISTRESS_TAIL, visibleSurvivalMeter, type SurvivalResourceDef } from '../../world/regions';
import { VITAL_DIAL } from './vitalMaterials';
import { VIS_CFG } from './visConfig';
import { arc, type Brush, pale, pi, pose, sides, sin } from './keeperBrush';
import { panel, oval, ease, thread } from './odysseyBrush';
import { bead, gleam, gold, line, night, red } from './waymarkBrush';
import { mixHex } from '../../core/math';

type Motif='breath'|'lamp'|'spirit'|'sun'|'pulse';
const motifs:Record<string,Motif>={breath:'breath',light:'lamp',soul:'spirit',scorch:'sun'};
interface Reading {
  def:SurvivalResourceDef; fraction:number; motif:Motif; value:number;
}
interface Track extends Reading {
  since:number; gone?:number; from:number; target:number; moved:number;
}
export interface SurvivalDial extends Reading {
  rect:{x:number;y:number;w:number;h:number};
  alpha:number; leaving:boolean; lines:string[];
}
const histories=new WeakMap<Seat,{body:Seat['actor'];last:number;rows:Map<string,Track>}>();
const settings=VIS_CFG.survivalDials;
const position=(q:Track,t:number)=>q.from+(q.target-q.from)*ease((t-q.moved)/settings.shift);

/** Above this seat's mana orb. A suspended resource vanishes immediately,
 * a recovered one settles and fades. The value is always the live reading. */
export function survivalDials(world:World,seat:Seat,defs:SurvivalResourceDef[],cx:number,orbY:number,r:number,quiet:boolean){
  const a=seat.actor,t=world.time;
  let h=histories.get(seat);
  if(h&&(h.body!==a||t<h.last||t-h.last>1||quiet)){histories.delete(seat);h=undefined;}
  if(!h&&!a.survival?.size)return [];
  if(!h){
    h={body:a,last:t,rows:new Map()};
    if(!quiet)histories.set(seat,h);
  }
  h.last=t;
  let i=0;
  for(const def of defs){
    const cur=visibleSurvivalMeter(world,a,def),id=def.id;
    let q=h.rows.get(id);
    if(cur===undefined){
      if(!q)continue;
      q.gone??=t;
      if(quiet||!world.survivalRowVisible(id)||t-q.gone>=settings.retire)h.rows.delete(id);
      else q.fraction=def.polarity==='fill'?0:1;
      continue;
    }
    if(!q){
      q={def,motif:motifs[id]??'pulse',value:cur,fraction:0,since:t,target:i,from:i,moved:t};
      h.rows.set(id,q);
    }
    if(q.target!==i){q.from=position(q,t);q.target=i;q.moved=t;}
    if(q.gone!==undefined){
      q.since=t-settings.enter*(1-ease((t-q.gone)/settings.retire));q.gone=undefined;
    }
    q.value=cur;q.fraction=Math.min(1,Math.max(0,cur/def.max));i++;
  }
  const out:SurvivalDial[]=[];
  if(!h.rows.size){histories.delete(seat);return out;}
  const bottom=orbY-r-VITAL_DIAL.clearance-settings.clearance;
  const pitch=Math.min(settings.pitch,Math.max(1,(bottom+settings.pitch/2)/h.rows.size));
  const width=Math.min(settings.width,r*2),height=Math.min(settings.height,pitch);
  for(const q of h.rows.values()){
    const leaving=q.gone!==undefined,fill=q.def.polarity==='fill';
    const alpha=quiet?1:ease((t-q.since)/settings.enter)*(leaving?1-ease((t-q.gone!)/settings.retire):1);
    const y=bottom-pitch*position(q,t);
    const rect={x:cx-width/2,y:y-height/2,w:width,h:height};
    const lines=[q.def.label+' · '+(+q.value.toFixed(2))+' / '+q.def.max];
    const price=q.def.readout?.(q.value);
    if(price)lines.push(price);
    for(const band of q.def.bands??[])if(!band.stacksPerUnit&&q.value>=band.from)lines.push(band.status==='heatstroke'?'Heatstroke · slowed':band.status);
    if(!fill&&q.value<=0&&a.lastGaspAt?.[q.def.id]!==undefined&&t-a.lastGaspAt[q.def.id]<SURVIVAL_DISTRESS_TAIL)lines.push('Losing life');
    out.push({...q,rect,leaving,alpha,lines});
  }
  return out;
}

function lungs(c:Brush,f:number,t:number,dye:string){
  const air=.82+f*.14+.06*sin(4*t);
  line(c,0,-9,0,-3,pale,2);
  for(const s of sides){
    pose(c,0,0);c.scale(s*air,air);
    c.beginPath();c.moveTo(2,-4);c.bezierCurveTo(4,-10,10,-4,10,5);
    c.quadraticCurveTo(10,11,2,6);c.closePath();c.fillStyle='#244665';c.fill();c.strokeStyle='#a4e9ff';c.lineWidth=1.3;c.stroke();
    c.save();c.clip();c.fillStyle=dye;c.fillRect(0,9-16*f,12,18);c.restore();
    thread(c,0,-4,5,-2,6,4,pale,1.45);line(c,4,0,7,-1,pale,1);c.restore();
  }
  for(let j=0;j<2;j++){
    const u=(t*.74+j*.5)%1;
    pose(c,4+u*5,-6-u*5,0,1-u);
    arc(c,0,0,1.5,1.5,0,pi*2,pale,1);c.restore();
  }
}
function lantern(c:Brush,f:number,t:number){
  arc(c,0,-8,3,3,0,pi*2,gold,1.4);
  panel(c,[-7,-5,0,-9,7,-5,5,8,-5,8],'#533326',gold,1.3);
  panel(c,[-5,-3,5,-3,4,6,-4,6],'#362434','#cf8f49');
  if(f>0){
    const fire=3+7*f+.7*sin(t*8);
    panel(c,[-3,4,1.4*sin(t*6),5-fire,3,4,0,6],'#fff4a4','#ffab3c',1);
    gleam(c,0,2,1.3+f,pale);
  }else thread(c,0,4,4,0,-1,-3,'#a89fae',1.4);
  line(c,-7,8,7,8,gold,1.5);line(c,-8,-5,8,-5,gold,1.6);
}
function spirit(c:Brush,f:number,t:number){
  const pull=(1-f)*4;
  thread(c,-8,7,2,11,9,2,'#738dc2',2);
  pose(c,0,1-pull+sin(3*t));
  c.beginPath();c.moveTo(-6,4);
  c.bezierCurveTo(-7,-9,4,-11,6,-4);
  c.quadraticCurveTo(8,2,1,3);c.quadraticCurveTo(-1,4,3+sin(t*4)*2,7);
  c.quadraticCurveTo(-4,9,-6,4);c.fillStyle='#b2faef';c.fill();c.strokeStyle='#588ba9';c.lineWidth=1;c.stroke();
  for(const s of sides)oval(c,s*2,-2,1,1.7,'#183048');
  c.restore();thread(c,-10,1,0,9-pull,11,0,'#83d0ec',1.2);
}
function sun(c:Brush,f:number,t:number,n:number){
  const heat=mixHex('#ffda60','#ff6026',f);
  for(let j=0;j<n;j++){
    pose(c,0,0,j*pi*2/n);
    const hot=j<Math.floor(n*f+1e-6),len=hot?10.5+sin(t*6+j)*.9:8;
    panel(c,[-1.6,-5,0,-len,1.6,-5],hot?heat:'#693429',hot?'#ffb34b':'#a45e3c',.8);
    c.restore();
  }
  oval(c,0,0,5,5,heat);oval(c,-1,-1,3.3,3.3,'#fff7ac');
  if(f>=1)for(const s of sides)thread(c,s*8,6,s*12,2,s*9,-4+sin(t*5),'#ff7841',1.6);
}

/** Keep a precise horizontal boundary even while the engraving moves.
 * Only drain rows wear the last-reserve warning. Fill rows show bands. */
export function drawSurvivalDial(ctx:Brush,m:SurvivalDial,t:number){
  const {rect,alpha,def,fraction:f,motif}=m;
  const fill=def.polarity==='fill',hot=!fill&&f<settings.low;
  const color=def.color,shade=mixHex(color,night,.75),hi=mixHex(color,pale,.65);
  const warning=hot?mixHex(red,pale,.12+.1*sin(t*8)):color;
  pose(ctx,rect.x+rect.w/2,rect.y+rect.h/2+(1-alpha)*3,0,alpha);
  ctx.scale(rect.w/settings.width,rect.h/settings.height);
  ctx.lineJoin='round';ctx.lineCap='round';
  const x=-19,end=42,w=end-x,rim=hot?warning:mixHex(color,night,.36);
  panel(ctx,[x-4,-6,end-3,-6,end+1,0,end-3,6,x-4,6],night,night,3);
  panel(ctx,[x-4,-6,end-3,-6,end+1,0,end-3,6,x-4,6],shade,rim,1.3);
  const n=Math.min(16,Math.max(1,Math.round(def.max)));
  const len=w-4;
  ctx.fillStyle=night;ctx.fillRect(x,-3.6,len,7.2);
  if(motif==='sun'){
    for(let j=0;j<n;j++){
      const start=x+len*j/n,bw=len/n-1.05,amount=Math.max(0,Math.min(1,f*n-j));
      ctx.fillStyle='#522b26';ctx.fillRect(start,-3.5,bw,7);
      ctx.fillStyle=mixHex('#ffda64','#ff592b',(j+.5)/n);ctx.fillRect(start,-3.5,bw*amount,7);
      if(amount>0)line(ctx,start,-2.5,start+bw*amount,-2.5,pale,.7);
    }
  }else{
    ctx.save();ctx.beginPath();ctx.rect(x,-4,len*f,8);ctx.clip();
    ctx.fillStyle=warning;ctx.fillRect(x,-3.4,len,6.8);
    if(motif==='spirit'){
      for(const side of sides){
        ctx.beginPath();
        for(let j=0;j<=len;j+=1)ctx.lineTo(x+j,side*2.5*sin(j*.3+t*3));
        ctx.strokeStyle=side===1?'#305b85':pale;ctx.lineWidth=1.35;ctx.stroke();
      }
    }else if(motif==='breath'){
      for(let j=0;j<5;j++)arc(ctx,x+6+j*11,1.4*sin(2*t+j),1.7,1.7,0,pi*2,'#ecfcff',.9);
    }else if(motif==='lamp'){
      for(let j=1;j<6;j++)line(ctx,x+len*j/6,-4,x+len*j/6-2,4,shade,1.6);
    }
    line(ctx,x,-2.8,x+len,-2.8,pale,.95);ctx.restore();
    if(f>0)line(ctx,x+len*f,-3.8,x+len*f,3.8,pale,1.4);
    panel(ctx,[x+len*settings.low-2,-6,x+len*settings.low+2,-6,x+len*settings.low,-3],hot?pale:gold,night,.6);
  }
  pose(ctx,-32,0);
  oval(ctx,0,0,12,12,night);
  arc(ctx,0,0,11,11,-1.1,pi*1.6,rim,1.4);
  if(motif==='breath')lungs(ctx,f,t,color);
  else if(motif==='lamp')lantern(ctx,f,t);
  else if(motif==='spirit')spirit(ctx,f,t);
  else if(motif==='sun')sun(ctx,f,t,n);
  else bead(ctx,0,0,4+3*f,hi);
  ctx.restore();ctx.restore();
}
