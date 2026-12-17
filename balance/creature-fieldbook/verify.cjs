const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const dir=__dirname;
if(!process.versions.electron){
  const profile=fs.mkdtempSync(path.join(dir,'.verify-'));
  try{
    const run=require('node:child_process').spawnSync(require('electron'),[__filename,profile],{stdio:'inherit',timeout:180000,windowsHide:true});
    if(run.error)throw run.error;
    assert.equal(run.status,0,'Fieldbook check failed');
  }finally{
    if(path.dirname(profile)!==dir||!path.basename(profile).startsWith('.verify-'))throw Error('Unexpected scratch path');
    fs.rmSync(profile,{recursive:true,force:true,maxRetries:4,retryDelay:250});
  }
  return;
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',process.argv[2]);app.setPath('sessionData',process.argv[2]);app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false,width:1320,height:860,webPreferences:{offscreen:true,backgroundThrottling:false}});
  const errors=[];
  win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
  win.webContents.on('render-process-gone',(_,details)=>{console.error(details);app.exit(1);});
  await win.loadFile(path.join(dir,'review.html'));
  const result=await win.webContents.executeJavaScript('('+check.toString()+')()');
  const expected=require('./coverage.json').rows.filter(r=>r.status==='3D only');
  const ids=[...expected.map(r=>r.id),'wickling'].sort();
  assert.deepEqual(result.records.map(r=>r.id).sort(),ids);
  assert(result.variant,'The Wickling should open as an alternate study');
  const failures=result.records.filter(r=>r.card<70||r.small<14||r.full<400||r.rim||!r.changed||!r.ref||!r.mask);
  assert.deepEqual(failures,[],'Missing art, pose or source reference');
  assert.equal(new Set(result.records.map(r=>r.hash)).size,ids.length,'Duplicate portrait');
  assert.equal(new Set(result.records.map(r=>r.maskHash)).size,ids.length,'Duplicate silhouette');
  for(const key of ['noResults','deepLink','filtered','family'])assert(result[key],key+': '+JSON.stringify(result.diagnostics));
  assert.equal(result.approved,10);
  assert.equal(result.newCount,expected.length-result.approved);
  assert.deepEqual(errors,[]);
  const bounds=await win.webContents.executeJavaScript("document.body.classList.add('sheet'); Math.ceil(document.querySelector('main').getBoundingClientRect().height)");
  await new Promise(r=>setTimeout(r,100));
  const shot=await win.webContents.capturePage({x:0,y:0,width:win.getContentSize()[0],height:bounds});
  fs.writeFileSync(path.join(dir,'expansion-lineup.png'),shot.toPNG());
  const comparisonHeight=await win.webContents.executeJavaScript('('+compare.toString()+')()');
  await new Promise(r=>setTimeout(r,100));
  const comparison=await win.webContents.capturePage({x:0,y:0,width:win.getContentSize()[0],height:comparisonHeight});
  fs.writeFileSync(path.join(dir,'comparison.png'),comparison.toPNG());
  // Start a fresh document. The lineup capture temporarily replaces the roster.
  await win.loadURL('about:blank');
  for(const pass of ['faces','forms']){
    const faceUrl=require('node:url').pathToFileURL(path.join(dir,'review.html'));
    faceUrl.hash=pass==='faces'?'faces/fauna_sweetpea_pocket_drake':'forms/orc_pathfinder';await win.loadURL(faceUrl.href);
    for(const width of [390,1320]){
      win.setContentSize(width,860);
      const fits=await win.webContents.executeJavaScript('('+checkLayout.toString()+')('+width+')');
      assert(fits,'Comparison columns should fit at '+width+'px');
    }
    const changed=result.records.filter(r=>pass==='faces'?r.revised:r.form);
    assert.equal(changed.length,pass==='faces'?341:169);
    const empyreans=expected.filter(r=>r.faction==='empyrean'&&changed.some(entry=>entry.id===r.id)).map(r=>r.id);
    if(pass==='forms')win.setContentSize(1320,1100);
    const faceReview=await win.webContents.executeJavaScript('('+checkEditions.toString()+')('+JSON.stringify(empyreans)+','+JSON.stringify(pass)+')');
    if(faceReview.sizes)console.log('Resting silhouettes (painted pixels)',faceReview.sizes);
    assert.deepEqual(faceReview.invisible,[],'Revisions must be visible at both sizes');
    assert.deepEqual(faceReview.ids.sort(),changed.map(r=>r.id).sort());
    assert.deepEqual(errors,[]);
    await new Promise(r=>setTimeout(r,100));
    const faceSheet=await win.webContents.capturePage({x:0,y:0,width:win.getContentSize()[0],height:faceReview.height});
    fs.writeFileSync(path.join(dir,pass==='faces'?'face-review.png':'form-review.png'),faceSheet.toPNG());
    console.log('Compared both editions of '+faceReview.ids.length+' '+pass+' at full and game scale, at rest and in motion.');
    await win.loadURL('about:blank');
  }
  const scaleUrl=require('node:url').pathToFileURL(path.join(dir,'review.html'));
  scaleUrl.hash='scale';await win.loadURL(scaleUrl.href);
  for(const width of [390,1320]){
    win.setContentSize(width,860);
    assert(await win.webContents.executeJavaScript('('+scaleLayout.toString()+')('+width+')'),'Scale view at '+width+'px');
  }
  win.setContentSize(1320,1350);
  const scale=await win.webContents.executeJavaScript('('+checkScale.toString()+')()');
  const preGiantRadii=require('./pre-giant-radii.json');
  assert.deepEqual(scale.giants.map(r=>r.id).sort(),Object.keys(preGiantRadii).sort());
  for(const row of scale.giants)assert.equal(row.old,preGiantRadii[row.id],row.id+' prior size');
  console.log(scale.giants.length+' enlarged actors measured against the preceding scale pass.');
  console.table(scale.giants.filter(r=>['stormcoil_behir','cinderhook_wyvern','mirecrown_hydra','rimeplate_remorhaz',
    'fauna_thunderhead_roc','fauna_windpipe_leviathan','fauna_inkfold_manta','hushgate_behemoth'].includes(r.id)));
  assert.deepEqual(scale.ids.sort(),ids);
  assert.deepEqual(scale.errors,[],'Clipped or incorrectly sized actor');
  assert.deepEqual(errors,[]);
  await new Promise(r=>setTimeout(r,100));
  const sizeSheet=await win.webContents.capturePage({x:0,y:0,width:win.getContentSize()[0],height:scale.height});
  assert.equal(sizeSheet.getSize().height,scale.height,'Scale capture truncated');
  fs.writeFileSync(path.join(dir,'scale-review.png'),sizeSheet.toPNG());
  await win.loadURL('about:blank');
  scaleUrl.hash='scale/giants/stormcoil_behir';await win.loadURL(scaleUrl.href);
  assert(await win.webContents.executeJavaScript('('+scaleLayout.toString()+')(1320)'));
  assert.equal(await win.webContents.executeJavaScript("document.querySelector('.card[aria-current=true]')?.dataset.id"),'stormcoil_behir');
  assert.equal(await win.webContents.executeJavaScript("document.getElementById('pass').value"),'giants');
  assert.deepEqual(errors,[]);
  console.log('Scale review: '+scale.ids.length+' studies, '+scale.larger+' enlarged, '+scale.smaller+' reduced. Both sizes, Goblin, Warrior, silhouettes, filters, sorting and view changes passed.');
  const smallest=result.records.sort((a,b)=>a.small-b.small)[0];
  console.log('Verified '+ids.length+' distinct native silhouettes and portraits, all references, both poses, play scale, filters, ledger navigation. Minimum visible game-scale pixels: '+smallest.small+' ('+smallest.id+').');
  win.destroy();app.quit();
}).catch(e=>{console.error(e);app.exit(1);});

