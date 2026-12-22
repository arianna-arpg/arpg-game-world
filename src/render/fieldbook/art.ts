import {paintLivingKit} from './retainedMotion';
import {atlas,ink,type Brush,type Ctx,type Plate} from './portraitInk';
import {RADIANS_PER_BEAT,RADIANS_PER_STEP} from './livingMotion';
import './riftPaint';
import './grovePaint';
import './fleshPaint';
import './nightPaint';
import './courtPaint';
import {next} from './pageForty';
import './wildPaint';
import './foundryPaint';
import './colonyPaint';
import './bloomPaint';
import './marshPaint';
import './winterPaint';
import {expedition} from './expedition';
import './fenlandArt';
import './stoneArt';
import './shellArt';
import './burdenArt';
import './ancientArt';
import './choirArt';
import './skyArt';
import './starlightArt';
import {passTwelve} from './passTwelve';
import {passEleven} from './passEleven';
import {passTen} from './passTen';
import {fauna} from './passNine';
import {voyage} from './passEight';
import {caravan} from './passSeven';
import './clanStudies';
import './gnasherStudies';
import './huntStudies';
import './bladeCourt';
import './courtEmbers';
import './provisions';
import './eightCallings';
import './rootCanopy';
import './arenaStudies';
import {passThirteen} from './passThirteen';
import './mountainCourt';
import './wayward';
import './risenHost';
import './smallSpirits';
import './evensong';
import './burialGround';
import './tornVeil';
import {passFourteen} from './passFourteen';
import './pactFire';
import './graftHall';
import './sinkhole';
import './pelagic';
import './drownedCourt';
import './pitwild';
import './roadMagic';
import './ossuaryMarch';
import './deadwake';
import './convergence';
import {passFifteen} from './passFifteen';
import './steppeHerd';
import './firstHost';
import './tollRoad';
import './cadence';
import './banditCamp';
import './riftClock';
import './heartbloom';
import './summoningSites';
import './vileClutch';
import './siegeHost';
import './goblinVanguard';
import {passSixteen} from './passSixteen';
import './raidingPack';
import './meadowFur';
import './midnightRoad';
import './gossamer';
import './pilgrimage';
import './elementalBodies';
import './mirrorCliffs';
import './wildCourt';
import './reedpack';
import './masquePlayers';
import './vacantStreets';
import './practiceYard';
import {passSeventeen} from './passSeventeen';
import './crystalScore';
import './bloodRite';
import './townTrades';
import './commonRoom';
import './quayStreet';
import './groveMarkers';
import './stoneMarkers';
import './outpostRoad';
import './marrowSeams';
import './marrowFeeders';
import './caldera';
import './understory';
import {passEighteen} from './passEighteen';
import './jungleRuins';
import './wrackshore';
import './singingGlass';
import './kindledPair';
import './fiveGolems';
import './pactLights';
import './pitImps';
import './riftCourt';
import './hellHost';
import './breachEyes';
import './breachWinds';
import './theVessels';
import './crusadeLine';
import {packAndTribes} from './packAndTribes';
import {finishing,selectedOpening} from './frontierFinish';

import {passTwentyOne} from './passTwentyOne';
import './tidalHands';
import './sewerFur';
import './cryptBrood';
import './vaultBrood';
import './ratBurrows';
import './warrenCourt';
import './silverGlass';
import './tallowHouse';
import './duskGuild';
import './emptyPlate';
import './strayHerd';
import './farmYard';
import './freeHolding';
import './dockside';
import './meteorFall';
import './coalBrood';
import './blackPlumes';
import './brassWatch';
import {passTwenty} from './passTwenty';
import './visceral';
import './caulHunters';
import './caulBrood';
import './bloodRoost';
import './marshBirds';
import './strayLights';
import './barrowSpirits';
import './farShore';
import './bloodCourt';
import './wickRoad';
import './gloamFolk';
import './pumpkinPatch';
import './manorFolk';
import {passNineteen} from './passNineteen';
import './tideAndBlood';
import './sunCommand';
import './deepMasks';
import './twinDominions';
import './timeEater';
import './marshAnatomy';
import './capsAndGills';
import './caveNursery';
import './oldGrowth';
import './hornTribes';
import './alpineFauna';
import './crawlingGall';
import './sutures';
import './parasites';
import './odysseyStudies';
import './hearthStudies';
import './fatherStudies';
import './ossuaryWake';
import './apparitionStudies';
import './metamorphStudies';
import './ascensionStudies';
import './reinsStudies';
import './terraceStudies';
import './basinStudies';
import './uplandStudies';
import './veldStudies';
import './herdStudies';
import './wyrmStudies';
import './lairStudies';
import './shoalStudies';
import './dripstoneStudies';
import './drylandStudies';
import './snowfieldStudies';
import './sovereignStudies';
import './processionStudies';
import './plagueStudies';
import './twilightStudies';
import './omensStudies';
import './repairsStudies';
import './frontierStudies';
import './orchardStudies';
import './relicStudies';
import './infernalStudies';
import './burialStudies';
import './coilStudies';
import './hiveStudies';
import './desertStudies';

