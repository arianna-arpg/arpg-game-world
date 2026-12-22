import { type SkillInstance, type TreeBlock, treeNodeBlock, SKILL_LEVEL_BANDS } from '../engine/skills';
import { treeGraph, treePrereqPath, treeSpentCount } from '../engine/skilltree';
import { empowermentPassive, treeInstanceNodeRanks, treePointBudget } from '../engine/skillEmpowerment';
import { BRANCH_CUE, paintTreeBlock, paintBranchContact, isFieldBlock, isBranchLock, type BranchPoint } from '../render/vis/branchArt';
import { refusalShakeX } from '../render/vis/skillRefusal';
import { makeVeilRenderer } from './passiveEntrance';
import { uiScaleNow } from './uiScale';
import { Z_LADDER } from './zorder';

/** Work in node ids, never labels. The same Art can be panned, redrawn or
 * reopened for another seat during the animation. */
export function branchHints(inst:SkillInstance,id:string,block:TreeBlock){
  const def=inst.def,graph=treeGraph(def),spent=inst.treeNodes??[];
  const guides:string[]=[],path:string[]=[],milestones:number[]=[];
  if(!graph)return {guides,path,milestones};
  switch(block.reason){
    case 'path':{
      path.push(...treePrereqPath(def,spent,id));
      if(path.length)guides.push(path[path.length-1]);
      break;
    }
    case 'passive':
      for(const key of graph.order){
        if(empowermentPassive(def,key)&&treeSpentCount(spent,key)<treeInstanceNodeRanks(inst,key)
          && !treeNodeBlock(inst,key))guides.push(key);
      }
      break;
    case 'level':case 'next':case 'full':
      for(const [i,level] of SKILL_LEVEL_BANDS.entries()){
        if(block.reason==='full')milestones.push(i);
        else if(level>inst.level){milestones.push(i);break;}
      }
      break;
  }
  return {guides,path,milestones};
}

interface ActiveBranch {
  brush:CanvasRenderingContext2D;
  block:TreeBlock;
  inst:SkillInstance;
  hints:ReturnType<typeof branchHints>;
  panel:HTMLElement;
  target:()=>Element|null;
  valid:()=>boolean;
  quiet:boolean;
  moved?:{ tile:HTMLElement|SVGElement; translate:string };
  film?:{ canvas:HTMLCanvasElement; paint:(t:number)=>void };
}

/** A single transparent layer can connect several nodes and the point
 * ledger. Keep it out of pointer hit testing and the tree's fit calculation. */
export class BranchMotion {
  private active?:ActiveBranch;
  private raf=0;
  get reason(){return this.active?.block.reason;}

