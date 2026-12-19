// Direct activations of a previously eligible offer whose terms changed.
// Re-check each refusal through the persistent disabled control as well.
const assert=require('node:assert/strict');
function roster(api){
  const out=[];
  const details={
    purse:['Short purse','The silver coin falls from the upturned purse. The offer and the player’s remaining essence stay put.',30097],
    tint:['Veteran’s price','A Brilliant Essence slips out of the empty setting. Other currency cannot cover this veteran’s fee.',30092],
    retainer:['Occupied retainer slot','A single occupied crest closes behind a bar. No second retainer can sign.',30079],
    company:['Full retinue','The two occupied seats of an expanded retinue close ranks behind the bar.',30079],
    sworn:['Another patron','A violet pennant draws the veteran’s tether tight. A clasp fastens on the other oath.',30075],
    riding:['Already in company','A doubled jade knot joins the veteran to the current banner.',30075],
    gone:['Veteran departed','The portrait disperses and a split wax seal is left on the rolled contract.',30075],
  };
  function add(reason,offer){
    const [title,note,line]=details[reason],cls=api.CLASSES.find(c=>c.id===offer.classId);
    out.push({id:'levy-'+reason+'-'+offer.refId.replaceAll('_','-'),name:title+' · '+cls.name,reason,offer,note,line});
  }
  for(const t of api.MERC_TEMPLATES){
    const offer={kind:'template',refId:t.id,name:t.names[0],blurb:t.blurb,classId:t.classId};
    for(const r of ['retainer','company','purse'])add(r,offer);
  }
  for(const cls of api.CLASSES.slice(0,3)){
    const offer={kind:'retired',refId:'veteran-'+cls.id,name:'Rowan',classId:cls.id,blurb:cls.description,retiredLevel:24};
    for(const r of ['gone','riding','sworn','tint'])add(r,offer);
  }
  return out;
}
exports.entry=require('./oath-review.cjs').entry+
  '\nimport { mod as levyMod } from "./engine/stats";import { ESSENCES as levyTints } from "./data/essences";'+
  '\nwindow["muster-refusalReview"]={...window.oathReview,mod:levyMod,tints:levyTints,roster:'+roster.toString()+'};';
