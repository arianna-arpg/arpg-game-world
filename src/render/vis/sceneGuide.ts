import type { World } from '../../engine/world';
import type { SceneRuntime } from '../../engine/scenes';
import {
  SCENE_CFG, type SceneStage, type SceneDrillStage, type SceneClashStage,
  type SceneAssaultStage, type TutorialEmblem,
} from '../../data/scenes';
import { type Brush, arc, pale, pi, pose, ramp, sides, sin, cos, tau } from './keeperBrush';
import { ease, oval, panel, thread } from './odysseyBrush';
import { gleam, gold, line, night, red } from './waymarkBrush';

type Lesson = SceneDrillStage | SceneClashStage;
export function teachingStage(s?:SceneStage):s is Lesson {
  return (s?.kind==='drill'||s?.kind==='clash') && (s as Lesson).teaching===true;
}

const dyes:Record<TutorialEmblem,string>={
  lantern:'#ffd379',barrows:'#abd7ff',horns:'#efb375',cinders:'#ff8961',
  harvest:'#ffba50',seethe:'#cbea7d',pack:'#ff907c',
};

// Painted destination at the far end of the walk, or the storm at the
// heart of the watch. Keep the travelling light clear of the silhouettes.
function emblem(c:Brush,id:TutorialEmblem,t:number){
  const ink=dyes[id];
  switch(id){
    case 'lantern':
      for(const s of sides){
        panel(c,[s*4,8,s*5,-9,s*8,-14,s*11,-9,s*12,8],night,'#c49c64');
        line(c,s*8,-6,s*8,-3,ink,2);
      }
      panel(c,[-6,-8,0,-12,6,-8,4,8,-4,8],night,ink);
      oval(c,0,-1,6,8,'rgba(248,148,68,.36)');
      panel(c,[-2,3,-2,-2,sin(t*5),-7,2,-1,2,3],pale,gold,.8);
      break;
    case 'horns':
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        panel(c,[1,-4,8,-7,13,-15,12,-4,5,2],pale,'#4e3429');
        line(c,6,-5,8,-1,night,1.3);
        c.restore();
      }
      panel(c,[-7,-1,0,-6,7,-1,3,4,2,10,-2,10,-3,4],ink,night);
      for(const s of sides)oval(c,3*s,0,1.6,2,night,.5*s);
      break;
    case 'harvest':
      thread(c,0,-6,-4,-13,4,-14,'#a9cb72',2.5);
      for(const i of [-1,1,0])oval(c,5*i,0,5.6,8,'#c05318');
      for(const s of sides){
        arc(c,s*4,0,6,7.8,0,tau,ink,1);
        panel(c,[s*2,-1,s*8,-5,s*6,1],pale,night,.9);
      }
      panel(c,[-7,2,-1,4,1,2,7,2,2,6,-3,6],night,ink,.6);
      break;
    case 'pack':
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        panel(c,[1,3,3,-8,13,-13,10,-2,14,2,5,9],night,ink);
        panel(c,[2,0,9,-4,6,1],gold,red,.8);
        panel(c,[3,6,7,6,5,12],pale,night,.7);
        c.restore();
      }
      oval(c,0,4,3,2,night);
      break;
    case 'barrows':
      oval(c,0,-3,8,8,ink);oval(c,3,-5,7,7,night);
      for(const s of sides){
        pose(c,s*7,5,s*.24);line(c,0,-5,0,5,pale,2);line(c,-3,-2,3,-2,ink,2);c.restore();
      }
      thread(c,-12,10,0,6,12,10,ink,1.4);
      break;
    case 'cinders':
      for(let i=0;i<6;i++){
        const u=(i*.382+t*.62)%1;
        line(c,13-i*4-5*u,-14+21*u,10-i*4-5*u,-9+21*u,ink,1.25);
      }
      panel(c,[-9,6,-5,-4,-4,2,1,-10,4,2,8,-3,7,7,0,11],red,night);
      panel(c,[-4,7,0,-2,3,6,0,10],pale,gold);
      break;
    case 'seethe':
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        const h=3*sin(t*7);
        panel(c,[1,1,5,-7,14,-9+h,10,-1,5,1,11,5+h,6,8,2,6],'#586d42',ink);
        line(c,1,1,10,-5+h,ink,1);
        thread(c,1,-3,2,-9,6,-11,pale,1);
        c.restore();
      }
      oval(c,0,2,2.4,8,ink);
      for(const y of [1,4,7])line(c,-2,y,2,y,night,1.2);
  }
}

function boot(c:Brush,x:number,y:number,ink:string){
  oval(c,x,y-2,2.1,3.2,ink);
  oval(c,x,y+3,1.7,1.4,ink);
}

