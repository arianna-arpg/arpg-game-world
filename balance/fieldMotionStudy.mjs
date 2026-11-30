import { SKILL_AREA_PROFILES } from '../src/data/skillAreaVisuals';
import { MECHANIC_FIELD_KINDS } from '../src/data/mechanicVisuals';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import { abilityArtworkUrl } from '../src/render/abilityArtwork';
import { ABILITY_ARTWORK_URLS } from '../src/render/abilityArtworkCatalog';
import { peekAbilityArtwork } from '../src/render/abilityArtworkCache';
import { drawSkillIcon } from '../src/render/skillIcons';
import { drawFlightAura, drawSkillField } from '../src/render/vis/skillFlightVoice';
import { drawMechanicField } from '../src/render/vis/mechanicVisuals';
import { cloneSkillFieldVisual, skillFieldVisual } from '../src/engine/skillFieldVisual';
import { serializeSnapshot, applySnapshot } from '../src/net/snapshot';
import { makeSimWorld } from '../src/sim/arena';
import { prepareSkill } from './skillVisualFixture';
import { preparePreviewFaces } from './previewAbilityFaces.mjs';

function check(condition, message) { if (!condition) throw Error(message); }
function surface(width, height = width) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  return c;
}

// Subtract the motion of the entire footprint before comparing its contents.
// Matching pixels then mean the moving field kept its pattern. No opaque
// ground or actor can obscure a missing layer in this comparison.
const tile = surface(124), ctx = tile.getContext('2d', { willReadFrequently:true });
function sample(row, time, paint = drawSkillField) {
  ctx.clearRect(0, 0, tile.width, tile.height);
  ctx.save(); ctx.translate(tile.width/2-row.pos.x, tile.height/2-row.pos.y);
  paint(ctx,row,time); ctx.restore();
  return ctx.getImageData(0,0,tile.width,tile.height).data;
}
function differentPixels(a,b) {
  let count=0;
  for (let i=0;i<a.length;i+=4) {
    // Compare premultiplied ink. Unpremultiplying an almost transparent
    // edge can turn a one-level antialiasing difference into a large RGB delta.
    const aa=a[i+3],ba=b[i+3];
    if (Math.abs(aa-ba)>2 || Math.abs(a[i]*aa-b[i]*ba)>510 ||
      Math.abs(a[i+1]*aa-b[i+1]*ba)>510 || Math.abs(a[i+2]*aa-b[i+2]*ba)>510) count++;
  }
  return count;
}
function sweptProfiles() {
  const ids=Object.keys(SKILL_AREA_PROFILES);
  const positions=[{x:213,y:91},{x:-43,y:181}];
  function compare(key,row,paint) {
    let visible=false;
    for(const time of [.39,2.1]) {
      const before=sample({...row,pos:positions[0]},time,paint);
      visible ||= before.some((v,i)=>i%4===3 && v>8);
      const after=sample({...row,pos:positions[1]},time,paint);
      check(differentPixels(before,after)===0,key+' rearranged its pattern when translated');
    }
    check(visible,key+' drew no marks in either sample');
  }
  for(const skillId of ids) compare(skillId,{skillId,radius:51,layoutSeed:157,color:'#b3ceee',
    exploded:true,delay:0,linger:1,telegraph:.6,tier:0,shape:0,facing:.4},drawSkillField);
  for(const kind of MECHANIC_FIELD_KINDS) compare(kind,{kind,radius:45,remain:2,layoutSeed:231,tier:0},drawMechanicField);
  const flightAuras=Object.values(SKILLS).filter(s=>s.delivery.type==='projectile' && s.delivery.aura);
  for(const s of flightAuras) compare(s.id,{skillVisualId:s.id,color:s.color,dir:.7,radius:s.delivery.radius,shape:'circle'},
    (ctx,p,t)=>drawFlightAura(ctx,{...p,age:t},48));
  return [ids.length,MECHANIC_FIELD_KINDS.length,flightAuras.length];
}

