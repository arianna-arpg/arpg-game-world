import { SKILLS } from '../data/skills';
import { CLUTCH_CFG } from './clutch';
import { supportCensus, supportFamily } from './supportCensus';
import { summonCapacity } from './summonContracts';
import { PROCS } from '../data/procs';
import { triggerBankThreshold, overchargeStageCap, channelSpoolBank, gatheredCast, canPlantSkillTotem, echoableSkill, echoCapacity, strikeEchoFlights, constructCapacity, graftConstructBaseCap } from './supportBanks';
import { THRONG_CFG } from './throng';
import { instanceDelivery, instanceChannel, instanceMods } from './skills';
import { chargeLabel } from './charges';
import { resolveVein, spawnVeinOf, supportBaseActive, veinMods } from './supportbase';
import { gateOpen } from './buffPresentation';
import { GLOBAL_SUPPORT_STATS, hostSockets, supportFitsInst, supportFitsOwnInst, crewSkillsServed, instanceChargeCost, instanceMetas, instanceCastMode, instanceBirth, instanceBrood, instanceEchoes, instanceCurseField, instanceTurret, instanceSummon, instanceWrit, instanceArmature, instanceTelluric, instanceCaparison, instanceCultivar, instanceGauge, socketSpec, instanceOvercharge, instanceSelfStack, instanceSideFeast,
  instanceTrigger, instanceTriggerArmed, useChargeSupport, instanceUseCharges, socketsWithGrafts, skillContextTags, grantedTags, type SkillInstance, type SupportInstance, type SupportDef } from './skills';
import { conditionLabel, formatGaugeThreshold, gaugeLabel } from './items';
import { WRIT_CFG } from './writs';
import { CULTIVAR_CFG, cultivarCapacity } from './cultivars';
import type { Modifier, SkillTag } from './stats';
import type { Actor } from './actor';
import type { World } from './world';

import { FIELD_ROLES, PROC_ROLES, SUPPORT_ROLES, visualRoleForStat, type SupportCounter, type SupportRole } from '../data/supportVisuals';
export { SUPPORT_ROLES, type SupportRole } from '../data/supportVisuals';

export const SUPPORT_PULSE_SECONDS = 0.55;
export const SUPPORT_LINK_SECONDS = .26;
export interface SupportPulse { at:number; stat?:string; x?:number; y?:number; tier?:number }
type SupportSite = {pos:{x:number; y:number}; tier:number};
const rolesByDef = new WeakMap<SupportDef,readonly SupportRole[]>();
export function supportRoles(d:SupportDef):readonly SupportRole[] {
  const cached=rolesByDef.get(d);
  if (cached) return cached;
  const rolled=d.rollBase?.axes.flatMap(axis=>axis.rows.flatMap(row=>row.mods ?? [])) ?? [];
  const result=classify(d,[...d.mods,...(d.perLevel ?? []),...rolled]);
  rolesByDef.set(d,result);
  return result;
}
function classify(d:SupportDef,mods:readonly Modifier[]):readonly SupportRole[] {
  const roles=new Set<SupportRole>(d.presentation?.roles);
  for (const key of Object.keys(d) as (keyof typeof FIELD_ROLES)[]) {
    if (d[key]!==undefined && Object.hasOwn(FIELD_ROLES,key)) for (const role of FIELD_ROLES[key]) roles.add(role);
  }
  if (d.rollBase?.kind==='spawn') roles.add('companion');
  for (const m of mods) {
    if (GLOBAL_SUPPORT_STATS.has(m.stat)) roles.add('wearer');
    if (m.when || m.unless || (m.gauge && m.gauge!=='level')) roles.add('condition');
    if (m.stat.startsWith('proc_')) {
      roles.add('proc');
      const fx=PROCS[m.stat.slice(5)]?.effect;
      if (fx) {
        for (const role of PROC_ROLES[fx.type]) roles.add(role);
        if (fx.type==='delayedBurst' && fx.healAllies) roles.add('recovery');
        if (fx.type==='status' && fx.onAppliedMend) {
          roles.add('recovery');
          if (fx.onAppliedMend.onHeal) roles.add('field');
        }
      }
    } else {
      const role=visualRoleForStat(m.stat);
      if (role) roles.add(role);
      if (m.stat.startsWith('minionApply_')) roles.add('target');
    }
  }
  if (roles.size>1) roles.delete('mod');
  if (!roles.size) roles.add('mod');
  return Object.freeze((Object.keys(SUPPORT_ROLES) as SupportRole[]).filter(role=>roles.has(role)));
}
const severalBuffs=new WeakMap<SupportDef,boolean>();
/** A support that grants several buffs keeps the individual effect faces on its recipient. */
export function multipleSupportBuffs(def:SupportDef):boolean {
  const cached=severalBuffs.get(def);
  if (cached!==undefined) return cached;
  const buffs=new Set<string>();
  if (def.spawnBuff) buffs.add(def.spawnBuff.id);
  const rolled=def.rollBase?.axes.flatMap(a=>a.rows.flatMap(r=>r.mods ?? [])) ?? [];
  for (const m of [...def.mods,...(def.perLevel ?? []),...rolled]) {
    if (!m.stat.startsWith('proc_')) continue;
    const fx=PROCS[m.stat.slice(5)]?.effect;
    if (fx?.type==='buff') buffs.add(fx.buff.id);
  }
  const multiple=buffs.size>1;severalBuffs.set(def,multiple);return multiple;
}
const fittedViews=new WeakMap<SupportInstance,ReturnType<typeof fittedView>>();
function fittedView(gem:SupportInstance) {
  const {def,rolled,level}=gem;
  const mods=[...def.mods,...(level>1 ? def.perLevel ?? [] : []),...(def.rollBase ? veinMods(def.rollBase,rolled) : [])];
  const populations=new Set<string>();
  const banks=new Set(def.chargeGain?.map(spec=>spec.charge));
  for (const m of mods) {
    if (!m.stat.startsWith('proc_')) continue;
    const fx=PROCS[m.stat.slice(5)]?.effect;
    if (fx?.type==='summon' || fx?.type==='birth') populations.add(m.stat.slice(5));
    if (fx?.type==='gainCharge') banks.add(fx.charge);
  }
  const spool=mods.find(m=>m.stat==='channelSpool' || m.stat==='channelHitSpool')?.stat;
  const vein=def.rollBase && spawnVeinOf(def.rollBase,rolled), totem=mods.some(m=>m.stat==='castAsTotem');
  const hasPopulation=!!(vein || populations.size || def.corpseSpawn || def.dominate || def.brood || def.birth ||
    def.summon || def.echo || totem || def.turret || def.curseField?.mode==='ground' || def.caparisonOutrider ||
    mods.some(m=>m.stat==='constructMaxCount' || m.stat==='writMaxCount' || m.stat==='armatureMaxCount' || m.stat==='telluricMaxPoles' || m.stat==='cultivarCap' || m.stat==='leydenCap'));
  let cut:SupportCut|undefined;
  if (vein) {
    cut={kind:'brood',species:vein.monsterId,count:vein.count,hits:vein.hits??1,chance:vein.pct??1};
  } else if (def.rollBase) {
    const repeats=mods.find(m=>m.stat==='repeatCount')?.value;
    if (repeats) cut={kind:'flurry',repeats,speed:1+(mods.find(m=>m.stat==='attackSpeed')?.value??0)};
  }
  return {def,rolled,level,mods,banks,populations,vein,cut,spool,totem,hasPopulation,roles:classify(def,mods),gates:mods.filter(m=>m.when || m.unless || (m.gauge && m.gauge!=='level')),
    lines:supportBaseActive(def.rollBase) ? Object.values(resolveVein(def.rollBase,rolled)).map(row=>row.line) : []};
}
function viewOf(gem:SupportInstance) {
  const cached=fittedViews.get(gem);
  if(cached && cached.def===gem.def && cached.level===gem.level && cached.rolled===gem.rolled) return cached;
  const view=fittedView(gem);fittedViews.set(gem,view);return view;
}
/** Compact drawing inputs from the actual fitted cut. Copy the resolved
 * values so remote seats never have to roll or inspect the host's gear. */
