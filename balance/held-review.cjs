// Field refusals anchored to their actual controls. A fresh isolated
// account for each case, including the real Mu stage and generated ports.
const assert=require('node:assert/strict');
function roster(api){
  const rows=[];
  for(const [i,[mark,title,detail,pack]] of api.chartSources.entries()){
    for(const [j,state] of ['empty','partial','changed'].entries()){
      const prompt=['empty purse','partial payment','balance changed'][j];
      const note=['The purse has no essence.','The purse holds only part of the price.',
        'The price was affordable when the harbor opened. One unit is missing at the press.'][j];
      rows.push({id:'held-chart-'+mark+'-'+state,kind:'chart',state,mark,pack,turn:(i+j)%8,detail,
        wind:'unmapped',name:title+' · '+prompt,note:note+' The chart stays rolled. No ground is surveyed.'});
    }
  }
  const pages=[['inventory','Inventory'],['character','Character'],['passives','Passive tree'],['map','World map'],['journal','Journal'],
    ['skills','Arts'],...api.containers.map(d=>['container_'+d.id,d.label])];
  for(const [entry,label] of pages){
    for(const mode of ['shortcut','dock','tray']){
      if(mode==='shortcut'&&(entry==='skills'||entry.startsWith('container_')))continue;
      rows.push({id:'held-mu-'+entry.replaceAll('_','-')+'-'+mode,kind:'mu',entry,mode,
        gate:entry==='skills'||entry.startsWith('container_')?'inventory':entry,
        name:'Mu · '+label+' · '+mode,note:'The spirit cannot use '+label+' in Mu. The page remains closed.'});
    }
  }
  return rows;
}
exports.entry=require('./quay-review.cjs').entry+
  '\nimport {sceneBegin as heldBegin} from "./engine/scenes";'+
  '\nimport {makeSimWorld as heldWorld} from "./sim/arena";'+
  '\nimport {CONTAINER_DEFS as heldContainers} from "./data/containers";'+
  '\nwindow.heldReview={...window.quayReview,containers:heldContainers,begin:heldBegin,world:heldWorld,roster:'+roster.toString()+'};';

