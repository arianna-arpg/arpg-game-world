// node --import tsx balance/probe_insignia.ts
import assert from 'node:assert/strict';
import { MONSTERS } from '../src/data/monsters';
import { MAGIC_PACKS } from '../src/data/magicPacks';
import { FIELD_REGALIA,plainRegalia } from '../src/data/fieldRegalia';
import { drawFieldRegalia,regaliaFor } from '../src/render/vis/fieldRegalia';
import type { Actor } from '../src/engine/actor';

const draw=(paint:(c:CanvasRenderingContext2D)=>void)=>{
  const ops:string[]=[],stack:number[]=[];
  const c=new Proxy({
    globalAlpha:1,
    save(){stack.push(this.globalAlpha);},
    restore(){assert(stack.length);this.globalAlpha=stack.pop()!;},
    createRadialGradient(){return {addColorStop(){}};},
  },{
    get(obj,key,receiver){
      if(key in obj)return Reflect.get(obj,key,receiver);
      return (...args:number[])=>{
        assert(key!=='fillText'&&key!=='strokeText');
        assert(args.every(Number.isFinite));
        ops.push(String(key)+' '+args.join(','));
      };
    }
  }) as unknown as CanvasRenderingContext2D;
  paint(c);
  assert.equal(stack.length,0);
  assert.equal(c.globalAlpha,1);
  return ops;
};

const paint=(a:Actor,t:number,quiet=false)=>draw(c=>drawFieldRegalia(c,a,t,quiet));
const factions=new Set(Object.values(MONSTERS).map(x=>x.faction).filter(Boolean));
assert.deepEqual(new Set(Object.keys(FIELD_REGALIA)),factions);
const shapes=new Set<string>();
for(const faction of factions){
  const style=regaliaFor(faction);
  assert.notEqual(style,plainRegalia);
  const a={rarity:'crowned',faction,radius:16,id:10} as Actor;
  const start=paint(a,0);
  assert.notDeepEqual(paint(a,.18),start);
  const still=paint(a,.5,true);
  assert.deepEqual(still,paint(a,4,true));
  assert(!shapes.has(still.join('|')),String(faction)+' duplicates another crown');
  shapes.add(still.join('|'));
  a.rarity='rare';
  const rare=paint(a,4.2);
  assert.notDeepEqual(rare,start);
  a.rarity='crowned';
  assert.deepEqual(paint(a,5),start);
  a.dead=true;
  assert.equal(paint(a,6).length,0);
  a.dead=false;a.downed=true;
  assert.equal(paint(a,7).length,0);
}
for(const key of [undefined,'unknown','constructor'])assert.equal(regaliaFor(key),plainRegalia);
assert.equal(paint({rarity:'normal'} as Actor,0).length,0);
for(const mechanic of Object.keys(MAGIC_PACKS)){
  const a={id:1,rarity:'magic',magicPack:{mechanic},radius:11} as Actor;
  const first=paint(a,0);
  assert(first.length);
  const settled=paint(a,1);
  a.magicPack={...a.magicPack!};
  assert.notDeepEqual(first,settled);
  assert.deepEqual(paint(a,2),settled);
  assert.deepEqual(paint(a,0),first);
}
console.log('PASS',shapes.size,'distinct faction crowns and',Object.keys(MAGIC_PACKS).length,'magic pack recipes, animation, fallback, quiet and removal');