function stage(row,prior){
  const api=window.panelComparison,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(63700);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.worldOnly,r.baseZoom];
  const {offer,reason}=row;
  const w=api.makeSimWorld('warrior',57431),s=w.localSeat,p=s.actor,m=s.meta,a=w.account;
  m.charId='levy';a.features.add(api.FEATURE.MERC_RECRUITER);w.loadZone('lastlight');
  ui.getWorld=()=>w;ui.getAccount=()=>a;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.worldOnly=true;r.setBaseZoom(1.18);
  const post=w.mercOutpost,vet=offer.kind==='retired',tint=api.MERC_CFG.retiredTint;
  p.pos={x:post.captain.pos.x+32,y:post.captain.pos.y+1};p.tier=post.captain.tier;post.port=!vet;
  const retired={schema:api.MERC_SCHEMA,mercId:offer.refId,name:offer.name,classId:offer.classId,retiredLevel:24,
    retiredAt:0,snapshot:w.templateSnapshot({classId:offer.classId},24)};
  if(vet){
    post.title='The Mercenary Outpost';delete post.pitch;
    a.mercRoster.push(retired);
  }
  const filled=reason==='company'?2:reason==='retainer'?1:0;
  m.essences.coarse=m.essences[tint]=4000;
  const slots=n=>p.sheet.setSource('review:charter',[api.mod('mercRetinue','flat',n)]);
  if(filled){
    slots(filled);
    const others=api.MERC_TEMPLATES.filter(t=>t.id!==offer.refId);
    for(let i=0;i<filled;i++){
      const t=others[i];
      post.offers.unshift({kind:'template',refId:t.id,classId:t.classId,name:t.names[0],blurb:t.blurb});
      check(w.hireMercenary(0),'setup hire');
    }
    slots(filled);
  }
  post.offers.splice(0,post.offers.length,offer);
  const cost=w.mercHireCost(offer),units=api.essenceUnitsForValue(tint,cost);
  const captions=[{
    purse:'The captain wants essence worth '+cost+'.',
    tint:"A veteran's contract is inked in "+api.tints[tint].label+': '+units+'× wanted.',
    retainer:'One retainer at a time.',company:'Your company is full.',
    gone:'Gone from the wake.',riding:'Already rides with you.',sworn:'Spoken for — sworn to another patron.',
  }[reason]];
  const cam=window.pairedCombat.camera(w,r,prior,480,106,true),focus={x:p.pos.x,y:p.pos.y-27};
  const draw=i=>{const reset=window.familyReview.seedGlobalRandom(57213+i);try{return cam.render(focus,480);}finally{reset();}};
  for(let i=0;i<7;i++){for(let j=0;j<5;j++)w.update(1/60);draw(0);}
  w.texts=[];w.lastOath.delete(s);
  ui.showMercMenu();
  const find=()=>ui.mercMenu.querySelector('button[data-merc-hire="0"]');
  const btn=find();
  check(btn&&!btn.disabled&&btn.getAttribute('aria-disabled')!=='true','initial terms refused');
  btn.scrollIntoView({block:'center',behavior:'instant'});
  let origin;
  const anchor=()=>{
    if(origin)return origin;
    const b=btn.getBoundingClientRect();
    check(b.width&&b.height,'hidden action');
    return {x:Math.round(b.left+b.width/2),y:Math.round(b.top+b.height/2),rise:74};
  };
  const snapshot=()=>JSON.stringify([w.hiredMercs.map(h=>h.name),m.essences,post.offers,a.mercRoster.map(q=>q.engagedBy)]);
  let refused;
  function act(){
    origin=anchor();
    if(filled)slots(filled-1);
    if(reason==='gone')a.mercRoster.splice(a.mercRoster.indexOf(retired),1);
    if(reason==='sworn')retired.engagedBy='other';
    if(reason==='riding')retired.engagedBy=m.charId;
    if(reason==='purse')for(const k of Object.keys(m.essences))m.essences[k]=0;
    if(reason==='tint')m.essences[tint]=units-1;
    refused=snapshot();
    btn.click();
    check(snapshot()===refused&&post.offers[0]===offer,'refusal changed contract or charged wallet');
    if(prior)check(w.texts.some(t=>t.text===captions[0]),'missing caption '+w.texts.map(t=>t.text));
    else{
      const cue=w.lastOath.get(s);
      check(!w.texts.length&&cue?.reason===reason&&cue.classId===offer.classId,'wrong cue '+cue?.reason);
      check(find().getAttribute('aria-disabled')==='true','inactive row');
    }
  }
  api.live={w,p,cam,focus,draw,check,prior,row,anchor,captions,note:row.note,act,events:[row.line],
    motion:ui.oathMotion,match:{reason,hero:offer.classId,cost,filled},selector:'canvas[data-oath-motion]',stop(){
      if(!prior&&refused){
        const before=w.lastOath.get(s);
        find().click();ui.oathMotion.frame(800);
        check(w.lastOath.get(s)===before&&snapshot()===refused&&!w.texts.length,'disabled hire sent a request');
        check(document.querySelector('canvas[data-oath-motion]'),'disabled feedback missing');
        if(reason==='purse'){
          m.essences.coarse=4000;find().click();
          check(post.offers[0]===offer&&m.essences.coarse===4000&&!find().hasAttribute('aria-disabled'),'stale price paid');
        }
      }
      ui.oathMotion.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorFocus,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);restore();delete api.live;
    }};
}
function describe(take){
  if(take.id.startsWith('levy-purse-'))take.relatedCaptions.push('The captain wants essence worth ‹cost›.');
  if(take.id.startsWith('levy-tint-'))take.relatedCaptions.push("A veteran's contract is inked in ‹ESSENCES[tint].label›: ‹tintUnits›× wanted.");
  take.archiveOwner='hireMercenary';
  take.frames.forEach((f,i)=>{f.title=['Offer','Approach','Refusal','Hold','Settled'][i];});
  return take;
}
exports.inspectBatches=require('./panel-comparison.cjs').panelComparison('muster-refusal',stage,describe);