async function stage(row,prior){
  const api=window.heldReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(312104);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,opt.menuBar,ui.mapTab];
  const {entry,mode,state,kind}=row,chart=kind==='chart',key=mode==='shortcut';
  const popup=key||state==='changed';
  const f=chart?api.prepare(row,api,check):null;
  const w=f?.w??api.world('warrior',47001),p=w.player,s=w.localSeat;
  if(!chart){
    w.account.ledger.prologue_lived=1;
    for(const d of api.containers)w.account.features.add(d.ladder[0].feature);
    check(api.begin(w,'mu')&&w.zone.id==='scene_mu','scene entry');
    for(let i=0;i<24;i++)w.update(1/60);
    check(w.panelSealed(row.gate),'scene gate');
    opt.menuBar={...opt.menuBar,dock:mode==='dock',anchor:'left'};
  }
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.12);
  const cam=window.pairedCombat.camera(w,r,prior,480,114,true),focus={x:p.pos.x,y:p.pos.y-(chart?40:6)};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(17213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  for(let i=0;i<6;i++){for(let j=0;j<5;j++)w.update(1/60);draw(0);}
  const menu=ui.menuBar;
  const sale=chart?w.harborHearsay().find(h=>h.id===f.selector.split('"')[1]):null;
  const price=sale?.price,carried=state==='empty'?0:state==='partial'?Math.floor(price/2):price-1;
  const balance=n=>{for(const key of Object.keys(s.meta.essences))s.meta.essences[key]=0;s.meta.essences.coarse=n;};
  if(chart){
    check(price>1,'price');
    balance(state==='changed'?price:carried);
    ui.showSail();
  }else{
    menu.invalidate();ui.menuBarSync(.5,true);
    if(mode==='tray')menu.openTray();
  }
  const panel=chart?ui.sailMenu:menu.root;
  const selector=chart?f.selector:key?'.menu-btn':'.menu-'+mode+' [data-menu-entry="'+entry+'"]';
  const button=()=>panel.querySelector(selector);
  check(button(),'missing button '+selector);
  if(chart)check((button().disabled||button().getAttribute('aria-disabled')==='true')===(state!=='changed'),'wrong price gate');
  if(!chart&&!key)check(button().classList.contains('sealed'),'unsealed');
  button().scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  const read=()=>{const b=button().getBoundingClientRect();return [Math.round(b.left+b.width/2),Math.round(b.top+b.height/2)];};
  const calls=[],ink=new Set(),frames=[],tiles=[],hit=5;
  const line=chart?'the chart asks essence worth '+price+' — beyond your carry':w.panelSealed(row.gate);
  let orders=0;
  const submit=w.requestMeta.bind(w);
  w.requestMeta=(action,...args)=>{if(action.t==='harborChart')orders++;return submit(action,...args);};
  const speak=w.text.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return speak(pt,msg,...args);};
  const motion=chart?ui.quayMotion:menu.sealMotion;
  const inkCanvas=()=>document.querySelector(chart?'canvas[data-quay-motion]':'canvas[data-page-seal]');
  let contact,lastImage,active=0,rect;
  const press=()=>key?({inventory:()=>ui.toggleInventory(),character:()=>ui.toggleCharSheet(),passives:()=>ui.toggleTree(),
    map:()=>ui.openMapTab('map'),journal:()=>ui.openMapTab('quests')})[entry]():button().click();
  api.live={
    rect(){
      const [x,y]=contact=read();
      check(x>0&&x<innerWidth&&y>0&&y<innerHeight,'button off screen '+contact);
      rect={width:480,height:222,x:Math.max(0,Math.min(innerWidth-480,x-(chart?162:240))),y:Math.max(0,Math.min(innerHeight-222,y-128))};
      return rect;
    },
    click(){
      if(state==='changed')balance(carried);
      calls.length=w.texts.length=w.notices.length=0;
      press();
      check(JSON.stringify(calls)===JSON.stringify(prior&&popup?[line]:[]),'wrong popup '+calls+' expected '+line);
      if(chart){
        check(orders===(state==='changed'?1:0),'disabled control issued a purchase');
        check(ui.sailOpen&&button()&&w.mortalValueOf(s)===carried,'changed balance or menu');
        check(!w.chartsBought.has(sale.id)&&!w.omenRevealed.has(sale.id)&&!w.surveyed.has(f.evidence.zoneId)&&w.zoneMap[f.evidence.zoneId].veiled,'unpaid disclosure');
        check(w.pendingBearings.some(a=>a.id===sale.id),'unpaid bearing disappeared');
        if(!prior){
          const cue=w.lastQuay.get(s);
          check(cue?.kind==='short'&&cue.mark===row.mark&&cue.carried===carried&&cue.price===price,'missing price receipt');
        }
      }else{
        check(menu.isTrayOpen()===(mode==='tray')&&!ui.inventoryOpen&&!ui.mapOpen&&!ui.charSheetOpen&&!ui.treeOpen,'opened a sealed page');
      }
      if(!prior){
        check(!w.texts.length&&!w.notices.length&&!Object.values(opt.floatKinds).some(Boolean)&&!Object.values(opt.noticeChannels).some(Boolean),'text leaked');
        check(inkCanvas(),'no ink');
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
      const pairing={contact,line,zone:w.zone.id,mark:row.mark,price,entry,carried:chart?carried:0};
      const motion=window.pairedCombat.camera(w,r,prior,480,338).pack(tiles,[{label:row.name,seconds:hit/20}]);
      const previousCaption=popup?line:'Unavailable control';
      if(prior)return {original:cam.still('Original',previousCaption,tiles[7].tile),originalMotion:motion,pairing};
      const events=popup?[chart?{file:'src/engine/world.ts',line:28185}:{file:'src/ui/panels.ts',line:4831}]:[];
      return {id:row.id,name:row.name,note:row.note,previousCaption,frames,defaultFrame:2,motion,pairing,recordedAt:events,archiveSites:events,
        ...(popup?{archiveOwner:chart?'buyHarborChart':'pageSealed'}:{}),
        relatedCaptions:chart&&popup?['the chart asks essence worth ‹price› — beyond your carry']:[]};
    },
    checkRetry(){
      if(chart){
        balance(price);
        button().click();
        check(orders===(state==='changed'?1:0)&&button()&&!w.chartsBought.has(sale.id)&&w.mortalValueOf(s)===price,'stale purchase');
        button().click();
        check(!button()&&w.chartsBought.has(sale.id)&&w.mortalValueOf(s)===0&&w.lastQuay.get(s)?.kind==='chart','retry failed');
      }
    },
    stop(){
      motion?.stop();menu.closeTray();ui.closeSail();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,,opt.menuBar,ui.mapTab]=saved;
      ui.menuBarSync(0,false);r.setBaseZoom(saved[6]);restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('held',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' different action');
});

