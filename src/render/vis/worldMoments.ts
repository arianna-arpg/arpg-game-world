import { WORLD_MOMENTS, worldMoment, type WorldMoment, type WorldMomentProfile } from '../../data/worldMoments';
import { drawBuffMark } from './buffMantle';
import { registerEffectVoice, type EffectVoiceFlash } from './effectVoice';
import { drawSkillBurst, drawSkillMark } from './skillBurstVoice';
import { shade } from './color';
import { drawQuarryTrack } from './quarryTrack';
import { drawFrontArrival } from './frontArrival';
import { drawSwarmRise } from './swarmRise';
import { drawSummonArrival } from './summonArrival';
import { paintFront, paintRegalia } from './campaignFront';
import { paintCampaign } from './campaignStandard';
import { paintApparition } from './apparition';
import { paintQuickening } from './quickening';
import { paintWrit } from './writ';
import { paintHarborGate } from './harborGate';
import { paintQuay } from './quaySignals';
import { paintConvoy } from './convoy';
import { drawHuntSign } from './huntSigns';
import { paintRoadRaid } from './roadRaid';
import { paintOutbreak } from './outbreak';
import { paintRiftwork } from './riftwork';
import { paintThreshold } from './thresholdArt';
import { paintContract } from './contractArt';
import { paintFury } from './furyArt';
import { paintWarCall } from './warCalls';
import { paintWayfinding } from './wayfinding';
import { paintHuntBreak } from './huntBreak';
import { paintPortOfCall } from './portsOfCall';
import { paintFieldBarrier } from './fieldBarriers';
import { paintMuster } from './musterSigns';
import { paintAscent } from './ascent';
import { paintCalling } from './calling';
import { paintQuestField } from './questField';
import { paintOdysseyAtlas } from './odysseyAtlas';
import { paintOdysseySignal } from './odysseySignals';
import { paintVoyage } from './voyageSignals';
import { paintDepthSignal } from './depthSignals';
import { paintCrossing } from './crossing';
import { paintVeilgate } from './veilgate';
import { paintMonsterEntrance } from './monsterEntrances';
import { paintFieldFinish, paintOfferingTransfer } from './fieldFinish';
import { paintPuzzleFinish } from './puzzleFinish';
import { paintWaterQuench } from './waterQuench';
import { paintWildSign } from './wildSigns';
import { paintBossDefeat } from './bossDefeat';
import { paintChartDispatch } from './chartDispatch';
import { paintPassage } from './passage';
import { paintFieldStudy } from './fieldStudy';
import { paintFieldArrival } from './fieldArrivals';
import { paintEncounterOmen } from './encounterOmens';
import { paintCompany } from './company';
import { paintSoulReturn } from './soulReturn';
import { paintSaga } from './saga';
import { paintSutureHunt } from './sutureHunt';
import { paintBonework } from './bonework';
import { paintChamber } from './chamber';
import { paintWarFall } from './warFall';
import { paintSeethe } from './seethe';
import { paintNightCourt } from './nightCourt';
import { paintWake } from './deadwake';
import { paintDrove } from './drove';
import { paintSpirit } from './spiritSigns';
import { paintClaim } from './claimSigns';
import { paintFold } from './fold';
import { paintHoldfast } from './holdfast';
import { paintBorough } from './borough';
import { paintMarrow } from './marrow';
import { paintArenaMoment } from './arenaBindings';
import { drawRiftArt } from './riftArt';
import { drawSurfaceReaction } from './surfaceReaction';

const TAU = Math.PI * 2;

