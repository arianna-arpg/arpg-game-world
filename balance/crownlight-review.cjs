// Match the real cast, target, clock and camera for both Ultimate panel modes.
// Compare illustration-only (names off) to illustration plus the Art name.
const batch=require('./combat-popup-batch.cjs');
exports.entry=require('./cadencehud-review.cjs').entry;
const roster=[
 "hundred_partings",
 "hollow_star",
 "woken_hollow",
 "grave_tide",
 "doom_bell",
 "last_rites",
 "stormcrown",
 "hush_of_the_wake",
 "red_hour",
 "long_cold",
 "rain_of_knives",
 "litany_of_dawn",
 "zenith_cataclysm",
 "glass_cathedral",
 "sovereign_meteor",
 "crimson_deluge",
 "court_of_ashes",
 "forest_of_iron",
 "tectonic_verdict",
 "ossuary_apotheosis",
 "brood_eclipse",
 "martyrs_ledger",
 "supreme_indictment",
 "grand_orrery",
 "citadel_of_raised_stone",
 "spearhead_phalanx",
 "worldbreaker_anvil",
 "banner_of_the_iron_hundred",
 "moon_severing_draw",
 "corrida_of_crimson_sand",
 "eight_gate_breaker",
 "crimson_maelstrom",
 "aegis_of_the_last_bastion",
 "colossus_unbound",
 "bastion_of_quills",
 "sanguine_covenant",
 "sky_lattice_barrage",
 "iron_crux_cage",
 "grand_battery_overdrive",
 "stoop_of_the_sky_sovereign",
 "prismatic_mirage_waltz",
 "gloaming_nocturne",
 "broadside_of_the_black_flag",
 "kiss_of_the_nightshade",
 "dead_mans_hand",
 "imperial_death_warrant",
 "ragnarok_refrain",
 "masquerade_of_mirrors",
 "pandemonium_riot_act",
 "trinity_maelstrom",
 "cataclysm_prism_ray",
 "coronal_prominence",
 "glacial_sarcophagus",
 "lexicon_of_the_first_word",
 "cathedral_of_still_hours",
 "apotheosis_of_dawn",
 "hundred_palm_nirvana",
 "carillon_of_shattered_spheres",
 "panacea_and_pestilence",
 "abyssal_anathema",
 "astral_conjunction",
 "mausoleum_of_hungry_earth",
 "covenant_of_the_dying_choir",
 "conclave_of_the_void_familiar",
 "great_hunt_stampede",
 "eclipse_of_the_broodmother",
 "ascension_of_the_ashen_seraph",
 "carapace_of_the_chitin_queen",
 "awakening_of_the_astral_behemoth",
 "cataphract_of_the_sun_throne",
 "thundering_hussar_charge",
 "tempest_of_the_living_sky",
 "caldera_of_the_great_geyser",
 "earthshaker_sky_suplex",
 "apotheosis_of_the_stolen_crown",
 "cathedral_of_living_glass",
 "amber_sarcophagus",
 "gilded_indictment",
 "second_hand_of_the_unmade",
 "phantom_troupe_curtain",
 "deja_vu_fusillade",
 "echo_of_the_first_mantra",
 "crucible_of_no_exit",
 "chamber_of_infinite_angles",
 "sanguine_amphitheatre",
 "furnace_of_unwritten_hours",
 "grand_guignol_catenary",
 "constellation_of_driven_iron",
 "choir_of_the_linked_soul",
 "helios_panopticon_array",
 "grand_syzygy_eclipse",
 "horologium_of_the_last_meridian",
 "world_tree_overbloom",
 "primordial_eden_canopy",
 "lodestar_rail_cataclysm",
 "domesday_chancery",
 "archimedes_burning_heavens",
 "theatre_of_the_red_strings",
 "high_noon_deadeye_reckoning",
 "sanctus_of_the_seven_seals",
 "monolith_of_the_ossuary_pact",
 "wildhunt_of_the_eternal_bough"
];
const enemy=["hollow_star","grand_orrery","tectonic_verdict","cathedral_of_living_glass","gilded_indictment","second_hand_of_the_unmade"];
const cases=[...roster,...enemy].map((art,i)=>({art,enemy:i>=roster.length,
 id:'crownlight-'+(i>=roster.length?'enemy-':'')+art.replaceAll('_','-')}));
