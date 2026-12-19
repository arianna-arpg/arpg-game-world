import { SKILLS } from '../src/data/skills';
import { SKILL_BEAMS, SKILL_FIELDS, SKILL_FLIGHTS } from '../src/data/skillFlightVisuals';
import { SKILL_BURSTS } from '../src/data/skillVisuals';
import { SKILL_MOVEMENTS } from '../src/data/skillMovementVisuals';
import { SKILL_PRESENCES } from '../src/data/skillPresenceVisuals';
import { SKILL_SELFS } from '../src/data/skillSelfVisuals';
import { SKILL_STRIKES } from '../src/data/skillStrikeVisuals';
import { SKILL_TARGETS } from '../src/data/skillTargetVisuals';
import { MECHANIC_LINKS } from '../src/data/mechanicVisuals';
import { DOODAD_VISUALS } from '../src/data/doodadVisuals';
import { FALLBACK_WELL_FAMILY, WELL_FAMILIES, WELL_DOODAD_VISUALS, wellDoodadKindForCharges } from '../src/data/wells';
import { TILESETS } from '../src/data/tilesets';
import { drawAmbientFx } from '../src/render/vis/ambientFx';
import { ELITE_AFFIXES } from '../src/data/eliteAffixes';
import { FIELD_CURIO_DOODAD_VISUALS, VOLATILE_CASK_DEFS } from '../src/data/fieldCurios';
import { PAINTERS } from '../src/render/vis/painters';
import { drawProjectileHead } from '../src/render/vis/projectileHead';
import { drawSkillBeam, drawSkillField, drawSkillFlightWake } from '../src/render/vis/skillFlightVoice';
import { drawSkillBurst } from '../src/render/vis/skillBurstVoice';
import { drawMovementMoment } from '../src/render/vis/skillMovementVoice';
import { drawPresenceMoment } from '../src/render/vis/skillPresenceVoice';
import { drawSelfMoment } from '../src/render/vis/skillSelfVoice';
import { drawSkillStrike } from '../src/render/vis/skillStrikeVoice';
import { drawSkillTarget } from '../src/render/vis/skillTargetVoice';
import { drawEliteAffixEffects } from '../src/render/vis/eliteAffixLayer';
import { drawCrucibleRim, drawConductor, drawTotality } from '../src/render/vis/crucibleArts';
import type { ActiveGestaltBeam, DomainLawKind } from '../src/engine/bespokeUltimates';
import { drawMechanicLink } from '../src/render/vis/mechanicVisuals';
import { effectVoiceOf } from '../src/render/vis/effectVoice';
import { drawSupportCounter } from '../src/render/vis/supportCounters';
import { cosmeticHotbar } from '../src/render/vis/cosmeticEffects';
import { SUPPORTS } from '../src/data/supports';
import { makeSimWorld } from '../src/sim/arena';
import { MONSTERS } from '../src/data/monsters';
import { LOOKS } from '../src/data/looks';
import { ULTIMATE_PASS5_FORMS } from '../src/data/ultimatesPass5';
import { ULTIMATE_PASS7_FORMS } from '../src/data/ultimatesPass7';
import { lookPalette, paintLook, PART_PAINTERS } from '../src/render/vis/parts';

type Brush = CanvasRenderingContext2D;
type CanvasFactory = (width: number, height: number) => HTMLCanvasElement;
const silver = '#ccd6df';
const origin = { x: 0, y: 0 };

