import {COMBO_RULES} from '../data/combos';
import {PROCS, type ProcDef, type ProcEffect} from '../data/procs';
import {SKILLS} from '../data/skills';
import {chargeSingularLabel} from './charges';
import {STATUS_DEFS} from './status';
import {compileItemMods} from './itemgen';
import {conditionLabel, formatModLine, formatSkillTag, type ItemInstance} from './items';
import {victimConditionLabel} from './victim';
import type {Modifier} from './stats';

/** Reference limits affect inspection only, never a proc's execution. */
export const PROC_REFERENCE_CFG = {maxEntries:6,maxCharacters:640,maxNameCharacters:80};
const n=(v:number)=>String(Math.round(v*100)/100), pct=(v:number)=>n(v*100)+'%';
const sec=(v:number)=>n(v)+(v===1?' second':' seconds');
const poolName=(r:string)=>r==='es'?'energy shield':words(r);
const words=(s:string)=>s.replace(/_/g,' ').replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase();
const clipped=(s:string,max:number)=>{const chars=[...s];return chars.length>max?chars.slice(0,max-1).join('')+'…':s;};
const amount=(flat?:number,fraction?:number,pool='maximum life')=>
 [flat?n(flat):'',fraction?pct(fraction)+' of '+pool:''].filter(Boolean).join(' + ')||'0';
const scale=(base:number,perLevel:number)=>n(base)+(perLevel?' + '+n(perLevel)+' per character level':'');
const triggers:Record<ProcDef['trigger'],string>={
 hit:'When your hit lands',kill:'When you kill an enemy',collision:'When your knockback hits a wall',
 statusApply:'When you apply a status',block:'When you block',evade:'When you evade',
 esBreak:'When your energy shield breaks',esRechargeStart:'When energy shield starts recharging',esFilled:'When energy shield fills',wardBreak:'When your ward breaks',
 poiseBreakDealt:"When you break an enemy's poise",poiseBroken:'When your poise breaks',poiseBracket:'When your poise crosses a threshold',
 poiseRearmed:'When your poise recovers',chargeGain:'When you gain a charge',buffGain:'When you gain a buff',orbPickup:'When you collect an orb',
 surface:'When you break a brittle surface',hurt:'When a hit hurts you',miss:'When an enemy evades your hit',foiled:'When an enemy blocks your hit',
 cast:'When you use an art',condition:'When the required condition begins',pulse:'Periodically',minionDeath:'When your minion dies',
 heal:'When you are healed',lastGasp:'When last gasp saves you',struck:'When an unblocked hit connects with you',
};
const procEffectMemo = new WeakMap<ProcEffect, string>();
const procRefMemo = new WeakMap<ProcDef, { stamp: string; text: string }>();

