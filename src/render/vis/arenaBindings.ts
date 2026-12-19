import type { ArenaBinding } from '../../data/arenaBindingArt';
import type { ArenaMotion } from '../../data/worldMoments';
import type { Doodad } from '../../engine/levelgen';
import { paintCourtMantle } from './veilgate';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
const tau = Math.PI * 2;
function smooth(x: number): number { const t=Math.max(0,Math.min(1,x)); return t*t*(3-2*t); }

function oval(c: Brush, x: number, y: number, rx: number, ry: number, color: string): void {
  c.fillStyle=color; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,tau); c.fill();
}
function stroke(c: Brush, color: string, width: number): void { c.strokeStyle=color; c.lineWidth=width; c.stroke(); }

function rivet(c: Brush, x: number, y: number, hot: boolean): void {
  oval(c,x,y+1,3.6,2.7,'#302a2a'); oval(c,x,y,2.6,2.1,hot?'#f0aa64':'#6b6058');
  if(hot)oval(c,x-.45,y-.55,1.2,.85,'#ffe3a3');
}

function tooth(c: Brush, x: number, y: number, len: number, wide: number, color: string): void {
  c.fillStyle=color; c.beginPath(); c.moveTo(x-wide,y);
  c.quadraticCurveTo(x-wide*.75,y+len*.6,x+wide*.35,y+len);
  c.quadraticCurveTo(x+wide*.09,y+len*.39,x+wide,y); c.closePath();c.fill();
}

function link(c: Brush, x: number, y: number, angle: number, slender: boolean, size=1): void {
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  const h=slender?1.85:3.9;
  c.beginPath();c.ellipse(0,0,6.1,h,0,0,tau);stroke(c,'#262331',3.8);stroke(c,'#8c8888',2.1);
  c.beginPath();c.ellipse(0,-.25,6.1,h,0,3.42,5.91);stroke(c,'#d6bb96',1.05);c.restore();
}

function kiln(c: Brush, gap: number, light: number): void {
  oval(c,0,3,31,19,'#362f35');oval(c,0,-.5,31,18,'#685455');oval(c,0,-1,26,13,'#32272a');
  oval(c,0,-.5,22,10,'#883c30');
  for(let i=0;i<5;i++){
    const x=-15+i*7;oval(c,x,2-Math.abs(x)*.15,4.4,2.2,light>.5?'#ec9b49':'#aa5e3e');
  }
  for(const side of [-1,1]){
    c.save();c.scale(side,1);c.translate(gap*11,1);
    c.beginPath();c.moveTo(1,-12);c.lineTo(13,-10);c.lineTo(22,-4);c.lineTo(23,5);c.lineTo(13,11);c.lineTo(1,10);c.closePath();
    c.fillStyle='#51424a';c.fill();stroke(c,'#2d2930',1.7);
    for(let k=0;k<3;k++){
      const x=3+k*5;c.beginPath();c.moveTo(x,-8+k);c.lineTo(x,7-k);stroke(c,'#92746a',2.6);
      c.beginPath();c.moveTo(x+1,-7+k);c.lineTo(x+1,6-k);stroke(c,'#aa6644',.8);
    }
    rivet(c,20,-3,false);c.restore();
  }
}
function palate(c: Brush, gap: number, light: number): void {
  const jaw=3+gap*9;
  oval(c,0,3,33,17,'#51353e');oval(c,0,0,29,15,'#351f30');
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    c.beginPath();c.moveTo(-31,0);c.bezierCurveTo(-23,-20,-4,-20,12,-16);
    c.quadraticCurveTo(29,-13,32,0);c.bezierCurveTo(16,-jaw-1,-12,-jaw-3,-31,0);c.closePath();
    c.fillStyle=side>0?'#945568':'#754957';c.fill();
    c.beginPath();c.moveTo(-24,-4);c.bezierCurveTo(-12,-13,8,-15,23,-6);
    stroke(c,light>.5?'#cd8694':'#aa7180',1.8);
    for(let i=-2;i<=2;i++){
      const x=i*8;tooth(c,x,-jaw*(1-.08*i*i)-1,(i%2===0?7:5)*(1-.32*gap),2.5,'#e4c4a5');
    }
    c.restore();
  }
}
function fetters(c: Brush, gap: number): void {
  oval(c,0,3,32,17,'#453a40');oval(c,0,-1,30,15,'#654943');
  for(const d of [-1,1]){
    c.save();c.scale(1,d);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      oval(c,22,8,6,3,'#342d37');
      c.beginPath();c.moveTo(18,8);c.bezierCurveTo(18,-2,26,-1,26,8);stroke(c,'#362c32',4);stroke(c,'#b17e60',1.8);
      for(let i=0;i<3;i++){
        const x=20-i*(7-2.7*gap),y=5-i*3+gap*i*i*1.4;
        link(c,x,y,.36-gap*i*.45,i%2===0,.84);
      }
      c.restore();
    }
    c.restore();
  }
}
function body(c: Brush, material: ArenaBinding, gap: number, light: number): void {
  if(material==='kiln')kiln(c,gap,light);
  else if(material==='palate')palate(c,gap,light);
  else fetters(c,gap);
}

