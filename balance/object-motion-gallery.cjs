// node balance/object-motion-gallery.cjs <current report> <output.html> [before report]
const fs = require('node:fs');
const assert = require('node:assert/strict');
const [currentFile, outputFile, beforeFile] = process.argv.slice(2);
if (!currentFile || !outputFile) throw Error('Supply the motion report and destination HTML path.');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const now = read(currentFile), old = beforeFile && read(beforeFile);
const key = r => JSON.stringify([r.group,r.family,r.id]);
const earlier = new Map(old?.rows.map(r => [key(r),r]));
if (old) {
  assert.deepEqual(old.clocks,now.clocks);
  for (const prop of ['fps','frames','width','height']) assert.equal(old[prop],now[prop]);
}
const rows = (now.rows??[]).map(r => {
  const before=earlier.get(key(r)), channels=[];
  if (r.poses>1) channels.push('Object motion');
  if (r.rider) channels.push('Track travel');
  if (r.breakable) channels.push('Break response');
  if (r.light) channels.push('Changing light');
  if (!channels.length) channels.push('Still in this pose');
  const changed=before ? (before.hashes.some((h,i)=>h!==r.hashes[i])) : null;
  return {id:r.id,family:r.family,group:r.group,poses:r.poses,channels,changed};
});
const clips=now.studies?.map(s=>({
  id:s.scenery,family:s.label,after:s.images[2],before:s.images[0],scenery:s.images[1],
  previous:s.previous,note:s.note,label:s.label+' · '+s.scenery.replaceAll('_',' '),
})) ?? now.strips.map(s=>{
  const reference=old?.strips.find(a=>a.id===s.id && a.family===s.family);
  return {id:s.id,family:s.family,after:s.image,before:reference?.image};
});
const forest=now.inPlay;
const scenes=now.scenes ?? (now.studies ? [] : [{label:'Glitter hoard · approach and release',...forest},
  ...now.releases.filter(r=>r.image).map(r=>({label:({
    timber_stack:'Timber stack · the chock gives way',slag_ladle:'Slag ladle · the load spills',
    ridge_boulder:'Ridge boulder · the wedge breaks',bone_chandelier:'Bone chandelier · the shackle parts',
    rime:'Rime waystone · chip and shatter',bonewax:'Bonewax waystone · chip and shatter',
    briar:'Briar waystone · snap and shed',slag:'Slag waystone · cracking and venting',
    lattice:'Lattice waystone · split crystal',
  })[r.id]??r.id,...r}))]);
const data=JSON.stringify({rows,clips,scenes,heading:now.heading,frames:now.frames,fps:now.fps,w:now.width,h:now.height,
  matched:!!old,clocks:now.clocks?.length,summary:now.summary}).replaceAll('<','\\u003c');
