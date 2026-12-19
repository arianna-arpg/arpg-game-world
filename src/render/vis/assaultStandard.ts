import { assaultStandard, RELEASE_SECONDS, type AssaultStandard, type StandardArt } from '../../engine/assaultStandard';
import type { World } from '../../engine/world';
import { assaultCrest } from './assaultFinish';
import { arc, brass, bone, dusk, pale, pi, pose, ramp, sides, sin, cos, type Brush } from './keeperBrush';
import { oval, panel, thread } from './odysseyBrush';

const navy='#121422', bronze='#9e693d', fire='#ff8448', cream='#ffe7a6';

// Optical bounds of the upright field art in the small shield. Ground-level
// pivots (a mast, the ends of a chain) differ from the centre of the charge.
const inset:Partial<Record<StandardArt,readonly [number,number,number]>>={
  briarMuster:[2,1,.94], ashPennon:[2,6,.85], hellYoke:[0,5,.93], coalWings:[0,3,.81],
  magmaWeir:[0,1,.79], prisonLinks:[0,7,.76], conchCall:[0,2,.86], thistleHost:[0,3,.88],
  reedChoir:[0,4,.83], brineSpurs:[0,2,.9], wrackSail:[-2,3,.88],
};

// Clock and progress are invariant across arenas. The local charge changes,
// including in quest grounds outside the random wave pool.
function charge(c:Brush,art:StandardArt,u:number){
  switch(art){
    case 'prism':
      for(const s of [-1,1,0]){
        pose(c,s*10,Math.abs(s)*4+sin(6*u+s)*1.2,s*.42);
        const h=s?11:19;
        panel(c,[0,-h,6,-3,3,h*.7,-4,h*.7,-6,-3],'#7f62c6','#dbbaff');
        panel(c,[0,-h,1,0,-4,h*.7,-6,-3],'#c6efff','#ecdfff',.7);
        thread(c,6,-3,3,-2,1,0,pale,1.2);c.restore();
      }break;
    case 'crags':
    case 'summit':{
      const snowy=art==='summit';
      for(const s of [-1,1,0]){
        pose(c,s*11,s?5:0);
        const h=s?8:17;
        panel(c,[-11,11,0,-h,11,11],snowy?'#5890b0':'#6a7957',navy);
        panel(c,[0,-h,1,9,10,10],snowy?'#accce4':'#c99863',navy,.6);
        panel(c,[-6,-h*.28,0,-h,6,-h*.28,2,-h*.48,-1,-h*.13,-3,-h*.5],snowy?'#e3fbff':bone,navy,.6);
        c.restore();
      }
      if(snowy)for(const s of sides)arc(c,0,0,19,17,pi*(s<0?1:1.58),pi*(s<0?1.42:2),'#a2eaff',1.8);
      else thread(c,-14,11,8,6,13,12,'#accc71',3);
      break;
    }
    case 'vent':
      panel(c,[-20,12,-10,0,-6,-10,6,-10,10,0,20,12],'#67312c','#b56145');
      oval(c,0,-9,7,3,fire);oval(c,0,-10,4,1.6,cream);
      for(const s of sides){
        thread(c,0,-8,s*8,-3,s*10,10,fire,2);
        for(let j=0;j<3;j++){
          const v=(j/3+u)%1;
          pose(c,0,0,0,sin(pi*v));oval(c,s*11*v,-10-9*sin(pi*v),1.3,1.7,cream);c.restore();
        }
      }break;
    case 'arena':
      oval(c,0,-7,18,7,bronze);oval(c,0,-7,14,4,navy);
      panel(c,[-18,-7,-8,-3,8,-3,18,-7,16,8,6,13,-6,13,-16,8],'#bd7844',bone);
      for(let j=-2;j<=2;j++){
        const y=5-1.5*Math.abs(j);
        oval(c,j*6,y,2.2,3,navy);c.fillStyle=navy;c.fillRect(j*6-2.2,y,4.4,5);
      }break;
    case 'pipes':
      for(let j=-2;j<=2;j++){
        const x=6*j,y=-17+5*Math.abs(j);
        panel(c,[x-2,y,x+2,y,x+2,11,x-2,11],'#985953','#f4bd7e');
        oval(c,x,y,2,1.1,'#fff3db');
        oval(c,x,7,1.45,1.45,navy);
        pose(c,x,y-4,0,.5+.5*cos(12*u+j));oval(c,0,0,1.4,2.5,'#b5fcfc');c.restore();
      }
      thread(c,-14,1,0,4,14,1,bone,2);break;
    case 'wheat':
      for(const s of [-1,1,0]){
        pose(c,0,15,s*.48+.08*sin(5*u));
        thread(c,0,0,1,-12,0,-31,brass,1.6);
        for(let j=0;j<4;j++)for(const sign of sides)oval(c,3*sign,-12-j*5,2,3.8,j%2?cream:brass,.55*sign);
        c.restore();
      }break;
    case 'ram':
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        arc(c,10,-2,9,10,pi*.29,pi*2.49,brass,4.4);
        arc(c,10,-2,7,8,pi*.29,pi*2.49,bone,1.3);c.restore();
      }
      panel(c,[-7,-6,0,-9,7,-6,4,13,0,16,-4,13],bone);
      for(const s of sides)oval(c,s*3,1,1.3,2.5,dusk,s*.42);
      break;
    case 'pitLantern':
      arc(c,0,-12,5,6,pi,pi*2,brass,2);
      panel(c,[-11,-9,11,-9,9,12,0,16,-9,12],'#933323',brass);
      panel(c,[-14,-8,0,-15,14,-8],bronze,bone);
      oval(c,0,3,7,8,fire);
      oval(c,0,4,3,5+sin(17*u),cream);
      for(const s of sides)thread(c,s*6,-7,s*4,0,s*5,13,navy,2);
      thread(c,-10,11,0,14,10,11,bone,2);break;
    default: assaultCrest(c,art);
  }
}