export type SupportCut =
  | {kind:'brood'; species:string; count:number; hits:number; chance:number}
  | {kind:'flurry'; repeats:number; speed:number};
export interface SupportMark {
  cut?: SupportCut;
  id:string; name:string; color:string; role:SupportRole; graft:boolean; serving:boolean;
  pulse?:SupportPulse;
  /** Host release for diagnostics only. This cannot identify which socket fired. */
  useAt?:number;
  roles?:readonly SupportRole[]; fired?:boolean; routedTo?:'crew'|'component';
  counter?:SupportCounter; useBank?:true; fuelBank?:string;
  readout?:string; meter?:{count:number; cap:number}; lit?:boolean;
  extraReadings?:SupportReading[];
  nativeReadout?:'brim'|'roster';
  threshold?:number;
}
export interface SupportReading {
  readout:string; meter:{count:number;cap:number}; counter?:SupportCounter; threshold?:number;
}
function addReading(mark:SupportMark,reading:SupportReading) {
  if (mark.meter) (mark.extraReadings ??= []).push(reading);
  else Object.assign(mark,reading);
}
/** Keep one miniature per socket while giving each live reading its own face and hitbox. */
export function supportMeters(marks:readonly SupportMark[]):SupportMark[] {
  if (!marks.length) return [];
  const out: SupportMark[] = [];
  for (let i = 0; i < marks.length; i++) {
    const m = marks[i];
    if (!m.meter) continue;
    out.push(m.extraReadings ? { ...m, extraReadings: undefined } : m);
    if (m.extraReadings) {
      for (let j = 0; j < m.extraReadings.length; j++) {
        const r = m.extraReadings[j];
        out.push({ ...m, ...r, useBank: undefined, extraReadings: undefined });
      }
    }
  }
  return out;
}
const EMPTY_SUPPORT_MARKS: SupportMark[] = [];
const emptyBarSupportsByLen: SupportMark[][][] = [];
const supObjIds = new WeakMap<object, number>();
let nextSupObjId = 0;
function supObjId(obj: object | undefined | null): number {
  if (!obj) return 0;
  let id = supObjIds.get(obj);
  if (id === undefined) supObjIds.set(obj, id = ++nextSupObjId);
  return id;
}