  show(panel:HTMLElement,target:()=>Element|null,inst:SkillInstance,id:string,block:TreeBlock,valid:()=>boolean){
    this.stop();
    const canvas=document.createElement('canvas');
    canvas.dataset.branchMotion=block.reason;
    canvas.style.cssText=`position:fixed;pointer-events:none;z-index:${Z_LADDER.panelCue}`;
    canvas.setAttribute('aria-hidden','true');
    const brush=canvas.getContext('2d');
    if(!brush)return;
    const quiet=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.active={panel,target,inst,block,valid,quiet,brush,hints:branchHints(inst,id,block)};
    document.body.appendChild(canvas);
    const start=performance.now();
    const tick=()=>{
      this.frame(performance.now()-start);
      if(this.active)this.raf=requestAnimationFrame(tick);
    };
    this.raf=requestAnimationFrame(tick);
  }
  stop(){
    cancelAnimationFrame(this.raf);
    const moved=this.active?.moved;
    if(moved)moved.tile.style.translate=moved.translate;
    this.active?.brush.canvas.remove();
    this.active=undefined;
  }
  frame(ms:number){
    if(!this.active)return;
    const {panel,target,inst,block,quiet,valid,hints,brush:c}=this.active;
    const field=isFieldBlock(block),lock=isBranchLock(block);
    const duration=field?BRANCH_CUE.flash:lock?BRANCH_CUE.paper:BRANCH_CUE.duration;
    if(ms>=(quiet?BRANCH_CUE.reduced:duration)||!valid())return this.stop();
    const tile=target();
    if(!tile?.isConnected)return this.stop();
    if(field&&!quiet&&(tile instanceof SVGElement||tile instanceof HTMLElement)){
      // Use the hotbar recoil in screen pixels, even inside a zoomed SVG.
      const last=this.active.moved;
      if(last?.tile!==tile){
        if(last)last.tile.style.translate=last.translate;
        this.active.moved={tile,translate:tile.style.translate};
      }
      const dx=refusalShakeX(ms/1000);
      const scale=tile instanceof SVGGraphicsElement?tile.getScreenCTM()?.a:uiScaleNow();
      tile.style.translate=dx?(dx/(scale||1))+'px 0':this.active.moved!.translate;
    }
    const bounds=panel.getBoundingClientRect(),b=tile.getBoundingClientRect();
    if(!b.width||!b.height||b.bottom<=bounds.top||b.top>=bounds.bottom||b.right<=bounds.left||b.left>=bounds.right)return this.stop();
    const button=tile instanceof HTMLButtonElement;
    const cover=button||field||lock?b:bounds;
    const margin=BRANCH_CUE.radius*2;
    const left=Math.floor(cover.left)-margin,top=Math.floor(cover.top)-margin;
    const w=Math.ceil(cover.width)+2*margin,h=Math.ceil(cover.height)+2*margin;
    const cv=c.canvas;
    if(cv.width!==w*2||cv.height!==h*2){
      cv.width=w*2;cv.height=h*2;
      cv.style.width=w+'px';cv.style.height=h+'px';
    }
    cv.style.left=left+'px';cv.style.top=top+'px';
    c.setTransform(2,0,0,2,0,0);
    c.clearRect(0,0,w,h);
    const center=(r:DOMRect):BranchPoint=>({x:r.left-left+r.width/2,y:r.top-top+r.height/2,r:Math.min(19,r.width/2)});
    const at=center(b);
    if(field||lock){
      if(!button)at.r=b.width/2;
      if(button&&lock){
        if(!this.active.film){
          const sheet=document.createElement('canvas');
          sheet.width=Math.ceil(b.width);sheet.height=Math.ceil(b.height);
          const ctx=sheet.getContext('2d');
          if(ctx)this.active.film={canvas:sheet,paint:makeVeilRenderer(sheet,ctx,{x:.45,y:.5,rx:.15,ry:.2})};
        }
        this.active.film?.paint(quiet?0:Math.max(0,1-ms/530));
      }
      paintBranchContact(c,block,at,button?b:null,ms,quiet,this.active.film?.canvas);
      return;
    }
    const path:BranchPoint[]=[],guides:BranchPoint[]=[],milestones:BranchPoint[]=[];
    if(button){
      // Leave the label and preview visible on a full-width choice row.
      at.x=Math.min(innerWidth-20,b.right+10)-left;
    }else{
      const marks=(ids:string[],out:BranchPoint[])=>{
        for(const id of ids){
          const rect=panel.querySelector('.st-node[data-node="'+CSS.escape(id)+'"]')?.getBoundingClientRect();
          if(rect?.width)out.push(center(rect));
        }
      };
      marks(hints.path,path);marks(hints.guides,guides);
      for(const i of hints.milestones){
        const rect=panel.querySelector('.tree-point[data-point="'+i+'"]')?.getBoundingClientRect();
        if(rect?.width)milestones.push(center(rect));
      }
    }
    paintTreeBlock(c,block,{at,button,path,guides,milestones,color:inst.def.color,budget:treePointBudget(inst).ability},ms,quiet);
    // The graph's native names must stay readable under a moving trace.
    // Measure from the live lens, including zoom and the inward rim labels.
    if (!button && (path.length || guides.length)) {
      for (const label of panel.querySelectorAll('.st-svg .st-label')) {
        const r=label.getBoundingClientRect();
        c.clearRect(r.x-left-1,r.y-top,r.width+2,r.height);
      }
    }
  }
}
