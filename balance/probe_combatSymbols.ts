// node --import tsx balance/probe_combatSymbols.ts
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { makeAccount, serializeAccount, deserializeAccount } from '../src/meta/account';
import { equipCombatSymbol, equipCosmetic, settleCosmetics, sanitizeCosmetics, sanitizeCosmeticLoadout } from '../src/meta/cosmetics';
import { COSMETICS } from '../src/engine/cosmetics';
import { IMPACTS, symbolsFor, dressedMend, hasSymbol, hasNumbers } from '../src/engine/combatSymbols';
import { symbolSources } from '../src/data/combatSymbolSources';
import { DamageTextBursts, type DamageTextPopup } from '../src/world/damageText';
import { damageIdentity } from '../src/render/vis/combatSymbols';
import { makeSimWorld } from '../src/sim/arena';
import { seedGlobalRandom } from '../src/sim/rng';
import { serializeSnapshot,applySnapshot } from '../src/net/snapshot';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { PROCS } from '../src/data/procs';
import { STATUS_DEFS } from '../src/engine/status';
import { statusPresentation } from '../src/render/statusPresentation';
import { runAIActions } from '../src/engine/aiActions';
import { makeSkillInstance } from '../src/engine/skills';
import type { Actor } from '../src/engine/actor';
import { feedingCueState } from '../src/engine/feedingCues';

const a=makeAccount(),symbols=Object.values(COSMETICS).filter(d=>d.slot==='combatSymbol');
const heal=symbolSources('healing'),damage=symbolSources('damage');
const sources=new Set([...heal,...damage].map(r=>r.key));
assert.equal(sources.size,heal.length+damage.length);
for(const impact of Object.values(IMPACTS))assert(sources.has('damage/'+impact.source));
for(const id of ['impaled','impaled_cold','impaled_fire','fulgur_brand'])assert(sources.has('damage/effect:'+id),id);
assert(hasSymbol(symbolsFor(undefined,'healing')) && hasNumbers(symbolsFor(undefined,'healing')));
assert(!hasSymbol(symbolsFor(undefined,'damage')) && hasNumbers(symbolsFor(undefined,'damage')));
assert(equipCosmetic(a,'skillSkin','starlit_skills','mend'));
const old=structuredClone(a.cosmetics.loadout);
assert(!equipCosmetic(a,'combatSymbol','symbol_leaf'));
assert(!equipCombatSymbol(a,'healing',{mode:'paired',look:'symbol_crown'}));
assert(!equipCombatSymbol(a,'damage/art:fireball',{mode:'symbol',look:'moon_glass'}));
assert(equipCombatSymbol(a,'healing',{mode:'paired',look:'symbol_leaf'}));
assert(equipCombatSymbol(a,'healing/art:mend',{mode:'symbol'}));
assert(equipCombatSymbol(a,'healing/support:last_rites',{mode:'hidden'}));
assert(equipCombatSymbol(a,'damage/type:fire',{mode:'symbol',look:'symbol_ember'}));
assert(equipCombatSymbol(a,'damage/art:fireball',{mode:'number'}));
assert.deepEqual(old,a.cosmetics.loadout);
assert.deepEqual(sanitizeCosmeticLoadout({slots:{combatSymbol:'symbol_leaf'}}).slots,{});
assert.equal(sanitizeCosmetics({symbolPrefs:{healing:{mode:'bad'},'damage/art:a':{mode:'hidden',look:'symbol_bone'},
  constructor:{mode:'paired'}}}).symbolPrefs,undefined);
settleCosmetics(a,{zones_explored:20,'quest_done:test':1});
for(const def of symbols)assert(equipCombatSymbol(a,'damage/type:cold',{mode:'symbol',look:def.id}),def.name);
assert.deepEqual(settleCosmetics(a,{zones_explored:20,'quest_done:test':1}),[]);
const b=deserializeAccount(serializeAccount(a))!,prefs=b.cosmetics.symbolPrefs;
assert.deepEqual(prefs,a.cosmetics.symbolPrefs);
assert.equal(symbolsFor(prefs,'healing','art:mend').look,undefined);
assert.equal(symbolsFor(prefs,'damage','art:fireball','fire').mode,'number');
assert.equal(symbolsFor(prefs,'damage','art:any','fire').mode,'symbol');
assert.equal(symbolsFor(prefs,'healing','support:last_rites').mode,'hidden');
assert(equipCombatSymbol(b,'healing/art:mend'));
assert.equal(symbolsFor(prefs,'healing','art:mend').look,'symbol_leaf');
const bursts=new DamageTextBursts();
const hit=(name:string,time:number):DamageTextPopup=>({life:1,maxLife:1,size:10,pos:{x:0,y:0},color:'#fff',text:'5',
  damage:bursts.record(11,5,time,{x:0,y:0},name,{symbolSource:'art:'+name,type:'fire'})});
hit('fireball',1);
const one=hit('fireball',1.02),mixed=hit('cleave',1.05);
assert.equal(damageIdentity(one,true,false).source,'art:fireball');
assert.equal(damageIdentity(mixed,true,false).source,undefined);
assert.equal(damageIdentity(mixed,true,true).source,'art:cleave');
console.log('PASS unlocks, load/save, independent modes, invalid data, inheritance and mixed totals');

