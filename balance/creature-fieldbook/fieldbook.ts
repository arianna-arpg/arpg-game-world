import {glyphs,looks,originalFaceStudies,originalFaceGlyphs} from './anatomy';
import {wickling} from './wickling';
import {fieldNotes} from './creatures';
import {drawings,study,faceRevisions,forms,type Artwork} from './expansion';
import {LOOKS} from '../../src/data/looks';
import {registerShippedGlyph,PART_PAINTERS,lookPalette,type LookDef} from '../../src/render/vis/parts';
import {paintPortrait,portraitSubjectOf,type PortraitDefLike} from '../../src/render/vis/portrait';

interface Entry {id:string;radius:number;previousRadius:number;preGiantRadius?:number;name:string;family:string;group:string;role:string;habitat:string;tell:string;response:string;temperament:string;review:boolean}
interface Row {id:string;name:string;faction:string;status:string;visual:string;review:boolean}
interface Book {goblin:PortraitDefLike & {look:string};warrior:{look:string;color:string};creatures:Entry[];variants:Entry[]; ledger:Row[];labels:Record<string,string>;thumbnails:Record<string,string>}
type Edition='before'|'after';
type FaceView=Edition|'compare';
interface Visual {def:PortraitDefLike;look:LookDef}
const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const input=(id:string)=>el<HTMLInputElement>(id);
const titleCase=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
const approved=new Map(fieldNotes.map(note=>[note.creature.id,note]));
const featured=['empyrean_dawncoil','bracken_owlbear','fauna_cistern_longneck','ashbeak_griffon','sunfen_boughdraw',
  'deepsea_hammerhead_bulwark','fauna_sailsilk_pegasus','pall_procession','gutterwing_gargoyle','fungal_inkcowl_creeper',
  'fauna_figmantle_hornbill','empyrean_alabaster','deepsea_octopus_tideoracle','slatehook_reaver','hushseed_skitter'];
const formFeatured=['orc_pathfinder','kobold_shield_guard','sunfen_boughdraw','quietplate_sentinel','empyrean_eastgate_aegis',
  'deepsea_hammerhead_bulwark','vaultsilk_drider','orc_pit_brawler','fenwick_novice','barrowhorn_minotaur',
  'thornstitch_poppet','hush_lantern_guide','kobold_ember_shaman','ashkneeler','sunfen_raincall_cantor'];
const pageSize=15;
// World.makePlayerSeat and the regular single-player Renderer camera.
const warriorRadius=15,gameZoom=1.3;
const bands=[
  {label:'Tiny',limit:10},{label:'Small',limit:14},{label:'Player-sized',limit:18},
  {label:'Large',limit:25},{label:'Huge',limit:44},{label:'Gargantuan',limit:69},{label:'Colossal',limit:Infinity}
];
const sizeOf=(row:Entry)=>bands.find(band=>row.radius<=band.limit)!.label;
const relativeSize=(r:number)=>Number((r/warriorRadius).toFixed(2))+'×';
const giantFeatured=['stormcoil_behir','cinderhook_wyvern','fauna_inkfold_manta','mirecrown_hydra',
  'hushgate_behemoth','fauna_cistern_longneck','rimeplate_remorhaz','empyrean_crownless_atlas',
  'sunkenmind_aboleth','fauna_thunderhead_roc','bogreach_froghemoth','fauna_windpipe_leviathan'];
const reviewSections=['faces','forms','giants'];
const scaleFeatured=['fauna_honeycap_bumblebee','kobold_spear_scout','orc_pathfinder','orc_pit_brawler','stormcoil_behir','cinderhook_wyvern','mirecrown_hydra','fauna_windpipe_leviathan',
  'fauna_sweetpea_pocket_drake','bramblebrush_fox','bracken_owlbear','hollow_vigil_colossus','fauna_thunderhead_roc',
  'fauna_mosaic_clamstride','deepsea_lionfish_thorncaller','deepsea_hammerhead_bulwark','fauna_inkfold_manta','empyrean_crownless_atlas'];