const restoredRadii:Record<string,number>={"broken_ewe":15,"wool_sheep":11,"plow_ox":19,"crofter":18,"village_warden":18,"croft_warden":18,"starfall_prism":19,"dooryard_hen":9,"troll_bridgewarden":36,"ossein_lancer":16,"reliquary_casket":15,"maze_bull":48};
import {baked} from '../vis/sprites';
import {VIS_CFG} from '../vis/visConfig';
import {LOOKS} from '../../data/looks';
import {PART_PAINTERS, lookPalette, paintGlyph, paintLook} from '../vis/parts';
import type {PortraitSubject} from '../vis/portrait';
import {kits, glyphs} from './retained';

function paintKit(c:Ctx,id:string,r:number,t:number) {
  const kit=kits[id], palette=lookPalette(kit.color,kit.material);
  for (const original of kit.parts) {
    const joint=original.action;
    let p=original;
    if (joint) {
      const a=t<0 ? -t*joint.windTurn : t*joint.strikeTurn;
      const dx=(original.x??0)-joint.pivotX,dy=(original.y??0)-joint.pivotY;
      p={...original,rot:(original.rot??0)+a,
        x:joint.pivotX+Math.cos(a)*dx-Math.sin(a)*dy+t*(joint.reach??0),
        y:joint.pivotY+Math.sin(a)*dx+Math.cos(a)*dy};
    }
    if(glyphs[p.kind])paintGlyph(c,r,p,palette,glyphs[p.kind]);
    else PART_PAINTERS[p.kind](c,r,p,palette);
  }
}

export function sketch(c:Ctx,id:string,t:number,subset='figure'){
  paintKit(c,id+'_'+subset,100,t);
}

// Some later paintings incorporate an earlier body under their own equipment.
export function render(c:Ctx,id:string,edition:'draft'|'fifth'|'sixth'|'seventh',r:number,t:number,angle:number){
  const source=(edition==='seventh' && caravan.get(id)) ||
    ((edition==='seventh'||edition==='sixth') && expedition.get(id)) ||
    next.get(id) || atlas.get(id);
  c.save();
  c.rotate(angle);
  if(source){
    c.scale(r/100,r/100);
    source.paint(ink(c,t));
  }else paintKit(c,id,r,t);
  c.restore();
}

type Design=Plate & {
  kit?:boolean;
  section?:(brush:Brush,index:number,end:boolean)=>void;
  continuous?:boolean;
  reverseIndex?:boolean;
};
const plates=new Map<string,Design>();
function include(collection:ReadonlyMap<string,Design>){
  for(const [id,design] of collection)plates.set(id,design);
}
include(atlas);
for(const [id,p] of next)plates.set(id,{...p,section:p.segment,reverseIndex:true});
function retain(id:string){
  plates.set(id,{kit:true,radius:restoredRadii[id],family:'Retained',frame:id,mark:'',
    paint:d=>paintKit(d.c,id,100,d.t)});
}
for(const id of Object.keys(restoredRadii))if(!plates.has(id))retain(id);
for(const batch of [expedition,caravan,voyage,fauna,passTen,passEleven])include(batch);
retain('maze_bull');
const opening=new Map(plates);
for(const batch of [passTwelve,passThirteen,passFourteen,passFifteen,passSixteen,
  passSeventeen,passEighteen,passNineteen,passTwenty,passTwentyOne,finishing])include(batch);
// The final selection keeps the candle court (including the single-wick
// Wickling), pasture and other approved originals. Pack and tribe fixes win last.
for(const id of selectedOpening)plates.set(id,opening.get(id)!);
include(packAndTribes);

export function fieldDesign(id?:string){return id ? plates.get(id) : undefined}

function paintBody(c:Ctx,id:string,design:Design,r:number,t:number,portrait?:PortraitSubject,beat?:number,step?:number){
  c.save();
  if(design.kit){
    // These use native pixel-weight strokes, so draw at the destination radius.
    const idle=beat===undefined?undefined:beat*RADIANS_PER_BEAT;
    const walk=step===undefined?undefined:step*RADIANS_PER_STEP;
    if(!paintLivingKit(c,id,r,idle,walk))paintKit(c,id,r,t);
    c.restore();
    return;
  }
  if(id==='bat_roost'){
    // Keep the painted, still nest exactly at rest. In flight its eyes lift
    // out of the twigs before the pair of bats take over the silhouette.
    const palette=lookPalette('#584a5a');
    if(t===0){
      const h=Math.ceil(r*VIS_CFG.sprite.padFactor);
      const nest=baked('roost|'+r,h*2,h*2,g=>paintLook(g,r,LOOKS.bat_roost,palette));
      c.drawImage(nest,-h,-h);
    }else{
      const parts=LOOKS.bat_roost.parts.map(p=>p.kind==='eyeCluster'
        ? {...p,rot:.13*t,y:.05*t,scale:1+.18*t} : p);
      paintLook(c,r,{parts},palette);
    }
  }
  c.scale(r/100,r/100);
  const sockets=portrait?.parts?.map(p=>({monster:p.sub.id!,dx:p.dx,dy:p.dy,rot:p.rot,scale:p.sub.radius/portrait.radius}));
  const phase=beat===undefined?undefined:beat*RADIANS_PER_BEAT;
  const stride=step===undefined?undefined:step*RADIANS_PER_STEP;
  const pose=stride!==undefined?Math.sin(stride):phase===undefined?t:.68*Math.sin(phase);
  const brush=ink(c,pose,'art',sockets,!portrait,phase,stride);
  // These two carriers put their appendages below the body. Other carriers
  // choose the layer inside their painting. In play each mount is a real actor.
  if(portrait&&passNineteen.get(id)===design){
    for(const p of brush.sockets){
      const part=plates.get(p.monster);
      if(!part)continue;
      const k=part.radius/design.radius;
      brush.at(100*p.dx,100*p.dy,p.rot??0,()=>part.paint(brush),k,p.dy<0?-k:k);
    }
  }
  design.paint(brush);
  c.restore();
}

