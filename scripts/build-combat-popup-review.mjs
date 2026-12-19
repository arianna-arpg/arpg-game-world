// Run audit-gameplay-text, --popup-encounters, --popup-plates and leyden-input-ui --review first.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import { fileURLToPath } from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {retired,options,samplesFor,inventoryKey,describeRuntimeRows}=require('../balance/popup-review-data.cjs');
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../balance/reports');
const input=path.join(base,'combat-popup-review'),read=(dir,file)=>JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));
const opts=process.argv.slice(3),outFlag='--output-dir=';
const output=path.resolve(opts.find(a=>a.startsWith(outFlag))?.slice(outFlag.length)??input);
fs.mkdirSync(output,{recursive:true});
const payloadTag='<script id="payload" type="application/json">';
const encounterTag='<script type="application/json" data-encounter>';
const endTag='</script>';
let inputRevision;
const encode=value=>JSON.stringify(value,(_,v)=>mediaValue(v,output)).replaceAll('<','\\u003c').replaceAll('\u2028','\\u2028').replaceAll('\u2029','\\u2029');
function writeReview(data) {
  const template=fs.readFileSync(new URL('./combat-popup-review.html',import.meta.url),'utf8')
    .replace('<!-- shortlist -->',fs.existsSync(path.join(output,'remaining.html'))
      ? '<a href="./remaining.html#verify" style="color:#98e0d2">Open remaining visual checks ↗</a>' : '');
  const [head,tail]=template.split(payloadTag+'/*__REVIEW_DATA__*/'+endTag);
  if(tail===undefined)throw Error('Missing gallery payload marker');
  const {encounterReviews=[],...archive}=data;
  const dest=path.join(output,'index.html'),pending=dest+'.building';
  const fd=fs.openSync(pending,'wx');
  try {
    try {
      fs.writeFileSync(fd,head+payloadTag+encode(archive)+endTag+'\n');
      for(const encounter of encounterReviews)fs.writeFileSync(fd,encounterTag+encode(encounter)+endTag+'\n');
      fs.writeFileSync(fd,tail);
    } finally { fs.closeSync(fd); }
    if(inputRevision?.file===path.resolve(dest)){
      const stat=fs.statSync(dest);
      if(stat.size!==inputRevision.size||stat.mtimeMs!==inputRevision.mtimeMs)
        throw Error('The review changed during assembly. Repeat the update against the current gallery.');
    }
    fs.renameSync(pending,dest);
  } finally { if(fs.existsSync(pending))fs.unlinkSync(pending); }
}
const mediaRef=/^media\/([0-9a-f])\/\1[0-9a-f]{63}\.(?:webp|png|jpg|gif)$/;
const extensions={webp:'webp',png:'png',jpeg:'jpg',gif:'gif'};
const knownMedia=new Set();
function mediaValue(value,source=input){
  if(typeof value!=='string')return value;
  if(mediaRef.test(value)){
    if(knownMedia.has(value))return value;
    const from=path.join(source,value),to=path.join(output,value);
    if(from!==to){
      fs.mkdirSync(path.dirname(to),{recursive:true});
      if(!fs.existsSync(to))fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);
    }
    if(!fs.statSync(to).size)throw Error('Empty gallery media '+value);
    knownMedia.add(value);return value;
  }
  if(!value.startsWith('data:image/'))return value;
  const comma=value.indexOf(','),mime=/^data:image\/(\w+);base64$/.exec(value.slice(0,comma))?.[1];
  if(!extensions[mime])throw Error('Unsupported gallery image '+value.slice(0,40));
  const bytes=Buffer.from(value.slice(comma+1),'base64'),hash=createHash('sha256').update(bytes).digest('hex');
  const key='media/'+hash[0]+'/'+hash+'.'+extensions[mime];
  if(!knownMedia.has(key)){
    const dest=path.join(output,key);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    if(fs.existsSync(dest)){
      if(!bytes.equals(fs.readFileSync(dest)))throw Error('Invalid gallery media '+key);
    }else{
      const pending=dest+'.'+process.pid+'.building';
      try{fs.writeFileSync(pending,bytes,{flag:'wx'});fs.renameSync(pending,dest);}
      finally{fs.rmSync(pending,{force:true});}
    }
    knownMedia.add(key);
  }
  return key;
}
async function readReview(file){
  let data;
  const stat=fs.statSync(file);
  inputRevision={file:path.resolve(file),mtimeMs:stat.mtimeMs,size:stat.size};
  // The historic single-file gallery is larger than V8's string limit.
  const source=path.dirname(path.resolve(file)),stream=fs.createReadStream(file,{encoding:'utf8'});
  try{
    for await(const line of createInterface({input:stream,crlfDelay:Infinity})){
      const tag=!data?payloadTag:encounterTag,at=line.indexOf(tag);
      if(at<0)continue;
      const end=line.indexOf(endTag,at+tag.length);
      if(end<0)throw Error('Unclosed gallery payload');
      const entry=JSON.parse(line.slice(at+tag.length,end),(_,v)=>mediaValue(v,source));
      if(!data){data=entry;data.encounterReviews??=[];}else data.encounterReviews.push(entry);
    }
  }finally{stream.destroy();}
  if(!data)throw Error('Missing gallery payload');
  return data;
}
function addEncounter(data, encounter) {
  if (!encounter.id || !encounter.frames?.length || encounter.frames.some(f=>!(f.image?.startsWith('data:image/')||mediaRef.test(f.image)))) throw Error('Missing encounter frames');
  if(encounter.motion)validateMotion(encounter.id,encounter.motion);
  if(encounter.originalMotion){
    const original=encounter.originalMotion,latest=encounter.motion;
    validateMotion(encounter.id,original);
    if(!encounter.original?.image || original.count!==latest?.count || original.fps!==latest.fps ||
      JSON.stringify(original.markers)!==JSON.stringify(latest.markers))throw Error('Unmatched comparison '+encounter.id);
  }
  data.encounterReviews=[...(data.encounterReviews??[]).filter(r=>r.id!==encounter.id),encounter];
}
function validateMotion(id,m){
  if(!(m?.image?.startsWith('data:image/webp;base64,')||(mediaRef.test(m?.image)&&m.image.endsWith('.webp'))) ||
    ![m.count,m.width,m.height,m.cols,m.fps].every(v=>Number.isSafeInteger(v)&&v>0) ||
    m.count<2 || !m.markers?.length || m.markers.some((e,i)=>!e.label || !Number.isFinite(e.seconds) ||
      e.seconds<0 || e.seconds>(m.count-1)/m.fps || (i && e.seconds<m.markers[i-1].seconds)))
    throw Error('Invalid encounter motion '+id);
}
function addMotion(data,{id,motion:m}){
  const encounter=data.encounterReviews?.find(r=>r.id===id);
  if(!encounter)throw Error('Unknown encounter '+id);
  validateMotion(id,m);
  encounter.motion=m;
}
if(process.argv[2]==='--migrate-reviews'){
  const data=await readReview(opts[0]);
  writeReview(data);
  console.log('Migrated '+data.encounterReviews.length+' encounters and '+knownMedia.size+' unique media files.');
  process.exit(0);
}
if(['--extend','--motion'].includes(process.argv[2])) {
  const [archive,...args]=opts.filter(a=>!a.startsWith(outFlag));
  const revisionFlag='--compare-previous=';
  const compare=new Set(args.filter(a=>a.startsWith(revisionFlag)).map(a=>a.slice(revisionFlag.length)));
  const stillFlag='--prior-frame=';
  const priorFrames=new Map();
  for(const arg of args.filter(a=>a.startsWith(stillFlag))){
    const [id,...title]=arg.slice(stillFlag.length).split('=');
    if(!compare.has(id)||!title.join('='))throw Error('Specify a previous encounter and frame title: '+arg);
    priorFrames.set(id,title.join('='));
  }
  const files=args.filter(a=>!a.startsWith(revisionFlag)&&!a.startsWith(stillFlag));
  if(!archive || !files.length) throw Error('Supply an existing review HTML and at least one encounter JSON file');
  const data=await readReview(archive);
  const additions=files.map(file=>JSON.parse(fs.readFileSync(file,'utf8'),(_,v)=>mediaValue(v,path.dirname(path.resolve(file)))));
  if(process.argv[2]==='--motion'){
    for(const clip of additions)addMotion(data,clip);
    writeReview(data);
    console.log('Attached '+additions.length+' clips to '+data.encounterReviews.length+' reviewed encounters.');
    process.exit(0);
  }
  for(const review of additions){
    if(compare.delete(review.id)){
      const last=data.encounterReviews.find(r=>r.id===review.id);
      if(!last?.motion||!review.motion||last.motion.markers[0]?.seconds!==review.motion.markers[0]?.seconds||
        last.motion.markers[0]?.label!==review.motion.markers[0]?.label)throw Error('Previous revision has a different timeline: '+review.id);
      // Keep the earliest recording for the original/revised toggle when both
      // recordings describe the same encounter and synchronized timeline.
      const baseline=last.originalMotion, current=review.originalMotion;
      if(last.original && baseline && current && last.previousCaption===review.previousCaption &&
        ['count','fps','width','height'].every(key=>baseline[key]===current[key]) &&
        JSON.stringify(baseline.markers)===JSON.stringify(current.markers)){
        review.original=last.original;
        review.originalMotion=baseline;
      }
      const unchanged=last.motion.image===review.motion.image;
      const stillTitle=priorFrames.get(review.id);
      const still=unchanged||!stillTitle?last.frames[last.defaultFrame??0]:last.frames.find(f=>f.title===stillTitle);
      if(!still)throw Error('Could not find the comparison frame '+stillTitle+' in '+review.id);
      review.priorDesign=unchanged?last.priorDesign:{still,motion:last.motion};
      review.olderDesigns=unchanged?(last.olderDesigns??[]):[...(last.priorDesign?[last.priorDesign]:[]),...(last.olderDesigns??[])];
      if(!review.priorDesign)throw Error('Missing earlier design: '+review.id);
    }
    addEncounter(data,review);
  }
  if(compare.size)throw Error('No replacement encounter for '+[...compare].join(', '));
  const first=new Set(additions.map(r=>r.id));
  data.encounterReviews=[...data.encounterReviews.filter(r=>first.has(r.id)),...data.encounterReviews.filter(r=>!first.has(r.id))];
  writeReview(data);
  console.log('Retained '+data.rows.length+' archive entries and included '+data.encounterReviews.length+' revised encounters.');
  process.exit(0);
}
const inv=read(path.join(base,'gameplay-text-audit'),'inventory.json');
const arts=read(input,'encounters.json'),zones=read(input,'zones.json'),ink=read(input,'ink.json');
if(arts.key!==inventoryKey(inv.rows)||zones.key!==arts.key) throw Error('Repeat captures for the current inventory');
if(zones.visited.some(z=>!z.arrived)||zones.monsters.some(m=>m.error)) throw Error('Resolve failed zone or enemy fixtures before assembling the review');
const live=samplesFor(arts.observed,zones.observed);
const capturePath=path.join(input,'live-frames.json');
const captures=fs.existsSync(capturePath)?read(input,'live-frames.json'):null;
if(captures && captures.key!==arts.key)throw Error('Refresh --popup-live-frames');
const rules=[
  [/causeway|chasm|crack narrows|beginTraversal|pitfall/i,'Mark the unsafe tiles, the direction of safety and the time before the surface gives way.'],
  [/messenger|scouted|scout spots/i,'Mark the scout that spotted the party, its escape route and the remaining interception window.'],
  [/assault|borough|besiege|muster/i,'Show the threatened location on the map. Give the player a directional cue and a remaining-time indicator while elsewhere.'],
  [/phase|onBrain|throng|rouseOnWound/i,'Anchor the change to the acting body. Show its new posture and the area or timing of the next threat.'],
  [/flask|charge|ledger|mines placed|not granted/i,'Use the owning slot or resource display to show which requirement, stored charge or deployable changed.'],
  [/altar|brazier|pyre|rift|mound|stone|seal|extraction/i,'Show progress on the affected fixture, including its spent state and how to locate the next active site.'],
  [/damage-number|pickup-feed|Health, charges/i,'Keep exact amounts available through the player’s chosen number or feed settings. Verify that gain, loss and impact read with numbers disabled.'],
  [/action-refusal|refusal|unavailable/i,'Indicate the blocked action at its control and expose the specific missing requirement on inspection.'],
  [/item|crafting|transactions/i,'Reflect the change in the affected item, socket, inventory slot or currency balance. Keep exact transaction details inspectable.'],
  [/speech|dialogue|world-label|panel-toast/i,'Check whether this is dialogue, a name or a requested confirmation. Give any urgent combat consequence its own visible cue.'],
  [/notice|bulletin|world news/i,'Test whether the event can happen offscreen. Preserve its location, urgency and response window before removing a notification.'],
  [/canvas-candidate|data-candidate/i,'Trace this wording to its consumer. It may belong to a reference panel, static label or authoring field.'],
];
const variantChecks=[
  [/the heartwood flowers/i,'Watch the Rhizarch cross half life. Opening heartwood on its body and a visibly faster casting cadence should communicate the 15% cast-speed gain.'],
  [/the vault floods/i,'Follow the closing arena boundary. The safe floor, the advancing edge and the time to move must remain readable when enemies cover the center.'],
  [/a dirge rises/i,'The marksman switches from artillery to strafing for a few seconds. Look for a lateral step and a change in aiming posture that ends when the impulse does.'],
  [/^splat!$/i,'Look at the point where the larger body meets the skitterer. Test whether the impact and the smaller body disappearing explain the squish.'],
];
const rows=[...describeRuntimeRows(inv.rows,live),...retired].map((r,id)=>{
  const captured=captures?.frames[id];
  const observed=live[id]??[];
  const choices=options(r,observed);
  const field=['floater','retired'].includes(r.category);
  const entries=choices.map((v,i)=>{
    const picture=field ? ink[id+'-'+i] : undefined;
    if(field&&!picture) throw Error('Missing native field specimen at '+id+'/'+i);
    return {...v,picture,check:variantChecks.find(([re])=>re.test(v.value))?.[1],frame:captured?.value===v.value?{image:captured.image,scene:captured.scene}:undefined};
  });
  const pattern=[r.category,r.context,r.topic,r.expression].join(' ');
  return {id,category:r.category,topic:r.topic||r.field||r.category,file:r.file,line:r.line,context:r.context,
    expression:r.expression,anchor:r.anchor,near:r.adjacentEffects,entries,
    treatment:r.hook??r.cue??rules.find(([re])=>re.test(pattern))?.[1]??'Locate the actor or object responsible. Test the action with the caption hidden and check whether its direction, timing and outcome stay readable.',
    evidence:r.category==='retired'?'retired':live[id]?.length?'observed':r.hook?'hook':r.formatted?'formatted':entries.every(e=>e.dynamic)?'runtime':'authored'};
});
const data={rows,liveFrameCount:rows.filter(r=>r.entries.some(e=>e.frame)).length,files:inv.scannedFiles,art:arts.outcomes.length,cast:arts.outcomes.filter(x=>x.casts>0).length,
  absent:arts.outcomes.filter(x=>!x.casts),zones:zones.visited,monsters:zones.monsters,limitations:inv.limitations,
  field:'data:image/webp;base64,'+fs.readFileSync(path.join(input,'field.webp')).toString('base64'),
  frames:read(input,'combo-frames.json')};
for(const file of fs.readdirSync(input).filter(f=>f.endsWith('.encounter.json'))) addEncounter(data,read(input,file));
for(const file of fs.readdirSync(input).filter(f=>f.endsWith('.motion.json')))addMotion(data,read(input,file));
writeReview(data);
console.log(rows.length+' review entries, '+Object.keys(live).length+' seen in play, '+Object.keys(ink).length+' lettering samples.');