async function openBook(){
  const bytes=Uint8Array.from(atob(el('data').textContent!.trim()),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const book:Book=await new Response(stream).json();
  el('data').remove();
  const variants=new Set(book.variants.map(row=>row.id));
  const byId=new Map([...book.creatures,...book.variants].map(c=>[c.id,c]));
  const entries=[...new Set([...featured.filter(id=>byId.has(id)),...byId.keys()])].map(id=>byId.get(id)!);
  const approvedIds=new Set(approved.keys());
  const scaleOrder=[...new Set([...scaleFeatured,...entries.map(row=>row.id)])].map(id=>byId.get(id)!);
  const giantOrder=[...new Set([...giantFeatured.map(id=>byId.get(id)!),...entries])].filter(row=>row.preGiantRadius);
  const formOrder=[...new Set([...formFeatured,...Object.keys(forms)])].map(id=>byId.get(id)!);
  const warrior:Visual={def:{...book.warrior,shape:'oval',radius:warriorRadius},look:LOOKS[book.warrior.look]};
  const goblin:Visual={def:book.goblin,look:LOOKS[book.goblin.look]};
  el('goblin-size').textContent=relativeSize(book.goblin.radius);
  const size=el<HTMLSelectElement>('size'),order=el<HTMLSelectElement>('order');
  for(const band of bands)size.add(new Option(band.label,band.label));
  const encounter=el<HTMLCanvasElement>('encounter');
  let atScale=false;
  Object.assign(LOOKS,looks);
  PART_PAINTERS.fieldbook_wickling=wickling;
  LOOKS.fieldbook_wickling={parts:[{kind:'fieldbook_wickling'}]};
  for(const [key,g] of Object.entries({...glyphs,...originalFaceGlyphs}))registerShippedGlyph(key,g);
  for(const [id,{look}] of Object.entries(originalFaceStudies))LOOKS['fieldbook_face_'+id]=look;

  let selected=entries[0],visible=entries,page=0,silhouette=false,clock=0,frame=0,linkTimer=0;
  let view:FaceView='compare',detail=false;
  const grid=el('roster'),hero=el<HTMLCanvasElement>('portrait'),actual=el<HTMLCanvasElement>('actual');
  const priorHero=el<HTMLCanvasElement>('prior-portrait'),priorActual=el<HTMLCanvasElement>('prior-actual');
  const cards=new Map<string,HTMLButtonElement>();
  const scene=document.querySelector<HTMLElement>('.scene')!;
  const studies=new Map<string,Visual>();
  // Each review compares adjacent editions. The face filter retains the
  // earlier head-only pass even when the whole body has since been redrawn.
  const orderedEntries=()=>pass.value==='giants'?giantOrder:pass.value==='forms'?formOrder:atScale?scaleOrder:entries;
  const comparingForm=(row:Entry)=>!!forms[row.id]&&pass.value!=='faces';
  function artwork(row:Entry,before:boolean):Artwork{
    if(comparingForm(row))return before?'faces':'after';
    return before?'before':'faces';
  }
  function visual(row:Entry,edition:Artwork='after'):Visual{
    if(row.id==='wickling')return {
      def:{shape:'circle',look:'fieldbook_wickling',radius:row.radius,color:'#efd291'},look:LOOKS.fieldbook_wickling
    };
    const note=approved.get(row.id);
    if(note&&!(edition==='after'&&forms[row.id])){
      const revised=edition!=='before'&&originalFaceStudies[row.id];
      if(revised)return {def:{...note.creature,look:'fieldbook_face_'+row.id},look:revised.look};
      return {def:note.creature,look:looks[row.id]};
    }
    const key='fieldbook2_'+row.id+'_'+(edition==='after'&&forms[row.id]?'form':
      edition==='before'&&faceRevisions[row.id]?'before':'faces');
    const cached=studies.get(key);
    if(cached)return cached;
    const {look,glyphs,radius,color}=study(row.id,edition);
    for(const [part,glyph] of Object.entries(glyphs)){
      if(!PART_PAINTERS[part])registerShippedGlyph(part,glyph);
    }
    LOOKS[key]=look;
    const result={def:{shape:'oval' as const,radius,color,look:key},look};
    studies.set(key,result);return result;
  }
  function drawActor(ctx:CanvasRenderingContext2D,radius:number,{def,look}:Visual,phase:number,focus?:[number,number]){
    const pal=lookPalette(def.color,def.material);
    ctx.save();ctx.rotate(-.28);
    if(focus)ctx.translate(-focus[0]*radius,-focus[1]*radius);
    const wind=Math.sin(Math.PI*Math.min(1,phase/.6));
    const strike=phase>.56?Math.sin(Math.PI*(phase-.56)/.44)**2:0;
    for(const spec of [...look.parts,...(look.live??[])]){
      ctx.save();const j=spec.action;
      if(j){
        ctx.translate(radius*(j.pivotX+(j.reach??0)*strike),radius*j.pivotY);
        ctx.rotate(j.windTurn*wind+j.strikeTurn*strike);
        ctx.translate(-radius*j.pivotX,-radius*j.pivotY);
      }
      PART_PAINTERS[spec.kind](ctx,radius,spec,pal,phase*1.7);
      ctx.restore();
    }
    ctx.restore();
  }
  function tint(canvas:HTMLCanvasElement){
    if(!silhouette)return;
    const ctx=canvas.getContext('2d')!;
    ctx.save();ctx.globalCompositeOperation='source-in';ctx.fillStyle='#bbc4ae';
    ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore();
  }
  function paintPortraitView(canvas:HTMLCanvasElement,radius:number,subject:Visual,focus?:[number,number]){
    const ctx=canvas.getContext('2d')!;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.save();ctx.translate(canvas.width/2,canvas.height/2);
    drawActor(ctx,radius,subject,clock,focus);ctx.restore();tint(canvas);
  }
  // Game views draw in world units. Only the enlarged artwork and portrait
  // cards use framing that depends on a species' individual outline.
  function gameBody(canvas:HTMLCanvasElement,subject:Visual,phase:number,radius=subject.def.radius,x=canvas.width/2){
    const ctx=canvas.getContext('2d')!;
    ctx.save();ctx.translate(x,canvas.height/2);ctx.scale(gameZoom,gameZoom);
    drawActor(ctx,radius,subject,phase);ctx.restore();
  }
  function inset(canvas:HTMLCanvasElement,subject:Visual){
    const margin=(subject.def.look==='empyrean_opal_lancer'||forms[selected.id])?4:3.2;
    const side=Math.max(84,Math.ceil(subject.def.radius*gameZoom*margin));
    if(canvas.width!==side)canvas.width=canvas.height=side;
    canvas.getContext('2d')!.clearRect(0,0,side,side);
    gameBody(canvas,subject,clock);tint(canvas);
  }
  function paint(){
    if(atScale){
      const subject=visual(selected);
      encounter.getContext('2d')!.clearRect(0,0,encounter.width,encounter.height);
      // Fixed world scale and centers across the entire book. The old and
      // new columns have room for the largest outline in each edition.
      const prior=pass.value==='forms'?visual(selected,'faces'):subject;
      gameBody(encounter,prior,clock,comparisonRadius(),120);
      gameBody(encounter,goblin,0,book.goblin.radius,280);
      gameBody(encounter,warrior,0,warriorRadius,360);
      gameBody(encounter,subject,clock,subject.def.radius,650);
      tint(encounter);
      return;
    }
    const form=comparingForm(selected),revision=faceRevisions[selected.id];
    const focus=detail&&!form?revision?.focus:undefined;
    const current=visual(selected,artwork(selected,view==='before'));
    // Leave clearance for the Opal Lancer's long offhand thrust at full reach.
    const fullScale=selected.id==='empyrean_opal_lancer' ? .255 : form ? .26 : .30;
    const radius=hero.width*(focus ? .86 : fullScale);
    paintPortraitView(hero,radius,current,focus);inset(actual,current);
    if((form||revision)&&view==='compare'){
      const prior=visual(selected,artwork(selected,true));
      paintPortraitView(priorHero,radius,prior,focus);inset(priorActual,prior);
    }
  }
  function syncFaceControls(){
    const form=comparingForm(selected),revised=form||!!faceRevisions[selected.id],split=revised&&view==='compare';
    el('detail').hidden=form;
    el('face-tools').hidden=atScale||!revised;el('prior-view').hidden=!split;
    el('stage').classList.toggle('split',split);
    el('view-label').hidden=!revised;el('view-label').textContent=view==='before'?'Before':'After';
    for(const mode of ['before','after','compare'])el(mode).setAttribute('aria-pressed',String(view===mode));
    el('detail').setAttribute('aria-pressed',String(detail));
  }
  function fact(label:string,value:string){
    if(!value)return;
    const term=document.createElement('dt'),detail=document.createElement('dd');
    term.textContent=label;detail.textContent=value;el('facts').append(term,detail);
  }
  function linkSelection(){
    // Coalesce rapid keyboard searches so Chromium keeps the final deep link.
    clearTimeout(linkTimer);
    linkTimer=window.setTimeout(()=>{
      const section=(atScale?'scale/':'')+(reviewSections.includes(pass.value)?pass.value+'/':'');
      history.replaceState(null,'','#'+section+selected.id);
    },120);
  }
  function comparisonRadius(){
    if(pass.value==='forms')return visual(selected,'faces').def.radius;
    if(pass.value==='giants')return selected.preGiantRadius!;
    return selected.previousRadius;
  }
  function syncEdition(){
    const row=selected;
    el('edition').textContent=atScale?sizeOf(row):variants.has(row.id)?'Alternate study':comparingForm(row)?'Humanoid redraw':faceRevisions[row.id]?'Face redraw':approved.has(row.id)?'Approved study':'New 2D study';
    el('old-label').textContent=pass.value==='forms'?'Prior art':pass.value==='giants'?'Prior size':'Original size';
    el('old-size').textContent=relativeSize(comparisonRadius());
    el('new-size').textContent=relativeSize(row.radius);
    syncFaceControls();paint();
  }
  function select(row:Entry){
    cancelAnimationFrame(frame);clock=0;selected=row;
    linkSelection();
    const note=approved.get(row.id);
    scene.hidden=false;
    cards.forEach((button,id)=>button.setAttribute('aria-current',String(id===row.id)));
    el('group').textContent=titleCase(note?.group||row.group)+(row.review?' · Faction under review':'');
    el('name').textContent=row.name;el('role').textContent=note?.role||row.role;
    el('tell').textContent=note?.tell||row.tell||row.response;
    el('facts').replaceChildren();
    fact('Habitat',note?.habitat||row.habitat);
    if(note)fact('Draft kit',note.creature.skills.map(s=>book.labels[s]).join(' · ')||'No attack skills');
    else if(row.tell)fact('Response',row.response);

    el('pose-label').textContent='Resting pose';input('scrub').value='0';
    const img=el<HTMLImageElement>('reference');img.src=book.thumbnails[row.id];img.alt=row.name+' · source model';
    syncEdition();
  }
  function renderPage(){
    grid.replaceChildren();cards.clear();
    const start=page*pageSize,end=Math.min(start+pageSize,visible.length);
    for(const row of visible.slice(start,end)){
      const b=document.createElement('button'),c=document.createElement('canvas');
      const name=document.createElement('strong'),family=document.createElement('small');
      b.className='card';b.dataset.id=row.id;b.setAttribute('aria-current',String(row.id===selected.id));
      b.dataset.face=String(!!faceRevisions[row.id]);b.dataset.form=String(!!forms[row.id]);
      name.textContent=row.name;
      if(atScale){
        // Allocate more space to the largest actors without changing zoom.
        const wide=row.radius>60;
        b.classList.toggle('wide',wide);
        c.width=wide?500:250;
        c.height=row.radius>115?448:wide?284:row.radius>42?224:174;
        gameBody(c,visual(row),0);
        const ratio=document.createElement('b');ratio.textContent=relativeSize(row.radius);
        family.append(sizeOf(row)+' · ',ratio);
      }else{
        c.width=c.height=174;
        const {def}=visual(row,artwork(row,view==='before'));
        paintPortrait(c,portraitSubjectOf({...def,portrait:{facing:-.28}}),{size:c.width/2});
        family.textContent=titleCase(row.group);
      }
      b.append(c,name,family);b.onclick=()=>select(row);cards.set(row.id,b);grid.append(b);
    }
    el('range').textContent=visible.length?(start+1)+'–'+end+' of '+visible.length+' creatures':'No matching creatures';
    el<HTMLButtonElement>('previous').disabled=page===0;el<HTMLButtonElement>('next').disabled=end===visible.length;
  }
  const family=el<HTMLSelectElement>('family'),pass=el<HTMLSelectElement>('pass');
  pass.add(new Option('Face redraws ('+Object.keys(faceRevisions).length+')','faces'),1);
  pass.add(new Option('Humanoid redraws ('+Object.keys(forms).length+')','forms'),1);
  pass.add(new Option('Larger creatures ('+giantOrder.length+')','giants'),1);
  pass.add(new Option('Alternate studies ('+variants.size+')','variants'));
  function matchesPass(row:Entry){
    if(pass.value==='variants')return variants.has(row.id);
    if(pass.value==='giants')return !!row.preGiantRadius;
    if(pass.value==='forms')return !!forms[row.id];
    if(pass.value==='faces')return !!faceRevisions[row.id];
    if(pass.value==='approved')return approvedIds.has(row.id);
    if(pass.value==='new')return !approvedIds.has(row.id)&&!variants.has(row.id);
    return true;
  }
  for(const f of [...new Set(entries.map(r=>r.family))].sort())family.add(new Option(titleCase(f),f));
  function setView(scale:boolean){
    atScale=scale;
    el('artwork').setAttribute('aria-pressed',String(!scale));
    el('game-scale').setAttribute('aria-pressed',String(scale));
    el('stage').hidden=scale;el('scale-stage').hidden=!scale;
    size.hidden=order.hidden=!scale;
    el('lineup-title').textContent=scale?'Shared scale':'Review lineup';
    grid.classList.toggle('at-scale',scale);
    scene.classList.toggle('game-view',scale);
  }
  function filter(keepSelection=false){
    const q=input('search').value.trim().toLowerCase();
    visible=orderedEntries().filter(r=>(!family.value||family.value===r.family)&&matchesPass(r)
      &&(!atScale||!size.value||sizeOf(r)===size.value)
      &&[r.name,r.id,r.group,r.family,r.role].some(v=>v.toLowerCase().includes(q)));
    if(atScale&&order.value){
      const direction=order.value==='large'?-1:1;
      visible.sort((a,b)=>direction*(a.radius-b.radius)||a.name.localeCompare(b.name));
    }
    const index=keepSelection?visible.indexOf(selected):-1;
    page=index<0?0:Math.floor(index/pageSize);
    if(!visible.length)scene.hidden=true;
    else if(index>=0){scene.hidden=false;linkSelection();syncEdition();}
    else select(visible[0]);
    renderPage();
  }
  input('search').oninput=family.onchange=size.onchange=order.onchange=()=>filter();
  pass.onchange=()=>{
    if(pass.value==='giants')setView(true);
    filter(true);
  };
  el('artwork').onclick=()=>{setView(false);filter(true);};
  el('game-scale').onclick=()=>{setView(true);filter(true);};
  for(const mode of ['before','after','compare'] as const){
    el(mode).onclick=()=>{
      const changeCards=(view==='before')!==(mode==='before');
      view=mode;syncFaceControls();if(changeCards)renderPage();paint();
    };
  }
  el('detail').onclick=()=>{detail=!detail;syncFaceControls();paint();};
  el('previous').onclick=()=>{if(page>0){page--;renderPage();select(visible[page*pageSize]);}};
  el('next').onclick=()=>{if((page+1)*pageSize<visible.length){page++;renderPage();select(visible[page*pageSize]);}};
  el('silhouette').onclick=()=>{
    silhouette=!silhouette;el('silhouette').setAttribute('aria-pressed',String(silhouette));paint();
  };
  function pose(value:number){
    clock=value;input('scrub').value=String(Math.round(clock*100));
    el('pose-label').textContent=clock===0||clock>=1?'Resting pose':clock<.56?'Windup':'Response pose';paint();
  }
  input('scrub').oninput=()=>{cancelAnimationFrame(frame);pose(Number(input('scrub').value)/100);};
  el('play').onclick=()=>{
    cancelAnimationFrame(frame);const start=performance.now();
    function advance(now:number){
      pose(Math.min(1,(now-start)/1700));
      if(clock<1)frame=requestAnimationFrame(advance);
    }
    frame=requestAnimationFrame(advance);
  };
  const dialog=el<HTMLDialogElement>('coverage');
  function locate(row:Entry,section=''){
    input('search').value='';family.value='';pass.value=section;
    size.value=order.value='';
    visible=orderedEntries().filter(matchesPass);
    page=Math.floor(visible.indexOf(row)/pageSize);renderPage();select(row);
  }
  function filterLedger(){
    const q=input('query').value.trim().toLowerCase(),status=el<HTMLSelectElement>('status').value;
    const rows=book.ledger.filter(r=>(!status||r.visual===status)&&[r.name,r.id,r.faction].some(v=>v.toLowerCase().includes(q)));
    el('count').textContent=rows.length+' identities';const list=document.createDocumentFragment();
    for(const r of rows){
      const tr=document.createElement('tr'),n=document.createElement('td'),f=document.createElement('td'),v=document.createElement('td');
      const study=byId.get(r.id);
      if(study){
        const b=document.createElement('button');b.textContent=r.name;b.onclick=()=>{dialog.close();locate(study);};n.append(b);
      }else n.textContent=r.name;
      f.textContent=titleCase(r.faction)+(r.review?' (under review)':'');v.textContent=r.visual;tr.append(n,f,v);list.append(tr);
    }
    el('records').replaceChildren(list);
  }
  const newCount=Object.keys(drawings).length;
  el('summary').textContent=book.creatures.length+' of '+book.creatures.length+' current additions have 2D review art. '+newCount+' new studies and '+approved.size+' approved studies. Alternate art is listed under existing counterparts.';
  el('ledger').onclick=()=>{filterLedger();dialog.showModal();};
  el('close').onclick=()=>dialog.close();input('query').oninput=filterLedger;el('status').onchange=filterLedger;
  function openLink(){
    const segments=location.hash.slice(1).split('/');
    setView(segments[0]==='scale');
    if(atScale)segments.shift();
    const section=segments[0];
    const linked=byId.get(segments[reviewSections.includes(section)?1:0]);
    if(section==='giants')locate(linked?.preGiantRadius?linked:giantOrder[0],section);
    else if(section==='forms')locate(linked&&forms[linked.id]?linked:byId.get('orc_pathfinder')!,section);
    else if(section==='faces')locate(linked&&faceRevisions[linked.id]?linked:byId.get('fauna_sweetpea_pocket_drake')!,section);
    else locate(linked||(atScale?byId.get('fauna_windpipe_leviathan')!:entries[0]));
  }
  window.addEventListener('hashchange',openLink);openLink();
  el('loading').hidden=true;
}
openBook().catch(error=>{el('loading').textContent='Could not open this fieldbook: '+error.message;console.error(error);});
