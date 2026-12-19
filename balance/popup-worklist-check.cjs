// Run with Electron and an optional path to a portable copy of remaining.html.
const path=require('node:path'),assert=require('node:assert/strict');
const {app,BrowserWindow}=require('electron');
const {makeTempDir}=require('../scripts/temp-dir.cjs');
app.setPath('userData',makeTempDir('hollow-popup-worklist-'));
app.disableHardwareAcceleration();
const report=process.argv[2]||path.join(__dirname,'reports/gameplay-text-audit/remaining.html');
function inspect(narrow){
  const $=s=>document.querySelector(s),cards=()=>[...document.querySelectorAll('article')];
  const input=$('#q'),inventory=JSON.parse($('#inventory').textContent);
  const test=(ok,name)=>{if(!ok)throw Error(name);};
  const count=key=>inventory.groups.filter(g=>key==='direct'?g.rows.some(r=>r.direct):g.status===key).length;
  const fits=()=>document.documentElement.scrollWidth<=innerWidth&&cards().every(c=>c.scrollWidth<=c.clientWidth+1);
  test(cards().length===(inventory.start==='all'?inventory.groups.length:count(inventory.start??'first'))&&fits(),'starting view');
  const star=$('.star');
  test(star.getAttribute('aria-pressed')===String(narrow),'saved pick');
  if(!narrow)star.click();
  $('.saved').click();
  test(cards().length===1,'shortlist');
  if(narrow) $('.star').click();
  $('#reset').click();
  test(cards().length===inventory.groups.length,'all groups');
  for(const detail of document.querySelectorAll('summary'))detail.click();
  test(fits(),'expanded width '+innerWidth);
  const locations=document.querySelectorAll('.source').length;
  for(const k of Object.keys(inventory.labels)){
    $('button.'+k).click();test(cards().length===count(k),'status '+k);
  }
  for(const opt of Array.from($('#area').options).slice(1)){
    $('#area').value=opt.value;$('#area').onchange();
    test(cards().length===inventory.groups.filter(g=>g.area===opt.value).length,'area '+opt.value);
  }
  $('#reset').click();
  for(const b of document.querySelectorAll('[data-pending]')){
    b.click();
    test(cards().length===1&&cards()[0].querySelector('details').open&&fits(),'jump to '+b.textContent);
    $('#reset').click();
  }
  if(count('traced')){
    $('#inspect-callers').click();
    const traced=inventory.groups.filter(g=>g.status==='traced').flatMap(g=>g.rows);
    test(cards().length===count('traced')&&cards().every(c=>c.querySelector('details').open)&&fits(),'caller evidence');
    test(traced.every(r=>r.proof&&$('#cards').textContent.includes(r.proof)),'missing proof');
    $('#reset').click();
  }
  if(inventory.directCount){
    const tally=[...document.querySelectorAll('.breakdown strong')].reduce((n,el)=>n+Number(el.textContent),0);
    test(tally===inventory.directCount,'direct text breakdown');
    $('#inspect-direct').click();
    test(cards().length===count('direct')&&document.querySelectorAll('.source').length===inventory.directCount&&fits(),'direct text locations');
    $('#reset').click();
  }
  const first=inventory.groups.find(g=>g.status===(inventory.start??'first'))??inventory.groups[0];
  const owner=first.rows[0].context;
  input.value=owner;input.oninput();
  test(cards().some(c=>c.innerText.includes(first.name)),'source search');
  input.value='missing-no-result-123';input.oninput();test($('.empty')&&!cards().length,'empty results');
  $('#reset').click();$('button.'+(inventory.start??'first')).click();
  return {width:innerWidth,locations,groups:inventory.groups.length,unclassified:count('verify')&&inventory.groups.filter(g=>g.area==='Unclassified').length};
}
app.whenReady().then(async()=>{
  const win=new BrowserWindow({width:1150,height:880,useContentSize:true,show:false});
  try {
    for(const narrow of [false,true]){
      if(narrow)win.setContentSize(375,740);
      await win.loadFile(path.resolve(report));
      const result=await win.webContents.executeJavaScript('('+inspect.toString()+')('+narrow+')');
      console.log(result);assert(result.locations>0&&result.groups>0);
      if(!narrow&&process.argv.includes('--sheet')){
        await new Promise(done=>setTimeout(done,200));
        const shot=await win.webContents.capturePage();
        require('node:fs').writeFileSync(path.join(__dirname,'reports/combat-popup-review/worklist.png'),shot.toPNG());
      }
    }
  }finally{win.destroy();}
}).then(()=>app.exit(0),e=>{console.error(e);app.exit(1);});
