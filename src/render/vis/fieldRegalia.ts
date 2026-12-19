/** Rank is read by shape and colour. Keep the silhouette open on top:
 * cast timers, affix tells and wounded life all live there. */
import { type EnemyRankStyle, DEFAULT_ENEMY_RANK } from '../../meta/enemyDisplay';
import type { Actor } from '../../engine/actor';
import { type MonsterRarity, RARITY_DEFS } from '../../engine/rarity';
import { FIELD_REGALIA, plainRegalia, type RegaliaStyle, type Wing, type Jewel } from '../../data/fieldRegalia';
import { MAGIC_PACKS } from '../../data/magicPacks';
import { baked } from './sprites';
import { mixHex } from '../../core/math';
import { type Brush, pose, pi, sides, sin, cos, ramp, arc } from './keeperBrush';
import { oval, thread, panel } from './odysseyBrush';
import { gleam, line, bead } from './waymarkBrush';

const ink='#251823',glint='#fff4ca',gold='#ffd77b';
export function regaliaFor(faction?:string):RegaliaStyle{
  return faction && Object.hasOwn(FIELD_REGALIA,faction) ? FIELD_REGALIA[faction] : plainRegalia;
}

// Half of a fitted collar, drawn on the right and reflected. The roots
// join the same curved rail so artists can mix inlays and cuts freely.
function wing(c:Brush,cut:Wing,rim:string,metal:string){
  const body=mixHex(rim,ink,.46);
  const plate=(p:number[])=>panel(c,p,body,ink,1.15);
  const edge=(p:number[])=>panel(c,p,rim,metal,.65);
  switch(cut){
    case 'plume':
      for(let j=0;j<3;j++){
        pose(c,j*1.5,j*2,j*.26);
        plate([-4,5,0,-3,6,-9+j,5,-3,2,2]);
        line(c,-3,4,4,-5+j,metal,1.2);c.restore();
      }break;
    case 'claw':
      plate([-6,5,-1,-2,3,-8,4,-1,8,-3,6,3,2,7,-3,8]);
      edge([-3,4,2,-5,1,1]);edge([0,5,6,0,3,5]);break;
    case 'shard':
      for(const j of [1,0]){
        pose(c,3*j,3*j,j*.72);
        plate([-4,4,-3,-4,2,-10,4,-3,2,3,-1,6]);
        edge([0,3,-2,-4,2,-9]);line(c,1,1,3,-3,metal,.8);c.restore();
      }break;
    case 'bone':
      line(c,-4,6,3,-6,ink,6);line(c,-4,6,3,-6,metal,3.6);
      for(const s of sides){oval(c,3+1.6*s,-6+s,2.5,2.5,ink);oval(c,3+1.6*s,-6+s,1.6,1.6,metal);}
      line(c,-2,2,1,4,rim,2.5);break;
    case 'horn':
      c.beginPath();c.moveTo(-6,5);c.quadraticCurveTo(4,1,0,-10);
      c.bezierCurveTo(7,-8,8,5,-3,8);c.closePath();
      c.fillStyle=body;c.fill();c.strokeStyle=ink;c.lineWidth=1.5;c.stroke();
      thread(c,-4,5,5,1,2,-7,metal,1.8);line(c,0,4,4,5,rim,2);break;
    case 'frond':
      for(let j=0;j<2;j++){
        pose(c,j*1.7,j*3,.74*j);
        c.beginPath();c.moveTo(-4,4);c.quadraticCurveTo(-6,-4,4,-9);
        c.quadraticCurveTo(6,1,-4,4);c.fillStyle=body;c.fill();
        c.strokeStyle=rim;c.lineWidth=1.2;c.stroke();
        thread(c,-4,5,1,0,3,-6,metal,1);c.restore();
      }break;
    case 'coil':
      thread(c,-6,7,5,6,5,-3,ink,6);thread(c,-6,7,5,6,5,-3,rim,3);
      arc(c,1,-3,4,4,pi*.72,pi*2,ink,5);
      arc(c,1,-3,4,4,pi*.72,pi*2,metal,2.3);
      bead(c,1,-3,1.45,rim);break;
    case 'antler':
      for(const [col,w] of [[ink,5],[metal,2.6]] as const){
        thread(c,-4,6,4,1,3,-9,col,w);
        line(c,2,-2,-2,-6,col,w*.84);line(c,1,1,7,-3,col,w*.82);
      }
      line(c,-3,3,0,6,rim,2);break;
    case 'fin':
      plate([-5,6,1,-10,4,-5,8,-4,6,1,7,5,1,6]);
      for(let j=0;j<3;j++)line(c,-4+j,5,[1,6,6][j],-7+5*j,j===1?rim:metal,1.3);
      break;
    case 'fire':
      plate([-5,5,-3,-4,-1,-1,3,-11,5,0,8,-2,5,5,0,7]);
      edge([-3,4,0,1,2,-6,3,1,1,5]);break;
    case 'thorn':
      plate([-5,5,1,-11,2,-2,8,-5,4,2,7,4,-2,7]);
      edge([-3,5,0,-4,1,1,5,-2,1,4]);break;
    case 'iron':
      plate([-5,6,-2,-5,4,-7,6,1,1,7]);
      edge([-4,4,-1,-4,3,-5,3,0]);bead(c,2,2,1.4,metal);break;
  }
}