function drawWorldMoment(ctx: CanvasRenderingContext2D, f: EffectVoiceFlash, t: number, art: WorldMomentProfile): void {
  if (art.kind==='sanctumRegalia') { paintRegalia(ctx,f,1-t,art); return; }
  if (art.kind==='campaignFront') { paintFront(ctx,f,1-t,art); return; }
  if (art.kind==='campaignStandard') { paintCampaign(ctx,f,1-t,art); return; }
  if (art.kind === 'sovereign') { paintApparition(ctx,f,1-t,art); return; }
  if (art.kind === 'quickeningLand') { paintQuickening(ctx, f, 1-t, art); return; }
  if (art.kind === 'writ') { paintWrit(ctx, f, 1-t, art); return; }
  if (art.kind==='harborGate') { paintHarborGate(ctx,f,1-t,art); return; }
  if (art.kind==='quaySignal') { paintQuay(ctx,f,1-t,art); return; }
  if (art.kind==='wagonLoad'||art.kind==='roadCover') { paintConvoy(ctx,f,1-t,art); return; }
  if (art.kind==='huntSign') { drawHuntSign(ctx,f,1-t,art); return; }
  if (art.kind==='roadRaid') { paintRoadRaid(ctx,f,1-t,art); return; }
  if (art.kind==='outbreak') { paintOutbreak(ctx,f,1-t,art); return; }
  if (art.kind==='riftwork') { paintRiftwork(ctx,f,1-t,art); return; }
  if (art.kind === 'threshold') { paintThreshold(ctx,f,1-t,art); return; }
  if (art.kind === 'contract') { paintContract(ctx,f,1-t,art); return; }
  if (art.kind === 'fury') { paintFury(ctx,f,1-t,art.profile); return; }
  if (art.kind === 'warCall') { paintWarCall(ctx,f,1-t,art.beat); return; }
  if (art.kind === 'wayfinding') { paintWayfinding(ctx,f,1-t,art); return; }
  if (art.kind === 'huntBreak') { paintHuntBreak(ctx,f,1-t,art.track); return; }
  if (art.kind === 'portMark' || art.kind === 'ferryCall' || art.kind === 'closedQuay') {
    paintPortOfCall(ctx,f,1-t,art); return;
  }
  if (art.kind === 'fieldBarrier') { paintFieldBarrier(ctx,f,1-t,art); return; }
  if (art.kind === 'musterSign') { paintMuster(ctx,f,1-t,art); return; }
  if (art.kind === 'ascentReward') { paintAscent(ctx,f,1-t,art); return; }
  if (art.kind === 'calling') { paintCalling(ctx,f,1-t,art); return; }
  if (art.kind === 'questField') { paintQuestField(ctx,f,1-t,art); return; }
  if (art.kind === 'odysseyAtlas') { if (f.odysseyAtlas) paintOdysseyAtlas(ctx, f, 1-t, f.odysseyAtlas); return; }
  if (art.kind === 'odysseySignal') { paintOdysseySignal(ctx, f, 1-t, art); return; }
  if (art.kind==='voyage') { paintVoyage(ctx,f,1-t,art); return; }
  if (art.kind==='depthSignal') { paintDepthSignal(ctx,f,1-t,art.beat); return; }
  if (art.kind==='crossing') { paintCrossing(ctx,f,1-t,art.cue); return; }
  if (art.kind==='offeringTransfer') { paintOfferingTransfer(ctx,f,1-t); return; }
  if (art.kind==='monsterEntry' || art.kind==='underground') { paintMonsterEntrance(ctx,f,1-t,art); return; }
  if (art.kind==='veilgate') { paintVeilgate(ctx,f,1-t,art); return; }
  if (art.kind==='fieldFinish') { paintFieldFinish(ctx,f,1-t,art.form); return; }
  if (art.kind==='puzzleFinish') { paintPuzzleFinish(ctx,f,art.form); return; }
  if (art.kind==='waterQuench') { paintWaterQuench(ctx,f,1-t,art); return; }
  if (art.kind==='wildSign') { paintWildSign(ctx,f,1-t,art.form); return; }
  if (art.kind==='bossDefeat') { paintBossDefeat(ctx,f,1-t,art.form); return; }
  if (art.kind==='chartDispatch') { paintChartDispatch(ctx,f,1-t,art.form); return; }
  if (art.kind==='passage') { paintPassage(ctx,f,1-t,art.form); return; }
  if (art.kind==='fieldStudy') { paintFieldStudy(ctx,f,1-t,art.form); return; }
  if (art.kind==='fieldArrival') { paintFieldArrival(ctx,f,1-t,art); return; }
  if (art.kind==='encounterOmen') { paintEncounterOmen(ctx,f,1-t,art); return; }
  if (art.kind==='fieldCompany') { paintCompany(ctx,f,1-t,art); return; }
  if (art.kind==='soulReturn') { paintSoulReturn(ctx,f,1-t,art); return; }
  if (art.kind==='sagaMask' || art.kind==='grudgePennant' || art.kind==='sagaDeed') { paintSaga(ctx,f,1-t,art); return; }
  if (art.kind==='sutureHunt') { paintSutureHunt(ctx,f,1-t,art); return; }
  if (art.kind==='bonework') { paintBonework(ctx,f,1-t,art); return; }
  if (art.kind==='chamber') { paintChamber(ctx,f,1-t,art); return; }
  if (art.kind==='warFall') { paintWarFall(ctx,f,1-t,art); return; }
  if (art.kind==='seethe') { paintSeethe(ctx,f,1-t,art.beat); return; }
  if (art.kind==='nightCourt') { paintNightCourt(ctx,f,1-t,art.beat); return; }
  if (art.kind==='wakeColumn'||art.kind==='wakeCommand'||art.kind==='wakeHall') { paintWake(ctx,f,1-t,art); return; }
  if (art.kind === 'stockyard') { paintDrove(ctx,f,1-t,art); return; }
  if (art.kind === 'fenLamp' || art.kind === 'haunt') { paintSpirit(ctx,f,1-t,art); return; }
  if (art.kind === 'territory') { paintClaim(ctx, f, 1-t, art); return; }
  if (art.kind === 'fold') { paintFold(ctx,f,1-t,art.motion); return; }
  if (art.kind === 'holdfast') { paintHoldfast(ctx, f, 1-t, art.stage); return; }
  if (art.kind === 'borough') { paintBorough(ctx, f, 1 - t, art.motion); return; }
  if (art.kind === 'marrow') { paintMarrow(ctx, f, 1 - t, art); return; }
  if (art.kind === 'binding' || art.kind === 'grandstand') { paintArenaMoment(ctx, f, 1-t, art); return; }
  if (art.kind === 'court' || art.kind === 'rift') { drawRiftArt(ctx, f, 1-t, art); return; }
  if (art.kind === 'frontArrival') { drawFrontArrival(ctx,f,1-t,art.motif); return; }
  if (art.kind === 'swarmRise') { drawSwarmRise(ctx, f, 1-t, art.motif); return; }
  if (art.kind === 'area') { drawSkillBurst(ctx, f, t, art.burst); return; }
  const age = 1 - t;
  const seed = (((Math.floor(f.pos.x) * 13 + Math.floor(f.pos.y) * 7) % 31) + 31) % 31;
  const r = f.radius;
  ctx.save();
  ctx.translate(f.pos.x, f.pos.y);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // The seed fixes the dust and ticks to the event for its whole life.
  if(art.kind==='brimstone'){
    const falling=art.stage==='fall';
    ctx.scale(r,r);
    if(falling){
      // The shadow stays on the landing site; only the growing head and its tail descend.
      ctx.fillStyle='rgba(57,36,36,.46)';ctx.beginPath();ctx.ellipse(0,0,.08+.17*age,.04+.075*age,0,0,TAU);ctx.fill();
      ctx.translate(-.34*t,-.91*t);ctx.scale(.15+.11*age,.15+.11*age);
      ctx.fillStyle='rgba(231,152,74,.77)';ctx.beginPath();ctx.moveTo(-.63,.13);
      ctx.quadraticCurveTo(-1.12,-1.2,-1.06,-2.65);ctx.quadraticCurveTo(-.46,-1.55,.38,-.53);ctx.lineTo(.54,.16);ctx.fill();
      ctx.rotate(.28*age);ctx.fillStyle='#715449';ctx.strokeStyle='#462f34';ctx.lineWidth=.09;
      ctx.beginPath();ctx.moveTo(-.73,-.18);ctx.lineTo(-.29,-.68);ctx.lineTo(.44,-.49);ctx.lineTo(.76,.05);
      ctx.lineTo(.27,.65);ctx.lineTo(-.46,.50);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle='#ffe0a0';ctx.lineWidth=.14;ctx.beginPath();ctx.moveTo(-.47,-.34);ctx.lineTo(-.13,-.08);ctx.lineTo(.14,-.18);ctx.lineTo(.45,.22);ctx.stroke();
    }else{
      ctx.globalAlpha*=t;ctx.rotate(seed*.17);
      for(let i=0;i<7;i++){
        ctx.save();ctx.rotate(i*TAU/7);ctx.translate(.13+age*(.55+.17*Math.sin(i*3.1)),0);
        ctx.rotate(i*.8+age);ctx.fillStyle=i%2?'#ab754e':'#efd08a';ctx.strokeStyle='#705349';ctx.lineWidth=.016;
        ctx.beginPath();ctx.moveTo(-.12,-.04);ctx.lineTo(.03,-.09);ctx.lineTo(.16,.01);ctx.lineTo(-.025,.085);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
      }
      ctx.fillStyle='rgba(255,210,140,.72)';ctx.beginPath();ctx.ellipse(0,0,.30*t,.19*t,0,0,TAU);ctx.fill();
    }
  }else if(art.kind==='repulse'){
    const spread=1-(1-age)**2;
    ctx.globalAlpha*=Math.min(1,age/.08,t/.42);
    for(let i=0;i<art.hands;i++){
      ctx.save();ctx.rotate(i*TAU/art.hands+.18);ctx.translate(r*(.18+.80*spread),0);
      const scale=r*(.0021+.0012*spread);ctx.scale(scale,scale);
      ctx.beginPath();ctx.moveTo(-15,-7);ctx.bezierCurveTo(-25,-5,-25,2,-34,-1);ctx.strokeStyle='#8b648b';ctx.lineWidth=2.5;ctx.stroke();
      // Outward-facing palms ride the impulse and fade at its actual reach.
      ctx.beginPath();ctx.moveTo(-17,-10);ctx.quadraticCurveTo(-10,-16,-2,-14);
      ctx.lineTo(9,-21);ctx.lineTo(12,-19);ctx.lineTo(5,-11);ctx.lineTo(18,-16);ctx.lineTo(20,-13);ctx.lineTo(7,-6);
      ctx.lineTo(23,-8);ctx.lineTo(24,-4);ctx.lineTo(9,0);ctx.lineTo(20,1);ctx.lineTo(19,5);ctx.lineTo(5,7);
      ctx.quadraticCurveTo(-3,17,-12,12);ctx.lineTo(-18,7);ctx.closePath();ctx.fillStyle='#bf8aa8';ctx.fill();
      ctx.strokeStyle='#674a6a';ctx.lineWidth=2.5;ctx.stroke();ctx.beginPath();ctx.moveTo(-12,-5);ctx.quadraticCurveTo(-3,-3,2,4);ctx.strokeStyle='#ebc1be';ctx.stroke();ctx.restore();
    }
  } else if (art.kind === 'quarryTrack') {
    ctx.rotate(f.facing ?? 0);
    drawQuarryTrack(ctx, art.shape, r, age);
  } else if (art.kind === 'arrival') {
    // Body-mounted arrivals turn with their owner. Ground marks retain their seeded orientation.
    if(f.facing!==undefined)ctx.rotate(f.facing);
    drawSummonArrival(ctx,art.motif,r,f.facing===undefined?seed:0,age,art.entryOpacity);
  } else if (art.kind === 'surface') {
    drawSurfaceReaction(ctx,art,r,seed,f.color,age);
  } else if (art.kind === 'surf') {
    const margin = r * (1 - (f.edgeFrac ?? 1));
    const front = r - margin * Math.sin(age*Math.PI/2);
    const count = Math.max(5,Math.round(TAU*r/art.spacing));
    ctx.globalAlpha *= Math.min(1,t*3);
    for(let i=0;i<count;i++){
      const a=TAU*(i+.2*Math.sin(i*3+seed))/count;
      ctx.save();ctx.rotate(a);ctx.translate(front-2,0);
      const half=Math.min(22,TAU*r/count*.34);
      ctx.beginPath();ctx.moveTo(1,-half);ctx.bezierCurveTo(-6,-half*.38,2,half*.34,-3,half);
      ctx.strokeStyle='#4fa7b0';ctx.lineWidth=5;ctx.stroke();
      ctx.strokeStyle=f.color;ctx.lineWidth=2;ctx.stroke();
      ctx.beginPath();ctx.ellipse(3+age*4,half*.28,1.5,3,.2,0,TAU);ctx.fillStyle='#d6f0e1';ctx.fill();
      ctx.restore();
    }
  } else if (art.kind === 'tread') {
    drawTread(ctx,art.material,r,seed,f.facing ?? 0,f.color,age);
  } else if (art.kind === 'rim') {
    const width = Math.min(2.5, Math.max(1, r * .022));
    const inner = r * Math.max(0, Math.min(1, f.edgeFrac ?? .74));
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
    ctx.moveTo(inner, 0); ctx.arc(0, 0, inner, 0, TAU, true); ctx.clip('evenodd');
    ctx.globalAlpha *= .75 + .25 * age;
    ctx.lineWidth = width;
    ctx.strokeStyle = f.color;
    ctx.beginPath(); ctx.arc(0, 0, Math.max(0, r - width / 2), 0, TAU); ctx.stroke();
    // Keep the centre of a warning clear, including the scatter storm's explicit safe centre.
    const size = Math.min(9, (r - inner) / 2, r * .12);
    ctx.fillStyle = shade(f.color, .22);
    for (let i = 0; i < 6; i++) {
      const angle = TAU * i / 6 + seed * .09;
      const at = Math.max(0, r - size - width);
      ctx.save(); ctx.translate(Math.cos(angle) * at, Math.sin(angle) * at); ctx.rotate(angle); ctx.scale(1, 2.4);
      drawSkillMark(ctx, art.material, size, age); ctx.restore();
    }
  } else if (art.kind === 'trail') {
    // The sender bakes the struck point into radius and facing at contact.
    ctx.rotate(f.facing ?? 0);
    const bend = Math.min(12, r * .14) * (seed % 2 ? -1 : 1);
    ctx.globalAlpha *= Math.min(1, t * 3);
    ctx.strokeStyle = f.color; ctx.lineWidth = Math.min(3, 1 + r * .02);
    ctx.beginPath(); ctx.moveTo(0,0); ctx.quadraticCurveTo(r * .5, bend * 2, r, 0); ctx.stroke();
    ctx.fillStyle = shade(f.color,.25);
    for (let i = 0; i < 4; i++) {
      const u = ((art.motion === 'in' ? t : age) + i / 4) % 1;
      ctx.save(); ctx.translate(r * u, 4 * bend * u * (1-u));
      if (art.motion === 'in') ctx.rotate(Math.PI);
      drawSkillMark(ctx, art.material, Math.min(5, 1 + r * .045), age); ctx.restore();
    }
  } else {
    // Source signs and contact debris should never imply an area of damage.
    const sign = art.kind === 'sign';
    const extent = Math.min(r, sign ? 36 : 18);
    const count = sign ? 4 : 3;
    const progress = art.motion === 'in' ? t : art.motion === 'out' ? age : .65;
    const reach = extent * ((sign ? .42 : .17) + progress * .46);
    const size = Math.max(.8, Math.min(extent * (sign ? .13 : .22), 5));
    ctx.globalAlpha *= Math.min(1, t * 3);
    ctx.fillStyle = f.color; ctx.strokeStyle = shade(f.color, .4); ctx.lineWidth = 1.4;
    for (let i = 0; i < count; i++) {
      const angle = TAU * i / count + seed * .12 + (art.motion === 'orbit' ? age : 0);
      ctx.save(); ctx.translate(Math.cos(angle) * reach, Math.sin(angle) * reach);
      ctx.rotate(angle + (art.motion === 'in' ? Math.PI : 0));
      drawSkillMark(ctx, art.material, size, age); ctx.restore();
    }
    if (sign) {
      const size = Math.min(27, r * 1.25) * (.86 + .14 * t);
      drawBuffMark(ctx, { subject:art.subject, pose:'native', color:f.color }, 0, -extent * (.15 + age * .22), size);
    }
  }
  ctx.restore();
}

