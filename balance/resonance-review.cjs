// Real UI actions on staged seats. "Late" changes the rule after the menu
// opens. The same courses also press controls which were disabled all along.
const assert=require('node:assert/strict');
function roster(api){
  const rows=[];
  function add(kind,reason,what,details,props,disabled=false){
    const id=['resonance',kind,props.skill??props.tier,props.rarity,props.level,reason,disabled?'early':''].filter(Boolean).join('-').replaceAll('_','-');
    rows.push({id,kind,reason,name:what+(disabled?' · Already disabled':''),note:details,disabled,...props});
  }
  for(const early of [false,true]){
    for(const [i,rarity] of Object.keys(api.SKILL_RARITIES).entries()){
      const label=api.SKILL_RARITIES[rarity].label,skill=i%2?'firebolt':'cleave';
      for(const [kind,what,note] of [
        ['copies','Missing copy','An empty leaf interrupts the gathering Memories.'],
        ['locked','Locked copy','The Keeper’s mark catches on the protected Memory.'],
        ['gift','Granted copy','The bound gift cannot be sacrificed.']
      ])add('merge',kind,label+' · '+what,note+' The Font keeps every ingredient.',{rarity,skill},early);
    }
    for(const d of api.ABILITY_ESSENCES)for(const dir of ['up','down']){
      if(dir==='up'?d.tier===api.ABILITY_ESSENCES.length:d.tier===1)continue;
      add('convert',dir,(dir==='up'?'Refine':'Break down')+' · '+d.label,dir==='up'?
        'The available wisps rise, but the missing offering prevents them from joining.':
        'The empty source cannot split. The lower tier receives nothing.',{tier:d.tier},early);
    }
    for(const skill of ['cleave','firebolt']){
      for(const reason of ['cost','hot','foe']){
        const hint=reason==='cost'?'Missing Essence':reason==='hot'?'Still in combat':'Nearby enemy';
        add('reset',reason,'Unmake '+api.SKILLS[skill].name+' · '+hint,
          'The chosen branch remains intact. '+(reason==='cost'?'The offering is short.':'A field Font uses the same combat restrictions as the rack.'),
          {skill},early);
      }
    }
  }
  const explanations={
    hot:['Still in combat','The last blow is too recent. Embers flicker out at the seat.'],
    foe:['Foe nearby','Approaching jaws close at the seat.'],
    clock:['Cooling down','The turning hourglass catches before the last grain falls.'],
    cast:['Casting','A strand stays tethered to the active cast.'],
    life:['Life owed','A blood drop stays bound until the life debt is paid.'],
    mana:['Mana owed','A sapphire drop stays bound until the mana debt is paid.'],
    full:['No space','The pack tightens. The Art and its Inscriptions stay together.'],
    rack:['No empty seat','The rack is full. Aim at a seated Art to replace it.'],
    cap:['Learning limit','A known Art still counts even if it is off the rack.'],
    attributes:['Attribute requirement','The missing attribute catches the Memory. Hover the Art for the exact requirement.'],
    granted:['Equipment grant','The worn piece controls this Art. No loose Memory is created.'],
  };
  for(const [i,skill] of ['cleave','firebolt'].entries()){
    const name=api.SKILLS[skill].name,debt=i?'mana':'life',support=i?'splitting':'brutality';
    for(const [kind,title,keys] of [
      ['learn','Learn',['attributes','rack','cap']],
      ['replace','Replace',['attributes','hot','foe','clock','cast',debt,'full']],
      ['recover','Reclaim',['hot','foe','clock','cast',debt,'full']],
      ['cell','Drag to pack',['hot','foe']],
    ])for(const reason of keys){
      const [label,note]=explanations[reason],source=reason===debt?(i?'overclock':'blood_mortgage'):skill;
      add(kind,reason,title+' · '+api.SKILLS[source].name+' · '+label,note,{skill,source,support});
    }
    for(const disabled of [false,true]){
      for(const [j,band] of api.SKILL_LEVEL_BANDS.entries()){
        const level=band-1;
        add('deepen','cost',name+' · Level '+band,'An empty offering catches on the next rung. The level is unchanged.',{skill,level,support},disabled);
      }
      add('socket','cost',api.SUPPORTS[support].name+' · Seated','The missing Essence is marked on the Inscription itself.',{skill,support},disabled);
    }
    add('loose','cost',api.SUPPORTS[support].name+' · Loose','A change in the wallet removes the upgrade pip. The mark stays with the same bag item.',{skill,support});
  }
  for(const kind of ['cell','replace','deepen','menu'])
    add(kind,'granted','Cindervigil · '+({cell:'Bag drop',replace:'Replace',deepen:'Level',menu:'Reclaim'})[kind],
      explanations.granted[1],{skill:'firebolt',source:'firebolt'});
  return rows;
}