function inlay(c:Brush,cut:Jewel,accent:string){
  oval(c,0,0,5.1,4.9,ink);
  switch(cut){
    case 'eye':
      panel(c,[-5,0,0,-3.5,5,0,0,3.5],accent,ink,.65);
      oval(c,0,0,1.4,2.8,ink);oval(c,-1,-1,.8,.8,glint);break;
    case 'moon':
      oval(c,0,0,3.9,3.9,accent);oval(c,1.6,-1.3,3.3,3.3,ink);break;
    case 'sun':
      for(let i=0;i<8;i++)line(c,0,0,4.5*cos(pi*i/4),4.5*sin(pi*i/4),accent,1.1);
      bead(c,0,0,3,accent);break;
    case 'skull':
      oval(c,0,-1,3.9,3.4,accent);line(c,-1.8,2,1.8,2,accent,3.2);
      for(const s of sides)oval(c,1.55*s,-.6,1.1,1.45,ink);break;
    case 'drop':
      panel(c,[-3,1,0,-5,3,1,2,3,0,4,-2,3],accent,ink,.5);
      line(c,-1,0,-.7,2,glint,1);break;
    case 'fang':
      for(const s of sides)panel(c,[s*.5,-3,s*4.6,-3,s*1.4,4],accent,ink,.5);break;
    case 'flower':
      for(let j=0;j<5;j++){
        pose(c,0,0,j*pi*.4);oval(c,0,-2.6,1.35,2,accent);c.restore();
      }bead(c,0,0,1.5,gold);break;
    case 'scale':
      for(let j=0;j<3;j++){
        pose(c,(j-1)*2.3,j===1?1:-1.7);
        panel(c,[-2,-1,2,-1,0,3],accent,ink,.7);c.restore();
      }break;
    case 'gear':
      for(let i=0;i<6;i++){pose(c,0,0,i*pi/3);line(c,0,-2,0,-4,accent,1.9);c.restore();}
      arc(c,0,0,2.5,2.5,0,2*pi,accent,1.8);break;
    case 'blade':
      panel(c,[-1,-2,0,-5,1,-2,1,4,-1,4],accent,ink,.5);
      line(c,-3,1,3,1,accent,1.7);break;
    case 'leaf':
      oval(c,0,0,2.6,4.5,accent,.69);line(c,-3,3,1,-1,ink,1);break;
    case 'ember':
      panel(c,[-3,2,-3,-2,-1,0,1,-5,3,1,1,4,-1,4],accent,ink,.6);
      gleam(c,0,1,1.4,glint);break;
    case 'star':gleam(c,0,0,3.8,accent);break;
  }
}

// These are badges of pack membership, never a replacement for a live
// bearer, tether, ward, power pip or attack preview.
function clasp(a:Actor):Jewel{
  const recipe=a.magicPack && MAGIC_PACKS[a.magicPack.mechanic];
  const b=recipe?.bearer;
  if(b?.safeAuraRadius)return 'sun';
  if(b?.siphonRadius)return 'drop';
  if(b?.rotateEvery)return 'gear';
  if(b?.onLoss==='next')return 'blade';
  if(b)return 'star';
  if(recipe?.strideTell)return 'leaf';
  if(recipe?.beam)return 'ember';
  if(recipe?.rules.some(r=>r.fallen))return 'fang';
  if(recipe?.rules.some(r=>r.nearby))return 'scale';
  return 'star';
}

