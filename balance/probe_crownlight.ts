// node --import tsx balance/probe_crownlight.ts
// Capture tests check the real assets. This also tests the waiting and
// offline states, both sides, every cut and the legacy settings path.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { bootSimEngine } from '../src/sim/arena';
import { SKILLS } from '../src/data/skills';
import { ULT_CFG } from '../src/engine/ultimates';
import { deserializeSettings, makeSettings, serializeSettings } from '../src/meta/settings';
import { EYECATCH_STYLES, type EyecatchView } from '../src/render/vis/eyecatch';
import { ultimateIllustrations, etchings } from '../src/render/vis/ultimateIllustrations';
import { drawUltimatePanel, type UltimateIllustration } from '../src/render/vis/ultimatePanels';

bootSimEngine();
const defs = Object.values(SKILLS).filter(d => d.ultimate);
const ids = defs.map(d => d.id).sort();
assert.deepEqual(Object.keys(ultimateIllustrations).sort(), ids);
const entries: {key:string, src:string, imageSha256:string}[] =
  JSON.parse(readFileSync('site/assets/art/icons/manifest.json','utf8')).entries;
const manifest = new Map(entries.map(entry => [entry.key, entry]));
const cfg = makeSettings();
assert.equal(cfg.ultimateTitles, true);
cfg.ultimateTitles = false;
const save = serializeSettings(cfg);
assert.equal(deserializeSettings(save)?.ultimateTitles,false);
delete save.ultimateNames;
assert.equal(deserializeSettings(save)?.ultimateTitles,true);

function canvas() {
  const stack:number[] = [];
  const labels:string[] = [];
  const images:number[] = [];
  const ops:string[] = [];
  const gradient = () => ({addColorStop(){}});
  const ctx = new Proxy({
    globalAlpha:1,
    save(){stack.push(this.globalAlpha);},
    restore(){assert(stack.length);this.globalAlpha=stack.pop()!;},
    measureText(s:string){return {width:s.length*8};},
    fillText(s:string){labels.push(s);},
    drawImage(){images.push(this.globalAlpha);},
    createLinearGradient:gradient,createRadialGradient:gradient,
  }, {
    get(obj, key, receiver) {
      if (key in obj) return Reflect.get(obj,key,receiver);
      return (...args:unknown[]) => {
        for(const n of args) if(typeof n==='number') assert(Number.isFinite(n),String(key));
        ops.push(String(key)+' '+args.join(','));
      };
    }
  }) as unknown as CanvasRenderingContext2D;
  return { ctx,labels,images,ops,balanced(){
    assert.equal(stack.length,0);
    assert.equal(ctx.globalAlpha,1);
  }};
}

const savedPath = Object.getOwnPropertyDescriptor(globalThis,'Path2D');
const art = {} as HTMLCanvasElement;
const combinations = new Set<string>(), paintings = new Set<string>(), styles = new Set<string>();
let frames = 0;
try {
  Object.defineProperty(globalThis,'Path2D',{configurable:true,value:class {
    constructor(d:string){assert(d.startsWith('M'));}
  }});
  for (const def of defs) {
    const design = ultimateIllustrations[def.id];
    assert(etchings[design[1]]);
    combinations.add(design.join('/'));
    const file = manifest.get('skill:'+def.id);
    assert(file,def.id);
    const hash = createHash('sha256').update(readFileSync('site/'+file.src)).digest('hex');
    assert.equal(hash,file.imageSha256,def.id);
    paintings.add(hash);
    const style = def.ultimate!.style ?? ULT_CFG.style;
    styles.add(style);
    for (const side of ['ally','enemy'] as const) {
      const view:EyecatchView = {w:860,h:600,side,t:.5,clock:0,title:def.name,sub:'never display',avatar:null,tint:'#abcdef'};
      const title = canvas();
      EYECATCH_STYLES[style](title.ctx,view);
      title.balanced();
      assert.equal(title.labels.join(' '),view.title,style);
      for (const t of [.08,.5,.94]) for (const fade of [0,.5,1]) {
        const c = canvas();
        const illustration:UltimateIllustration = {design,art:fade?art:undefined,fade,quiet:false};
        EYECATCH_STYLES[style](c.ctx,{...view,t,illustration});
        c.balanced();
        assert.equal(c.labels.join(' '),view.title,def.id);
        assert.equal(c.images.length,fade?1:0,def.id);
        if(fade) assert(c.images[0]>0 && c.images[0]<=fade,def.id);
        assert(c.ops.some(op=>op.startsWith('stroke [object Object]')),def.id);
        frames++;
      }
    }
    const snapshot = (t:number,quiet:boolean) => {
      const c=canvas();
      drawUltimatePanel(c.ctx,{design,art,fade:1,quiet},t,.75,'#abcdef',false,300,250,150);
      c.balanced();
      return c.ops;
    };
    assert.deepEqual(snapshot(.12,true),snapshot(.85,true));
    assert.notDeepEqual(snapshot(.12,false),snapshot(.85,false));
  }
  assert.equal(combinations.size,defs.length);
  assert.equal(paintings.size,defs.length);
  console.log({art:paintings.size,signatures:combinations.size,styles:styles.size,frames});
} finally {
  if(savedPath) Object.defineProperty(globalThis,'Path2D',savedPath);
  else Reflect.deleteProperty(globalThis,'Path2D');
}
