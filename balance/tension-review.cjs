// Exercise the native Star and its ordinary input handlers in an isolated run.
const assert=require('node:assert/strict');
function roster(api){
  const rows=[];
  for(const cls of ['warrior','magician','ranger','rogue']) {
    for(const [reason,title,note] of [
      ['root','Free crest','Roots were granted freely. The crest settles back into its setting.'],
      ['path','Inner bridge','Paid nodes farther down the path still need this link. The chain catches before it breaks.'],
      ['seam','Outer bridge','The outer branch relies on this crossing. Its links draw taut.'],
      ['away','Font left behind','The open refund mode lost contact with the Font. Its water withdraws from the node.']
    ])rows.push({id:'tension-'+cls+'-'+reason,cls,reason,name:api.CLASSES.find(c=>c.id===cls).name+' · '+title,note});
  }
  for(const band of ['middle','outer'])for(const delta of [-1,1]){
    const side=delta===1?'clockwise':'counterclockwise';
    for(const [reason,title,note] of [
      ['distance','Beyond reach','The Font is out of reach before the tree opens.'],
      ['away','Contact lost','The character moves away from the Font while the tree is open.'],
      ['linked','Anchored','A paid branch crosses this seam. The proposed turn would disconnect it.'],
      ['changed','New crossing','Allocation changed after the controls appeared. A fresh branch now anchors the ring.']
    ])rows.push({id:'tension-'+band+'-'+(delta>0?'cw':'ccw')+'-'+reason,cls:'warrior',reason,band,delta,
      name:(band==='middle'?'Middle':'Outer')+' ring · '+side+' · '+title,note:note+' The dial returns to the confirmed angle.'});
  }
  rows.push({id:'tension-refund-distance',cls:'warrior',reason:'distance',name:'Refund at Font · beyond reach',
    note:'The water draws back. Refund mode stays off.'});
  return rows;
}
function pathTo(api,cls,ring) {
  const start=api.start(cls),paths=[[start]],seen=new Set([start]);
  for(const path of paths){
    const id=path.at(-1);
    if(api.ring(api.nodes[id])>=ring&&path.length>=3)return path;
    for(const next of api.adj[id]??[]){
      if(!seen.has(next)&&!api.nodes[next]?.vocation){
        seen.add(next);paths.push([...path,next]);
      }
    }
  }
  throw Error('No route '+cls+' to '+ring);
}
function allocate(w,path){
  w.meta.passivePoints=100;
  for(const id of path.slice(1)){
    if(!w.allocateNode(id,w.localSeat,'strength'))throw Error('cannot take '+id);
  }
}
exports.entry=require('./oath-review.cjs').entry+
  '\nimport { PASSIVE_ADJACENCY as starAdj, PASSIVE_NODES as starNodes, classStartNode as starStart } from "./data/passives";'+
  '\nimport {starNodeRing as starBand,canRotateStarRing as starCheck} from "./data/passiveRingRotation";'+
  '\nimport {passiveRefund as starRefund} from "./engine/passiveRefund";'+
  '\nwindow.tensionReview={...window.oathReview,nodes:starNodes,adj:starAdj,start:starStart,ring:starBand,can:starCheck,refund:starRefund,'+
    'route:'+pathTo+',walk:'+allocate+',roster:'+roster+'};';