function supRolledStamp(rolled: Record<string, string> | undefined): string {
  if (!rolled) return '';
  let s = '';
  for (const k in rolled) s += `${k}=${rolled[k]};`;
  return s;
}

const barSupportMemo = new WeakMap<Actor, { full?: { stamp: string; rows: SupportMark[][] }; bare?: { stamp: string; rows: SupportMark[][] } }>();

function emptyBarSupports(len: number): SupportMark[][] {
  let arr = emptyBarSupportsByLen[len];
  if (!arr) {
    arr = Array.from({ length: len }, () => EMPTY_SUPPORT_MARKS);
    emptyBarSupportsByLen[len] = arr;
  }
  return arr;
}

function buildBarSupportStamp(world: World, actor: Actor, includeReadout: boolean): string {
  if (actor.supportPresentation) {
    let slotIds = `${supObjId(actor.supportPresentation)}|`;
    for (let i = 0; i < actor.skills.length; i++) slotIds += (actor.skills[i]?.def.id ?? '') + ',';
    return slotIds;
  }
  let needsBodyCensus = false;
  let needsZoneCensus = false;
  let s = `${includeReadout ? 1 : 0}|${actor.sheet.revision}:${actor.construct ? 1 : 0}:${actor.dead ? 1 : 0}:${actor.leydenCharges}|`;
  for (const [foe,b] of world.magnetism.brands) if (b.caster===actor) s+=foe.id+',';
  if (actor.charges.size > 0) {
    for (const [id, c] of actor.charges) s += `${id}=${c},`;
  }
  s += '|';
  if (actor.casting) {
    const cs = actor.casting;
    s += `${supObjId(cs.inst)}:${cs.mode}:${cs.stage ?? 0}:${Math.floor((cs.channelTime ?? 0) * 20)}:${cs.hitSpool ?? 0}`;
  }
  s += '|';
  if (actor.shellGuard) {
    const sg = actor.shellGuard;
    s += `${sg.fromAura}:${sg.broken ? 1 : 0}:${Math.round(sg.pool * 10)}:${Math.round(sg.max * 10)}`;
  }
  s += '|';
  if (actor.brims?.size) {
    for (const [k, v] of actor.brims) s += `${k}=${Math.round(v.fill * 1000)},`;
  }
  s += '|';
  const now = world.time;
  for (let i = 0; i < actor.skills.length; i++) {
    const inst = actor.skills[i];
    if (!inst || (!inst.grafts?.length && !inst.sockets.some(Boolean))) {
      s += '_;';
      continue;
    }
    let hasGate = false;
    let hasCdRole = false;
    let hasSealsRole = false;
    s += `${inst.def.id}:${inst.level}:${inst.bonusLevels ?? 0}:${inst.attunedForm ?? ''}:${inst.treeNodes?.length ? inst.treeNodes.join(',') : ''}:${inst.summonSchools?.length ? inst.summonSchools.join(',') : ''}[`;
    for (let j = 0; j < inst.sockets.length; j++) {
      const g = inst.sockets[j];
      if (!g) continue;
      const v = viewOf(g);
      if (v.hasPopulation) needsBodyCensus = true;
      if (g.def.curseField) {
        if (g.def.curseField.mode === 'ground') needsZoneCensus = true;
        else if (g.def.curseField.mode === 'follow') needsZoneCensus = true;
      }
      if (g.def.gate) hasGate = true;
      if (includeReadout && v.roles.includes('cooldown')) hasCdRole = true;
      if (v.roles.includes('seals')) hasSealsRole = true;
      s += `${j}:${g.def.id}:${g.level}:${g.forwardScale ?? 1}:${g.gauge ?? 0}:${supRolledStamp(g.rolled)},`;
    }
    if (inst.grafts?.length) {
      for (let j = 0; j < inst.grafts.length; j++) {
        const g = inst.grafts[j];
        const v = viewOf(g);
        if (v.hasPopulation) needsBodyCensus = true;
        if (g.def.curseField) needsZoneCensus = true;
        if (g.def.gate) hasGate = true;
        if (includeReadout && v.roles.includes('cooldown')) hasCdRole = true;
        if (v.roles.includes('seals')) hasSealsRole = true;
        s += `G${j}:${g.def.id}:${g.level}:${g.forwardScale ?? 1}:${g.gauge ?? 0}:${supRolledStamp(g.rolled)},`;
      }
    }
    s += ']';
    const st = inst.state;
    if (st) {
      s += `${st.triggerOff ? 1 : 0}:${Math.round((st.trigAccum ?? 0) * 100)}:${st.throngGauge ?? 0}:${st.stackN ?? 0}:${Math.floor(st.gauge ?? 0)}:${Math.ceil((st.gaugeLock ?? 0) * 10)}:`;
      if (st.supportUseAt!==undefined && now>=st.supportUseAt && now-st.supportUseAt<SUPPORT_LINK_SECONDS) s += 'U'+st.supportUseAt;
      if (st.supportFiredAt) {
        for (const fid in st.supportFiredAt) {
          const last = st.supportFiredAt[fid];
          if (last !== undefined && now >= last && now - last < SUPPORT_PULSE_SECONDS) s += 'F'+fid+'@'+(st.supportPulses?.[fid]?.at??last)+',';
        }
      }
    }
    if (hasGate) s += actor.gatesMet(inst) ? ':GM1' : ':GM0';
    if (includeReadout && instanceUseCharges(inst)) {
      s += `:UC${actor.skillChargeState.get(inst.def.id)?.count ?? -1}`;
    }
    if (socketSpec(inst,'feveredClause')) s+=':beat'+Math.ceil((actor.cooldowns.get('fevered_clause:'+inst.def.id)??0)*10);
    if (socketSpec(inst,'codicil')) s+=':fold'+Number(world.writInk.queued(actor,inst));
    if (hasCdRole) {
      const rem = actor.cooldowns.get(world.slotFaceOf(actor, inst).id) ?? 0;
      s += `:CD${rem > 0 ? Math.ceil(rem * 10) : 0}`;
    }
    if (hasSealsRole) {
      const u = world.unleashSealsOf(actor, inst);
      if (u) s += `:SL${u.count}/${u.max}`;
    }
    s += ';';
  }
  if (needsZoneCensus) {
    s += '|Z:';
    for (let i = 0; i < world.zones.length; i++) {
      const z = world.zones[i];
      if (z.caster === actor && (z.cursePatch || (z.toggled && z.follow))) {
        s += `${z.inst.def.id}:${z.cursePatch ? 1 : 0}:${z.toggled && z.follow ? 1 : 0},`;
      }
    }
  }
  if (needsBodyCensus) {
    const rootOwner = actor.owner ?? actor;
    let bodyHash = 0;
    let bodyCount = 0;
    for (let i = 0; i < world.actors.length; i++) {
      const a = world.actors[i];
      if (a.dead || (a.owner !== actor && a.owner !== rootOwner)) continue;
      bodyCount++;
      const sk = a.sourceSkillId ?? '';
      const ek = a.construct?.echoKey ?? '';
      bodyHash = (bodyHash * 31 + a.id + sk.length * 17 + ek.length * 13 + (a.summonOffspring ? 3 : 1)) | 0;
    }
    s += `|B:${bodyCount}:${bodyHash}`;
  }
  return s;
}