type Tier=Exclude<MonsterRarity,'normal'>;
function enamel(c:Brush,tier:Tier,r:number,rim:string,style:RegaliaStyle){
  const {wing:cut,jewel,enamel:accent}=style;
  c.save();c.lineCap='round';c.lineJoin='round';
  const metal=mixHex(glint,accent,.45),shade=mixHex(rim,ink,.57);
  const u=Math.min(1.35,Math.max(.72,(r+4)/20));
  const crowned=tier==='crowned',magic=tier==='magic';
  // Leave the centre of the body untouched. Scale the rails with the body
  // but cap the ornament so a giant does not carry a giant HUD marker.
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    const y=r*.73;
    thread(c,0,r,r,r,r,0,ink,magic?3.5:5.6);
    thread(c,0,r,r,r,r,0,rim,magic?1.9:3.1);
    if(!magic)thread(c,1,r+1.4,r+1.3,r+1,r+1,0,metal,1);
    pose(c,r,0);c.scale(u,u);
    if(crowned){
      wing(c,cut,rim,metal);
    }else if(tier==='champion'){
      panel(c,[-3,6,-3,-4,3,-11,3,-3,7,-6,5,1,1,6],rim,ink);
      line(c,-1,3,1,-6,glint,1.4);line(c,1,3,5,-2,shade,1.3);
    }else if(tier==='rare'){
      panel(c,[-2,5,-3,-1,3,-7,3,1],rim,ink);
      line(c,-1,1,2,-4,glint,1.1);
    }else{
      panel(c,[-3,0,0,-5,3,0,0,5],rim,ink);bead(c,0,0,1.3,metal);
    }
    c.restore();
    if(!magic){
      pose(c,r*.74,y,.76);
      panel(c,[-3,0,0,-2.6,3,0,0,2.4],rim,ink,.85);c.restore();
    }
    c.restore();
  }
  pose(c,0,r);c.scale(u,u);
  if(crowned){
    // Keep daylight between the three tips. The field device is set
    // into the band, low enough to leave all three points readable.
    c.translate(0,1);
    panel(c,[-11,-9,-5,-3,0,-12,5,-3,11,-9,9,5,0,7,-9,5],gold,ink,1.7);
    panel(c,[-9,-5,-4,0,0,-9,4,0,9,-5,8,4,0,6,-8,4],rim,shade,.8);
    line(c,-8,4,8,4,metal,1.5);
    for(const s of sides){
      bead(c,s*10.5,-8.5,1.55,glint);
      line(c,s*6,1,s*7,1,glint,1.6);
    }
    bead(c,0,-11,1.35,glint);
    pose(c,0,1.5);c.scale(.87,.87);inlay(c,jewel,accent);c.restore();
  }else if(tier==='champion'){
    panel(c,[-9,-4,0,-2,9,-4,6,1,0,7,-6,1],rim,ink);
    panel(c,[-3,-1,0,-5,3,-1,0,4],glint,shade,1);
  }else if(tier==='rare'){
    panel(c,[-6,-2,0,0,6,-2,0,5],rim,ink);line(c,-2,1,2,1,glint,1);
  }else{
    c.scale(.85,.85);oval(c,0,0,6.5,6.5,rim);inlay(c,jewel,accent);
  }
  c.restore();c.restore();
}