exports.entry=require('./font-rite-review.cjs').entry+
  '\nimport { freeCellCount as rsRoom } from "./engine/gemitems";'+
  '\nimport { rollItem as rsRoll } from "./engine/itemgen";'+
  '\nimport { dndCarried as rsCarry } from "./ui/dnd";'+
  '\nimport { loadAbilityArtwork as rsLoad } from "./render/abilityArtworkCache";'+
  '\nimport { abilityArtworkUrl as rsUrl } from "./render/abilityArtwork";'+
  '\nimport { skillLevelAbilityCost as rsPrice,supportLevelAbilityCost as rsSupport } from "./data/essences";'+
  '\nwindow.resonanceReview={...window.fontReview,room:rsRoom,roll:rsRoll,carry:rsCarry,price:rsPrice,supportPrice:rsSupport,'+
  'warm:ids=>Promise.all(ids.map(id=>rsLoad(rsUrl("skill",id)))),roster:'+roster+'};';

async function stage(row,prior){
  const api=window.resonanceReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(312104);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorFocus];
  const {kind,skill,source=skill,reason,rarity,disabled,tier,support}=row;
  const font=['merge','convert','reset'].includes(kind),bag=['learn','loose'].includes(kind);
  const field=!font||kind==='reset'&&reason!=='cost',drag=kind==='replace'||kind==='cell';
  const w=api.makeSimWorld(skill==='firebolt'?'magician':'warrior',47001),p=w.player,s=w.localSeat,m=s.meta;
  w.account.features.add(api.FEATURE.UNLOCK_ALL_GEMS);
  w.loadZone(field?'crossroads':'lastlight');
  w.actors=w.actors.filter(a=>a.team!=='enemy');p.invulnerable=true;p.level=80;
  if(font){
    if(field)w.fonts=[{pos:{x:p.pos.x,y:p.pos.y-40},tier:p.tier}];
    else {const f=w.fonts[0];p.pos={x:f.pos.x,y:f.pos.y+48};p.tier=f.tier??0;}
    check(w.nearFont(s),'station unreachable');
  }
  m.items=[];m.knownSkills.clear();p.skills.fill(null);m.abilityEssences={};
  for(const attr of ['strength','intelligence','dexterity'])m.attrs[attr]=99;
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.12);
  const cam=window.pairedCombat.camera(w,r,prior,480,114,true);
  const focus={x:p.pos.x,y:p.pos.y-29};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(17213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  for(let i=0;i<6;i++){for(let j=0;j<45;j++)w.update(1/60);draw(0);}
  w.lastCombatAt=-999;
  const art=(id,level=4,rarity='rare')=>api.makeSkillGem(api.SKILLS[id],level,rarity);
  const bind=(id,slot,level)=>{
    const a=art(id,level);
    m.knownSkills.set(id,a);
    if(slot>=0)p.skills[slot]=a;
    return a;
  };
  const put=a=>{const it=api.makeSkillGemItem(a);check(api.autoPlace(m.items,it),'missing cell');return it;};
  const grant=()=>{
    m.knownSkills.delete('firebolt');p.skills[0]=null;
    m.equipped.helmet=api.roll({ilvl:20,uniqueId:'cindervigil'});
    w.recalcSeat(s);w.bindSkill(0,'firebolt',s);
    check(p.skills[0]?.grantedBy,'missing grant');
  };
  let selector,origin,artInst,input,price,essence,donor,need,foe,site,owner,line,template;
  const cfg=api.FONT_CFG;
  const payment=cost=>{
    price=cost;essence=api.abilityEssenceOfTier(cost.tier);
    m.abilityEssences[essence.id]=cost.count;
    site=24925;owner='spendAbilityEssence';
    line='needs '+price.count+'× '+essence.label;template='needs ‹cost.count›× ‹def.label›';
  };
  if(kind==='merge'){
    need=api.skillMergePlan([],skill,rarity).need;
    for(let j=0;j<need;j++)donor=put(art(skill,j+1,rarity));
    selector='[data-fontmerge="'+skill+':'+rarity+'"]';
    site=24719;owner='fontMergeSkill';line='the font asks '+need+' alike';
  }else if(kind==='convert'){
    const up=reason==='up';
    payment({tier,count:up?cfg.convertUp:1});
    selector='[data-fontconv="'+tier+':'+reason+'"]';
    site=up?24760:24770;owner='fontConvertEssence';
    line=up?'the font asks '+cfg.convertUp+'× '+essence.label:'no '+essence.label+' to break';
    template=up?'the font asks ‹FONT_CFG.convertUp›× ‹from.label›':'no ‹from.label› to break';
  }else if(kind==='reset'){
    artInst=bind(skill,0,skill==='cleave'?7:16);
    const graph=api.treeGraph(artInst.def);
    const node=graph.order.find(id=>!api.treeNodeRefusal(artInst,id));check(node,'no node');
    artInst.treeNodes=[node];check(!w.memorySecondaryRefusal(skill),'sealed');
    payment({tier:api.essenceTierForLevel(artInst.level),count:cfg.reset.count});
    selector='[data-fontreset="'+skill+'"]';
    if(reason!=='cost'){site=24792;owner='fontResetTree';template='‹why›';}
  }
  else {
    const other=skill==='cleave'?'firebolt':'cleave';
    if(reason==='granted'&&kind!=='deepen')grant();
    else if(!bag)artInst=bind(source,0,row.level);
    if(kind==='learn'||kind==='replace'){
      if(reason==='rack'||reason==='cap'){
        const pool='war_cry heavy_strike frost_nova chain_lightning flame_arrow summon_bone_golem ballista_sentry shadow_step consecration'.split(' ');
        for(let j=0;j<p.skills.length;j++)bind(pool[j],reason==='cap'&&j===0?-1:j);
      }
      const incoming=bag||reason==='attributes'?skill:other;
      if(reason==='full')bind(incoming,1);
      input=put(art(incoming));
      if(reason==='attributes'){
        const req=api.SKILLS[incoming].requirements;
        for(const name of Object.keys(req))m.attrs[name]=0;
        check(!w.meetsRequirements(incoming,s),'missing requirement');
      }else{
        Object.assign(m.attrs,api.SKILLS[incoming].requirements);
        check(w.meetsRequirements(incoming,s),'incoming gated');
      }
      origin='[data-bag-item][data-item-uid="'+input.uid+'"]';
      selector=bag?origin:'[data-drop="rackSeat:0"]';
      owner='learnSkill';
      site=({attributes:24477,rack:24485,cap:24493,full:24522})[reason]??24508;
      line=reason==='attributes'?'requirements unmet':bag?'every seat is taken':'no room in the bag';
    }else if(kind==='recover'||kind==='cell'||kind==='menu'){
      origin='[data-drop="rackSeat:0"]';
      selector=kind==='cell'?'[data-cell="3:2"]':kind==='menu'?origin:'button[data-rackunbind="0"]';
      if(kind==='recover'&&reason==='full')artInst.sockets[0]=api.mintSupportInstance(api.SUPPORTS[support],1);
      site=reason==='full'?24673:24662;owner='unlearnSkill';line='no room in the bag';
    }else if(kind==='deepen'){
      payment(api.price(artInst.level+1));
      selector='button[data-levelup="'+skill+'"]';
    }else{
      const gem=api.mintSupportInstance(api.SUPPORTS[support],1);
      payment(api.supportPrice(2));
      if(kind==='socket'){
        artInst.sockets[0]=gem;
        selector='button[data-gemlvl="'+skill+':0"]';
      }else{
        input=w.grantSupportGemItem(s,gem);
        selector='button[data-gemlvl-inv="'+input.uid+'"]';
      }
    }
    if(reason==='full'){
      while(api.room(m.items)>0)check(w.grantSupportGemItem(s,api.mintSupportInstance(api.SUPPORTS.efficiency,1)),'fill');
    }
    if(reason==='granted'){
      site=kind==='deepen'?31479:24654;owner=kind==='deepen'?'levelUpSkill':'unlearnSkill';
      line=kind==='deepen'?"its level is the gear's to give":'granted by your gear — take the piece off instead';
    }
    await api.warm([...new Set([source,other,...p.skills.filter(Boolean).map(a=>a.def.id)])]);
  }
  const deny=()=>{
    if(kind==='merge'){
      if(reason==='copies')m.items.splice(m.items.indexOf(donor),1);
      if(reason==='gift')donor.gem.granted=true;
      if(reason==='locked')donor.locked=true;
      check(api.skillMergePlan(m.items,skill,rarity).refusal===line,'no merge gate');
    }else if(reason==='cost'||kind==='convert')m.abilityEssences[essence.id]=price.count-1;
    else if(reason==='granted'&&kind==='deepen')grant();
    else if(['hot','foe','clock','cast','life','mana'].includes(reason)){
      if(reason==='hot')w.lastCombatAt=w.time;
      else if(reason==='foe'){
        foe=w.createMonster('dire_wolf',1,'enemy');foe.tier=p.tier;
        foe.pos={x:p.pos.x+94,y:p.pos.y};w.actors.push(foe);
      }else if(reason==='clock')p.cooldowns.set(source,5);
      else if(reason==='cast')p.casting={inst:artInst,mode:'cast',aim:{x:p.pos.x+100,y:p.pos.y},elapsed:0,total:2,held:false,baseMult:1};
      else p.overdrive[reason]={inst:artInst,debt:7,idle:0};
      line=font?w.swapRefusal(s,'socket'):w.unlearnRefusal(artInst,s)?.why;
      check(line,'no field gate');
      if(!font)template='‹r.why›';
    }
  };
  const popup=!disabled&&kind!=='menu'&&kind!=='cell';
  if(disabled)deny();
  if(font){
    ui.fontTab='merge';ui.showFont(s.id);
    ui.fontMenu.querySelector('[data-fonttab="'+kind+'"]').click();
  }else if(bag)ui.openInventory(s.id);
  else ui.toggleBuildPanel();
  const button=()=>document.querySelector(selector);
  check(button()&&!!button().disabled===disabled,'missing action '+selector+' '+button()?.disabled);
  const motion=ui.memoryBlockMotion,inkCanvas=()=>document.querySelector('canvas[data-memory-block]');
  const tiles=[],frames=[],ink=new Set(),calls=[],hit=5;
  let rect,lastImage,contact,initial,active=0;
  const speak=w.text.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return speak(pt,msg,...args);};
  const state=()=>JSON.stringify([m.items.map(i=>[i.uid,i.x,i.y,i.locked,i.gem]).sort((a,b)=>a[0]-b[0]),
    [...m.knownSkills.values()].map(a=>[a.def.id,a.level,a.treeNodes,a.sockets.map(g=>g&&[g.def.id,g.level])]),
    p.skills.map(a=>a?.def.id),m.abilityEssences]);
  const fire=(el,type,x,y)=>el.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,button:0,buttons:type==='pointerup'?0:1,clientX:x,clientY:y,pointerId:1,pointerType:'mouse'}));
  api.live={
    rect(){
      document.getAnimations().forEach(a=>{if(a.effect?.getComputedTiming().iterations!==Infinity)try{a.finish();}catch{}});
      if(drag){
        const src=document.querySelector(origin);
        src.scrollIntoView({behavior:'instant',block:'nearest'});
        const b=src.getBoundingClientRect(),x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2);
        fire(src,'pointerdown',x,y);fire(src,'pointermove',x+14,y);
        check(api.carry(),'lift failed');
      }
      const t=button();
      t.scrollIntoView({block:'center',behavior:'instant'});
      const b=t.getBoundingClientRect();
      const x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2);
      check(b.width>0&&x>0&&x<innerWidth&&y>0&&y<innerHeight,'not visible '+[x,y]);
      contact=[x,y];
      if(drag){
        fire(t,'pointermove',x,y);
        const actual=document.elementFromPoint(x,y)?.closest('[data-drop]')?.dataset.drop;
        check(actual===t.dataset.drop,'wrong destination '+actual);
      }
      rect={width:480,height:222,x:Math.max(0,Math.min(innerWidth-480,x-(font?402:kind==='socket'?334:232))),y:Math.max(0,Math.min(innerHeight-222,y-110))};
      return rect;
    },
    click(){
      if(!disabled)deny();
      calls.length=w.texts.length=w.notices.length=0;
      initial=state();
      const t=button();
      if(drag){fire(t,'pointerup',...contact);check(!api.carry(),'still dragging');}
      else if(kind==='learn'||kind==='menu')t.dispatchEvent(new MouseEvent(kind==='menu'?'contextmenu':'dblclick',{bubbles:true,button:kind==='menu'?2:0,clientX:contact[0],clientY:contact[1]}));
      else {fire(t,'pointerdown',...contact);fire(t,'pointerup',...contact);t.click();}
      check(initial===state(),'Memory or wallet changed on refusal');
      check(JSON.stringify(calls)===JSON.stringify(prior&&popup?[line]:[]),'wrong popup '+calls+' expected '+line);
      if(!prior){
        check(inkCanvas()&&!w.texts.length&&!w.notices.length,'missing feedback');
        check(inkCanvas().dataset.memoryBlock===reason,'wrong mark '+inkCanvas().dataset.memoryBlock);
      }
      // Holding these test-only states through a full simulation tick would
      // complete the staged cast or start automatic debt recovery.
      if(reason==='cast')p.casting=null;
      if(reason==='life'||reason==='mana')delete p.overdrive[reason];
    },
    advance(i){
      if(prior||i<hit)return;
      motion.frame((i-hit)*50);
      const c=inkCanvas();
      if(i===49)check(!c,'ink stuck');
      if(!c)return;
      const b=c.getBoundingClientRect(),a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      let n=0;
      for(let j=3;j<a.length;j+=4)if(a[j]>90){
        n++;
        const x=b.x+((j>>2)%c.width)*b.width/c.width,y=b.y+Math.floor((j>>2)/c.width)*b.height/c.height;
        check((j>>2)%c.width>1 && (j>>2)%c.width<c.width-2 && j>c.width*8 && j<a.length-c.width*8,'mark cropped by overlay');
        check(x>=rect.x&&x<rect.x+rect.width&&y>=rect.y&&y<rect.y+rect.height,'clipped '+[x,y,rect.x,rect.y]);
      }
      if(n>65)active++;
    },
    async collect(i,src){
      if(src){lastImage=new Image();lastImage.src=src;await lastImage.decode();}
      const tile=document.createElement('canvas');tile.width=480;tile.height=338;
      const g=tile.getContext('2d'),strip=draw(i);
      if(prior&&popup&&i>=hit){
        const c=strip.getContext('2d'),ff=c.fillText,reader=Object.create(r);reader.ctx=c;
        c.fillText=function(str,...args){ink.add(str);return ff.call(this,str,...args);};
        // As in the shared comparison camera, keep a long legacy
        // explanation inside the field excerpt. Draw the original kind and
        // style and keep the full caption in the text of the review.
        c.save();c.translate(240,57);
        const text=w.texts.find(t=>t.text===line);
        if(text){
          c.font='bold '+text.size+'px Verdana';
          const zoom=Math.min(1,452/(c.measureText(line).width+8));
          c.scale(zoom,zoom);
        }
        c.translate(-focus.x,-focus.y);
        try{reader.drawTexts({...w,player:p,texts:w.texts.filter(t=>t.text===line)});}
        finally{c.restore();c.fillText=ff;}
      }
      g.drawImage(strip,0,0);g.fillStyle='#b18a50';g.fillRect(0,114,480,2);g.drawImage(lastImage,0,116);
      tiles.push({tile});
      const j=[4,11,20,28,49].indexOf(i);
      if(j>=0)frames.push(cam.still(['Before','Approach','Contact','Release','Settled'][j],row.note,tile));
      if(i>=hit)for(let j=0;j<3;j++)w.update(1/60);
    },
    finish(){
      if(prior&&popup)check(ink.has(line),'unseen original '+[...ink]);
      if(!prior){
        check(active>=12,'insufficient motion '+active);
        const pixels=i=>tiles[i].tile.getContext('2d').getImageData(0,116,480,222).data;
        const a=pixels(20),b=pixels(49);
        let change=0;for(let j=0;j<a.length;j+=4)if(Math.abs(a[j]-b[j])+Math.abs(a[j+1]-b[j+1])+Math.abs(a[j+2]-b[j+2])>85)change++;
        check(change>100,'invisible overlay '+change);
      }


      const pairing={contact,zone:w.zone.id,action:row.id,line};
      const motion=window.pairedCombat.camera(w,r,prior,480,338).pack(tiles,[{label:row.name,seconds:hit/20}]);
      const previousCaption=popup?line:disabled?'Unavailable control':drag?'Blocked landing preview':'No response';
      if(prior)return {original:cam.still('Original',previousCaption,tiles[11].tile),originalMotion:motion,pairing};
      const events=popup?[{file:'src/engine/world.ts',line:site}]:[];
      return {id:row.id,name:row.name,note:row.note,previousCaption,frames,defaultFrame:2,motion,pairing,
        recordedAt:events,archiveSites:events,...(popup?{archiveOwner:owner}:{}),relatedCaptions:popup?[line,template].filter(Boolean):[]};
    },
    checkRetry(){
      check(!inkCanvas()&&initial===state(),'rejection did not settle');
      if(font){
        if(kind==='merge'){
          if(!m.items.includes(donor))m.items.push(donor);
          donor.locked=false;donor.gem.granted=false;
        }
        if(price)m.abilityEssences[essence.id]=price.count;
        if(foe)w.actors=w.actors.filter(a=>a!==foe);
        w.lastCombatAt=-999;
        ui.refreshFont();check(button()&&!button().disabled,'retry unavailable');
        button().click();check(w.lastFont.get(s)&&!inkCanvas(),'ritual retry');
      }else if(reason==='cost'){
        m.abilityEssences[essence.id]=price.count;
        ui.refreshInventory();if(!bag)ui.refreshSkills?.();
        check(button()&&!button().disabled,'unfunded retry');
        button().click();check(!m.abilityEssences[essence.id]&&!inkCanvas(),'funded retry');
      }
    },
    stop(){
      ui.fontRiteMotion?.stop();motion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);r.directorFocus=saved[7];restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('resonance',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' different action');
});

