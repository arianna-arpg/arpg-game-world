import { line, gleam } from './waymarkBrush';
import { pose, frond, ramp, pale, pi } from './keeperBrush';
import { panel } from './odysseyBrush';
import { padDisplay } from '../../core/gamepad';
import { keyDisplay, type Settings } from '../../meta/settings';
import type { ActiveStatus } from '../../engine/status';
import { STATUS_DEFS } from '../../engine/status';
import { currentInterfaceTokens } from '../../ui/interfaceStyle';

const pinFaceWidthCache = new Map<string, number>();

function measurePinFace(ctx: CanvasRenderingContext2D, text: string): number {
  let w = pinFaceWidthCache.get(text);
  if (w === undefined) {
    w = ctx.measureText(text).width;
    if (pinFaceWidthCache.size >= 128) pinFaceWidthCache.delete(pinFaceWidthCache.keys().next().value!);
    pinFaceWidthCache.set(text, w);
  }
  return w;
}

/** Two live control faces below the feet. Either side may start the escape. */
export function drawPinPrompt(ctx: CanvasRenderingContext2D, x: number, y: number,
  status: ActiveStatus, settings: Settings, pad: boolean, time=0, quiet=false): void {
  const def = STATUS_DEFS[status.id];
  const goal = def?.immobilize?.alternatingPresses;
  if (!goal) return;
  const progress = status.breakaway ?? 0;
  const label = (action: 'moveLeft' | 'moveRight') => {
    if (!pad) return keyDisplay(settings.keybinds[action]) || '—';
    if (settings.padBinds[action]) return padDisplay(settings.padBinds[action]);
    return settings.pad.swapSticks ? 'RS' : 'LS';
  };
  const colors=currentInterfaceTokens();
  const faces=[label('moveLeft'),label('moveRight')];
  const key=colors['--inv-light'],base=colors['--inv-surface'];
  const n=Math.abs(progress);
  let state=rhizomes.get(status);
  if(!state||state.step!==progress||state.at>time){
    state={step:progress,at:time};rhizomes.set(status,state);
  }
  const t=quiet?1:ramp(time-state.at,0,.22);
  const appear=progress?1:t;
  const gap=5+3*n/goal;
  pose(ctx,x,y+8+3*(1-appear),0,.6+.4*appear);
  ctx.lineJoin='round';ctx.lineCap='round';
  ctx.font="bold 11px "+colors['--inv-reading-font'];
  ctx.textBaseline='middle';ctx.textAlign='center';
  const width=Math.max(30,Math.ceil(Math.max(...faces.map(s=>measurePinFace(ctx, s))))+21);
  for(const side of [-1,1]){
    const active=side*progress<=0;
    const pulse=active&&!quiet ? .75*Math.sin(time*9):0;
    const lift=active?0:3*(1-t);
    pose(ctx,side*(gap+pulse-lift),0);ctx.scale(side,1);
    const hue=active?key:colors['--inv-edge'];
    panel(ctx,[0,-5,3,-8,width-5,-8,width,0,width-5,8,3,8,0,5],
      active?colors['--inv-raised']:base,hue,active?1.4:1);
    if(active){
      for(const k of [-1,1])line(ctx,width-8,k*3,width-5,0,pale,1.5);
    }
    ctx.scale(side,1);
    ctx.fillStyle=active?colors['--inv-title']:colors['--inv-muted'];
    ctx.fillText(faces[side===-1?0:1],side*(width/2-2),.4);
    ctx.restore();
  }
  // Twined roots loosen from the middle out as alternate directions land.
  const span=width+gap;
  const freed=Math.max(0,n-1+t)/goal;
  const tip=span*freed;
  for(const d of [-1,1]){
    pose(ctx,0,0);ctx.scale(d,1);
    for(const [col,weight] of [['#12191b',4],['#846334',2.4],['#dfba67',.85]] as const){
      ctx.beginPath();ctx.moveTo(span-3,5);
      ctx.bezierCurveTo(span-4,18,tip+7,9,tip,14);
      ctx.strokeStyle=col;ctx.lineWidth=weight;ctx.stroke();
    }
    pose(ctx,span-4,8,.1+freed*.72);frond(ctx,9,3,-1,def.color,'#c5d77e');ctx.restore();
    pose(ctx,tip,13,pi*.72);frond(ctx,5,1.8,-2,'#a48646','#e4be74');ctx.restore();
    if(progress&&t<1){
      pose(ctx,tip+3*t,11-7*t,0,1-t);gleam(ctx,0,0,2.5,pale);ctx.restore();
    }
    ctx.restore();
  }
  const pitch=2*(span-3)/goal;
  const row=span-3;
  line(ctx,-row,18,row,18,base,3);
  if(pitch>=5){
    for(let i=0;i<goal;i++){
      const u=-row+i*pitch;
      line(ctx,u+1.6,18,u+pitch-1.6,18,i<n?key:colors['--inv-edge'],1.8);
    }
  }else line(ctx,-row,18,row*(2*n/goal-1),18,key,1.8);
  ctx.restore();
}
const rhizomes=new WeakMap<ActiveStatus,{step:number;at:number}>();