export function skillBarSupportMarks(world:World, actor:Actor, includeReadout = true) {
  if (!actor.supportPresentation) {
    let anySocketed = false;
    for (let i = 0; i < actor.skills.length; i++) {
      const inst = actor.skills[i];
      if (!inst) continue;
      if (inst.grafts?.length) { anySocketed = true; break; }
      for (let j = 0; j < inst.sockets.length; j++) {
        if (inst.sockets[j]) { anySocketed = true; break; }
      }
      if (anySocketed) break;
    }
    if (!anySocketed) return emptyBarSupports(actor.skills.length);
  }
  const stamp = buildBarSupportStamp(world, actor, includeReadout);
  let entry = barSupportMemo.get(actor);
  const slot = includeReadout ? entry?.full : entry?.bare;
  if (slot && slot.stamp === stamp) return slot.rows;
  const census = supportCensus(world);
  const rows = actor.skills.map(inst => inst ? supportMarks(world, actor, inst, census, includeReadout) : EMPTY_SUPPORT_MARKS);
  if (!entry) {
    entry = {};
    barSupportMemo.set(actor, entry);
  }
  if (includeReadout) entry.full = { stamp, rows };
  else entry.bare = { stamp, rows };
  return rows;
}
function addPopulationReadings(world:World,mark:SupportMark,view:ReturnType<typeof fittedView>,actor:Actor,inst:SkillInstance,census:ReturnType<typeof supportCensus>,includeReadout:boolean) {
  const d=view.def, host=inst.def.id;
  const population=(count:number,cap:number,readout:string,counter=d.presentation?.counter)=>{
    if (cap>0) addReading(mark,{counter,readout:includeReadout ? readout : '',meter:{count,cap}});
  };
  if (view.vein) population(census('family',actor.owner ?? actor,supportFamily.vein(host,d.id)),view.vein.cap,'Living brood from this vein',d.presentation?.populationCounter);
  if (d.corpseSpawn) {
    const hiveIdx=hostSockets(inst).filter(s=>!!s.def.corpseSpawn).findIndex(s=>s.def.corpseSpawn===d.corpseSpawn);
    if (hiveIdx>=0) population(census('family',actor,supportFamily.hive(host,hiveIdx>0?d.id:undefined)),d.corpseSpawn.max,'Living corpse summons');
  }
  if (d.dominate && socketSpec(inst,'dominate')===d.dominate)
    population(census('family',actor,supportFamily.dominate(host)),d.dominate.max,'Living dominated thralls');
  if (d.brood && instanceBrood(inst)===d.brood)
    population(census('family',actor,supportFamily.brood(d.brood.monsterId)),d.brood.max,'Living ailment brood of this kind');
  for (const proc of view.populations) {
    const fx=PROCS[proc].effect;
    if (fx.type==='summon' || fx.type==='birth') population(census('family',actor.owner ?? actor,supportFamily.proc(proc)),
      fx.type==='summon' ? fx.max : fx.birth.cap ?? CLUTCH_CFG.minionCap,'Living '+PROCS[proc].name+' summons');
  }
  const birth=d.birth && instanceBirth(inst)===d.birth ? d.birth : undefined;
  const summon=d.summon && instanceDelivery(inst).type==='construct' && instanceSummon(inst)===d.summon ? d.summon : undefined;
  if (birth || summon) {
    const spec=summon ?? {type:'summon' as const,count:1,monsterId:birth?.monsterId,maxActive:birth?.cap ?? CLUTCH_CFG.minionCap};
    population(census('primary',actor,host),summonCapacity(actor,inst,spec),'Living summons in this art’s roster');
    mark.nativeReadout='roster';
  }
  if (d.echo && !actor.construct && echoableSkill(inst,d.echo)) {
    const family=instanceEchoes(inst).find(row=>row.spec===d.echo);
    if (family) {
      const strike=d.echo.mode==='strike';
      const cap=echoCapacity(actor,inst,d.echo,family.key)*(strike ? strikeEchoFlights : 1);
      population(census('echo',actor,family.key),cap,strike?'Spirits in flight':'Stationed mirages');
    }
  }
  if (view.totem && !actor.construct && canPlantSkillTotem(inst) &&
      actor.sheet.get('castAsTotem',skillContextTags(inst.def),instanceMods(inst))>0)
    population(census('construct',actor,host),constructCapacity(actor,inst,graftConstructBaseCap),'Totems in this art’s roster');
  if (d.turret && instanceTurret(inst)===d.turret) {
    const delivery=instanceDelivery(inst);
    if (delivery.type==='ground' && (delivery.lingerDuration ?? 0)>0 && SKILLS[d.turret.castSkillId])
      population(census('construct',actor,host),constructCapacity(actor,inst,graftConstructBaseCap),'Living offering effigies');
  }
  if (d.curseField?.mode==='ground' && instanceCurseField(inst)===d.curseField)
    population(census('patch',actor,host),1,'Active cursed ground');
  const tags=skillContextTags(inst.def,grantedTags(inst)), extra=instanceMods(inst);
  if (view.mods.some(m=>m.stat==='writMaxCount' || m.stat==='constructMaxCount')) {
    const wSpec=instanceWrit(inst);
    if (wSpec) {
      const cap=Math.max(1,(wSpec.maxActive ?? WRIT_CFG.maxActive)+Math.round(actor.sheet.get('writMaxCount',tags,extra)+actor.sheet.get('constructMaxCount',tags,extra)));
      const count=world.unboundWrits.reduce((n,b)=>n+(b.caster===actor && b.inst?.def.id===host ? 1 : 0),0);
      population(count,cap,'Active Writs from this art');
    }
  }
  if (view.mods.some(m=>m.stat==='armatureMaxCount')) {
    const del=instanceDelivery(inst);
    if (del.type==='construct' && instanceArmature(inst)) {
      const cap=Math.max(1,(del.maxActive ?? 1)+Math.round(actor.sheet.get('armatureMaxCount',tags,extra))+Math.round(actor.sheet.get('constructMaxCount',tags,extra)));
      population(census('construct',actor,host),cap,'Active Armatures in this art’s roster');
    }
  }
  if (view.mods.some(m=>m.stat==='telluricMaxPoles') && instanceTelluric(inst)?.kind==='terrella') {
    const cap = Math.max(1,1 + Math.round(actor.sheet.get('telluricMaxPoles',tags,extra)));
    const count = [...world.magnetism.brands.values()].filter(b=>b.caster===actor && b.inst.def.id===host).length;
    population(count,cap,'Enemies carrying this Lodestar brand');
  }
  if (d.caparisonOutrider) {
    const cSpec=instanceCaparison(inst);
    if (cSpec?.kind==='steed' || hostSockets(inst).some(s=>s.def.revivalBridle)) {
      const cap=(cSpec?.extraSeats ?? 0)+hostSockets(inst).reduce((n,s)=>n+(s.def.caparisonOutrider?.extraSeats ?? 0),0);
      const count=world.actors.reduce((n,a)=>n+(!a.dead && a.owner===actor && a.mountId!==undefined &&
        a.sourceSkillId===inst.def.id && a.defId===d.caparisonOutrider!.outriderId ? 1 : 0),0);
      population(count,cap,'Mounted outriders');
    }
  }
  if (view.mods.some(m=>m.stat==='cultivarCap')) {
    const del=instanceDelivery(inst);
    const cul=instanceCultivar(inst);
    if (cul && (cul.kind==='bulb' || cul.kind==='espalier' || cul.kind==='censer' || cul.kind==='seedshot')) {
      const baseMax=cul.maxCultivars ?? (del.type==='construct' ? (del.maxActive ?? CULTIVAR_CFG.defaultMaxCultivars) : 2);
      const cap=cultivarCapacity(baseMax,Math.max(0,Math.round(actor.sheet.get('cultivarCap',tags,extra))),Math.max(0,Math.round(actor.sheet.get('constructMaxCount',tags,extra))));
      population(census('construct',actor,host),cap,'Active Cultivars in this art’s roster');
    } else if (del.type==='construct') {
      const cap=constructCapacity(actor,inst,del.maxActive ?? 1);
      population(census('construct',actor,host),cap,'Active Constructs in this art’s roster');
    }
  }
  if (view.mods.some(m=>m.stat==='leydenCap')) {
    const cap=world.maxLeydenChargesOf(actor,inst);
    population(actor.leydenCharges,cap,'Banked Leyden Charges in your orbiting vessel');
  }
}