async function stage(row,prior) {
  const api=window.tensionReview,r=__game.renderer,ui=__game.ui,opt=__game.settings();
  const check=(ok,msg)=>{if(!ok)throw Error(row.id+' '+msg);};
  const restore=window.familyReview.seedGlobalRandom(312104);
  const saved=[ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly,r.baseZoom,r.directorFocus];
  const {cls,reason,band,delta}=row;
  const w=api.makeSimWorld(cls,47001),p=w.player,s=w.localSeat,m=s.meta;
  w.loadZone('lastlight');p.invulnerable=true;
  const font=w.fonts[0], home={...p.pos};
  const near=()=>{p.pos={...font.pos};p.tier=font.tier??0;};
  const far=()=>{p.pos={...home};if(w.nearFont())p.pos.x+=335;check(!w.nearFont(),'still near');};
  near();m.ringRotationUnlocked=!!band;
  const path=api.route(api,cls,band==='middle'?1:2);
  const node=reason==='root'?path[0]:reason==='path'?path[1]:reason==='seam'?path.at(-2):path.at(-1);
  const button=!!band||reason==='distance',disabled=reason==='distance'||reason==='linked';
  if(!button||reason==='linked')api.walk(w,path);
  if(reason==='distance')far();
  ui.getWorld=()=>w;ui.getAccount=()=>w.account;
  opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,prior]));
  opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,prior]));
  r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.12);
  const cam=window.pairedCombat.camera(w,r,prior,480,114,true);
  const focus={x:p.pos.x,y:p.pos.y-25};
  const draw=i=>{
    const reset=window.familyReview.seedGlobalRandom(17213+i);
    try{return cam.render(focus,480);}finally{reset();}
  };
  for(let i=0;i<5;i++){for(let j=0;j<40;j++)w.update(1/60);draw(0);}
  ui.toggleTree();
  const root=ui.passiveTree;
  const selector=band?'[data-ring-band="'+band+'"][data-ring-delta="'+delta+'"]':button?'[data-passive-refund-mode]':'.tree-node[data-node="'+node+'"]';
  const target=()=>root.querySelector(selector);
  if(!button){
    if(!ui.treeRefundMode)root.querySelector('[data-passive-refund-mode]').click();
    const b=ui.treeBox,n=api.nodes[node];
    ui.treeZoom=7;ui.treePan={x:n.x-(b.minX+b.w/2),y:n.y-(b.minY+b.h/2)};
    ui.refreshTree();check(ui.treeRefundMode,'mode');
  }
  const motion=ui.starBlockMotion,inkCanvas=()=>document.querySelector('canvas[data-star-block]');
  const tiles=[],frames=[],ink=new Set(),calls=[],hit=5,popup=!disabled;
  let rect,lastImage,contact,active=0,line;
  const speak=w.text.bind(w);
  w.text=(pt,msg,...args)=>{calls.push(msg);return speak(pt,msg,...args);};
  const state=()=>JSON.stringify([m.passivePoints,m.allocated.size,m.ringRotations,m.choices]);
  api.live={
    rect(){
      document.getAnimations().forEach(a=>{if(a.effect?.getComputedTiming().iterations!==Infinity)try{a.finish();}catch{}});
      ui.passiveTreeDomCache?.astrolabe?.endReveal();
      const t=target();check(t,'missing '+selector);
      const b=t.getBoundingClientRect(),x=Math.round(b.left+b.width/2),y=Math.round(b.top+b.height/2);
      check(b.width>0&&x>0&&x<innerWidth&&y>0&&y<innerHeight,'off screen '+[x,y,b.width]);
      contact=[x,y];
      rect={width:480,height:222,x:Math.max(0,Math.min(innerWidth-480,x-240)),y:Math.max(0,Math.min(innerHeight-222,y-(button?60:110)))};
      return rect;
    },
    click(){
      if(reason==='changed')api.walk(w,path);
      if(reason==='away'){far();focus.x=p.pos.x;focus.y=p.pos.y-25;}
      line=band?(w.starAstrolabeRefusal(s)??api.can(m,band,delta).refusal):(w.passiveRefundRefusal(s)??api.refund(m,node).refusal);
      const t=target(),before=state();
      check(line&&!!t.disabled===disabled,'gate '+[line,t.disabled]);
      calls.length=w.texts.length=w.notices.length=0;
      if(button){
        t.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,clientX:contact[0],clientY:contact[1]}));
        t.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,clientX:contact[0],clientY:contact[1]}));
        t.click();
      }else t.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:contact[0],clientY:contact[1]}));
      check(before===state(),'changed allocation');
      check(JSON.stringify(calls)===JSON.stringify(prior&&popup?[line]:[]),'wrong popup '+calls+' expected '+line);
      if(!prior)check(inkCanvas()&&!w.texts.length&&!w.notices.length,'missing feedback');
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


      const pairing={contact,zone:w.zone.id,selector,line};
      const motion=window.pairedCombat.camera(w,r,prior,480,338).pack(tiles,[{label:row.name,seconds:hit/20}]);
      const previousCaption=popup?line:'Unavailable control';
      if(prior)return {original:cam.still('Original',previousCaption,tiles[9].tile),originalMotion:motion,pairing};
      const events=popup?[{file:'src/engine/world.ts',line:band?(reason==='changed'?32134:32132):32069}]:[];
      return {id:row.id,name:row.name,note:row.note,previousCaption,frames,defaultFrame:2,motion,pairing,
        recordedAt:events,archiveSites:events,...(popup?{archiveOwner:band?'rotateStarRing':'refundPassiveNode'}:{}),
        relatedCaptions:popup?[band?(reason==='changed'?'‹check.refusal›':'‹serviceWhy›'):'‹why›']:[]};
    },
    checkRetry(){
      near();
      if(reason==='linked'||reason==='changed')check(w.refundPassiveNode(path.at(-1)),'detach');
      if(band){
        ui.refreshTree();
        check(!target().disabled,'still jammed');
        target().click();check(m.ringRotations?.[band]&& !inkCanvas(),'turn failed');
      }else if(!button)check(w.refundPassiveNode(path.at(-1)),'leaf refund');
      else {ui.refreshTree();target().click();check(ui.treeRefundMode,'still closed');}
    },
    stop(){
      motion?.stop();ui.hideAll();
      [ui.getWorld,ui.getAccount,opt.floatKinds,opt.noticeChannels,r.directorCinematic,r.worldOnly]=saved;
      r.setBaseZoom(saved[6]);r.directorFocus=saved[7];restore();delete api.live;
    }
  };
}
exports.inspectBatches=require('./controller-capture.cjs').controllerCapture('tension',stage,(row,take,base)=>{
  assert.deepEqual(take.pairing,base.pairing,row.id+' different action');
});
// Restore the former click handlers and emitters only for the control run.
exports.buildPlugins=mode=>!mode.endsWith('-before')?[]:[{
  name:'original-star',enforce:'pre',
  transform(src,id){
    const files={
    "src/engine/world.ts": [
        [
            "  /** Denials are transient, seat-local UI events. A tooltip reads the same",
            "    if (service || refund.refusal) return this.blockStar(seat, 'passiveRefund', service ?? refund.block ?? 'sealed',\n      service ? undefined : refund.dependent);",
            "  refundPassiveNode(nodeId: string, seat: Seat = this.localSeat): boolean {\n    const refund = passiveRefund(seat.meta, nodeId);\n    const why = this.passiveRefundRefusal(seat) ?? refund.refusal;\n    if (why) { this.failNote(seat.actor, 'passiveRefund', why); return false; }"
        ],
        [
            "    const service = this.starServiceBlock(seat, true);",
            "    const check = canRotateStarRing(seat.meta, band, delta);\n    if (check.refusal) return this.blockStar(seat, 'rotateStarRing', 'strand', check.disconnected[0]);",
            "    const serviceWhy = this.starAstrolabeRefusal(seat);\n    if (serviceWhy) { this.failNote(seat.actor, 'rotateStarRing', serviceWhy); return false; }\n    const check = canRotateStarRing(seat.meta, band, delta);\n    if (check.refusal) { this.failNote(seat.actor, 'rotateStarRing', check.refusal); return false; }"
        ]
    ],
    "src/ui/panels.ts": [
        [
            "    // Disabled buttons don't dispatch click. Answer pointer contact without",
            "      });\n    });",
            "    this.passiveTree.querySelector<HTMLButtonElement>('[data-passive-refund-mode]')?.addEventListener('click', () => {\n      this.treeRefundMode = !this.treeRefundMode;\n      this.refreshTree();\n    });\n    this.passiveTree.querySelectorAll<HTMLButtonElement>('.tree-ring-btn').forEach(btn => {\n      btn.addEventListener('click', () => {\n        const band = btn.dataset.ringBand as StarRingBand;\n        const delta = Number(btn.dataset.ringDelta) as -1 | 1;\n        world.requestMeta({ t: 'rotateStarRing', band, delta });\n        if (!world.clientActionHook) this.refreshTree();\n      });\n    });"
        ],
        [
            "      const seat = this.panelSeat(this.passiveTree), id = el.dataset.node!;",
            "        () => this.treeOpen && this.getWorld() === world && this.panelSeat(this.passiveTree) === seat,\n        undefined, reply.dependent ? resolve(reply.dependent) : null);",
            "      world.requestMeta({ t: 'refundPassive', nodeId: el.dataset.node! });\n      this.refreshTree();\n      this.refreshCharSheet();\n      hideTooltip();"
        ]
    ]
};
    const file=Object.keys(files).find(path=>id.replaceAll('\\','/').endsWith('/'+path));
    if(!file)return;
    src=src.replaceAll('\r\n','\n');
    for(const [head,tail,old] of files[file]){
      const start=src.indexOf(head), end=src.indexOf(tail,start);
      assert(start>=0&&end>=start&&src.lastIndexOf(head)===start,'Original feedback drift '+file+' '+head);
      src=src.slice(0,start)+old+src.slice(end+tail.length);
    }
    return src;
  }
}];
