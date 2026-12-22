import { angleTo, dist, type Vec2 } from '../../core/math';
import type { Actor } from '../../engine/actor';
import { projFormNose, projFormTouches } from '../../engine/projForms';
import { projectileArtsCount } from '../../engine/projectileArtsSpec';
import { reachTo, segR, segsHittable } from '../../engine/segments';
import { actorAnatomyRig, forEachLiveAnatomyLobe, resolveAnatomyCastOrigin } from '../../engine/combatAnatomy';
import { grantedTags, instanceDelivery, instanceMods, instanceVariance, instanceAim, skillContextTags,
  type Delivery, type ProjectileDelivery, type ProjectileShape, type SkillInstance } from '../../engine/skills';
import { inAoeBody, type Projectile, type World } from '../../engine/world';

type Visit=(a:Actor,p:Vec2)=>void;
type Contact={a:Actor;p:Vec2;at:number};
type Track={from:Vec2;angle:number;limit:number;radius:number;speed:number;shape:ProjectileShape;
  pierce:number;phase:boolean;blast:number;sigil:number;hitDetonate:boolean;live?:Projectile};

// A policy for every delivery. Variable outcomes only get a footprint once
// their actual trajectory, landing or victim is known. Keep this exhaustive.
export const deliveryCoverage={
  projectile:'trajectory',melee:'swing',ground:'field',nova:'burst',target:'recipient',cone:'wedge',
  leap:'landing',dash:'corridor',storm:'placed strikes',self:'no external target',
  aura:'persistent',summon:'independent actor',construct:'independent actor',
  blink:'relocation',carom:'moving contact',mark:'recipient',
  detonate:'resolved payload',detonateProjectile:'resolved payload'
} as const satisfies Record<Delivery['type'],string>;

function advance(p:Vec2,dir:number,len:number){
  return {x:p.x+Math.cos(dir)*len,y:p.y+Math.sin(dir)*len};
}

/** Continuous first contact for the default disc. Broad-phase projection
 * narrows the other forms to a small interval before testing native geometry. */
function firstTouch(t:Track,x:number,y:number,r:number,cos:number,sin:number,bound:number){
  const dx=x-t.from.x,dy=y-t.from.y;
  const along=dx*cos+dy*sin,side=dx*sin-dy*cos;
  const compact=t.shape!=='line'&&t.shape!=='bar'&&t.shape!=='arc'&&t.shape!=='wave';
  const reach=r+t.radius*(compact?1:3);
  if(along+reach<0||along-reach>bound||Math.abs(side)>reach)return Infinity;
  // Damage samples the shape at the end of a physics tick. In particular,
  // centring splash on the tangent point can miss the far edge of the blast.
  const step=t.speed/60;
  if(compact){
    const offset=Math.sqrt(Math.max(0,reach*reach-side*side));
    const at=step>0?Math.max(1,Math.ceil((along-offset)/step))*step:Math.max(0,along-offset);
    return at<=along+offset?at:Infinity;
  }
  const near=Math.max(0,along-reach),far=Math.min(bound,along+reach);
  const stride=Math.max(step,(far-near)/64,.01);
  for(let d=Math.max(1,Math.ceil(near/stride))*stride;d<=far;d+=stride){
    if(projFormTouches(t.shape,t.from.x+cos*d,t.from.y+sin*d,t.angle,t.radius,
        (t.live?.age??0)+d/Math.max(1,t.speed),x,y,r))return d;
  }
  return Infinity;
}