/** Contact stays under the tread. Material escapes sideways past the walker's boot. */
function drawTread(ctx: CanvasRenderingContext2D, material: 'mud'|'shell'|'amber', r: number,
  seed: number, facing: number, tint: string, age: number): void {
  const spread = 1 - (1-age)*(1-age);
  ctx.rotate(facing);
  ctx.globalAlpha *= Math.min(1, (1-age)*4);
  ctx.lineWidth = 1;
  if (material === 'amber') {
    // A narrow resin drag and two strings of glistening beads along the grain of the step.
    ctx.fillStyle = '#8e5725';
    ctx.beginPath();ctx.moveTo(-r*.86,0);ctx.quadraticCurveTo(-r*.58,-r*.06,-r*.30,-r*.14);
    ctx.quadraticCurveTo(-r*.08,-r*.22,r*.05,-r*.07);ctx.lineTo(r*.50,-r*.04);
    ctx.quadraticCurveTo(r*.20,r*.16,-r*.15,r*.10);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#dc963f';ctx.lineWidth=1.65;
    ctx.beginPath();ctx.moveTo(-r*.52,0);ctx.quadraticCurveTo(-r*.12,-r*.13,r*.26,-r*.04);ctx.stroke();
    for (let i=0;i<5;i++) {
      const side=i%2?1:-1, x=r*((i>>1)*.43-.57+side*.11);
      const y=side*r*(.48+.32*spread+.10*Math.cos(i+seed));
      ctx.fillStyle=i%3?'#d59139':'#965d2b';
      ctx.beginPath();ctx.ellipse(x,y,r*(.10+.02*i),r*(.063+.006*i),-side*.42,0,TAU);ctx.fill();
      ctx.fillStyle='#ffe3a0';ctx.fillRect(x-r*.055,y-r*.05,r*.075,1);
    }
  } else if (material === 'shell') {
    // Three stiff, hinged carapace plates with a bright fracture, around the point of contact.
    for (let i=0;i<3;i++) {
      ctx.save();ctx.rotate(seed*.14+i*TAU/3);
      ctx.translate(r*(.52+spread*.27),0);ctx.rotate(.35+spread*.66);
      ctx.fillStyle=tint;ctx.strokeStyle='#503720';
      ctx.beginPath();ctx.moveTo(-r*.26,-r*.16);ctx.quadraticCurveTo(r*.04,-r*.33,r*.28,-r*.12);
      ctx.quadraticCurveTo(r*.13,-r*.09,r*.31,r*.17);ctx.lineTo(r*.045,r*.12);
      ctx.lineTo(-r*.04,r*.035);ctx.lineTo(-r*.12,r*.07);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle='#ffe3a4';ctx.beginPath();ctx.moveTo(-r*.19,-r*.14);ctx.quadraticCurveTo(0,-r*.24,r*.15,-r*.15);ctx.stroke();
      ctx.strokeStyle='#735a35';ctx.beginPath();ctx.moveTo(-r*.11,-r*.10);ctx.quadraticCurveTo(-r*.04,-r*.13,r*.08,-r*.07);ctx.stroke();
      ctx.restore();
    }
  } else {
    // A low, wet fan of silt. The lobes flatten as the airborne beads land.
    ctx.rotate(seed*.15);
    ctx.scale(.8+.18*spread,.78);
    ctx.fillStyle='#76623d';ctx.strokeStyle='#4e4230';
    ctx.beginPath();ctx.moveTo(-r*.91,-r*.22);
    ctx.bezierCurveTo(-r*.38,-r*.14,-r*.48,-r*.72,-r*.21,-r*.51);
    ctx.bezierCurveTo(r*.05,-r*.30,r*.34,-r*.87,r*.47,-r*.65);
    ctx.bezierCurveTo(r*.36,-r*.23,r*.56,-r*.01,r*.80,r*.07);
    ctx.bezierCurveTo(r*.93,r*.40,r*.32,r*.16,r*.26,r*.38);
    ctx.bezierCurveTo(r*.08,r*.78,-r*.07,r*.31,-r*.42,r*.43);
    ctx.bezierCurveTo(-r*.76,r*.51,-r*.34,r*.10,-r*.91,-r*.22);ctx.fill();ctx.stroke();
    ctx.strokeStyle='#b5a078';
    ctx.beginPath();ctx.moveTo(-r*.49,-r*.14);ctx.quadraticCurveTo(-r*.22,-r*.10,-r*.18,-r*.32);ctx.stroke();
    for(let i=0;i<5;i++){
      const a=.53+i*1.30+.36*Math.sin(i*7+seed), reach=r*(.62+spread*(.18+.14*Math.sin(i*3+seed)));
      const x=Math.cos(a)*reach, y=Math.sin(a)*reach-Math.sin(age*Math.PI)*r*.19;
      const size=r*(i%3===0?.12:.075);
      ctx.fillStyle=i%2?shade(tint,-.18):'#94734b';
      ctx.beginPath();ctx.ellipse(x,y,size*(1.2+.55*age),size*(1-.45*age),a,0,TAU);ctx.fill();
      ctx.fillStyle='#d3bb84';ctx.fillRect(x-size*.37,y-size*.4,size*.65,1);
    }
  }
}

for (const id of Object.keys(WORLD_MOMENTS) as WorldMoment[]) {
  registerEffectVoice(worldMoment(id), (ctx, flash, remaining) => drawWorldMoment(ctx, flash, remaining, WORLD_MOMENTS[id]));
}
