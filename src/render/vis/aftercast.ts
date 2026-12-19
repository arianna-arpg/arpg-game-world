import { mixHex } from '../../core/math';
import { PICKUP_FEED_CFG, type PickupFeedEntry, type PickupEmblem } from '../../world/bulletins';
import { type InterfaceStyle } from '../../ui/interfaceStyleConfig';
import { drawGroundSymbol } from '../groundItems';
import { drawMemoryWisp } from './memoryWisp';
import { glint, panel, pearl, pose, ramp, sides, thread, tau } from './callingBrush';
import { line } from './waymarkBrush';
import { targetSkin } from './targetFrame';

type Canvas=CanvasRenderingContext2D;
type Motion=(c:Canvas,settle:number,lift:number,light:string)=>void;
// Local gestures retain the silhouettes worn by the corresponding drops.
const gear:Partial<Record<PickupEmblem,Motion>>={
  helmet(c,q,u,col){
    line(c,-6,-3+4*q,6,-3+4*q,'#292837',2.4);
    line(c,-5,-4+4*q,5,-4+4*q,col,1);
    line(c,0,-6,0,1,'#fff4bd',1.1);
  },
  chest(c,q,u,col){
    for(const d of sides)line(c,d*(7+4*u),-3,0,1+3*q,'#514050',1.8);
    glint(c,0,1,1+2*u,col);
  },
  legs(c,q,u){
    for(const d of sides)line(c,2*d,-6,4*d,5*q,'#594762',1.4);
    line(c,-5,-5,5,-5,'#fff5c8',1.2);
  },
  gloves(c,q,u){
    for(let i=0;i<3;i++)line(c,-4+i*2,-4,-4+i*2,1-3*u,'#484359',1.1);
    line(c,-6,4,2,4,'#fff5c8',1.5);
  },
  boots(c,q,u,col){
    line(c,-4,-4,2,-4,'#554a5b',1.5);
    line(c,-5,6,7,6,'#554a5b',1.6);
    line(c,-8*u,9,6*u,9,col,1.3);
  },
  belt(c,q,u,col){
    panel(c,[-4,-4,4,-4,4,4,-4,4],'#614125',col,1.1);
    line(c,-3-7*u,0,1-6*u,0,'#fff5c8',1.5);
  },

  ring(c,q,u,col){
    glint(c,0,-6,2+4*u);
  },
  relic(c,q,u,col){
    panel(c,[0,-5,3,0,0,5,-3,0],'#353045');
    glint(c,0,0,1+3*q,col);
  },
  weapon(c,q,u){glint(c,4,-7,1+4*u);},
  quiver(c,q,u,col){for(const d of sides)line(c,2*d,0,2*d,-8*q,col,1.3);},
  offhand(c,q,u,col){pearl(c,0,-1,1+2*q,col);},
};
function imprint(c:Canvas,id:PickupEmblem|undefined,color:string,age:number,quiet:boolean){
  const q=quiet?1:ramp(age,0,.36),u=Math.sin(q*Math.PI),t=quiet?0:Math.min(age,.85);
  const light=/^#[\da-f]{6}$/i.test(color)?mixHex(color,'#fff8d8',.46):color;
  c.save();
  if(id==='rough'){
    drawMemoryWisp(c,'rough',0,0,8.5,color,t);
    for(const d of sides){
      const theta=q*2.7+.65;
      pearl(c,9*Math.cos(theta)*d,9*Math.sin(theta)*d,1.3,light);
    }
    glint(c,0,0,2.7+u,light);
  }else if(id==='preformed'||id==='skill'||id==='support'){
    c.rotate(id==='support'?(q-1)*1.2:id==='preformed'?u*.18:0);
    drawMemoryWisp(c,id,0,-1.8*u,10+u,color,t);
  }else if(id==='essence'){
    for(let i=0;i<3;i++){
      const angle=i*tau/3+q*.85;
      pearl(c,Math.cos(angle)*(4+5*(1-q)),Math.sin(angle)*(4+5*(1-q)),3,color);
    }
  }else if(id==='abilityEssence'){
    for(const d of sides)thread(c,0,8,d*(8+4*u),0,0,-8,color,2);
    glint(c,0,0,4+3*u,light);
  }else if(id==='vestige'){
    for(const d of sides){
      const x=d*(1+3*(1-q));
      panel(c,[x,-8,x+d*6,-3,x+d*4,5,x,8],color,light,1);
    }
    glint(c,0,0,2+4*u);
  }else if(!id){
    // An older host can omit the item family. Keep a neutral pouch for inspection.
    panel(c,[-4,-7,4,-7,3,-3,7,3,5,7,-5,7,-7,3,-3,-3],color,light,1.3);
    line(c,-4,-3,4,-3,'#fff2c2',1.6);
  }else if(id==='passive'){
    for(const d of sides){
      line(c,0,4,d*6,-3*q,color,1.5);
      pearl(c,d*6,-3*q,2,color);
    }
    pearl(c,0,4,3,color);glint(c,0,-5,3,light);
  }else{
    if(id==='amulet'){
      c.translate(0,-7);c.rotate(Math.sin(q*tau)*.48*(1-q));c.translate(0,7);
      for(const d of sides){
        thread(c,d*8,-7,d*6,-2,0,3,'#edc67a',1.5);
        pearl(c,d*5,-2,1,light);
      }
      panel(c,[0,0,4,4,0,10,-4,4],color,'#fff1af',1.4);
      glint(c,0,4,1.7+2*u);
      c.restore();return;
    }
    if(id==='ring'||id==='relic')c.scale(.4+.6*q,1);
    if(id==='boots'||id==='legs')c.translate(0,-4*u);
    if(id==='gloves')c.rotate(-.5*u);
    if(id==='weapon')c.rotate((q-1)*.95);
    drawGroundSymbol(c,id,9,light,'#100f19',1.8);
    gear[id]?.(c,q,u,light);
  }
  c.restore();
}