// The full-sized interactable seal and the small tally share their actual live
// count. The tally lacks the working maw, grate or chains of an interactable.
export function paintWardSeat(c: Brush, d: Doodad, material: ArenaBinding, broken: boolean, tally: boolean, time: number): void {
  c.save();c.translate(d.pos.x,d.pos.y);c.scale(d.radius/27,d.radius/27);c.lineCap='round';c.lineJoin='round';
  if(!tally)body(c,material,broken?1:0,broken?.13:.55+.4*Math.sin(time*3));
  else {
    // The entrance carries a low counting rail, visibly different from a seal.
    oval(c,0,6,34,11,'#322d33');
    if(material==='kiln'){
      oval(c,0,2,30,10,'#6b5150');
      for(let i=-2;i<=2;i++){c.fillStyle='#342b34';c.fillRect(i*5-1,-5,2,9);}
      rivet(c,-25,1,false);rivet(c,25,1,false);
    }else if(material==='palate'){
      for(const side of [-1,1]){
        c.save();c.scale(side,1);c.beginPath();c.moveTo(29,5);
        c.bezierCurveTo(24,-12,5,-14,2,-7);c.quadraticCurveTo(17,-8,21,5);
        c.fillStyle='#9d6874';c.fill();c.restore();
      }
    }else{
      for(const x of [-21,21]){oval(c,x,0,7,4,'#8c705e');rivet(c,x,-2,false);}
      for(let i=-2;i<=2;i++)link(c,i*7,-4+Math.abs(i)*1.5,i*.15,i%2===0,.67);
    }
  }
  const count=d.wardCount;
  if(count && count.total>0){
    const width=tally?61:53,y=tally?0:17;
    c.fillStyle=material==='palate'?'#714654':'#50414a';
    c.beginPath();c.moveTo(-width/2-3,y-3);c.quadraticCurveTo(0,y+8,width/2+3,y-3);
    c.lineTo(width/2,y+3);c.quadraticCurveTo(0,y+14,-width/2,y+3);c.closePath();c.fill();
    const scale=Math.min(1,width/(count.total*8));
    for(let i=0;i<count.total;i++){
      const u=(i+.5)/count.total,x=(u-.5)*width,h=y+Math.sin(Math.PI*u)*5.5,lit=i<count.held;
      c.save();c.translate(x,h);c.scale(scale,scale);
      if(material==='kiln')rivet(c,0,0,lit);
      else if(material==='palate'){oval(c,0,0,3.6,2.6,'#573845');tooth(c,0,-1,lit?7:3,2.7,lit?'#f4d5ad':'#7e6561');}
      else{link(c,0,.8,-.5,false,.56);if(lit){c.beginPath();c.moveTo(-2,1.2);c.lineTo(.3,-.5);c.lineTo(1.8,.2);stroke(c,'#ffb775',1.8);}}
      c.restore();
    }
  }
  c.restore();
}

