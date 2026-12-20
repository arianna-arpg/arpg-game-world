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
const view=new TargetReadout(),zone={},hero=new Actor('Player','player',at(-50));
const frame=(time:number)=>({zone,time,actors});
const persistent={mode:'persistent'} as const;
const follow=(time:number,x:number,quiet=false)=>view.track(frame(time),hero,at(x),clear,{...persistent,quiet});
const brief=(time:number,x:number,quiet=false)=>view.track(frame(time),hero,at(x),clear,{quiet});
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
follow(0,0);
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
// Overlap jitter should not swap names. Crossing to the other centre should.
assert.equal(follow(.05,6.8)?.actor,a);
follow(.1,12);
assert(display().includes('B'));
assert(view.pointed);
b.pos=at(45);
b.life=b.maxLife()*.37;
assert.equal(follow(2,-60)?.actor,b);
assert(!view.pointed&&view.point===b.pos&&display().includes('37%'));
assert.equal(follow(3,-12,true)?.actor,b,'another body’s acquisition margin stole focus');
assert.equal(follow(4,0,true)?.actor,a);
assert.equal(follow(7,100,true)?.actor,a,'reduced motion changed retention');
assert.equal(display(550,a).length,0,'duplicate boss plate');

// Brief holds the same number of seconds at different rates. Reacquisition
// resets the timer, aiming well away breaks early, and a real hit wins now.
for(const hz of [30,60,144]){
  brief(0,0);
  // A player following a moving target can repeatedly correct their aim
  // without a flicker, even when each slip outlasts the old 200 ms hold.
  for(let i=1;i<=4*hz;i++){
    const contact=i%Math.round(.4*hz)===0;
    const hit=brief(i/hz,contact?0:-23);
    assert.equal(hit?.actor,a);
    assert.equal(hit.alpha,1);
    assert.equal(hit.retained,!contact);
  }
  brief(4,0);
  assert.equal(brief(4.44,-23)?.alpha,1);
  const fading=brief(4.49,-23)!;
  assert(fading.retained&&fading.alpha>0&&fading.alpha<1&&display().length);
  assert.equal(brief(4.5,0)?.alpha,1);
  assert.equal(brief(4.91,-23)?.alpha,1);
  assert(!brief(5.05,-23)&&!view.active&&!display().length);
}
brief(5.1,0);
assert.equal(brief(5.11,-a.radius-64)?.actor,a);
assert(!brief(5.12,-a.radius-65)&&!view.active,'a wide turn must clear immediately');
brief(5.2,0,true);
assert.equal(brief(5.64,-20,true)?.alpha,1);
assert(!brief(5.66,-20,true));
brief(6,0);
assert.equal(brief(6.4,-25)?.actor,a);
assert.equal(brief(6.41,45)?.actor,b);

// A controller can take over immediately. A hidden or missing lock cannot
// leave the old plate up or redirect to the enemy under the cursor.
const lock={...at(0),lockId:b.id};
follow(7,0);
assert.equal(view.track(frame(8),hero,lock,clear)?.actor,b);
assert.equal(view.track(frame(9),hero,lock,e=>e===b?0:1,persistent),undefined);
assert(!view.active&&!view.point&&!display().length);
follow(10,0);
assert(!view.track({...frame(11),actors:[a]},hero,lock,clear,persistent));
assert(!view.active);

// A held segment must follow its live position even if the cursor moves
// closer to the head. Test concealment at the replacement position.
a.worm={hittable:true,segments:[at(96)],taper:.6} as NonNullable<Actor['worm']>;
follow(12,96);
a.worm.segments[0]=at(113);
assert.equal(follow(13,-50)?.pos,a.worm.segments[0]);
assert(!view.track(frame(14),hero,at(-50),(_,p)=>p.x===113?0:1,persistent));
assert(!view.active);
a.worm=undefined;
const guest=new Actor('Guest','player',at(-30));
for(const release of [
  ()=>view.track({...frame(16),actors:[b]},hero,at(-50),clear,persistent),
  ()=>view.track(frame(16),hero,null,clear,persistent),
  ()=>view.track({...frame(16),zone:{}},hero,at(-50),clear,persistent),
  ()=>view.track(frame(16),guest,at(-50),clear,persistent),
  ()=>follow(14,-50),
  ()=>{a.dead=true;follow(16,-50);a.dead=false;},
  ()=>{hero.downed=true;follow(16,-50);hero.downed=false;},
  ()=>{a.team='player';follow(16,-50);a.team='enemy';},
]){
  follow(15,0);
  assert.equal(view.target,a);
  release();
  assert(!view.active&&!view.target&&!view.point&&!display().length);
  assert(!follow(17,-50),'cleared focus came back on empty ground');
}
follow(18,45);
a.team='player';
assert.equal(view.track(frame(19),hero,at(0),clear,{all:true,...persistent})?.actor,a);
assert(!view.active&&!follow(20,-50),'inspection must not latch a friendly');
a.team='enemy';
const opts=makeSettings();
assert.equal(opts.targetFocus,'brief');
opts.targetFocus='persistent';
assert.equal(deserializeSettings(serializeSettings(opts))?.targetFocus,'persistent');
const prior=serializeSettings(opts);delete prior.targetFocus;
assert.equal(deserializeSettings(prior)?.targetFocus,'brief');
assert.equal(deserializeSettings({...prior,targetFocus:'invalid' as never})?.targetFocus,'brief');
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
console.log('PASS enemy selection, brief and persistent focus, concealment, settings,',affixes.length,'affixes and',Object.keys(MAGIC_PACKS).length,'pack recipes');