/** Standardized scale for comparing artwork. Host footprints and live casts have their own checks. */
export function paintArt(ctx: Brush, id: string, color: string, age: number): void {
  const def = SKILLS[id], delivery = def.delivery;
  const life = 1 - age;
  const flash = { pos: origin, radius: 34, color, facing: -.12, life, maxLife: 1 };
  if (SKILL_FLIGHTS[id] && delivery.type === 'projectile') {
    const shot = { skillVisualId: id, pos: origin, radius: delivery.radius, dir: -.12, age, color, shape: delivery.shape ?? 'circle' };
    drawSkillFlightWake(ctx, shot); drawProjectileHead(ctx, shot);
  } else if (Object.hasOwn(SKILL_BEAMS,id)) {
    ctx.translate(-32,0); drawSkillBeam(ctx, { ...flash, radius: 64, arc: { facing: -.12, arcRad: .22 } }, life, SKILL_BEAMS[id as keyof typeof SKILL_BEAMS]);
  } else if (SKILL_FIELDS[id]) {
    drawSkillField(ctx, { ...flash, skillId: id, shape: 0, delay: 0, exploded: true, linger: 1, tier: 0, telegraph: 0 }, age);
  } else if (SKILL_BURSTS[id]) drawSkillBurst(ctx, flash, life, SKILL_BURSTS[id]);
  else if (SKILL_SELFS[id]) drawSelfMoment(ctx, flash, life, SKILL_SELFS[id], 'release');
  else if (SKILL_STRIKES[id]) drawSkillStrike(ctx, flash, life, SKILL_STRIKES[id]);
  else if (SKILL_MOVEMENTS[id]) drawMovementMoment(ctx, flash, life, SKILL_MOVEMENTS[id], 'impact');
  else if (SKILL_PRESENCES[id]) drawPresenceMoment(ctx, flash, life, SKILL_PRESENCES[id], 'arrive');
  else if (SKILL_TARGETS[id]) drawSkillTarget(ctx, flash, life, SKILL_TARGETS[id]);
  else throw Error('Unpainted Art ' + id);
}

