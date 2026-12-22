import { memoryFacets, MEMORY_CFG, type MemoryRecallViewData } from '../engine/memories';
import { paintBlock, paintChoice, paintImpression, RECALL_ART, signOf, type Impression } from '../render/vis/recallArt';

export const recallStatus = `<span data-mem-progress aria-live="polite" style="position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden;white-space:nowrap"></span>`;

interface Passage {
  grant:Impression;
  start:number;
  facet:string|null;
  rolling:boolean;
  streamMs:number;
  canvas?:HTMLCanvasElement;
  result?:HTMLElement|null;
}

function clear(canvas:HTMLCanvasElement) {
  const g=canvas.getContext('2d');
  g?.clearRect(0,0,canvas.width,canvas.height);
  return g;
}

/** Canvas clocks live with the pane, not with its disposable DOM rows.
 * Group keys distinguish promises even when they share the same monster. */
export class RecallMotion {
  private passages=new Map<string,Passage>();
  private promises=new Set<string>();
  private currentGroup?:string;
  private chosen?:{ id:string; start:number; canvas?:HTMLCanvasElement };
  private block?:{ gate:NonNullable<MemoryRecallViewData['gate']>; start:number; canvases:HTMLCanvasElement[]; facet:string|null };
  private stopped=false;
  private quiet=false;
  private sourceOrder=new Map<string,number>();

  reset():void {
    this.passages.clear();
    this.promises.clear();
    this.sourceOrder.clear();
    this.stopped=false;
    this.currentGroup=this.chosen=this.block=undefined;
  }

  // A spent source stays under the pointer, including the final row of
  // a full pouch. Neither the reveal nor the next click jumps to a neighbor.
  order(key:string):number {
    if(!this.sourceOrder.has(key))this.sourceOrder.set(key,this.sourceOrder.size);
    return this.sourceOrder.get(key)!;
  }

  receive(key:string,facet:string|null,result:Omit<Impression,'promised'>):void {
    const prev=this.passages.get(key);
    const promised=this.promises.has(key);
    this.passages.set(key,{grant:{...result,promised},facet,
      start:prev?.rolling?prev.start:performance.now(),rolling:!!prev?.rolling,streamMs:0});
    this.currentGroup=key;
    this.stopped=false;
  }

  cancel():void { this.stopped=true; }

  choose(id:string):void {
    this.stopped=false;
    this.currentGroup=undefined;
    this.chosen={id,start:performance.now()};
  }

  sync(menu:HTMLElement,view:MemoryRecallViewData|null,facet:string|null,needsFacet:boolean,active:boolean):void {
    this.quiet=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const now=performance.now(),gate=view?.gate??null;
    const progress=menu.querySelector<HTMLElement>('[data-mem-progress]')!;
    const control=menu.querySelector<HTMLButtonElement>('[data-mem-all]')!;
    if(active)this.stopped=false;
    const phase=gate??(needsFacet&&!facet?'noFacet':active?'flow':this.stopped?'stop':
      this.currentGroup?'reveal':facet?'facet':'rough');
    menu.dataset.recallPhase=phase;
    control.classList.toggle('recall-paused',!!gate&&active);
    const baseTitle = control.dataset.baseTitle ?? (control.dataset.baseTitle = control.title);
    control.title = gate ? `${baseTitle} ${MEMORY_CFG.strings[gate]}`.trim() : baseTitle;
    const status=gate?(active?'Paused — ':'')+MEMORY_CFG.strings[gate]:
      phase==='noFacet'?MEMORY_CFG.strings.noFacet:active?'Opening…':this.stopped?'Stopped':
      this.passages.get(this.currentGroup??'')?.grant.face.name??memoryFacets().find(f=>f.id===facet)?.label??'';
    if(progress.textContent!==status)progress.textContent=status;

    this.promises=new Set(view?.groups.filter(g=>g.pin).map(g=>g.key));
    if(this.chosen){
      const chosen=this.chosen;
      chosen.canvas=Array.from(menu.querySelectorAll<HTMLButtonElement>('[data-mem-facet]'))
        .find(el=>el.dataset.memFacet===chosen.id)?.querySelector<HTMLCanvasElement>('canvas')??undefined;
      if(!chosen.canvas||facet!==chosen.id||this.quiet)this.chosen=undefined;
    }
    this.block=gate?{gate,facet,start:this.block?.gate===gate?this.block.start:now,
      canvases:[...menu.querySelectorAll<HTMLCanvasElement>('canvas[data-recall-block]')]}:undefined;
    for(const holder of menu.querySelectorAll<HTMLElement>('[data-recall-source]')){
      const key=holder.dataset.recallSource!,pass=this.passages.get(key);
      if(!pass)continue;
      const rolling=active&&!gate&&view?.groups[0]?.key===key&&!pass.grant.promised;
      if(pass.rolling&&!rolling){
        pass.streamMs=now-pass.start;
        pass.start=now;
      }
      pass.rolling=rolling;
      pass.canvas=holder.querySelector<HTMLCanvasElement>('canvas[data-recall-echo]')!;
      pass.result=holder.parentElement?.querySelector<HTMLElement>('[data-recall-result]');
    }
    this.frame(now);
  }

  frame(now:number):void {
    const chosen=this.chosen;
    if(chosen?.canvas){
      const g=clear(chosen.canvas),ms=Math.max(0,now-chosen.start);
      if(g&&ms<RECALL_ART.choiceMs)paintChoice(g,chosen.id,ms);
      else this.chosen=undefined;
    }
    if(this.block){
      const {start,gate,canvases,facet}=this.block;
      const ms=this.quiet?RECALL_ART.gateMs:Math.max(0,now-start);
      for(const c of canvases){
        const g=clear(c);
        if(g)paintBlock(g,gate,signOf(facet).color,ms);
      }
      if(ms>=RECALL_ART.gateMs)canvases.length=0;
    }
    for(const [key,pass] of this.passages){
      const c=pass.canvas;
      if(!c?.isConnected){this.passages.delete(key);continue;}
      const g=clear(c),ms=Math.max(0,now-pass.start);
      const wind=pass.grant.promised?RECALL_ART.knownMs:pass.streamMs?RECALL_ART.coastMs:RECALL_ART.driftMs;
      const end=wind+RECALL_ART.lingerMs+RECALL_ART.dissolveMs;
      const resolved=this.quiet||pass.grant.promised||!g||(!pass.rolling&&ms>=wind*(pass.streamMs ? .38:.74));
      if(pass.result){
        pass.result.style.opacity=resolved?'1':'0';
        pass.result.style.visibility=resolved?'visible':'hidden';
      }
      if(!g||(!pass.rolling&&ms>=end)){
        c.dataset.recallEcho='';
        this.passages.delete(key);
        continue;
      }
      c.dataset.recallEcho=pass.rolling?'rolling':resolved?'resolved':'recalling';
      if(!this.quiet||!pass.rolling)paintImpression(g,pass.grant,pass.facet,ms,pass.rolling,this.quiet,pass.streamMs);
    }
  }
}