async function checkLayout(width){
  const deadline=Date.now()+5000,stage=document.getElementById('stage');
  while((innerWidth!==width||!stage.classList.contains('split'))&&Date.now()<deadline)
    await new Promise(resolve=>setTimeout(resolve,25));
  const [before,after]=stage.querySelectorAll('figure');
  const a=before.getBoundingClientRect(),b=after.getBoundingClientRect();
  return innerWidth===width&&a.width>100&&Math.abs(a.width-b.width)<2&&document.documentElement.scrollWidth<=innerWidth;
}

async function check(){
  const $=s=>document.querySelector(s),click=s=>$(s).click();
  const set=(selector,value,event)=>{const el=$(selector);el.value=value;el.dispatchEvent(new Event(event));};
  const deadline=Date.now()+20000;
  while(!$('.card')&&Date.now()<deadline)await new Promise(r=>setTimeout(r,20));
  if(!$('.card'))throw Error($('#loading').textContent);
  function pixels(cv){
    const data=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
    let ink=0,hash=2166136261,rim=0;
    for(let i=0;i<data.length;i+=4){
      if(data[i+3]>100){
        if(Math.max(data[i],data[i+1],data[i+2])>35)ink++;
        const p=i/4,x=p%cv.width,y=Math.floor(p/cv.width);
        if(!x||!y||x===cv.width-1||y===cv.height-1)rim++;
      }
      hash=Math.imul(hash^(data[i]*3+data[i+1]*5+data[i+2]*7+data[i+3]),16777619);
    }
    return {ink,hash,rim};
  }
  const records=[];
  do{
    for(const card of document.querySelectorAll('.card')){
      card.click();
      const row={id:card.dataset.id,revised:card.dataset.face==='true',form:card.dataset.form==='true',card:pixels(card.querySelector('canvas')).ink,small:pixels($('#actual')).ink};
      const hero=$('#portrait'),rest=pixels(hero);row.hash=rest.hash;row.full=rest.ink;row.rim=rest.rim;
      click('#silhouette');const mask=pixels(hero);row.maskHash=mask.hash;row.mask=mask.ink>50&&mask.hash!==rest.hash;click('#silhouette');
      click('#play');set('#scrub','30','input');
      const wind=pixels(hero);row.rim+=wind.rim;
      set('#scrub','78','input');
      const response=pixels(hero);row.rim+=response.rim+pixels($('#actual')).rim;
      row.changed=response.ink>50&&response.hash!==rest.hash&&response.hash!==wind.hash;
      await $('#reference').decode();row.ref=$('#reference').naturalWidth>0;records.push(row);
    }
    if($('#next').disabled)break;
    click('#next');
  }while(true);
  const search=term=>set('#search',term,'input');
  set('#pass','variants','change');
  const variant=$('.card')?.dataset.id==='wickling'&&document.querySelectorAll('.card').length===1&&$('#edition').textContent==='Alternate study';
  set('#pass','','change');
  search('xxxxx-none');const noResults=!$('.card')&&$('.scene').hidden;
  search('Dawncoil Bailiff');const filtered=$('#name').textContent==='Dawncoil Bailiff'&&document.querySelectorAll('.card').length===1;
  search('');set('#family','demon','change');const family=[...document.querySelectorAll('.card')].length>0&&$('#range').textContent.includes('24 creatures');
  set('#family','','change');set('#pass','approved','change');const approved=document.querySelectorAll('.card').length;set('#pass','','change');
  click('#ledger');set('#status','New study','change');const newCount=parseInt($('#count').textContent);
  set('#query','Sailsilk Pegasus','input');click('#records button');
  const until=Date.now()+2000;
  while(location.hash!=='#fauna_sailsilk_pegasus'&&Date.now()<until)await new Promise(r=>setTimeout(r,25));
  const diagnostics={name:$('#name').textContent,hash:location.hash,range:$('#range').textContent,noResults,filtered,family};
  const deepLink=$('#name').textContent==='Sailsilk Pegasus'&&location.hash==='#fauna_sailsilk_pegasus';
  set('#search','','input');
  return {records,variant,approved,newCount,noResults,filtered,family,deepLink,diagnostics};
}

