import { COSMETICS } from '../engine/cosmetics';
import { SYMBOL_MODES, hasNumbers, hasSymbol, symbolDesign, symbolsFor, type SymbolChannel, type SymbolChoice } from '../engine/combatSymbols';
import { mendStyles, type MendCue } from '../engine/mendCue';
import { symbolSources, type SymbolSource } from '../data/combatSymbolSources';
import { floatKindOn } from '../world/bulletins';
import { cosmeticAcquisition, equipCombatSymbol, ownsCosmetic } from '../meta/cosmetics';
import type { Account } from '../meta/account';
import { crest, mendMeter } from '../render/vis/mendArt';
import { damageMark, impactSymbol } from '../render/vis/combatSymbols';
import { renderInterfacePage } from './interfacePage';
import { esc } from './dom';
import { hollowWakeMenuHeader } from './brand';

const css=`
.wardrobe .cs-layout{display:grid;grid-template-columns:minmax(230px,.9fr) minmax(340px,1.6fr);gap:24px;align-items:start}
.wardrobe .cs-layout h2{margin:0 0 6px;font:19px Georgia,serif;color:var(--inv-title)}
.wardrobe .cs-tabs{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:12px}
.wardrobe .cs-tabs button{flex:1 0 auto;padding:7px 10px}
.wardrobe .cs-layout label{display:block;color:var(--inv-muted);font-size:12px;margin:8px 0}
.wardrobe .cs-layout :is(select,input){display:block;width:100%;min-width:0;box-sizing:border-box;margin-top:4px}
.wardrobe .cs-layout canvas{box-sizing:border-box}
.wardrobe .cs-collection{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(112px,100%),1fr));gap:7px;max-height:360px;overflow:auto;padding:2px}
.wardrobe button.cs-mark{position:relative;min-width:0;display:grid;justify-items:center;gap:3px;padding:6px 1px 7px;background:radial-gradient(ellipse at 50% 25%,#34404444,transparent 74%),var(--inv-control-fill)}
.wardrobe .cs-mark canvas{border:none;width:66px;height:40px}
.wardrobe .cs-mark[aria-pressed=true]{box-shadow:inset 0 0 15px #cfad6238;border-color:var(--inv-light)}
.wardrobe .cs-mark small{font-size:10px;line-height:1.3;color:var(--inv-light)}
.wardrobe .cs-mark[data-locked=true] canvas{opacity:.7}
.wardrobe .cs-mark[data-locked=true] small{color:var(--inv-muted)}
.wardrobe .cs-info{min-height:58px;padding:12px 0;font-size:13px;line-height:1.5}
.wardrobe .cs-info strong{color:var(--inv-title)}
.wardrobe .cs-footer{display:flex;gap:9px;align-items:center;flex-wrap:wrap;width:100%}
.wardrobe [data-cs-note]{flex:1;color:var(--inv-light);font-size:12px}
.wardrobe [data-cs-sample]{background:radial-gradient(ellipse,#243132,#0b151a)}
.wardrobe [data-cs-readout]{font:12px/1.5 'Segoe UI',sans-serif;min-height:36px;display:block;margin-top:8px}
@media(max-width:780px){.wardrobe .cs-layout{grid-template-columns:1fr;gap:12px}.wardrobe [data-cs-sample]{max-width:320px;margin:auto}}
`;