// Original strings and suppression are available only to the matched
// control build. Live code never translates English back into a motif.
const originals=[
  [
    "    const issue = this.attributeIssue(inst.def.id, seat);\n    if (issue) return this.blockMemory(seat, p, 'learn:' + uid, { kind: 'attributes', missing: issue.missing }, onAutoPack);",
    "    if (!this.meetsRequirements(inst.def.id, seat)) {\n      this.failNote(p, 'learn:' + uid, onAutoPack ?? 'requirements unmet');\n      return false;\n    }"
  ],
  [
    "if (slot === undefined) return this.blockMemory(seat, p, 'learn:' + uid, { kind: 'rack' }, onAutoPack);",
    "if (slot === undefined) { this.failNote(p, 'learn:' + uid, onAutoPack ?? 'every seat is taken'); }"
  ],
  [
    "      return this.blockMemory(seat, p, 'learn:' + uid, { kind: 'cap' }, onAutoPack);",
    "      this.failNote(p, 'learn:' + uid, onAutoPack ?? 'every seat is taken');\n      return false;"
  ],
  [
    "if (r) return this.blockMemory(seat, p, d.def.id + ':' + r.key, { kind: r.block });",
    "if (r) { this.failNote(p, d.def.id + ':' + r.key, r.why); return false; }"
  ],
  [
    "      return this.blockMemory(seat, p, 'learn:' + uid, { kind: 'full' });",
    "      this.failNote(p, 'learn:' + uid, 'no room in the bag');\n      return false;"
  ],
  [
    "return this.blockMemory(seat, p, skillId + ':granted', { kind: 'granted' });",
    "this.failNote(p, skillId + ':granted', 'granted by your gear — take the piece off instead');"
  ],
  [
    "if (r) return this.blockMemory(seat, p, skillId + ':' + r.key, { kind: r.block });",
    "if (r) { this.failNote(p, skillId + ':' + r.key, r.why); return false; }"
  ],
  [
    "      return this.blockMemory(seat, p, skillId + ':bagfull', { kind: x !== undefined ? 'occupied' : 'full' });",
    "      this.failNote(p, skillId + ':bagfull',\n        x !== undefined ? 'no room there' : 'no room in the bag');\n      return false;"
  ],
  [
    "      return this.blockMemory(seat, p, 'fontmerge:' + skillId, mergeBlock(plan, m.items, skillId, rarity));",
    "      this.failNote(p, 'fontmerge:' + skillId, plan.refusal ?? 'Merging is unavailable.');\n      return false;"
  ],
  [
    "      return this.blockMemory(seat, seat.actor, skillId + ':granted', { kind: 'granted' });",
    "      this.failNote(seat.actor, skillId + ':granted', 'its level is the gear\\'s to give');\n      return false;"
  ],
  [
    "      return this.blockMemory(seat, seat.actor, noteKey, { kind: 'cost', cost, have });",
    "      this.failNote(seat.actor, noteKey, `needs ${cost.count}× ${def.label}`);\n      return false;"
  ],
  [
    "        return this.blockMemory(seat, p, 'fontconv:' + from.id,\n          { kind: 'up', cost: { tier, count: FONT_CFG.convertUp }, have: m.abilityEssences[from.id] ?? 0 });",
    "        this.failNote(p, 'fontconv:' + from.id, `the font asks ${FONT_CFG.convertUp}× ${from.label}`);\n        return false;"
  ],
  [
    "        return this.blockMemory(seat, p, 'fontconv:' + from.id, { kind: 'down', cost: { tier, count: 1 }, have: 0 });",
    "        this.failNote(p, 'fontconv:' + from.id, `no ${from.label} to break`);\n        return false;"
  ],
  [
    "    const gate = this.swapReadiness(seat, 'socket');\n    if (gate.block) return this.blockMemory(seat, p, skillId + ':fontreset', { kind: gate.block });",
    "    const why = this.swapRefusal(seat, 'socket');\n    if (why) { this.failNote(p, skillId + ':fontreset', why); return false; }"
  ]
];
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'original-memory-responses',enforce:'pre',
  transform(src,id){
    const path=id.replaceAll('\\','/');
    if(path.endsWith('/src/ui/memoryBlockMotion.ts')){
      const point='// Start the local response.';
      assert(src.includes(point),'Memory motion drift');
      return src.replace(point,'return;');
    }
    if(!path.endsWith('/src/engine/world.ts'))return;
    src=src.replaceAll('\r\n','\n');
    for(const [now,old] of originals){
      assert.equal(src.split(now).length,2,'Memory gate drift '+now);
      src=src.replace(now,()=>old);
    }
    return src;
  }
}];

