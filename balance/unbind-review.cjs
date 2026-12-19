// Real seated and bagged sockets. Compare controls already unavailable,
// a state change between opening the page and pressing, and a full pack.
const assert=require('node:assert/strict');
function roster(api){
  const rows=[];
  for(const [skill,support] of [['cleave','brutality'],['firebolt','splitting']]){
    for(const bag of [false,true]){
      for(const reason of ['hot','foe','late-hot','late-foe','full']){
        const late=reason.startsWith('late'),full=reason==='full',hot=reason.endsWith('hot');
        const label=full?'Full pack':hot?'Still in combat':'Foes nearby';
        const id='answer-inscription-'+skill+'-'+(bag?'stored':'seated')+'-'+reason;
        const name=api.SKILLS[skill].name+' · '+(bag?'Stored':'Seated')+' · '+label+(late?' on press':'');
        const note=(full?'The pack has no free cell. Its buckled flap presses against the seams.':
          (late?'The field changes with the card already open. ':'The card opens in danger. ')+
          (hot?'Embers mark the combat delay.':'Two jaws close in on the removal control.'))+
          ' '+api.supports[support].name+' stays in place.';
        rows.push({skill,support,bag,id,name,note,reason,full,late,hot});
      }
    }
  }
  return rows;
}
exports.entry=require('./oath-review.cjs').entry+
  '\nimport {SUPPORTS as socketDefs} from "./data/supports";'+
  '\nimport {bagSkillSupport as socketRead, freeCellCount as socketRoom} from "./engine/gemitems";'+
  '\nwindow.unbindReview={...window.oathReview,supports:socketDefs,read:socketRead,room:socketRoom,roster:'+roster.toString()+'};';