export function renderWardrobeSymbols(root:HTMLElement,account:Account,known:readonly {id:string}[],
    kinds:Record<string,boolean>|undefined,save:()=>void,back:()=>void):()=>void{
  const state=account.cosmetics;
  const looks=Object.values(COSMETICS).filter(d=>d.slot==='combatSymbol');
  const ready=new Set(known.map(s=>s.id));
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let channel:SymbolChannel='healing',rows:SymbolSource[]=[],source:SymbolSource,draft:SymbolChoice;
  const button=(id:string,name:string)=>`<button class="cs-mark" data-cs-look="${esc(id)}"><canvas width="132" height="80" aria-hidden="true"></canvas>${esc(name)}<small></small></button>`;
  renderInterfacePage(root,{id:'combat-symbols',label:'Combat symbols',className:'wardrobe',body:`
    <style>${css}</style>${hollowWakeMenuHeader()}
    <header><div><div class="wd-eyebrow">Wardrobe</div><h1>Combat symbols</h1></div>
      <small>Changes apply to your screen. Art skins and colors stay as equipped.</small></header>
    <div class="cs-layout"><aside>
      <div class="cs-tabs" role="group" aria-label="Combat feedback">
        <button data-cs-channel="healing">Healing</button><button data-cs-channel="damage">Damage</button>
      </div>
      <canvas data-cs-sample width="600" height="252" aria-label="Animated combat preview"></canvas>
      <label>Source group<select data-cs-group></select></label>
      <label>Find a source<input type="search" data-cs-find placeholder="Art, effect or Inscription"></label>
      <label>Apply to<select data-cs-source></select></label>
      <small data-cs-readout></small>
    </aside><section><h2>Show in combat</h2>
      <div class="cs-tabs" role="group" aria-label="Display mode">${Object.entries(SYMBOL_MODES).map(([key,label])=>`<button data-cs-mode="${key}">${label}</button>`).join('')}</div>
      <h2>Symbol</h2>
      <div class="cs-collection">${button('','Original')}${looks.map(d=>button(d.id,d.name)).join('')}</div>
      <div class="cs-info" data-cs-info></div>
    </section></div>`,footer:`<div class="cs-footer"><button data-cs-back data-front-back>Back to Wardrobe</button><span data-cs-note role="status"></span>
      <button data-cs-reset></button><button class="wd-primary" data-cs-apply>Apply</button></div>`});
  const get=<T extends HTMLElement=HTMLElement>(key:string)=>root.querySelector<T>('[data-cs-'+key+']')!;
  const buttons=(key:string)=>Array.from(root.querySelectorAll<HTMLButtonElement>('[data-cs-'+key+']'));
  const sample=get<HTMLCanvasElement>('sample'),c=sample.getContext('2d')!;
  const find=get<HTMLInputElement>('find'),group=get<HTMLSelectElement>('group'),select=get<HTMLSelectElement>('source');
  const apply=get<HTMLButtonElement>('apply'),reset=get<HTMLButtonElement>('reset');
  const amount=()=>hasNumbers(draft)&&!source.quiet&&floatKindOn(kinds,channel==='damage'?'dmg':'healing');
  const effective=()=>symbolsFor(state.symbolPrefs,channel,source.key.split('/')[1],
    source.group==='Damage type'?undefined:source.damageType);
  const native=()=>channel==='healing'?source.mend??mendStyles.mend:damageMark(draft,source.damageType);
  const art=()=>symbolDesign(draft)??native();
  const show=(key:string,value:string)=>{for(const el of buttons(key))el.setAttribute('aria-pressed',String(el.getAttribute('data-cs-'+key)===value))};
  let began=0,last=0,frame=0;
  function draw(now:number){
    c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,300,126);
    const heal=channel==='healing',n=amount(),mark=hasSymbol(draft);
    const t=reduced.matches ? .4 : Math.min(1,((now-began)%2150)/1550);
    const cue:MendCue={...art(),from:.44,to:.76,left:1-t,duration:1,quiet:!!source.quiet};
    c.save();c.translate(150,66);c.scale(1.95,1.95);
    const start=t<.025,bar=heal?(start ? .44 : .76):(start ? .84 : .52);
    c.fillStyle='#081115';c.fillRect(-43,11,86,6);
    c.fillStyle=heal?'#409f65':'#bc423f';c.fillRect(-42,12,84*bar,4);
    if(heal&&mark)mendMeter(c,cue,-42,12,84,.76,n?55:0,n?14:-4,reduced.matches);
    const rise=reduced.matches?0:t*9;
    c.globalAlpha=Math.min(1,t*11,(1-t)*4);
    if(!heal&&mark)impactSymbol(c,art(),{life:1-t,maxLife:1,pos:{x:0,y:0},size:15,color:'#fff',text:''},n?-22:0,-1-rise,n?24:29,reduced.matches);
    if(n){
      c.font='bold 15px Verdana';c.textAlign='center';c.fillStyle=heal?'#94e2a0':'#ffe6c2';
      c.strokeStyle='#0a0a10';c.lineWidth=2.6;
      const x=mark&&!heal?9:0;
      c.strokeText(heal?'+58':'124',x,3-rise);c.fillText(heal?'+58':'124',x,3-rise);
    }
    c.restore();
  }
  function tick(now:number){
    if(!sample.isConnected||root.classList.contains('hidden'))return;
    if(!document.hidden&&now-last>=33){draw(now);last=now;}
    if(!reduced.matches)frame=requestAnimationFrame(tick);
  }
  function refresh(){
    const saved=effective(),def=draft.look?COSMETICS[draft.look]:undefined;
    const locked=!!def&&!ownsCosmetic(state,def.id);
    const own=state.symbolPrefs?.[source.key];
    show('channel',channel);show('mode',draft.mode);show('look',draft.look??'');
    for(const el of buttons('look')){
      const id=el.dataset.csLook!,unlocked=!id||ownsCosmetic(state,id);
      const paint=id?COSMETICS[id].paint.symbol!:channel==='healing'?source.mend??mendStyles.mend:damageMark({mode:'symbol'},source.damageType);
      const ctx=el.querySelector('canvas')!.getContext('2d')!;
      ctx.clearRect(0,0,132,80);
      crest(ctx,{...paint,quiet:false,from:0,to:.4,left:.57,duration:1},66,42,3,true);
      el.dataset.locked=String(!unlocked);
      el.querySelector('small')!.textContent=!unlocked?'Locked':(saved.look??'')===id?'Equipped':id?'Owned':'By source';
    }
    get('info').innerHTML=def?`<strong>${esc(def.name)}</strong> · ${esc(def.description)}<br><small>${esc(locked?cosmeticAcquisition(def.id):def.collection+' · '+def.author)}</small>`:
      '<strong>Original</strong> · '+(channel==='healing'?'Each heal uses its own design.':'The symbol follows the damage type. Mixed totals use the dominant type.');
    const hint=!hasNumbers(draft)?'':source.quiet?'This effect has no floating amount.':!amount()?'Numbers are off in Options → Notifications.':'';
    get('readout').textContent=(own?'Equipped':'Inherited')+' · '+(saved.look?COSMETICS[saved.look].name:'Original')+' · '+SYMBOL_MODES[saved.mode]+(hint?' · '+hint:'');
    apply.disabled=locked||!select.value;
    reset.textContent=source.group==='Default'?'Restore default':'Remove override';
    reset.disabled=!own||!select.value;
    cancelAnimationFrame(frame);began=performance.now();draw(began+580);
    if(!reduced.matches)frame=requestAnimationFrame(tick);
  }
  function choose(){
    source=rows.find(r=>r.key===select.value)??rows[0];draft={...effective()};
    get('note').textContent=select.value?'':'No matching sources.';refresh();
  }
  function filter(){
    const q=find.value.trim().toLowerCase();
    const eligible=rows.filter(r=>(!group.value||group.value===r.group||group.value==='saved'&&state.symbolPrefs?.[r.key]||
      group.value==='known'&&r.group==='Art'&&ready.has(r.key.split(':')[1]))&&(!q||r.label.toLowerCase().includes(q)||r.key.split('/')[1]?.toLowerCase().includes(q)));
    const named=new Set<string>(),duplicates=new Set<string>();
    for(const r of eligible){if(named.has(r.label))duplicates.add(r.label);named.add(r.label)}
    select.replaceChildren(...eligible.map(r=>new Option(r.label+(duplicates.has(r.label)?' · '+r.key.split('/')[1]:''),r.key)));
    if(eligible.some(r=>r.key===source?.key))select.value=source.key;
    choose();
  }
  function load(next:SymbolChannel){
    channel=next;find.value='';
    rows=symbolSources(channel);
    rows.splice(1,rows.length-1,...rows.slice(1).sort((a,b)=>a.label.localeCompare(b.label)));
    group.replaceChildren(new Option('All sources',''),new Option('My Arts','known'),new Option('My overrides','saved'),
      ...[...new Set(rows.slice(1).map(r=>r.group))].map(g=>new Option(g,g)));
    filter();
  }
  for(const el of buttons('channel'))el.onclick=()=>load(el.dataset.csChannel as SymbolChannel);
  for(const el of buttons('mode'))el.onclick=()=>{draft.mode=el.dataset.csMode as SymbolChoice['mode'];get('note').textContent='';refresh()};
  for(const el of buttons('look'))el.onclick=()=>{
    draft.look=el.dataset.csLook||undefined;
    if(!hasSymbol(draft))draft.mode=draft.mode==='number'?'paired':'symbol';
    get('note').textContent='';refresh();
  };
  apply.onclick=()=>{
    if(select.value&&equipCombatSymbol(account,source.key,draft)){
      save();refresh();get('note').textContent='Saved for '+source.label+'.';
    }
  };
  reset.onclick=()=>{
    if(select.value&&equipCombatSymbol(account,source.key)){
      save();if(group.value==='saved')filter();else choose();get('note').textContent='Restored.';
    }
  };
  const onReduced=()=>{cancelAnimationFrame(frame);draw(performance.now());if(!reduced.matches)frame=requestAnimationFrame(tick)};
  reduced.addEventListener('change',onReduced);
  const cleanup=()=>{cancelAnimationFrame(frame);reduced.removeEventListener('change',onReduced)};
  group.onchange=filter;find.oninput=filter;select.onchange=choose;
  get('back').onclick=()=>{cleanup();back()};
  load('healing');
  return cleanup;
}
