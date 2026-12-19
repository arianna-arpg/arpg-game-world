import { recoveryVisuals, recoverySource, type RecoveryPath } from '../engine/recoveryVisuals';
import { SKILLS } from './skills';
import { SUPPORTS } from './supports';
import { PROCS } from './procs';
import { STATUS_DEFS } from '../engine/status';
import { DAMAGE_TYPES } from '../engine/stats';
import { mendStyles, type MendArt } from '../engine/mendCue';
import { IMPACTS, type SymbolChannel } from '../engine/combatSymbols';

export interface SymbolSource {
  key:string;
  label:string;
  group:'Default'|'Art'|'Inscription'|'Effect'|'Damage type';
  mend?:MendArt;
  damageType?:string;
  quiet?:boolean;
}
const healingEffects = {thicket:'Briar thicket',arrival:'Summoning Mend',departure:'Minion death recovery',
  bond:'Guardian Bond',share:'Vampiric Share',script:'Enemy self-heal',echo:'Healing ground'};
const designs:Partial<Record<string,MendArt>>=mendStyles;
const title=(s:string)=>s[0].toUpperCase()+s.slice(1);

/** Build on opening, after content registration. Names are for display
 * only. A support has its own row if it actually provides a payout. */
export function symbolSources(channel:SymbolChannel):SymbolSource[]{
  const heal=channel==='healing';
  const rows:SymbolSource[]=[{key:channel,label:heal?'All healing':'All damage',group:'Default'}];
  const add=(key:string,label:string,group:SymbolSource['group'],mend?:MendArt,damageType?:string,quiet?:boolean)=>
    rows.push({key:channel+'/'+key,label,group,mend,damageType,quiet});
  if(heal){
    for(const key of Object.keys(recoveryVisuals) as RecoveryPath[]){
      if(key==='appliedMend'||key==='procHeal')continue; // proc or donor identity below
      const v=recoveryVisuals[key];
      add(recoverySource(key),v.label,'Effect',v.art,undefined,true);
    }
    for(const [id,name] of Object.entries(healingEffects))add('effect:'+id,name,'Effect',designs[id]);
    for(const support of Object.values(SUPPORTS)){
      const death=support.mods.some(m=>m.stat==='minionDeathHeal'||m.stat==='minionDeathHealFlat');
      if(support.healField||death)add('support:'+support.id,support.name,'Inscription',support.healField?designs.echo:designs.departure);
    }
  }else{
    for(const type of [...DAMAGE_TYPES,'untyped'])add('type:'+type,title(type),'Damage type',undefined,type);
    for(const e of Object.values(IMPACTS))add(e.source,e.name,'Effect',undefined,e.type);
    for(const [id,s] of Object.entries(STATUS_DEFS)){
      if(s.dotType||s.dischargeOnHit||s.lashOut||s.zapNearby||s.ruptureFx||s.ruptureOnEnd||s.armedCue||s.cullsAtLethal)add('effect:'+id,s.label,'Effect',undefined,s.dotType??s.element);
    }
  }
  for(const p of Object.values(PROCS)){
    const fx=p.effect;
    if(heal){
      if(fx.type==='heal'||(fx.type==='status'&&fx.onAppliedMend)){
        const v=fx.type==='heal'?recoveryVisuals.procHeal:recoveryVisuals.appliedMend;
        add('proc:'+p.id,p.name,'Effect',v.art,undefined,true);
      }
      if(fx.type==='delayedBurst'&&fx.healAllies)add('proc:'+p.id,p.name,'Effect',designs[p.id]);
    }else{
      const type=fx.type==='delayedBurst'?fx.damage?.type:fx.type==='burst'?fx.damage:
        fx.type==='status'?fx.onAppliedMend?.onHeal?.damage:undefined;
      if(type)add('proc:'+p.id,p.name,'Effect',undefined,type);
    }
  }
  // A proc can be granted by a passive or by an Inscription. List the
  // latter separately only when the proc itself issues this kind of payout.
  const effects=new Map(rows.map(r=>[r.key,r]));
  for(const support of Object.values(SUPPORTS)){
    const key='support:'+support.id;
    if(effects.has(channel+'/'+key))continue;
    for(const m of support.mods){
      if(!m.stat.startsWith('proc_'))continue;
      const receipt=effects.get(channel+'/proc:'+m.stat.slice(5));
      if(!receipt)continue;
      add(key,support.name,'Inscription',receipt.mend,receipt.damageType,receipt.quiet);
      break;
    }
  }
  for(const d of Object.values(SKILLS)){
    const delivery=d.delivery;
    if(heal){
      if(d.mendArt===false || !(d.effects.some(e=>e.type==='heal') ||
        (delivery.type==='aura'&&delivery.aura.pulse?.healAllies) || ('healBurst' in delivery && delivery.healBurst)))continue;
      const style=d.mendArt??designs[d.id]??mendStyles.mend;
      add('art:'+d.id,d.name,'Art',{...style,tint:style.tint??d.color},undefined,delivery.type==='ground');
    }else if(delivery.type==='summon' || d.baseDamage || d.effects.some(e=>e.type==='damage') || delivery.type==='aura'&&delivery.aura.enemyDps){
      add('art:'+d.id,d.name,'Art',undefined,Object.keys(d.baseDamage??{})[0]);
    }
  }
  return rows;
}