const isClockModifier=(m:SupportDef['mods'][number])=>m.stat==='addedCooldown' || m.stat==='cooldownRecovery';
export function supportMarks(world:World, actor:Actor, inst:SkillInstance, census=supportCensus(world), includeReadout = true):SupportMark[] {
  if (actor.supportPresentation) return Object.hasOwn(actor.supportPresentation,inst.def.id) ? actor.supportPresentation[inst.def.id] : [];
  if (!inst.grafts?.length && !inst.sockets.some(Boolean)) return [];
  const serving=hostSockets(inst), bankOwner=useChargeSupport(inst,serving);
  const sockets=socketsWithGrafts(inst), out:SupportMark[]=[];
  for (let gi = 0; gi < sockets.length; gi++) {
    const gem = sockets[gi];
    if (!gem) continue;
    const d=gem.def, view=viewOf(gem), roles=view.roles, role=roles[0];
    const mark:SupportMark={id:d.id,name:d.name,color:d.color,role,roles,graft:!!inst.grafts?.includes(gem),serving:serving.includes(gem) && (!(d.requiresMechanisms?.length || d.rollBase || inst.def.castPolicy) || supportFitsOwnInst(d,inst,gem.rolled))};
    if (view.cut) mark.cut=view.cut;
    if (d.presentation?.counter) mark.counter=d.presentation.counter;
    if (!mark.serving) {
      if (supportFitsInst(d,inst,gem.rolled)) mark.routedTo='component';
      else if (crewSkillsServed(d,inst,world.summonCrewSkills(inst))) mark.routedTo='crew';
      out.push(mark);
      continue;
    }
    if (gem===bankOwner) mark.useBank=true;
    const last=inst.state?.supportFiredAt?.[d.id];
    if (last!==undefined && world.time>=last && world.time-last<SUPPORT_PULSE_SECONDS) {
      mark.fired=true;
      mark.pulse=inst.state?.supportPulses?.[d.id]??{at:last};
    }
    const use=inst.state?.supportUseAt;
    if (use!==undefined && world.time>=use && world.time-use<SUPPORT_LINK_SECONDS && gem.forwardScale!==0) mark.useAt=use;
    const facts = includeReadout ? [...view.lines] : null;
    if (facts) {
      for (const bank of view.banks) facts.push(chargeLabel(bank)+' held · '+(actor.charges.get(bank) ?? 0));
    }
    if (d.gate) {
      mark.lit=actor.gatesMet(inst);
      if (facts) facts.push(mark.lit?'Cast gates open':'Cast gated');
    }
    if (includeReadout && roles.includes('ammo') && instanceUseCharges(inst)) {
      const cap=actor.skillChargeCap(inst), held=actor.skillChargeState.get(inst.def.id)?.count ?? cap;
      mark.readout=held+' / '+cap+' charges';
    }
    const reading=(meter:SupportReading['meter'],readout:string)=>addReading(mark,{meter,readout:includeReadout ? readout : '',counter:d.presentation?.counter});
    if (d.feveredClause) {
      const left=actor.cooldowns.get('fevered_clause:'+inst.def.id)??0;
      reading({count:4-left,cap:4},left>0?'Next advance in '+left.toFixed(1)+'s':'Advance ready');
    }
    if (d.codicil) reading({count:Number(world.writInk.queued(actor,inst)),cap:1},'Waiting placement');
    if (d.selfStack && d.selfStack===instanceSelfStack(inst)) {
      const pile=world.selfStacksOf(inst);
      if (pile) reading({count:pile.count,cap:pile.max},'Art stacks');
    }
    if (facts && roles.includes('cooldown') && view.mods.some(isClockModifier)) {
      const remaining=actor.cooldowns.get(world.slotFaceOf(actor,inst).id) ?? 0;
      facts.push(remaining>0 ? 'Cooldown '+remaining.toFixed(1)+'s' : 'Cooldown ready');
    }
    if (roles.includes('seals')) {
      const seals=world.unleashSealsOf(actor,inst);
      if (seals) reading({count:seals.count,cap:seals.max},'Stored repeat seals');
    }
    if (d.chargeCost && (d.chargeCost===instanceChargeCost(inst) || d.chargeCost===instanceSideFeast(inst))) {
      const id=d.chargeCost.charge;
      reading({count:actor.charges.get(id) ?? 0,cap:actor.chargeCounterCap(id,inst)},includeReadout ? chargeLabel(id) : '');
      mark.fuelBank=id;
    }
    if (view.vein?.hits) reading({count:gem.gauge ?? 0,cap:view.vein.hits},'Hits toward next summon');
    if (d.trigger && d.trigger===instanceTrigger(inst)) {
      mark.lit=instanceTriggerArmed(inst);
      if (facts) facts.push(mark.lit?'Armed':'Disarmed');
      if (d.trigger.on==='damageTaken' || d.trigger.on==='statusApply') {
        const need=triggerBankThreshold(actor,inst,d.trigger)!;
        reading({count:inst.state?.trigAccum ?? 0,cap:d.trigger.on==='statusApply'?Math.ceil(need):need},
          d.trigger.on==='damageTaken' ? 'Damage taken toward cast' : 'Matching applications toward cast');
      }
    }
    if (d.meta && instanceMetas(inst).includes(d.meta)) {
      const action=SKILLS[d.meta.skillId], cost=action?.chargeCost;
      if (facts) facts.push(d.meta.label);
      if (cost) {
        const bank=cost.charge, gate=action.gate?.charge;
        const need=Math.max(typeof cost.amount==='number' ? cost.amount : 1,gate?.id===bank ? gate.amount : 0);
        addReading(mark,{counter:d.presentation?.counter,meter:{count:actor.charges.get(bank) ?? 0,cap:actor.chargeCounterCap(bank,inst)},
          threshold:need,readout:includeReadout ? action.name+' · '+need+' '+chargeLabel(bank)+' required' : ''});
        mark.fuelBank=bank;
      }
    }
    if (d.overcharge && instanceOvercharge(inst)===d.overcharge) {
      const cast=actor.casting?.inst===inst && actor.casting.mode==='overcharge' ? actor.casting : undefined;
      reading({count:cast?.stage ?? 0,cap:overchargeStageCap(actor,d.overcharge,skillContextTags(inst.def),instanceMods(inst))},'Banked overcharge stages');
    }
    if (d.throngSource?.kind==='gauge' && inst.def.throng) {
      reading({count:inst.state?.throngGauge ?? 0,cap:THRONG_CFG.gaugeCapacity},'Husk gauge on this art');
    }
    if (facts && d.ultimateGauge && instanceGauge(inst)===d.ultimateGauge) {
      const ge=actor.gaugeEff(inst);
      if (ge && ge.need>0) {
        const unitLabel=d.ultimateGauge.unit==='blood' ? 'Martyrdom gauge' : 'Soul gauge';
        facts.push(`${unitLabel} ${Math.floor(inst.state?.gauge ?? 0)} / ${Math.round(ge.need)}`);
      }
    }
    const channel=view.spool && instanceChannel(inst);
    if (channel && instanceDelivery(inst).type==='projectile' && channel.release?.pulses!==false) {
      const cast=actor.casting?.inst===inst && actor.casting.mode==='channel' ? actor.casting : undefined;
      const bank=channelSpoolBank(actor,cast?.channelTime ?? 0,cast?.hitSpool ?? 0,skillContextTags(inst.def),instanceMods(inst));
      const hit=view.spool==='channelHitSpool';
      reading({count:Math.min(bank.cap,hit ? bank.hit : bank.time),cap:bank.cap},
        includeReadout ? (hit?'Hit-fed':'Time-fed')+' windings · Combined bonus projectiles '+bank.total+' / '+bank.cap : '');
    }
    const host=inst.def.id;
    if (d.curseField?.mode==='follow' && instanceCurseField(inst)===d.curseField) {
      mark.lit=census('wornField',actor,host)>0;
      if (facts) facts.push(mark.lit?'Curse field sustained':'Curse field off');
    }
    if (view.hasPopulation) addPopulationReadings(world,mark,view,actor,inst,census,includeReadout);
    if (d.gather && gatheredCast(inst)===d.gather) {
      addReading(mark,{counter:d.presentation?.counter,meter:{count:(actor.brims?.get(host)?.fill ?? 0)*100,cap:100},
        threshold:(d.gather.minRelease ?? .15)*100,readout:includeReadout ? 'Stored cast (%)' : ''});
      mark.nativeReadout='brim';
    }
    if (d.shellGraft && instanceCastMode(inst)==='guard' && inst.def.guard && socketSpec(inst,'shellGraft')===d.shellGraft) {
      const shell=actor.shellGuard?.fromAura===host ? actor.shellGuard : undefined;
      const cap=shell?.max ?? d.shellGraft.max*actor.sheet.get('guardStrength',skillContextTags(inst.def),instanceMods(inst));
      addReading(mark,{counter:d.presentation?.counter,meter:{count:shell && !shell.broken ? shell.pool : 0,cap},
        readout:includeReadout ? (shell ? (shell.broken?'Rear carapace broken':'Rear carapace strength') : 'Rear carapace · guard lowered') : ''});
    }
    if (roles.includes('condition') && view.gates.length) {
      if (facts) {
        const active=view.gates.filter(m=>gateOpen(actor.sheet,m));
        mark.lit=active.length>0;
        const conditions=new Set(active.map(m=>m.when
          ? conditionLabel(m.when)
          : m.unless
            ? 'unless '+conditionLabel(m.unless)
            : m.gauge
              ? (m.gaugeAt!==undefined ? formatGaugeThreshold(m.gauge,m.gaugeAt) : gaugeLabel(m.gauge))
              : '').filter(Boolean));
        facts.push(mark.lit?'Active · '+[...conditions].join(', '):'Condition unmet');
      } else {
        mark.lit=view.gates.some(m=>gateOpen(actor.sheet,m));
      }
    }
    if (facts) {
      if (mark.readout) facts.unshift(mark.readout);
      if (facts.length) mark.readout=facts.join(' · ');
    } else {
      mark.readout = '';
    }
    out.push(mark);
  }
  return out;
}
/** A contributed property can change the silhouette at birth. Hit, chance
 * and expiry effects belong at their own later resolution sites. */