// Restore the previous pane and refusal emitters only in the isolated baseline.
// Fail closed if a later redesign has changed any of these source fragments.
exports.buildPlugins=mode=>mode.endsWith('-before')?[{
  name:'previous-hire',enforce:'pre',
  transform(source,id){
    const file=id.split('?')[0].replaceAll('\\','/');
    const changes=file.endsWith('/src/engine/world.ts')?[
      ["   *  concludes. Both the pane and the transaction use this claim. */\n  private mercClaim(o: MercOffer) {\n    if (o.kind !== 'retired') return null;\n    const r = this.account.mercRoster.find(x => x.mercId === o.refId);\n    if (!r) return { reason: 'gone', label: 'Gone from the wake.' } as const;\n    if (r.engagedBy === this.meta.charId) return { reason: 'riding', label: 'Already rides with you.' } as const;\n    if (r.engagedBy) return { reason: 'sworn', label: 'Spoken for — sworn to another patron.' } as const;\n    return null;\n  }\n\n  mercOfferBlocked(o: MercOffer): string | null {\n    return this.mercClaim(o)?.label ?? null;\n  }\n\n  mercHireTerms(offer: MercOffer, seat: Seat = this.localSeat) {\n    const claim = this.mercClaim(offer), cap = this.mercHireCap(), cost = this.mercHireCost(offer);\n    const tint = offer.kind === 'retired' ? MERC_CFG.retiredTint : null;\n    const tintUnits = tint ? essenceUnitsForValue(tint, cost) : 0;\n    const afford = tint ? (seat.meta.essences[tint] ?? 0) >= tintUnits : this.mortalValueOf(seat) >= cost;\n    const reason: HireBarrier | null = claim?.reason ?? (this.hiredMercs.length >= cap\n      ? cap > 1 ? 'company' : 'retainer' : afford ? null : tint ? 'tint' : 'purse');\n    const barrier: PanelOath | null = reason && {\n      kind: 'refused', classId: offer.classId, veteran: offer.kind === 'retired', reason, cap,\n      color: tint ? ESSENCES[tint].color : undefined, tilt: 0,\n    };\n    return { cost, tint, tintUnits, afford, blocked: claim?.label, barrier };\n  }","   *  concludes; the panel disables the row and the hire path speaks the\n   *  same words (drawn == tested — one check serves both). */\n  mercOfferBlocked(o: MercOffer): string | null {\n    if (o.kind !== 'retired') return null;\n    const r = this.account.mercRoster.find(x => x.mercId === o.refId);\n    if (!r) return 'Gone from the wake.';\n    if (r.engagedBy === this.meta.charId) return 'Already rides with you.';\n    if (r.engagedBy) return 'Spoken for — sworn to another patron.';\n    return null;\n  }"],
      ["    const { cost, tint, tintUnits, barrier } = this.mercHireTerms(offer, seat);\n    if (barrier) {\n      // A stale, formerly eligible row still reaches the transaction.\n      // Keep the original jitter draw, never take payment or strike the offer.\n      this.lastOath.set(seat, { ...barrier, tilt: rand(-10, 10) });\n      return false;\n    }","    // THE LIVE-AVAILABILITY GATE: a locked sheet keeps its veteran rows\n    // while their retiree rides with another patron — the row refuses with\n    // the same words the panel shows (one check serves both faces).\n    const blocked = this.mercOfferBlocked(offer);\n    if (blocked) {\n      this.text(vec(this.player.pos.x, this.player.pos.y - 30), blocked, '#c8b048', 13);\n      return false;\n    }\n    if (this.hiredMercs.length >= this.mercHireCap()) {\n      this.text(vec(this.player.pos.x, this.player.pos.y - 30),\n        this.mercHireCap() > 1 ? 'Your company is full.' : 'One retainer at a time.', '#c8b048', 13);\n      return false;\n    }\n    const cost = this.mercHireCost(offer);\n    // THE VETERAN'S COIN (MERC_CFG.retiredTint): a player-made blade is\n    // priced in ONE fine-grained essence — the ME cost converts to units at\n    // the mortal exchange (essenceUnitsForValue) and only that tint pays.\n    // Template sellswords keep the mixed-wallet price.\n    const tint = offer.kind === 'retired' ? MERC_CFG.retiredTint : null;\n    const tintUnits = tint ? essenceUnitsForValue(tint, cost) : 0;\n    if (tint) {\n      if ((seat.meta.essences[tint] ?? 0) < tintUnits) {\n        this.text(vec(this.player.pos.x, this.player.pos.y - 30),\n          `A veteran's contract is inked in ${ESSENCES[tint].label}: ${tintUnits}× wanted.`, '#c8b048', 13);\n        return false;\n      }\n    } else if (this.mortalValueOf(seat) < cost) {\n      this.text(vec(this.player.pos.x, this.player.pos.y - 30),\n        `The captain wants essence worth ${cost}.`, '#c8b048', 13);\n      return false;\n    }"],
    ]:file.endsWith('/src/ui/panels.ts')?[
      ["    const offers = post.offers.slice();\n    const rows = offers.length\n      ? offers.map((o, i) => {\n        const vet = o.kind === 'retired';\n        const { cost, tint, tintUnits, afford, blocked, barrier } = world.mercHireTerms(o);\n","    const rows = post.offers.length\n      ? post.offers.map((o, i) => {\n        const cost = world.mercHireCost(o);\n        const vet = o.kind === 'retired';\n        // THE VETERAN'S COIN (MERC_CFG.retiredTint): a player-made blade\n        // prices in ONE fine essence, counted at the mortal exchange;\n        // templates take the mixed wallet. Drawn == charged (hireMercenary).\n        const tint = vet ? MERC_CFG.retiredTint : null;\n        const tintUnits = tint ? essenceUnitsForValue(tint, cost) : 0;\n        const afford = tint\n          ? (world.meta.essences[tint] ?? 0) >= tintUnits\n          : world.mortalValueOf() >= cost;\n        // THE LIVE-AVAILABILITY GATE (world.mercOfferBlocked): a locked\n        // sheet keeps its veteran rows while their retiree rides with\n        // another patron — the row shows the same words the hire path\n        // would refuse with (drawn == tested).\n        const blocked = world.mercOfferBlocked(o);\n"],
      ["data-merc-hire=\"${i}\" ${barrier ? 'aria-disabled=\"true\" style=\"opacity:.55;cursor:not-allowed\"' : ''}","data-merc-hire=\"${i}\" ${full || !afford || blocked ? 'disabled' : ''}"],
      ["        const index = Number(btn.dataset.mercHire), offer = offers[index];\n        if (!offer || post !== world.mercOutpost || post.offers[index] !== offer) {\n          this.refreshMercMenu(); return;\n        }\n        if (btn.getAttribute('aria-disabled') === 'true') {\n          // Explain a disabled action on pointer or keyboard activation. Never\n          // charge a newly affordable price until the refreshed offer is accepted.\n          const { barrier } = world.mercHireTerms(offer);\n          if (!barrier) { this.refreshMercMenu(); return; }\n          this.oathMotion.show(barrier, this.mercMenu, btn.getBoundingClientRect(),\n            () => this.mercOpen && this.folioDrawn(this.mercMenu) && this.getWorld() === world && btn.isConnected,\n            () => btn);\n          return;\n        }\n        sign(btn, () => world.hireMercenary(index));","        sign(btn, () => world.hireMercenary(Number(btn.dataset.mercHire)));"],
      ["  ESSENCE_VALUE_LABEL, FONT_CFG,","  ESSENCE_VALUE_LABEL, essenceUnitsForValue, FONT_CFG,"],
    ]:null;
    if(!changes)return;
    let code=source.replaceAll('\r\n','\n');
    for(const [current,previous] of changes){
      assert.equal(code.split(current).length,2,'Hire baseline changed '+current.slice(0,50));
      code=code.replace(current,()=>previous);
    }
    return file.endsWith('/src/ui/panels.ts')?"import { MERC_CFG } from '../meta/mercs';\n"+code:code;
  }
}]:[];
