// Loaded only by the full audit. Boot the same registered content as the combat probes.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { createRequire } from 'node:module';

export function combatInspection(root,rows=[]) {
  const require=createRequire(import.meta.url);
  require('tsx/cjs');
  require('../src/sim/arena.ts');
  const { STATUS_DEFS }=require('../src/engine/status.ts');
  const { statusPresentation }=require('../src/render/statusPresentation.ts');
  const { symbolSources }=require('../src/data/combatSymbolSources.ts');
  const { SKILLS }=require('../src/data/skills.ts');
  const sources=new Map();
  function at(file,needle,context,expression){
    if(!sources.has(file))sources.set(file,fs.readFileSync(path.join(root,file),'utf8').split(/\r?\n/));
    const lines=sources.get(file),index=lines.findIndex(l=>l.includes(needle));
    return {file,line:index<0?'—':index+1,context,expression:expression??lines[index]?.trim()??needle};
  }
  const groups=[];
  const section=(status,area,name,reason,suggestion,rows)=>{
    if(rows.length)groups.push({status,area,name,reason,suggestion,rows});
  };
  const world='src/engine/world.ts';
  const { recoveryVisuals }=require('../src/engine/recoveryVisuals.ts');
  const tracePath=path.join(root,'balance/reports/gameplay-text-audit/recovery-trace.json');
  const evidence=fs.existsSync(tracePath)?JSON.parse(fs.readFileSync(tracePath,'utf8')):{};
  // Existing feedback is deliberately retained. New calls without a
  // reviewed meter or a matching recipient remain in the inspection queue.
  const existing = {
    'Actor / updateTimers / landed · this':'Restoration stream · resource gain',
    'Actor / updateTimers · this':'Passive regeneration · life pool',
    'HANDLERS / heal / landed · actor':'Scripted self-heal · cross',
    'applyHitCore / healed · attacker':'Life on hit and leech · life flow',
    'World / updateGrabs · a':'Grip leech · life flow',
    'World / spawnMinion / got · ally':'Summoning Mend · bone',
    'World / applyRestore · target':'Immediate restoration · resource gain',
    'World / applyHeal / landed · target':'Direct healing · Art or caster crest',
    'World / resolveHit / gained · caster':'Siphon · life flow',
    'World / resolveHit / got · ally':'Vampiric Share · drop',
    'World / resolveHit / got · bonded':'Guardian Bond · link',
    'World / updatePendingBursts / healed · a':'Delayed healing · proc or Inscription',
    'World / runDeath / got · m':'Minion death recovery · wing',
    'World / update · applier':'Ongoing drain · life flow',
    'World / updateAuras · bearer':'Aura siphon · life flow',
    'World / updateAuras / landed · a':'Aura pulse · Art crest',
    'World / updateAltars · a':'Altar · restoration flash',
    'World / updateMinionMeta · eater':'Feeding · meal and resource gain',
    'World / updateZones / got · ally':'Consecrated Echo · cross and wave'
  };
  const heals=rows.filter(r=>r.category==='healing-path');
  for(const r of heals){
    const hit=evidence[r.file+':'+r.line];
    if(!hit)continue;
    if(!sources.has(r.file))sources.set(r.file,fs.readFileSync(path.join(root,r.file),'utf8').split(/\r?\n/));
    // A moved or edited call goes back into the inspection queue.
    if(hit.source!==sources.get(r.file)[r.line-1]?.trim())continue;
    const probes=hit.probes.filter(p=>p.paid>0);
    if(!probes.length)continue;
    const style=recoveryVisuals[r.recoveryKey];
    r.retained=!r.recoveryKey?existing[r.context+' · '+r.receiver]:undefined;
    r.proof=(style?style.label+' · '+style.art.shape+' / '+style.art.trim+' · ':r.retained?r.retained+' · ':'')+
      probes.map(p=>p.file+' × '+p.paid).join(', ');
  }
  const confirmed=heals.filter(r=>r.proof).length;
  console.log('Recovery routes with observed life gain',confirmed,'/',heals.length);
  const tested=label=>heals.some(r=>r.retained?.startsWith(label)&&r.proof?.includes('probe_recoveryPaths.ts'));
  if(tested('Consecrated Echo') && SKILLS.war_cry) section('recovery','Healing','War Cry and Battle Standard · Consecrated Echo',
    'War Cry plants the field at the cast position. Battle Standard plants it under the placed standard. The ground stays there when the caster moves.',
    'Watch the gold crosses brighten every half second. Only a wounded ally receiving life gets the smaller mark. The test also casts both Arts without the Inscription.',[
      at('src/data/supports.ts',"id: 'consecrated_echo'",'Inscription'),
      at(world,"!fieldAt && socketSpec(inst, 'healField')",'Self delivery'),
      at(world,"planted && socketSpec(inst, 'healField')",'Standard placement'),
      at('balance/probe_recoveryPaths.ts','const hosts=','All compatible Arts')]);
  if(tested('Direct healing') && SKILLS.sanctus_sentinel_host) section('recovery','Healing','Anointed Sentinels · caster recovery',
    'Both Sentinels arrive. The caster recovers 24% of maximum life once and loses up to three debuffs.',
    'At full life the cleanse still works. The Life orb shows a recovery crest only when the caster gains life.',[
      at('src/data/ultimatesPass7.ts',"id: 'sanctus_sentinel_host'",'Sanctus',SKILLS.sanctus_sentinel_host.description),
      at(world,'const selfMend =','Cast effects'),at('balance/probe_recoveryPaths.ts','single 24%','Caster test')]);
  const {TILESETS}=require('../src/data/tilesets.ts');
  const {DOODAD_VISUALS}=require('../src/data/doodadVisuals.ts');
  const {OCCURRENCES}=require('../src/engine/occurrences.ts');
  const {ARRIVAL_STYLES}=require('../src/data/arrivalArt.ts');
  const {FRONT_FINISH}=require('../src/data/frontArrival.ts');
  const {afflictionMotif,familyRim,AFFLICTION_CUE_CFG}=require('../src/data/afflictionCues.ts');
  const arrivals={
    springOccSite:[], driveOccSites:[], establish:[], wakeRousedResidents:[], reportFrontArrival:[]
  };
  const add=(owner,id,text,form,registry)=>{
    if(text)arrivals[owner].push({id,form,ok:!!form&&Object.hasOwn(registry,form)});
  };
  for(const [id,t] of Object.entries(TILESETS)){
    for(const lane of t.theme?.creep?.fronts??[])
      add('reportFrontArrival',id,lane.announce?.text,lane.arrival,FRONT_FINISH);
  }
  for(const [id,o] of Object.entries(OCCURRENCES)){
    const p=o.aftermath?.params;
    add('springOccSite',id,o.spring?.text,o.spring?.arrivalArt,ARRIVAL_STYLES);
    add('driveOccSites',id,o.telegraph?.text,o.telegraph?.arrivalArt,ARRIVAL_STYLES);
    add('establish',id,p?.notice,p?.noticeArt,ARRIVAL_STYLES);
    add('wakeRousedResidents',id,p?.wakeText,p?.wakeArt,ARRIVAL_STYLES);
  }
  const breaches=Object.values(DOODAD_VISUALS).filter(d=>d.painter==='breach');
  for(const r of rows){
    const cues=arrivals[r.context.split(' / ').at(-1)];
    if(r.category==='world-announcement'&&cues?.length){
      r.arrivalCoverage=cues.every(c=>c.ok);
      r.proof=cues.map(c=>c.id+' · '+(c.ok?c.form:'check arrival')).join(', ');
    }
    if(r.context==='breach'&&breaches.length)r.inactiveLabel=breaches.every(d=>!d.params?.label);
  }
  console.log('Announcements with registered art',Object.entries(arrivals).map(([k,a])=>k+' '+a.filter(c=>c.ok).length+'/'+a.length).join(', '));
  const states=new Map();
  for(const [id,s] of Object.entries(STATUS_DEFS)){
    if(s.beneficial)continue;
    const view=statusPresentation({id});
    const motif=view?.screen?.motif;
    const modifies=(...stats)=>s.mods?.some(m=>stats.includes(m.stat));
    const shared=s.forbidsTags?.length||s.immobilize||s.hardCC||s.scrambleChance||s.panic||s.invertMove||id==='seized'||id==='swallowed'
      ?'control':s.ruptureOnEnd||s.ruptureFx||s.zapNearby||s.lashOut||s.dischargeOnHit||s.buildup||s.propagateOnDeath||id==='glassbound'?'reaction':
        modifies('moveSpeed')?'movement':s.maxStacks>1?'stack':
        modifies('detectability','detectionRange','aiAimJitter','aiAimLead','accuracy')?'sight':
        modifies('healTaken','esRechargeRate','insightRegenPct')?'recovery':
        s.timeScale||modifies('traction','attackSpeed','castSpeed')?'pace':
        !s.mods?.length||s.weakSpot||s.smellsOfPrey?'marker':'soft';
    // Only vignettes get a fallback. Other kinds can opt into side art
    // while keeping their full-screen treatment.
    const edge=view?.screen?.kind==='vignette'?afflictionMotif(motif??'generic'):null;
    const family=edge?motif:AFFLICTION_CUE_CFG.specialDetails?view?.screen?.kind:undefined;
    const accent=AFFLICTION_CUE_CFG.familyDetails&&familyRim(id,family)
      ?afflictionMotif('detail:'+id).material:undefined;
    const group=!view?.glyph?'missing':!view.screen?'silent':edge===afflictionMotif('generic')?'generic':
      motif==='soft'?shared:edge?.material||accent?'material':'authored';
    if(!states.has(group))states.set(group,[]);
    states.get(group).push(at('src/engine/status.ts',id+': {',s.label,id+' · '+(motif??(edge?'generic':view?.screen?.kind??'disabled'))+(accent?' · '+accent.form:'')));
  }
  const statesGroup=(key,status,title,reason,note)=>{
    const rows=states.get(key);
    if(rows)section(status,'Debuffs',title+' · '+rows.length,reason,note,rows);
  };
  statesGroup('missing','first','No status glyph','The HUD has no registered shape.','Check the icon before adding another layer.');
  statesGroup('silent','verify','Screen cue disabled','An explicit opt-out can be intentional.','Check for a dedicated scene or body treatment.');
  statesGroup('generic','verify','Generic edge marks','These settings resolve to the generic edge shape. Check for an omitted or unregistered motif.',
    'Test pairs of ailments at once. Compare edge motion, damage cadence and immediate danger before increasing the visual weight.');
  statesGroup('material','covered','Distinct affliction edges','These material profiles draw at the sides of the affected player’s view.',
    'Check the paired clips for onset, coexistence and release. Floating amounts are disabled.');
  statesGroup('control','verify','Shared edges · cast and control restrictions',
    'These can change which actions a player can take. Each already has an icon.',
    'Check rejected actions, control recovery and any existing hotbar changes together.');
  statesGroup('reaction','verify','Shared edges · buildup and delayed effects',
    'Check thresholds, secondary hits and delayed releases. A permanent warning could imply the wrong timing.',
    'Compare a natural release with a cleanse. Only signal a consequence that actually fires.');
  statesGroup('movement','verify','Shared edges · movement changes',
    'The shared wash may be redundant beside terrain, fog or restraint art.',
    'Cross the boundary in each direction. Test overlapping movement effects before adding weight.');
  statesGroup('stack','verify','Shared edges · stacking penalties',
    'Stack counts remain available on the HUD. The current edge is shared.',
    'Check the first stack, maximum and loss of one stack. Keep useful numbers.');
  statesGroup('pace','verify','Shared edges · timing and traction','Changes to personal time, action speed or grip.',
    'Check a turn, a basic attack and a long cast. Leave the timing bar unobstructed.');
  statesGroup('recovery','verify','Shared edges · reduced recovery','Penalties to healing, Insight or shield recovery.',
    'Compare the resource display before and after a real recovery attempt.');
  statesGroup('sight','verify','Shared edges · visibility and aim','Cover, detection and targeting have different beneficiaries.',
    'Compare the hunter and the hidden target. Check which effects can actually affect a player.');
  statesGroup('marker','verify','Shared edges · marks and carriers','These can signal targeting, an interaction with another Art or a change in terrain.',
    'Check the actual recipient and follow-up event. A mark on a creature may already read clearly on its body or life bar.');
  statesGroup('soft','verify','Shared edges · other modifiers','These share light shading alongside an existing status icon.',
    'Check the affected stat in action. Keep the quiet treatment where the existing cue is sufficient.');
  statesGroup('authored','verify','Specialized screen motifs','These effects have HUD glyphs and existing treatments outside the individual edge comparisons.',
    'Check the transitions from Chill to Frozen, Faintness to Swoon, Petrifying to Petrified and Harrowing to Horrified. Compare Blind, Stun and Widdershins with other effects active. Preserve motion preferences.');
  for(const channel of ['healing','damage']){
    const rows=symbolSources(channel).slice(1);
    const counts=new Map();
    for(const row of rows)counts.set(row.group,(counts.get(row.group)??0)+1);
    section('keep','Wardrobe',channel==='healing'?'Healing bindings':'Damage bindings',
      [...counts].map(([name,n])=>name+' × '+n).join('   ·   '),
      'These are available choices. A selected Art must actually issue a payout. A mixed total falls back to the shared setting.',
      [at('src/data/combatSymbolSources.ts','function symbolSources','Combat symbols',channel+' · '+rows.length+' overrides available')]);
  }
  return groups;
}