function key(c:Brush,x:number,y:number,label:string){
  pose(c,x,y);
  c.textAlign='center';c.textBaseline='middle';c.font='bold 12px Verdana';
  const w=Math.min(25,Math.max(9,c.measureText(label).width/2+4));
  panel(c,[-w,-7,-w+2,-9,w-2,-9,w,-7,w,7,w-2,9,2-w,9,-w,7],night,gold,1);
  c.fillStyle=pale;c.fillText(label,0,.5,2*w-4);c.restore();
}

/** Balanced 1–2 line prose wrapper so longer faction guidance never squishes horizontally. */
function wrapProse(c:Brush,text:string,maxW:number):string[]{
  c.save();c.font='bold 13px Verdana';
  const full=c.measureText(text).width;
  if(full<=maxW||!text.includes(' ')){c.restore();return [text];}
  const words=text.split(/\s+/);
  let bestIdx=Math.max(1,Math.floor(words.length/2));
  let bestScore=Infinity;
  for(let i=1;i<words.length;i++){
    const a=words.slice(0,i).join(' ');
    const b=words.slice(i).join(' ');
    const wa=c.measureText(a).width,wb=c.measureText(b).width;
    const score=Math.max(wa,wb)+Math.abs(wa-wb)*0.25;
    if(score<bestScore){bestScore=score;bestIdx=i;}
  }
  c.restore();
  return [words.slice(0,bestIdx).join(' '),words.slice(bestIdx).join(' ')];
}

interface PlaqueOpts {
  anchorX:number;
  topY:number;
  width:number;
  body:string;
  alpha:number;
  title?:string;
  titleColor?:string;
  borderColor?:string;
  pointerX?:number;
}

/** Shared dark-slate & gilded-bronze beveled hexagonal tutorial plaque.
 *  Matches SceneGuide.drill's exact framing across clash and objective guidance. */
function drawGuidancePlaque(c:Brush,opts:PlaqueOpts):number{
  const {anchorX,topY,width,body,alpha,title,titleColor,borderColor='#967e57',pointerX}=opts;
  if(alpha<=0||!body)return 0;
  const maxInner=Math.max(180,Math.min(520,width-52));
  const lines=wrapProse(c,body,maxInner);
  c.save();
  c.font='bold 13px Verdana';
  let textW=Math.max(...lines.map(l=>c.measureText(l).width));
  if(title){
    c.font='bold 11px Verdana';
    textW=Math.max(textW,c.measureText(title).width+12);
  }
  c.restore();
  const hasTitle=!!title;
  const halfH=hasTitle?(lines.length>1?30:21):(lines.length>1?21:12);
  const bevel=halfH>16?11:8;
  const half=Math.min(width/2-8,Math.ceil(textW/2)+bevel+10);
  const cx=Math.max(half+6,Math.min(width-half-6,anchorX));
  const cy=topY+halfH;
  pose(c,cx,cy,0,alpha);
  c.lineCap=c.lineJoin='round';
  if(pointerX!==undefined&&Math.abs(pointerX-cx)<half-bevel-4){
    const tip=pointerX-cx;
    panel(c,[tip-5,-halfH,tip,-halfH-5,tip+5,-halfH],gold,night);
  }
  panel(c,[-half,0,bevel-half,-halfH,half-bevel,-halfH,half,0,half-bevel,halfH,bevel-half,halfH],
    'rgba(16,15,22,.95)',borderColor,1);
  c.textAlign='center';c.textBaseline='middle';
  const maxDrawW=Math.max(1,half*2-bevel*2-8);
  if(hasTitle){
    c.font='bold 11px Verdana';
    c.fillStyle=titleColor??gold;
    const titleY=lines.length>1?-17:-9;
    c.fillText(title!,0,titleY,maxDrawW);
    c.font='bold 13px Verdana';
    c.fillStyle=pale;
    if(lines.length===1){
      c.fillText(lines[0],0,8,maxDrawW);
    }else{
      c.fillText(lines[0],0,0,maxDrawW);
      c.fillText(lines[1],0,17,maxDrawW);
    }
  }else{
    c.font='bold 13px Verdana';
    c.fillStyle=pale;
    if(lines.length===1){
      c.fillText(lines[0],0,1,maxDrawW);
    }else{
      c.fillText(lines[0],0,-8,maxDrawW);
      c.fillText(lines[1],0,9,maxDrawW);
    }
  }
  c.restore();
  return halfH*2;
}