const html=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hollow Wake · Object motion</title>
<style>
:root{color-scheme:dark;font:16px/1.5 Inter,"Segoe UI",sans-serif;background:#171c1b;color:#eee9dd}
*{box-sizing:border-box}body{max-width:1050px;margin:auto;padding:clamp(16px,4vw,46px)}
h1,h2{font-family:Georgia,serif;font-weight:normal;line-height:1.16}h1{font-size:clamp(32px,6vw,54px);margin:0 0 8px}
h2{margin:0 0 14px;font-size:29px}p{color:#bfc4b9;margin:6px 0 18px}section{padding:24px 0;border-top:1px solid #424840}
.toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px;margin-bottom:13px}
select,button,input{font:inherit;color:inherit;background:#262d29;border:1px solid #596459;border-radius:5px;padding:5px 9px;max-width:100%}
button{cursor:pointer}.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));gap:14px}
figure{margin:0}figcaption{color:#e3c996;margin:3px 0}canvas{display:block;width:100%;background:#141712;border-radius:4px}
#scene{max-width:600px}input[type=range]{flex:1;min-width:115px;accent-color:#d9b778}.playback{max-width:600px;margin-top:10px}
summary{cursor:pointer;color:#e3c996}details{padding:10px 0}details .toolbar{margin-top:18px}
.table{overflow:auto;max-height:42vh}table{width:100%;border-collapse:collapse;font-size:14px}td,th{text-align:left;padding:5px 9px;border-bottom:1px solid #39423b}th{background:#242c26;position:sticky;top:0}
.toolbar label,figure{min-width:0;max-width:100%}
.toolbar label[hidden]{display:none}
@media(max-width:550px){.panels{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .covers:not(.archived) #original{order:1;grid-column:1/-1;width:calc(50% - 4px);justify-self:center}
  .archived .panels{grid-template-columns:repeat(3,minmax(0,1fr))}
  .toolbar label{display:flex;flex-direction:column;align-items:flex-start;gap:4px;width:100%}}
</style>
<h1>Hollow Wake · Object motion</h1><p id="summary"></p>
<section id="encounters"><h2>In the zone</h2><div class="toolbar"><label>Encounter <select id="scenes"></select></label></div>
<canvas id="scene" aria-label="Recorded encounter with game time advancing"></canvas>
<div class="toolbar playback"><button id="run"></button><input type="range" id="at" min="0" value="0" aria-label="Encounter frame"><output id="clock"></output></div></section>
<section id="studies"><h2>Material studies</h2><div class="toolbar"><label>Object <select id="clips"></select></label>
<label id="viewChoice" hidden>Compare <select id="artView"><option value="scenery">Local scenery</option><option value="activity">Usual activity</option></select></label></div>
<div class="panels"><figure id="original"><figcaption>Before</figcaption><canvas id="before"></canvas></figure>
<figure id="ordinary" hidden><figcaption>Ordinary local scenery</figcaption><canvas id="local"></canvas></figure>
<figure><figcaption id="afterLabel">After</figcaption><canvas id="after"></canvas></figure></div>
<p id="note" hidden></p>
<div class="toolbar playback"><button id="studyRun"></button><input type="range" id="studyAt" min="0" value="0" aria-label="Comparison frame"><output id="studyClock"></output></div></section>
<section id="audit"><details><summary>Search the full motion audit</summary>
<p>Each object was sampled at a fixed position. The notes also identify separate lighting, break responses and travel along tracks.</p>
<div class="toolbar"><input type="search" id="find" placeholder="Object or family" aria-label="Search the catalog"><select id="filter" aria-label="Filter results"><option>All appearances</option></select><output id="count"></output></div>
<div class="table"><table><thead><tr><th>Object</th><th>Family</th><th>Observed or registered motion</th></tr></thead><tbody id="list"></tbody></table></div></details></section>
<script type="application/json" id="data">`+data+`</script><script>
'use strict';
const D=JSON.parse(document.getElementById('data').textContent), by=id=>document.getElementById(id);
if(D.heading){document.title=D.heading;document.querySelector('h1').textContent=D.heading}
const label=s=>s.replaceAll('_',' ').replace(/^./,c=>c.toUpperCase());
by('summary').textContent=D.summary || D.rows.length.toLocaleString()+' appearances sampled at '+D.clocks+' times'+(D.matched?' · '+D.rows.filter(r=>r.changed).length+' changed appearances':'');
by('encounters').hidden=!D.scenes.length;by('audit').hidden=!D.rows.length;
if(D.clips[0]?.scenery){
  document.body.classList.add('covers');by('encounters').before(by('studies'));
  by('studies').querySelector('h2').textContent='Side by side';
}
const archived=D.clips.some(c=>c.previous);
by('viewChoice').hidden=!archived;document.body.classList.toggle('archived',archived);
function menu(id,items){items.forEach((text,i)=>by(id).add(new Option(text,String(i))))}
menu('scenes',D.scenes.map(s=>s.label));menu('clips',D.clips.map(s=>s.label || label(s.id)+' · '+label(s.family)));
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function player(select,button,range,output,build) {
  let play=!reduce, frame=0, stamp=0, current=null, revision=0, images=[];
  function draw(){if(!current)return;images.forEach(([canvas,img])=>{
    const {w,h}=current,at=img.width===w?0:frame;
    canvas.getContext('2d').drawImage(img,at%8*w,Math.floor(at/8)*h,w,h,0,0,w,h);
  });range.value=frame;output.textContent=(frame/current.fps).toFixed(1)+' s';}
  function toggle(v){play=v;button.textContent=play?'Pause':'Play';stamp=0}
  async function choose(){
    const version=++revision,next=build(+select.value);current=null;images=[];
    const loaded=await Promise.all(next.targets.map(async ([canvas,src])=>{
      const img=new Image();img.src=src;await img.decode();return [canvas,img];
    }));if(version!==revision)return;current=next;images=loaded;
    images.forEach(([c])=>{c.width=next.w;c.height=next.h});range.max=next.n-1;frame=0;stamp=0;draw();
  }
  function tick(t){if(play && current && !document.hidden){if(!stamp)stamp=t;
    const n=Math.floor((t-stamp)*current.fps/1000);if(n){frame=(frame+n)%current.n;stamp+=n*1000/current.fps;draw()}}
    requestAnimationFrame(tick)}
  document.addEventListener('visibilitychange',()=>{stamp=0});button.onclick=()=>toggle(!play);
  range.oninput=()=>{toggle(false);frame=+range.value;draw()};select.onchange=choose;
  toggle(play);choose();requestAnimationFrame(tick);
}
if(D.scenes.length)player(by('scenes'),by('run'),by('at'),by('clock'),i=>{const s=D.scenes[i];
  return {w:s.width,h:s.height,n:s.frames,fps:s.fps,targets:[[by('scene'),s.image]]}});
player(by('clips'),by('studyRun'),by('studyAt'),by('studyClock'),i=>{const s=D.clips[i];
  const usual=by('artView').value==='activity';
  by('original').querySelector('figcaption').textContent=s.scenery?'Usual activity':({glitter_fallen_log:'Ordinary fallen log',glitter_field_rock:'Ordinary field rock'})[s.id]||'Before';
  by('ordinary').querySelector('figcaption').textContent='Ordinary local scenery';
  by('ordinary').hidden=!s.scenery;by('original').hidden=!s.before;by('afterLabel').textContent=s.scenery?'Disguised activity':s.before?'After':'Current';
  by('note').hidden=!s.note;by('note').textContent=s.note||'';
  if(s.previous){
    const subject=usual?'usual activity':'local scenery';
    by('original').querySelector('figcaption').textContent='Earlier '+subject;
    by('ordinary').querySelector('figcaption').textContent='Current '+subject;
    return {w:D.w,h:D.h,n:D.frames,fps:D.fps,targets:[[by('before'),usual?s.previous.original:s.previous.ordinary],
      [by('local'),usual?s.before:s.scenery],[by('after'),s.after]]};
  }
  return {w:D.w,h:D.h,n:D.frames,fps:D.fps,targets:[...(s.before?[[by('before'),s.before]]:[]),...(s.scenery?[[by('local'),s.scenery]]:[]),[by('after'),s.after]]}});
by('artView').onchange=()=>by('clips').onchange();
const filters=['Changed appearances','Object motion','Track travel','Break response','Changing light','Still in this pose'];
filters.filter(x=>D.matched||x!==filters[0]).forEach(s=>by('filter').add(new Option(s,s)));
function search(){const q=by('find').value.trim().toLowerCase().replaceAll('_',' '),f=by('filter').value;
  const matches=D.rows.filter(r=>(label(r.id)+' '+r.family+' '+r.group).toLowerCase().includes(q)
    && (f==='All appearances'||(f==='Changed appearances'?r.changed:r.channels.includes(f))));
  by('count').textContent=matches.length.toLocaleString()+' found';const list=document.createDocumentFragment();
  for(const r of matches){const tr=document.createElement('tr');for(const v of [label(r.id),r.family,r.channels.join(' · ')]){
    const td=tr.insertCell();td.textContent=v}list.append(tr)}by('list').replaceChildren(list)}
by('find').oninput=search;by('filter').onchange=search;search();
</script></html>`;
fs.writeFileSync(outputFile,html);