export function visualIdentityStudy(canvas: CanvasFactory) {
  const tile = canvas(112,88), c = tile.getContext('2d',{willReadFrequently:true})!;
  const w = makeSimWorld('warrior', 741);
  const failures: string[] = [];
  const worldObjects = {...WELL_DOODAD_VISUALS, ...FIELD_CURIO_DOODAD_VISUALS};
  function object(ctx: Brush, id: string, time: number) {
    const def = DOODAD_VISUALS[id], doodad = {kind:id,pos:origin,radius:23,rot:0};
    PAINTERS[def.painter]({ctx, theme:w.zone.theme, time, world:w},[doodad],def);
  }
  function sample(paint: (ctx: Brush) => void) {
    c.clearRect(0,0,tile.width,tile.height);
    c.save(); c.translate(tile.width/2,tile.height/2);
    try { paint(c); } finally { c.restore(); }
    return c.getImageData(0,0,tile.width,tile.height).data;
  }
  function hasInk(px: Uint8ClampedArray) {
    for (let i=3; i<px.length; i+=4) if (px[i]>16) return true;
    return false;
  }
  function checkSilhouettes(ids: readonly string[], paint: (ctx: Brush, id: string) => void) {
    const previous: { id: string; pixels: Uint8ClampedArray }[] = [];
    for (const id of ids) {
      const pixels = sample(ctx => paint(ctx, id));
      if (!hasInk(pixels)) failures.push(id + ' has no silhouette');
      for (const peer of previous) {
        let changed = 0;
        for (let i = 3; i < pixels.length; i += 4) {
          if ((pixels[i] > 48) !== (peer.pixels[i] > 48)) changed++;
        }
        if (changed < 20) failures.push(id + ' shares its silhouette with ' + peer.id);
      }
      previous.push({id, pixels});
    }
  }
  const skills = Object.values(SKILLS);
  for (const def of skills) {
    for (const [color,age] of [[def.color,.2],[silver,.65]] as const) {
      try {
        if (!hasInk(sample(ctx=>paintArt(ctx,def.id,color,age)))) failures.push(def.id+' at '+age);
      } catch (error) { failures.push(def.id+' at '+age+': '+String(error)); }
    }
  }
  for (const [id,def] of Object.entries(DOODAD_VISUALS)) {
    if (!PAINTERS[def.painter]) { failures.push(id+' missing '+def.painter); continue; }
    // Resting tracks, sockets and exhausted sigils can intentionally be empty.
    // A single seed exercises the painter, while generation probes check placement.
    try { sample(ctx=>object(ctx,id,.65)); }
    catch (error) { failures.push(id+' ('+def.painter+'): '+String(error)); }
  }
  const discoveries = Object.keys(worldObjects).sort();
  const fieldSheet = canvas(960, 56 + Math.ceil(discoveries.length / 5) * 88);
  const fieldBrush = fieldSheet.getContext('2d')!;
  fieldBrush.fillStyle = '#172126'; fieldBrush.fillRect(0, 0, fieldSheet.width, fieldSheet.height);
  fieldBrush.fillStyle = '#eee4ce'; fieldBrush.font = '20px Georgia';
  fieldBrush.fillText('Wells and field discoveries', 12, 29);
  fieldBrush.fillStyle = '#b4c9c8'; fieldBrush.font = '12px Segoe UI';
  fieldBrush.fillText(discoveries.length + ' registered states on the same background and clock', 12, 47);
  for (const [i,id] of discoveries.entries()) {
    const pixels = sample(ctx => object(ctx,id,.7));
    if (!hasInk(pixels)) failures.push('empty field state '+id);
    const x = (i % 5) * 192, y = 56 + Math.floor(i / 5) * 88;
    fieldBrush.fillStyle = '#293439'; fieldBrush.fillRect(x + 2,y,188,66);
    fieldBrush.drawImage(tile, 0,0,tile.width,tile.height, x+54,y,84,66);
    fieldBrush.fillStyle = '#dfdfd2'; fieldBrush.font = '12px Segoe UI';
    fieldBrush.fillText(id.replaceAll('_',' '),x+5,y+81,181);
  }
  const laws: DomainLawKind[]=['ricochet_cage','gravity_well','overdrive_floor','shared_ledger'];
  checkSilhouettes(laws,(ctx,kind)=>drawCrucibleRim(ctx,{kind:kind as DomainLawKind,pos:origin,radius:36,tier:0,color:silver},.6));
  for(const kind of laws) {
    const pixels=sample(ctx=>drawCrucibleRim(ctx,{kind,pos:origin,radius:36,tier:0,color:silver},.6));
    if(pixels[(44*112+56)*4+3]) failures.push(kind+' filled the center of its perimeter');
  }
  // A converted overdrive floor grants its benefit only in the tested sector.
  const wedge=sample(ctx=>drawCrucibleRim(ctx,{kind:'overdrive_floor',pos:origin,radius:33,
    tier:0,color:silver,shape:4,facing:0,arcRad:Math.PI/2},.6));
  if(wedge[((44*112)+24)*4+3] || !hasInk(wedge)) failures.push('converted forge painted beyond its sector');
  const conductors: ActiveGestaltBeam['mode'][]=['lattice','converge','detonate','replay'];
  checkSilhouettes(conductors,(ctx,mode)=>drawConductor(ctx,{a:{x:-45,y:0},b:{x:45,y:0},width:12,
    color:silver,tier:0,life:.6,maxLife:1,mode:mode as ActiveGestaltBeam['mode']}));
  checkSilhouettes(['solar','lunar'],(ctx,pole)=>drawTotality(ctx,{x:0,y:-23},12,pole as 'solar'|'lunar',.6));
  const links = Object.entries(MECHANIC_LINKS).filter(([, style]) => 'form' in style).map(([id]) => id);
  checkSilhouettes(links, (ctx, id) => drawMechanicLink(ctx, id as keyof typeof MECHANIC_LINKS,
    {x:-42,y:0}, {x:42,y:0}, silver, .52));
  checkSilhouettes(['frost_storm','titan_whiteout'], (ctx, id) => paintArt(ctx,id,silver,.49));
  checkSilhouettes(['hot','cool','solar','lunar','souls','ward','armed','sunder'], (ctx, sub) =>
    drawEliteAffixEffects(ctx,[{kind:'halo',sub,tier:0,x:0,y:0,radius:28,color:silver,progress:.75}],1.4));
  for (const sub of ['eclipseSolar','ring','gravitonPull']) {
    const px = sample(ctx=>drawEliteAffixEffects(ctx,[{kind:'ring',sub,tier:0,x:0,y:0,
      radius:38,innerRadius:22,color:silver,progress:.82}],1.4));
    if (!hasInk(px)) failures.push(sub+' missing rim');
    for (let y=-16;y<=16;y++) for (let x=-16;x<=16;x++) {
      if (x*x+y*y>16*16) continue;
      if (px[((44+y)*112+56+x)*4+3]) throw Error(sub+' painted its safe eye');
    }
  }
  function body(ctx: Brush, id: string, color: string) {
    const def = MONSTERS[id];
    paintLook(ctx, 18, LOOKS[def.look!], lookPalette(color, def.material));
  }
  const sovereigns = {...ULTIMATE_PASS5_FORMS, ...ULTIMATE_PASS7_FORMS};
  for (const def of Object.values(sovereigns)) {
    const look = def.look && LOOKS[def.look];
    if (!look) { failures.push(def.id + ' has no sovereign body'); continue; }
    for (const part of [...look.parts, ...(look.live ?? [])]) {
      if (!PART_PAINTERS[part.kind]) failures.push(def.id + ' missing part ' + part.kind);
    }
  }
  checkSilhouettes(Object.keys(sovereigns), (ctx,id) => body(ctx,id,silver));
  function changed(a: Uint8ClampedArray, b: Uint8ClampedArray) {
    let n=0;
    for (let i=0;i<a.length;i+=4) {
      if (Math.abs(a[i+3]-b[i+3])>8 || (a[i+3]>12 && b[i+3]>12
        && Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>16)) n++;
    }
    return n;
  }
  function checkStates(label: string, ids: string[]) {
    const frames=ids.map(id=>sample(ctx=>object(ctx,id,.7)));
    for(let i=0;i<frames.length;i++){
      if(!hasInk(frames[i])) failures.push(label+' blank '+ids[i]);
      for(let j=0;j<i;j++) if(changed(frames[i],frames[j])<12) failures.push(label+' identical '+ids[i]+' / '+ids[j]);
    }
  }
  for(const family of [FALLBACK_WELL_FAMILY,...WELL_FAMILIES]){
    checkStates(family.id,[2,1,0].map(n=>wellDoodadKindForCharges(family,n)));
  }
  checkStates('ritual plinth',['buried','ready','sanctified','cursed','spent'].map(s=>'ritual_plinth_'+s));
  checkStates('ritual braziers',['ritual_brazier_cold','ritual_brazier_lit']);
  const bowlFrames = (id:string) => [.23,.56].map(t=>sample(ctx=>object(ctx,id,t)));
  const [coldA,coldB]=bowlFrames('ritual_brazier_cold'),[litA,litB]=bowlFrames('ritual_brazier_lit');
  if(changed(coldA,coldB)!==0 || changed(litA,litB)<12)
    failures.push('the coal bed must move only after the brazier lights');
  const air=canvas(480,300), ac=air.getContext('2d',{willReadFrequently:true})!;
  const ambient=new Map(Object.values(TILESETS).flatMap(set=>(set.theme.ambientFx??[]).map(fx=>[fx.kind,fx] as const)));
  for(const [kind,fx] of ambient){
    let visibleMotion=false;
    for(const time of [1,68,145,195,232]){
      const frames=[time,time+4].map(t=>{
        ac.clearRect(0,0,air.width,air.height);
        // Measure the composite the eye sees. Haze and aurora are deliberately
        // translucent washes, while opaque art has its own silhouette check.
        ac.fillStyle='#263136'; ac.fillRect(0,0,air.width,air.height);
        ac.save();
        try {drawAmbientFx(ac,fx,air.width,air.height,t,400,300,{x:400,y:300,w:air.width,h:air.height,zoom:1,seed:741});}
        finally {ac.restore();}
        return ac.getImageData(0,0,air.width,air.height).data;
      });
      let shifted=0;
      for(let i=0;i<frames[0].length;i+=4){
        if(Math.abs(frames[0][i]-frames[1][i])+Math.abs(frames[0][i+1]-frames[1][i+1])
          +Math.abs(frames[0][i+2]-frames[1][i+2])>=3) shifted++;
      }
      if(shifted>=8){visibleMotion=true;break;}
    }
    if(!visibleMotion)failures.push(kind+' produced no measurable ambient motion');
  }
  const rushWorld=makeSimWorld('warrior',385), caster=rushWorld.createMonster('skeleton_warrior',40,'enemy');
  const player=rushWorld.player;
  caster.pos={x:player.pos.x-170,y:player.pos.y};rushWorld.actors.push(caster);
  rushWorld.promoteMonster(caster,'rare',1,{affixes:['bull_rush']});
  const cycle=ELITE_AFFIXES.bull_rush.cycle!;
  const phases = [0,.33,.66,.98];
  const rushFrames=phases.map((phase,i)=>{
    rushWorld.refreshEliteAffixes(i ? cycle.warning*(phase-phases[i-1]) : cycle.initialDelay!+.1);
    const row=rushWorld.eliteEffects.find(v=>v.sub==='rush');
    if(!row || Math.abs((row.progress??-1)-phase)>1e-5)throw Error('Missing native rush phase '+phase);
    return row;
  });
  function rush(ctx:Brush,i:number,scale:number){
    const row=rushFrames[i];ctx.save();ctx.scale(scale,scale);
    ctx.translate(-(row.x+row.bx!)/2,-row.y);
    drawEliteAffixEffects(ctx,[row],0);ctx.restore();
  }
  const laneFrames=rushFrames.map((_,i)=>sample(ctx=>rush(ctx,i,.32)));
  // Interior lane samples sit off the tracks. At a fixed world point
  // the fill must rise only when the clock's front actually passes that point.
  for(const [i,x] of [[1,31],[2,56],[3,80]]){
    const alpha=(n:number)=>laneFrames[n][((44+6)*tile.width+x)*4+3];
    if(alpha(i)-alpha(i-1)<24) failures.push('rush front missed phase '+i);
  }
  function burst(key:string, color:string) {
    return (ctx:Brush) => {
      const painter=effectVoiceOf(key);
      if (!painter) throw Error('Missing comparison art '+key);
      painter(ctx,{pos:origin,radius:34,color,life:.58,maxLife:1,facing:0},.58);
    };
  }
  const rows: [string, [string,(ctx: Brush)=>void][]][] = [
    ['Flight anatomy', ['ice_spear','elite_mirror_shard','magic_pack_ricochet_bolt','borrowed_visage'].map(id=>
      [SKILLS[id].name,ctx=>{ctx.scale(1.55,1.55);paintArt(ctx,id,SKILLS[id].color,.45); }])],
    ['One tint', ['frost_storm','titan_whiteout','trinity_frost_ring','ragnarok_refrain'].map(id=>
      [SKILLS[id].name,ctx=>paintArt(ctx,id,silver,.49)])],
    ['Connections', (['writPass','armatureSnapLink','telluricAttractLink','caparisonReinsLink','syzygyMeridianLink','cultivarFoliarLink','leydenSiphonLink'] as const).map((id,i)=>
      [['Passing writ','Armature string','Magnetic attraction','Mount reins','Syzygy meridian','Cultivar vine','Leyden siphon'][i],
        ctx=>drawMechanicLink(ctx,id,{x:-72,y:0},{x:72,y:0},MECHANIC_LINKS[id].color,.52)])],
    ['Elite telegraphs', ['eclipseSolar','eclipseLunar','gravitonPull','hoarfrost'].map((sub,i)=>
      [['Solar ring','Lunar impact','Gravity well','Hoarfrost'][i],ctx=>drawEliteAffixEffects(ctx,
        [{kind:'ring',sub,tier:0,x:0,y:0,radius:38,innerRadius:i===0?24:i===2?7:0,progress:.68,color:silver}],1.2)])],
    ['Field discoveries', ['ritual_plinth_ready','casket_strapped_2','well_thermal_full','well_stalagmite_full'].map((id,i)=>
      [['Ritual plinth','Bound casket','Thermal well','Stalagmite well'][i],ctx=>object(ctx,id,.7)])],
    ['Sovereign Arts', ['mausoleum_of_hungry_earth','broodmother_stinger_rain','sun_throne_broadside','earthshaker_sky_suplex'].map(id=>
      [SKILLS[id].name,ctx=>paintArt(ctx,id,SKILLS[id].color,.42)])],
    ['Sovereign forms', ['ult_ashen_seraph','ult_whiteflame_seraph','ult_mammoth_matriarch','ult_stormwing_destrier'].map(id=>
      [MONSTERS[id].name.replace(/^the /,''),ctx=>body(ctx,id,MONSTERS[id].color)])],
    ['Stampeding', rushFrames.map((row,i)=>[Math.round((row.progress??0)*100)+'% of wind-up',ctx=>rush(ctx,i,.68)])],
    ['Ritual altar', ['ritual_plinth_buried','ritual_plinth_ready','ritual_plinth_cursed','ritual_plinth_spent'].map((id,i)=>
      [['Buried','Uncovered','Cursed trial','Spent'][i],ctx=>object(ctx,id,.7)])],
    ['Volatile casks', VOLATILE_CASK_DEFS.map(def=>[def.name,burst('world:'+def.burstMoment,def.glowColor)])],
    ['Mechanic impacts at the same tint', [
      ['Optic Flare',burst('mechanic:opticFlare',silver)],
      ['Armature Slam',burst('mechanic:armatureSlam',silver)],
      ['Telluric Collapse',burst('mechanic:telluricCollapse',silver)],
      ['Caparison Trample',burst('mechanic:caparisonTrample',silver)],
      ['Syzygy Equinox',burst('mechanic:syzygyEquinox',silver)],
      ['Cultivar Bloom',burst('mechanic:cultivarBloom',silver)],
      ['Leyden Rebound',burst('mechanic:leydenReboundRelease',silver)],
    ]],
    ['Support counters at two of three', ['double_indictment','codicil_array','twin_strings','twin_terrellas','howdah_pulpit','runner_rhizome','auxiliary_jar_rack'].map(id=>{
      const def=SUPPORTS[id];
      return [def.name,ctx=>drawSupportCounter(ctx,{id,name:def.name,color:def.color,role:'companion',graft:false,
        serving:true,counter:def.presentation?.counter},{count:2,cap:3},{x:-53,y:-12,w:106,h:24},cosmeticHotbar())];
    })],
  ];
  const sheet=canvas(1040,52+rows.length*132), g=sheet.getContext('2d')!;
  g.fillStyle='#151c20';g.fillRect(0,0,sheet.width,sheet.height);
  g.fillStyle='#e9e1d2';g.font='bold 23px Georgia';g.fillText('Hollow Wake',24,34);
  g.fillStyle='#b9c4cd';g.font='15px "Segoe UI", Arial, sans-serif';g.fillText('Combat materials and field discoveries',195,33);
  rows.forEach(([label,samples],row)=>{
    const top=52+row*132;
    const pitch=Math.floor((sheet.width-24)/samples.length), width=pitch-12;
    g.fillStyle='#9baeb3';g.font='14px "Segoe UI", Arial, sans-serif';g.fillText(label,24,top+18);
    samples.forEach(([name,paint],col)=>{
      const x=24+col*pitch,y=top+25;
      g.fillStyle='#293239';g.fillRect(x,y,width,79);
      g.save();g.beginPath();g.rect(x,y,width,79);g.clip();g.translate(x+width/2,y+40);paint(g);g.restore();
      g.fillStyle='#e2e4dc';g.font='14px "Segoe UI", Arial, sans-serif';g.fillText(name,x,y+99);
    });
  });
  return { count:skills.length, objects:Object.keys(worldObjects).length, doodads:Object.keys(DOODAD_VISUALS).length,
    failures, samples:sheet.toDataURL('image/png'), fieldStates:fieldSheet.toDataURL('image/png') };
}