function auraTurning() {
  const {w,p,inst}=prepareSkill(SKILLS.righteous_fire),r=__game.renderer;
  w.actors=[p]; w.executeSkill(p,inst,p.pos);
  const aura=[...p.activeAuras.values()][0];
  check(aura && !aura.shape,'Expected native circular aura');
  const previous=r.ctx;
  function pose(pos,facing) {
    p.pos=pos; p.facing=facing;
    return sample(p,w.time,(layer)=>{r.ctx=layer;r.drawAuras(w)});
  }
  try {
    const first=pose({x:480,y:210},0), second=pose({x:514,y:232},.61);
    check(first.some((v,i)=>i%4===3&&v>8) && differentPixels(first,second)===0,'Turning rearranged the circular aura');
    aura.shape=1;
    check(differentPixels(pose(p.pos,0),pose(p.pos,.61))>8,'An oriented aura lost its bearing');
  } finally {r.ctx=previous;}
}

function carried() {
  const w=makeSimWorld('cleric',412830),p=w.player;
  w.walk=null; w.actors=[p]; w.doodads=[]; w.markDoodadsChanged();
  p.pos={x:700,y:700}; check(w.grantVocation('hierophant'),'Hierophant grant');
  w.meta.vocationPoints=20; check(w.allocateNode('voc_hierophant_s1'),'Living Consecration allocation');
  const z=w.zones.find(z=>z.carriedFieldBeats);
  check(z?.inst.def.id==='consecration','Missing carried ground');
  return {w,z,step(dt) {
    p.pos.x+=44*dt; p.pos.y+=12*dt; w.time+=dt;
    w.carriedFields.contain(); w.updateZones(dt);
  }};
}
function seeking() {
  const {w,p,enemy,inst}=prepareSkill(SKILLS.creeping_frost);
  w.executeSkill(p,inst,enemy.pos);
  for(let n=0;n<120 && !w.zones.some(z=>z.seek);n++) w.updateProjectiles(1/60);
  const z=w.zones.find(z=>z.seek);
  check(z?.inst.def.id==='creeping_frost','Projectile did not deposit its seeking patch');
  enemy.pos={x:z.pos.x+185,y:z.pos.y+14};
  return {w,z,step(dt) { w.time+=dt; w.updateZones(dt); }};
}

function movingDeliveries() {
  const defs=Object.values(SKILLS).filter(({delivery:d})=>d.type==='ground' && (d.follow || d.seek || d.drift));
  const offering=Object.values(SKILLS).find(def=>def.delivery.type==='ground' && def.delivery.lingerDuration>0 && def.tags.includes('corpse') && !def.tags.includes('buff'));
  check(offering,'Missing a lingering offering for the effigy test');
  for(const [def,supported] of [...defs.map(def=>[def,false]),[offering,true]]) {
    const {w,p,enemy,inst}=prepareSkill(def);
    if(supported) inst.sockets[0]={def:SUPPORTS.risen_offering,level:1};
    w.executeSkill(p,inst,enemy.pos);
    const z=w.zones.find(z=>z.inst.def.id===def.id);
    check(z && (!supported || z.anchor),'No native field for '+def.id);
    const start=skillFieldVisual(z,w.time);
    enemy.pos={x:z.pos.x+140,y:z.pos.y+12};
    for(let n=0;n<120 && w.zones.includes(z) && Math.hypot(z.pos.x-start.pos.x,z.pos.y-start.pos.y)<5;n++) {
      if(z.follow) p.pos.x+=2;
      if(z.anchor) z.anchor.pos.x+=2;
      w.time+=1/60; w.updateZones(1/60);
    }
    const end=skillFieldVisual(z,w.time);
    check(Math.hypot(end.pos.x-start.pos.x,end.pos.y-start.pos.y)>=5,def.id+' did not travel');
    check(end.layoutSeed===start.layoutSeed,def.id+' lost the original layout after moving');
    check(differentPixels(sample(end,w.time),sample({...end,pos:start.pos},w.time))<=4,def.id+' redrew its traveling field');
  }
  return defs.length;
}

