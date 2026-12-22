import { visitFlights, visitLaunch } from './flightContacts';
import type { Actor } from '../../engine/actor';
import { inAoe, inAoeBody, zoneHoleSpares, type ResolvedTarget, type World } from '../../engine/world';
import { angleDiff, angleTo, dist, type Vec2 } from '../../core/math';
import { AOE_SHAPE, bandSwingGeo, grantedTags, instanceAim, instanceEffects, instanceDelivery, instanceMods, instanceTargeting,
  instanceSizeOver, instanceVariance, instanceCaparison, instanceSyzygy, resolveSizeOver, skillContextTags } from '../../engine/skills';
import { nearestBody } from '../../engine/segments';
import { resolveAnatomyCastOrigin } from '../../engine/combatAnatomy';
import { meleeReachCueOf } from '../../engine/meleeReach';
import { foresightView } from '../../engine/foresight';
import { canIdentify } from './enemyReadout';

/** One contact, not an extra hit or a simulated cast. The position is the
 * actual body object (including a hittable coil) used by the renderer. */
type Contact=(a:Actor)=>Vec2|undefined;
type Footprint={contact:Contact;origin:Vec2;limit?:number;requires?:readonly string[]};

function footprint(world:World,hero:Actor):Footprint|undefined{
  const fc=hero.casting;
  if(!fc||fc.mode==='guard'||fc.plantTotem||fc.plantChannel)return;
  const origin=hero.pos,inst=fc.inst;
  if(!fc.renderOnly&&inst?.def){
    // These casts choose a bearing, place a writ or manipulate an existing
    // object at release. A disc at the cursor would predict a fictitious hit.
    const aim=instanceAim(inst);
    if(aim?.sequence||aim?.random||inst.def.writ)return;
    // A rotating hoof sweeps a narrow moving edge. Contacts come from
    // the live strike, not the filled melee wedge inside its arc.
    if(instanceCaparison(inst)?.kind==='spur')return;
    if(!fc.targetInfo&&instanceTargeting(inst)?.target==='corpse')return;
    if(inst.def.delivery.type==='ground'&&instanceEffects(inst).some(f=>f.type==='telluricCommand'))return;
  }
  const melee=meleeReachCueOf(hero);
  if(melee){
    const {reach,arc,shape,facing:baseFacing}=melee;
    const aimPt=fc.lockedAim??fc.aim;
    const castPos=inst?resolveAnatomyCastOrigin(hero,inst,baseFacing,(f,t)=>world.lineOfFire(f,t,hero.tier)):origin;
    const facing=dist(castPos,aimPt)<2?baseFacing:angleTo(castPos,aimPt);
    const strip=shape===AOE_SHAPE.band?bandSwingGeo(reach,arc):undefined;
    const center=strip?{x:castPos.x+Math.cos(facing)*strip.standoff,y:castPos.y+Math.sin(facing)*strip.standoff}:castPos;
    return {origin:castPos,contact(a){
      if(a.tier!==hero.tier)return;
      const b=nearestBody(a,castPos);
      const touches=strip||shape===1||shape===2
        ?inAoe(center,strip?.halfWidth??reach,shape,facing,b.pos,b.r)
        :dist(castPos,b.pos)-b.r<=reach&&Math.abs(angleDiff(facing,angleTo(castPos,b.pos)))<=arc/2;
      return touches?b.pos:undefined;
    }};
  }
  // The host supplies resolved windup geometry for render-only replicas.
  if(fc.renderOnly){
    const g=foresightView(hero,fc);
    if(!g)return;
    const angle=g.track?hero.facing:g.ang;
    let wx=origin.x,wy=origin.y;
    if(g.ox||g.oy){
      const gox=g.ox??0,goy=g.oy??0;
      if(g.track){
        const dAng=hero.facing-g.ang,c=Math.cos(dAng),s=Math.sin(dAng);
        wx+=gox*c-goy*s;wy+=gox*s+goy*c;
      }else{
        wx+=gox;wy+=goy;
      }
    }
    const wedgeOrigin={x:wx,y:wy};
    const at=g.kind==='ground'?g.aim:g.band?{x:wx+Math.cos(angle)*g.band.standoff,y:wy+Math.sin(angle)*g.band.standoff}:wedgeOrigin;
    return {origin:at,contact(a){
      const b=nearestBody(a,at);
      if(g.band)return inAoe(at,g.band.halfWidth,AOE_SHAPE.band,angle,b.pos,b.r)?b.pos:undefined;
      const d=dist(at,b.pos);
      return d-b.r<=g.reach&&d+b.r>=g.inner&&Math.abs(angleDiff(angle,angleTo(at,b.pos)))<=g.arcRad/2?b.pos:undefined;
    }};
  }
  if(!inst?.def.delivery)return;
  const d=instanceDelivery(inst);
  if(instanceVariance(inst)?.aoe)return;
  if(d.type!=='ground'&&d.type!=='nova'&&d.type!=='cone'&&d.type!=='target'&&d.type!=='mark'&&d.type!=='dash'&&d.type!=='leap')return;
  const tags=skillContextTags(inst,grantedTags(inst)),extra=instanceMods(inst);
  const stat=(id:string,base?:number)=>hero.sheet.get(id,tags,extra,base);
  const area=stat('aoeRadius')*(inst.def.leyden?.kind==='flow'?stat('catchRadius'):1);
  const aim=fc.lockedAim??fc.aim;
  const facing=fc.mode==='channel'||dist(origin,aim)<2?hero.facing:angleTo(origin,aim);
  const shape=stat('aoeShape',d.type==='ground'?AOE_SHAPE[d.shape??'circle']:0);
  const phase=world.skillOcclusion(hero,inst)==='free';
  const span=(tags.has('armature')?Math.max(.25,stat('armatureRange')):1)
    *(tags.has('telluric')?Math.max(.25,stat('telluricRange')):1);
  if(d.type==='target'||d.type==='mark'){
    const target=(fc.targetInfo as ResolvedTarget|undefined) ??
      (instanceTargeting(inst)?.target==='enemy'?world.resolveTargeting(hero,inst,aim):undefined);
    if(!target?.actor||target.actor.team===hero.team)return;
    const count=inst.def.effects.some(f=>f.type==='tame')?0:Math.round(stat('multiTarget'));
    const extraTargets=world.additionalTargets(hero,inst,target,count);
    const splash=d.type==='target'?(d.splash??0)*area:0;
    return {origin:target.pos,contact(a){
      if(a===target.actor||extraTargets.includes(a))return a.pos;
      if(!splash)return;
      const b=nearestBody(a,target.pos);
      return dist(b.pos,target.pos)-b.r<=splash?b.pos:undefined;
    }};
  }
  if(d.type==='dash')return sweep(world,hero,facing,d.distance,d.width);
  if(d.type==='leap'){
    const len=Math.min(dist(origin,aim),d.range);
    const dest=world.affordedDest(hero,inst,world.clampPos({
      x:origin.x+len*Math.cos(facing),y:origin.y+len*Math.sin(facing)
    },hero.radius,undefined,{mover:hero}));
    return landing(hero,dest,d.radius*area,shape,facing);
  }
  if(d.type==='cone'){
    const castPos=resolveAnatomyCastOrigin(hero,inst,facing,(f,t)=>world.lineOfFire(f,t,hero.tier));
    const castFacing=fc.mode==='channel'||dist(castPos,aim)<2?facing:angleTo(castPos,aim);
    const range=d.range*area*stat('meleeReach')*span;
    const arc=Math.min(2*Math.PI,d.arcDeg*Math.PI/180*stat('swingArc'));
    const sigil=Math.round(shape);
    // The unsigiled current chases the cursor. Use its resolved hits and
    // traces instead of promising the whole cone on the first tick.
    if(inst.def.id==='amber_discharge'&&sigil!==1&&sigil!==2)return;
    const offset=range/(sigil===2?3:2);
    const center={x:castPos.x+Math.cos(castFacing)*offset,y:castPos.y+Math.sin(castFacing)*offset};
    return {origin:castPos,contact(a){
      const b=nearestBody(a,castPos),dd=dist(castPos,b.pos);
      const inside=sigil===1||sigil===2?
        inAoe(center,sigil===2?range*8/15:range/2,sigil,castFacing,b.pos,b.r):
        dd-b.r<=range&&dd+b.r>=range*(d.edgeOnly??0)&&Math.abs(angleDiff(castFacing,angleTo(castPos,b.pos)))<=arc/2;
      return inside&&(phase||world.lineOfFire(castPos,b.pos,hero.tier))?b.pos:undefined;
    }};
  }
  if(d.type==='nova'){
    if(d.affects==='allies')return;
    const at=(fc.targetInfo as ResolvedTarget|undefined)?.pos??origin;
    const radius=d.radius*area;
    return {origin:at,limit:d.maxTargets,requires:d.requiresStatus,contact(a){
      if(inst.frameExclusions?.has(a.id)||a.tier!==hero.tier)return;
      return inAoeBody(at,radius,shape,facing,a,undefined,(p,r)=>
        dist(at,p)+r>=radius*(d.edgeOnly??0)&&(phase||world.lineOfFire(at,p,hero.tier)))?.pos;
    }};
  }
  // Ground placement uses the same range and wall clip as the delivery.
  // Never turn moving fissures or a row of separate blasts into one disc.
  if(d.fissure||d.line||d.marker||d.sweep||d.domain&&d.noImpact)return;
  const at=world.previewGroundTarget(hero,aim,d,inst);
  const radius=d.radius*area*(resolveSizeOver(instanceSizeOver(inst))?.from??1);
  const arc=d.arcDeg===undefined?undefined:d.arcDeg*Math.PI/180*Math.sqrt(area)*stat('swingArc');
  const ring={pos:at,radius,shape,facing,edge:d.innerFraction??d.fillFrom};
  return {origin:at,contact:a=>inAoeBody(at,radius,shape,facing,a,arc,
    (p,r)=>!zoneHoleSpares(ring,p,r)&&(phase||world.lineOfFire(at,p,hero.tier)))?.pos};
}