export class SceneGuide {
  private lastGoal=-1;
  private began=0;
  private progressAt=0;
  private progress=0;
  private lesson?:SceneRuntime['state'];
  private previous?:{x:number;y:number};
  private lessonOwner?:SceneRuntime;
  private lessonStage=-1;
  finishing(sc:SceneRuntime){
    return this.lessonOwner===sc&&sc.stageIx===this.lessonStage+1&&(!sc.begun||sc.stageT<.32);
  }
  drill(c:Brush,sc:SceneRuntime,s:SceneDrillStage,x:number,y:number,width:number,
        keys:string[]|null,attack:string,quiet:boolean,firstStepsText=true,height=Infinity,
        resolve?:(text:string)=>string){
    const finishing=this.finishing(sc);
    const i=finishing?s.goals.length-1:Number(sc.state.goalIx),goal=s.goals[i];
    if(!goal||(!finishing&&!sc.bar))return;
    if(!finishing&&(this.lastGoal!==i||this.lesson!==sc.state)){
      this.lessonOwner=sc;this.lessonStage=sc.stageIx;
      this.progressAt=sc.stageT;this.progress=0;
      this.lastGoal=i;this.began=sc.stageT;this.lesson=sc.state;
    }
    const value=goal.kind==='cast'?sc.casts-Number(sc.state.castBase):Number(sc.state.acc);
    const f=finishing?1:Math.min(1,Math.max(0,value/goal.amount));
    if(!finishing&&f!==this.progress){this.progressAt=sc.stageT;this.progress=f;}
    const t=quiet?.43:sc.stageT;
    const u=finishing?1-ease((sc.begun?sc.stageT:0)/.32):ease((sc.stageT-this.began)/.23);
    const cast=goal.kind==='cast';
    // The controls sit at the hero's feet. Keep a consistent upper edge
    // across the handoff and slide above only when the bottom HUD is in the way.
    const margin=Math.min(118,width/2);
    const anchor=Math.max(margin,Math.min(width-margin,x));
    const extent=firstStepsText?81:51;
    const top=y+extent<=height-94?y:Math.max(5,y-extent-78);
    const draw=(strike:boolean,frac:number,alpha:number,step:number)=>{
      const lesson=s.goals[step].coaching;
      if(firstStepsText&&lesson&&alpha>0){
        const wait=step===i&&!finishing?sc.stageT-this.progressAt:0;
        const hint=ease((wait-lesson.idleSec)/.32);
        const label=(text:string,visible:number)=>{
          if(visible<=0)return;
          const raw=text.replaceAll('{amount}',String(s.goals[step].amount));
          const lineText=resolve?resolve(raw):raw;
          drawGuidancePlaque(c,{
            anchorX:anchor,
            topY:top+(strike||!keys?34:50)+(quiet?0:4*(1-alpha)),
            width,
            body:lineText,
            alpha:alpha*visible,
          });
        };
        label(lesson.line,1-hint);label(lesson.reminder,hint);
      }
      if(alpha<=0)return;
      const w=strike?56:116;
      const h=!strike&&keys?22:14;
      pose(c,anchor,top+h+(quiet?0:6*(1-alpha)),0,alpha);
      c.lineCap=c.lineJoin='round';
      if(Math.abs(x-anchor)<w-10){
        const tip=x-anchor;
        const edge=y===top?-1:1;
        panel(c,[tip-5,edge*h,tip,edge*(h+6),tip+5,edge*h],gold,night);
      }
      panel(c,[-w,0,6-w,-h,w-6,-h,w,0,w-6,h,6-w,h],'rgba(16,15,22,.91)','#8f7353',1);
      if(strike){
        key(c,-31,0,attack);
        const count=Math.min(8,s.goals[step].amount);
        for(let j=0;j<count;j++){
          const k=-9+52*(j+.5)/count;
          const fill=j<Math.floor(frac*count+1e-6);
          panel(c,[k-4,8,k-2,-2,k+5,-9,k+2,2],fill?gold:'#443b39',fill?pale:'#98806b',1);
          if(!fill&&j===Math.floor(frac*count))gleam(c,k+4,-8,2+sin(t*6),pale);
        }
      }else{
        if(keys){
          // Directional layout also works for long or non-Latin rebinds.
          c.font='bold 12px Verdana';
          const pitch=Math.max(...keys.map(k=>Math.min(50,Math.max(18,c.measureText(k).width+8))))+3;
          pose(c,-57,-5);c.scale(Math.min(1,94/(pitch*3)),1);
          key(c,0,-5,keys[0]);key(c,0,15,keys[2]);
          key(c,-pitch,15,keys[3]);key(c,pitch,15,keys[1]);
          c.restore();
        }else{
          arc(c,-56,0,10,10,0,tau,gold,1.4);
          oval(c,-56+4*sin(t*3),4*cos(t*3),6,6,pale);
          for(const d of sides)panel(c,[-56+d*23,0,-56+d*15,-5,-56+d*15,5],gold,night);
        }
        for(let j=0;j<10;j++){
          const lit=j<Math.floor(frac*10);
          pose(c,3+j*10,j%2?3:-3,pi/2,lit?1:.45+.19*sin(t*5-j));
          boot(c,0,0,lit?gold:pale);c.restore();
        }
      }
      c.restore();
    };
    if(!finishing&&i>0)draw(s.goals[i-1].kind==='cast',1,1-u,i-1);
    draw(cast,f,u,i);
  }