function trace(world:World,hero:Actor,foes:Actor[],t:Track,visit:Visit){
  if(t.limit<=0||t.radius<=0)return;
  const cos=Math.cos(t.angle),sin=Math.sin(t.angle);
  let bound=t.limit;
  if(!t.phase){
    const nose=t.radius*projFormNose(t.shape);
    const end=advance(t.from,t.angle,bound+nose);
    const wall=world.clipShot(t.from,end,hero.tier);
    if(wall.x!==end.x||wall.y!==end.y)bound=Math.max(0,dist(t.from,wall)-nose);
  }
  const touches:Contact[]=[];
  for(const a of foes){
    const p=t.live;
    if(p&&(p.age<(p.hits.get(a.id)??-Infinity)||(p.preyId!==undefined&&p.preyId!==a.id)))continue;
    let point=a.pos,at=Infinity;
    const rig=!a.dead?actorAnatomyRig(a):undefined;
    if(rig){
      forEachLiveAnatomyLobe(a,rig,(wx,wy,wr)=>{
        const d=firstTouch(t,wx,wy,wr,cos,sin,bound);
        if(d<at){at=d;point=a.pos;}
      });
    }else{
      at=firstTouch(t,point.x,point.y,a.radius,cos,sin,bound);
    }
    if(segsHittable(a)){
      const segs=a.worm!.segments;
      for(let i=0;i<segs.length;i++){
        const seg=segs[i],d=firstTouch(t,seg.x,seg.y,segR(a,i),cos,sin,bound);
        if(d<at){at=d;point=seg;}
      }
    }
    if(at<=bound)touches.push({a,p:point,at});
  }
  touches.sort((a,b)=>a.at-b.at);
  const zap=t.live?.inst.def.delivery.type==='projectile'&&!t.live.parallelShaft?t.live.inst.def.delivery.zap:undefined;
  if(zap&&t.live){
    const at=(t.live.zapTimer??zap.interval)*t.speed;
    if(at<=bound&&(touches[t.pierce]?.at??Infinity)>at){
      const where=advance(t.from,t.angle,at);
      for(const a of foes)if(reachTo(a,where)<=zap.radius)visit(a,a.pos);
    }
  }
  const burst=(at:number,except?:Actor)=>{
    if(!t.blast)return;
    const center=advance(t.from,t.angle,at);
    for(const a of foes){
      if(a===except)continue;
      const hit=inAoeBody(center,t.blast,t.sigil,t.angle,a);
      if(hit)visit(a,hit.pos);
    }
  };
  for(let i=0;i<touches.length;i++){
    const {a,p,at}=touches[i];
    visit(a,p);
    // A chain, fork or return may change heading. Its next leg earns
    // its own preview from the spawned projectile, never from a guess.
    if(i>=t.pierce){burst(at,a);return;}
    if(t.hitDetonate)burst(at,a);
  }
  if(!t.live||bound<t.limit||bound>=t.live.range-t.live.traveled)burst(bound);
}

function blastShape(value:number){
  const n=Math.round(value);
  return n===1||n===2?n:0;
}

