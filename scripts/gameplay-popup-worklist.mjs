import { remainingGroups } from './gameplay-popup-groups.mjs';

// A point-in-time comparison, kept distinct from the current source scan.
const otherRevision=[
  {area:'Combat',name:'Leyden charge outcome',reason:'Main used three captions. The combo slot now shows a closed circuit, a tipping vessel or a broken connection.',
    suggestion:'The 40 Leyden pairs cover both spenders across five elements, including ten charges and Reserve Vessel.',
    file:'src/engine/world.ts',line:39044,expression:'Charged · Reserve charge · Base strike'},
  {area:'Exploration',name:'Mu guest class selection',reason:'The class name stays above the vessel. A thread and a crest now show which guest changed form.',
    suggestion:'The 44 guest pairs cover all 39 classes, walking away, returning, two simultaneous choices and the host’s independent request.',
    file:'src/engine/scenes.ts',line:1219,expression:'nextCls.name'}
];

const labels={traced:'Shared handlers checked',recovery:'Recovery',data:'Authored fields',first:'Start here',reuse:'Reuse a cue',verify:'Check trigger',keep:'Keep text',covered:'Already covered or inactive',hooks:'Shared handlers',revision:'Main comparison'};
function browse(){
  const $=id=>document.getElementById(id);
  const {groups,labels,start,directCount}=JSON.parse($('inventory').textContent);
  const selected=new Set();
  const storeKey='hollow-wake.popup-picks.1';
  try{for(const key of JSON.parse(localStorage.getItem(storeKey)||'[]'))if(groups.some(g=>g.name===key))selected.add(key);}catch{}
  const element=(tag,cls,text)=>{
    const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;
  };
  const direct=groups.map(g=>({...g,rows:g.rows.filter(r=>r.direct)})).filter(g=>g.rows.length);
  const filters={all:'All groups',...(directCount?{direct:'Direct text'}:{}),...labels,saved:'Shortlist'};
  let mode=Object.hasOwn(filters,location.hash.slice(1))?location.hash.slice(1):start;
  const matches=(g,k)=> k==='all'||k==='direct'&&g.rows.some(r=>r.direct)||g.status===k||k==='saved'&&selected.has(g.name);
  const areas=[...new Set(groups.map(g=>g.area))].sort();
  for(const a of areas)$('area').add(new Option(a,a));
  const actions={};
  for(const [key,label] of Object.entries(filters)){
    const b=element('button',key,label);b.type='button';
    b.onclick=()=>{mode=key;try{history.replaceState(null,'','#'+key);}catch{}render();};
    actions[key]=b;$('filters').append(b);
  }
  function counts(){
    for(const [key,b] of Object.entries(actions)){
      b.setAttribute('aria-pressed',String(mode===key));
      b.textContent=filters[key]+'  '+groups.filter(g=>matches(g,key)).length;
    }
  }
  function render(){
    counts();
    const term=$('q').value.toLowerCase().trim(),area=$('area').value;
    const rows=(mode==='direct'?direct:groups).filter(g=>matches(g,mode)&&(!area||area===g.area)&&(!term||JSON.stringify(g).toLowerCase().includes(term)));
    $('result').textContent=rows.length+' '+(rows.length===1?'group':'groups')+' shown'+(mode==='direct'?' · '+rows.reduce((n,g)=>n+g.rows.length,0)+' text locations':'');
    $('cards').replaceChildren();
    if(!rows.length)$('cards').append(element('p','empty',mode==='saved'&&!selected.size?'Select the star on a group to add it here.':'No match in this view. Try All groups or clear the search.'));
    for(const g of rows){
      const card=element('article',g.status),top=element('header'),key=element('span','kicker',g.area+'  /  '+labels[g.status]);
      const star=element('button','star'),mark=()=>{
        const picked=selected.has(g.name);star.textContent=picked?'★':'☆';
        star.setAttribute('aria-pressed',String(picked));
        star.title=(picked?'Remove from shortlist · ':'Shortlist · ')+g.name;
        star.setAttribute('aria-label',star.title);
      };
      star.type='button';mark();
      star.onclick=()=>{
        if(selected.has(g.name))selected.delete(g.name);else selected.add(g.name);
        try{localStorage.setItem(storeKey,JSON.stringify([...selected]));}catch{}
        mark();counts();if(mode==='saved')render();
      };
      top.append(key,star);
      const idea=element('div','idea');
      idea.append(element('span','',g.status==='first'||g.status==='reuse'?'Suggested treatment':'Review note'),element('p','',g.suggestion));
      const detail=element('details');
      const count=g.rows.length;
      const summary=element('summary','',count+' source '+(count===1?'location':'locations'));
      detail.append(summary);
      for(const row of g.rows){
        const line=element('div','source');
        line.append(element('small','',row.context+' · '+row.file+'  L'+row.line),element('code','',row.expression));
        if(row.proof)line.append(element('small','',row.proof));
        detail.append(line);
      }
      card.append(top,element('h2','',g.name),element('p','',g.reason),idea,detail);$('cards').append(card);
    }
  }
  const edgeGroups=groups.filter(g=>g.status==='verify'&&g.area==='Debuffs'&&g.name.startsWith('Shared edges'));
  for(const b of document.querySelectorAll('[data-pending]'))b.onclick=()=>{
    $('q').value=edgeGroups[Number(b.dataset.pending)].name;
    $('area').value='Debuffs';
    actions.verify.click();
    const source=$('cards').querySelector('details');
    if(source)source.open=true;
    $('q').scrollIntoView({block:'start'});
    $('q').focus({preventScroll:true});
  };
  const showTrace=$('inspect-callers');
  if(showTrace)showTrace.onclick=()=>{
    $('q').value='';$('area').value='';actions.traced.click();
    for(const d of $('cards').querySelectorAll('details'))d.open=true;
    $('result').scrollIntoView({block:'start'});
  };
  const jump=$('inspect-direct');
  if(jump)jump.onclick=()=>{
    $('q').value='';$('area').value='';actions.direct.click();
    $('q').scrollIntoView({block:'start'});$('q').focus({preventScroll:true});
  };
  $('q').oninput=()=>{if($('q').value&&mode!=='saved'&&mode!=='direct')mode='all';render();};
  $('area').onchange=()=>{if($('area').value&&mode!=='saved'&&mode!=='direct')mode='all';render();};
  $('reset').onclick=()=>{$('q').value='';$('area').value='';mode='all';render();};
  render();
}