function film(scene) {
  const {w,z,step}=scene, r=__game.renderer, origin={...z.pos};
  const frozen=skillFieldVisual(z,w.time),peer=makeSimWorld('cleric',197);
  const frames=30,width=306,height=196, sheet=surface(width*6,height*5),g=sheet.getContext('2d');
  const focus={x:origin.x+30,y:origin.y+4},mode=r.worldOnly,oldFocus=r.directorFocus;
  let changed=0, previous;
  try {
    r.worldOnly=true; r.directorFocus=focus;
    for(let i=0;i<frames;i++) {
      const current=skillFieldVisual(z,w.time);
      check(current.layoutSeed===frozen.layoutSeed,'Field changed its layout seed');
      if(i===0 || i===frames-2 || i===frames-1) {
        // Serialize/restore just as a joining player would at each location.
        const snapshot=serializeSnapshot(w,i+1);
        applySnapshot(peer,snapshot);
        const replica=peer.remoteSkillFields.find(f=>f.skillId===current.skillId);
        check(replica && replica.layoutSeed===frozen.layoutSeed,'Replica lost the field layout');
        check(differentPixels(sample(current,w.time),sample(replica,w.time))===0,'Replica differs visually');
        if(i===frames-1) {
          applySnapshot(peer,snapshot,previous,.5);
          const halfway=peer.remoteSkillFields.find(f=>f.motionId===current.motionId);
          const last=previous.skillFields.find(f=>f.motionId===current.motionId);
          check(last && halfway && Math.abs(halfway.pos.x-(last.pos.x+current.pos.x)/2)<1e-7 &&
            Math.abs(halfway.pos.y-(last.pos.y+current.pos.y)/2)<1e-7,'Replica field jumped ahead of its animation frame');
        }
        previous=snapshot;
      }
      // Confirm both a moving and stationary sample at the SAME simulation
      // time, plus real animation while position is held constant.
      const reference=cloneSkillFieldVisual(current);
      reference.pos=origin;
      const moving=sample(current,w.time), fixed=sample(reference,w.time);
      check(differentPixels(moving,fixed)<=4,'Moving and stationary controls disagree for '+current.skillId);
      if(i===frames-1) changed=differentPixels(sample(frozen,0),fixed);
      r.render(w);
      const mid=r.toScreen(focus),sw=310*r.zoom,sh=sw*height/width;
      g.drawImage(r.canvas,mid.x-sw/2,mid.y-sh/2,sw,sh,(i%6)*width,Math.floor(i/6)*height,width,height);
      step(1/20);
    }
  } finally {r.worldOnly=mode;r.directorFocus=oldFocus;}
  const travel=Math.hypot(z.pos.x-origin.x,z.pos.y-origin.y);
  check(travel>40 && changed>8,z.inst.def.name+' needs both travel and visible animation: '+travel+', '+changed);
  return {frames,width,height,image:sheet.toDataURL('image/webp',.92),travel:Math.round(travel)};
}