// In addition to the panel cases, check the early engine returns and
// successful retry on the very same instances.
if(require.main===module){
  const {bootSimEngine,makeSimWorld}=require('../src/sim/arena');
  bootSimEngine();
  const {SKILLS}=require('../src/data/skills'),{SUPPORTS}=require('../src/data/supports');
  const {makeSkillGem}=require('../src/engine/skills');
  const {freeCellCount}=require('../src/engine/gemitems');
  const {mintSupportInstance}=require('../src/engine/supportbase');
  const w=makeSimWorld('warrior',87011);
  w.loadZone('lastlight');
  const s=w.localSeat,p=s.actor,m=s.meta;
  m.knownSkills.clear();m.items=[];p.skills.fill(null);
  const art=makeSkillGem(SKILLS.cleave,4,'rare');
  const graft=mintSupportInstance(SUPPORTS.efficiency,1),inscription=mintSupportInstance(SUPPORTS.brutality,1);
  m.knownSkills.set('cleave',art);p.skills[0]=art;art.sockets[0]=inscription;
  art.grafts=[graft];
  const incoming=w.grantSkillGemItem(s,makeSkillGem(SKILLS.firebolt,2,'common'));
  m.attrs.intelligence=0;
  const speak=w.text;
  w.text=(_pt,msg)=>assert.fail('unexpected field caption '+msg);
  try{
    let autopack=0;
    assert.equal(w.learnSkill(incoming.uid,s,undefined,()=>autopack++),false);
    assert.equal(autopack,1);assert.equal(w.lastMemoryBlock.get(s),undefined);
    assert.equal(w.learnSkill(incoming.uid,s),false);
    assert.equal(w.lastMemoryBlock.get(s).kind,'attributes');
    assert.equal(w.unlearnSkill('cleave',s,incoming.x,incoming.y),false);
    assert.equal(w.lastMemoryBlock.get(s).kind,'occupied');
    assert.equal(art.grafts[0],graft);
    m.abilityEssences={};
    let syncs=0;
    const sync=w.resyncMinionSupports;
    try{
      w.resyncMinionSupports=()=>syncs++;
      w.requestMeta({t:'levelSupportSocket',skillId:'cleave',socket:0});
      assert.equal(syncs,0);
      assert.equal(art.sockets[0].level,1);
    }finally{w.resyncMinionSupports=sync;}
    while(freeCellCount(m.items))assert(w.grantSupportGemItem(s,mintSupportInstance(SUPPORTS.efficiency,1)));
    for(let i=0;i<2;i++){
      const last=w.lastMemoryBlock.get(s);
      assert.equal(w.unlearnSkill('cleave',s),false);
      assert.notEqual(w.lastMemoryBlock.get(s),last);
      assert.equal(w.lastMemoryBlock.get(s).kind,'full');
      assert.equal(art.grafts[0],graft);
      assert.equal(art.sockets[0],inscription);assert.equal(p.skills[0],art);
    }
    m.items.pop();
    assert(w.unlearnSkill('cleave',s));assert(!art.grafts);assert.equal(p.skills[0],null);
    assert(m.items.some(it=>it.gem?.skillId==='cleave'&&it.gem.sockets[0].supportId==='brutality'));
  }finally{w.text=speak;}
  console.log('Auto-placement, failed leveling, aimed and full-pack reclaim, graft retention and retry passed.');
}