// The same card painter and framing on both rows make a direct art review possible.
function compare(){
  const section=document.querySelector('section[aria-label="Browse the bestiary"]');
  const groups=[
    ['Approved first batch',['deepsea_lionfish_thorncaller','fauna_pall_moth','marrow_ballista','fauna_ferryleaf_coracle','empyrean_opal_lancer']],
    ['Redrawn expansion',['deepsea_hammerhead_bulwark','fauna_trellis_lacewing','sunfen_boughdraw','fauna_cistern_longneck','empyrean_snowbow']]
  ];
  const output=document.createDocumentFragment(),query=document.getElementById('search');
  for(const [title,ids] of groups){
    const heading=document.createElement('h3');heading.textContent=title;heading.style.margin='10px 0 7px';
    const grid=document.createElement('div');grid.className='grid';
    for(const id of ids){
      query.value=id;query.dispatchEvent(new Event('input'));
      const source=document.querySelector('.card[data-id="'+id+'"]');
      if(!source)throw Error('Missing comparison study '+id);
      const card=source.cloneNode(true),canvas=card.querySelector('canvas');
      canvas.getContext('2d').drawImage(source.querySelector('canvas'),0,0);
      grid.append(card);
    }
    output.append(heading,grid);
  }
  document.querySelector('.sheethead h1').textContent='Creature fieldbook';
  section.querySelector('#roster').replaceWith(output);
  return Math.ceil(document.querySelector('main').getBoundingClientRect().height);
}