export function remainingPage(queue,refusals,summary,surfaceRows=[],inspections=[],hasCaptures=false,hasRecovery=false,clips=[]) {
  const groups=remainingGroups(queue,refusals);
  const mapped=groups.flatMap(g=>g.rows);
  if(mapped.length!==queue.length+refusals.length||new Set(mapped).size!==mapped.length)throw Error('Unmapped or duplicate popup review location');
  // The HUD paints directly, bypassing the notice and floating text queues.
  function surface(status,area,name,owner,reason,suggestion,match=()=>true){
    const rows=surfaceRows.filter(r=>(r.category==='canvas-candidate'||r.category==='world-label') && (r.context==='Renderer / '+owner || r.context===owner) && match(r));
    if(rows.length)groups.push({status,area,name,reason,suggestion,rows});
  }
  surface('covered','Exploration','Teaching prompts and the vessels of Mu','drawSceneHeroHud',
    'Live keycaps guide footwork and attacks. Blades follow the scout. Mu’s vessels answer the spirit at their feet.',
    'Compare the initial First Steps and Mu clips with the optional coaching and idle reminders. The controls follow the hero’s feet even with instructions off.');
  surface('keep','Combat','Optional cast counts and seconds','prepareCastBar / paint',
    'The repeat blades, stored facets and channel symbols carry the default reading.',
    'Inspect to reveal precise values or turn on Cast Counts and Seconds. Check both with the Art name enabled.');
  surface('covered','Objectives','The seven roads and watches','drawSceneHud',
    'Tracks guide the journey. A clock measures survival. The interrupted goal stays unfinished.',
    'Compare the seven faction routes, including the shoulder correction and commander cut.');
  surface('verify','Exploration','Way back to the shaft','drawDarknessHud',
    'The return lamp now combines a moving cable, light reserve and the bearing of the climb.',
    'A new shaft label here needs a check against the 14 hoist comparisons.',r=>r.expression.includes('shaft'));
  surface('keep','Combat','Prior-run memorial','drawPlayerCorpses',
    'The fallen name distinguishes same-class kits. Aim for the class and level.',
    'Keep real names and let legacy records fall back to inspection. Check the eight memorial pairs for overlaps and release.');
  surface('keep','Exploration','Depth and haul','drawDarknessHud',
    'The depth number and individual currency quantities inform the decision to keep exploring or leave.',
    'Keep the amounts alongside the return lamp. The flame reflects light reserve and the steel tip points out.',r=>r.expression.includes('dv.depth'));
  surface('keep','Combat','Optional buff seconds','drawBuffTile',
    'The Wardrobe can display a clock alongside timed buffs. The timer moves with its Art throughout expiry.',
    'Keep this choice and check its spacing on a narrow hotbar.',r=>r.expression==='text');
  surface('keep','Combat','Guest passive points','drawHudStatus',
    'The main player already has the passive tree counter. A local guest lacks that menu.',
    'Keep the input hint and count until the guest has an equivalent place to inspect them.',r=>r.expression.includes('passivePoints'));
  surface('keep','Combat','Volatile Clutch quantity','shell',
    'The nearest visible clutch stirs over its Art. The number shows the contents and the lit cells show how many can join. The shell on the ground marks the pickup.',
    'Compare the same clutch with four spaces, one space and a full roster.',r=>r.file.endsWith('/retinue.ts')&&r.expression.includes('amount'));
  surface('covered','Combat','Encounter clocks','tooltip',
    'Court seals, silver masks, village signals and marrow guards distinguish the active timer. Hover the clock to see its title and exact state.',
    'The 118 comparisons include the grace deadline, remaining kill bonus, threshold crossing, collapse, endangered villagers and broken wells.');
  surface('covered','Exploration','Off-screen actions and directions','drawAttentionPointers',
    'Board introductions, gathering sites, puzzles, spawners, bounty marks and remaining enemies now have animated bearings. Hover or aim to inspect the name, quota or court progress.',
    'Compare the 94 field guide pairs. Check a crowded edge, the last harvest and a pair of named marks. All seven commanders already supply arrival crests. Keep the fallback for future sources without art.');
  surface('covered','Travel','Voyage approach and landfall','MooringCue / draw',
    'The wheel and shoreline flag show cast-off grace. The line pays out at the active hull’s speed.',
    'Compare 36 voyage pairs. Inspect the boat or flag to see a named island.',r=>r.expression==='v.isle');
  surface('keep','Travel','Holdfast price','drawExits',
    'The glyph and amount show what the crossing will cost before the player commits.',
    'Retain the exact price and the terms available on inspection.',r=>r.expression==='label');
  surface('keep','Combat','Bonewright body choices','drawOfferingChoice',
    'The moving stitches track selection. A name only appears when a player aims at a specimen.',
    'Compare selection and interruption for all 14 body parts. Retain the inspection name for precise choices.');
  surface('covered','Combat','Held time','HeldTimeCue / draw',
    'The clock displays timed Arts, vocation and harvesting. The caption path remains available to authors of custom holds.',
    'Compare 17 held-time pairs. Preserve instructions, live binds and deliberately silent washes.');
  surface('covered','Objectives','Objective pressure and recovery','drawHoldStatus',
    'The spire, waystones, rifts, pyres and caches have animated field cues and matching bearings. The tally keeps exact progress.',
    'Compare the 70 objective pairs, including early reversals and guest views.');
  surface('covered','Combat','Shrine gifts','drawShrines',
    'Each unspent stone displays its gift. Taking the blessing dims the carving and draws the gift into the stone.',
    'Compare approach, first touch and passing each of the five shrines. Hold Inspect for the name.');
  surface('covered','Combat','Standing altar fields','drawAltars',
    'The crest belongs to the altar. Occupants light the four boundary stones and the rim.',
    'Compare all eight altars on approach, departure and with both sides present. Inspect for the name.');
  surface('covered','Travel','Realm gates and crossings','drawRealmGate',
    'The court doors and the Necropolis have distinct entrances. The paired lights show how long to wait. Hold Inspect for the original prompt.',
    'Compare 21 approaches, interrupted attempts and crossings. Unknown doors keep the fallback glyph and instructions.',
    r=>r.expression==='look.glyph'||r.expression==='prompt');
  surface('covered','Combat','Nemesis names and elite rank','drawNemesisMark',
    'Aim for the upper life bar, rank and affixes. Inspect reveals hunter names. Pack powers remain visible in all marker modes.',
    'Search quarrybar- for hover, shared-screen and rank comparisons. The earlier insignia- examples show the optional crests.',r=>r.expression==='a.name');
  const ultimates=surfaceRows.filter(r=>r.file.endsWith('/vis/eyecatch.ts') && r.context==='drawUltimateName');
  if(ultimates.length)groups.push({
    area:'Combat',name:'Ultimate cast illustrations',status:'covered',rows:ultimates,
    reason:'The Art name appears beside the animated illustration. Enemy frames have two downward points.',
    suggestion:'Compare 102 Arts and six hostile casts. Disable Ultimate Titles to see just the illustration. Hold Inspect to read the name.'
  });
  // Retain every scan record, including indirect and deliberately numeric paths.
  // Match the row itself, not the line number (stroke/fill often share a line).
  const pending=new Set(surfaceRows);
  for(const row of groups.flatMap(g=>g.rows))pending.delete(row);
  function take(status,area,name,reason,suggestion,match){
    const rows=[...pending].filter(match);
    if(!rows.length)return;
    for(const r of rows)pending.delete(r);
    groups.push({area,name,reason,suggestion,status,rows});
  }
  function canvas(status,area,name,owners,reason,suggestion){
    const set=new Set(owners.split('|'));
    take(status,area,name,reason,suggestion,r=>r.category==='canvas-candidate'&&set.has(r.context.replace(/^Renderer \/ /,'')));
  }
  take('keep','Exploration','Island and port names','The beacons identify a destination by name. Both calls draw the same name with a keyline.',
    'Retain navigation labels.',r=>r.category==='canvas-candidate'&&r.context==='beacon');
  take('covered','Exploration','Unnamed breach gates','The two breach finishes use different fire and crack patterns. Neither supplies a caption.',
    'Recheck if a definition adds a label.',r=>r.inactiveLabel);
  canvas('verify','Exploration','Breach labels','breach','Check newly supplied labels at the lip of the gate.','Keep actual destination names.');
  canvas('keep','Combat','Enemy, party and target identification','drawEliteNameHover|drawParty|tagsBelow / row|paintEnemyPlate',
    'Names, health, affixes and party identification have a specific target.','Check the longest titles against the available width.');
  canvas('keep','Combat','Controls and timed input','drawHarvest|drawRite|drawPinPrompt|drawComboPrompt|key|gauge|SceneGuide / drill / draw / label',
    'Players need the actual input or instruction.','Keep current bindings legible on controller and keyboard.');
  canvas('keep','Combat','Skill, orb and support values','drawHudCluster|drawCountSeal|drawFlowTile|drawSupportNumber|drawSupportRail|drawVitalOrb|drawFractureHud',
    'These are quantities, keys or progress.','Preserve exact values and player display settings.');
  canvas('keep','Combat','Inspection and cast readouts','drawCastName|drawBuffReadout|drawStatusIconHover|drawStatusReadout|drawHudTail|drawHudStatus',
    'Inspection, bar labels, system warnings and persistent HUD information.','Test overlapping HUD elements at minimum width.');
  take('keep','Combat','Status stack counts and classic Art initials',
    'The two stack calls outline and fill a single number. The Art initials are intentional when icon artwork is disabled.',
    'Keep exact counts and the user’s artwork preference.',r=>r.category==='canvas-candidate'&&
      (r.context==='drawSkillIcon'||(r.context==='drawStatusIcons'&&r.expression.includes('stacks'))));
  canvas('hooks','Combat','Unknown status initials','drawStatusIcons',
    'All built-in debuffs have a glyph. Unregistered artwork can still use a short label.',
    'Preserve a fallback for new and modded effects.');
  canvas('hooks','Combat','Text and speech rendering','drawLabels|drawSpeeches|drawTexts|drawNoticeFeed',
    'These draw existing messages. A single caption can be stroked and filled several times.',
    'Follow its writer before changing how it looks.');
  canvas('keep','Inventory','Pickup names, requirements and counts','drawPickupRows|drawAttributeMessage|motif|drawDrops|drawGroundItem',
    'Optional pickup text, item identity and exact requirements remain intentional.','Keep the separate pickup feed and name switches.');
  canvas('keep','Exploration','Map and interaction glyphs','paintBadge|wispRole|gateRune|serviceSign|inspect|tree',
    'These identify places, roles and inspection details.','Check contrast on busy backgrounds.');
  canvas('covered','Interface','Editor and Wardrobe samples','mountGlyphForge / draw|mountMapForge / draw|mountMapForge / glyph|mountMapForge / label|renderWardrobeCursor / preview|renderWardrobeSymbols / draw',
    'These are previews and editor controls.','They do not create a combat caption.');
  take('covered','Exploration','Fronts and event arrivals',
    'The registered arrivals take priority over these fallback messages in the game. Open the source list for the active art on each route.',
    'Registration check only. Verify new definitions on both seats.',r=>r.arrivalCoverage);
  take('hooks','Exploration','Ground growth fallback',
    'Poxrot uses its strain’s planting animation and keeps the old message in news. Its current caller supplies no floating announcement.',
    'Check any new growth caller that supplies an announcement.',r=>r.category==='world-announcement'&&r.context==='CreepField / growCreepAt');
  take('verify','Exploration','World events awaiting an arrival check',
    'This route has no complete match to registered arrival art.',
    'Exercise any unmatched definition on both seats.',
    r=>r.category==='world-announcement'&&['CreepField / reportFrontArrival','springOccSite','driveOccSites','establish','wakeRousedResidents'].includes(r.context));
  take('hooks','Objectives','Completion fallback messages',
    'The completion routine receives a label even when the finish animation takes over.',
    'Check first and repeat clears for missing art or position. Preserve XP numbers.',r=>r.category==='world-announcement'&&r.context==='World / updateObjective');
  take('covered','Combat','Reward fallback arguments',
    'The four current reward calls pass an animation callback.','Recheck when adding a reward without one.',
    r=>r.category==='world-announcement'&&/^World \/ (hunt_beast|balor_realm|crusade_leader|fracture_boss) \/ run$/.test(r.context));
  const byKind=(status,area,name,why,note,...kinds)=>take(status,area,name,why,note,r=>kinds.includes(r.category));
  byKind('keep','Combat','Combat amounts and gains','Damage receipts and the intentional readout exclusions from the direct scan.',
    'Use Wardrobe → Combat symbols for healing and damage. Keep the original number, scope and aggregation controls.','damage-number','floater','notice');
  byKind('keep','Inventory','Pickup feed inputs','Loot notices use the existing icon and optional name.','Keep the master switch.','pickup-feed');
  byKind('keep','Interface','Account transactions','Unlocks and investment shortfalls belong to the account panel.','Preserve exact costs and identity.','panel-toast');
  byKind('keep','Exploration','Names and destinations','World labels can identify a person or passage.','Check the actual placement before suppressing any label.','world-label');
  byKind('hooks','Exploration','Spoken lines and storage','These pass content through a shared channel.','Follow the writer to distinguish dialogue from an encounter warning.','speech','field-text-writer');
  byKind('keep','Objectives','Odyssey advice','Strategic instructions can be read outside combat.','Consider moving them beside the tracked objective.','wrapper-candidate');
  byKind('covered','Inventory','Offering callbacks','These arguments are visual callbacks.','No caption is supplied.','action-refusal');
  for(const file of new Set([...pending].filter(r=>r.category==='bulletin-writer').map(r=>r.file))){
    take('hooks','World news','Bulletins · '+file.split('/').pop().replace('.ts',''),
      'This writes to the news stream. Some entries only appear in the journal.',
      'Verify where the entry is shown before treating it as combat text.',r=>r.category==='bulletin-writer'&&r.file===file);
  }
  for(const field of new Set([...pending].filter(r=>r.category==='data-candidate').map(r=>r.field.split('.')[0]))){
    take('data','Authored content','Authored field · '+field,
      'These strings share a field name with possible gameplay prompts. They include descriptions, notes and fallbacks.',
      'Trace the reader and the encounter condition before replacing any prose.',r=>r.category==='data-candidate'&&r.field.split('.')[0]===field);
  }
  const paid=(name,reason,keys)=>take('recovery','Healing',name,reason,
    'Expand the sources for each symbol and the number of positive life gains observed in each simulation.',
    r=>r.category==='healing-path'&&r.proof&&keys.includes(r.recoveryKey));
  paid('Gardens, glass and lightning',
    'Heartwood pollen and sanctuary petals identify the garden. Shattered glass marks a cage. A cell, a halo and a crown distinguish the three Gestalt releases.',
    ['heartwood','sanctuary','glass','lattice','converge','detonate']);
  paid('Fields, globes and summons',
    'Watch the recipient’s meter. Companions can receive a different share of the same pulse.',
    ['squall','harvest','harvestKin','dawn','spring','summonSiphon','minionLeech','splinter','golemLink']);
  paid('Elite affixes and magic packs',
    'The siphon, pylon, rewind and feeding effects follow the enemy that recovered. An intercepted soul cannot heal. At full life the soul can still grant protection.',
    ['champion','succession','siphon','pylon','rewind','devour','packMend','soulPod','retreat']);
  paid('Blocking, guards and passives',
    'A defensive trigger can fire without restoring life. Check the actual gain on the beneficiary’s bar.',
    ['doctrine','shelter','guardMend','evade','block','recentDamage','sympathy','rebound','livingRoot','voyage']);
  paid('Life conversion and combat triggers',
    'A continuous transfer sustains one mark. Triggered heals preserve the paying effect or Inscription for Wardrobe settings.',
    ['conduit','transfusion','drawCorruption','tether','molt','burnFeast','chaosDrain','nightBite','boneCleave','atonement','atonementSelf','onKill','appliedMend','procHeal']);
  take('recovery','Healing','Existing recovery signals',
    'These payments retain their Art, aura, feeding, siphon, altar or resource feedback. Passive regeneration remains visible through the life pool.',
    'Counts beside each test are actual gains. Zero payments and attempts at full life are excluded.',
    r=>r.category==='healing-path'&&r.proof&&r.retained);
  take('verify','Healing','Recovery paths awaiting a trace or review',
    'The current inspection has no matched test or review group for these calls.',
    'Run the recovery trace and check the recipient before assigning a visual.',r=>r.category==='healing-path');
  for(const r of pending)take('verify','Unclassified',r.context+' · '+r.line,'New delivery path.','Check its trigger and placement.',x=>x===r);
  const assigned=groups.flatMap(g=>g.rows);
  if(assigned.length!==new Set(assigned).size || surfaceRows.some(r=>!assigned.includes(r)))throw Error('Missing or duplicate inspection row');
  groups.unshift(...inspections);
  for (const {area,name,reason,suggestion,file,line,expression} of otherRevision) {
    groups.push({area,name,reason,suggestion,status:'revision',rows:[{context:'origin/main @ 8672d736',file,line,expression}]});
  }
  const edgeGroups=groups.filter(g=>g.status==='verify'&&g.area==='Debuffs'&&g.name.startsWith('Shared edges'));
  const pendingStates=edgeGroups.reduce((n,g)=>n+g.rows.length,0);
  const debuffs=groups.filter(g=>g.area==='Debuffs');
  const countStates=(where)=>debuffs.reduce((n,g)=>n+(where(g)?g.rows.length:0),0);
  const materials=countStates(g=>g.name.startsWith('Distinct affliction edges'));
  const specialized=countStates(g=>g.name.startsWith('Specialized screen motifs'));
  const allCovered=materials+specialized>0&&materials+specialized===countStates(()=>true);
  const comparisons=(title,list,open=false)=>list.length?`<details class="captures" ${open?'open':''}>
    <summary>${title} · ${list.length} paired clips</summary>
    <p>Floating text is off in both clips. ${list[0].special?'Watch each warning turn into its final condition at the last stack. The mixed clips show the same shapes sharing space. Frame holds are disabled for the Faintness and Swoon comparisons.':list[0].family?'Compare the new shapes with the shared family art. In the typed Impale clips, the first hit leaves the barb lodged and the second spends it. The mixed clips show each effect clearing on its own.':list[0].legacy?'Watch the knot, compass and watching eye reach their thresholds. The game turns the final stack into the next condition.':list[0].marker?'The individual clips isolate each condition on a hero, including traits usually carried by creatures. Gravebloom shows the summon itself. Watch its shoulder as the petals open.':list[0].crowd?'Follow the individual shapes as the edges fill. The first clip starts with three designs at one height. The last removes eighteen of twenty conditions at once.':list[0].crossing?'The same movement input now carries the hero farther as the drag lifts.':list[0].stacking?'Watch each stack change the silhouette. The status icon gives the exact count.':'Watch the edges'+(list[0].control?' and the affected Arts':'')+' as each condition takes hold and clears.'}</p>
    ${list.some(c=>c.id==='rim-swimming')?'<p class="depth"><a href="./index.html#rim-swimming">Check the water crossing ↗</a> &nbsp; Shallow and deep water now take turns. Watch the hero leave the tentacles at full speed, then compare the 0.20 s wading taper with the 0.40 s bog taper.</p>':''}
    ${(list[0].special?['conversion','single','mixed']:list[0].movement&&!list[0].crossing?['mixed','single']:['single','mixed']).map(section=>{
      const rows=list.filter(c=>(c.special&&c.ladder?'conversion':c.keys.length>1?'mixed':'single')===section);
      const heading={conversion:'From warning to full effect',single:'Individual conditions',mixed:'Overlapping conditions'}[section];
      return !rows.length?'':'<h3>'+heading+'</h3><div class="rims">'+
        rows.map(({title,id})=>'<a href="./index.html#'+id+'"><span aria-hidden="true">▷</span> '+title+'</a>').join('')+'</div>';
    }).join('')}</details>`:'';
  const direct=new Set(queue);
  const start=['first','verify','direct','reuse','hooks','recovery'].find(key=>
    key==='direct'?direct.size:groups.some(g=>g.status===key))??'all';
  const recovery=surfaceRows.filter(r=>r.category==='healing-path');
  const confirmed=recovery.filter(r=>r.proof).length;
  const visibleLabels=Object.fromEntries(Object.entries(labels).filter(([key])=>groups.some(g=>g.status===key)));
  // A shared handler and its individual callers can be in one group.
  // Mark just the scan hits, without duplicating rows or saved picks.
  const inventory=groups.map(g=>({...g,rows:g.rows.map(r=>direct.has(r)?{...r,direct:true}:r)}));
  const counts=new Map();
  for(const g of inventory)for(const row of g.rows)if(row.direct)
    counts.set(g.status,(counts.get(g.status)??0)+1);
  const directReview=counts.has('traced')&&[...counts.keys()].every(k=>['traced','keep','covered'].includes(k))
    && !groups.some(g=>['first','verify','reuse'].includes(g.status));
  const tally=[...counts].sort((a,b)=>b[1]-a[1]).map(([key,n])=>
    '<span><strong>'+n+'</strong> '+labels[key]+'</span>').join('');
  const data=JSON.stringify({groups:inventory,labels:visibleLabels,start,directCount:direct.size},(k,v)=>['near','anchor','kind','topic','category'].includes(k)?undefined:v).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hollow Wake · Remaining feedback</title>
<style>
*{box-sizing:border-box}html{color-scheme:dark;background:#0b1216;color:#e5e4dc;font:15px/1.54 system-ui,sans-serif}
body{margin:0;background:radial-gradient(ellipse at 14% 0%,#183133,transparent 38rem)}
main{max-width:1200px;margin:auto;padding:36px clamp(16px,4vw,52px) 56px}
.mast,header,.search,nav,footer{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.mast,header,footer{justify-content:space-between}.mast{border-bottom:1px solid #385053;padding-bottom:14px;color:#efc781}
.mast strong,.kicker,.idea span{font:bold 11px/1.5 system-ui;letter-spacing:1.65px;text-transform:uppercase}
a{color:#98e0d2;text-underline-offset:4px}
h1,h2{font:normal 46px/1.09 Georgia,serif;color:#ffe9be;margin:.7em 0 .25em}
h1{font-size:clamp(33px,5vw,54px)}h2{font-size:25px;margin:.22em 0 .35em}
p{margin:0;color:#c4d0cf}p.lead{max-width:86ch;font-size:16px}p.meta{margin:10px 0 25px;font-size:13px;color:#9baeb2}
b{color:#e8d7b3}
input,select,button{font:inherit;border:1px solid #3c5054;background:#111e23;color:#cbd7d7;padding:9px 13px;border-radius:7px}
button,select,summary{cursor:pointer}button:hover,select:hover{border-color:#b69d73;color:#ffe7bf}
button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible,a:focus-visible{outline:2px solid #ffd098;outline-offset:3px}
nav{margin:14px 0 18px;gap:6px}nav button{font-size:13px;padding:7px 11px;font-variant-numeric:tabular-nums;white-space:pre}
nav [aria-pressed=true]{background:#efce90;border-color:#f3d49c;color:#261c10}
.search input{flex:1 1 300px;min-width:0}.search select{flex:0 1 200px}
footer{font-size:13px;color:#9ab2b3;padding:0 0 10px}
#cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(445px,100%),1fr));gap:14px}
article{--accent:#94c9cf;display:flex;flex-direction:column;min-width:0;background:#121e24;padding:17px 21px 15px;border:1px solid #304249;border-top:2px solid var(--accent);border-radius:8px}
article.recovery{--accent:#91dabb}article.first{--accent:#efbe82}article.covered,article.hooks{--accent:#9ab0b5}article.revision{--accent:#c7a9eb}article.reuse{--accent:#92d5b2}
.kicker{color:var(--accent);letter-spacing:1.25px}
.star{background:transparent;border:1px solid transparent;color:#bdc9c7;font-size:25px;padding:0;width:33px;height:33px;line-height:1}
.star[aria-pressed=true]{color:#ffd173;background:#332d23}
article>p{margin-bottom:17px} .idea{margin-top:auto;background:#0b171b;border-left:2px solid #546865;padding:10px 14px}
.idea span{color:#88d9c6;letter-spacing:1.1px}.idea p{color:#dbe8df;font-size:14px;margin-top:3px}details{margin-top:13px}
summary,small{color:#aabfc0;font-size:13px}summary:hover{color:#fff}.source{border-top:1px solid #34454a;margin-top:9px;padding-top:9px;overflow-wrap:anywhere}code{display:block;font-size:12px;color:#e0c9a6}
.rims{display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(285px,100%),1fr))}
.rims a{padding:7px 10px;background:#162d30;border:1px solid #294446;border-radius:5px;text-decoration:none;font-size:14px}
.rims a:hover{border-color:#efce90;color:#fff}.rims a span{color:#d7bc88;font:11px system-ui;text-transform:uppercase;letter-spacing:.07em}
.pending{margin:20px 0;color:#c7d1cf;font-size:14px}.pending .rims{margin-top:9px}
.pending button{text-align:left;color:#abe6d8;background:#14282b;border-color:#355758}
.breakdown{display:flex;gap:8px 20px;align-items:center;flex-wrap:wrap;margin-top:8px}
.breakdown strong{font:normal 20px Georgia,serif;color:#f3d7aa;margin-right:3px}
.pending button:hover{border-color:#efce90;color:#fff}#q{scroll-margin-top:16px}
.captures p.depth{padding:10px 13px;border-left:2px solid #78cabc;background:#0b171b}.captures p.depth a{font-weight:600}
.captures h3{font:600 12px system-ui;text-transform:uppercase;letter-spacing:.12em;color:#c8af82;margin:16px 0 8px}
.captures p{margin-top:9px;font-size:14px}
.captures{background:#101e23;border:1px solid #314449;padding:12px 18px;margin:0 0 22px;border-radius:8px}
.captures summary{font:normal 19px Georgia,serif;color:#f3d7aa}.captures img{display:block;width:100%;height:auto;margin:16px 0 8px}
@media(max-width:520px){main{padding-top:22px}article{padding:14px}.search select{flex:1}.mast strong{font-size:10px}}
@media print{html,body,main,article,.idea{background:white!important;color:black!important}*{color:black!important}.search,nav,button,details,.mast a{display:none}article{break-inside:avoid}}
</style><main>
<div class="mast"><strong>Hollow Wake &nbsp; / &nbsp; Visual review</strong><a href="./popups.md">Source register ↗</a></div>
<h1>${directReview?'Combat popup review':'Which cues still need work?'}</h1>
<p class="lead">${directReview?'No additional combat captions found in the combat-art checkout. The main comparison is separate.':'Open a paired clip or filter the remaining checks.'} Star any group to save it for another pass.</p>
${pendingStates?`<div class="pending"><b>${pendingStates} conditions share a subtle edge.</b> Each already has a status icon. Choose a group to inspect which ones need more emphasis.
<div class="rims">${edgeGroups.map((g,i)=>'<button type="button" data-pending="'+i+'">'+g.name.replace(/^Shared edges · /,'')+' ↘</button>').join('')}</div></div>`:allCovered?`<div class="pending"><b>${materials+specialized} conditions checked. No generic edge marks remain.</b> ${clips.length?`The ${clips.length} paired clips cover ${materials} side designs.`:`The game has ${materials} side designs.`} ${specialized?`Compare the ${specialized} remaining screen treatments under Check trigger.`:'This covers the registered conditions. Other sources and combinations can still behave differently in play.'}</div>`:''}
 ${direct.size?`<div class="pending"><b>${direct.size} direct text locations</b> · ${directReview?'All classified. Expand the shared handlers to see which routes can reach the screen.':'Check the callers before adding an animation.'}<div class="breakdown">${tally}</div><div class="breakdown">${counts.has('traced')?'<button id="inspect-callers" type="button">See caller checks ↓</button>':''}<button id="inspect-direct" type="button">Inspect direct text ↓</button></div></div>`:''}
${comparisons('Freeze, stone, fear and the senses',clips.filter(c=>c.special),true)}
${comparisons('Fire, Impale and other ailments',clips.filter(c=>c.family),!clips.some(c=>c.special))}
${comparisons('Marks, carriers and curses',clips.filter(c=>c.marker&&!c.legacy))}
${comparisons('Buildup, misdirection and decay',clips.filter(c=>c.legacy))}
${comparisons('Crowded fights',clips.filter(c=>c.crowd))}
${comparisons('Timing, traction, recovery and sight',clips.filter(c=>c.reading))}
${comparisons('Leaving water, mud and tentacles',clips.filter(c=>c.crossing))}
${comparisons('Stacking penalties',clips.filter(c=>c.stacking))}
${comparisons('Movement and footing',clips.filter(c=>c.movement&&!c.crossing))}
${comparisons('Control, buildup and delayed threats',clips.filter(c=>c.control))}
${comparisons('Damage and terrain',clips.filter(c=>!c.control&&!c.movement&&!c.stacking&&!c.crowd&&!c.reading&&!c.marker&&!c.family&&!c.special))}
<p class="meta">The scan sets aside ${summary.readouts} intentional readouts. The ${summary.refusalInputs} action checks share a delivery path. The full list includes ${assigned.length} source records, with registry checks and the historical comparison shown separately.</p>
${confirmed?`<p class="meta"><b>${confirmed} of ${recovery.length} recovery paths</b> restored life in controlled simulations. Expand a group’s source list for the tests and observed gains.</p>`:''}
${hasRecovery?`<details class="captures"><summary>Healing fields and recovery symbols · in-game review</summary>
<p>Floating amounts are off. The first sheet shows staged casts and triggered effects in the game, including the Life orb and field expiry. The second isolates the designs on identical meters.</p>
<a href="./recovery-scenes.png"><img loading="lazy" width="1224" height="1500" alt="War Cry, Battle Standard, Anointed Sentinels and area healing in the game" src="./recovery-scenes.png"></a>
<a href="./recovery-marks.png"><img loading="lazy" width="1200" height="1208" alt="Recovery symbols displayed individually on the recipient’s life bar" src="./recovery-marks.png"></a>
</details>`:''}
${hasCaptures?`<details class="captures"><summary>Combat symbols · Wardrobe and in-game comparison</summary>
<a href="./combat-symbols-game.png"><img loading="lazy" width="1024" height="530" alt="Mend and Seraph Lance in all four display modes" src="./combat-symbols-game.png"></a>
<p>Each row shows the same hit or heal with both displays, just the symbol, just the amount, and both hidden.</p>
<a href="./combat-symbols.png"><img loading="lazy" width="1200" height="900" alt="Vigil equipped for Consecrated Echo in the Wardrobe" src="./combat-symbols.png"></a>
</details>`:''}
<div class="search"><input type="search" id="q" aria-label="Search groups and source locations" placeholder="Search actions, prompts or source files…"><select id="area" aria-label="Game area"><option value="">All areas</option></select><button id="reset">Reset filters</button></div>
<nav id="filters" aria-label="Review groups"></nav>
<footer><span id="result" aria-live="polite"></span><span>Expand a card’s source list to inspect its triggers.</span></footer>
<section id="cards"></section>
</main>
<script type="application/json" id="inventory">${data}</script>
<script>(${browse.toString()})();</script></html>`;
}