export function noteSupportShape(actor:Actor, inst:SkillInstance, now:number, site:SupportSite,
    tags:ReadonlySet<SkillTag>, applied:(stat:string)=>boolean):void {
  if (!inst.grafts?.length && !inst.sockets.some(Boolean)) return;
  for (const gem of hostSockets(inst)) {
    if (gem.forwardScale===0) continue;
    for (const m of viewOf(gem).mods) {
      if (!m.value || !applied(m.stat) || (m.tags && !m.tags.every(t=>tags.has(t))) || !gateOpen(actor.sheet,m)) continue;
      noteSupportFired(inst,[gem.def.id],now,site,m.stat);
      break;
    }
  }
}

/** Attribute a resolved stat-driven effect to its contributing skill-local modifiers. */
export function noteSupportStat(actor:Actor, inst:SkillInstance, stat:string, now:number, tags:ReadonlySet<SkillTag>=skillContextTags(inst),site?:SupportSite):string[]|undefined {
  const ids:string[]=[];
  for (const gem of hostSockets(inst)) {
    if (gem.forwardScale===0) continue;
    const applies=(m:SupportDef['mods'][number])=>m.stat===stat && m.value>0 &&
      (!m.tags || m.tags.every(t=>tags.has(t))) && gateOpen(actor.sheet,m);
    if (!viewOf(gem).mods.some(applies)) continue;
    ids.push(gem.def.id);
  }
  if (!ids.length) return;
  noteSupportFired(inst,ids,now,site,stat);
  return [...new Set(ids)];
}
/** A resolved socket mechanic lights the original skill face, including copied projectiles from that socket set. */
export function noteSocketEffect(owner: Actor, inst: SkillInstance | undefined, key: keyof SupportDef, now: number): void {
  if (!inst) return;
  const gem = hostSockets(inst).find(s => s.def[key]);
  if (!gem) return;
  const host = owner.skills.find(s => s?.def.id === inst.def.id && s.sockets === inst.sockets) ?? inst;
  noteSupportFired(host, [gem.def.id], now);
}
export function noteSupportFired(inst:SkillInstance, ids:readonly string[], now:number, site?:SupportSite, stat?:string):void {
  if (!ids.length) return;
  const state=inst.state ??= {};
  const recent=state.supportFiredAt ??= Object.create(null);
  const pulses=state.supportPulses ??= Object.create(null);
  for (const id of Object.keys(recent)) if (now-recent[id]>=SUPPORT_PULSE_SECONDS) {
    delete recent[id]; delete pulses[id];
  }
  for (const id of ids) {
    recent[id]=now;
    // Repeated ticks sustain the socket without constantly restarting its motion.
    const prev=pulses[id];
    if (!prev || now<prev.at || now-prev.at>=SUPPORT_PULSE_SECONDS*.65 || (site && prev.x===undefined))
      pulses[id]=site ? {at:now,x:site.pos.x,y:site.pos.y,tier:site.tier,stat} : {at:now,stat};
  }
}

