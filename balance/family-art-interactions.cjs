// Combat close-ups, using live bodies, input outcomes and event lifetimes.
exports.capture=function capture(baseline = false) {
  const {SKILLS,SUPPORTS,makeSkillInstance,makeSimWorld,seedGlobalRandom}=window.familyReview;
  const restore=seedGlobalRandom(9663), rows=[], r=__game.renderer;
  const tile=document.createElement('canvas'); tile.width=408; tile.height=198;
  const ink=tile.getContext('2d');
  const check=(condition,label)=>{if(!condition) throw Error(label);};
  function arena(zone) {
    const w=makeSimWorld('warrior',9663), hero=w.player;
    if (zone) w.loadZone(zone);
    else {
      w.walk=null; w.doodads=[]; w.markDoodadsChanged(); w.fog=null;
      w.actors=[hero]; hero.pos={x:600,y:600};
    }
    const origin={...hero.pos};hero.facing=0;
    w.devIgnoreSkillAttributes=true;hero.skills=[];
    hero.sheet.setSource('review',['life','mana','accuracy'].map(stat=>({stat,kind:'flat',value:5000})));
    hero.fillResources();
    const at=(x,y=0)=>({x:origin.x+x,y:origin.y+y});
    function equip(id,...gems) {
      const inst=makeSkillInstance(SKILLS[id],3,gems.length);
      gems.forEach((key,i)=>{inst.sockets[i]={def:SUPPORTS[key],level:2};});
      hero.skills.push(inst); return inst;
    }
    function foe(pos) {
      const a=w.createMonster('zombie',1,'enemy'); a.pos={...pos};a.skills=[];a.brain=undefined;a.spawnedAt=-20;
      a.sheet.setSource('review',[{stat:'life',kind:'flat',value:3000},{stat:'evasion',kind:'override',value:0}]);
      a.fillResources();w.actors.push(a);return a;
    }
    function step(seconds) { for(let i=0;i<Math.ceil(seconds*100);i++) w.update(.01); }
    function frame(pos,span=160) {
      r.worldOnly=true;r.directorFocus=pos;r.setBaseZoom(Math.min(3,Math.max(1.3,tile.width/span)));r.render(w);
      const screen=r.toScreen(pos),width=r.zoom*span,height=width*tile.height/tile.width;
      ink.drawImage(document.querySelector('#game'),screen.x-width/2,screen.y-height/2,width,height,0,0,tile.width,tile.height);
      return tile.toDataURL('image/webp',.95);
    }
    return {w,hero,at,equip,foe,step,frame};
  }
  const row=(name,labels,frames)=>{check(new Set(frames).size===3,name+' has repeated frames');rows.push({name,labels,frames});};
  try {
    {
      const {w,hero,at,equip,foe,step,frame}=arena();
      const art=equip('silvered_speculum');w.executeSkill(hero,art,at(60));
      const pane=w.actors.find(a=>a.mirror);const target=foe(at(115));
      const crop=()=>frame(pane.pos,165), frames=[crop()];
      target.pos={...pane.pos};step(.04);check(pane.mirror.prisoner===target.id,'capture');
      frames.push(crop());step(1.1);frames.push(crop());
      row('Silvered Speculum · capture window',['Empty pane','Prisoner held','Release approaching'],frames);
    }
    {
      const {w,hero,at,equip,step,frame}=arena();const bell=equip('nectar_censer'),bulb=equip('rootstock_bulb'),harvest=equip('pruning_shears');
      w.executeSkill(hero,bell,at(45));const plant=w.activeCultivarsOf(hero)[0];const crop=()=>frame(at(61),122);
      const frames=[crop()];w.executeSkill(hero,harvest,at(45));step(.03);
      check(plant.construct.cultivarHarvestAt>w.time,'cohort');frames.push(crop());
      w.executeSkill(hero,bulb,at(88));step(.36);
      check(w.activeCultivarsOf(hero).some(a=>a!==plant && a.construct.cultivarHarvestAt===undefined),'later planting');
      frames.push(crop());row('Sovereign Harvest · committed plants',['Dew-Bell before harvest','Bound for collection','Later bulb remains free'],frames);
    }
    {
      const {w,hero,at,equip,foe,step,frame}=arena();const bell=equip('leyden_bell'),target=foe(at(34));
      const crop=()=>frame(at(14),118),frames=[crop()];
      w.executeSkill(hero,bell,hero.pos);check(hero.leydenRiposte,'brace');frames.push(crop());
      w.resolveHit(target,makeSkillInstance(SKILLS.firebolt),hero);step(.02);
      check(!hero.leydenRiposte && hero.leydenCharges===1,'riposte payout');frames.push(crop());
      row('Bell-Hand Riposte · one direct hit',['Before brace','Counter window open','Counter spent · charge earned'],frames);
    }
    if (baseline) return rows;
    {
      const {w,hero,at,equip,foe,step,frame}=arena();const skill=equip('focal_convergence','observatory_array');
      w.executeSkill(hero,skill,at(95));step(.02);const pane=w.actors.find(a=>a.glass?.partner);
      const other=pane.glass.partner;const mid={x:(pane.pos.x+other.x)/2,y:(pane.pos.y+other.y)/2};
      const angle=Math.atan2(other.y-pane.pos.y,other.x-pane.pos.x)+Math.PI/2;
      const flank=sign=>({x:mid.x+sign*25*Math.cos(angle),y:mid.y+sign*25*Math.sin(angle)});
      const prey=foe(flank(1));step(.02);
      const crop=()=>frame(at(95),280),frames=[crop()];prey.pos=flank(-1);step(.01);
      check(w.actors.some(a=>a.glass?.marked===prey.id),'array lock');frames.push(crop());
      step(.92);frames.push(crop());row('Observatory Array · sight and convergence',['Aimed panes','Foe crossed the sightline','Panes release'],frames);
    }
    {
      const {w,hero,at,equip,foe,step,frame}=arena();
      const seed=equip('seed_volley'),cleave=equip('cleave','epiphyte_spores');const prey=foe(at(39));
      const crop=()=>frame(prey.pos,88);w.executeSkill(hero,seed,at(110));step(.10);
      check(prey.statuses.some(s=>s.id==='cultivar_seeded'),'seeded carrier');
      const frames=[crop()];w.executeSkill(hero,cleave,prey.pos);step(.02);
      check(prey.statuses.some(s=>s.id==='spore_pollinated'),'pollen');frames.push(crop());
      step(.45);frames.push(crop());row('Seed carrier and Spore-Pollinated',['Lodged seed','Epiphyte pod opens','Seed and pollen together'],frames);
    }
    {
      const {w,hero,at,equip,foe,step,frame}=arena();
      const bulb=equip('rootstock_bulb','runner_rhizome','taproot_prowler');
      w.executeSkill(hero,bulb,at(50));const plant=w.activeCultivarsOf(hero)[0];const crop=()=>frame(plant.pos,142);
      step(2.3);check(plant.garden.runners.length,'runner');const frames=[crop()];
      const prey=foe(at(90));plant.garden.nextHunt=w.time;step(.28);check(plant.garden.tip,'underground root');frames.push(crop());
      for(let i=0;i<110&&!w.flashes.some(f=>f.fx==='mechanic:burrowEruption');i++) step(.01);
      check(prey.life<prey.maxLife() && !plant.garden.tip,'taproot emergence');frames.push(crop());
      row('Stolon and Taproot · the same plant',['Rooted runner','Ground lifts under the prey','Taproot erupts'],frames);
    }
    {
      const {w,hero,at,equip,step,frame}=arena();
      const cold=equip('cold_vortex'), fire=equip('firebolt','elemental_conduction','alchemical_mulch');
      const physical=equip('seed_volley','alchemical_mulch');
      w.executeSkill(hero,cold,at(110));step(.05);
      const field=w.zones.find(z=>z.inst===cold);
      const crop=()=>frame(field.pos,195), frames=[crop()];
      w.executeSkill(hero,fire,at(290));step(.18);
      check(field.foliarElement==='fire','fire imprint');frames.push(crop());
      w.executeSkill(hero,physical,at(290));step(.18);
      check(field.foliarElement===undefined,'physical restoration');frames.push(crop());
      row('Symbiotic Foliar Feed · one Cold Vortex',['Native cold field','Fire graft on the vortex','Physical shot restores cold'],frames);
    }
    {
      const {w,hero,at,equip,foe,step,frame}=arena();
      const cut=equip('cleave','vacuum_aperture','vortex_guard_rim');
      const front=foe(at(35)),back=foe(at(-35));const crop=()=>frame(at(0),176);
      const frames=[crop()];w.executeSkill(hero,cut,front.pos);step(.02);
      const rim=w.martial.marks().find(m=>m.kind==='rim');
      check(rim && back.pos.x>at(-35).x,'vacuum and rim');frames.push(crop());
      const start={x:rim.x+Math.cos(rim.facing)*(rim.radius+4),y:rim.y+Math.sin(rim.facing)*(rim.radius+4)};
      w.spawnProjectile(back,makeSkillInstance(SKILLS.firebolt),start,rim.facing+Math.PI);
      const shot=w.projectiles.at(-1);shot.speed=170;step(.04);
      check(shot.inst.guardRimReduction>0,'shot crossed guard');frames.push(crop());
      row('Vacuum Aperture and Guard-Rim',['Front and rear foes','Rear pulled · rim raised','Incoming bolt crosses the rim'],frames);
    }
    {
      const {w,hero,at,equip,foe,step,frame}=arena();const art=equip('firebolt','meridian_sight');
      const prey=foe(at(44));const crop=()=>frame(prey.pos,84),frames=[crop()];step(2.05);
      const mark=w.martial.marks().find(m=>m.kind==='point');check(mark,'sight mark');frames.push(crop());
      w.spawnProjectile(hero,art,{x:mark.x,y:mark.y},0);const shot=w.projectiles.at(-1);shot.speed=0;shot.radius=1;step(.02);
      check(w.flashes.some(f=>f.fx==='mechanic:chiRupture' && f.pos.x===mark.x && f.pos.y===mark.y),'meridian rupture');frames.push(crop());
      row('Meridian Sight · precision hit',['Watching the target','Exposed point','Rupture at the point of impact'],frames);
    }
    {
      const {w,hero,at,equip,step,frame}=arena();
      const bell=equip('nectar_censer','thorned_bark'), bulb=equip('rootstock_bulb','forcing_bell','scion_wax');
      const spirit=equip('summon_raging_spirit','dehiscent_husk');
      w.executeSkill(hero,bell,at(44));w.executeSkill(hero,bulb,at(68));
      const stock=w.activeCultivarsOf(hero).find(a=>a.summonInst===bulb);
      const pollen=w.activeCultivarsOf(hero).find(a=>a.summonInst===bell);
      const crop=()=>frame(at(86),195), frames=[crop()];
      const growth=stock.construct.cultivarGrowth;pollen.garden.nextPollen=w.time;step(.05);
      check(stock.construct.cultivarGrowth>growth && w.flashes.some(f=>f.fx==='mechanic:heartwoodPollen'),'pollen tending');frames.push(crop());
      step(.55);w.executeSkill(hero,spirit,stock.pos);const skull=w.actors.find(a=>a.summonInst===spirit);
      skull.pos={x:stock.pos.x+62,y:stock.pos.y};skull.lifespan=.01;step(.05);
      check(skull.dead && w.flashes.some(f=>f.fx==='mechanic:huskSeedfall'),'husk release');frames.push(crop());
      row('Heartwood Bark and Dehiscent Husk',['Dew-Bell beside a socketed bulb','Living pollen tends the bulb','An expired spirit sheds its husk'],frames);
    }
    {
      const {w,hero,at,equip,foe,step,frame}=arena();
      const cut=equip('cleave','galvanic_refirer');hero.skills=[null,null,null,cut];
      const aim=at(36);foe(aim);check(w.useSkill(hero,cut,aim,true),'kata cast');
      const cast=hero.casting, seq=cast.leydenSequence;
      for(const slot of seq.slots.slice()) {
        const edge=Array(6).fill(false);edge[slot]=true;
        for(const keys of [edge,[]]) w.applyInputs(new Map([[w.localSeat.id,{dx:0,dy:0,aim,edge:keys,held:keys}]]),1/60);
      }
      check(seq.matched===2,'both kata beats');
      cast.elapsed=cast.total-.005;step(.01);const crop=()=>frame(at(18),135), frames=[crop()];
      check(w.pendingSteps.some(s=>s.inst.def.id==='kata_sweep'),'sweep earned');step(.14);frames.push(crop());step(.17);frames.push(crop());
      row('Galvanic Kata · two completed binds',['Opening jab','Sweeping kick','Original Cleave resolves'],frames);
    }
    {
      const {w,hero,at,equip,foe,step,frame}=arena('crossroads');
      const mirror=equip('silvered_speculum'),plant=equip('nectar_censer'),bell=equip('leyden_bell');
      const prey=foe(at(57,9)), attacker=foe(at(-24,12));foe(at(97,-22));
      w.executeSkill(hero,mirror,at(57,9));w.executeSkill(hero,plant,at(12,-34));step(.05);
      const pane=w.actors.find(a=>a.summonInst===mirror && a.mirror);
      check(pane && w.activeCultivarsOf(hero).length,'mixed battlefield');prey.pos={...pane.pos};step(.03);
      const crop=()=>frame(at(17,-4),340),frames=[crop()];
      w.executeSkill(hero,bell,hero.pos);check(hero.leydenRiposte,'armed in the field');frames.push(crop());
      w.resolveHit(attacker,makeSkillInstance(SKILLS.firebolt),hero);step(.03);
      check(hero.leydenCharges>0 && !hero.leydenRiposte,'counter in the field');frames.push(crop());
      row('Wayfarer’s Crossroads · all three families',['Pane and Dew-Bell deployed','Bell-Hand armed among enemies','Incoming hit converted to a charge'],frames);
    }
    return rows;
  } finally {restore();}
};