// A snapshot can replace a pack descriptor while the bearer is still
// the same actor. Key the entrance to the body and tier, not its packet.
interface Fitting {since:number;tier:Tier}
const fittings=new WeakMap<Actor,Fitting>();
export function drawFieldRegalia(c:Brush,a:Actor,time:number,quiet:boolean){
  const tier=a.rarity;
  if(!tier||tier==='normal'||a.dead||a.downed){
    fittings.delete(a);return;
  }
  const rim=RARITY_DEFS[tier]?.ring;
  if(!rim)return;
  const r=Math.round((a.radius+3)*2)/2;
  const style=tier==='crowned'?regaliaFor(a.faction):tier==='magic'&&a.magicPack
    ? {wing:'iron' as const,jewel:clasp(a),enamel:MAGIC_PACKS[a.magicPack.mechanic]?.color??rim}
    : plainRegalia;
  let fit=fittings.get(a);
  if(!fit||fit.tier!==tier||fit.since>time){
    fit={since:time,tier};fittings.set(a,fit);
  }
  const age=time-fit.since;
  const lift=quiet?1:ramp(age,0,.34);
  pose(c,0,quiet?0:4*(1-lift),0,quiet?1:.32+.68*ramp(age,0,.21));
  if(lift<1)c.scale(1+.24*(1-lift),.86+.14*lift);
  if(typeof document==='undefined'){
    enamel(c,tier,r,rim,style);
  }else{
    // One cached image per cut, radius and finish. No per-frame blur.
    const size=Math.ceil(r+18)*2;
    // At native resolution the inlays can be only a few pixels across.
    // Supersample small fittings once, never a full-size boss texture.
    const pixels=size<=100?size*2:size;
    const tile=baked(`fieldRegalia|${tier}|${r}|${rim}|${style.wing}|${style.jewel}|${style.enamel}`,
      pixels,pixels,brush=>{
        brush.scale(pixels/size,pixels/size);
        enamel(brush,tier,r,rim,style);
      });
    c.drawImage(tile,-size/2,-size/2,size,size);
  }
  if(!quiet){
    // Trace the actual rail. A single point of light reaches the mount
    // as it seats, then only the highest rank catches a slow highlight.
    const f=ramp(age,.1,.68);
    if(f>0&&f<1){
      const q=1-f;
      for(const s of sides)gleam(c,s*r*(1-f*f),r*(1-q*q),3.4*sin(pi*f),glint);
    }else if(tier==='crowned'&&f===1){
      const gleamPhase=((age-.68+a.id*.47)%4.3)/.85;
      if(gleamPhase>0&&gleamPhase<1)gleam(c,0,r-10*Math.min(1.35,Math.max(.72,(r+4)/20)),2.7*sin(pi*gleamPhase),glint);
    }
  }
  c.restore();
}

// This small cut repeats in the target bar, at the meter in Marks mode
// and at the foot of a fine rim. No pulsing or rotating attack-like cues.
const cuts:Record<Tier,number[]>={
  magic:[0,-4,3,0,0,4,-3,0],
  rare:[-5,-4,0,-2,5,-4,0,5],
  champion:[-5,-4,0,-1,5,-4,4,1,0,5,-4,1],
  crowned:[-6,-3,-3,0,0,-5,3,0,6,-3,4,4,-4,4],
};
export function rankMark(c:Brush,tier:Tier,x:number,y:number,size:number){
  const color=RARITY_DEFS[tier].ring;
  pose(c,x,y);c.scale(size,size);
  panel(c,cuts[tier],color,'#191523',1.2);
  if(tier==='champion'){
    line(c,-2,0,0,2,ink,1.2);line(c,0,2,2,0,ink,1.2);
  }
  if(tier==='crowned')line(c,-3,2,3,2,ink,1);
  c.restore();
}

export function drawEnemyRank(c:Brush,a:Actor,time:number,quiet:boolean,mode:EnemyRankStyle=DEFAULT_ENEMY_RANK){
  const tier=a.rarity;
  if(!tier||tier==='normal'||a.dead||a.downed||mode==='off')return;
  if(mode==='crests'){drawFieldRegalia(c,a,time,quiet);return;}
  const color=RARITY_DEFS[tier]?.ring;
  if(!color)return;
  if(mode==='marks')return; // owned by the overhead life meter
  // The carrier's live ward already describes a circle. Never double it.
  if(a.magicPackRole || a.magicPackPending>0)return;
  c.save();
  c.globalAlpha*=tier==='magic'?.57:.75;
  c.beginPath();c.arc(0,0,a.radius+3,0,pi*2);
  c.lineWidth=2.5;c.strokeStyle='#191322';c.stroke();
  c.lineWidth=1.2;c.strokeStyle=color;c.stroke();
  c.restore();
  if(tier!=='magic')rankMark(c,tier,0,a.radius+3,.72);
}
