// The renderer and headless probe run the same fixtures. Never assign a pulse
// or a completion stamp here. The only successes come from the live engine.
import { bestiaryKey } from '../src/data/bestiary';
import { reviewIds, resolved, conditional } from './inscriptionReview.mjs';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { makeSkillGem, makeSkillInstance, supportFitsInst, instanceMods } from '../src/engine/skills';
import { supportMarks } from '../src/engine/supportPresentation';
import { spanPoint } from '../src/engine/puppetStrings';
import { gaugeAdd } from '../src/engine/gauge';
import { mod } from '../src/engine/stats';
import { prepareSkill } from './skillVisualFixture';
import { auditSupports } from '../scripts/hotbar-study/supportCoverage';

export function trialList(ids) {
  const requested=ids?.length ? ids : reviewIds;
  const defs=requested.map(id=>{
    if(!SUPPORTS[id])throw Error('missing Inscription '+id);
    return SUPPORTS[id];
  });
  return auditSupports(defs).map(row=>({id:row.id,...row.variants[0].levels[0]}));
}

// Prefer an Art that can supply the relevant input itself, including
// a shape the support actually modifies, rather than the first legal slot.
const hosts={
  poison_nova:'final_bloom broodclutch',
  flame_totem:'load_bearing_flaw scion_wax',
  equinox_vespers:'diamond_ring_corona',
  capacitor_rebound:'auxiliary_jar_rack',
  gyreblade:'shredding_return',
  devotion:'blood_pact fleeting_devotion overflow_reservoir',
  mend:'mending_echoes intensive_care overmend mending_chain consecrated_echo',
  gale:'pulsing_hex',
  tolling_writ:'fevered_clause double_indictment bailiffs_hand',
  cinder_writ:'codicil_array',
  rot_writ:'letters_patent process_wire severance_toll',
  fumarole:'maddening_miasma creeping_fumes',
  iron_guignol:'quicksilver_joints gilded_crux twin_strings razor_catenary long_skein',
  piercing_arrow:'howdah_pulpit catoptric_volley',
  umbral_crescent:'verge_escapement',
  surgewind:'culminant_frenzy',
  shield_up:'phalanx answering_steel stoneblood_conduit reckless_transfusion bulwarks_tithe crystal_cistern stillmind_conduit unyielding_stance shieldwall_doctrine hollow_answer reckless_rampart bulwark_of_thorns guardians_aegis',
  spiked_bulwark:'answering_wall',
  firebolt:'ringing_report remnant_conduit remnants powderkeg mirrored_bounds meridian_sight ricochet suffusion summary_judgment bipolar_imprint seeker unstable_flight crosswind gyre tethered_orbit vortex sidewinder momentum arcing chaining recurve fowlers_eye trueflight swiftness nova_release splitting rattling_salvo firing_line volley elemental_conduction colossal plus_fire',
  frostbolt:'plus_cold',
  spark:'plus_lightning',
  earthquake:'accelerando ritardando square_sigil triangle_sigil buried_charge aftershocks spell_cascade scattered_cascade seismic_march whirling_sigil',
  blink:'no_mans_land',
  fireball:'bimetallic_coil combustion',
  shock_nova:'epidemic',
  rootstock_bulb:'forcing_bell thorned_bark dehiscent_husk polished_quicksilver glint_transom',
  focal_convergence:'observatory_array',
  heliostat_ray:'solar_aperture',
  fire_mine:'sequenced_fuse',
  holy_relic:'communion_of_flesh',
  corpse_explosion:'soulwalk sacrificial_rites',
  summon_wolf:'bodyguard_doctrine commanding vicious_brood titanic belligerence_gem transfusion_bond marrowbound_vigor',
  heavy_strike:'stunning',
  frost_nova:'ventriloquist_rig carrier_strain',
};
const wanted=new Map(Object.entries(hosts).flatMap(([host,ids])=>ids.split(' ').map(id=>[id,host])));
export function runTrial(row,onSample){
  const def=SUPPORTS[row.id];
  const make=(host,links)=>{
    const inst=makeSkillGem(SKILLS[host],1,'legendary');
    for(const [i,id] of links.entries()) inst.sockets[i]={def:SUPPORTS[id],level:1};
    if(!supportFitsInst(def,inst))return;
    inst.sockets[links.length]={def,level:1};
    return inst;
  };
  const candidate=wanted.get(def.id);
  const inst=(SKILLS[candidate] && make(candidate,[])) || make(row.host,row.links);
  if ((def.splitSeal||def.passWire)&&supportFitsInst(SUPPORTS.letters_patent,inst))
    inst.sockets[1]={def:SUPPORTS.letters_patent,level:1};
  const host=inst.def.id;
  const {w,p,enemy,ally,target}=prepareSkill(inst.def);
  p.skills=[inst];w.meta.knownSkills.set(host,inst);
  for(const key of Object.keys(w.meta.attrs))w.meta.attrs[key]=100;
  p.setAttributes(w.meta.attrs);
  const mark=()=>supportMarks(w,p,inst).find(m=>m.id===def.id);
  const start=mark();
  if (!start?.serving||start.fired||start.useAt!==undefined) throw Error('initial state '+def.id);
  const role=start.role, stats=def.mods.map(m=>m.stat);
  const hitGroup=()=>{
    for(const dy of [-25,25]){
      const next=w.createMonster('zombie',1,'enemy');
      next.brain=undefined; next.spawnedAt=-100;
      next.pos={x:enemy.pos.x+22,y:enemy.pos.y+dy}; w.actors.push(next);
    }
  };
  if (!def.bailiff && !def.passWire && !def.splitSeal && ['hit','target','flight','field'].includes(role)) hitGroup();
  if(role==='recovery'||role==='resource')p.life=p.maxLife()*.45;
  if(def.conduit||stats.includes('crystalCisternDmg')||stats.includes('thoughtburnDmg')){
    p.sheet.setSource('trial-reserves',[mod('energyShield','flat',240),mod('insight','flat',80),mod('poise','flat',200)]);
    p.fillResources();p.poise=p.maxPoise();p.poiseBroken=false;
    if(def.conduit?.to==='es')p.es=0;
    if(def.conduit?.to==='mana')p.mana*=.3;
    if(def.conduit?.to==='poise')p.poise*=.3;
  }
  if(def.id==='colossus_stance')for(let i=0;i<26;i++)w.update(.05);
  if (def.id==='desperation'||def.id==='deaths_door'||def.id==='at_the_brink') p.life=p.maxLife()*.08;
  if(def.id==='hunters_momentum')p.noteRecent('kill');
  if(def.id==='boiling_point')enemy.rainWet=true;
  if(def.id==='opportunist')enemy.applyStatus('poison',1,6,'trial');
  if(def.id==='regicide')enemy.rarity='rare';
  if(def.colliderPair||def.trail||def.fissureTrail||def.coilCadence||def.vergePause)enemy.pos.x=p.pos.x+240;
  if(def.id==='vampiric')p.life=p.maxLife()*.25;
  if(def.id==='frostbite_grip')enemy.applyStatus('chill',1,6,'trial');
  if(def.id==='dielectric_lining')p.sheet.setSource('trial-lightning',[mod('addedLightning','flat',15)]);
  if(def.id==='epidemic'||def.id==='carrier_strain')enemy.applyStatus('burn',1,6,'trial');
  if (def.id==='serene_power'){p.sheet.setSource('trial-ward',[mod('energyShield','flat',100)]);p.es=p.maxEs()}
  if (def.id==='at_the_brink')p.gainCharge('fury',5,5,inst);
  if (def.chargeCost) p.gainCharge(def.chargeCost.charge,5,5,inst);
  if (def.id==='crowd_favor'){hitGroup(); w.update(.1)}
  if (def.id==='wrathful_edge'||def.id==='fevered_hands') p.sheet.setSource('trial-crit',[mod('critChance','override',1)]);
  const fragment=stats.some(k=>k.startsWith('remnantDrop_'));
  if (def.id==='victors_tempo'||fragment) enemy.life=1;
  if (stats.includes('remnantConduitDmg') && supportFitsInst(SUPPORTS.remnants,inst))
    inst.sockets[1]={def:SUPPORTS.remnants,level:1};
  if(def.vacuumAperture)enemy.pos.x=p.pos.x-28;
  if(def.triggerPermit && supportFitsInst(SUPPORTS.cast_on_crit,inst))
    inst.sockets[1]={def:SUPPORTS.cast_on_crit,level:1};
  if (def.id==='guarded_casting'){
    const guard=makeSkillInstance(SKILLS.shield_up);
    p.skills.push(guard);w.useSkill(p,guard,enemy.pos);
  }
  if(def.id==='polyphony'||def.id==='ostinato'){
    p.comboWatch=true;
    for (const id of (def.id==='polyphony'?['firebolt','heavy_strike','cleave']:['cleave','cleave','cleave'])){
      w.executeSkill(p,makeSkillInstance(SKILLS[id]),enemy.pos);
    }
  }
  if(def.ultimateGauge||stats.includes('ultGaugeOverflow'))gaugeAdd(inst,1000,p.gaugeEff(inst));
  if(stats.includes('noiseOnHit'))enemy.pos.x=p.pos.x+70;
  if(def.chiPoint)for(let i=0;i<46;i++)w.update(.05);
  p.refreshConditions();
  const observed=new Set(), extra=instanceMods(inst), get=p.sheet.get;
  p.sheet.get=function(stat,tags,mods,...tail){
    const value=get.call(this,stat,tags,mods,...tail);
    if (mods?.length && stats.includes(stat) && mods.some(m=>m.stat===stat && extra.includes(m))) observed.add(stat);
    return value;
  };
  const events=[], signals=new Set(), begin=w.time;
  let samples=0, use=false, fired=false, active, first, captures;
  function sample(){
    const m=mark();samples++;
    if(!m?.serving)return;
    const event=m.fired&&m.pulse;
    if(m.useAt!==undefined) use=true;
    if(m.lit!==undefined) active=m.lit;
    if(!first && (event||m.useAt!==undefined))first=m;
    if (event && !fired) {
      events.push({stat:m.pulse.stat,delay:w.time-begin,fixed:m.pulse.x!==undefined});
      fired=true;
    }
    if (onSample && (event||m.useAt!==undefined) && (!captures || (event&&!captures.event) || (m.lit!==false&&captures.inactive&&!captures.event))) {
      captures=onSample(w,p,inst,m);
    }
    if(w.projectiles.some(f=>f.inst===inst))signals.add('flight');
    if(w.zones.some(f=>f.inst===inst))signals.add('field');
    if(w.actors.some(a=>a.summonInst===inst))signals.add('companion');
    if(inst.state?.stackN)signals.add('stack');
  }
  const step=(n)=>{for(let i=0;i<n&&!fired;i++){w.update(.05);sample()}};
  const at=(dx,dy=0)=>({x:p.pos.x+dx,y:p.pos.y+dy});
  if(stats.includes('projRicochetCount')||stats.includes('projLinkTether')||stats.includes('crosswindLaser'))enemy.pos=at(220);
  if(stats.includes('crosswindLaser')){
    const flank=w.createMonster('zombie',1,'enemy');
    flank.brain=undefined;flank.spawnedAt=-100;flank.pos=at(115,32);w.actors.push(flank);
  }
  if(def.healField){p.life=p.maxLife()*.35;ally.pos=at(10)}
  if(def.bankGuide||stats.includes('projBounce')){w.doodads=[{pos:at(135),radius:25,kind:'rock',rot:0}];w.markDoodadsChanged()}
  if(def.chosenProxy){
    const rig=makeSkillInstance(SKILLS.porcelain_manikin);
    p.skills.push(rig);w.executeSkill(p,rig,at(150));
  }
  if(def.coronaBeads)enemy.pos=at(165);
  if(stats.includes('projBounce'))enemy.pos=at(80,80);
  if(stats.includes('conduction'))w.executeSkill(p,makeSkillInstance(SKILLS.rootstock_bulb),at(90));
  if(stats.includes('conduction')||stats.includes('foliarExchange')){
    w.executeSkill(p,makeSkillInstance(SKILLS.fumarole),at(72));step(8);enemy.pos=at(187);
  }
  if(stats.includes('projFrameBounce'))enemy.pos=at(-150);
  if(stats.includes('suffusion'))w.executeSkill(p,makeSkillInstance(SKILLS.gale),at(78));
  if(def.dominate)enemy.life=1;
  let beast;
  if(host==='tame_beast'){
    beast=w.createMonster('plains_wolf',1,'enemy');
    beast.brain=undefined;beast.spawnedAt=-100;beast.pos=at(64);beast.life=1;
    w.actors.push(beast);
  }
  if(host==='mimicry'){
    const teacher=w.createMonster('mockthrush',1,'enemy');
    teacher.pos=at(40);teacher.brain=undefined;teacher.spawnedAt=-100;w.actors.push(teacher);
    w.account.ledger[bestiaryKey('mockthrush')]=10000;
    p.sheet.setSource('trial-evasion',[mod('evasion','override',0)]);
    for(let i=0;i<4;i++)w.executeSkill(teacher,makeSkillInstance(SKILLS.mocking_refrain),p.pos);
    sample();
  }
  if(host==='life_flask')p.life=p.maxLife()*.45;
  if(def.id==='mending_chain'){
    const patient=w.createMonster('skeleton_warrior',1,'player',p);
    patient.pos=at(-40);patient.brain=undefined;patient.life=1;w.actors.push(patient);
    p.life=p.maxLife()*.5;ally.life=1;
  }
  if(stats.includes('targetMinionFallback')||stats.includes('sacrificeMinions')){
    w.corpses=[];
    const pet=w.createMonster('plains_wolf',1,'player',p);
    pet.pos=at(36);pet.brain=undefined;w.actors.push(pet);
  }
  if(stats.includes('overheal')){p.life=p.maxLife()-1;ally.life=ally.maxLife()-1}
  if(stats.includes('multiTarget'))hitGroup();
  const point=w.martial.marks().find(m=>m.kind==='point');
  const aim=stats.includes('projFrameBounce')?at(0,800):beast?{...beast.pos}:def.chosenProxy?(w.actors.find(a=>a.owner===p&&a.construct)?.pos??at(96)):def.chiPoint&&point?{x:point.x,y:point.y}:def.coronaBeads?at(90):stats.includes('projBounce')?at(180):def.vergePause?at(0,320):def.vacuumAperture?at(62):{...target.pos};
  const cast=()=>{w.executeSkill(p,inst,aim);sample()};
  let mode='release';
  // Writs resolve on an opening, a transfer, a paired hit or a crossing.
  // Keep all the prerequisite casts on the same caster and timeline.
  if(def.feveredClause||def.counterseal||def.codicil||def.bailiff||def.verdict||def.successor||def.passWire||def.splitSeal){
    mode='writ';
    const foe=(dx,dy=0)=>{
      const a=w.createMonster('zombie',1,'enemy');
      a.brain=undefined; a.spawnedAt=-100; a.pos=at(dx,dy);
      a.sheet.setSource('trial-life',[mod('life','override',5000)]);a.fillResources();
      w.actors.push(a);return a;
    };
    const designate=a=>w.executeSkill(p,makeSkillInstance(SKILLS.iron_terrella),a.pos,{targetInfo:{actor:a,pos:a.pos}});
    enemy.pos=at(115);
    if(def.feveredClause){
      w.useSkill(p,inst,enemy.pos);step(14);w.useSkill(p,inst,enemy.pos);sample();
    }else if(def.counterseal){
      const b=foe(178);
      w.executeSkill(p,inst,enemy.pos);w.executeSkill(p,inst,b.pos);sample();step(32);
    }else if(def.codicil){
      for(const dx of [80,150,225]){w.useSkill(p,inst,at(dx));sample();step(12)}
    }else if(def.bailiff){
      enemy.pos=at(205);
      w.executeSkill(p,inst,at(80));sample();step(11);designate(enemy);step(20);
    }else if(def.verdict){
      for(const id of ['arraignment_writ','revoke_writ'])w.executeSkill(p,makeSkillInstance(SKILLS[id]),enemy.pos);
      w.executeSkill(p,inst,enemy.pos);sample();step(10);
    }else{
      const b=foe(220),cross=foe(165,50);
      w.executeSkill(p,inst,enemy.pos);sample();designate(b);step(12);
      cross.pos.y-=85;step(2);cross.pos={...enemy.pos};step(2);
    }
  }
  if(inst.def.guard){
    enemy.pos.x=p.pos.x+24; enemy.aiTargetId=p.id;
    if(w.useSkill(p,inst,aim)){
      mode='guard';p.refreshConditions(); sample();
      if(def.conduit && p.casting && def.conduit.to==='guard')p.casting.shield*=.5;
      if(def.meta){w.useMetaSkill(p,inst,aim);sample()}
      step(22);
      if(stats.includes('crystalCisternDmg')){
        for(const d of [-14,-7,0,7,14]){enemy.pos={x:p.pos.x+20,y:p.pos.y+d};step(2)}
        enemy.pos.x=p.pos.x+24; enemy.pos.y=p.pos.y;
      }
      w.executeSkill(enemy,makeSkillInstance(SKILLS.claw),{...p.pos});sample();
      if(p.casting){
        if(def.mods.some(m=>m.stat==='bashInvert'))p.casting.shield=p.casting.maxShield*.1;
        p.casting.held=false;step(2)
      }
    }
  }
  if(!use&&!fired && (def.polishedFace||def.glintBore||def.sightlineArray||def.focalEmber)){
    mode='optics';enemy.pos=at(80,46);
    if(def.focalEmber)w.executeSkill(p,makeSkillInstance(SKILLS.rootstock_bulb),at(70));
    w.executeSkill(p,inst,at(def.sightlineArray?120:def.focalEmber?200:80));sample();
    if(def.sightlineArray){
      step(1);
      const a=w.actors.find(a=>a.glass?.partner);
      if(a){
        const b=a.glass.partner, mid={x:(a.pos.x+b.x)/2,y:(a.pos.y+b.y)/2};
        const angle=Math.atan2(b.y-a.pos.y,b.x-a.pos.x)+Math.PI/2;
        for(const side of [-25,25]){
          enemy.pos={x:mid.x+side*Math.cos(angle),y:mid.y+side*Math.sin(angle)};step(1);
        }
      }
    } else if(!def.focalEmber){
      const body=w.actors.find(a=>a.owner===p&&a.construct);
      if(body?.glass?.face!==undefined)body.glass.face=Math.PI;
      w.spawnProjectile(p,makeSkillInstance(SKILLS.firebolt),at(12),0);step(6);
    }
  }
  if(!use&&!fired && def.triggerPermit && inst.sockets[1]){
    mode='trigger';w.rollTriggers(p,'crit',{aim,rollT:1});sample();step(40);
  }
  if(!use&&!fired && !inst.def.guard){
    if(w.useSkill(p,inst,aim)){
      mode='press';sample();
      if(def.martialChain&&p.casting?.leydenSequence){
        const seq=p.casting.leydenSequence;
        for(const slot of seq.slots){
          const edge=Array(6).fill(false);edge[slot]=true;
          for(const keys of [edge,[]])w.applyInputs(new Map([[w.localSeat.id,{dx:0,dy:0,aim,edge:keys,held:keys}]]),1/60);
        }
      }
      if(p.casting && stats.includes('channelThorns')){
        enemy.pos=at(18);enemy.aiTargetId=p.id;
        w.executeSkill(enemy,makeSkillInstance(SKILLS.claw),p.pos);sample();
      }
      const hold=def.chargeGain?.some(g=>g.on==='channelFinish')?190:68;
      for(let i=0;i<hold+20&&!fired&&p.casting;i++){
        if(def.strikeTiming && !p.casting.pressUsed &&
            p.casting.elapsed/p.casting.total >= (p.casting.indicatorAt??.76))w.castPress(p);
        if(stats.includes('sparkWindow')&&p.casting?.stage)p.casting.held=false;
        if (i>=hold && p.casting) p.casting.held=false;
        step(1);
      }
    }
  }
  if(!use&&!fired){mode='release';cast()}
  if(!fired&&def.meta){
    step(10);w.useMetaSkill(p,inst,w.actors.find(a=>a.summonInst===inst)?.pos??aim);sample();step(20);
  }
  if(!fired&&def.rowel){step(8);w.useSkill(p,inst,at(50));sample();step(4)}
  if(!fired&&stats.includes('finalRoundDamage')){
    for(let i=0;i<18&&!fired;i++){step(7);w.useSkill(p,inst,aim);sample()}
  }
  if(!fired&&(def.bankGuide||stats.includes('projBounce')))step(16);
  if(!fired&&stats.some(s=>s==='proc_communion_tithe'||s==='minionApply_taunted')){
    const pet=w.actors.find(a=>a.summonInst===inst);
    if(pet){
      pet.pos=at(22);
      for(let i=0;i<24&&!fired;i++){w.executeSkill(pet,makeSkillInstance(SKILLS.claw),enemy.pos);sample();step(2)}
    }
  }
  if(!fired&&stats.includes('embedIcd')){
    step(15);
    const trap=w.actors.find(a=>a.construct?.embed&&a.owner===p);
    if(trap){p.pos={...trap.pos};step(4);enemy.pos={...trap.pos};step(6)}
  }
  if(!fired&&stats.includes('huskGrowth')){
    const plant=w.actors.find(a=>a.garden?.growth&&a.owner===p);
    if(plant) {w.kill(plant,false,enemy);sample()}
  }
  if(!fired&&stats.includes('scionPotency')){
    const bulb=w.activeCultivarsOf(p)[0];
    if(bulb){
      p.sheet.setSource('trial-scion',[mod('addedFire','flat',2,['projectile'])]);
      w.executeSkill(p,makeSkillInstance(SKILLS.seed_volley),bulb.pos);step(10);
      bulb.construct.cultivarGrowth=2.2;bulb.construct.cultivarStage='canopy';
      w.executeSkill(p,makeSkillInstance(SKILLS.pruning_shears),p.pos);sample();step(8);
    }
  }
  if(!fired&&stats.includes('domeDeflects')){
    enemy.pos=at(150);step(2);
    w.spawnProjectile(enemy,makeSkillInstance(SKILLS.firebolt),{...enemy.pos},Math.PI);step(18);
  }
  if(!fired&&stats.includes('projLinkTether')){
    const mid=w.createMonster('zombie',1,'enemy');
    mid.brain=undefined;mid.spawnedAt=-100;mid.pos=at(-100,0);w.actors.push(mid);
    w.executeSkill(p,inst,at(-200,-60));
    w.executeSkill(p,inst,at(-200,60));
    step(12);
  }
  if(!fired&&stats.includes('emberFanDamage')){cast();step(2);enemy.pos=at(75);cast();step(6)}
  if(!fired&&stats.includes('grimSentenceDmg')){cast();step(12);cast();step(4)}
  if(!fired&&stats.includes('finalBloomChance')){
    for(let i=0;i<12&&!fired;i++){
      const prey=w.createMonster('zombie',1,'enemy');
      prey.brain=undefined;prey.spawnedAt=-100;prey.pos=at(28);
      prey.sheet.setSource('trial-life',[mod('life','override',500)]);prey.fillResources();
      w.actors.push(prey);
      w.executeSkill(p,inst,prey.pos);step(2);
      if(prey.statuses.some(s=>s.dps>0))prey.life=0.1;
      step(12);
    }
  }
  if(!fired&&stats.includes('projRicochetCount')){
    w.spawnProjectile(enemy,makeSkillInstance(SKILLS.firebolt),at(95),Math.PI);
    cast();step(12);
  }
  if(!fired&&stats.includes('waxyShellShrapnel')){
    const body=w.actors.find(a=>a.summonInst===inst);
    if(body){
      enemy.sheet.setSource('trial-wax',[mod('accuracy','flat',1e5),mod('damage','more',3)]);
      enemy.pos={x:body.pos.x+16,y:body.pos.y};
      enemy.facing=Math.atan2(body.pos.y-enemy.pos.y,body.pos.x-enemy.pos.x);
      for(let i=0;i<6&&!fired;i++){w.executeSkill(enemy,makeSkillInstance(SKILLS.claw),body.pos);sample();step(2)}
    }
  }
  if(!fired&&stats.includes('minionRecoupPct')){
    const body=w.actors.find(a=>a.summonInst===inst);
    if(body){
      enemy.sheet.setSource('trial-recoup',[mod('accuracy','flat',1e5)]);
      enemy.pos={x:body.pos.x+16,y:body.pos.y};
      enemy.facing=Math.atan2(body.pos.y-enemy.pos.y,body.pos.x-enemy.pos.x);
      w.executeSkill(enemy,makeSkillInstance(SKILLS.claw),body.pos);sample();step(4);
    }
  }
  if(!fired&&stats.includes('minionCohortEqualize')){
    if(w.actors.filter(a=>a.summonInst===inst && !a.dead).length<2){cast();step(2)}
    const bodies=w.actors.filter(a=>a.summonInst===inst && !a.dead);
    if(bodies.length>=2){bodies[0].life=1;step(12)}
  }
  if(!fired&&stats.includes('remnantConduitDmg')){
    for(let i=0;i<30&&!fired;i++){
      cast();step(2);
      const rem=w.remnants[0];
      if(rem){p.pos={...rem.pos};step(3)}
    }
  }
  if(!fired&&stats.some(s=>['minionExplodeLowLife','minionDeathHeal','minionUndying'].includes(s))){
    const body=w.actors.find(a=>a.summonInst===inst);
    if(body){
      body.life=1;ally.life=1;
      if(stats.includes('minionDeathHeal')||stats.includes('minionUndying'))w.kill(body,false,enemy);
      sample();step(4);
    }
  }
  if(!fired&&stats.includes('dotPropagates')){
    hitGroup();
    for(let i=0;i<12&&!enemy.statuses.some(s=>s.propagates);i++){cast();step(2)}
    if(enemy.statuses.some(s=>s.propagates)){w.kill(enemy,false,p);sample();step(2)}
  }
  if(!fired&&stats.some(s=>['remnantChance','remnantOnCast','igniteToBomb'].includes(s))){
    for(let i=0;i<50&&!fired;i++){cast();step(4)}
  }
  if(!fired&&stats.some(s=>['stageProgressRate','heartwoodHeal','huskGrowth'].includes(s)))step(190);
  if(beast?.companion){
    w.companionBonds.refresh();step(2);
    if(def.revivalBridle){beast.downed=true;w.reviveCompanion(beast);sample()}
    if(def.peytral){
      enemy.pos=at(16);enemy.aiTargetId=p.id;
      for(let i=0;i<4&&!fired;i++){w.executeSkill(enemy,makeSkillInstance(SKILLS.claw),p.pos);sample();step(2)}
    }
  }
  if(!fired&&def.chiPoint){
    const mark=w.martial.marks().find(m=>m.kind==='point');
    if(mark){
      w.spawnProjectile(p,inst,{x:mark.x,y:mark.y},0);
      const shot=w.projectiles.at(-1);
      shot.speed=0;shot.radius=1;step(1);
    }
  }
  if(!fired&&def.brood)for(let i=0;i<15&&!fired;i++){cast();step(18)}
  if(!fired&&def.devour)step(140);
  if(!fired&&def.breakableGraft){
    const body=w.actors.find(a=>a.summonInst===inst);
    if(body){body.life=1;w.executeSkill(p,makeSkillInstance(SKILLS.cleave),body.pos);step(10)}
    if(!fired)step(300);
  }
  if(!fired&&def.constructFx?.pulse)step(52);
  if(!fired&&def.coronaBeads){
    step(2);
    const bead=w.skyInk.marks().find(m=>m.kind==='coronaBead');
    if(bead){enemy.pos={...bead.points[0]};step(3)}
  }
  if(!fired&&def.caparisonOutrider)for(let i=0;i<18&&!fired;i++){cast();step(4)}
  if(!fired&&def.followUp)for(let i=0;i<10&&!fired;i++){cast();step(15)}
  if(!fired&&def.colliderPair){step(2);cast();step(12)}
  if(!fired&&def.curseOnHit){w.executeSkill(p,makeSkillInstance(SKILLS.cleave),aim);sample();step(3)}
  if(!fired&&(def.fuse||def.fissureReclose||def.zoneEmit||def.exposure||def.healField||def.madden||def.vergePause))step(def.madden?165:70);
  if(!fired&&def.contagion)for(let i=0;i<14&&!fired;i++){cast();step(9)}
  if(!fired&&(def.cordEyelet||def.snakeRig||def.cordBarbs||def.trailingSkein)){
    for(const [dx,dy] of [[0,80],[90,50],[0,-50]]){w.executeSkill(p,inst,at(dx,dy));sample();step(4)}
  }
  if (!fired && def.conduit)step(12);
  if (!fired && (def.overcharge||def.coilCadence||def.fluxImprint||def.fissureReclose||def.martialChain)){
    for(let i=0;i<4&&!fired;i++){cast();step(6)}
  }
  if(!fired && (def.tether||def.sightlineArray||def.railGate||def.snakeRig)){
    w.executeSkill(p,inst,{x:aim.x+86,y:aim.y+36}); sample();
  }
  if(!fired&&(def.cordEyelet||def.cordBarbs)){
    for(const line of w.liveStageCords(p,p.tier)){
      const {a,b,span}=line, middle=spanPoint(a,b,span.bend,.5);
      if(def.cordEyelet){
        for(const sign of [1,-1,1,-1]){p.pos={x:middle.x+sign*(a.y-b.y)*.4,y:middle.y+sign*(b.x-a.x)*.4};step(2)}
      }else{
        for(let i=0;i<=24&&!fired;i++){enemy.pos=spanPoint(a,b,span.bend,i/24);step(1)}
      }
      if(fired)break;
    }
  }
  const long=['recovery','field','companion','channel','target','flight','sequence','timing'].includes(role);
  if(!fired)step(long?48:15);
  if(!fired && (stats.includes('projRecurve')||def.mods.some(m=>/^(applyWet|apply|orbOnHit|proc)_/.test(m.stat))||def.sameWrit||def.railGate||def.fluxImprint)){
    for(let i=0;i<70&&!fired&&!enemy.dead;i++){if(stats.includes('applyWet_scalded'))enemy.rainWet=true;cast();step(3)}
  }
  if(!fired&&(def.id==='victors_tempo'||fragment||def.dominate||def.orbShedGraft)){
    for(let i=0;i<36&&!fired;i++){
      const prey=w.createMonster('zombie',1,'enemy');
      prey.brain=undefined;prey.spawnedAt=-100;prey.life=1;prey.pos={...aim};
      w.actors.push(prey);cast();step(2);
    }
  }
  if(!fired&&def.fissureRoulette)step(50);
  if(!fired && def.chargeGain?.some(g=>g.on==='block')) {
    const guard=makeSkillInstance(SKILLS.shield_up);
    p.skills.push(guard);p.useLock=0;
    if(w.useSkill(p,guard,aim)){
      w.executeSkill(enemy,makeSkillInstance(SKILLS.claw),p.pos);sample();
    }
  }
  p.sheet.get=get;
  const expected=resolved.includes(def.id)?'resolved':conditional.includes(def.id)?'conditional':reviewIds.includes(def.id)?'linked':'exploratory';
  const result={id:def.id,expected,art:inst.def.name,links:inst.sockets.filter(s=>s&&s.def!==def).map(s=>s.def.id),lit:first?.lit,name:def.name,host,role,mode,use,fired,active,events,signals:[...signals],observed:[...observed],samples,captures};
  w.time+=1;
  if(mark()?.fired || mark()?.useAt!==undefined)throw Error('stale '+def.id);
  return result;
}
