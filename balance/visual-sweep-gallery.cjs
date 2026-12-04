// node balance/visual-sweep-gallery.cjs <output.html>
// Capture --visual-sweep-before and --visual-sweep first. Both use the game renderer.
const fs = require('node:fs');
const path = require('node:path');

const get = suffix => JSON.parse(fs.readFileSync(path.join(__dirname,'reports','visual-sweep'+suffix+'.json'),'utf8'));
const before = get('-before'), after = get('');
const key = r => JSON.stringify([r.group,r.group === 'World interactions' ? r.family : '',r.id]);
const previous = new Map(before.rows.map((r,i)=>[key(r),i]));
if (previous.size !== before.rows.length || new Set(after.rows.map(key)).size !== after.rows.length)
  throw Error('Ambiguous comparison key');
for (const field of ['width','height','columns','perSheet']) {
  if (before[field] !== after[field]) throw Error('Incompatible capture dimensions');
}
if (before.floor.sheet !== after.floor.sheet) throw Error('Floor differs between captures');
const rows = after.rows.map((r,i)=>{
  const j = previous.get(key(r));
  if (j === undefined) throw Error('New specimen needs a baseline: '+r.id);
  return {id:r.id,group:r.group,family:r.family,before:j,after:i,changed:r.hash!==before.rows[j].hash};
});
if (rows.length !== previous.size) throw Error('Baseline contains retired specimens');
const chosen = ['wheat','flax','harp_pillar','spire_of_dawn','pipe_organ','hide_rack','tavern_table',
  'bed','harvest_aetherbloom','harvest_amberbole','spore_pod','pit_entrance','landmass','ruin_dart',
  'rime_bumper','bombardier_beetle','bone_colossus','bandit_bruiser'];
const data = JSON.stringify({w:after.width,h:after.height,cols:after.columns,per:after.perSheet,
  sheets:[before.sheets,after.sheets],rows,chosen}).replaceAll('<','\\u003c');
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Hollow Wake · Art comparison</title><style>
:root{color-scheme:dark;font:16px "Segoe UI",sans-serif;background:#151a19;color:#deded2}*{box-sizing:border-box}
body{max-width:1240px;margin:auto;padding:clamp(16px,3vw,42px)}h1{font:normal clamp(29px,5vw,48px) Georgia,serif;color:#efe7ce;margin:0 0 8px}
p{margin:0 0 18px;color:#c3c7be}.tools,nav{display:flex;gap:12px;align-items:end;flex-wrap:wrap}
label{display:grid;gap:4px;color:#c9c7b7;font-size:.83rem}input,select,button{font:inherit;color:#eee9d9;background:#252c2a;border:1px solid #56615b;border-radius:4px;padding:7px 9px}
button:disabled{opacity:.42}input:focus-visible,select:focus-visible,button:focus-visible{outline:2px solid #e3c681}
nav{margin:18px 0;align-items:center}output{color:#d3caae;font-size:.93rem}
main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:13px}
article{border:1px solid #414b44;border-radius:5px;background:#202624;padding:10px}h2{font:normal 1.13rem Georgia,serif;margin:0 0 4px;text-transform:capitalize}
small,figcaption{color:#c2c7bd;font-size:.78rem}section{display:flex;margin-top:8px;gap:4px}figure{flex:1;min-width:0;margin:0}canvas{width:100%;height:auto;display:block}
figcaption{margin-top:3px}.empty{grid-column:1/-1}</style>
<h1>Hollow Wake art comparison</h1><p>Game captures on matching ground, at the same camera position and moment.</p>
<div class="tools"><label>View<select id="scope"><option value="selected">Selected examples</option><option value="changed">All revised artwork</option><option value="all">Entire catalog</option></select></label>
<label>Category<select id="group"><option value="">All categories</option></select></label>
<label>Find artwork<input id="query" type="search" placeholder="Name or visual family"></label></div>
<nav aria-label="Pages"><button id="prev">Previous</button><output id="count" aria-live="polite"></output><button id="next">Next</button></nav>
<main></main><script id="art" type="application/json">${data}</script><script>
const {w,h,cols,per,sheets,rows,chosen}=JSON.parse(document.querySelector('#art').textContent);
const el=id=>document.getElementById(id), main=document.querySelector('main'), images=new Map(), size=18;
let page=0, ticket=0;
for(const value of [...new Set(rows.map(r=>r.group))].sort())el('group').add(new Option(value,value));
function sheet(side,n){
  const id=side+'-'+n;
  if(!images.has(id)){const img=new Image();img.src=sheets[side][n];images.set(id,img.decode().then(()=>img));}
  return images.get(id);
}
const pretty=s=>s.replaceAll('_',' ');
async function paint(){
  const own=++ticket, mode=el('scope').value, group=el('group').value;
  const query=pretty(el('query').value.toLowerCase().trim());
  const matched=rows.filter(r=>(mode==='all'||(mode==='changed'?r.changed:chosen.includes(r.id)))&&
    (!group||r.group===group)&&pretty(r.id+' '+r.family).toLowerCase().includes(query));
  if(mode==='selected')matched.sort((a,b)=>chosen.indexOf(a.id)-chosen.indexOf(b.id));
  page=Math.max(0,Math.min(page,Math.ceil(matched.length/size)-1));
  el('prev').disabled=page===0; el('next').disabled=(page+1)*size>=matched.length;
  el('count').textContent=matched.length?(page*size+1)+'–'+Math.min((page+1)*size,matched.length)+' of '+matched.length:'0 matches';
  main.replaceChildren();
  for(const r of matched.slice(page*size,(page+1)*size)){
    const card=document.createElement('article'), title=document.createElement('h2'), info=document.createElement('small'), pair=document.createElement('section');
    title.textContent=pretty(r.id); info.textContent=r.group+' · '+r.family; card.append(title,info,pair); main.append(card);
    for(const [side,index] of [r.before,r.after].entries()){
      const fig=document.createElement('figure'), c=document.createElement('canvas'), label=document.createElement('figcaption');
      c.width=w;c.height=h;label.textContent=side?'After':'Before';c.setAttribute('aria-label',label.textContent+' '+pretty(r.id));
      fig.append(c,label);pair.append(fig);
      sheet(side,Math.floor(index/per)).then(img=>{
        if(own!==ticket)return;
        const slot=index%per;
        c.getContext('2d').drawImage(img,(slot%cols)*w,Math.floor(slot/cols)*h,w,h,0,0,w,h);
      }).catch(()=>{if(own===ticket)label.textContent='Image failed to load';});
    }
  }
  if(!matched.length){const p=document.createElement('p');p.className='empty';p.textContent='No artwork matches these filters.';main.append(p);}
}
for(const id of ['scope','group','query'])el(id).addEventListener('input',()=>{page=0;paint()});
el('prev').onclick=()=>{page--;paint()};el('next').onclick=()=>{page++;paint()};paint();
</script></html>`;
if (!process.argv[2]) throw Error('Supply a gallery output path');
fs.writeFileSync(process.argv[2],html);
console.log(rows.filter(r=>r.changed).length+' revised specimens in '+rows.length+' comparisons');
