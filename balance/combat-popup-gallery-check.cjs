// Check the portable report from a file URL. Capture a compact contact sheet from its original game frames.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {app,BrowserWindow}=require('electron'),{makeTempDir}=require('../scripts/temp-dir.cjs');
const output=path.join(__dirname,'reports','combat-popup-review');
app.setPath('userData',makeTempDir('hollow-popup-gallery-'));app.disableHardwareAcceleration();
async function inspect(sheetId, encounterPrefix){
  const results=$('encounterResults'),search=$('encounterSearch');
  if(document.querySelectorAll('.encounter').length!==1||document.querySelector('.encounter').id!==location.hash.slice(1))throw Error('Direct link did not mount exactly one encounter');
  const originalId=location.hash.slice(1);
  if(revisions.length>8){
    search.value='no-such-encounter-000';search.oninput();
    if(results.children.length||!$('encounterNext').disabled)throw Error('Empty library search');
    search.value='';search.oninput();$('encounterNext').click();
    if(results.children.length>8||$('encounterPrev').disabled)throw Error('Unbounded encounter library');
    const target=[...results.children].find(a=>a.hash!=='#'+originalId);
    const nextId=target.hash.slice(1);target.click();
    if(activeId!==nextId)throw Error('Library link failed');
    const move=step=>new Promise(resolve=>{window.addEventListener('hashchange',()=>setTimeout(resolve,0),{once:true});history.go(step);});
    await move(-1);if(activeId!==originalId)throw Error('Back lost encounter');
    await move(1);if(activeId!==nextId)throw Error('Forward lost encounter');
    const seek=$('encounterStage').querySelector('input[type=range]');
    if(seek){const pending=seek.oninput();selectEncounter(originalId);await pending;}
    if(document.querySelectorAll('.encounter').length!==1)throw Error('Leaked viewer');
  }
  const figures=[...document.querySelectorAll('#frames figure')];
  await Promise.all(figures.map(f=>f.querySelector('img').decode()));
  const byTitle=title=>figures.find(f=>f.textContent===title);
  const ordered=['Opening route','After the first beat','Missed beat','Controller bindings','Four inscriptions on legendary Cleave','Ten-charge route'].map(byTitle);
  const canvas=document.createElement('canvas');canvas.width=900;canvas.height=358;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#111919';ctx.fillRect(0,0,900,358);
  for(const [i,f] of ordered.entries()){
    const x=(i%3)*300,y=Math.floor(i/3)*179;
    ctx.drawImage(f.querySelector('img'),x,y);ctx.fillStyle='#e5d9c1';ctx.font='14px Verdana';
    ctx.fillText(f.textContent,x+9,y+168);
  }
  if($('words').textContent!=='Charged') throw Error('Missing retired comparison');
  $('variant').value='1';$('variant').onchange();
  if($('words').textContent!=='Reserve charge')throw Error('Variant did not advance');
  let count=0;
  for(const kind of [...$('route').options].map(o=>o.value).filter(Boolean)){
    $('route').value=kind;filter();
    do {
      for(const btn of $('list').querySelectorAll('button')){
        btn.click();if($('detail').hidden||!$('origin').textContent||!$('cue').textContent)throw Error('Missing detail');
        if(kind==='floater' && !$('ink').getAttribute('src')?.startsWith('media/'))throw Error('Missing native specimen');
        count++;
      }
      if($('next').disabled)break;
      $('next').click();
    } while(true);
  }
  $('route').value='';$('search').value='causeway is failing';filter();
  if(!result.length || !$('words').textContent.includes('causeway'))throw Error('Hazard search');
  $('search').value='';$('evidence').value='observed';filter();
  if(!result.length||result.some(r=>r.evidence!=='observed'))throw Error('Observed filter');
  if(d.liveFrameCount){
    const entry=d.rows.find(r=>r.entries.some(v=>v.frame));showEntry(entry);
    $('variant').value=String(entry.entries.findIndex(v=>v.frame));$('variant').onchange();
    if($('view').hidden||!$('caption').textContent.includes('Captured'))throw Error('Missing encounter frame');
    $('view').click();if($('ink').hidden)throw Error('Native lettering switch');
  }
  if(count!==d.rows.length)throw Error('Unlisted source sites '+count+'/'+d.rows.length);
  let encounterSheet;
  const prefixes=encounterPrefix?.split(',')??[];
  const encounters=(d.encounterReviews??[]).filter(r=>!prefixes.length || prefixes.some(prefix=>r.id.startsWith(prefix)));
  for(const prefix of prefixes)if(!encounters.some(r=>r.id.startsWith(prefix)))throw Error('No encounters with prefix '+prefix);
  if(encounterPrefix && !encounters.length)throw Error('No encounters with prefix '+encounterPrefix);
  for(const review of encounters){
    selectEncounter(review.id);
    const section=document.getElementById(review.id),scene=section.querySelector('figure:last-child img');
    if(section.hidden||document.querySelectorAll('.encounter').length!==1)throw Error('Encounter navigation failed');
    const buttons=[...section.querySelectorAll('.steps button')];
    if(buttons.length!==review.frames.length)throw Error('Missing steps for '+review.name);
    const original=section.querySelector('.archive img');
    const compare=section.querySelector('select[aria-label="Compare current design with"]');
    if(review.priorDesign){
      if(!compare||original.getAttribute('src')!==review.priorDesign.still.image)throw Error('Previous design missing '+review.id);
      for(const [i,version] of (review.olderDesigns??[]).entries()){
        compare.value='earlier-'+i;await compare.onchange();await original.decode();
        if(original.getAttribute('src')!==version.still.image)throw Error('Archived design missing '+review.id);
      }
      compare.value='original';await compare.onchange();
    }
    if(review.original && (!original||original.getAttribute('src')!==review.original.image))throw Error('Missing original encounter: '+review.name);
    if(original)await original.decode();
    const sheet=document.createElement('canvas'),width=400,height=224,row=height+32;
    const cols=Math.min(2,buttons.length);
    sheet.width=width*cols;sheet.height=row*Math.ceil(buttons.length/cols);
    const ink=sheet.getContext('2d');ink.fillStyle='#172020';ink.fillRect(0,0,sheet.width,sheet.height);
    for(const [i,b] of buttons.entries()){
      b.click();await scene.decode();
      if(b.getAttribute('aria-pressed')!=='true'||scene.getAttribute('src')!==review.frames[i].image)throw Error('Encounter did not advance: '+review.name);
      const x=width*(i%cols),y=row*Math.floor(i/cols);
      ink.drawImage(scene,x,y,width,height);ink.fillStyle='#f0e1cb';ink.font='16px Georgia';ink.fillText(b.textContent,x+12,y+height+22);
    }
    if(review.motion){
      const m=review.motion, player=section.querySelector('.motion-controls');
      const play=player.querySelector('button'),seek=player.querySelector('input'),speed=player.querySelector('select');
      const clip=section.querySelector('figure:last-child canvas');
      const priorClip=section.querySelector('figure.archive canvas');
      if(!!priorClip!==!!review.originalMotion)throw Error('Missing original track '+review.id);
      const oldAtlas=new Image();
      if(priorClip){oldAtlas.src=review.originalMotion.image;await oldAtlas.decode();}
      const picture=new Image();picture.src=m.image;await picture.decode();
      if(picture.width!==m.cols*m.width || picture.height!==Math.ceil(m.count/m.cols)*m.height)
        throw Error('Truncated clip '+review.id);
      const waitFor=async test=>{
        for(let i=0;i<180&&!test();i++)await new Promise(r=>setTimeout(r,16));
        if(!test())throw Error('Motion control stalled '+review.id);
      };
      speed.value='0.5';play.click();await waitFor(()=>!clip.hidden && Number(seek.value)>0);play.click();
      if(play.textContent==='Pause'||!scene.hidden)throw Error('Pause failed '+review.id);
      if(priorClip && (priorClip.hidden || !original.hidden))throw Error('Original track did not start '+review.id);
      const cells=[0,...m.markers.map((entry,i)=>{
        const next=m.markers[i+1]?.seconds??(m.count-1)/m.fps;
        return Math.min(m.count-1,Math.round((entry.seconds+(next-entry.seconds)*.65)*m.fps));
      })];
      const strip=document.createElement('canvas');strip.width=cells.length*m.width;strip.height=m.height+30;
      const ink=strip.getContext('2d');ink.fillStyle='#172020';ink.fillRect(0,0,strip.width,strip.height);
      let first,changed=false;
      for(const [j,frame] of cells.entries()){
        seek.value=String(frame);await seek.oninput();
        const native=clip.toDataURL();if(!j)first=native;else if(native!==first)changed=true;
        if(priorClip){
          const old=review.originalMotion,reference=document.createElement('canvas');
          reference.width=old.width;reference.height=old.height;
          reference.getContext('2d').drawImage(oldAtlas,(frame%old.cols)*old.width,Math.floor(frame/old.cols)*old.height,
            old.width,old.height,0,0,old.width,old.height);
          if(priorClip.toDataURL()!==reference.toDataURL())throw Error('Original/revised playback out of sync '+review.id);
        }
        ink.drawImage(clip,j*m.width,0);ink.fillStyle='#f0e1cb';ink.font='15px Georgia';
        ink.fillText((frame/m.fps).toFixed(2)+' s   '+(m.markers[j-1]?.label??'Before'),j*m.width+10,m.height+20);
      }
      if(review.priorDesign){
        compare.value='design';await compare.onchange();
        const alt=review.priorDesign.motion,img=new Image();img.src=alt.image;await img.decode();
        seek.value=String(m.count-1);await seek.oninput();
        const n=Math.min(alt.count-1,Math.round(Number(seek.value)*alt.fps/m.fps)),ref=document.createElement('canvas');ref.width=alt.width;ref.height=alt.height;
        ref.getContext('2d').drawImage(img,n%alt.cols*alt.width,Math.floor(n/alt.cols)*alt.height,alt.width,alt.height,0,0,alt.width,alt.height);
        if(priorClip.toDataURL()!==ref.toDataURL())throw Error('Earlier design timeline mismatch '+review.id);
      }
      if(!changed)throw Error('Identical frames '+review.id);
      buttons[0].click();if(!clip.hidden||scene.hidden||(priorClip&&(!priorClip.hidden||original.hidden)))throw Error('Could not return to stills '+review.id);
      if(review.id===sheetId)encounterSheet=strip.toDataURL('image/png');
    }else if(review.id===sheetId)encounterSheet=sheet.toDataURL('image/png');
  }
  // Shared wording such as Rupture or Brimstone Rain must lead to the matching mechanic.
  const scoped=(d.encounterReviews??[]).filter(r=>r.archiveOwner);
  const sources=new Map(d.rows.map(r=>[r.file+'@'+r.line,r.context]));
  const checked=new Set();
  for(const row of d.rows){
    for(const [index,entry] of row.entries.entries()){
      const owners=scoped.filter(review=>review.previousCaption===entry.value || review.relatedCaptions?.includes(entry.value));
      if(!owners.length)continue;
      const source=entry.source && sources.get(entry.source.file+'@'+entry.source.line);
      const contexts=[row.context,source].filter(Boolean).flatMap(context=>context.split(' / '));
      const expected=owners.find(review=>contexts.includes(review.archiveOwner) || review.archiveSites?.some(site=>[row,entry.source].some(s=>s&&s.file===site.file&&s.line===site.line)));
      showEntry(row);$('variant').value=String(index);$('variant').onchange();
      const actual=$('revisedLink').hidden?'':$('revisedLink').hash.slice(1);
      if(expected){
        if(actual!==expected.id)throw Error('Missing owner-specific comparison for '+entry.value+' in '+row.context);
        checked.add(expected.id);
      }else if(owners.some(review=>actual===review.id))throw Error('Comparison linked to the wrong owner in '+row.context);
    }
  }
  for(const row of d.rows){
    const expected=scoped.filter(review=>review.recordedAt?.some(site=>site.file===row.file&&site.line===row.line));
    if(!expected.length)continue;
    showEntry(row);
    const group=$('sourceReplays'),links=[...group.querySelectorAll('a')];
    if(group.hidden||links.length!==expected.length)throw Error('Missing shared-source comparisons at '+row.context);
    for(const review of expected){
      const link=links.find(a=>a.hash==='#'+review.id&&a.textContent===review.name);
      if(!link||!byId.has(review.id))throw Error('Unreachable comparison '+review.id);
      checked.add(review.id);
    }
  }
  for(const review of scoped)if(!checked.has(review.id))throw Error('No matching archive site for '+review.id);
  const damage=d.rows.find(r=>r.category==='damage-number');
  if(damage){showEntry(damage);if(!$('cue').textContent.includes('Intentional numeric feedback'))throw Error('Damage-number review status');}
  if(sheetId&&!encounterSheet)throw Error('No encounter named '+sheetId);
  return {count,encountersChecked:encounters.length,sheet:canvas.toDataURL('image/png'),encounterSheet};
}
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,width:1200,height:900,webPreferences:{backgroundThrottling:false}});
  try {
    const fileArg=process.argv.indexOf('--review-file');
    const file=fileArg<0?path.join(output,'index.html'):process.argv[fileArg+1];
    await win.loadFile(file,{hash:'company-undead-capital'});
    const arg=process.argv.indexOf('--encounter-sheet'),id=arg>=0?process.argv[arg+1]:null;
    if(id&&!/^[a-z0-9_-]+$/.test(id))throw Error('Invalid encounter id');
    const prefixAt=process.argv.indexOf('--encounter-prefix'),prefix=prefixAt<0?null:process.argv[prefixAt+1];
    if(prefixAt>=0 && (!prefix || !prefix.split(',').every(part=>/^[a-z0-9_-]+$/.test(part))))throw Error('Invalid encounter prefix');
    const args=[id,prefix].map(x=>JSON.stringify(x)).join(',');
    const {count,encountersChecked,sheet,encounterSheet}=await win.webContents.executeJavaScript('('+inspect.toString()+')('+args+')');
    if(encounterSheet)fs.writeFileSync(path.join(output,id+'.png'),Buffer.from(encounterSheet.split(',')[1],'base64'));
    assert.ok(count>0);fs.writeFileSync(path.join(output,'combo.png'),Buffer.from(sheet.split(',')[1],'base64'));
    console.log(count+' archive entries opened offline; search, evidence, variants, source links and '+encountersChecked+' native encounter previews checked.');
  } finally {win.destroy();}
}).then(()=>app.exit(0),e=>{console.error(e);app.exit(1);});