function flame(c: Brush,x: number,y: number,h: number,lean: number): void {
  c.save();c.translate(x,y);c.fillStyle='#c75d39';c.beginPath();c.moveTo(-h*.22,0);
  c.bezierCurveTo(-h*.32,-h*.36,h*.13+lean,-h*.54,lean,-h);
  c.bezierCurveTo(h*.42+lean,-h*.52,h*.24,-h*.13,h*.14,0);c.closePath();c.fill();
  c.fillStyle='#ffc17b';c.beginPath();c.moveTo(-h*.095,0);c.quadraticCurveTo(-h*.15,-h*.31,lean*.6,-h*.59);
  c.quadraticCurveTo(h*.19,-h*.19,h*.10,0);c.closePath();c.fill();c.restore();
}
function pigment(c: Brush,material: ArenaBinding,age: number,free: boolean): void {
  const open=smooth(age/.52),fade=1-smooth((age-.70)/.3);
  if(material==='kiln'){
    for(let i=-2;i<=2;i++){
      const h=(free?48:23)*(1-.16*Math.abs(i))*(.28+.72*open)*fade;
      flame(c,i*(4+open),1,h,Math.sin(i*2.3+age*8)*3+(free?i:8));
    }
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.translate(18+13*open,3);
      c.rotate(.25+.43*open);
      flame(c,1,-1,(free?34:23)*open*fade,.23*(free?34:23));
      c.fillStyle='#875b50';c.fillRect(-5,-3,10,5);
      c.fillStyle='#ffc07a';c.fillRect(-4,-3,6,1.3);c.restore();
    }
    for(let i=0;i<8;i++){
      const t=(age+i*.103)%1;oval(c,(i-3.5)*(2+t*3),-7-t*(free?49:26),1.6*(1-t)+.2,1.1,'#ffd39c');
    }
  }else if(material==='palate'){
    if(free){
      // On the last binding the throat itself everts, then draws its tongue back.
      // A partial release only pulls at the outer lips.
      const breath=Math.sin(Math.PI*smooth((age-.08)/.83)),h=34*breath;
      c.fillStyle='#ad6377';c.beginPath();c.moveTo(-9,3);
      c.bezierCurveTo(-12,-h*.36,14,-h*.48,7,-h);
      c.bezierCurveTo(21,-h*.45,0,-h*.24,7,4);c.closePath();c.fill();
      c.beginPath();c.moveTo(-2,2);c.bezierCurveTo(-3,-h*.29,15,-h*.61,8,-h*.88);stroke(c,'#e5a4a2',1.55);
    }
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      c.beginPath();c.moveTo(7,1);c.bezierCurveTo(12,-15-open*9,26+open*13,5,30+open*21,-9-open*(free?14:5));
      c.quadraticCurveTo(26+open*17,7,21,3);c.quadraticCurveTo(14,-9,7,3);c.fillStyle='#aa657b';c.fill();
      c.beginPath();c.moveTo(8,1);c.quadraticCurveTo(14,-13-open*8,24+open*9,-2);stroke(c,'#d998a2',1.3);
      for(let j=0;j<(free?3:1);j++){
        c.save();c.translate(11+open*(10+j*5),-5+age*age*12-open*(8+j*2));c.rotate(side*open*(.6+j*.55));
        tooth(c,0,0,6+j,2.2,'#edcfae');c.restore();
      }
      c.restore();
    }
  }else{
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      if(free){
        // The terminal binding throws open both forged cuffs. Their hinges
        // remain on the stone and the hot inner lips cool as they fall back.
        c.save();c.translate(17,3);c.rotate(.18+open*1.04);
        c.beginPath();c.ellipse(0,-11,9,13,0,.32,Math.PI*1.78);stroke(c,'#3e3541',6);
        stroke(c,'#ac846e',3.6);
        c.beginPath();c.ellipse(0,-11,8.5,12.5,0,.48,Math.PI*1.53);
        stroke(c,'rgba(255,194,126,'+(.3+.7*fade)+')',1.45);
        rivet(c,0,1,false);c.restore();
      }
      for(let i=0;i<4;i++){
        const t=i/3,x=17+(t*17+5)*open,y=4+Math.sin(t*3-age*8)*(free?10:6)*open;
        link(c,x,y,t*.55+open*(i-1)*.52,i%2===0,.86);
      }
      c.restore();
    }
  }
}
function banner(c: Brush,height: number,spread: number,fold: number): void {
  c.beginPath();c.moveTo(0,0);c.lineTo(1,-height);stroke(c,'#47363a',3);stroke(c,'#c29c69',1.4);
  const w=spread*(1-.68*fold),y=-height+4,drop=4+12*fold;
  c.fillStyle='#88404a';c.beginPath();c.moveTo(1,y);c.quadraticCurveTo(w*.55,y+drop,w,y+drop*.3);
  c.lineTo(w*.78,y+14+drop);c.lineTo(w*.55,y+10+drop);c.lineTo(w*.29,y+17+drop);c.lineTo(1,y+13);c.closePath();c.fill();
  c.beginPath();c.moveTo(2,y+2);c.quadraticCurveTo(w*.58,y+drop+2,w*.92,y+drop*.3+2);stroke(c,'#edc187',1.15);
}
function crowdArt(c: Brush,f: EffectVoiceFlash,stage:'vault'|'rally'|'lower',age:number):void {
  if(stage==='vault'){
    c.rotate(f.facing??0);
    const flex=Math.sin(Math.PI*smooth(age/.4))*3;
    c.beginPath();c.moveTo(1,-12);c.quadraticCurveTo(3+flex,0,1,12);stroke(c,'#584339',4);stroke(c,'#bd9163',1.5);
    // The rail flexes under a vaulted boot; a torn ochre sash rides its arc.
    const leap=smooth((age-.06)/.64), lift=Math.sin(Math.PI*leap)*12;
    c.save();c.translate(f.radius*(.1+.78*leap),-lift);
    c.globalAlpha*=1-smooth((age-.72)/.22);
    c.beginPath();c.moveTo(5,-1);c.bezierCurveTo(-1,-6,-9,-4,-16,1);
    c.lineTo(-12,2);c.lineTo(-15,5);c.quadraticCurveTo(-3,-1,5,3);c.closePath();
    c.fillStyle='#d19c53';c.fill();stroke(c,'#7e5d40',.85);c.restore();
    // The prints travel the actual displacement from this row to its fighter.
    for(let i=0;i<3;i++){
      const hit=smooth((age-.15-i*.12)/.15);if(!hit)continue;
      c.save();c.globalAlpha*=hit;c.translate(f.radius*(.14+i*.39),i%2?3:-3);c.rotate((i%2?1:-1)*.14);
      c.fillStyle='#c5a47a';c.beginPath();c.ellipse(1.5,0,4.1,2.25,0,0,tau);c.fill();c.fillRect(-4.5,-1.7,2.5,3.4);
      for(let k=0;k<3;k++){c.beginPath();c.moveTo(-5-k,-2+k);c.lineTo(-6-k-hit*3,-3+k);stroke(c,'#aa8c64',.85);}
      c.restore();
    }
  }else{
    const lower=stage==='lower',p=smooth((age-.06)/.68);
    const span=lower?Math.min(45,Math.max(18,f.radius*.65)):Math.min(37,f.radius*.47);
    c.save();
    const direction=Math.cos(f.facing??.2)>=0?1:-1;
    c.translate(-span*.22,3);
    oval(c,0,1,5.3,2.4,'#534438');c.fillStyle='#8f7155';c.fillRect(-2.2,-5,4.4,6);
    c.rotate(lower?(-.06-direction*p*1.04):direction*(.1+p*.40));
    banner(c,31*(lower?1-.26*p:.46+.64*p),direction*23,lower?p:1-p);c.restore();
  }
}

