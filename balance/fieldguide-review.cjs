// Real field encounters with a controlled camera. Both tracks share the
// gameplay build. The reference track restores the legacy edge writer.
const batch=require('./combat-popup-batch.cjs');
exports.buildPlugins=mode=>require('./waymark-review.cjs').buildPlugins(mode);
exports.entry=require('./chamber-review.cjs').entry+`
import {collectAttention as guidePoints} from './world/attention';
import {HARVEST_NODES as plants} from './data/harvest';
import {PUZZLES as courts} from './data/puzzles';
import {MONSTERS as guideCatalog} from './data/monsters';
import {FEATURE as guideFeatures} from './meta/account';
window.fieldCourse={guidePoints,plants,courts,guideCatalog,guideFeatures};`;

const cases=[];
function add(kind,key,mode,name,note,options={}){
  cases.push({id:'fieldguide-'+key.replaceAll('_','-')+'-'+mode,kind,key,mode,name,note,...options});
}
const nodes=[["amberbole","Amberbole"],["gloomcap","Gloomcap"],["geode","Geode"],["sunstone","Sunstone"],["frostvein","Frostvein"],["marrowheap","Marrowheap"],["cinderbloom","Cinderbloom"],["tideglass","Tideglass"],["cropstone","Cropstone"],["aetherbloom","Aetherbloom"]];
const sites=[["great_chord","harp","the great chord"],["shatter_chord","mute","the shattered chord"],["charged_lattice","rail","the charged lattice"],["singing_refrain","song","the singing refrain"],["glimmer_refrain","flies","the glimmer refrain"],["rising_tempo","tempo","the rising tempo"],["twin_accord","accord","the twin accord"],["ember_ring","ember","the ember ring"],["kindled_wheel","wheel","the kindled wheel"],["crossed_lattice","cross","the crossed lattice"],["diamond_lattice","facet","the diamond lattice"],["hollow_lattice","stitch","the hollow lattice"],["ice_slide","iceLatch","the ice slide"],["glacial_slide","iceLattice","the glacial slide"],["grave_exhumation","grave","Break the seal on the lone crypt"]];
const nests=[["bone_altar","ossuary","Bone Altar"],["ember_rift","cinders","Ember Rift"],["breach_scar","scar","Breach Scar"],["hell_trebuchet","sling","Bale Trebuchet"],["rime_stone","rime","Rime Stone"],["resonant_stone","resonance","Resonant Stone"],["spore_sac","gills","Spore Sac"],["grub_clutch","clutch","Grub Clutch"],["corpse_bloom","wilt","Corpse Bloom"],["birthing_pod","caul","Birthing Pod"],["soul_wellspring","well","Soul Wellspring"],["marrow_midden","ribs","Marrow Midden"],["tick_reliquary","jar","Tick Reliquary"],["formic_burrow","tunnel","Formic Burrow"],["hive_node","comb","Hive Node"]];
const quarry=[["zombie","Shambling Zombie"],["goblin_skirmisher","Goblin Skirmisher"],["beastkin_gorer","Beastkin Gorer"],["imp","Rift Imp"],["broodling","Broodling"],["gourdling","Gourdling"],["bandit_cutthroat","Cutthroat"],["glacial_horror","Glacial Horror"],["spitting_horror","Spitting Horror"],["fungal_sporeling","Sporeling"],["gnoll_prowler","Gnoll Prowler"],["petal_dancer","Petal Dancer"],["drift_ray","Drift Ray"],["chitin_drone","Chitin Drone"],["ashling","Ashling"],["lumen_moth","Lumen Moth"],["thorn_sprite","Thorn Sprite"],["tomb_scarab","Tomb Scarab"],["rime_hound","Rime Hound"],["marsh_adder","Marsh Adder"]];
const nodeNotes=[
  'Amber sap swells from a fork of bark.', 'Two caps shed a rising trail of spores.',
  'A crystal fan glints inside a split rock.', 'A sun turns in its sandstone setting.',
  'Frost veins branch over blue slate.', 'Crossed bones settle around a skull.',
  'Little tongues of fire curl out of a flower.', 'A wave folds around a shard of sea glass.',
  'Ripe grains bend over a stone.', 'Starlight breathes between white petals.'
];
const siteNotes=[
  'A golden harp vibrates around a heart.', 'A snapped string leaves a gap in a silver harp.',
  'Light crosses the nine cells.', 'A pair of notes carries a short echo.',
  'Fireflies drift between glowing leaves.', 'A metronome rocks above its base.',
  'Matching pendants chime together.', 'Coals smoulder around a flickering flame.',
  'A spark runs around ten spokes.', 'Five lights cross the center of the long arms.',
  'An empty heart separates the diamond facets.', 'Two holes break the weave of the grid.',
  'One block slides toward an open socket.', 'Two ice blocks glide in opposing lanes.',
  'A spade tilts against the sealed grave.'
];
add('board','lastlight','approach','Lastlight · First posting','The pinned sheets stir as the board comes into view. Accepting a posting ends the introduction.');
for(const [i,[key,title]] of nodes.entries()){
  add('gather',key,'claim','Gather · '+title,nodeNotes[i]+' The lower arc advances on a nearby harvest.',{art:key,slot:i});
  add('gather',key,'approach','Find · '+title,nodeNotes[i]+' Follow the bearing to the actual plant or deposit.',{art:key,slot:i});
}
add('gather','mixed','cluster','Gather · Four bearings','A crowded edge with four different resources. Each bearing points to its own site.',{art:'gloomcap',slot:1});
add('gather','quota','settle','Gather · Quota met','One final harvest retires every outstanding bearing for the posting.',{art:'amberbole',slot:0,terminal:true});
for(const [i,[key,art,title]] of sites.entries())add('court',key,'approach','Puzzle · '+title.replace(/^the /,'').replace(/^./,s=>s.toUpperCase()),siteNotes[i]+' The emblem gives way to the court on approach.',{art});
for(const [key,art,title] of nests){
  add('nest',key,'approach','Last spawner · '+title,'Follow the animated '+title+' emblem to the last standing spawner.',{art});
}
for(const [key,title] of quarry){
  add('straggler',key,'clear','Straggler · '+title,'Red tracking jaws frame the surviving '+title+'. The nearby enemy falls first. Follow the remaining bearing.',{});
  add('writ',key,'posted','Board writ · '+title,'A pinned portrait and swaying wax seal pick out the '+title+' among unmarked enemies.');
}
add('writ','zone','local','Bounty · Two local marks','Two named marks, each with a gold clasp. One falls and the surviving portrait holds its bearing.');
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  const selected=cases.filter(c=>!ids||ids.includes(c.id));
  if(!selected.length)throw Error('No matching fieldguide encounters');
  return batch.captureEncounters(win,dir,refresh,process.argv.includes('--fieldguide-before'),selected,encounter);
};
function encounter(row){
  const {id,name,note,kind,key,mode,before,seed=771003}=row;
  const {makeSimWorld,seedGlobalRandom}=window.familyReview;
  const {camera,arenaStage,clearing}=window.pairedCombat;
  const {guidePoints,plants,courts,guideCatalog,guideFeatures}=window.fieldCourse;
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  const r=__game.renderer,opt=__game.settings();
  const save=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim];
  const reset=seedGlobalRandom(seed);
  try{
    const w=makeSimWorld('warrior',64688);
    const p=w.player,home=w.zone.id,terminal=row.terminal,approach=mode==='approach';
    p.invulnerable=true;w.classClaimNextAt=Infinity;w.clientActionHook=()=>{};
    const cam=camera(w,r,before,480,300,true),frames=[],tiles=[],trace=[],phases=new Set(),ink=[];
    const dt=1/60,spot=(x,y,rad=p.radius)=>w.findFreeSpot(w.clampPos({x,y},rad),rad,p.tier);
    let target,span=346,step=()=>{},end=()=>{},original,previousCaption,active=0,painted=0,inspected=false;
    let focusAt=()=>({...p.pos});
    const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
    function vantage(at,radius=375){
      const choices=Array.from({length:24},(_,i)=>spot(at.x+radius*Math.cos(i*Math.PI/12),at.y+radius*Math.sin(i*Math.PI/12)));
      const score=q=>Math.abs(distance(q,at)-radius)+Math.abs(q.y-at.y)*.6;
      return choices.sort((a,b)=>score(a)-score(b))[0];
    }
    let actorId;
    const addActor=(def,pos)=>{
      const a=w.createMonster(def,5,'enemy');
      a.pos=spot(pos.x,pos.y,a.radius);a.tier=p.tier;w.actors.push(a);
      return a;
    };
    if(kind==='board'){
      w.account.features.add(guideFeatures.BOUNTY_BOARD);w.loadZone('crossroads');w.loadZone('lastlight');
      target=w.boardIntroduction()[0]?.pos;
      check(target,'no board');p.pos=vantage(target);
    }else if(kind==='nest'||mode==='local'){
      const zone=w.devMintTileset('grassland',0,3,{seed:54155});
      w.loadZone(home);w.caveReturn=null;w.caveStack=[];
      const objective=kind==='nest'?{kind:'spawners',spawnerId:key,count:[2,2]}:{kind:'bounty',count:[2,2]};
      w.zoneMap[zone].objective=objective;w.zoneMemory.delete(zone);w.completedObjectives.delete(zone);w.loadZone(zone);
      const members=w.actors.filter(a=>!a.dead&&(kind==='nest'?a.defId===key:a.tag==='bounty_mark'));
      check(members.length===2,'population '+members.length);
      const [subject,other]=members;
      w.actors=[p,subject,other];actorId=subject.id;
      if(kind==='nest'){
        const stage=clearing(w,p,120,[],520)??arenaStage(w);
        subject.pos=spot(stage.x,stage.y,subject.radius);
      }
      target=subject.pos;p.pos=kind==='nest'?spot(target.x-420,target.y+18):vantage(target,640);
      other.pos=spot(p.pos.x-80,p.pos.y+340,other.radius);
      if(kind==='nest'){
        w.kill(other,true,p);
        check(!w.objectiveDone&&guideCatalog[key].spawnerFinish===row.art,'wrong final spawner');
      }else step=i=>{if(i===111)w.kill(other,true,p);};
    }else{
      w.loadZone('crossroads');w.actors=[p];w.objectiveDone=false;w.zone={...w.zone,objective:{kind:'none'},puzzles:[]};
      const at=clearing(w,p,120,[],450)??arenaStage(w);
      if(kind==='court'){
        check(courts[key].solveArt===row.art,'unexpected puzzle preset');
        w.zone.objective={kind:'puzzle',puzzle:key,seal:true};
        w.bootPuzzles(w.zone,[arenaStage(w)]);
        const court=w.puzzles.find(a=>a.isObjective);
        check(court&&!court.done,'no court');target=court.at;
        p.pos=vantage(target,510);
      }else if(kind==='gather'){
        w.objectiveDone=true;w.harvestNodes=[];
        const b={kind,boardId:'lastlight',zoneId:w.zone.id,id:'bounty_review_'+key,acceptAt:0,beat:0,pay:{xp:75},gather:{count:3,claimed:terminal?2:approach?1:0}};
        w.bountyHands.push(b);w.activeQuests.push({questId:b.id,zoneId:w.zone.id,fieldDone:false});
        function plant(def,pos){
          const doodad={kind:def.kind,pos,radius:13,rot:.2,tier:p.tier};
          w.doodads.push(doodad);w.harvestNodes.push({def,doodad,pos,spent:false});
        }
        target=at;p.pos=approach?spot(at.x-390,at.y+18):vantage(at,420);
        plant(plants[row.slot],at);
        if(mode==='cluster')for(const [j,k] of [0,2,6].entries())plant(plants[k],spot(at.x+40*(j-1),at.y+16*j));
        if(!approach&&mode!=='cluster'){
          plant(plants[row.slot],{x:p.pos.x-25,y:p.pos.y-10});
          step=i=>{
            if(i!==(terminal?126:66))return;
            w.harvestArm(w.localSeat,1);
            const session=w.harvestSessions.at(-1);check(session,'no harvest');
            for(const slot of session.seq){const edge=[];edge[slot]=true;w.harvestFeed(w.localSeat,{edge});}
          };
          end=()=>check(b.gather.claimed===(terminal?3:1)&&w.harvestNodes[1].spent,'wrong credit');
        }
        w.markDoodadsChanged();
      }else{
        p.pos={...at};
        const a=addActor(key,vantage(at,810));actorId=a.id;target=a.pos;
        const other=addActor('zombie',{x:at.x+90,y:at.y+16});
        if(kind==='writ'){
          w.objectiveDone=true;
          a.tag='bounty_mark';
          w.bountyHands.push({kind:'cull',boardId:'lastlight',zoneId:w.zone.id,id:'bounty_review_'+key,acceptAt:0,beat:0,pay:{xp:75},cull:{claimed:2,count:3}});
        }else{
          w.zone.objective={kind:'clear',all:true};
          step=i=>{if(i===105)w.kill(other,true,p);};
          end=()=>check(w.objectiveStragglersView()?.points.length===1,'not the last survivor');
        }
      }
    }
    w.meta.xpNeeded=1e8;w.encounters=[];
    const chase=kind==='straggler'||mode==='posted';
    if(approach||chase){
      // Follow the player on the way in. Leaving the camera alone out
      // ahead puts resource sites outside the local light and sight radius.
      const from={...p.pos},to={...target},prior=step;
      const travel=i=>{
        const a=Math.max(0,Math.min(1,(i-87)/91));
        return a*a*(3-2*a);
      };
      const between=f=>({x:from.x*(1-f)+to.x*f,y:from.y*(1-f)+to.y*f});
      if(kind==='nest'||kind==='gather'||chase){
        const stand=chase?between(1-98/distance(from,to)):{x:to.x-90,y:to.y+18};
        step=i=>{
          prior(i);if(i<=87)return;
          const f=travel(i);
          p.pos=spot(from.x+(stand.x-from.x)*f,from.y+(stand.y-from.y)*f);
          p.facing=Math.atan2(to.y-p.pos.y,to.x-p.pos.x);
        };
      }
      focusAt=i=>{
        const pos=between(travel(i));
        if(!chase)return pos;
        const subject=w.actorById(actorId);
        if(!subject)return pos;
        const f=travel(i);
        return {x:from.x*(1-f)+f*(subject.pos.x+p.pos.x)/2,y:from.y*(1-f)+f*(subject.pos.y+p.pos.y)/2};
      };
    }
    r.padAim={x:-1e6,y:-1e6};r.directorCinematic=true;r.worldOnly=true;r.setBaseZoom(2);
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    opt.noticeChannels=Object.fromEntries(['civic','world','events','war'].map(k=>[k,before]));
    // Keep unrelated discoveries queued while we inspect the field bearing.
    w.nextBearingAt=Infinity;
    w.classClaimNextAt=Infinity;w.flashes=[];w.texts=[];w.notices=[];p.invulnerable=true;
    const reader=Object.create(r);
    reader.captureViewport={w:480,h:300};reader.uiToCss=1;reader.hudClusterRects=[];reader.hudMouse={x:-1e5,y:-1e5};reader.padAim=null;
    const marks=[6,36,84,129,180];
    for(let j=0;j<4;j++)cam.render(p.pos,span);
    for(let i=0;i<204;i++){
      const restore=seedGlobalRandom(99213+i);
      try{
        step(i);w.update(dt);if(i%3)continue;
        const focus=focusAt(i),tile=cam.render(focus,span),c=tile.getContext('2d');
        const pt=guidePoints(w).find(x=>x.waymark?.kind===kind&&(!actorId||x.waymark.actorId===actorId)),m=pt?.waymark;
        reader.canvas=tile;reader.ctx=c;
        reader.toScreen=pos=>({x:240+(pos.x-focus.x)*480/span,y:150+(pos.y-focus.y)*480/span});
        const old=c.fillText;c.fillText=function(s,...args){ink.push(s);return old.call(this,s,...args);};
        if(kind==='gather'&&approach){
          // Restore the game's normal world-space harvest glints on the
          // cropped director view, identically in both comparison tracks.
          c.save();c.translate(240,150);c.scale(480/span,480/span);c.translate(-focus.x,-focus.y);
          reader.drawHarvest(w);c.restore();
        }
        const image=c.getImageData(0,0,480,300).data;
        reader.drawAttentionPointers(w);
        const pos=pt&&reader.toScreen(pt.pos);
        if(pt&&(pos.x< -24||pos.x>504||pos.y< -24||pos.y>324)){
          const anchor=reader.attentionAnchor(pos,!before);
          let diff=0;const data=c.getImageData(0,0,480,300).data;
          for(let y=Math.round(anchor.y)-21;y<=anchor.y+21;y++)for(let x=Math.round(anchor.x)-21;x<=anchor.x+21;x++){
            const b=4*(y*480+x);
            if(Math.abs(data[b]-image[b])+Math.abs(data[b+1]-image[b+1])+Math.abs(data[b+2]-image[b+2])>120)diff++;
          }
          if(diff>48)painted++;
          active++;phases.add(m.phase);
          if(i===84)previousCaption=pt.label??pt.glyph;
          if(row.art)check(m.art===row.art,'wrong motif '+m.art);
          if(kind==='gather'&&mode==='cluster')check(guidePoints(w).filter(x=>x.waymark?.kind===kind).length===4,'lost the cluster');
          if(approach)check(i<180,'bearing persists on arrival');
          if(!before&&i===84){
            const copy=document.createElement('canvas');copy.width=480;copy.height=300;
            reader.ctx=copy.getContext('2d');reader.hudMouse=anchor;
            reader.ctx.fillText=s=>{if(s)inspected=true;};
            reader.drawAttentionPointers(w);reader.hudMouse={x:-1e5,y:-1e5};
          }
        }
        trace.push([i,focus,pt?{...pt.pos}:null,m?JSON.parse(JSON.stringify(m)):null]);
        c.fillText=old;
        if(i===84)original=cam.still('Earlier feedback',previousCaption,tile);
        if(marks.includes(i))frames.push(cam.still(name,(i/60).toFixed(2)+' s',tile));
        tiles.push({tile});
      }finally{restore();}
    }
    end();
    if(row.expected)check([...phases].join(' ')===row.expected,'unexpected phases '+[...phases]);
    check(terminal?!trace.at(-1)[3]:trace.at(-1)[3],'incorrect endpoint');
    check(active>28&&painted>active*.8,'missing bearing '+painted+'/'+active);
    check(previousCaption&&(before?ink.includes(previousCaption):!ink.length),'unexpected ink '+ink.slice(0,4)+' '+previousCaption);
    check(before||inspected,'no inspection');
    const pairing={trace,span},motion=cam.pack(tiles,[{label:name,seconds:terminal?2.1:.8}]);
    if(before)return {id,paired:true,pairing,motion,original};
    const sites=[{file:'src/render/renderer.ts',line:2547}];
    return {id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,previousCaption,
      recordedAt:sites,archiveSites:sites,archiveOwner:id};
  }finally{
    [r.directorFocus,r.directorCinematic,r.worldOnly,opt.floatKinds,opt.noticeChannels,r.baseZoom,r.padAim]=save;
    reset();
  }
}
// Optional visual QA. Decode the review frames in memory, without exporting
// another set of recordings. Run with Electron and --proof <frame> <offset>.
if(process.versions.electron && process.argv.includes('--proof')){
  const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
  const path=require('node:path'),fs=require('node:fs');
  app.setPath('userData',makeTempDir('hollow-fieldguide-proof-'));app.disableHardwareAcceleration();
  app.whenReady().then(async()=>{
    const win=new BrowserWindow({show:false});
    try{
      await win.loadURL('about:blank');
      const arg=process.argv.indexOf('--proof'),frame=Number(process.argv[arg+1]),start=Number(process.argv[arg+2]);
      const list=cases.slice(start,start+30).filter(({id})=>fs.existsSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'))).map(({id})=>{
        const row=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.encounter.json'),'utf8'));
        // Use the ground truth position from the reference simulation.
        const {pairing}=JSON.parse(fs.readFileSync(path.join(__dirname,'reports','combat-popup-review',id+'.original.json'),'utf8'));
        const [,cam,pos]=pairing.trace[[2,12,28,43,60][frame]];
        const p=pos??pairing.trace[28][2],k=480/pairing.span;
        const x=Math.min(446,Math.max(34,240+(p.x-cam.x)*k));
        const y=Math.min(266,Math.max(96,150+(p.y-cam.y)*k));
        return [row.frames[frame].image,x,y];
      });
      async function proof(list){
        const c=document.createElement('canvas'),w=154,h=154;
        c.width=w*5;c.height=h*Math.ceil(list.length/5);
        for(const [i,[img,x,y]] of list.entries()){
          const pic=new Image();pic.src=img;await pic.decode();
          c.getContext('2d').drawImage(pic,x-32,y-32,64,64,i%5*w,Math.floor(i/5)*h,w,h);
        }
        return c.toDataURL('image/jpeg',.93);
      }
      console.log(await win.webContents.executeJavaScript('('+proof.toString()+')('+JSON.stringify(list)+')'));
    }finally{win.destroy();}
  }).then(()=>app.exit(0),err=>{console.error(err);app.exit(1);});
}
