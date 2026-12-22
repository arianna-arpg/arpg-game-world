import { pageSealMs,paintPageSeal } from '../render/vis/pageSeal';
import { PanelMotion } from './panelMotion';
import { Z_LADDER } from './zorder';

export class PageSealMotion extends PanelMotion {
  protected override readonly zIndex = Z_LADDER.menuCue;
  show(entry:string,tint:string,panel:HTMLElement,anchor:Element,follow:()=>Element|null,valid:()=>boolean){
    const box=anchor.getBoundingClientRect();
    const folded=anchor.classList.contains('menu-btn'),row=anchor.classList.contains('menu-row');
    const scale=row?Math.min(.83,box.height/40):folded?1.14:Math.min(1,box.width/44);
    const offset={x:row?Math.max(0,box.width/2-63):0,y:folded?(box.top<65?52:-52):0};
    // The tray is positioned outside the dock. A folded shortcut rises
    // above the menu button, within the full viewport.
    const region=folded?document.body:anchor.closest<HTMLElement>('.menu-tray')??panel;
    this.play('pageSeal',region,box,()=>valid()&&!!follow()?.isConnected,pageSealMs,(c,ms,quiet)=>{
      c.scale(scale,scale);
      paintPageSeal(c,entry,tint,ms,quiet);
    },0,follow,26,offset);
  }
}
