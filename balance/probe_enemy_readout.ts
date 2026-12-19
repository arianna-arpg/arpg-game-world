// node --import tsx balance/probe_enemy_readout.ts
import assert from 'node:assert/strict';
import { Actor } from '../src/engine/actor';
import { ELITE_AFFIXES } from '../src/data/eliteAffixes';
import { MAGIC_PACKS } from '../src/data/magicPacks';
import { fitEnemyTitle, TargetReadout, targetTags, pickPointedActor } from '../src/render/vis/enemyReadout';
import { drawEnemyRank } from '../src/render/vis/fieldRegalia';
import { type EnemyRankStyle, enemyRankStyle, nextEnemyRankStyle } from '../src/meta/enemyDisplay';
import { makeSettings, serializeSettings, deserializeSettings } from '../src/meta/settings';

const a=new Actor('A','enemy',{x:0,y:0}), b=new Actor('B','enemy',{x:12,y:0});
a.radius=b.radius=10;
a.rarity='crowned';a.defId='goblin_brute';
const clear=()=>1,at=(x:number)=>({x,y:0});
const actors=[a,b];
const pick=(x:number)=>pickPointedActor(actors,at(x),false,clear);
assert.equal(pick(1)?.actor,a);
assert.equal(pick(11)?.actor,b);
assert(!pick(28));
assert(!pickPointedActor(actors,null,false,clear));
assert.equal(pickPointedActor(actors,{...at(11),lockId:a.id},false,clear)?.actor,a);
assert.equal(pickPointedActor(actors,{...at(11),lockId:a.id},false,e=>e===a?0:1)?.actor,undefined);
assert.equal(pickPointedActor(actors,at(6),false,clear,b)?.actor,b);
assert(!pickPointedActor(actors,at(6),false,()=>0));
a.ambushArmed=true;assert.equal(pick(0)?.actor,b);a.ambushArmed=false;
a.mirrorHeldBy=1;assert.equal(pick(0)?.actor,b);a.mirrorHeldBy=undefined;
a.worm={hittable:true,segments:[at(96)],taper:.6} as NonNullable<Actor['worm']>;
const coil=pick(96);assert.equal(coil?.actor,a);assert.equal(coil?.radius,6);
assert.equal(coil?.pos.x,96);assert(!pick(110));a.worm=undefined;
a.dead=true;assert.equal(pick(0)?.actor,b);a.dead=false;
a.downed=true;assert.equal(pick(0)?.actor,b);a.downed=false;
a.team='player';assert.equal(pick(0)?.actor,b);
assert.equal(pickPointedActor(actors,at(0),true,clear)?.actor,a);
a.team='enemy';
const view=new TargetReadout(),zone={};
let drawn:string[]=[],saves=0;
const c=new Proxy({
  globalAlpha:1,save(){saves++;},restore(){assert(--saves>=0);},
  fillText(t:string){drawn.push(t);},measureText(t:string){return {width:t.length*7};},
  createLinearGradient(){return {addColorStop(){}};},
},{
  get(obj,k,rec){
    if(k in obj)return Reflect.get(obj,k,rec);
    return (...args:number[])=>{assert(args.every(Number.isFinite),String(k));};
  }
}) as unknown as CanvasRenderingContext2D;
function display(width=550,boss?:Actor){
  drawn=[];c.globalAlpha=1;view.paint(c,width/2,7,width,boss);assert.equal(saves,0);return drawn;
}
const keep=()=>true;
view.track(zone,0,pick(0),false,keep);
assert(display().some(t=>t.startsWith('A')));
assert.equal(display(550,a).length,0);
const affixes=Object.keys(ELITE_AFFIXES);
for(let i=0;i<affixes.length;i+=5){
  a.eliteAffixes=affixes.slice(i,i+5);
  for(const width of [304,550]){
    const out=display(width);
    for(const id of a.eliteAffixes)assert(out.includes(ELITE_AFFIXES[id].name),id);
  }
}
a.eliteAffixes=[];
for(const mechanic of Object.keys(MAGIC_PACKS)){
  a.magicPack={id:1,mechanic,size:4,fallen:0};
  for(const power of [0,1,3]){
    a.magicPackPower=power;
    const tag=targetTags(a)[0];
    assert(tag?.label&&display().includes(tag.label),mechanic);
  }
}
a.magicPack=undefined;
view.track(zone,.1,pick(12),false,keep);
assert(display().includes('B'));
view.track(zone,.2,undefined,false,keep);
assert(!view.target&&display().length);
view.track(zone,.4,undefined,false,keep);
assert.equal(display().length,0);
view.track(zone,.5,pick(0),false,keep);
view.track(zone,.6,undefined,false,()=>false);
assert.equal(display().length,0);
view.track(zone,.7,pick(0),true,keep);
view.track(zone,.71,undefined,true,keep);
assert.equal(display().length,0);
view.track(zone,.8,pick(0),false,keep);
view.track({},.81,undefined,false,keep);
assert.equal(display().length,0);
const opts=makeSettings();
assert.equal(opts.enemyRankStyle,'rings');
const modes=new Set();
for(let i=0;i<4;i++){
  const mode:EnemyRankStyle=opts.enemyRankStyle;
  modes.add(mode);
  assert.equal(deserializeSettings(serializeSettings(opts))?.enemyRankStyle,mode);
  drawEnemyRank(c,a,2,true,mode);assert.equal(saves,0);
  opts.enemyRankStyle=nextEnemyRankStyle(mode);
}
assert.equal(modes.size,4);assert.equal(opts.enemyRankStyle,'rings');
assert.equal(enemyRankStyle('constructor'),'rings');
assert.deepEqual(fitEnemyTitle(c,'Blackbriar',' · Shaman',77),['Blackbriar']);
assert.deepEqual(fitEnemyTitle(c,'Ash Crow',' · Shaman',140),['Ash Crow · Shaman']);
assert.deepEqual(fitEnemyTitle(c,'The Last Warden of Ash','',91),['The Last','Warden of Ash']);
const clipped=fitEnemyTitle(c,'🜂'.repeat(90),'',98);
assert.equal(clipped.length,2);
assert(clipped[1].endsWith('…'));
for(const row of clipped){
  assert(c.measureText(row).width<=98);
  assert(!/[\ud800-\udfff]/u.test(row));
}
const old=serializeSettings(opts);delete old.enemyRankStyle;
assert.equal(deserializeSettings(old)?.enemyRankStyle,'rings');
console.log('PASS enemy selection, concealment, target lifetime, settings,',affixes.length,'affixes and',Object.keys(MAGIC_PACKS).length,'pack recipes');