cases[0].roster=roster.slice().sort().join(',');
exports.cases=cases;
exports.inspectBatches=async(win,dir,refresh)=>{
 const ids=process.env.POPUP_REVIEW_CASE?.split(',');
 const selected=cases.filter(c=>!ids||ids.includes(c.id));
 if(!selected.length)throw Error('No matching crownlight encounters');
 // Optional check with the full game HUD and normal camera. No duplicate files.
 if(process.env.CROWNLIGHT_HUD==='1'){
   await win.webContents.executeJavaScript('__game.hydrated()');
   await win.webContents.executeJavaScript("window.requestAnimationFrame=()=>0;__game.account().ledger.prologue_lived=1;__game.devStartRun('warrior');__game.ui.hideAll();__game.step(90);__game.hold(true);");
   for(const row of selected){
     refresh();
     const shot=await win.webContents.executeJavaScript('('+encounter.toString()+')('+JSON.stringify({...row,hud:true,before:false})+')');
     if(shot.error)throw Error(shot.error);
     console.log(shot.image);
   }
   return;
 }
 const takes=selected.map((row,i)=>({...row,warmup:i===0}));
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--crownlight-before'),takes,encounter);
};
async function encounter(row){
 function prepare(w,def,enemy,at,makeSkillInstance){
  const hero=w.player;
  w.meta.xpNeeded=1e7;w.nextBearingAt=w.classClaimNextAt=Infinity;
  w.actors=[hero];w.encounters=[];w.zone.objective={kind:'none'};w.exits=[];
  const foe=w.createMonster('zombie',1,'enemy');
  foe.tier=hero.tier;w.actors.push(foe);
  hero.pos={...at};foe.pos={x:at.x+88,y:at.y-8};
  const caster=enemy?foe:hero,target=enemy?hero:foe;
  for(const a of [caster,target]){a.sheet.setBase('mana',5000);a.sheet.setBase('life',30000);a.fillResources();}
  target.invulnerable=true;
  if(def.id==='last_rites')caster.life=caster.maxLife()*.3;
  const inst=makeSkillInstance({...def,requirements:undefined},1,2);
  caster.skills[0]=inst;
  const eff=caster.gaugeEff(inst);if(eff)(inst.state??={}).gauge=eff.need;
  if(def.pool)caster.pools.set(def.pool.id,def.pool.cap);
  if(def.chargeCost)caster.charges.set(def.chargeCost.charge,5);
  const ok=w.useSkill(caster,inst,{...target.pos},true);
  let frames=0;
  while(ok&&!w.eyecatch&&frames<210){
    if(caster.casting)caster.casting.held=frames<58;
    w.update(1/60);frames++;
  }
  if(!ok||w.eyecatch?.skillId!==def.id)throw Error(def.id+' accepted='+ok+' cast='+caster.casting?.mode+' time '+frames);
  return {target,caster,inst,frames};
 }
 const {art,enemy,id,before}=row;
 const {makeSimWorld,makeSkillInstance,SKILLS,seedGlobalRandom}=window.familyReview;
 const {camera,clearing}=window.pairedCombat;
 const r=__game.renderer,opt=__game.settings(),check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
 const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse,opt.ultimateTitles];
 const reset=seedGlobalRandom(7708);
 try{
   if(row.roster)check(Object.values(SKILLS).filter(a=>a.ultimate).map(a=>a.id).sort().join(',')===row.roster,'Ultimate roster changed');
   opt.ultimateTitles=!before;
   opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,false]));
   opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,false]));
   const def=SKILLS[art],painting=await window.retinueReview.warm(art);
   check(painting,'missing selected art');
   const w=makeSimWorld('warrior',31671);w.loadZone('crossroads');
   const at=clearing(w,w.player,160,[],346);
   check(at,'no clearing');
   const {caster,target,inst,frames:windup}=prepare(w,def,enemy,at,makeSkillInstance);
   const pane=w.eyecatch;
   check(pane.side===(enemy?'enemy':'ally')&&pane.casterId===caster.id,'wrong side');
   r.padAim=null;r.hudMouse={x:-999,y:-999};
   const cam=camera(w,r,before,480,300,true),focus={x:at.x+40,y:at.y};
   const span=521,trace=[],tiles=[],frames=[];
   let original,painted=0;
   const name=(enemy?'Enemy · ':'')+def.name+' · '+pane.style;
   if(row.hud){
     r.worldOnly=false;r.directorCinematic=false;r.directorFocus=null;
     for(let i=0;i<=31;i++){w.update(1/60);if(!(i%6)||i===31)r.render(w);}
     const tile=document.createElement('canvas');tile.width=864;tile.height=Math.round(864*r.canvas.height/r.canvas.width);
     const c=tile.getContext('2d');c.drawImage(r.canvas,0,0,tile.width,tile.height);
     if(r.pixelScale<1)c.drawImage(r.overlay,0,0,tile.width,tile.height);
     // Read both modes on the very same frame with the game's bound key.
     const inspectKey=opt.keybinds.inspectTooltips;
     const key=type=>window.dispatchEvent(new KeyboardEvent(type,{key:inspectKey,bubbles:true,cancelable:true}));
     function checkMode(titles){
       const sheet=document.createElement('canvas');
       sheet.width=r.uiW;sheet.height=r.uiH;
       const ctx=sheet.getContext('2d'),ink=[],pics=[];
       ctx.fillText=msg=>ink.push(msg);
       ctx.drawImage=pic=>pics.push(pic);
       const view=Object.create(r);
       view.ctx=ctx;view.drawEyecatch(w);
       check(ink.join(' ')===(titles?def.name:'') && pics.includes(painting),'Inspect mode '+titles);
     }
     checkMode(true);
     opt.ultimateTitles=false;
     checkMode(false);
     try{key('keydown');checkMode(true);}finally{key('keyup');}
     checkMode(false);
     return {image:tile.toDataURL('image/jpeg',.91)};
   }
   // The cropped camera supplies only the battlefield. Composite the native
   // pane once at the review aspect, never again on the source canvas.
   r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.35);
   // Let the client finish its initial lighting transition before the
   // first take. Keep the combat and pane clocks at their starting values.
   if(row.warmup){
     for(let i=0;i<40;i++){
       cam.render(focus,span);
       if(i%5===0)await new Promise(resolve=>setTimeout(resolve,180));
     }
   }
   const reader=Object.create(r);
   for(let frame=0;frame<48;frame++){
     const restore=seedGlobalRandom(9900+frame);
     try{
       if(frame)for(let n=0;n<2;n++){
         if(caster.casting)caster.casting.held=frame<33;
         w.update(1/60);
       }
       const tile=cam.render(focus,span),c=tile.getContext('2d'),fill=c.fillText.bind(c),image=c.drawImage.bind(c);
       const labels=[];
       c.fillText=(s,...args)=>{labels.push(s);fill(s,...args);};
       let seen=false;
       c.drawImage=(img,...args)=>{if(img===painting)seen=true;image(img,...args);};
       Object.assign(reader,{ctx:c,uiW:800,uiH:500});
       c.save();c.scale(.6,.6);reader.drawEyecatch(w);c.restore();
       if(seen)painted++;
       check(labels.join(' ')===(seen&&!before?def.name:''),'wrong name or extra caption '+labels.join(' '));
       trace.push([windup,w.timeflow.age,w.time,caster.pos.x,caster.pos.y,target.life,w.eyecatch?.skillId??null]);
       if(frame===16)original=cam.still('Artwork only',name,tile);
       if([2,7,16,25,32].includes(frame))frames.push(cam.still(name,(frame/30).toFixed(2)+' s',tile));
       tiles.push({tile});
     }finally{restore();}
   }
   check(painted>22,'missing or short illustration '+painted);
   const pairing={trace,span},motion=cam.pack(tiles,[{label:name,seconds:16/30}]);motion.fps=30;
   if(before)return {id,paired:true,pairing,motion,original};
   return {id,paired:true,pairing,motion,name,frames,defaultFrame:2,previousCaption:pane.title,
     note:def.description.trim()};
 }catch(e){return {error:id+' '+e.stack};}
 finally{
   [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim,r.hudMouse,opt.ultimateTitles]=save;
   reset();
 }
}
// Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof') && process.argv[1].endsWith('crownlight-review.cjs')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-crownlight-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      if(process.argv[arg+1]==='match'){
        // Compare a strip of the battlefield away from the caption or panel.
        // Check the entire timeline for a client still fading in on one side.
        async function exposure(a,b,enemy,sunder){
          const canvas=document.createElement('canvas');
          canvas.width=24;canvas.height=14;
          const c=canvas.getContext('2d',{willReadFrequently:true});
          async function sample(m){
            const pic=new Image();pic.src=m.image;await pic.decode();
            const readings=[];
            for(let i=0;i<m.count;i++){
              // The diagonal band leaves a clear strip at the upper left.
              const x=i%m.cols*m.width+(sunder||enemy?16:384);
              const y=Math.floor(i/m.cols)*m.height+(sunder?0:50);
              c.drawImage(pic,x,y,80,sunder?32:114,0,0,24,14);
              const data=c.getImageData(0,0,24,14).data;
              let sum=0;
              for(let j=0;j<data.length;j+=4)sum+=data[j]+data[j+1]+data[j+2];
              readings.push(sum/(24*14*3));
            }
            pic.src='';
            return readings;
          }
          const left=await sample(a),right=await sample(b);
          return Math.max(...left.map((n,i)=>Math.abs(n-right[i])));
        }
        let checked=0;
        for(const {id,enemy} of cases){
          const file=path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json');
          if(!fs.existsSync(file))continue;
          const {motion,originalMotion,name}=JSON.parse(fs.readFileSync(file,'utf8'));
          const delta=await win.webContents.executeJavaScript('('+exposure.toString()+')('+[motion,originalMotion,enemy,name.endsWith(' · sunder')].map(x=>JSON.stringify(x)).join(',')+')');
          if(delta>5)console.log(id,delta.toFixed(2));
          checked++;
        }
        console.log('Compared',checked,'pairs');
        return;
      }
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        return row.frames[frame].image;
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=236,h=148;
        c.width=w*3;c.height=h*Math.ceil(list.length/3);
        for(const [i,img] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,i%3*w,Math.floor(i/3)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.93);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}