  /** HUD-space clash lesson plaque: shares the exact two-tier framing of drill
   *  (live attack bind + crossed-blades pill above, faction-thematic prose plaque
   *  below), surfaced during the brief camera pan and lingering afterward until
   *  the enemy is handled or the reading hold elapses. */
  clashHud(c:Brush,sc:SceneRuntime,s:SceneClashStage,x:number,y:number,width:number,
           attack:string,quiet:boolean,showText=true,inspectHeld=false,height=Infinity,
           resolve?:(text:string)=>string){
    if(!sc.begun||!showText||!s.coaching?.line)return;
    const cleared=sc.state.clearedAt as number|null;
    const clearFade=cleared==null?0:ease((sc.stageT-cleared)/.35);
    if(clearFade>=1)return;
    const holdSec=s.coaching.holdSec??SCENE_CFG.clashPan.holdSec;
    const holdFade=inspectHeld||cleared!=null?0:ease((sc.stageT-holdSec)/.45);
    if(holdFade>=1)return;
    const handoff=this.finishing(sc);
    const enter=handoff?ramp(sc.stageT,.16,.44):ease(sc.stageT/.26);
    const alpha=enter*(1-clearFade)*(1-holdFade);
    if(alpha<=0)return;
    const t=quiet?.43:sc.stageT;
    const margin=Math.min(118,width/2);
    const anchor=Math.max(margin,Math.min(width-margin,x));
    const extent=96;
    const top=y+extent<=height-94?y:Math.max(5,y-extent-78);
    const accent=s.announceColor??gold;

    // Upper pill: live primary Art keycap + crossed target blades (matches drill's strike pill).
    const w=48,h=14;
    pose(c,anchor,top+h+(quiet?0:6*(1-enter)),0,alpha);
    c.lineCap=c.lineJoin='round';
    if(Math.abs(x-anchor)<w-10){
      const tip=x-anchor;
      const edge=y===top?-1:1;
      panel(c,[tip-5,edge*h,tip,edge*(h+6),tip+5,edge*h],gold,night);
    }
    panel(c,[-w,0,6-w,-h,w-6,-h,w,0,w-6,h,6-w,h],'rgba(16,15,22,.91)','#8f7353',1);
    key(c,-17,0,attack);
    pose(c,20,1);
    for(const dir of sides){
      pose(c,dir*6,0,dir*.68);
      panel(c,[-1.8,-5,0,-11,1.8,-5,1,4,-1,4],cleared!=null?gold:pale,accent,1.1);
      line(c,-3.5,4,3.5,4,gold,1.8);line(c,0,5,0,8.5,night,2.2);
      c.restore();
    }
    if(cleared==null)gleam(c,0,-8,1.8+.5*sin(t*5),accent);
    c.restore();
    c.restore();

    // Lower plaque: faction-thematic guidance in the shared beveled frame.
    const body=resolve?resolve(s.coaching.line):s.coaching.line;
    drawGuidancePlaque(c,{
      anchorX:anchor,
      topY:top+34+(quiet?0:4*(1-enter)),
      width,
      body,
      alpha,
    });
  }

  clash(c:Brush,w:World,sc:SceneRuntime,quiet:boolean){
    const ids=sc.state.ids as number[]|undefined;
    if(!sc.begun||!ids||!sc.bar)return;
    const t=quiet?0:sc.stageT;
    const cleared=sc.state.clearedAt as number|null;
    const fade=cleared==null?0:ease((sc.stageT-cleared)/.37);
    if(fade>=1)return;
    for(const id of ids){
      const a=w.actorById(id);
      if(a&&!a.dead)this.previous={...a.pos};
      const p=a&&!a.dead?a.pos:cleared!=null?this.previous:null;
      if(!p)continue;
      pose(c,p.x,p.y+(a?.radius??16)+6,0,ease(sc.stageT/.32)*(1-fade));
      for(const s of sides){
        pose(c,s*(10+sin(t*4)*1.6-10*fade),0,s*(.74+fade));
        panel(c,[-2,-6,0,-13,2,-6,1,5,-1,5],pale,'#682c22',1.2);
        line(c,-4,5,4,5,gold,2);line(c,0,6,0,10,night,2.5);
        c.restore();
      }
      c.restore();
    }
  }

