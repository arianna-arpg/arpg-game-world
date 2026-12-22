import { PASSAGE_STYLES, WAYPOINT_REFUSAL_INK, type WaypointBlock } from '../data/passageArt';
import { paintPassage } from '../render/vis/passage';

let clearPrevious: (()=>void) | undefined;

/** A world-map click can cover the traveller. Echo the same short sign beside the chosen node. */
export function showWaypointBlock(map:HTMLElement,node:SVGElement,id:string,block:WaypointBlock):void {
  clearPrevious?.();
  const canvas=document.createElement('canvas');
  const cssSize=56, pixels=window.devicePixelRatio||1;
  const selector='[data-wp="'+CSS.escape(id)+'"]';
  // A berth and the central stone may share a destination. Follow the clicked mouth.
  const index=Array.from(map.querySelectorAll<SVGElement>(selector)).indexOf(node);
  canvas.width=canvas.height=Math.round(cssSize*pixels);
  canvas.dataset.waypointBlock=block;canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',PASSAGE_STYLES[block].hint);
  Object.assign(canvas.style,{position:'absolute',pointerEvents:'none',width:cssSize+'px',height:cssSize+'px',zIndex:'1'});
  const c=canvas.getContext('2d');if(!c)return;
  map.appendChild(canvas);
  const born=performance.now(),life=PASSAGE_STYLES[block].seconds;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const glow=document.createElementNS('http://www.w3.org/2000/svg','circle');
  glow.dataset.waypointPulse=block;
  glow.setAttribute('pointer-events','none');
  glow.setAttribute('fill',WAYPOINT_REFUSAL_INK.fill);glow.setAttribute('stroke',WAYPOINT_REFUSAL_INK.rim);
  glow.setAttribute('stroke-width','1.7');
  let pending=0;
  let timer=0;
  const clear=()=>{cancelAnimationFrame(pending);window.clearTimeout(timer);canvas.remove();glow.remove();if(clearPrevious===clear)clearPrevious=undefined;};
  clearPrevious=clear;
  const draw=(now:number)=>{
    const t=reduced ? .35 : (now-born)/(1000*life);
    const anchor=map.contains(node)?node:map.querySelectorAll<SVGElement>(selector)[index];
    const rect=anchor?.getBoundingClientRect(),panel=map.getBoundingClientRect();
    if(!rect?.width||!rect.height||!panel.width||(!reduced&&t>=1)){clear();return;}
    if(canvas.parentNode!==map)map.appendChild(canvas);
    const group=anchor?.closest<SVGGElement>('g[data-zone]'),parent=group?.getScreenCTM();
    if(group&&parent){
      if(glow.parentNode!==group)group.appendChild(glow);
      const point=new DOMPoint(rect.x+rect.width/2,rect.y+rect.height/2).matrixTransform(parent.inverse());
      const beat=Math.max(0,Math.min(1,t/.43));
      const pulse=Math.sin(Math.PI*beat);
      glow.setAttribute('cx',String(point.x));glow.setAttribute('cy',String(point.y));
      glow.setAttribute('r',String(5+12*beat));
      glow.setAttribute('fill-opacity',String(.84*pulse));glow.setAttribute('stroke-opacity',String(.94*pulse));
    }
    const scale=panel.width/map.offsetWidth;
    const x=(rect.x+rect.width/2-panel.left)/scale-map.clientLeft;
    const y=(rect.top-panel.top)/scale-map.clientTop;
    canvas.style.left=(map.scrollLeft+Math.max(0,Math.min(map.clientWidth-cssSize,x-cssSize/2)))+'px';
    canvas.style.top=(map.scrollTop+(y>=cssSize?y-cssSize+4:y+rect.height/scale-4))+'px';
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
    c.setTransform(pixels*1.65,0,0,pixels*1.65,canvas.width/2,canvas.height/2);
    paintPassage(c,{pos:{x:0,y:0},radius:20,color:PASSAGE_STYLES[block].color,life:(1-t)*life,maxLife:life},t,block);
    if (reduced) timer=window.setTimeout(clear, Math.round(life * 550));
    else pending=requestAnimationFrame(draw);
  };
  draw(born);
}