// Only the isolated comparison bundle restores the former controls.
const original={
  "src/engine/world.ts": [
    [
      "    const carried = this.mortalValueOf(seat);\n    if (carried < price) {\n      // An unpaid destination has no compass bearing, survey or pin.\n      this.lastQuay.set(seat, { kind: 'short', mark: o.bearingArt ?? 'lodestone', price, carried });\n      void rand(-10, 10); // preserve the former floater's jitter draw",
      "    if (this.mortalValueOf(seat) < price) {\n      this.text(vec(this.player.pos.x, this.player.pos.y - 60),\n        `the chart asks essence worth ${price} — beyond your carry`, '#e8a050', 14);"
    ]
  ],
  "src/ui/panels.ts": [
    [
      "          ${h.canChart ? `<div class=\"bind-btns\"><button data-sail-hearsay=\"${esc(h.id)}\"${world.mortalValueOf() < h.price ? ` aria-disabled=\"true\" style=\"opacity:.62\" title=\"Essence carried ${world.mortalValueOf()} / ${h.price}\"` : ''}>Buy chart · ${h.price}</button></div>` : ''}",
      "          ${h.canChart ? `<div class=\"bind-btns\"><button data-sail-hearsay=\"${esc(h.id)}\"${world.mortalValueOf() < h.price ? ' disabled' : ''}>Buy chart · ${h.price}</button></div>` : ''}"
    ],
    [
      "    this.sailMenu.querySelectorAll<HTMLButtonElement>('button[data-sail-port],button[data-sail-chart],button[data-sail-hearsay]').forEach(btn => {\n      btn.addEventListener('click', () => {\n        const { sailHearsay, sailPort } = btn.dataset;\n        const prior = world.lastQuay?.get(world.localSeat), contact = btn.getBoundingClientRect();\n        if (sailHearsay) {\n          // A visibly unavailable chart may explain its price but never\n          // silently spend a newly replenished wallet on this press.\n          if (btn.getAttribute('aria-disabled') === 'true') {\n            if (!world.previewChartShortfall(sailHearsay)) { this.refreshSail(); return; }\n          } else world.requestMeta({ t: 'harborChart', omen: sailHearsay });\n        }\n        else if (sailPort) world.sailTo(sailPort);\n        else world.chartCourse();\n        const cue = world.lastQuay?.get(world.localSeat);\n        // The harbor is a station. A failed crossing leaves the chart\n        // visible, so the pointer toward the actual pier has a home.\n        if (!sailHearsay && (!cue || cue === prior)) { this.closeSail(); return; }\n        if (sailHearsay && cue?.kind === 'short' && cue !== prior) {\n          btn.setAttribute('aria-disabled', 'true');\n          btn.style.opacity = '.62';\n          btn.title = 'Essence carried ' + cue.carried + ' / ' + cue.price;\n          this.quayMotion.show(cue, this.sailMenu, contact, () => this.sailOpen && this.folioDrawn(this.sailMenu)\n            && this.getWorld() === world && world.lastQuay.get(world.localSeat) === cue, btn);\n          return;\n        }\n        if (sailHearsay) this.refreshSail();\n        if (cue && cue !== prior) {\n          // Keep the original contact even when the paid rumor disappears.\n          this.quayMotion.show(cue, this.sailMenu, contact, () => this.sailOpen && this.folioDrawn(this.sailMenu)\n            && this.getWorld() === world && world.lastQuay.get(world.localSeat) === cue);\n        }\n      });\n    });",
      "    this.sailMenu.querySelectorAll<HTMLButtonElement>('button[data-sail-port],button[data-sail-chart],button[data-sail-hearsay]').forEach(btn => {\n      btn.addEventListener('click', () => {\n        const { sailHearsay, sailPort } = btn.dataset;\n        const prior = world.lastQuay?.get(world.localSeat), contact = btn.getBoundingClientRect();\n        if (sailHearsay) world.requestMeta({ t: 'harborChart', omen: sailHearsay });\n        else if (sailPort) world.sailTo(sailPort);\n        else world.chartCourse();\n        const cue = world.lastQuay?.get(world.localSeat);\n        // The harbor is a station. A failed crossing leaves the chart\n        // visible, so the pointer toward the actual pier has a home.\n        if (!sailHearsay && (!cue || cue === prior)) { this.closeSail(); return; }\n        if (sailHearsay) this.refreshSail();\n        if (cue && cue !== prior) {\n          // Keep the original contact even when the paid rumor disappears.\n          this.quayMotion.show(cue, this.sailMenu, contact, () => this.sailOpen && this.folioDrawn(this.sailMenu)\n            && this.getWorld() === world && world.lastQuay.get(world.localSeat) === cue);\n        }\n      });\n    });"
    ],
    [
      "  /** Seals govern opening only. A visible page can always be closed. */\n  private pageSealed(id: string, _seat: Seat): boolean {\n    return this.menuBar.showSeal(id);\n  }",
      "  /** THE PANEL SEAL's refusal at the press (World.panelSealed — a playing\n   *  scene may hold a hero page shut; the Mu hub's lever): a sealed page\n   *  stays shut and the seat hears why, one quiet line at the hero's feet\n   *  in the seal's own ink (the menu tray shows the same words on its\n   *  greyed tile). Opening paths only — a page already up always closes. */\n  private pageSealed(id: string, seat: Seat): boolean {\n    const w = this.getWorld();\n    const line = w.panelSealed(id);\n    if (line === null) return false;\n    w.text(seat.actor.pos, line, w.scene?.panelSeal?.ink ?? '#fff', 11);\n    return true;\n  }"
    ]
  ],
  "src/ui/menubar.ts": [
    [
      "import { Z_LADDER } from './zorder';\nimport { PageSealMotion } from './pageSealMotion';",
      "import { Z_LADDER } from './zorder';"
    ],
    [
      "  readonly root: HTMLElement;\n  private readonly sealMotion = new PageSealMotion();",
      "  readonly root: HTMLElement;"
    ],
    [
      "      if (!row) return;\n      const id = row.dataset.menuEntry!;\n      // A disabled row can explain a scene restriction. Never open a\n      // formerly disabled page just because its seal lifted mid-click.\n      const stale = row.classList.contains('sealed');\n      if (this.showSeal(id,row) || stale) return;\n      this.pick(id);",
      "      if (!row || row.classList.contains('sealed')) return;\n      this.pick(row.dataset.menuEntry!);"
    ],
    [
      "  /** Both shortcuts and menu clicks follow the scene's actual gate. */\n  showSeal(entry: string, pressed?: HTMLElement): boolean {\n    const def = MENU_ENTRIES.find(v => v.id === entry);\n    const page = def?.sealPage ?? entry;\n    const world = this.host.reads().world;\n    if (world.panelSealed(page) === null) return false;\n    const seal = world.scene?.panelSeal;\n    if (seal && !this.root.classList.contains('hidden')) {\n      const visible = (el: Element | null) => el?.getClientRects().length ? el : null;\n      const selector = '[data-menu-entry=\"' + CSS.escape(entry) + '\"]';\n      const container = pressed?.closest('.menu-dock,.menu-tray');\n      const follow = () => container ? visible(container.querySelector(selector))\n        : visible(this.tray.querySelector(selector)) ?? visible(this.dock.querySelector(selector)) ?? this.btn;\n      const anchor = follow();\n      if (anchor) this.sealMotion.show(entry,seal.ink,this.root,anchor,follow,() =>\n        this.host.reads().world === world && world.scene?.panelSeal === seal &&\n        world.panelSealed(page) !== null && !this.root.classList.contains('hidden'));\n    }\n    return true;\n  }\n\n  /** Is the tray up (a blocking surface for the pad pointer's sake)? */",
      "  /** Is the tray up (a blocking surface for the pad pointer's sake)? */"
    ]
  ]
};
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'held-controls-before',enforce:'pre',
  transform(input,id){
    const file=Object.keys(original).find(k=>id.split('?')[0].replaceAll('\\','/').endsWith('/'+k));
    if(!file)return;
    let src=input.replaceAll('\r\n','\n');
    for(const [now,was] of original[file]){
      assert.equal(src.split(now).length,2,'Control baseline drift '+file+' '+now.slice(0,55));
      src=src.replace(now,()=>was);
    }
    return src;
  }
}];
