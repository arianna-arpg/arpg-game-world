// Paired staged runs. Record the baseline on the pre-change build.
// Reuse the same controlled setup for camera, input, life and movement.
const base=require('./quarrybar-review.cjs');
const batch=require('./combat-popup-batch.cjs');
exports.entry=base.entry+`
import { INTERFACE_TEMPLATES as sightTemplates } from './ui/interfaceStyleConfig';
import { SKILLS as sightArts } from './data/skills';
import { makeSkillInstance as sightInstance } from './engine/skills';
import { renderWardrobeInterface as sightWardrobe } from './ui/wardrobeInterface';
window.sightQA={templates:sightTemplates,skill:id=>sightInstance(sightArts[id]),
  wardrobe(style,check){
    const root=document.createElement('div');
    root.id='sightline-draft';
    let saved;
    sightWardrobe(root,{get:()=>style,rank:()=>'marks',save:(s,r)=>saved=[s,r]},[],()=>{});
    const select=root.querySelector('[data-interface-enemy-rank]');
    const sample=root.querySelector('[data-enemy-sample]');
    const results=new Set();
    check(select.value==='marks','lost saved rank');
    for(const t of root.querySelectorAll('[data-interface-template]')){
      t.click();
      for(const v of ['crests','rings','off','marks']){
        select.value=v;select.dispatchEvent(new Event('change'));
        results.add(sample.toDataURL());
      }
    }
    check(!saved&&results.size===16,'draft samples '+results.size);
    root.querySelector('[data-interface-save]').click();
    check(saved[0].frame==='simple'&&saved[1]==='marks','wrong saved profile');
    root.querySelector('[data-interface-default]').click();
    check(select.value==='rings'&&saved[1]==='marks','reset leaked into saved preference');
  }
};`;
const cases=[["aether","Aether · Crowded melee","crowd","aether"],
  ["brass","Brass Ledger · Crowded melee","crowd","brass-ledger"],
  ["atlas","Midnight Atlas · Crowded melee","crowd","midnight-atlas"],
  ["field","Field Kit · Crowded melee","crowd","field-kit"],
  ["lock","Controller · One held target","controller","aether"],
  ["party","Two seats · Two targets","couch","aether"],
  ["weak","Exposed · Life threshold","weakpoint","midnight-atlas"],
  ["escort","Boss · Escort","boss","brass-ledger"],
  ["siphon","Siphon Court · Three donors","siphon","field-kit"],
  ["cleave","Cleave · Swing arc","cast","aether","cleave"],
  ["showstopper","Showstopper · Cone","cast","brass-ledger","showstopper"],
  ["nova","Mocking Refrain · Nova","cast","midnight-atlas","mocking_refrain"],
  ["ground","Sepulchral Stride · Ground strike","cast","field-kit","ironbell_step"],
  ["unmarked","HUD only · Selection","crowd","aether",null,"off"],
  ["marks","Life bar marks · Selection","crowd","aether",null,"marks"],
  ["crests","Crests · Selection","crowd","aether",null,"crests"]].map(([key,name,scene,template,skill,mode='rings'])=>({
  id:'sightline-'+key,name,scene,template,skill,mode,sightline:true,
  note:skill?'A staged windup uses the Art’s delivery and a slowed clock. The light edge follows the focus. Softer edges identify other enemies inside the footprint.':
  scene==='couch'?'Each seat keeps its own life bar and outline. The guest holds the skeleton.':
  scene==='boss'?'The boss keeps its marquee while the cursor moves to the escort.':
  scene==='weakpoint'?'The same vulnerability window is marked on both life bars.':
  scene==='controller'?'The controller locks the champion while the aim point rests over a different enemy.':
  scene==='siphon'?'The bearer and donors keep their own mechanics when the cursor moves.':
  'Aim moves from the five-affix leader to the skirmisher. The rank setting only changes battlefield decoration.'
}));
exports.cases=cases;
exports.inspectBatches=(win,dir,refresh)=>{
 const filter=process.env.POPUP_REVIEW_CASE?.split(',');
 const rows=cases.filter(c=>!filter||filter.includes(c.id));
 if(!rows.length)throw Error('No matching encounter');
 return batch.captureEncounters(win,dir,refresh,process.argv.includes('--sightline-before'),rows,base.encounter);
};
