import assert from 'node:assert/strict';
import { makeSimWorld } from '../src/sim/arena';
import { makeSettings, serializeSettings, deserializeSettings, resolveBindTokens } from '../src/meta/settings';
import { SKILLS } from '../src/data/skills';
import { makeSkillInstance } from '../src/engine/skills';
import { MULTITUDE_LIMIT } from '../src/engine/castingCues';
import { castFigure, castFigureRise } from '../src/render/vis/castFigures';
import { prepareCastBar } from '../src/render/vis/castBars';
import { lifeClasp } from '../src/render/vis/lifeClasp';
import { SceneGuide } from '../src/render/vis/sceneGuide';
import type { SceneClashStage, SceneDrillStage } from '../src/data/scenes';
import { sceneBegin } from '../src/engine/scenes';

const w=makeSimWorld('warrior',4261),p=w.player,settings=makeSettings();
const saved=serializeSettings(settings);
delete saved.firstStepsText;delete saved.castValues;
const old=deserializeSettings(saved)!;
assert.equal(old.firstStepsText,true);assert.equal(old.castValues,false);
const next=deserializeSettings(serializeSettings({...old,castValues:true,firstStepsText:false}))!;
assert.equal(next.castValues,true);assert.equal(next.firstStepsText,false);

const strings:string[]=[];
let depth=0;
const c=new Proxy({save(){depth++;},restore(){assert.ok(depth-->0);},
  measureText(s:string){return {width:s.length*6};},fillText(s:string){strings.push(s);},
  globalAlpha:1,
},{get:(o,k)=>Reflect.has(o,k)?Reflect.get(o,k):()=>{}}) as unknown as CanvasRenderingContext2D;
const inst=makeSkillInstance({...SKILLS.infinite_slashes,requirements:undefined,manaCost:0},1);
assert.ok(w.useSkill(p,inst,{x:p.pos.x+80,y:p.pos.y},true));
const cs=p.casting!;
for(let i=1;i<=MULTITUDE_LIMIT+3;i++){
  if(i>1)w.castPress(p);
  const f=castFigure(p,false);
  assert.ok(f?.kind==='train'&&f.amount===Math.min(i,MULTITUDE_LIMIT));
}
function checkReadout(expected:string){
  strings.length=0;
  prepareCastBar(p,w,settings)!.paint(c);assert.deepEqual(strings,[]);
  prepareCastBar(p,w,settings,true)!.paint(c);
  prepareCastBar(p,w,next,false,true)!.paint(c);
  assert.deepEqual(strings,[expected,expected]);assert.equal(depth,0);
}
checkReadout('×'+MULTITUDE_LIMIT);
p.casting={...cs,mode:'channel',channelTime:2.25,pulseTimer:.03,renderOnly:true};
assert.equal(castFigure(p,true)?.kind,'pulse');
checkReadout('2.3s');
p.casting.castingCompletion=.74;
assert.equal(castFigure(p,true)?.kind,'sand');
p.casting={...cs,inst:makeSkillInstance(SKILLS.surgewind,1),mode:'channel',channelTime:4};
assert.equal(castFigure(p,false)?.kind,'gather');
p.casting={...cs,mode:'overcharge',stage:0,sparkWindow:.2,sinceStage:.18,renderOnly:true};
assert.equal(castFigure(p,true),undefined);
p.casting.stage=17;
let bank=castFigure(p,true);
assert.ok(bank?.kind==='bank'&&bank.window&&!bank.spark&&!bank.capacity);
assert.equal(castFigureRise(bank),16);
checkReadout('+17');
p.casting.sinceStage=.23;bank=castFigure(p,false);
assert.ok(bank?.kind==='bank'&&!bank.window);
p.casting=null;
p.lifeSealAt=p.maxLife()*.22;assert.equal(lifeClasp(p,1)?.high,true);
assert.equal(lifeClasp(p,1)?.close,0);assert.equal(lifeClasp(p,1.3)?.close,1);
p.lifeSealAt=undefined;assert.equal(lifeClasp(p,1.4)?.open,0);
assert.ok(lifeClasp(p,1.54)!.open>0);assert.equal(lifeClasp(p,1.8),undefined);
p.lifeSealAt=38;assert.equal(lifeClasp(p)?.close,1);p.lifeSealAt=undefined;assert.equal(lifeClasp(p),undefined);

const lesson:SceneDrillStage={kind:'drill',label:'First Steps',teaching:true,
  goals:[{kind:'cast',amount:7,prompt:'Practice',coaching:{line:'Use {amount} Arts.',reminder:'Try again.',idleSec:2}}]};
assert.ok(sceneBegin(w,'prologue'));
const sc=w.scene!;sc.state={castBase:0,goalIx:0};sc.bar={label:'',frac:0};
const guide=new SceneGuide();
function frame(t:number,on:boolean){
  strings.length=0;sc.stageT=t;
  guide.drill(c,sc,lesson,96,410,800,null,'RT',false,on);
  assert.equal(depth,0);return strings.join('/');
}
frame(0,true);
assert.equal(frame(1,false),'RT');
assert.match(frame(1.1,true),/Use 7 Arts/);
assert.match(frame(2.5,true),/Try again/);
sc.casts++;assert.match(frame(3,true),/Use 7 Arts/);

// Dynamic keybind & controller token swaps resolve live per frame:
settings.keybinds.moveUp='arrowup';
settings.keybinds.pickup='e';
settings.padBinds.pickup='pad:a';
settings.padBinds.skillSlot0='pad:x';
assert.equal(resolveBindTokens('{bind:moveUp} / {bind:pickup} / {bind:skillSlot0}',settings,false),'↑ / E / LMB');
assert.equal(resolveBindTokens('{bind:pickup} / {bind:skillSlot0}',settings,true),'Ⓐ / Ⓧ');
settings.seatProfiles.p1={padBinds:{skillSlot0:'pad:lt'}};
assert.equal(resolveBindTokens('{bind:skillSlot0}',settings,true,'p1'),'LT');

// Clash HUD plaque: live attack bind + faction prose, fading out promptly on kill:
const clashStage=sc.def.stages.find(s=>s.kind==='clash') as SceneClashStage;
sc.stageIx=sc.def.stages.indexOf(clashStage);
sc.begun=true;sc.stageT=0.8;sc.state={ids:[1],clearedAt:null};
strings.length=0;
guide.clashHud(c,sc,clashStage,400,320,800,'Ⓧ',false,true,false,600);
assert.equal(depth,0);
assert.ok(strings.includes('Ⓧ')&&strings.some(s=>s.length>12));
sc.state.clearedAt=0.8;sc.stageT=1.3;
strings.length=0;
guide.clashHud(c,sc,clashStage,400,320,800,'Ⓧ',false,true,false,600);
assert.deepEqual(strings,[]);

// Journey HUD plaque: faction objective title + thematic prose below the progress bar:
const assaultIdx=sc.def.stages.findIndex(s=>s.kind==='assault');
sc.stageIx=assaultIdx;sc.begun=true;sc.stageT=1.0;sc.barAt='top';
sc.bar={label:'Continue to Lastlight',frac:0.35};
strings.length=0;
assert.equal(guide.journey(c,w,sc,800,false,true,false),true);
assert.equal(depth,0);
assert.ok(strings.length>=2);
strings.length=0;
assert.equal(guide.journey(c,w,sc,800,false,false,false),true);
assert.deepEqual(strings,[]);
console.log('First Steps, clash/journey plaques, dynamic binds, settings, inspection, co-op clocks, release and bank counts passed.');