function section(c:Ctx,design:Design,r:number,t:number,i:number,count:number,end:boolean,beat?:number,step?:number){
  c.save();
  c.scale(r/100,r/100);
  const phase=beat===undefined?undefined:beat*RADIANS_PER_BEAT;
  const stride=step===undefined?undefined:step*RADIANS_PER_STEP;
  design.section!(ink(c,t,'art',[],false,phase,stride),design.reverseIndex?count-i:i,end);
  c.restore();
}

/** Static tiles, animated panes and the website database use the same vector originals.
 * The fitted portrait owns its trail and mounts. In play those have independent positions. */
export function paintFieldPortrait(c:Ctx,s:PortraitSubject,r:number,facing:number,t:number,beat?:number){
  const id=s.id!,design=plates.get(id)!;
  if(s.worm&&design.section){
    const count=Math.min(s.worm.length,s.tune?.trail??4);
    let i=count;
    const sway=beat===undefined?t:.68*Math.sin(beat*RADIANS_PER_BEAT);
    spine(c,s,r,facing,sway,false,(type,size)=>{
      section(c,design,size,sway,i--,count,type==='tail'&&(!design.continuous||count===s.worm!.length),beat);
    });
  }
  c.save();
  c.rotate(facing);
  paintBody(c,id,design,r,t,s,beat);
  c.restore();
}

export interface FieldFrame {
  id:string;
  pose:number;
  beat?:number;
  step?:number;
  segment?:number;
  count?:number;
  mirror?:boolean;
  tint?:string;
  strength?:number;
  /** Compact bitmask of severed CombatAnatomyRig lobe indices (`drawn == tested` amputation). */
  severedMask?:number;
}

/** Discrete poses keep the shared game sprite cache bounded. Zero is
 * precisely the selected resting pose. Windup and release use the extremes. */
export function framePose(time:number,seed:number,action?:{prepare?:number;strike?:number},
  stride?:{phase:number;weight:number},idle?:number):number{
  let motion=action ? (action.strike??0)-(action.prepare??0) : idle ?? .68*Math.sin(time*3.4+seed*1.53);
  if(stride && !action) motion+=(Math.sin(stride.phase)-motion)*stride.weight;
  return Math.round(Math.min(1,Math.max(-1,motion))*4)/4;
}

export function paintFieldFrame(c:Ctx,frame:FieldFrame,r:number){
  const design=plates.get(frame.id)!;
  c.save();
  if(frame.mirror)c.scale(1,-1);
  if(frame.segment!==undefined){
    section(c,design,r,frame.pose,frame.segment+1,frame.count!,frame.segment===frame.count!-1,frame.beat,frame.step);
  }else paintBody(c,frame.id,design,r,frame.pose,undefined,frame.beat,frame.step);
  if(frame.tint && frame.strength){
    c.globalCompositeOperation='source-atop';
    c.globalAlpha=frame.strength;
    c.fillStyle=frame.tint;
    c.fillRect(-c.canvas.width,-c.canvas.height,2*c.canvas.width,2*c.canvas.height);
  }
  c.restore();
}

function spine(ctx:Ctx,d:PortraitSubject,r:number,angle:number,pose:number,full:boolean,paint:(k:string,s:number)=>void){
  const w=d.worm!;
  const count=full?w.length:Math.min(w.length,d.tune?.trail??4),taper=w.taper??.88;
  const spacing=(w.spacing??d.radius*1.1)/d.radius,ant=d.id==='ant_trail';
  let x=0,y=0,last=r;
  const nodes=[];
  for(let i=1;i<=count;i++){
    const turn=.22*Math.sin(i*.74+pose*.84),s=r*Math.pow(taper,i);
    const step=ant?r*spacing:Math.min((s+last)*.51,Math.max(.53,spacing)*r);
    x-=step*Math.cos(turn);y-=step*Math.sin(turn);
    nodes.push({x,y,s,turn});last=s;
  }
  ctx.save();ctx.rotate(angle);
  for(const [j,p] of nodes.reverse().entries()){
    ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.turn);
    ctx.globalAlpha=w.hittable?1:.76+.24*j/count;
    paint(j===0?'tail':j%3===0?'ridge':'scale',p.s);ctx.restore();
  }
  ctx.restore();
}