function landing(hero:Actor,origin:Vec2,r:number,shape:number,angle:number):Footprint{
  return {origin,contact:a=>a.tier===hero.tier?inAoeBody(origin,r,shape,angle,a)?.pos:undefined};
}

function sweep(world:World,hero:Actor,angle:number,length:number,width:number,hits?:Set<number>):Footprint|undefined{
  if(width<=0)return;
  const origin=hero.pos,cos=Math.cos(angle),sin=Math.sin(angle);
  const end=world.clipShot(origin,{x:origin.x+length*cos,y:origin.y+length*sin},hero.tier);
  let reach=dist(origin,end);
  // A shoulder can stall or deflect a dash. Only promise the unobstructed
  // section, recomputing from the moving hero as the crowd separates.
  if(hero.sheet.get('phasing')<=0)for(const a of world.actors){
    if(a===hero||a.dead||a.downed||a.leap||a.tier!==hero.tier||a.flying!==hero.flying)continue;
    const dx=a.pos.x-origin.x,dy=a.pos.y-origin.y,along=dx*cos+dy*sin;
    if(along<=0)continue;
    const normal=dy*cos-dx*sin,pad=hero.radius+a.radius;
    if(Math.abs(normal)>=pad||along-pad>reach||a.sheet.get('phasing')>0||world.isConcealedFrom(hero,a))continue;
    reach=Math.min(reach,Math.max(0,along-Math.sqrt(pad*pad-normal*normal)));
  }
  return {origin,contact(a){
    if(hits?.has(a.id))return;
    const b=nearestBody(a,origin),dx=b.pos.x-origin.x,dy=b.pos.y-origin.y;
    const forward=dx*cos+dy*sin;
    // Once moving, contacts behind the carrier belong to the impact
    // trail. Their distance to the next step can only increase.
    if(hits&&forward<0)return;
    const t=Math.max(0,Math.min(reach,forward));
    return Math.hypot(dx-t*cos,dy-t*sin)<=hero.radius+b.r+width/2?b.pos:undefined;
  }};
}