// Compare canvases produced by the public controls. The same gesture phase
// and scale must survive an edition change, including while zoomed in.
async function checkEditions(empyreans,pass){
  const forms=pass==='forms';
  const $=id=>document.getElementById(id);
  const assert=(condition,why)=>{if(!condition)throw Error(pass+' review: '+why);};
  const set=(id,value,event)=>{const element=$(id);element.value=value;element.dispatchEvent(new Event(event));};
  function canvasImage(id){
    const canvas=$(id),ctx=canvas.getContext('2d');
    const pixels=new Uint32Array(ctx.getImageData(0,0,canvas.width,canvas.height).data.buffer);
    let hash=2166136261;
    for(let i=0;i<pixels.length;i++)hash=Math.imul(hash^pixels[i],16777619);
    return hash;
  }
  const ready=Date.now()+20000;
  while(!document.querySelector('.card')&&Date.now()<ready)await new Promise(r=>setTimeout(r,20));
  assert($('pass').value===pass&&document.querySelector('.card[aria-current=true]')?.dataset.id===(forms?'orc_pathfinder':'fauna_sweetpea_pocket_drake'),'filtered deep link');
  while(!$('previous').disabled)$('previous').click();
  const ids=[],invisible=[];
  do{
    const batch=[...document.querySelectorAll('.card')].map(card=>card.dataset.id);
    for(const id of batch){
      document.querySelector('.card[data-id="'+id+'"]').click();ids.push(id);
      assert(!$('face-tools').hidden&&!$('prior-view').hidden,id+' comparison');
      const after=canvasImage('portrait'),before=canvasImage('prior-portrait');
      const afterSmall=canvasImage('actual'),beforeSmall=canvasImage('prior-actual');
      if(before===after||beforeSmall===afterSmall)invisible.push(id+' full or game size');
      assert($('detail').hidden===forms,id+' inspection controls');
      if(forms){
        $('silhouette').click();
        if(canvasImage('portrait')===canvasImage('prior-portrait'))invisible.push(id+' silhouette');
        $('silhouette').click();
      }else{
        $('detail').click();
        if(canvasImage('portrait')===canvasImage('prior-portrait'))invisible.push(id+' face detail');
        assert(canvasImage('portrait')!==after&&canvasImage('prior-portrait')!==before,id+' inspection zoom');
        assert(canvasImage('actual')===afterSmall&&canvasImage('prior-actual')===beforeSmall,id+' game scale stays fixed');
        $('detail').click();
      }
      set('scrub','78','input');
      const afterPose=canvasImage('portrait'),beforePose=canvasImage('prior-portrait');
      assert(beforePose!==before&&afterPose!==after,id+' two animated editions');
      $('before').click();assert($('prior-view').hidden&&canvasImage('portrait')===beforePose,id+' before at same pose');
      $('after').click();assert($('prior-view').hidden&&canvasImage('portrait')===afterPose,id+' after at same pose');
      $('compare').click();assert(!$('prior-view').hidden&&canvasImage('prior-portrait')===beforePose,id+' paired pose');
    }
    if($('next').disabled)break;
    $('next').click();
  }while(true);
  set('family','empyrean','change');
  const familyIds=[];
  do{
    familyIds.push(...Array.from(document.querySelectorAll('.card'),card=>card.dataset.id));
    if($('next').disabled)break;
    $('next').click();
  }while(true);
  assert(empyreans.length>0&&familyIds.sort().join()===empyreans.sort().join(),'family intersection');
  set('family','','change');set('search','xxxx-no-face','input');
  assert(document.querySelector('.scene').hidden,'empty search');
  set('search','','input');set('pass','approved','change');
  set('search','fauna_pall_moth','input');
  assert($('face-tools').hidden&&$('prior-view').hidden,'untouched approved original has a single portrait');
  set('search','hush_lantern_guide','input');
  assert(!$('face-tools').hidden&&!$('prior-view').hidden,'revised approved study has both editions');
  set('search','','input');set('pass',pass,'change');

  const showcase=forms?['orc_pathfinder','sunfen_boughdraw','deepsea_hammerhead_bulwark',
    'kobold_shield_guard','barrowhorn_minotaur','empyrean_eastgate_aegis']:['bramblebrush_fox','fauna_frostbill_auk','hush_lantern_guide',
    'deepsea_daggermaw_viper','orc_pit_brawler','fauna_sweetpea_pocket_drake'];
  const sheet=document.createElement('div');sheet.className='face-sheet';
  const title=document.createElement('h1');title.textContent=forms?'Humanoids from above':'Faces from above';
  const heading=document.createElement('small');heading.textContent='Hollow Wake · Creature fieldbook';
  const grid=document.createElement('div');grid.className='face-grid';sheet.append(heading,title,grid);
  if(!forms)$('detail').click();
  for(const id of showcase){
    set('search',id,'input');
    const panel=document.createElement('section'),name=document.createElement('h3');
    name.textContent=$('name').textContent;panel.append(name);
    for(const [label,source] of [['Before','prior-portrait'],['After','portrait']]){
      const frame=document.createElement('figure'),caption=document.createElement('figcaption');caption.textContent=label;
      const copy=document.createElement('canvas');copy.width=copy.height=$(source).width;
      const pad=forms?43:0;
      copy.getContext('2d').drawImage($(source),pad,pad,copy.width-2*pad,copy.height-2*pad,0,0,copy.width,copy.height);
      frame.append(caption,copy);panel.append(frame);
    }
    grid.append(panel);
  }
  const main=document.querySelector('main'),style=document.createElement('style');
  style.textContent='.face-sheet h1{margin-bottom:16px}.face-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.face-grid section{display:grid;grid-template-columns:1fr 1fr;background:var(--panel);border:1px solid var(--line);border-radius:5px;overflow:hidden}.face-grid h3{grid-column:span 2;padding:8px 12px 4px}.face-grid figure{margin:0;min-width:0}.face-grid figure+figure{border-left:1px solid var(--line)}.face-grid figcaption{padding:0 12px 3px;font-size:13px;color:var(--faint)}.face-grid canvas{display:block;width:100%;height:auto}';
  if(forms){
    const subtitle=document.createElement('h3');subtitle.textContent='At game scale';
    const lineup=document.createElement('div');lineup.className='form-line';
    sheet.append(subtitle,lineup);
    style.textContent+='.face-sheet>h3{margin:15px 0 7px}.form-line{display:flex;border:1px solid var(--line);border-radius:5px;background:var(--panel)}.form-line figure{flex:1;text-align:center;margin:0;padding:0 0 15px}.form-line figure+figure{border-left:1px solid var(--line)}.form-line figure:nth-child(4){background:#d2b5770d;color:var(--gold)}.form-line canvas{display:block;margin:auto}.form-line figcaption{font:15px Georgia,serif;padding:0 5px}';
    set('search','','input');$('game-scale').click();
    const scene=$('encounter'),ctx=scene.getContext('2d');
    function sample(name,x,w=134){
      const figure=document.createElement('figure'),label=document.createElement('figcaption'),copy=document.createElement('canvas');
      copy.width=w;copy.height=112;copy.getContext('2d').drawImage(scene,x-w/2,scene.height/2-56,w,112,0,0,w,112);
      label.textContent=name;figure.append(copy,label);lineup.append(figure);
    }
    function area(x,w,actor){
      const data=ctx.getImageData(x,0,w,scene.height).data;
      let ink=0;
      for(let i=3;i<data.length;i+=4)if(data[i]>80){
        const px=(i-3)/4;
        assert(px%w>0&&px%w<w-1&&px>=w&&px<w*(scene.height-1),actor+' clipped during comparison');
        ink++;
      }
      return ink;
    }
    const reference=ctx.getImageData(240,0,160,scene.height).data;
    const sizes={goblin:area(240,80,'goblin'),warrior:area(320,80,'warrior')};
    const seen=[];
    do{
      for(const card of document.querySelectorAll('.card')){
        const id=card.dataset.id;card.click();seen.push(id);
        for(const phase of [0,30,56,78]){
          set('scrub',phase,'input');
          const before=area(0,240,id+' before'),after=area(400,500,id+' after');
          assert(before>20&&after>20,id+' scale comparison');
          assert(ctx.getImageData(240,0,160,scene.height).data.every((v,i)=>v===reference[i]),id+' overlaps a reference');
          if(!phase&&id==='orc_pathfinder'){
            sizes.before=before;sizes.after=after;
            sample('Goblin Skirmisher',280,66);sample('Warrior',360,76);
            sample('Pathfinder · Before',120);sample('Pathfinder · After',650);
          }
        }
      }
      if($('next').disabled)break;
      $('next').click();
    }while(true);
    assert(seen.sort().join()===ids.sort().join(),'form scale coverage');
    for(const id of ['orc_pit_brawler','orc_siegehammer','orc_cragstrider']){
      set('search',id,'input');sample($('name').textContent,650);
    }
    const until=Date.now()+2000;
    while(location.hash!=='#scale/forms/orc_cragstrider'&&Date.now()<until)await new Promise(r=>setTimeout(r,20));
    assert(location.hash==='#scale/forms/orc_cragstrider','game scale link');
    assert(sizes.after>sizes.warrior&&sizes.warrior>sizes.goblin,'reference ordering');
    sheet.dataset.sizes=JSON.stringify(sizes);
  }
  main.replaceChildren(style,sheet);
  return {ids,invisible,sizes:sheet.dataset.sizes,height:Math.ceil(main.getBoundingClientRect().height)};
}