export function drawPickupRows(c:Canvas,entries:readonly PickupFeedEntry[],owner:string,now:number,
  sec:number,width:number,height:number,design:{rightPad:number;topFrac:number;maxRows:number;font:number;rowH:number},
  mouse:{x:number;y:number},style?:InterfaceStyle,symbols=false,quiet=false){
  const s=targetSkin(style),x=width-design.rightPad-15;
  const start=height*design.topFrac;
  const step=Math.max(30,design.rowH),space=Math.max(1,Math.floor((height*.80-start)/step));
  const cap=Math.min(design.maxRows,space);
  const hold=sec*PICKUP_FEED_CFG.holdFrac;
  // Compact windows still show the latest receipt, even on a full ledger.
  let skip=0;
  if(entries.length>cap){
    for(const row of entries)if(row.seatId===owner&&now>=row.bornAt&&now-row.bornAt<sec)skip++;
    skip=Math.max(0,skip-cap);
  }
  let y=start,drawn=0;
  c.save();
  c.textBaseline='middle';c.textAlign='right';c.lineCap=c.lineJoin='round';
  for(const e of entries){
    if(e.seatId!==owner)continue;
    const age=now-e.bornAt;
    if(age<0||age>=sec)continue;
    if(skip>0){skip--;continue;}
    const leave=ramp(age,hold,sec),inset=quiet?1:ramp(age,0,.18);
    // The readable row stays stationary when a repeat refreshes its clock.
    const rise=quiet||e.count>1?0:1-inset;
    const alpha=(1-leave)*(e.count>1?1:inset);
    if(alpha<=0)continue;
    const scale=quiet?1:1-.19*rise+.12*Math.sin(ramp(age,0,.32)*Math.PI);
    const over=Math.abs(mouse.y-y)<14&&mouse.x>=x-58&&mouse.x<=x+15;
    const show=!symbols||over;
    const count='×'+e.count;
    c.font='bold '+design.font+'px '+s.reading;
    const digits=Math.max(21,c.measureText(count).width+3);
    const max=Math.max(20,Math.min(width*.42,width-60-digits));
    let name=show?e.label:'';
    const letters=Array.from(name);
    if(c.measureText(name).width>max){
      while(letters.length&&c.measureText(letters.join('')+'…').width>max)letters.pop();
      name=letters.join('')+'…';
    }
    const length=26+digits+(show?c.measureText(name).width+8:0);
    pose(c,x+9*rise,y,0,alpha);
    const wash=c.createLinearGradient(-length-12,0,-10,0);
    wash.addColorStop(0,'transparent');wash.addColorStop(.25,s.dark);wash.addColorStop(1,s.base);
    c.fillStyle=wash;c.fillRect(-length-12,-10,length+12,20);
    line(c,-length,-10,-9,-10,s.shade,.9);line(c,-length,10,-9,10,s.shade,.9);
    c.strokeStyle='#090a11';c.lineWidth=3;
    if(show){
      c.fillStyle=/^#[\da-f]{6}$/i.test(e.color)?mixHex(e.color,'#fff4d8',.37):e.color;
      c.strokeText(name,-23-digits,0);c.fillText(name,-23-digits,0);
    }
    c.fillStyle=s.title;c.strokeText(count,-18,0);c.fillText(count,-18,0);
    c.scale(scale,scale);
    panel(c,[-13,-7,-7,-13,7,-13,13,-7,13,7,7,13,-7,13,-13,7],s.dark,s.edge,1.35);
    const glow=quiet?0:Math.sin(Math.PI*ramp(age,0,.54));
    for(const d of sides)thread(c,6*d,-12,12*d,-7,12*d,1,e.color,1.4);
    imprint(c,e.emblem,e.color,age,quiet);
    glint(c,-10+19*ramp(age,0,.54),-10,glow*3,s.light);
    c.restore();
    y+=step*(quiet?1:1-ramp(leave,.72,1));
    if(++drawn>=cap)break;
  }
  c.restore();
}