/** No rolling, spending charges, or advancing projectiles in the renderer. */
export function visitLaunch(world:World,hero:Actor,inst:SkillInstance,d:ProjectileDelivery,aim:Vec2,
  facing:number,foes:Actor[],visit:Visit){
  const bearing=instanceAim(inst);
  if(bearing?.random||bearing?.sequence||d.trajectory?.zigzag||d.trajectory?.arcTo||d.caroms||Array.isArray(d.count)||instanceVariance(inst)?.aoe||d.ring&&d.ring.phaseJitter!==false)return;
  const tags=skillContextTags(inst,grantedTags(inst)),extra=instanceMods(inst);
  const stat=(key:string,base?:number)=>hero.sheet.get(key,tags,extra,base);
  for(const k of ['homing','guide','erratic','spiral','orbit','spin','weave'] as const)
    if(stat(k+'Power',d.trajectory?.[k]??0)>0)return;
  if(stat('projectileCountChance')>0||stat('projPulse')>0)return;
  const nova=Math.max(0,Math.round(stat('projNova')));
  const count=Math.max(1,(d.count??1)+Math.round(stat('projectileCount'))+projectileArtsCount(hero,inst))+nova;
  const speed=d.speed*stat('projectileSpeed');
  const limit=d.duration!==undefined?d.duration*speed*stat('effectDuration'):d.range
    *(tags.has('armature')?Math.max(.25,stat('armatureRange')):1)
    *(tags.has('telluric')?Math.max(.25,stat('telluricRange')):1);
  const radius=d.radius*stat('projectileSize');
  const start=d.origin==='cursor'||stat('castAtCursor')>0
    ?world.clampPos(advance(hero.pos,angleTo(hero.pos,aim),Math.min(dist(hero.pos,aim),d.originRange??420)),d.radius,undefined,{tier:hero.tier})
    :resolveAnatomyCastOrigin(hero,inst,facing,(f,t)=>world.lineOfFire(f,t,hero.tier));
  const launchFacing=(start!==hero.pos&&dist(start,aim)>=2)?angleTo(start,aim):facing;
  const ray:Track={from:start,angle:launchFacing,speed,radius,limit,phase:world.skillOcclusion(hero,inst)==='free',
    shape:d.hitForm==='circle'?'circle':d.shape??'circle',
    // Catch-and-return rolls a landing point on first contact, even
    // when sockets also grant pierce. Forecast the return once it exists.
    pierce:d.catchSpot?0:d.rehit?Infinity:(d.pierce??0)+Math.round(stat('pierceCount')),
    sigil:blastShape(stat('aoeShape')),blast:(d.explode?.radius??0)*stat('aoeRadius'),
    hitDetonate:stat('projHitDetonate')>0};
  const pattern=stat('fireSalvo')>0?'salvo':stat('fireVolley')>0?'volley':d.fire??'fan';
  const blend=d.spreadByAim;
  const arc=(blend?blend.near+(blend.far-blend.near)*Math.min(1,dist(hero.pos,aim)/Math.max(1,blend.range)):d.spreadDeg??14)*Math.PI/180*stat('spreadAngle');
  const gap=(d.volleySpacing??34)*stat('volleySpacing');
  for(let i=0;i<count;i++){
    if(nova||d.ring)ray.angle=(nova?launchFacing:0)+i*2*Math.PI/count;
    else if(pattern==='volley'){
      ray.from=world.clampPos(advance(start,launchFacing+Math.PI/2,gap*Math.ceil(i/2)*(i%2?1:-1)),d.radius,undefined,{tier:hero.tier});
    }else if(pattern==='salvo'){if(i>0)break;}
    else if(count>1)ray.angle=launchFacing+(i/(count-1)-.5)*arc;
    trace(world,hero,foes,ray,visit);
  }
}

/** Read the resolved flight after launch. Limit warning distance in time,
 * especially for steering or randomized paths. No speculation past a turn. */
export function visitFlights(world:World,hero:Actor,visit:Visit){
  let foes:Actor[]|undefined;
  for(const p of world.projectiles){
    if(p.caster!==hero||p.dissolved||p.projectileOrbit||p.parryDamage||p.speed<=0||p.inst?.def?.delivery?.type!=='projectile')continue;
    const d=instanceDelivery(p.inst);
    if(d.type!=='projectile')continue;
    // A tangent is a bad forecast for an orbit, a patrol, or a helix.
    // Those use the resolver's contact pulse instead. Once a returning
    // axe chooses its landing point, follow that point, not its old bearing.
    if(p.guided||p.patrol)continue;
    const window=p.homing||p.erratic||p.guide||p.returnPhase||d.trajectory?.zigzag||d.trajectory?.arcTo ? .045 : .22;
    const limit=Math.min(p.range-p.traveled,p.speed*Math.min(window,(p.maxAge??Infinity)-p.age),
      p.landAt?dist(p.pos,p.landAt)-16:Infinity);
    if(limit<=0)continue;
    let blast=0,sigil=0;
    if(d.explode){
      const tags=skillContextTags(p.inst,grantedTags(p.inst)),extra=instanceMods(p.inst);
      blast=d.explode.radius*hero.sheet.get('aoeRadius',tags,extra)*(p.aoeVar??1)*(p.fieldAmplified&&hero.sheet.get('fieldCarryMore',tags,extra)>0?1.15:1);
      sigil=blastShape(hero.sheet.get('aoeShape',tags,extra));
    }
    foes??=world.enemiesOf(hero);
    trace(world,hero,foes,{live:p,from:p.pos,angle:p.landAt?angleTo(p.pos,p.landAt):p.dir,radius:p.radius,phase:!!p.phase,
      speed:p.speed,limit,shape:d.hitForm==='circle'?'circle':p.shape,pierce:d.catchSpot&&!p.landAt?0:p.rehit?Infinity:p.pierce,
      hitDetonate:!!p.hitDetonate,blast,sigil},visit);
  }
}