async function scaleLayout(width){
  const deadline=Date.now()+5000,stage=document.getElementById('scale-stage');
  while((innerWidth!==width||stage.hidden)&&Date.now()<deadline)await new Promise(r=>setTimeout(r,20));
  const area=document.getElementById('encounter').getBoundingClientRect();
  return innerWidth===width&&area.width>=300&&area.right<=innerWidth&&document.documentElement.scrollWidth<=innerWidth;
}

function checkScale(){
  const $=id=>document.getElementById(id);
  const set=(id,value,event='change')=>{const el=$(id);el.value=value;el.dispatchEvent(new Event(event));};
  const expect=(ok,why)=>{if(!ok)throw Error('Scale review: '+why);};
  const canvas=$('encounter'),ctx=canvas.getContext('2d');
  const selected=()=>document.querySelector('.card[aria-current=true]')?.dataset.id;
  expect(selected()==='fauna_windpipe_leviathan'&&!$('scale-stage').hidden,'direct link');
  const height=canvas.height;
  const read=(x,w)=>ctx.getImageData(x,0,w,height).data;
  const reference=read(240,160);
  const goblin=bounds(read(240,80),80);
  const warrior=bounds(read(320,80),80);
  expect(!goblin.rim&&!warrior.rim&&goblin.area>100&&warrior.area>goblin.area,'Goblin and Warrior');
  const ids=[],errors=[],samples=new Map();
  const examples=['warrior','rimeplate_remorhaz','stormcoil_behir','cinderhook_wyvern','mirecrown_hydra'];
  const heaviest=['empyrean_crownless_atlas','fauna_thunderhead_roc','warrior','fauna_windpipe_leviathan'];
  let larger=0,smaller=0;
  function bounds(pixels,w){
    const h=pixels.length/(w*4);
    let area=0,rim=false,left=w,top=h,right=-1,bottom=-1;
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>80){
      const index=(i-3)/4,x=index%w;
      if(x===0||x===w-1||index<w||index>=w*(h-1))rim=true;
      const y=Math.floor(index/w);
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
      area++;
    }
    return {area,rim,left,top,width:right-left+1,height:bottom-top+1};
  }
  function sample(id,name,x,width){
    const rect=bounds(read(x,width),width);
    const cv=document.createElement('canvas');cv.width=rect.width+8;cv.height=rect.height+8;
    cv.getContext('2d').drawImage(canvas,x+rect.left-4,rect.top-4,cv.width,cv.height,0,0,cv.width,cv.height);
    samples.set(id,{name,cv});
  }
  sample('warrior','Warrior',320,80);
  do{
    for(const card of document.querySelectorAll('.card')){
      const id=card.dataset.id;ids.push(id);card.click();
      const old=parseFloat($('old-size').textContent),now=parseFloat($('new-size').textContent);
      if(now>old)larger++;else if(now<old)smaller++;
      const art=card.querySelector('canvas');
      const tile=art.getContext('2d').getImageData(0,0,art.width,art.height).data;
      const current=ctx.getImageData(650-art.width/2,(height-art.height)/2,art.width,art.height).data;
      const prior=bounds(read(0,240),240),next=bounds(read(400,500),500);
      const tileBounds=bounds(tile,art.width);
      // Translation shifts edge antialiasing slightly between the two canvases.
      let difference=0;
      for(let i=3;i<tile.length;i+=4)difference+=Math.abs(tile[i]-current[i])/255;
      if(difference>Math.max(2,next.area*.01)||tileBounds.rim||Math.abs(tileBounds.area-next.area)>Math.max(2,next.area*.01))errors.push(id+' card '+difference.toFixed(2));
      if(id==='orc_pathfinder'){
        expect(next.area>warrior.area*1.2&&next.area<warrior.area*1.9,'Pathfinder should read as a lean, substantial Orc');
      }
      const delta=next.area-prior.area;
      const fits=now===old?Math.abs(delta)<=2:Math.sign(delta)===Math.sign(now-old);
      if(prior.rim||next.rim||prior.area<14||next.area<14||!fits)errors.push(id+' area '+prior.area+' to '+next.area);
      for(const phase of [30,56,78]){
        set('scrub',phase,'input');
        if(bounds(read(0,240),240).rim||bounds(read(400,500),500).rim)errors.push(id+' at '+phase);
        if(!read(240,160).every((v,i)=>v===reference[i]))errors.push(id+' overlaps a reference actor');
      }
    }
    if($('next').disabled)break;
    $('next').click();
  }while(true);
  set('order','large');expect(selected()==='fauna_windpipe_leviathan','largest first');
  set('order','small');expect(selected()==='fauna_honeycap_bumblebee','smallest first');
  set('size','Colossal');set('family','Regional wildlife');
  expect([...document.querySelectorAll('.card')].every(c=>c.querySelector('small').textContent.startsWith('Colossal')),'size intersection');
  set('search','thunderhead','input');expect(selected()==='fauna_thunderhead_roc','family, size and search');
  set('scrub',78,'input');
  const pose=canvas.toDataURL();$('silhouette').click();expect(canvas.toDataURL()!==pose,'silhouette');$('silhouette').click();
  $('artwork').click();expect(selected()==='fauna_thunderhead_roc'&&$('scrub').value==='78'&&!$('face-tools').hidden,'return to artwork');
  $('game-scale').click();expect(canvas.toDataURL()===pose,'pose and framing preserved');

  // Compare the actual last scale revision with the same art at the same
  // camera zoom, including poses which can carry appendages into a neighbor.
  set('search','','input');set('family','');set('size','');set('order','');
  set('pass','giants');
  while(!$('previous').disabled)$('previous').click();
  const giants=[];
  do{
    for(const card of document.querySelectorAll('.card')){
      const id=card.dataset.id;card.click();
      const before=bounds(read(0,240),240),after=bounds(read(400,500),500);
      const old=Math.round(15*parseFloat($('old-size').textContent)),now=Math.round(15*parseFloat($('new-size').textContent));
      const dimensions=r=>r.width+'×'+r.height;
      giants.push({id,old,now,before:dimensions(before),after:dimensions(after)});
      const span=r=>Math.max(r.width,r.height);
      // Native outlines have fixed pixel weights even at the pointed ends
      // of wings and tusks. Compare spans with room for their miter joins.
      const expectedSpan=span(before)*now/old;
      if(old>=now||before.area>=after.area||Math.abs(expectedSpan-span(after))>Math.max(5,expectedSpan*.04))
        errors.push(id+' expected span '+expectedSpan.toFixed(1)+' got '+span(after));
      if(examples.includes(id)||heaviest.includes(id)){
        sample('old_'+id,$('name').textContent,0,240);
        sample(id,$('name').textContent,400,500);
      }
      for(const phase of [0,15,30,45,56,68,78,90,100]){
        if(phase)set('scrub',phase,'input');
        if(bounds(read(0,240),240).rim||bounds(read(400,500),500).rim||
          !read(240,160).every((v,i)=>v===reference[i]))errors.push(id+' scale revision clipped at '+phase);
      }
    }
    if($('next').disabled)break;
    $('next').click();
  }while(true);
  const main=document.querySelector('main'),style=document.createElement('style');
  style.textContent=`
    body{overflow:hidden}
    .line{display:grid;text-align:center;
      background:linear-gradient(#bdc98e0b 1px,transparent 1px),linear-gradient(90deg,#bdc98e0b 1px,transparent 1px),var(--panel);
      background-size:39px 39px;border:1px solid var(--line);border-radius:5px}
    .line figure{margin:0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 0 14px}
    .line canvas{display:block;flex:none;margin:auto}
    .line figcaption{width:100%;padding:6px 4px 0;font:19px Georgia,serif;min-height:54px;display:flex;flex-direction:column;justify-content:end}
    .line b{display:block;color:var(--gold);font:13px system-ui;margin-top:5px}
    .line .hero{background:#d2b5770e;border-inline:1px solid var(--line)}
    main h3{margin:14px 0 7px}
    .scale-note{color:var(--faint);font-size:14px;margin:5px 0 10px}
  `;
  const title=document.createElement('h1');title.textContent='Giants at game scale';
  const heading=document.createElement('small');heading.textContent='Hollow Wake · Creature fieldbook';
  const note=document.createElement('p');note.className='scale-note';
  note.textContent='The Warrior stays at the same size in every row. Measurements show the visible width and height of each resting figure at game zoom.';
  main.replaceChildren(style,heading,title,note);
  for(const [name,actors,columns] of [
    ['Previous size',examples,'105fr 228fr 289fr 274fr 316fr'],
    ['Current size',examples,'105fr 228fr 289fr 274fr 316fr'],
    ['The largest encounters',heaviest,'248fr 378fr 120fr 466fr']
  ]){
    const label=document.createElement('h3');label.textContent=name;
    const row=document.createElement('div');row.className='line';row.style.gridTemplateColumns=columns;
    for(const id of actors){
      const data=samples.get(name==='Previous size'&&id!=='warrior'?'old_'+id:id);
      const figure=document.createElement('figure'),caption=document.createElement('figcaption'),extent=document.createElement('b');
      if(id==='warrior')figure.className='hero';
      const copy=data.cv.cloneNode();copy.getContext('2d').drawImage(data.cv,0,0);
      caption.textContent=data.name;extent.textContent=(copy.width-8)+' × '+(copy.height-8)+' px';caption.append(extent);
      figure.append(copy,caption);row.append(figure);
    }
    main.append(label,row);
  }
  return {ids,errors,giants,larger,smaller,height:Math.ceil(main.getBoundingClientRect().height)};
}