async function stage(row,prior){
  const api=window.unbindReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(312104);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorFocus];
  const {skill,support,bag,full,hot,late}=row;
  const w=api.makeSimWorld(skill==='cleave'?'warrior':'magician',47001),p=w.player,s=w.localSeat,m=s.meta;
  w.loadZone('crossroads');
  w.actors=w.actors.filter(a=>a.team!=='enemy');p.invulnerable=true;
  const art=api.makeSkillGem(api.SKILLS[skill],4,'rare');
  const gem={def:api.supports[support],level:2};
  check(w.canSocketFitAt(art,0,gem),'incompatible');
  art.sockets[0]=gem;
  p.skills.fill(null);m.knownSkills.clear();
  let stored;
  if(bag)stored=w.grantSkillGemItem(s,art);
  else {p.skills[0]=art;m.knownSkills.set(skill,art);}
  const read=()=>bag?api.read(stored,0):art.sockets[0];
  check(read()?.def.id===support,'no inscription');
  if(full)while(api.room(m.items)>0)check(w.grantSupportGemItem(s,gem),'room');
  const selector=bag?'button[data-unsocket-bag="'+stored.uid+':0"]':'button[data-unsocket="'+skill+':0"]';
  const button=()=>ui.buildPanel.querySelector(selector);
  await api.warm([skill]);
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.12);
  const cam=window.pairedCombat.camera(w,r,prior,480,114,true),focus={x:p.pos.x,y:p.pos.y-29};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(17213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  // Clear arrival and account-discovery banners before setting up the press.
  for(let i=0;i<6;i++){for(let j=0;j<45;j++)w.update(1/60);draw(0);}
  let foe;
  const block=()=>{
    if(hot)w.lastCombatAt=w.time;
    else if(!full){
      foe=w.createMonster('dire_wolf',1,'enemy');foe.tier=p.tier;
      foe.pos={x:p.pos.x+95,y:p.pos.y};w.actors.push(foe);
    }
  };
  w.lastCombatAt=-999;
  if(!late)block();
  const line=full?'Full pack':hot?'the blood is still hot':'foes press too near';
  check(w.swapRefusal(s,'unsocket')===(late||full?null:line),'initial gate');
  ui.toggleBuildPanel();
  check(button(),'missing control '+selector);
  const motion=ui.inscriptionMotion;
  const inkCanvas=()=>document.querySelector('canvas[data-inscription-refusal]');
  const tiles=[],frames=[],ink=new Set(),calls=[],hit=5,popup=late;
  let rect,lastImage,contact,active=0,orders=0;
  const speak=w.text.bind(w),request=w.requestMeta.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return speak(pt,msg,...args);};
  w.requestMeta=a=>{orders++;return request(a);};
  api.live={
    rect(){
      const btn=button();
      btn.scrollIntoView({behavior:'instant',block:'center'});
      const b=btn.getBoundingClientRect(),x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2);
      check(b.width>0&&x>0&&x<innerWidth&&y>0&&y<innerHeight,'off screen '+[x,y]);
      contact=[x,y];
      rect={width:480,height:222,x:Math.max(0,Math.min(innerWidth-480,x-(bag?210:329))),y:Math.max(0,Math.min(innerHeight-222,y-137))};
      return rect;
    },
    click(){
      if(late)block();
      check(w.swapRefusal(s,'unsocket')===(full?null:line),'changed gate');
      const btn=button();
      if(!late&&!full)check((btn.dataset.uiHint||btn.title)===line&&(prior?btn.disabled:btn.ariaDisabled==='true'),'reason '+btn.outerHTML.slice(0,220));
      calls.length=w.texts.length=w.notices.length=0;
      const before=JSON.stringify(m.items);
      btn.click();
      check(JSON.stringify(calls)===JSON.stringify(prior&&popup?[line]:[]),'wrong popup '+calls);
      check(read()?.def.id===support&&JSON.stringify(m.items)===before,'cargo changed');
      check(orders===(prior&&(late||full)?1:0),'action leaked '+orders);
      if(!prior){
        check(inkCanvas()&&!w.texts.length&&!w.notices.length,'missing motion or text leaked');
        if(late)check(button()?.ariaDisabled==='true','field change missed');
      }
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
        c.save();c.translate(240-focus.x,57-focus.y);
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

      const pairing={contact,line,zone:w.zone.id,bag,skill,support};
      const motion=window.pairedCombat.camera(w,r,prior,480,338).pack(tiles,[{label:row.name,seconds:hit/20}]);
      const previousCaption=popup?line:full?'Pack feedback in the field':'Unavailable control';
      if(prior)return {original:cam.still('Original',previousCaption,tiles[10].tile),originalMotion:motion,pairing};
      const events=popup?[{file:'src/engine/world.ts',line:bag?31908:31788}]:[];
      return {id:row.id,name:row.name,note:row.note,previousCaption,frames,defaultFrame:2,motion,pairing,recordedAt:events,archiveSites:events,
        ...(popup?{archiveOwner:bag?'unsocketBagSkill':'unsocketSupport'}:{}),relatedCaptions:popup?['‹why›']:[]};
    },
    checkRetry(){
      if(foe)foe.dead=true;
      w.lastCombatAt=-999;
      if(full)m.items.pop();
      ui.refreshInventory();
      check(!w.swapRefusal(s,'unsocket')&&button(),'still blocked');
      button().click();
      check(!read()&&orders===1,'unblock failed');
    },
    stop(){
      motion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);r.directorFocus=saved[7];restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('unbind',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' different action');
});
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[...require('./rebind-review.cjs').buildPlugins(mode),{
  name:'original-unsocket',enforce:'pre',
  transform(src,id){
    const files={
    "src/ui/panels.ts": [
        [
            "disabled title=\"${esc(unsocketWhy)}\"",
            "aria-disabled=\"true\" style=\"opacity:.62;cursor:not-allowed\" title=\"${esc(unsocketWhy)}\""
        ],
        [
            "    q<HTMLButtonElement>('button[data-unsocket]').forEach(btn => btn.addEventListener('click', () => {\n      const [skillId, sock] = btn.dataset.unsocket!.split(':');\n      world.requestMeta({ t: 'unsocket', skillId, socket: Number(sock) });\n      refresh();\n    }));\n    q<HTMLButtonElement>('button[data-unsocket-bag]').forEach(btn => btn.addEventListener('click', () => {\n      const [uid, socket] = btn.dataset.unsocketBag!.split(':').map(Number);\n      world.requestMeta({ t: 'unsocketBagSkill', uid, socket });\n      refresh();\n    }));",
            "    // Re-read at contact. A new attacker or a full pack can invalidate an\n    // already-open card. No rejected click queues a change on another seat.\n    q<HTMLButtonElement>('button[data-unsocket],button[data-unsocket-bag]').forEach(btn => btn.addEventListener('click', () => {\n      const seat = this.panelSeat(this.inventory);\n      const stored = btn.dataset.unsocketBag !== undefined;\n      const [id, index] = (btn.dataset.unsocketBag ?? btn.dataset.unsocket!).split(':');\n      const socket = Number(index);\n      const gate = world.swapReadiness(seat, 'unsocket', stored ? undefined : id);\n      const reason = gate.reason ? (gate.remaining !== undefined ? 'hot' : 'foe')\n        : freeCellCount(seat.meta.items) < 1 ? 'full' : undefined;\n      if (reason) {\n        // Refresh a stale field warning before anchoring. Otherwise the\n        // next readiness refresh replaces the pressed control mid-recoil.\n        const attr = stored ? 'data-unsocket-bag' : 'data-unsocket';\n        const selector = `button[${attr}=\"${CSS.escape(id + ':' + index)}\"]`;\n        if (gate.reason && !btn.hasAttribute('aria-disabled')) refresh();\n        const target = this.buildPanel.querySelector<HTMLButtonElement>(selector);\n        if (target) this.inscriptionMotion.show(this.buildPanel, target, reason, () =>\n          this.getWorld() === world && target.isConnected && this.folioDrawn(this.buildPanel) && this.panelSeat(this.inventory) === seat);\n        return;\n      }\n      this.inscriptionMotion.stop();\n      if (stored) world.requestMeta({ t: 'unsocketBagSkill', uid: Number(id), socket });\n      else world.requestMeta({ t: 'unsocket', skillId: id, socket });\n      refresh();\n    }));"
        ]
    ],
    "src/ui/storedSupports.ts": [
        [
            "(refusal ? ' disabled title=\"'",
            "(refusal ? ' aria-disabled=\"true\" title=\"'"
        ]
    ]
};
    const file=Object.keys(files).find(path=>id.replaceAll('\\','/').endsWith('/'+path));
    if(!file)return;
    src=src.replaceAll('\r\n','\n');
    for(const [old,now] of files[file]){
      assert.equal(src.split(now).length,2,'Original button drift '+file);
      src=src.replace(now,()=>old);
    }
    return src;
  }
}];