const {stage,arts,extras}=createRequire(import.meta.url)('./mend-stage.cjs') as {
  arts:string[];extras:Record<string,string>;stage:(w:ReturnType<typeof makeSimWorld>,at:object,key:string,kit:object)=>{
    frame:(i:number)=>void;tracked:Actor[];a:Actor;
  }
};
const reset=seedGlobalRandom(441);
const seen=new Set<string>(),silent=new Set<string>();
try{
  for(const key of [...arts,...Object.keys(extras)]){
    const w=makeSimWorld('warrior',2951),s=stage(w,{x:820,y:740},key,{SKILLS,SUPPORTS,PROCS,makeSkillInstance,runAIActions});
    for(let i=0;i<48;i++){
      s.frame(i);
      for(const t of w.texts){
        if(t.kind==='healing'){
          assert(t.symbolSource && sources.has('healing/'+t.symbolSource),key+' '+t.symbolSource);
          seen.add(t.symbolSource);
        }
        if(t.damage?.symbolSource)assert(sources.has('damage/'+t.damage.symbolSource),t.damage.symbolSource);
      }
      for(const actor of s.tracked){
        const m=actor.mendCue;
        if(!m)continue;
        assert(m.symbolSource && sources.has('healing/'+m.symbolSource),key);
        if(m.quiet)silent.add(m.symbolSource);
        assert.equal(dressedMend(m,{healing:{mode:'number'}}),undefined);
        assert.equal(dressedMend(m,{healing:{mode:'symbol',look:'symbol_ember'}})?.shape,'flame');
      }
      if(i===12 && key==='departure'){
        assert.equal(s.a.mendCue?.symbolSource,'support:last_rites');
        const next=serializeSnapshot(w,1),client=makeSimWorld('warrior',209);
        applySnapshot(client,next);
        const m=feedingCueState(client.actors[next.actors.findIndex(r=>r.id===s.a.id)]).mend;
        assert.equal(m?.symbolSource,'support:last_rites');
        assert.equal(client.texts.find(t=>t.kind==='healing')?.symbolSource,m?.symbolSource);
        assert(!dressedMend(m,prefs));
        assert(dressedMend(m,undefined));
      }
    }
  }
  // Track a compatible self-cast separately from the area-cast control.
  for(const id of ['war_cry','challenging_shout']){
    const w=makeSimWorld('warrior',2951);
    const p=w.player,inst=makeSkillInstance(SKILLS[id],1,5);
    inst.sockets[0]={def:SUPPORTS.consecrated_echo,level:1};
    p.life=p.maxLife()*.3;
    const run=w as unknown as {executeSkill:(a:Actor,inst:ReturnType<typeof makeSkillInstance>,aim:Actor['pos'],opts:{noCooldown:true,noRepeat:true})=>void};
    run.executeSkill(p,inst,p.pos,{noCooldown:true,noRepeat:true});
    let paid=false;
    for(let i=0;i<96;i++){
      w.update(1/48);
      paid ||= p.mendCue?.symbolSource==='support:consecrated_echo';
    }
    assert(paid,id+' did not pay Consecrated Echo');
  }
  // Delayed payouts may survive a bar change. The owner of the trigger
  // must travel with the burst even when the original sockets are gone.
  for(const row of heal.filter(r=>(r.key.includes('/proc:') && PROCS[r.key.split(':')[1]].effect.type==='delayedBurst')||r.key==='healing/support:sainted_ash')){
    const w=makeSimWorld('warrior',2951);
    const a=w.player; a.life=.35*a.maxLife();
    const source=row.key.slice(8),id=source.split(':')[1];
    const cast=w as unknown as {executeProc:(proc:typeof PROCS[string],caster:Actor,inst:null,target:Actor,depth:number,aim:undefined,ids?:string[])=>void};
    cast.executeProc(PROCS[id],a,null,a,0,undefined,source.startsWith('support:')?[id]:undefined);
    for(let i=0;i<40;i++)w.update(1/48);
    assert.equal(a.mendCue?.symbolSource,source,source);
    assert(w.texts.some(t=>t.kind==='healing'&&t.symbolSource===source),source);
    if(id==='sainted_ash')assert(sources.has('damage/'+source));
    seen.add(source);
  }
}finally{reset()}
assert(seen.has('support:consecrated_echo')&&seen.has('support:last_rites'));
console.log('PASS live delivery IDs, healing cues, peer identity and viewer-specific overrides');
const debuffs=Object.entries(STATUS_DEFS).filter(([,s])=>!s.beneficial);
const missing=debuffs.filter(([id])=>!statusPresentation({id})?.glyph).map(([id])=>id);
const soft=debuffs.filter(([id])=>['generic','soft'].includes(statusPresentation({id})?.screen?.motif??'')).map(([id])=>id);
const groups=(rows:typeof heal)=>Object.fromEntries([...new Set(rows.map(r=>r.group))].map(g=>[g,rows.filter(r=>r.group===g).length]));
console.log(JSON.stringify({healing:groups(heal),damage:groups(damage),seen:seen.size,silent:[...silent],
  noMend:heal.slice(1).filter(r=>!seen.has(r.key.slice(8))&&!silent.has(r.key.slice(8))).map(r=>r.key),
  debuffs:debuffs.length,missing,soft}));
