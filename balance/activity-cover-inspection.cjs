// node balance/debuff-coverage.cjs --activity-covers
const fs=require('node:fs'),path=require('node:path');
exports.entry="import * as activityCovers from '../balance/activityCoverCourse.mjs';window.activityCovers=activityCovers;";
exports.inspectBatches=async(win,reports,heartbeat)=>{
  const evaluate=code=>win.webContents.executeJavaScript(code);
  await evaluate('__game.hydrated()');
  const rows=await evaluate('activityCovers.catalog()'), studies=[],scenes=[],errors=[];
  if(process.argv.includes('--grave-style') || process.argv.includes('--grave-style-before')){
    const before=process.argv.includes('--grave-style-before');
    const archive=path.join(reports,'grave-style-before.json');
    const prior=!before && fs.existsSync(archive)?JSON.parse(fs.readFileSync(archive,'utf8')):{};
    const plates={};
    for(const row of rows.filter(r=>r.activity==='shallow_grave')){
      heartbeat();
      plates[row.tileset]=await evaluate('activityCovers.graveMaterials(...'+JSON.stringify([
        row,prior[row.tileset]?.reference])+')');
    }
    if(await evaluate('__game.crash().fatal'))throw Error('Grave review failed in the renderer');
    fs.writeFileSync(before?archive:path.join(reports,'grave-style.json'),JSON.stringify(plates));
    console.log('Captured grave states and neighboring materials in '+Object.keys(plates).join(', '));return;
  }
  const baseline=process.argv.includes('--activity-covers-before');
  const archive=path.join(reports,'activity-covers-art-before.json');
  if(baseline && fs.existsSync(archive))throw Error('An earlier scenery capture already exists at '+archive);
  const earlier=!baseline && fs.existsSync(archive)?JSON.parse(fs.readFileSync(archive,'utf8')):{};
  const visit=await evaluate('(()=>{try{return activityCovers.naturalReturn()}catch(e){return {error:String(e.stack||e)}}})()');
  if(visit.error)throw Error(visit.error);
  console.log('Normal zone return verified:',visit.tileset,visit.kind);
  const notes={
    shallow_grave:'Watch for loose earth lifting from the mound. Approaching sends the crows up and exposes the grave.',
    wayfarer_hearth:'A thin curl of smoke rises from the wood. Kindling it reveals the hearth.',
    smuggler_camp:'A loose binding twitches against its cover. A rigged stash still has a separate peg and tripwire.',
    fallen_adventurer:'A pale wisp escapes between the bones. Search them to uncover the fallen adventurer’s belongings.',
    ravenous_maw:'A short tendril curls against the surface. The first nearby kill reveals the feeding maw.',
    ley_capacitor:'A short blue current crosses the stone. A strike wakes the first charge band.',
    wild_font_shard:'A pale seam travels across the mineral. Channeling it drains the shard or shatters it.',
    sinking_coffer:'A few grains slide inward. The coffer surfaces as soon as its rescue timer begins.',
    harvest:'A narrow seam catches the light. Starting the harvest reveals the resource inside.',
  };
  for(const row of rows){
    heartbeat();
    const ref=earlier[row.kind],args=[row,ref&&{floor:ref.floor,pose:ref.pose},baseline];
    const result=await evaluate('(async()=>{try{return await activityCovers.study(...'+JSON.stringify(args)+')}catch(e){return {error:String(e.stack||e)}}})()');
    if(result.error){errors.push(row.kind+' '+result.error);console.error(errors.at(-1));continue}
    if(baseline){earlier[row.kind]=result;continue}
    studies.push({...row,...result,note:notes[row.activity],previous:ref&&{ordinary:ref.ordinary,original:ref.original}});
    console.log(row.kind+' · '+result.quiet+'/80 quiet frames · '+result.after);
  }
  if(baseline){
    if(errors.length)throw Error(errors.join('\n'));
    fs.writeFileSync(archive,JSON.stringify(earlier),{flag:'wx'});console.log('Archived '+rows.length+' original poses');return;
  }
  for(const [ready,scenery] of [['scavenger_grave','barrow_mound'],['scavenger_grave','peat_mound'],
    ['wayfarer_fire_cold','firewood_pile'],['sinking_coffer_rift_0','barrow_mound']]){
    heartbeat();
    const row=rows.find(r=>r.ready===ready && r.scenery===scenery);
    const clip=await evaluate('(()=>{try{return activityCovers.encounter('+JSON.stringify(row)+')}catch(e){return {error:String(e.stack||e)}}})()');
    if(clip.error)throw Error(row.kind+' '+clip.error);
    scenes.push(clip);
  }
  if(errors.length||await evaluate('__game.crash().fatal'))throw Error(errors.length+' cover studies failed');
  fs.writeFileSync(path.join(reports,'activity-covers.json'),JSON.stringify({studies,scenes,width:144,height:108,frames:80,fps:12,
    heading:'Hollow Wake · Hidden in the scenery',summary:studies.length+' matched studies. '+(studies[0]?.previous
      ?'Compare the earlier scenery, its current artwork, and the tell. Switch to the usual activity to inspect its original and current appearance.'
      :'Watch the ordinary prop and its disguised counterpart through a full quiet interval.')}));
};
