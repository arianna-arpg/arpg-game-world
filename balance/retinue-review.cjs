// Native hotbar crops over matched game cameras. The recorder alone can
// restore the preceding reader. Gameplay state always comes from the world.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./chamber-review.cjs').entry+`
import {hivecallState as broodState} from './engine/hivecall';
import {landLifeDamage as retinueDamage} from './engine/damage';
import {skillCooldownSeconds as orderUnit,supportFitsInst as retinueFits} from './engine/skills';
import {SUPPORTS as orderSupports} from './data/supports';
import {loadAbilityArtwork as retinueLoad} from './render/abilityArtworkCache';
import {abilityArtworkUrl as retinueUrl} from './render/abilityArtwork';
window.retinueReview={broodState,retinueDamage,orderUnit,orderSupports,retinueFits,
 warm:(id,kind='skill')=>retinueLoad(retinueUrl(kind,id))};`;
exports.buildPlugins=mode=>[{
 name:'retinue-reference',enforce:'pre',transform(code,id){
   if(!id.split('?')[0].replaceAll('\\','/').endsWith('/src/render/renderer.ts'))return;
   code=exports.previousHud(code);
   if(!mode.endsWith('-before')){
     const token='const inspected = drawRetinue(';
     if(!code.includes(token))throw Error('Missing HUD reader');
     return {code:code.replace(token,'const inspected = (window.retinueReview?.record??((fn,...args)=>fn(...args)))(drawRetinue, '),map:null};
   }
   if(!code.includes('const retinue ='))return;
   code=code.replace('if (retinue.length) bottom = Math.min(bottom, retinueTop - 4);','');
   function swap(a,b,old){
     const i=code.indexOf(a),j=code.indexOf(b,i);
     if(i<0||j<i)throw Error('Hotbar reader moved '+a);
     code=code.slice(0,i)+old+code.slice(j);
   }
   swap('    const retinue =','    drawCosmeticHotbar(ctx,',"    const buffAuxY = buffBottom + VIS_CFG.buffIcons.barClearance - buffAuxiliaryLift(tileCount,totalW,timers);\n");
   swap('        const fermStacks =','        const fermRaw =',"        if (def.id === 'command_assault' && p.assaultHud) {\n          const h = p.assaultHud;\n          ctx.fillStyle = '#292516'; ctx.fillRect(x, buffAuxY - 46, slot, 5);\n          ctx.fillStyle = '#efcc73'; ctx.fillRect(x, buffAuxY - 46, slot * h.progress, 5);\n          ctx.font = 'bold 9px Verdana'; ctx.textAlign = 'center'; ctx.fillStyle = '#f2dda3';\n          ctx.fillText('Next: ' + h.hits + (h.hits === 1 ? ' hit' : ' hits'), x + slot / 2, buffAuxY - 50);\n        }\n        if (def.hivecall && p.hivecallHud) {\n          const h = p.hivecallHud;\n          const transformed = h.remaining !== undefined;\n          const fraction = transformed ? h.remaining! / HIVECALL.duration : h.meter / HIVECALL.meterMax;\n          ctx.fillStyle = '#182117'; ctx.fillRect(x, buffAuxY - 46, slot, 5);\n          ctx.fillStyle = '#b8d060'; ctx.fillRect(x, buffAuxY - 46, slot * clamp(fraction, 0, 1), 5);\n          ctx.font = 'bold 9px Verdana'; ctx.textAlign = 'center';\n          ctx.fillStyle = '#d8ec9a';\n          const label = transformed ? h.remaining!.toFixed(1) + 's form'\n            : inst.treeNodes?.includes('royal_guard') ? Math.floor(h.meter) + ' / 100'\n            : h.rebirth !== undefined ? h.rebirth.toFixed(1) + 's hatch' : 'Hive ready';\n          ctx.fillText(label, x + slot / 2, buffAuxY - 50);\n        }\n        const fermStacks = fermActive ? p.fermentStacks(inst) : 0;\n");
   swap('    // Retinue lane','    // One sentence per seat',"    // THE POSSESSION STRIP (the possession seam, engine/possess.ts): while\n    // the local seat rides a foreign body, one centered chip above the bar\n    // carries the whole contract — WHOSE flesh you wear, how long it holds,\n    // and (for a standing husk) the life of the body you left behind. The\n    // bars/slots/orbs above already show the BORROWED body (world.player\n    // follows the pointer); this chip is the tether home. Host/single only\n    // by construction: a co-op client's localSeat never sets `home`.\n    {\n      const home = seat.home;\n      const ride = home ? p.possession : undefined;\n      if (home && ride) {\n        const cy = buffAuxY - 74;\n        const remain = ride.until !== undefined ? Math.max(0, ride.until - world.time) : null;\n        const title = ride.kind === 'shift'\n          ? `${p.name}` : `riding ${p.name}`;\n        const label = remain !== null ? `${title} — ${Math.ceil(remain)}s` : title;\n        const lw = this.measureHudText('bold 11px Verdana', label);\n        const huskW = ride.huskMode === 'stands' ? 96 : 0;\n        const chipW = lw + 16 + (huskW ? huskW + 10 : 0);\n        // Centered over THIS cluster's bar (solo bar is screen-centered, so\n        // the classic w/2 placement falls out exactly).\n        const cx0 = bx + totalW / 2 - chipW / 2;\n        ctx.fillStyle = 'rgba(10,8,16,0.85)';\n        ctx.fillRect(cx0, cy - 11, chipW, 20);\n        ctx.strokeStyle = '#b8a8e8';\n        ctx.lineWidth = 1;\n        ctx.strokeRect(cx0, cy - 11, chipW, 20);\n        ctx.fillStyle = '#b8a8e8';\n        ctx.textAlign = 'left';\n        ctx.fillText(label, cx0 + 8, cy + 4);\n        if (huskW) {\n          // The husk sliver: the flesh you answer for, wherever it stands.\n          const hx = cx0 + lw + 18;\n          const frac = home.maxLife() > 0 ? clamp(home.life / home.maxLife(), 0, 1) : 0;\n          ctx.font = '9px Verdana';\n          ctx.fillStyle = '#8a82a8';\n          ctx.fillText('YOUR FLESH', hx, cy - 1);\n          ctx.fillStyle = 'rgba(0,0,0,0.6)';\n          ctx.fillRect(hx, cy + 1, huskW, 5);\n          ctx.fillStyle = frac > 0.5 ? '#7ec87e' : frac > 0.25 ? '#d8b060' : '#d86060';\n          ctx.fillRect(hx, cy + 1, huskW * frac, 5);\n        }\n        ctx.textAlign = 'center';\n      }\n    }\n\n");
   swap("        if (s.id === 'entranced') trancePip(","        px += 8;","        ctx.fillStyle = def.color;\n        ctx.fillRect(px, py, 6, 6);\n");
   swap('      drawThrongEgg(ctx,','      return;',"      ctx.save();\n      ctx.fillStyle = '#819347'; ctx.strokeStyle = '#dae5a6'; ctx.lineWidth = 1.5;\n      ctx.beginPath(); ctx.ellipse(x, y, a.radius * 0.8, a.radius, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();\n      ctx.fillStyle = '#e8efc8'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';\n      ctx.fillText(String(a.throngEgg), x, y + 3);\n      ctx.restore();\n");
   return {code,map:null};
 }
}];

// Reconstitute the previous hotbar in memory for both generations of
// recordings. Match complete blocks so a future move fails loudly.
exports.previousHud=function(code){
  code=require('./glimmer-reference.cjs')(code);
  if(!code.includes('const mantle ='))return code;
  code=code.replaceAll('\r\n','\n');
  const blocks=[
    ["import { drawRetinue } from './vis/retinue';\nimport { mantleView, clutchViews, plateHover } from './mantleView';\nimport { drawMantle, drawClutch, broodFind } from './vis/mantle';\nimport { studyBuff, studyPlate, drawBlessing, standingView, drawStanding } from './vis/standing';","import { drawRetinue, drawThrongEgg, trancePip } from './vis/retinue';"],
    ["      broodFind(ctx,x,y,a.radius);","      drawThrongEgg(ctx,x,y,a.radius,a.throngEgg,this.quietHud?.matches?0:world.time);"],
    ["        // The still pearl already identifies the entranced world body.\n        if (s.id === 'entranced') continue;\n        ctx.fillStyle = def.color;\n        ctx.fillRect(px, py, 6, 6);","        if (s.id === 'entranced') trancePip(ctx,px+3,py+3,this.quietHud?.matches?0:world.time);\n        else {\n          ctx.fillStyle = def.color;\n          ctx.fillRect(px, py, 6, 6);\n        }"],
    ["    const study = studyBuff(world.mireilleXpBuff);\n    const allBuffs = study ? [...buffRows(p),study] : buffRows(p);","    const allBuffs = buffRows(p);"],
    ["    const quietMantle = !!this.quietHud?.matches;\n    const mantle = mantleView(seat,world.time,bx,by,totalW,slot,gap,addendum.clearance,\n      p.skills.some(g=>!!g&&!!instanceMeta(g)),quietMantle);\n    const buffBottom = Math.min(by-addendum.clearance,mantle?mantle.y-mantle.h/2-2:by);","    const buffBottom = by - addendum.clearance;"],
    ["    const signalBottom = tileCount?buffIconRect(tileCount-1,bx,buffBottom,totalW,timers).y-2:buffBottom;\n    const retinue = retinueView(seat,world.time,bx,totalW,slot,gap,signalBottom,quietMantle,false);\n    const clutch = p.skills.some(g=>g?.def.throng)?clutchViews(world,seat,bx,signalBottom,slot,gap,quietMantle):[];\n    const retinueTop = retinue.reduce((top,m)=>Math.min(top,m.y-m.height/2),clutch.length?signalBottom-38:buffBottom);\n    const buffAuxY = Math.min(buffBottom + VIS_CFG.buffIcons.barClearance - buffAuxiliaryLift(tileCount,totalW,timers),\n      retinue.length||clutch.length||mantle ? retinueTop + 34 : Infinity);","    const retinue = retinueView(seat,world.time,bx,totalW,slot,gap,\n      tileCount?buffIconRect(tileCount-1,bx,buffBottom,totalW,timers).y-2:buffBottom,!!this.quietHud?.matches,true);\n    const retinueTop = retinue.reduce((top,m)=>Math.min(top,m.y-m.height/2),buffBottom);\n    const buffAuxY = Math.min(buffBottom + VIS_CFG.buffIcons.barClearance - buffAuxiliaryLift(tileCount,totalW,timers),\n      retinue.length ? retinueTop + 34 : Infinity);"],
    ["      if(buff===study){\n        const m=studyPlate(seat,world.time,buff,rect,quietMantle);\n        drawBlessing(ctx,m,buff,rect,cosmeticHotbarStyle,timers,us,quietMantle?0:world.time,quietMantle);\n      }else drawBuffTile(ctx, buff, rect, buff.kind === 'buff' ? addendum.stored.get(buff.id) : undefined, power, cosmeticHotbarStyle, timers, us);","      drawBuffTile(ctx, buff, rect, buff.kind === 'buff' ? addendum.stored.get(buff.id) : undefined, power, cosmeticHotbarStyle, timers, us);"],
    ["    if(inspected)hoverLabel=inspected;\n    const mantleTime=quietMantle?0:world.time;\n    for(const mark of clutch){\n      drawClutch(ctx,mark,mantleTime);\n      hoverLabel=plateHover(mark,this.uiMouse)??hoverLabel;\n    }\n    if(mantle){\n      drawMantle(ctx,mantle,mantleTime);\n      hoverLabel=plateHover(mantle,this.uiMouse)??hoverLabel;\n    }","    if(inspected)hoverLabel=inspected;"],
    ["          if (retinue.length||clutch.length||mantle) bottom = Math.min(bottom, retinueTop - 4);","          if (retinue.length) bottom = Math.min(bottom, retinueTop - 4);"],
    ["    if (worldInfo) {\n      const quiet=!!this.quietHud?.matches;\n      const flag=standingView(world,x,hintY,quiet);\n      if(flag){\n        drawStanding(ctx,flag,quiet?0:world.time);\n        const card=plateHover(flag,this.uiMouse);\n        if(card)drawBuffReadout(ctx,flag.lines,flag.x,flag.y-17,this.uiW);\n        hintY+=34;\n      }\n    }","    if (worldInfo && world.mireilleXpBuff > 0) {\n      const t = Math.ceil(world.mireilleXpBuff);\n      ctx.fillStyle = '#a0d8a0';\n      ctx.fillText(`✦ +5% XP blessing — ${Math.floor(t / 60)}:${(t % 60).toString().padStart(2, '0')}`, x, hintY);\n      hintY += 18;\n    }\n    if (worldInfo) {\n      const rep = world.sim.reputation.hud();\n      if (rep) {\n        ctx.fillStyle = '#e8c87a';\n        ctx.fillText(rep, x, hintY);\n        hintY += 18;\n      }\n    }"]
  ];
  for(const [current,previous] of blocks){
    if(code.split(current).length!==2)throw Error('HUD block moved '+current.slice(0,64));
    code=code.replace(current,()=>previous);
  }
  return code;
};
const cases=[];
function add(kind,mode,data={}){cases.push({id:('retinue-'+kind+'-'+mode).replaceAll('_','-'),kind,mode,...data});}
for(const mode of ['bank','full','spend','carry','left','right'])add('order',mode);
for(const mode of ['idle','brood','hatch','rapid','full','royal','tribute','crown','transform','ferocity','extension','rescue','wane','return','recover','barbs'])add('hive',mode);
for(const mode of ['open','limited','full'])add('clutch',mode);
for(const mode of ['form_of_the_dire_wolf','form_of_the_boar','form_of_the_hawk','form_of_the_serpent','woken_hollow',
  'ascension_of_the_ashen_seraph','carapace_of_the_chitin_queen','awakening_of_the_astral_behemoth'])add('shift',mode);
// One eligible bearer per faction. Vary the interrupt, wound and clock.
const hosts='skeletal_assassin river_obol_cantor bloom_scentweaver starfall_ephemerist hollow_scripture_harness sirocco_hourglass_diviner glimmer_lantern_weaver abyssal_foldwright troll_cairncaller rootwild_dragbloom rootlash_snapper stakebound_hound wayward_vanguard conclave_cultist conclave_blood_demon depthkin_crawler deep_thresher spitting_horror migration_aurochs plague_carrier gnoll_impaler fungal_sporeling glacial_horror veilstalker vacant_shell marrow_moth ashling blowgun_wretch breach_spawn crusade_footman beastkin_gorer lesser_ooze caul_tick vampire_thrall snuffwick gourdling vermin_tide mirrorkin_reflection wax_footman umbral_footpad feral_aurochs village_warden smoulderling magpie_snatch awakened_custodian hired_blade formic_worker mere_wisp rime_hound bell_keeper cherub_wisp drift_ray mistwing_shrike lumen_moth chitin_drone tomb_scarab skinshed_dervish seam_ripper yeti vent_shaman'.split(' ');
hosts.forEach((mode,i)=>add('vessel',mode,{event:['wound','time','danger','release','mend'][i%5]}));

exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=cases.filter(c=>!ids||ids.includes(c.id));
  if(!selected.length)throw Error('No matching retinue encounters');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--retinue-before'),selected,encounter);
};
function stage({id,kind,mode,event},seed,check,trace){
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {camera,clearing}=window.pairedCombat;
 const api=window.retinueReview;
 const dt=1/60;
  const standing=kind==='vessel',shift=kind==='shift',clutch=kind==='clutch',order=kind==='order';
  const w=makeSimWorld(standing||shift?'warrior':'hivecaller',seed),p=w.player,s=w.localSeat;
  w.loadZone('crossroads');w.actors=[p];w.encounters=[];w.exits=[];w.zone.objective={kind:'none'};
  w.nextBearingAt=w.classClaimNextAt=Infinity;w.meta.xpNeeded=1e8;
  const at=clearing(w,p,145,[],300);
  check(at,'no clearing');p.pos={...at};
  if(standing)p.sheet.setSource('review',Object.entries({life:1000,lifeRegen:0,evasion:0}).map(([stat,value])=>({stat,value,kind:'override'})));
  p.fillResources();
  const anchor=mode==='left'||mode==='right'?mode:'center';
  const add=(key,index,nodes=[],sockets=3)=>{
    const g=makeSkillInstance(SKILLS[key],1,sockets);g.treeNodes=nodes;
    p.skills[index]=g;s.meta.knownSkills.set(key,g);return g;
  };
  const advance=n=>{for(let j=0;j<n;j++)w.update(dt);};
  let name,note,step=()=>{},end=()=>{},egg,body,guest,enter,host,signal;
  let lines=standing?[9900,9907]:shift?[9900]:order?[9719]:clutch?[6424]:[9732];
  const spawn=(key,x,y)=>{
    const a=w.createMonster(key,8,'enemy');a.pos={x:at.x+x,y:at.y+y};a.tier=p.tier;
    a.life=Math.max(1,Math.floor(a.maxLife()*.22));a.useLock=8;w.actors.push(a);return a;
  };
  if(standing||shift){
    const target=standing?spawn(mode,42,-6):null;
    guest=add(shift?mode:'possession',3);
    enter=()=>{
      w.executeSkill(p,guest,{...(target??p).pos});body=s.actor;
      check(body!==p&&body.possession&&s.home===p,'no borrowed body');
    };
    if(event==='time'){
      enter();w.time=body.possession.until-2.55;
    }
    const meaning={wound:'The red heart loses life beside the stolen face. The notch marks the wound that would pull the rider home.',
      time:'Watch the last seconds leave the rim. The tether disappears when time returns the rider.',
      danger:'A second wound crosses the notch. The soul snaps back as the binding gives way.',
      release:'The return action ends the bond early. The exposed heart leaves with the borrowed portrait.',
      mend:'The original body recovers some life. Follow its pulse away from the break point.'};
    name=shift?'Shapeshift · '+guest.def.name:'Possession · '+target.name;
    note=standing?meaning[event]:guest.def.effects.find(e=>e.type==='shapeshift').shift.duration?
      'The leaves clasp a temporary form. The bright rim drains with its remaining life span.':
      'The leaves open around the new shape. This form has no time limit and leaves no exposed body.';
    step=i=>{
      if(i===18&&!body)enter();
      if(!standing)return;
      if(i===52&&event!=='time'&&event!=='release')api.retinueDamage(p,event==='wound'?155:307);
      if(i===126){
        if(event==='mend')p.life=Math.min(p.maxLife(),p.life+226);
        if(event==='danger')api.retinueDamage(p,90);
        if(event==='release'){w.seatEject(s,'press');}
      }
    };
    end=()=>check((s.actor===p)===['danger','release','time'].includes(event),'wrong rider at end');
  }else if(clutch){
    host=add('raise_gnatveil',1,['battle_hatching','rich_hatch']);
    host.state={throngMoteAt:99999};
    const room=mode==='open'?4:mode==='limited'?1:0;
    if(room<4)w.throngGain(p,host,w.throngRecruitCap(p,host)-room);
    egg=w.mintThrongFind(p,host,{x:at.x+77,y:at.y-6});
    check(egg?.throngEgg===4,'missing clutch');
    name='Volatile Clutch · '+({open:'room for four',limited:'one free place',full:'full brood'})[mode];
    note='Four is the number inside the shell. '+(room?'Only '+(room===1?'one Gnat joins':'four Gnats join')+' when collected.':'With a full roster the egg stays on the ground.');
    step=i=>{if(i===136)w.claimThrongHusk(p,host,egg);};
    end=()=>check(!!egg.dead===(room>0),'bad collection');
  }else{
    const royal=!order&&!['idle','brood','hatch','rapid','full'].includes(mode);
    const nodes=royal?['royal_guard']:mode==='rapid'?['crowded_cells']:[];
    if(mode==='rescue')nodes.push('royal_carapace','knitted_regents');
    if(mode==='ferocity')nodes.push('royal_ferocity');
    if(mode==='extension')nodes.push('regal_execution');
    if(mode==='barbs')nodes.push('barbed_regents');
    host=add('summon_swarmlings',0,nodes);
    if(order){
      signal=add('command_assault',2,['patient_signal','rapid_signals']);
      if(anchor!=='center'){
        const face=add('cleave',1,[],5);
        const list=api.orderSupports;
        for(const support of ['ravening','building_rhythm','chambered_casting',...Object.keys(list)]){
          const d=list[support],slot=face.sockets.findIndex(v=>!v);
          if(slot<0)break;
          if(api.retinueFits(d,face)&&!face.sockets.some(v=>v?.def===d))face.sockets[slot]={def:d,level:1};
        }
        check(face.sockets.filter(Boolean).length===5,'socket stress');
        ['fireball','ice_nova','frostbolt','lightning_nova','flame_dash'].forEach((k,i)=>{if(SKILLS[k])add(k,i+3);});
        lines.push(9732);
      }
    }
    if(mode!=='idle')w.executeSkill(p,host,p.pos);
    advance(mode==='full'&&!order?490:mode==='hatch'?402:mode==='rapid'?166:mode==='brood'?172:3);
    const st=api.broodState(host);
    if(order){
      name='Patient Signal · '+({bank:'building orders',full:'five strikes',spend:'orders spent',carry:'fraction retained',left:'left seat',right:'right seat'})[mode];
      note='One blade per committed hit. The next fills from the guard up. '+(mode==='spend'||mode==='carry'?'Watch the bank after the command.':anchor!=='center'?'Cleave carries five supports between the two commands.':'At capacity the five points catch the light together.');
      const unit=api.orderUnit(p,signal);
      const n=mode==='bank'?0:mode==='carry'?2.56:mode==='spend'?4:3.45;
      w.assaults.refund(p,signal,unit*n);
      step=i=>{
        if(i>=22&&i<132&&i%3===0&&!['spend','carry'].includes(mode))w.assaults.refund(p,signal,unit*.04);
        if(i===108&&['spend','carry'].includes(mode))w.executeSkill(p,signal,{x:p.pos.x+45,y:p.pos.y});
      };
      end=()=>check(p.assaultHud?.hits===(mode==='bank'?2:['spend','carry'].includes(mode)?1:5),'wrong bank '+JSON.stringify(p.assaultHud));
    }else{
      const marks={idle:'unbound wings',brood:'incubating',hatch:'last hatch',rapid:'Crowded Cells',full:'brood settled',
        royal:'Sovereignty',tribute:'death tribute',crown:'full crown',transform:'assume the mantle',ferocity:'Royal Ferocity',
        extension:'Regal Execution',rescue:'last breath',wane:'form expiring',return:'voluntary return',recover:'recovering',barbs:'Barbed Regents'};
      name='Hivecall · '+marks[mode];
      note=({idle:'Folded wings await the first summon.',brood:'A shell warms as the first replacement approaches.',
        rapid:'The shell resets with each rapid birth.',hatch:'A split shell gives way to the winged brood.',full:'Open wings mark an active brood with no pending birth.',
        royal:'Gold rises in the comb while the next body grows alongside it.',tribute:'The death of a Swarmling feeds the crown without hiding the next hatch.',
        crown:'At full Sovereignty the three points catch the light.',wane:'The carapace empties and opens back into the resting comb.',
        return:'A second press ends the form before the carapace drains.',recover:'The cold clasp lifts when the return cooldown ends.',
        barbs:'The shorter recovery of Barbed Regents clears the clasp sooner.'})[mode]??
        'Sovereignty becomes time in the carapace. The new face travels with the guest bar.';
      if(royal)st.meter=mode==='crown'?98:mode==='wane'?9:mode==='tribute'?32:mode==='royal'?45:75;
      const transform=()=>{check(w.useMetaSkill(p,host,p.pos),'no transformation');body=s.actor;check(body.hiveForm,'no hive form');};
      if(['recover','barbs'].includes(mode)){
        transform();advance(12);w.useMetaSkill(s.actor,host,s.actor.pos);advance(mode==='barbs'?12:87);
        check(p.hivecallHud.ready>0,'no lock');
      }
      step=i=>{
        if(i===29){
          if(['transform','ferocity','extension','wane','return'].includes(mode))transform();
          if(mode==='tribute')w.kill(w.minionsOfSkill(p,host.def.id)[0],false);
          if(mode==='rescue'){api.retinueDamage(p,100000);body=s.actor;check(body.hiveForm?.automatic,'no rescue');}
        }
        if(i===124&&mode==='return')check(w.useMetaSkill(s.actor,host,s.actor.pos),'no release');
      };
      end=()=>{
        if(['transform','ferocity','extension','rescue'].includes(mode))check(s.actor.hiveForm,'lost form');
        if(['return','wane','barbs','recover'].includes(mode))check(s.actor===p,'still transformed');
        if(['recover','barbs'].includes(mode))check(!p.hivecallHud.ready,'still recovering');
        if(mode==='rapid')check(trace.some((row,i)=>i&&row[12]>trace[i-1][12]&&row[12]<=.21),'missing rapid interval');
        if(mode==='crown')check(st.meter===100,'not full');
        if(mode==='tribute')check(st.meter>=52,'no tribute');
      };
    }
  }
 return {standing,shift,clutch,order,w,p,s,at,anchor,host,egg,name,note,step,end,lines};
}
exports.entry+='\nwindow.retinueReview.stage='+stage.toString()+';';
async function encounter({id,kind,mode,before,event}){
 const seed=4321,dt=1/60;
 const {makeSimWorld,seedGlobalRandom,makeSkillInstance,SKILLS}=window.familyReview;
 const {camera,clearing}=window.pairedCombat;
 const api=window.retinueReview;
 const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const r=__game.renderer,opt=__game.settings();
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim];
 const reset=seedGlobalRandom(seed);
 try{
  const trace=[];
  const {standing,shift,clutch,order,w,p,s,at,anchor,host,egg,name,note,step,end,lines}=api.stage({id,kind,mode,event},seed,check,trace);
  const tilesOut=[],frames=[],ink=[],cam=camera(w,r,before,480,300,true);
  const span=clutch?195:270,focus={x:at.x+(clutch?40:standing?15:0),y:at.y+(clutch?8:35)};
  r.padAim=null;r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
  opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
  const bar=document.createElement('canvas');bar.width=anchor==='center'?1080:960;bar.height=300;
  const c=bar.getContext('2d'),reader=Object.create(r);
  const origin=anchor==='right'?480:anchor==='left'?0:300;
  Object.assign(reader,{ctx:c,canvas:bar,uiW:bar.width,uiH:300,uiScale:1,uiMouse:{x:-999,y:-999},padAim:null});
  const drawn=new Set(),warmed=new Set();
  let original,previousCaption,inspected=false,painted=0,rowMarks=[];
  api.record=(paint,ctx,marks,...args)=>{
    if(!marks.length)return paint(ctx,marks,...args);
    const data=()=>ctx.getImageData(origin,0,480,208).data;
    const raw=data(),result=paint(ctx,marks,...args),live=data();
    let diff=0;
    for(let i=3;i<raw.length;i+=4)if(Math.abs(raw[i]-live[i])>50)diff++;
    if(diff>50)painted++;
    rowMarks=marks;return result;
  };
  const fill=c.fillText.bind(c);let words=[];
  c.fillText=(v,...args)=>{words.push(String(v));fill(v,...args);};
  const hud=()=>{
    c.clearRect(0,0,bar.width,300);words=[];rowMarks=[];
    Object.assign(reader,{hudOrbRects:[],hudMetaRects:[],hudSlotRects:[],hudClusterRects:[],statusIconRects:[]});
    reader.drawHudCluster(w,s,anchor,anchor!=='center');
  };
  for(let j=0;j<4;j++)cam.render(focus,span);
  for(let i=0;i<204;i++){
    const restore=seedGlobalRandom(seed+32961+i);
    try{
      step(i);w.update(dt);if(i%3)continue;
      if(!clutch&& !warmed.has(s.actor)){
        warmed.add(s.actor);
        await Promise.all(s.actor.skills.filter(Boolean).flatMap(g=>[api.warm(g.def.id),...g.sockets.filter(Boolean).map(k=>api.warm(k.def.id,'support'))]));
      }
      const tile=cam.render(focus,span),g=tile.getContext('2d');
      if(!clutch){
        hud();g.drawImage(bar,origin,0,480,300,0,0,480,300);
        for(const v of words)if(/^(?:Next: |YOUR FLESH|Hive ready|riding |[\d.]+s (?:form|hatch)|\d+ \/ 100)/.test(v)
            ||s.home&&(v===s.actor.name||v.startsWith(s.actor.name+' — ')))ink.push(v);
        if(!before&&i===84){
          check(rowMarks.length,'missing marks');
          const entries=rowMarks;
          for(const mark of entries){
            check(mark.x-mark.w/2>=origin-.01&&mark.x+mark.w/2<=origin+480.01,'outside crop '+mark.x);
            reader.uiMouse={x:mark.x,y:mark.y};hud();
            check(words.includes(mark.lines[0]),'missing hover '+mark.lines[0]+' '+words.join(','));
            drawn.add(mark.kind);
          }
          reader.uiMouse={x:-999,y:-999};inspected=true;
        }
      }
      if(i===84){
        previousCaption=clutch?'4':ink.at(-1);
        if(before)check(previousCaption,'no preceding caption '+words.join(' '));
        original=cam.still('Earlier feedback',previousCaption,tile);
      }
      const a=s.actor,h=a.hivecallHud,b=a.assaultHud;
      trace.push([i,a.defId??null,a.skills.map(g=>g?.def.id??null),p.life,a.life,a.pos.x,a.pos.y,
        a.possession?.until??null,b?.hits??null,b?.progress??null,h?.meter??null,h?.remaining??null,h?.rebirth??null,h?.ready??null,
        egg?.dead??null,clutch?w.throngRosterCount(p,host):null]);
      if([6,36,84,129,180].includes(i))frames.push(cam.still(name,(i/60).toFixed(2)+' s',tile));
      tilesOut.push({tile});
    }finally{restore();}
  }
  end();
  if(!before&&!clutch){
    check(!ink.length,'lingering labels '+ink.slice(0,3));
    check(painted>28&&inspected,'no painted cue '+painted);
    check(drawn.has(order?'signal':standing||shift?'bond':'hive'),'wrong identity');
  }
  const pairing={trace,span,focus},motion=cam.pack(tilesOut,[{label:name,seconds:1.4}]);
  if(before)return {id,paired:true,pairing,motion,original};
  const sites=lines.map(line=>({file:'src/render/renderer.ts',line}));
  return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,
    previousCaption:clutch?'4':standing?'Riding and original body':shift?'Form name':order?'Next hit count':'Hivecall status',
    recordedAt:sites,archiveSites:sites,archiveOwner:id};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
  delete api.record;
  [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim]=save;
  reset();
 }
}
// Optional visual QA. Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof') && process.argv[1].endsWith('retinue-review.cjs')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-retinue-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return [row.frames[frame].image,/^retinue-(order|hive)/.test(id)?0:50];
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=380,h=110;
        c.width=w*3;c.height=h*Math.ceil(list.length/3);
        for(const [i,[img,x]] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,x,102,w,h,i%3*w,Math.floor(i/3)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.93);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}