export async function fieldMotionStudy(selected) {
  check(selected.length===Object.keys(ABILITY_ARTWORK_URLS).length,'Incomplete preview artwork catalog');
  for(const [key,src] of selected) check(ABILITY_ARTWORK_URLS[key]?.endsWith('/'+src),'Wrong preview painting for '+key);
  const ids=['consecration','creeping_frost'];
  await preparePreviewFaces('skill',ids);
  const icons=ids.map(id=>{
    const icon=surface(63),image=peekAbilityArtwork(abilityArtworkUrl('skill',id));
    const draw=CanvasRenderingContext2D.prototype.drawImage;
    let used=false;
    try {
      CanvasRenderingContext2D.prototype.drawImage=function(source,...args) {
        if(source===image) used=true;
        return draw.call(this,source,...args);
      };
      drawSkillIcon(icon.getContext('2d'),SKILLS[id],0,0,63);
    } finally {CanvasRenderingContext2D.prototype.drawImage=draw;}
    check(used,'Selected painting was not used by the hotbar renderer for '+id);
    return icon.toDataURL();
  });
  const [skills,mechanics,flights]=sweptProfiles(), ground=movingDeliveries();
  __game.account().ledger.prologue_lived=1; __game.devStartRun('cleric'); __game.ui.hideAll(); __game.hold(true);
  auraTurning();
  const studies=[film(carried()),film(seeking())];
  const summary=skills+' skill field profiles, '+mechanics+' mechanic fields, '+ground+' moving ground deliveries and '+flights+' projectile aura'+(flights===1?'':'s')+' passed. The course also checks aura facing, a Risen Offering effigy and co-op playback. The preview catalog matches '+selected.length+' selected paintings.';
  const descriptions=['The Hierophant walks with the circle. Follow one gold shield as it travels.','The frost bolt leaves a patch that seeks the enemy. Watch the ice marks drift within the moving edge.'];
  const cards=studies.map((s,i) => `
    <article><header><img src="${icons[i]}" width="48" height="48" alt=""><h2>${SKILLS[ids[i]].name}</h2></header>
    <canvas width="${s.width}" height="${s.height}" data-strip="${s.image}" aria-label="${SKILLS[ids[i]].name} in motion"></canvas>
    <p>${descriptions[i]}</p></article>`).join('');
  const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Ground effects in motion · Hollow Wake</title>
    <style>
      *{box-sizing:border-box}body{margin:5vh auto;padding:0 4vw;max-width:1020px;background:#151b20;color:#f2e5c9;font:16px/1.5 system-ui}
      h1,h2{font-family:Georgia,serif;font-weight:500}h1{font-size:clamp(30px,5vw,50px);margin:0}
      main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:20px}
      article{background:#20282d;border:1px solid #495153;padding:14px}header,nav{display:flex;align-items:center;gap:12px}
      canvas{width:100%;display:block}p,output{color:#ced3ce}button,input{accent-color:#d6bd79}
      button{background:#354047;color:#fff2d9;border:1px solid #64706f;padding:7px 15px;border-radius:4px}nav{margin:18px 0}input{max-width:42vw}
    </style>
    <h1>Ground effects in motion</h1><p>Each encounter loops after 1.5 seconds. Pause or scrub to follow an individual mark across frames.</p>
    <main>${cards}</main>
    <nav aria-label="Playback"><button id="play">Play</button><label>Frame <input type="range" id="scrub" min="0" max="29" value="0"></label><output id="frame"></output></nav>
    <p>${summary}</p>
    <script>
      const layers=[...document.querySelectorAll('canvas')].map(canvas=>{
        const image=new Image(); image.src=canvas.dataset.strip; return {canvas,image};
      });
      const scrub=document.getElementById('scrub'), play=document.getElementById('play'), frame=document.getElementById('frame');
      let index=0, playing=!matchMedia('(prefers-reduced-motion: reduce)').matches;
      function paint() {
        for(const {canvas,image} of layers) {
          if(!image.naturalWidth)continue;
          const {width,height}=canvas;
          canvas.getContext('2d').drawImage(image,(index%6)*width,Math.floor(index/6)*height,width,height,0,0,width,height);
        }
        scrub.value=index; frame.value=(index+1)+' / 30'; play.textContent=playing?'Pause':'Play';
      }
      play.onclick=()=>{playing=!playing;paint()};
      scrub.oninput=()=>{playing=false;index=Number(scrub.value);paint()};
      Promise.all(layers.map(layer=>layer.image.decode())).then(()=>{
        paint(); setInterval(()=>{if(playing){index=(index+1)%30;paint()}},50);
      });
    </script></html>`;
  return {summary,html};
}
