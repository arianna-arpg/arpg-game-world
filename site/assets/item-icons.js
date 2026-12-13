/* Small shared artwork adapter. No provenance download or eager image pool. */
(function(){
 'use strict';
 var source=document.currentScript?.src,siteRoot=source?new URL('../',source):new URL(document.documentElement.dataset.page==='home'?'./':'../',location.href),pending=new Set();
 var esc=function(value){return String(value).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
 function url(entry,kind){return entry&&['skill','support','unique'].includes(kind)&&/^[a-z0-9_-]+$/.test(entry.id||'')&&/^[a-f0-9]{12}$/.test(entry.icon||'')?new URL('assets/art/icons/'+kind+'/'+entry.id+'.'+entry.icon+'.webp',siteRoot).href:null;}
 // The insignia is inline even if both the optional module and the image fail.
 // The site icon tests check its paths against the game's permanent mark.
 var insignia='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" stroke="#f4ebd7" fill="none" stroke-linecap="round">'+
  '<path d="M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3M12 8.7A3.3 3.3 0 1 0 12 15.3A3.3 3.3 0 1 0 12 8.7M12 3V8.7M4.2 16.5L9.15 13.65M19.8 16.5L14.85 13.65" stroke-width="1.5"/>'+
  '<path d="M12 1.3A1.7 1.7 0 1 0 12 4.7A1.7 1.7 0 1 0 12 1.3M4.2 14.8A1.7 1.7 0 1 0 4.2 18.2A1.7 1.7 0 1 0 4.2 14.8M19.8 14.8A1.7 1.7 0 1 0 19.8 18.2A1.7 1.7 0 1 0 19.8 14.8" fill="currentColor" stroke-width=".85"/></svg>';
 var drawing,preparing;
 function prepare(){
  if(!preparing)preparing=import(new URL('data/icon-drawings.js',siteRoot).href)
   .then(function(module){drawing=module.drawing;}).catch(function(){/* Inline faces remain available offline. */});
  return preparing;
 }
 function html(entry,kind,fallback){
  var src=url(entry,kind),id=kind==='unique'?entry?.category:entry?.id;
  var key=id&&/^[a-z0-9_-]+$/.test(id)?kind+':'+id:'';
  return '<span class="hw-icon" aria-hidden="true" data-hw-drawing="'+esc(key)+'"><span class="hw-icon-fallback">'+(fallback||insignia)+'</span>'+
   (src?'<img data-hw-icon="'+esc(src)+'" width="256" height="256" alt="" decoding="async" loading="lazy">':'')+'</span>';
 }
 function engrave(icon,key){
  if(!drawing||!icon?.isConnected||icon.classList.contains('is-ready'))return;
  var svg=drawing(...key.split(':'));
  if(svg)icon.firstElementChild.innerHTML=svg;
 }
 function load(icon){
  pending.delete(icon);observer?.unobserve(icon);
  if(!icon.isConnected||!icon.hasAttribute('data-hw-drawing'))return;
  var key=icon.dataset.hwDrawing,img=icon.querySelector('img[data-hw-icon]');
  delete icon.dataset.hwDrawing;
  if(key){
   if(drawing)engrave(icon,key);
   else if(typeof WeakRef==='function'){
    var ref=new WeakRef(icon);
    prepare().then(function(){engrave(ref.deref(),key);});
   }else prepare().then(function(){engrave(icon,key);});
  }
  if(!img)return;
  // Keep the drawing until there is a decoded replacement. An error never
  // clears the face, and a late module cannot cover an already painted tile.
  function ready(){if(img.naturalWidth)img.parentElement?.classList.add('is-ready');}
  function failed(){img.remove();}
  img.addEventListener('load',function(){
   if(img.decode)img.decode().then(ready,failed);else ready();
  },{once:true});
  img.addEventListener('error',failed,{once:true});
  img.src=img.dataset.hwIcon;delete img.dataset.hwIcon;
 }
 var observer=typeof IntersectionObserver==='function'?new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.isIntersecting)load(entry.target);});},{rootMargin:'250px 0px'}):null;
 function watch(root){
  pending.forEach(function(icon){if(!icon.isConnected){observer?.unobserve(icon);pending.delete(icon);}});
  root.querySelectorAll('.hw-icon[data-hw-drawing]').forEach(function(icon){
   if(pending.has(icon))return;
   if(observer){pending.add(icon);observer.observe(icon);}else load(icon);
  });
 }
 window.HWIcons={html:html,watch:watch,url:url,prepare:prepare};
 var style=document.createElement('style');style.textContent=
 '.hw-icon{position:relative;display:inline-grid;place-items:center;width:40px;height:40px;flex:0 0 auto;overflow:hidden;border:1px solid #ae946844;background:#13131b;box-shadow:inset 0 0 0 2px #0003;vertical-align:middle;color:var(--c,var(--accent,#b8a077))}'+
 '.hw-icon-fallback{display:grid;place-items:center;width:100%;height:100%}.hw-icon-fallback svg{width:75%;height:75%}.hw-icon-fallback svg[width]{width:100%;height:100%}'+
 '.hw-icon img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;opacity:0}.hw-icon.is-ready img{opacity:1}.hw-icon.is-ready .hw-icon-fallback{visibility:hidden}'+
 '.hwsc-chip>.hw-icon{width:40px;height:40px}.hwsc-tip>.hw-icon{float:right;width:76px;height:76px;margin:0 0 10px 14px}.hwsc-tip:after{content:"";display:table;clear:both}'+
 '.card>.hw-icon{float:left;width:48px;height:48px;margin:0 12px 7px 0}.card.has-icon .cname{display:block;min-height:48px}.card.has-icon .cname .dot{display:none}.card.has-icon .kindpill{display:inline-block;margin-left:6px}.card.has-icon .cdesc{clear:both}'+
 '.drawer .dhead>.hw-icon{width:64px;height:64px}.drawer .dhead .titles{min-width:0}.db-unique-mods{padding:0;list-style:none;color:var(--ink-dim)}.db-unique-mods li{margin-bottom:9px}.db-unique-flavor{color:var(--ink-faint);font-style:italic;margin:18px 0}'+
 '@media(max-width:760px){.hwsc-chip>.hw-icon{width:34px;height:34px}}@media(max-width:420px){.drawer .dhead{padding:18px 16px;gap:10px}.drawer .dhead>.hw-icon{width:48px;height:48px}.drawer h2{font-size:22px}}';document.head.appendChild(style);
})();