export function paintArenaMoment(c: Brush,f: EffectVoiceFlash,age:number,art:ArenaMotion):void {
  if(age<=0||age>=1||f.radius<=0)return;
  c.save();c.translate(f.pos.x,f.pos.y);c.lineCap='round';c.lineJoin='round';
  if(art.kind==='grandstand'){
    c.globalAlpha*=smooth(age/.12)*smooth((1-age)/.23);crowdArt(c,f,art.stage,age);
  }else{
    const {material,stage}=art;
    const size=f.radius/(stage==='manifest'?48:stage==='bind'?44.55:47.25);
    c.scale(size,size);
    c.globalAlpha*=smooth(age/.095)*smooth((1-age)/.23);
    if(stage==='bind'){
      const reach=1-smooth(age/.65);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);c.translate(13+18*reach,-6-12*reach);
        if(material==='kiln'){c.rotate(-reach*.36);c.fillStyle='#826b65';c.fillRect(-5,-3,11,6);rivet(c,0,0,true);}
        else if(material==='palate'){c.rotate(-.65*reach);tooth(c,0,-4,12,3.9,'#ead1b6');}
        else link(c,0,0,-.3-reach*.7,false,1.25);
        c.restore();
      }
    }else if(stage==='manifest'){
      if(material==='kiln'||material==='palate')paintCourtMantle(c,material==='kiln'?'rose':'hunger',age);
      else { c.translate(0,16-7*smooth(age/.56));pigment(c,material,age,true); }
    }else{
      const gap=smooth(age/(stage==='free'?.57:.44));
      body(c,material,gap,1-age);pigment(c,material,age,stage==='free');
    }
  }
  c.restore();
}
