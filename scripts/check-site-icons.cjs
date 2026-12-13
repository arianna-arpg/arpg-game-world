// npx electron scripts/check-site-icons.cjs (after the normal web-data export)
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {makeTempDir}=require('./temp-dir.cjs');
const {execFileSync}=require('node:child_process');
app.setPath('userData',makeTempDir('hollow-site-icons-'));
app.commandLine.appendSwitch('disable-features','CalculateNativeWinOcclusion');
const root=path.resolve(__dirname,'../site'),types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml'};
let requests=[],failImages=false,failDrawings=false;const checks=[];
const server=http.createServer((req,res)=>{let name=new URL(req.url,'http://localhost').pathname;if(name.endsWith('/'))name+='index.html';requests.push(name);
 if(name==='/assets/cinema.js'){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end('');}
 // Optional negative control: run the same hover measurements against an old script.
 if(name==='/assets/showcase.js'&&process.env.HW_HOVER_BASELINE){res.writeHead(200,{'Content-Type':'text/javascript'});return res.end(execFileSync('git',[...(process.env.HW_HOVER_GIT_DIR?['--git-dir='+process.env.HW_HOVER_GIT_DIR]:[]),'show',process.env.HW_HOVER_BASELINE+':site/assets/showcase.js']));}
 if(failImages&&name.includes('/art/icons/')){res.writeHead(503);return res.end();}
 if(failDrawings&&name==='/data/icon-drawings.js'){res.writeHead(503);return res.end();}
 if(name==='/qa-icon.html'){res.writeHead(200,{'Content-Type':'text/html'});return res.end('<!doctype html><body><script src="/assets/item-icons.js"></script>');}
 const file=path.resolve(root,'.'+name);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function check(name,ok){checks.push(!!ok);console.log((ok?'PASS ':'FAIL ')+name);}
app.whenReady().then(async()=>{let win;const timeout=setTimeout(()=>{console.error('Icon checks timed out');app.exit(1);},90000);
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
  win=new BrowserWindow({show:true,x:-4200,y:40,width:1440,height:1000,useContentSize:true,skipTaskbar:true,focusable:false,webPreferences:{backgroundThrottling:false}});
  // Drive Chromium's real hit testing without relying on OS focus for this offscreen window.
  win.webContents.debugger.attach();
  const movePointer=(x,y)=>win.webContents.debugger.sendCommand('Input.dispatchMouseEvent',{type:'mouseMoved',x,y});
  const js=code=>win.webContents.executeJavaScript(code),until=async code=>{for(let i=0;i<140;i++){if(await js('!!('+code+')'))return;await wait(50);}throw new Error('Timed out: '+code);};
  await win.loadURL(base);await until('window.HWIcons&&document.querySelector(".hero-scenery.memory-ready")');
  const selected=JSON.parse(fs.readFileSync(path.join(root,'assets/art/icons/manifest.json'))).entries;
  await js('window.iconTestPaths='+JSON.stringify(Object.fromEntries(selected.map(e=>[e.key,'/'+e.src])))+';true');
  const rackIds='[...document.querySelectorAll(".hwsc-chip")].map(b=>b.dataset.id).join(",")';
  const paintedChip='document.querySelector(".hwsc-chip:has(.hw-icon.is-ready)")';
  async function waitForRack(kind,previous) {
    // A tab or shuffle can leave the old, fully decoded rack visible during its transition.
    await until(`(()=>{const buttons=[...document.querySelectorAll('.hwsc-chip')];
      return buttons.length===18 && buttons.every(b=>b.dataset.type===${JSON.stringify(kind)}) &&
        (${rackIds})!==${JSON.stringify(previous ?? '')} && buttons.every(b=>{
          const expected=iconTestPaths[b.dataset.type+':'+b.dataset.id];
          return expected ? b.querySelector('.hw-icon.is-ready img')?.src.endsWith(expected)
            : !b.querySelector('img') && !!b.querySelector('svg');
        });
    })()`);
  }
  check('initial page requests no item images or provenance catalogue',!requests.some(p=>p.includes('/art/icons/')));
  check('drawing module stays off the initial landing page',!requests.includes('/data/icon-drawings.js'));
  await js('document.querySelector(".collection").scrollIntoView({behavior:"instant",block:"center"});true');
  await until('document.querySelectorAll(".hwsc-rack .hw-icon.is-ready").length===18');
  for(const [kind,key]of[['skill','skills'],['support','supports'],['unique','uniques']]){
   await js(`document.querySelector('.hwsc-tab[data-key="${key}"]').click();true`);await waitForRack(kind);
   check(kind+' keeps 18 distinct identities with their selected art or fallback and accessible names',await js(`(()=>{const buttons=[...document.querySelectorAll('.hwsc-chip')];return new Set(buttons.map(b=>b.dataset.id)).size===18&&buttons.every(b=>b.getAttribute('aria-label')===b.querySelector('.hwsc-item-name').textContent)})()`));
   await js(paintedChip+'.scrollIntoView({behavior:"instant",block:"center"});true');
   await wait(100);await movePointer(5,5);
   const points=await js(`(()=>{const chip=${paintedChip};return [".hw-icon",".hwsc-item-name","small"].map(s=>{const r=chip.querySelector(s).getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})})()`);
   await movePointer(points[0].x,points[0].y);await until('document.querySelector(".hwsc-tip.on .hw-icon.is-ready")');await wait(80);
   await js(`(()=>{const tip=document.querySelector('.hwsc-tip');window.hoverProof={image:tip.querySelector('img'),head:tip.querySelector('.hwsc-thead'),rebuilds:0,sourceWrites:0};hoverProof.observer=new MutationObserver(records=>hoverProof.rebuilds+=records.filter(r=>r.target===tip).length);hoverProof.observer.observe(tip,{childList:true});hoverProof.descriptor=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src');Object.defineProperty(HTMLImageElement.prototype,'src',{...hoverProof.descriptor,set(value){if(this.closest('.hwsc-tip'))hoverProof.sourceWrites++;hoverProof.descriptor.set.call(this,value)}});return true})()`);
   const resourceStart=requests.filter(p=>p.includes('/art/icons/')).length;
   for(let move=0;move<60;move++){const p=points[move%points.length];await movePointer(p.x,p.y);await wait(10);}
   await wait(80);
   const hover=await js(`(()=>{const tip=document.querySelector('.hwsc-tip'),r={rebuilds:hoverProof.rebuilds,sourceWrites:hoverProof.sourceWrites,sameImage:tip.querySelector('img')===hoverProof.image,sameText:tip.querySelector('.hwsc-thead')===hoverProof.head,ready:!!tip.querySelector('.hw-icon.is-ready')};hoverProof.observer.disconnect();Object.defineProperty(HTMLImageElement.prototype,'src',hoverProof.descriptor);return r})()`);
   hover.imageRequests=requests.filter(p=>p.includes('/art/icons/')).length-resourceStart;
   console.log('HOVER '+kind+' '+JSON.stringify(hover));
   check(kind+' pointer movement retains tooltip content and artwork without repeat image work',hover.rebuilds===0&&hover.sourceWrites===0&&hover.sameImage&&hover.sameText&&hover.ready&&hover.imageRequests===0);
   await movePointer(5,5);await until('!document.querySelector(".hwsc-tip.on")');
   await movePointer(points[0].x,points[0].y);await until('document.querySelector(".hwsc-tip.on .hw-icon.is-ready")');
   check(kind+' re-entry reuses the last inspected image',await js('document.querySelector(".hwsc-tip img")===hoverProof.image'));
  }
  // The offscreen test window cannot take OS focus; deliver the same delegated event.
  await js(`${paintedChip}.focus();${paintedChip}.dispatchEvent(new FocusEvent("focusin",{bubbles:true}));true`);await until('document.querySelector(".hwsc-tip .hw-icon.is-ready")');
  check('focused tooltip retains item details and selected artwork',await js(`document.querySelector(".hwsc-tip").textContent.includes(${paintedChip}.getAttribute("aria-label"))&&document.querySelector(".hwsc-tip img").src===${paintedChip}.querySelector("img").src`));
  const before=await js(rackIds);await js('document.querySelector(".hwsc-shuffle").click();true');await waitForRack('unique',before);
  check('shuffle keeps matching images on a new spread',before!==await js(rackIds));
  check('unknown identities keep a semantic fallback without guessing an image',await js('!HWIcons.html({id:"new_future_skill"},"skill").includes("<img")&&HWIcons.url({id:"../escape",icon:"123456789abc"},"skill")===null'));
  for(const width of [320,390,760,1440]){win.setContentSize(width,900);await wait(100);check('collection labels and icons fit '+width,await js('document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll(".hwsc-chip")].every(b=>b.scrollWidth<=b.clientWidth&&b.querySelector(".hwsc-item-name").scrollWidth<=b.querySelector(".hwsc-item-name").clientWidth)'));}
  failImages=true;await js('document.querySelector(".hwsc-tab[data-key=skills]").click();document.querySelector(".hwsc-shuffle").click();true');await wait(500);
  check('failed artwork keeps visible semantic fallback and usable tooltip',await js('(()=>{const b=document.querySelector(".hwsc-chip"),icon=b.querySelector(".hw-icon");b.focus();b.dispatchEvent(new FocusEvent("focusin",{bubbles:true}));return !icon.classList.contains("is-ready")&&!!icon.querySelector("svg")&&document.querySelector(".hwsc-tip").textContent.includes(b.getAttribute("aria-label"))})()'));
  failImages=false;requests=[];await win.loadURL(base+'/database/?type=skill');await until('document.querySelector(".card.has-icon .hw-icon.is-ready")');await wait(250);
  check('database imagery is bounded to nearby results',requests.filter(p=>p.includes('/art/icons/')&&p.endsWith('.webp')).length<80);
  check('nested database paths resolve to the site asset root',await js('[...document.querySelectorAll(".card img[src]")].every(img=>new URL(img.src).pathname.startsWith("/assets/art/icons/skill/"))'));
  await win.loadURL(base+'/database/?type=skill&id=shield_up');await until('document.querySelector("#drawer .hw-icon.is-ready")');
  check('deep-linked skill detail shows its selected icon and canonical description',await js('document.querySelector("#drawer-title").textContent==="Shield Up"&&document.querySelector("#drawer img").src.includes("/skill/shield_up.")&&document.querySelector("#drawer .desc").textContent.length>20'));
  const reviewedIcons=[
   ['skill','elite_mirror_shard'],['support','quick_draw'],['skill','skeletal_rite_rupture'],['skill','court_reprisal'],
   ['skill','gravefathers_lament'],['skill','arclight_rain'],['skill','impale_lance'],['skill','summon_skeleton_mage'],
   ['support','spirit_totem'],['support','ritual_ground'],['skill','skeletal_rattling_arrow'],
   ['skill','leyden_bell'],['skill','witness_glass'],['support','dehiscent_husk'],['unique','bell_jar_of_wardian'],
   ['skill','tolling_writ'],['skill','dismiss_puppets'],['skill','ferrofluid_meniscus'],
   ['skill','peytral_cleave'],['skill','heliacal_vesper'],['support','counterwound_ribbon'],
   ['support','letters_patent'],['support','bimetallic_coil'],
  ];
  for(const [kind,id]of reviewedIcons){
   await win.loadURL(base+'/database/?type='+kind+'&id='+id);await until('document.querySelector("#drawer .hw-icon.is-ready")');
   const entry=selected.find(e=>e.key===kind+':'+id);
   check('current selected painting and label render for '+entry.name,await js(`document.querySelector('#drawer img').src.endsWith(${JSON.stringify('/'+entry.src)})&&document.querySelector('#drawer-title').textContent===${JSON.stringify(entry.name)}`));
  }
  check('startup commander portraits use their authored bodies and carried parts',await js(`(async()=>{
   const rows=await(await fetch('../data/monsters.json')).json(),byId=id=>rows.find(r=>r.id===id),row=byId('grave_colossus');
   const plain=r=>({...r,portraitLook:undefined,raw:{...r.raw,look:'qa_missing_'+r.id}});
   const a=document.createElement('canvas'),b=document.createElement('canvas'),opts={size:160};
   HWPortraits.paintMonsterRow(a,plain(row),id=>plain(byId(id)),opts);
   HWPortraits.paintMonsterRow(b,row,byId,opts);
   return a.toDataURL()!==b.toDataURL()&&b.getContext('2d').getImageData(0,0,b.width,b.height).data.some((v,i)=>i%4===3&&v>0);
  })()`));
  await win.loadURL(base+'/database/?type=unique&id=emberbrand');await until('document.querySelector("#drawer .hw-icon.is-ready")');
  check('unique database detail retains its ring base, modifiers and distinct image',await js('document.querySelector("#drawer img").src.includes("/unique/emberbrand.")&&document.querySelector("#drawer").textContent.includes("Ruby Ring")&&document.querySelectorAll(".db-unique-mods li").length>0'));
  await js('document.querySelector("#drawer .close").click();true');await wait(300);
  const uniques=JSON.parse(fs.readFileSync(path.join(root,'data/uniques.json')));
  check('unique tab covers the current exported roster',await js('document.querySelectorAll(".card[data-type=unique]").length')===uniques.length);
  await js('document.querySelector("#q").value="Ruby Ring";document.querySelector("#q").dispatchEvent(new Event("input",{bubbles:true}));true');await wait(220);
  check('unique search finds its canonical item base',await js('document.querySelectorAll(".card").length>0&&document.querySelectorAll(".card").length<'+uniques.length));
  for(const width of [320,390,760,1440]){win.setContentSize(width,900);await wait(100);check('database cards fit '+width,await js('document.documentElement.scrollWidth<=innerWidth'));}
  check('no page downloads the provenance manifest',!requests.some(p=>p.endsWith('/icons/manifest.json')));
  // Simulate an arbitrarily long decode without relying on machine speed.
  const rally=selected.find(e=>e.key==='skill:court_rally');
  const sample=JSON.stringify({id:rally.id,icon:rally.imageSha256.slice(0,12)});
  requests=[];
  await win.loadURL(base+'/qa-icon.html');
  await js(`(()=>{
    const decode=HTMLImageElement.prototype.decode;
    const hold=new Promise(resolve=>window.resumePainting=resolve);
    HTMLImageElement.prototype.decode=async function(){await decode.call(this);window.decoding=true;await hold;};
    const box=document.createElement('div');document.body.appendChild(box);
    box.innerHTML=HWIcons.html(${sample},'skill')+HWIcons.html({id:'overload'},'skill')
      +HWIcons.html({id:'overload'},'support')+HWIcons.html({id:'unknown'},'skill');
    window.tiles=[...box.children];window.insignia=tiles[3].firstElementChild.innerHTML;
    HWIcons.watch(box);HWIcons.watch(box);return true;
  })()`);
  await until('window.decoding && tiles.slice(0,3).every(t=>t.querySelector(".hw-icon-fallback svg g"))');
  check('drawings stay visible until decode and distinguish overlapping IDs without paintings',
    await js(`!tiles[0].classList.contains('is-ready')&&getComputedStyle(tiles[0].firstElementChild).visibility==='visible'
      &&tiles[1].firstElementChild.innerHTML!==tiles[2].firstElementChild.innerHTML
      &&tiles[3].firstElementChild.innerHTML===insignia&&!!tiles[3].querySelector('svg path')`));
  await js('resumePainting();true');await until('tiles[0].classList.contains("is-ready")');
  check('one shared drawing module and one image request, no per-entry image for unknown IDs',
    requests.filter(p=>p==='/data/icon-drawings.js').length===1&&requests.filter(p=>p.endsWith('.webp')).length===1);
  failImages=true;failDrawings=true;
  await win.loadURL(base+'/qa-icon.html');
  await js(`document.body.insertAdjacentHTML('beforeend',HWIcons.html(${sample},'skill'));HWIcons.watch(document.body);HWIcons.prepare().then(()=>true)`);
  await until('!document.querySelector(".hw-icon img")');
  check('permanent vector insignia survives both a missing drawing module and failed artwork',
    await js(`document.querySelectorAll('.hw-icon-fallback svg path').length===2&&getComputedStyle(document.querySelector('.hw-icon-fallback')).visibility==='visible'`));
  console.log('ICONS '+checks.filter(Boolean).length+'/'+checks.length);if(checks.some(ok=>!ok))process.exitCode=1;
 }catch(error){console.error(error);process.exitCode=1;}
 finally{clearTimeout(timeout);if(win&&!win.isDestroyed())win.destroy();server.close();app.exit(process.exitCode||0);}
});