// Optional read-only comparison against the local Git tracking ref. No checkout,
// fetching or indexing. Keep added and moved lines separate from local results.
export function compareMain(root){
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:32*1024*1024});
  const ref=git('rev-parse','--verify','origin/main^{commit}').trim();
  const context='origin/main @ '+ref.slice(0,8);
  const patch=git('diff','--no-ext-diff','--no-textconv','--unified=0','HEAD..'+ref,'--','src');
  const readouts=[],hud=[],messages=[];
  let file='',line=0;
  for(const s of patch.split('\n')){
    if(s.startsWith('+++ b/')){file=s.slice(6);continue;}
    if(s.startsWith('@@ ')){line=Number(s.match(/\+(\d+)/)?.[1]);continue;}
    if(s.startsWith('-')||!line)continue;
    if(s.startsWith('+')){
      const method=s.match(/\.(damageText|healBy|fillText|strokeText|notice|cry|queueSpeech|text|announce)\(/)?.[1];
      if(method && !s.includes('res.text()')){
        const group=['damageText','healBy'].includes(method)?readouts:['fillText','strokeText'].includes(method)?hud:messages;
        group.push({context,file,line,expression:s.slice(1).trim()});
      }
    }
    if(s.startsWith('+')||s.startsWith(' '))line++;
  }
  return [['Payouts and recovery',readouts,'Check new Art IDs, secondary damage and self-heals against the symbol bindings.'],
    ['HUD and labels',hud,'Compare objective labels, names and the XP blessing against the current HUD.'],
    ['Queued messages',messages,'Check the Mu and Leyden comparisons before carrying forward any older captions.']]
    .filter(([,rows])=>rows.length)
    .map(([name,rows,suggestion])=>({status:'revision',area:'Integration',name:name+' · '+context,rows,suggestion,
      reason:'Added or moved lines since the combat-art base. These may overlap existing work. The local game tests did not run on this revision.'}));
}