/** At a successful resolution site use the same first-serving rule as socketSpec. */
export function noteSupportMechanic(inst:SkillInstance|undefined, key:keyof SupportDef, now:number, site?:SupportSite):void {
  if (!inst) return;
  for (const socket of hostSockets(inst)) if (socket.def[key]!==undefined) {
    if (socket.forwardScale!==0) noteSupportFired(inst,[socket.def.id],now,site);
    return;
  }
}
export type SupportPresentation = Record<string,SupportMark[]>;
export function copySupportPresentation(rows:SupportPresentation):SupportPresentation {
  return Object.fromEntries(Object.entries(rows).map(([id,marks])=>[id,marks.map(m=>{
    const copy={...m};
    if (m.pulse) copy.pulse={...m.pulse};
    if (m.cut) copy.cut={...m.cut};
    if (m.meter) copy.meter={...m.meter};
    if (m.extraReadings) copy.extraReadings=m.extraReadings.map(r=>({...r,meter:{...r.meter}}));
    return copy;
  })]));
}
export function supportCaption(mark:SupportMark):string {
  const amount=mark.meter ? Number(mark.meter.count.toFixed(2))+' / '+Number(mark.meter.cap.toFixed(2)) : undefined;
  const destination=mark.serving ? (mark.roles ?? [mark.role]).map(r=>SUPPORT_ROLES[r]).join(' / ')
    : mark.routedTo==='crew'?'Companion casts':mark.routedTo==='component'?'Component art':'Outside the host cast';
  return [mark.name+(mark.graft?' (graft)':''),destination,mark.readout,amount,...(mark.extraReadings ?? []).map(r=>r.readout+' · '+r.meter.count+' / '+r.meter.cap)].filter(Boolean).join(' · ');
}