  journey(c:Brush,w:World,sc:SceneRuntime,width:number,quiet:boolean,showText=true,
          inspectHeld=false,resolve?:(text:string)=>string){
    if(sc.barAt!=='top'||!sc.bar)return false;
    const cut=sc.def.stages[sc.stageIx]?.kind==='reckoning'&&!!sc.interruptedObjective;
    const stage=sc.def.stages[sc.stageIx-(cut?1:0)];
    const goal=stage?.kind==='assault'?(stage as SceneAssaultStage).objective:null;
    const art=goal?.journeyArt;
    if(!art)return false;
    const road=goal.progress.kind==='road';
    if(road&&!sc.road)return false;
    const time=quiet?.41:w.time;
    const u=cut&&sc.begun?ease(sc.stageT/.46):0;
    const f=Math.max(0,Math.min(1,sc.bar.frac));
    const ink=dyes[art];
    const enter=cut?1:ease(sc.stageT/.38);
    const barY=79+(w.party.strip.length>1?20:0)-(quiet?0:6*(1-enter));
    pose(c,width/2,barY,0,enter);
    c.lineCap=c.lineJoin='round';
    if(road&&sc.road){
      const r=sc.road;
      const heading=Math.atan2(r.axis.y,r.axis.x);
      const x=-103+186*f;
      panel(c,[-124,0,-111,-10,85,-10,104,-18,126,0,104,18,85,10,-111,10],'rgba(14,14,23,.91)','#8b7656');
      line(c,-104,0,85,0,'#615844',2);
      line(c,-104,0,x,0,ink,2.5);
      for(let j=0;j<15;j++){
        const k=-100+j*12.6;
        pose(c,k,j%2?-4:4,pi/2,k<=x?1:.3);
        boot(c,0,0,k<=x?ink:pale);c.restore();
      }
      pose(c,104,0,0,1-.61*u);emblem(c,art,time);c.restore();
      pose(c,x,0,heading,1-u);
      oval(c,0,0,10,10,night);
      panel(c,[10+sin(time*4),0,-6,-6,-3,0,-6,6],gold,pale,1);
      c.restore();
      if(u)tear(c,x,0,u);
    }else{
      // A complete dial, with time remaining visible beyond the commander cut.
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        panel(c,[16,-8,41,-6,65,0,41,6,16,8],night,'#8b7656');
        for(let j=0;j<3;j++){
          const x=27+10*j;
          if(art==='seethe'){
            const h=sin(time*6+j)*2;
            panel(c,[x,2,x-4,-3+h,x,0,x+4,-3-h],ink,ink,.6);
          }else if(art==='cinders')line(c,x,-3,x-4,3,ink,1.65);
          else gleam(c,x,0,1.6+.54*sin(time*4+j),ink);
        }
        c.restore();
      }
      oval(c,0,0,23,23,'#10101a');
      arc(c,0,0,21,21,0,tau,'#635952',3);
      for(let j=0;j<12;j++)oval(c,21*cos(j*pi/6),21*sin(j*pi/6),1,1,pale);
      const end=-pi/2+tau*f;
      arc(c,0,0,21,21,-pi/2,end,ink,3);
      emblem(c,art,time);
      const x=21*cos(end),y=21*sin(end);
      if(u)tear(c,x,y,u);else gleam(c,x,y,3,pale);
    }
    c.restore();

    // Shared-aesthetic faction objective plaque directly beneath the progress bar.
    const textAlpha=showText?enter*(inspectHeld?1:1-u):0;
    if(textAlpha>0&&goal.prompt){
      const title=goal.label?(resolve?resolve(goal.label):goal.label):undefined;
      const body=resolve?resolve(goal.prompt):goal.prompt;
      drawGuidancePlaque(c,{
        anchorX:width/2,
        topY:barY+(road?24:30),
        width,
        title,
        titleColor:ink,
        body,
        alpha:textAlpha,
        pointerX:width/2,
      });
    }
    return true;
  }
}

function tear(c:Brush,x:number,y:number,u:number){
  pose(c,x,y,0,u);
  for(const s of sides){
    pose(c,s*3,0,.38);
    panel(c,[-3,-12,2,-12,1,8,-2,12],night,night);
    panel(c,[-1,-10,1,-10,0,6,-2,10],red,red,.75);
    c.restore();
  }
  c.restore();
}