/** Spend geometry work only during a committed local cast. Rank, colour,
 * health and cursor proximity never decide who is in the footprint. */
export function visitCastContacts(world:World,hero:Actor,visit:(a:Actor,point:Vec2,alpha?:number)=>void){
  if(hero.dead||hero.downed)return;
  world.visitRecentImpacts(hero,.16,visit);
  world.visitPendingBlasts(hero,.55,visit);
  visitFlights(world,hero,visit);
  const fc=hero.casting;
  let area:Footprint|undefined;
  if(fc){
    if(!fc.renderOnly&&fc.inst?.def?.delivery&&fc.mode!=='guard'&&!fc.plantChannel&&!fc.plantTotem){
      const d=instanceDelivery(fc.inst);
      if(d.type==='projectile'){
        // Readying a counter does not shoot. The hostile attack sets its bearing.
        if(instanceCaparison(fc.inst)?.counterUpkeep ||
          (instanceSyzygy(fc.inst)?.kind==='stars'&&!hero.syzygyStars))return;
        const aim=fc.lockedAim??fc.aim;
        const angle=fc.mode==='channel'||dist(hero.pos,aim)<2?hero.facing:angleTo(hero.pos,aim);
        visitLaunch(world,hero,fc.inst,d,aim,angle,world.enemiesOf(hero),visit);
        return;
      }
    }
    area=footprint(world,hero);
  }else if(hero.leap){
    const l=hero.leap;
    const shape=hero.sheet.get('aoeShape',skillContextTags(l.inst),instanceMods(l.inst));
    area=landing(hero,l.dest,l.radius,shape,hero.facing);
  }else if(hero.dash){
    const a=hero as Actor & {dashSkill?:import('../../engine/skills').SkillInstance;dashHits?:Set<number>};
    const d=a.dashSkill&&instanceDelivery(a.dashSkill);
    if(d?.type==='dash'&&a.dashHits)area=sweep(world,hero,hero.dash.dir,hero.dash.remaining*hero.dash.speed,d.width,a.dashHits);
  }
  if(!area)return;
  const limited=area.limit!==undefined?[] as {a:Actor;p:Vec2;d:number}[]:undefined;
  const emit=(a:Actor,p:Vec2)=>{
    if(!area.requires||a.statuses.some(s=>area.requires!.includes(s.id)))visit(a,p);
  };
  for(const a of world.actors){
    if(a===hero||a.team!=='enemy'||!canIdentify(a)||a.untargetable||!world.hostileTo(hero,a))continue;
    const p=area.contact(a);
    if(!p)continue;
    if(limited)limited.push({a,p,d:dist(area.origin,a.pos)});
    else emit(a,p);
  }
  if(limited){
    limited.sort((a,b)=>a.d-b.d);
    for(const {a,p} of limited.slice(0,Math.max(1,area.limit!)))emit(a,p);
  }
}