function ranks(c:Brush,cue:AssaultStandard,beat:number) {
  const total=cue.total;
  if(!total){
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(15,-17,15,17,0,0);
      c.strokeStyle=cream;c.lineWidth=2;c.stroke();c.restore();
    }
    return;
  }
  // Long authored sequences use a continuous rail, never an unbounded row.
  if(total>9){
    thread(c,-22,0,0,0,22,0,bronze,2);
    const x=-22+44*cue.next/total;
    thread(c,-22,0,x/2-11,0,x,0,cream,2);oval(c,x,0,3,3,pale);return;
  }
  const pitch=Math.min(10,60/total);
  for(let i=1;i<=total;i++){
    const live=i===cue.next;
    pose(c,(i-(total+1)/2)*pitch,live?-1:0);
    const k=live?4.2+.6*beat:2.8;
    panel(c,[-k,0,0,-k,k,0,0,k],live?pale:i<cue.next?brass:navy,live?fire:bronze,1.2);
    c.restore();
  }
}

/** From both edges a hot filament burns towards the crest. The cut-ins are
 *  one simulation second apart. No renderer-local timer, text or random jitter. */
export function drawAssaultStandard(c:Brush,x:number,world:World,party:boolean) {
  const cue=assaultStandard(world);
  if(!cue || cue.duration<=0)return;
  const left=cue.at-world.time,age=cue.duration-left;
  const lift=ramp(age,0,Math.min(.21,cue.duration*.25)),out=ramp(-left,0,RELEASE_SECONDS);
  if(lift<=0||out>=1)return;
  const u=Math.min(1,Math.max(0,age/cue.duration));
  const beat=.5+.5*cos(2*pi*left),urgent=ramp(u,.63,1);
  const final=cue.next===cue.total,red=cue.boss;
  const trim=red?'#f06b50':final?'#ffbd61':'#ddb578',silk=red?'#842332':final?'#863f28':'#384661';
  // Keep the lower edge of a live boss name and affixes clear on release.
  pose(c,x,(party?121:101)-6*(1-lift)+3*out,0,lift*(1-out));
  const scale=Math.min(1,x/152);
  c.scale(scale,scale);
  c.lineCap='round';c.lineJoin='round';
  const length=Math.min(96,cue.duration*30),end=27+length;
  for(const s of sides){
    pose(c,0,0);c.scale(s*(.63+.37*lift)*(1-.22*out),1);
    // Tails of the woven standard. The leading beads and the dark interval
    // between them meet exactly when the simulation releases the wave.
    const tip=end+7,drift=1.6*sin(7*u+s);
    panel(c,[15,-12,47,-10,tip,-12+drift,tip-8,0,tip,12+drift,43,9,15,14],navy,navy,2.5);
    panel(c,[17,-11,47,-9,tip-1,-11+drift,tip-10,0,tip-1,11+drift,43,8,17,13],silk,bronze,.9);
    thread(c,25,-8,51,-5,tip-7,-8+drift,trim,.86);
    thread(c,25,9,48,5,tip-7,8+drift,bronze,1);
    thread(c,24,0,44,0,end,0,navy,8);
    const front=27+length*(1-u);
    thread(c,front,0,(end+front)/2,0,end,0,red?fire:brass,4.4);
    thread(c,front,0,(end+front)/2,0,end,0,cream,1.45);
    for(let j=1;j<Math.min(12,cue.duration);j++){
      const a=27+j*length/cue.duration;
      panel(c,[a-2,0,a,-4,a+2,0,a,4],a<front?bronze:cream,navy,.8);
    }
    const hot=4+beat+urgent;
    pose(c,front,0,0,.27);oval(c,0,0,hot*2,hot*1.65,fire);c.restore();
    panel(c,[front-5,0,front,-hot,front+3,0,front,hot],pale,fire,1);
    c.restore();
  }

  // Shield, light-catching bevel and heraldic figure. Leave air between the
  // figure, wave marks and the optional three points of a commander.
  pose(c,0,0);
  const z=.87+.13*lift+.038*urgent*beat+.05*out;
  c.scale(z,z);
  panel(c,[-27,-18,-16,-23,0,-26,16,-23,27,-18,27,13,15,28,0,34,-15,28,-27,13],bronze,navy,2.6);
  panel(c,[-25,-17,-15,-21,0,-24,15,-21,25,-17,25,12,14,26,0,32,-14,26,-25,12],navy,trim,1.55);
  pose(c,0,-2,0,.19+.14*urgent);oval(c,0,0,21,20,silk);c.restore();
  pose(c,0,-2+3*(1-lift)-2*out,.027*sin(8*u));
  const unfurl=ramp(age,.025,.34);
  c.scale(.68+.24*unfurl,.8+.12*unfurl);
  const fit=inset[cue.art];
  if(fit){c.translate(fit[0],fit[1]);c.scale(fit[2],fit[2]);}
  charge(c,cue.art,u);c.restore();
  // The threads transfer their light to the rim before the standard lowers.
  for(const s of sides){
    pose(c,0,0,0,ramp(u,.83,1)*(1-out));c.scale(s,1);
    thread(c,25,-15,26,0,25,12,cream,2);
    thread(c,25,12,20,18,13,24,cream,1.3);
    c.restore();
  }
  c.restore();
  const span=cue.total>9?30:Math.max(16,Math.min(33,cue.total*5+4));
  pose(c,0,25);
  panel(c,[-span-4,0,-span,-7,span,-7,span+4,0,span,7,-span,7],navy,trim,1.1);
  ranks(c,cue,beat);c.restore();
  if(red){
    const lower=ramp(left,-.04,.16);
    pose(c,0,-18-6*lower-5*ramp(age,.09,.36),0,lower);
    panel(c,[-14,-7,-6,-2,0,-12,6,-2,14,-7,10,5,-10,5],fire,navy,2);
    panel(c,[-11,-4,-5,0,0,-9,5,0,11,-4,9,4,-9,4],cream,bronze,.8);
    oval(c,0,0,2.5,3,'#b52634');c.restore();
  }
  c.restore();
}