/** Base payload, not predicted damage: defenses, proc power and live context still apply. */
export function procEffectReference(e:ProcEffect):string{
 const cached = procEffectMemo.get(e);
 if (cached !== undefined) return cached;
 const text = computeProcEffectReference(e);
 procEffectMemo.set(e, text);
 return text;
}
function computeProcEffectReference(e:ProcEffect):string{
 switch(e.type){
  case 'extraHit':return 'Repeats the hit on its target at '+pct(e.damageScale)+' art damage.';
  case 'explosion':return 'The hit explodes around its target at '+pct(e.damageScale)+' art damage (radius '+n(e.radius)+').';
  case 'arc':return 'The hit chains to '+n(e.hops)+' fresh target'+(e.hops===1?'':'s')+' at '+pct(e.damageScale)+' art damage (range '+n(e.range)+').';
  case 'displace':return (e.force<0?'Pulls the target toward you':'Pushes the target away')+' with '+n(Math.abs(e.force))+' force.';
  case 'collisionDamage':return 'A target stopped by a wall takes '+pct(e.damageScale)+' art damage.';
  case 'gainCharge':return 'Grants '+n(e.amount)+' '+chargeSingularLabel(e.charge)+' charge'+(e.amount===1?'':'s')+' (up to '+n(e.max)+').';
  case 'buff':{
   const b=e.buff,mods=(b.mods??[]).map(m=>formatModLine(m,m.value));
   return (mods.join('; ')||'Grants '+words(b.id))+'. Lasts '+sec(b.duration)+'.'
    +(b.maxStacks?' Up to '+n(b.maxStacks)+' stack'+(b.maxStacks===1?'':'s')+'.':'')
    +(b.consumeOn?' A stack is spent on '+words(b.consumeOn.on)+(b.consumeOn.tags?.length?' with '+b.consumeOn.tags.map(formatSkillTag).join(', ')+' arts':'')+'.':'');
  }
  case 'status':return 'Applies '+(STATUS_DEFS[e.status]?.label??words(e.status))+' to the target.';
  case 'heal':return 'Heals you for '+amount(e.flat,e.pctMax)+'.';
  case 'restore':{
   const p=poolName(e.resource);
   const body=e.pctMax?amount(e.flat,e.pctMax,'maximum '+p):(n(e.flat??0)+' '+p);
   return 'Restores '+body+'.'+(e.resetEsDelay?' Starts energy-shield recharge immediately.':'');
  }
  case 'burst':return 'Deals '+scale(e.base,e.perLevel)+' '+e.damage+' damage around you (radius '+n(e.radius)+').';
  case 'delayedBurst':return 'After '+sec(e.delay)+', a burst at '+(e.at==='self'?'your position':'the target')+' (radius '+n(e.radius)+')'
    +(e.damage?' deals '+scale(e.damage.base,e.damage.perLevel)+' '+e.damage.type+' damage':'')
    +(e.healAllies?(e.damage?' and':'')+' heals allies for '+scale(e.healAllies.base,e.healAllies.perLevel):'')+'.';
  case 'ward':return e.sacrificeCurrentLifeFrac
    ? 'Sacrifices '+pct(e.sacrificeCurrentLifeFrac)+' of current life to grant '+n(e.sacrificeWardMult??1)+'× that much ward'+(e.flat||e.pctMaxLife?' plus '+amount(e.flat,e.pctMaxLife):'')+'.'
    : 'Grants ward equal to '+amount(e.flat,e.pctMaxLife)+'.';
  case 'fortify':return 'Grants endurance equal to '+amount(e.flat,e.pctMaxLife)+'.';
  case 'summon':return 'Summons a companion for '+sec(e.duration)+' (up to '+n(e.max)+').';
  case 'birth':return 'Calls offspring '+(e.at==='self'?'at your position':'at the landing point')+'.'
    +(e.birth.cap!==undefined?' Base capacity: '+n(e.birth.cap)+'.':'')
    +(e.birth.duration!==undefined?' Summoned lifespan: '+sec(e.birth.duration)+'.':'');
  case 'vent':return 'Creates '+words(e.bank)+' for '+sec(e.duration)+' (radius '+n(e.radius)+').';
  case 'kindle':return 'Creates a '+words(e.kind)+' lightwell.';
  case 'cooldown':{
   const scope=e.skills?.length?'for '+e.skills.map(id=>SKILLS[id]?.name??words(id)).join(', ')
    :e.tags?.length?'for '+e.tags.map(formatSkillTag).join(', ')+' arts':'for active arts';
   return e.reset?'Resets cooldowns '+scope+'.'
    :'Reduces cooldowns '+scope+' by '+[e.seconds?sec(e.seconds):'',e.fraction?pct(e.fraction)+' of remaining time':''].filter(Boolean).join(' and ')+'.';
  }
  case 'cleanse':return 'Cleanses '+[e.hardCC?'hard crowd control':'',e.afflictions?'damaging ailments':'',e.statuses?.length?e.statuses.map(s=>STATUS_DEFS[s]?.label??words(s)).join(', '):''].filter(Boolean).join(', ')+'.';
  case 'removeBuff':return 'Removes '+[e.buff].flat().map(words).join(', ')+'.';
  case 'cast':{
   const sName=SKILLS[e.cast.skillId]?.name??words(e.cast.skillId);
   const cnt=e.cast.count[0]===e.cast.count[1]?(e.cast.count[0]>1?n(e.cast.count[0])+'× ':'')
    :n(e.cast.count[0])+'–'+n(e.cast.count[1])+'× ';
   return 'Triggers '+cnt+(e.cast.own?'your ':'')+sName+(e.cast.at==='self'?' at your position':' at the target')+'.';
  }
 }
}
export function procReference(def:ProcDef):string{
 const stamp = `${def.trigger}|${def.every ?? ''}|${def.condition ?? ''}|${def.icd ?? ''}|${def.ppm ?? ''}|${def.oncePerCast ? 1 : 0}|${def.minionCarry ? 1 : 0}|${def.description ?? ''}|${def.rollTop ?? ''}|${def.hitType ?? ''}`;
 const cached = procRefMemo.get(def);
 if (cached && cached.stamp === stamp) return cached.text;
 const effect=def.description??procEffectReference(def.effect);
 const statusNames=def.status?[def.status].flat().map(s=>STATUS_DEFS[s]?.label??words(s)).join(' or '):'';
 const chargeNames=def.charge?[def.charge].flat().map(chargeSingularLabel).join(' or '):'';
 const buffNames=def.buff?[def.buff].flat().map(words).join(' or '):'';
 const orbNames=def.orb?[def.orb].flat().map(words).join(' or '):'';
 const head=def.trigger==='pulse'?'Every '+sec(def.every??0)
  :def.trigger==='condition'?'When '+(def.condition?conditionLabel(def.condition):'the required condition')+' begins'
  :def.trigger==='statusApply'&&statusNames?'When you apply '+statusNames
  :def.trigger==='chargeGain'&&chargeNames?'When you gain '+chargeNames+' charges'
  :def.trigger==='buffGain'&&buffNames?'When you gain '+buffNames
  :def.trigger==='orbPickup'&&orbNames?'When you collect a '+orbNames+' orb'
  :triggers[def.trigger];
 const scope=[
  head,
  def.skills?.length?'only '+def.skills.map(id=>SKILLS[id]?.name??words(id)).join(', '):'',
  def.tags?.length?'with '+def.tags.map(formatSkillTag).join(', ')+' arts':'',
  def.when?conditionLabel(def.when):'',def.unless?'unless '+conditionLabel(def.unless):'',
  def.requireStatus?'requires '+[def.requireStatus].flat().map(s=>STATUS_DEFS[s]?.label??words(s)).join(' or '):'',
  def.requireBuff?'requires '+[def.requireBuff].flat().map(words).join(' or '):'',
  def.vs?.length?def.vs.map(v=>victimConditionLabel(v)).join(' and '):'',
  def.noCrit?'non-critical hits only':'',def.crit?'critical hits only':'',
  statusNames&&def.trigger!=='statusApply'?'status: '+statusNames:'',
  chargeNames&&def.trigger!=='chargeGain'?'charge: '+chargeNames:'',
  buffNames&&def.trigger!=='buffGain'?'buff: '+buffNames:'',
  orbNames&&def.trigger!=='orbPickup'?'orb: '+orbNames:'',
  def.bracket!==undefined?'poise threshold: '+[def.bracket].flat().map(pct).join(' or '):'',
  def.rollTop?'damage rolls in the top '+pct(def.rollTop):'',
  def.hitType?'dominant '+def.hitType+' damage':'',
  def.receivedTypes?.length?'incoming '+def.receivedTypes.join(', ')+' damage':'',
 ].filter(Boolean).join(' · ');
 const text = scope+'. '+effect+(def.icd?' Cooldown: '+sec(def.icd)+'.':'')+(def.oncePerCast?' Simultaneous hits share one trigger.':'')+(def.ppm?' Base rate: '+n(def.ppm)+' per minute.':'')+(def.minionCarry?' Also rolls when your minions hit.':'');
 procRefMemo.set(def, { stamp, text });
 return text;
}
export interface TriggerReference { key:string; name:string; text:string }
export function modTriggerReferences(mods:readonly Modifier[]):TriggerReference[]{
 const out:TriggerReference[]=[],seen=new Set<string>();
 for(const m of mods){
  if(m.kind!=='flat'||m.value<=0||seen.has(m.stat))continue;
  seen.add(m.stat);
  if(m.stat.startsWith('proc_')){
   const def=PROCS[m.stat.slice(5)],text=def&&procReference(def);
   if(def&&text)out.push({key:'proc/'+def.id,name:clipped(def.name,PROC_REFERENCE_CFG.maxNameCharacters),text:clipped(text,PROC_REFERENCE_CFG.maxCharacters)});
  }else if(m.stat.startsWith('combo_')){
   const def=COMBO_RULES[m.stat.slice(6)],text=def&&(def.detail??def.blurb);
   if(def&&text)out.push({key:'combo/'+def.id,name:clipped(def.name,PROC_REFERENCE_CFG.maxNameCharacters),text:clipped(text,PROC_REFERENCE_CFG.maxCharacters)});
  }
 }
 return out.slice(0,PROC_REFERENCE_CFG.maxEntries);
}
export function itemProcReferences(item:ItemInstance):TriggerReference[]{
 return modTriggerReferences(compileItemMods(item));
}
