import { type Brush, arc, brass, cos, frond, pale, pi, pose, sides, sin, tau } from './keeperBrush';
import { ease, oval, panel, thread } from './odysseyBrush';
import { bead, gleam, gold, line, night, red } from './waymarkBrush';
import { RETINUE, type RetinueMark } from '../retinueView';

const wax='#fff4a2', jade='#bcea7d', plum='#c7acff';

function order(c:Brush,m:Extract<RetinueMark,{kind:'signal'}>,t:number){
  const pitch=48/m.cap,full=m.hits>=m.cap,shine=sin(m.pulse*pi);
  panel(c,[-25,6,-22,2,22,2,25,6,20,10,4,10,0,13,-4,10,-20,10],night,brass);
  for(let i=0;i<m.cap;i++){
    const x=(i-(m.cap-1)*.5)*pitch,charged=i<m.hits;
    const fill=charged?1:i===m.hits?m.fraction:0;
    const jump=charged&&i===m.hits-1?shine*3:0;
    const bevel=full ? .5+.5*cos(t*4-i*.9) : 0;
    pose(c,x,4-jump);
    c.scale(Math.min(1,pitch/9.5),1);
    const blade=[-2.8,0,-3.2,-9,0,-15,3.2,-9,2.8,0,0,2];
    panel(c,blade,'#282634',night,2.7);
    c.strokeStyle=charged?gold:'#827464';c.lineWidth=1;c.stroke();
    if(fill>0){
      c.save();c.clip();c.beginPath();c.rect(-4,-15*fill,8,17*fill+1);c.clip();
      panel(c,blade,charged?'#ffbe4e':'#ad5837',charged?gold:'#ed9d54',.7);
      panel(c,[0,-15,0,1,-3.2,-.5,-3,-9],charged?pale:'#ec994d',charged?'#ffe5a1':'#e39f64',.4);
      c.restore();
    }
    line(c,-3.4,1,3.4,1,charged?gold:'#928374',1.6);
    if(charged)bead(c,0,4,1.7,wax);
    else oval(c,0,4,1.5,1.5,'#645051');
    if(charged)line(c,-1.5,-12.5,0,-15,pale,1.3);
    if(full||jump>0)gleam(c,0,-14,.35+bevel*2+shine*1.4,pale);
    c.restore();
  }
}

// Shared egg anatomy. The pickup keeps its authored contents even when
// roster capacity would prevent the whole clutch from hatching.
function shell(c:Brush,growth:number,rock:number,amount?:number){
  pose(c,0,0,rock);
  oval(c,0,0,9.6,12.2,night);
  oval(c,0,0,8.2,10.8,'#696845');
  oval(c,-1,-.8,7.2,9.7,'#a4c264');
  oval(c,-1,-1,6.1,8,'#3a5644');
  if(amount===undefined){
    c.save();c.beginPath();c.ellipse(-1,-1,6.2,8,0,0,tau);c.clip();
    oval(c,0,16-growth*16,11,10,jade);
    c.restore();
    const split=ease((growth-.56)/.44);
    pose(c,0,0,0,split);
    for(const [x,y,u,v] of [[-8,-1,-4,1],[-4,1,-2,-2],[-2,-2,1,2],[1,2,4,-1],[4,-1,8,1]]){
      line(c,x,y,u,v,night,2.9);line(c,x,y,u,v,wax,1.1);
    }
    c.restore();
  }else{
    c.fillStyle='#fff6c6';c.font='bold 10px Verdana';c.textAlign='center';c.textBaseline='middle';
    c.fillText(String(amount),-.6,.1,11);
  }
  arc(c,-.8,-.3,6.8,9.4,pi*1.12,pi*1.48,wax,1.7);
  bead(c,4.8,6.5,1.45,'#bf812e');bead(c,6.3,3,1,'#b77d3c');
  c.restore();
}
export function drawThrongEgg(c:Brush,x:number,y:number,r:number,count:number,time:number){
  pose(c,x,y);c.scale(r/12,r/12);
  oval(c,0,9,12,3,'#19151499');
  for(const s of sides){
    pose(c,s*3,10,-pi/2+s*1.08);frond(c,10,4,s*1,'#657940',jade);c.restore();
    pose(c,s*4,10,-pi/2+s*.67);frond(c,11,5,s*2,'#394d40',jade);c.restore();
  }
  shell(c,1,-.11+.076*sin(time*3),count);
  for(const s of sides)bead(c,s*8,6.2+.5*sin(time*3+s),1.9,'#de9b3b');
  c.restore();
}

/** The existing six-unit status position stays on the abandoned body. */
export function trancePip(c:Brush,x:number,y:number,t:number){
  const breath=.5+.5*sin(t*3);
  pose(c,x,y-.8*breath);
  const curve=2+breath*.9;
  thread(c,-3.8,-1,0,curve,3.8,-1,night,2.3);
  for(const s of sides)line(c,s*2.3,.15,s*3,1.35,plum,.7);
  thread(c,-3.8,-1,0,curve,3.8,-1,plum,1.15);
  bead(c,0,-1.65-breath*.42,.78+breath*.16,pale);
  c.restore();
}

function silkmoth(c:Brush,open:number,t:number){
  for(const s of sides){
    pose(c,s*1.1,0);c.scale(s,1);
    const stretch=open*(.91+.09*sin(5*t));
    thread(c,1,-4,2,-10,6,-10,wax,1);
    pose(c,0,0,1.06*(1-stretch));
    panel(c,[1,0,5,-6,13,-9,12,-3,8,1,4,2],open?jade:'#777b6b',night,1.6);
    thread(c,2,0,6,-4,11,-7,pale,.95);
    panel(c,[1,2,7,1,10,6,5,7,2,5],open?'#8ab475':'#535d57',night);
    c.restore();c.restore();
  }
  oval(c,0,1,3.3,7,night);
  for(let j=0;j<3;j++)oval(c,0,j*2.65,2.1-j*.35,.95,open?gold:brass);
  bead(c,0,-4,2.7,open?wax:'#90917c');
}

function hive(c:Brush,m:Extract<RetinueMark,{kind:'hive'}>,t:number){
  const dual=m.crown!==undefined||m.queen,pulse=sin(pi*m.pulse);
  // Wings reflect the toggle. Neither the egg nor the crown claims a
  // manual transformation is ready merely because the swarm is active.
  pose(c,dual?-13:0,1);
  if(dual)c.scale(.85,.85);
  if(m.hatch!==undefined){
    const inc=m.incubation??0;
    for(const s of sides){
      pose(c,s*3,10,-pi/2+s*.74);frond(c,12,5,s*2,'#62734a',jade);c.restore();
    }
    shell(c,inc,.12*sin(t*5)+.16*sin(t*18)*inc**4);
  }else{
    const open=m.active?1:0;
    const birth=m.emerged?ease(m.pulse):1;
    if(birth<1){
      for(const s of sides){
        pose(c,s*birth*4,4*birth,s*birth*.48,1-birth);
        c.beginPath();c.rect(s<0?-11:0,-13,11,26);c.clip();shell(c,1,0);
        c.restore();
      }
    }
    pose(c,0,3*(1-birth),0,birth);silkmoth(c,open*birth,t);c.restore();
    if(m.active&&pulse>0){
      for(const s of sides)gleam(c,s*(9+m.pulse*4),-5-m.pulse*6,pulse*2.4,wax);
    }
  }
  c.restore();
  if(!dual)return;
  pose(c,12,1);
  const f=m.form??m.crown??0;
  const tint=m.lock>0?'#817f98':m.queen?'#93f9da':gold;
  if(m.queen){
    for(const s of sides){
      pose(c,0,0);c.scale(s,1);
      panel(c,[0,-9,8,-14,7,-8,11,-5,10,3,5,10,0,13],night,jade,1.4);
      for(let i=0;i<3;i++)thread(c,1,1+4*i,6,1+4*i,9,-3+4*i,'#619567',1.2);
      c.restore();
    }
    arc(c,0,.5,12,12,-pi/2,-pi/2+tau*f,tint,2.3);
    oval(c,0,1,3.9,7,'#253242');
    oval(c,0,1,2.4,6,tint);
  }else{
    const cell=[0,-8,9,-4,9,6,0,11,-9,6,-9,-4];
    panel(c,cell,'#342432',night,3);c.strokeStyle=brass;c.lineWidth=1.3;c.stroke();
    c.save();c.clip();c.fillStyle=tint;c.fillRect(-10,11-f*19,20,f*19);c.restore();
    panel(c,[-10,-11,-5,-7,0,-15,5,-7,10,-11,7,-4,-7,-4],f===1?wax:brass,night,1.5);
    if(f===1)gleam(c,0,-13,2.4+.45*sin(t*4),pale);
    else if(pulse>0)gleam(c,0,6-m.pulse*14,2.2*pulse,pale);
  }
  if(m.lock>0){
    arc(c,0,1,3.6,5,pi,2*pi,pale,2);
    panel(c,[-6,0,6,0,6,8,-6,8],night,pale);
    bead(c,0,3.5,1.7,red);
  }
  c.restore();
}

function bond(c:Brush,m:Extract<RetinueMark,{kind:'bond'}>,t:number){
  const pulse=sin(m.pulse*pi),opened=ease(m.enter),standing=m.hp!==undefined;
  const x=standing?-39:0,tint=m.shift?jade:plum;
  if(standing){
    const risk=m.danger?red:plum;
    const y=3.5*sin(4*t)*(m.danger ? .4 : 1);
    const h=14+18*opened;
    for(const s of sides){
      thread(c,x+13,s*3,1,y*s*2,29,s*2,night,4);
      thread(c,x+13,s*3,1,y*s*2,29,s*2,risk,1.45);
    }
    const phase=t*1.12%1;
    gleam(c,x+14+52*phase,0,2.5+sin(pi*phase),pale);
    // The life reservoir belongs exclusively to the vulnerable original
    // body. The notch is the actual snapback boundary at entry health.
    panel(c,[-21,7,47,7,53,11,47,15,-21,15,-25,11],night,'#976777');
    const length=67*m.hp!;
    line(c,-20,11,-20+length,11,m.danger?red:'#ed5268',4.4);
    line(c,-20,10,-20+length,10,'#ffb39a',1);
    if(m.threshold!==undefined){
      const n=-20+67*m.threshold;
      line(c,n,7,n,15,night,3);line(c,n,6,n,16,wax,1);
      panel(c,[n-4,3,n+4,3,n,8],wax,night,.9);
    }
    pose(c,h,-4);
    const k=1+.18*pulse+(m.danger ? .1 : .04)*sin(t*(m.danger?12:6));
    c.scale(k,k);
    c.beginPath();c.moveTo(0,9);c.bezierCurveTo(-18,-1,-8,-13,0,-6);
    c.bezierCurveTo(8,-13,18,-1,0,9);
    c.fillStyle=m.danger?'#ff5830':'#c33151';c.fill();
    c.lineWidth=3;c.strokeStyle=night;c.stroke();
    c.lineWidth=1;c.strokeStyle='#ffb99b';c.stroke();
    thread(c,-7,-2,-6,-7,-3,-5,pale,1.6);
    c.restore();
  }
  pose(c,x,0);
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    if(m.shift){
      for(let i=0;i<3;i++){
        pose(c,11,9-i*4,-.19-i*.29+(1-opened)*.72);
        frond(c,17-i,5,-2-i*2,'#4a7660',jade);c.restore();
      }
    }else{
      panel(c,[9,13,17,0,22,-12,14,-7,18,-18,6,-8],'#574a80',tint);
    }
    c.restore();
  }
  oval(c,0,0,18,18,night);oval(c,0,0,14,14,m.shift?'#21423d':'#352e50');
  c.save();c.beginPath();c.arc(0,0,14.5,0,tau);c.clip();
  c.drawImage(m.face,-15,-15,30,30);c.restore();
  if(m.fraction!==undefined){
    const a=-pi/2+tau*m.fraction;
    arc(c,0,0,16,16,0,tau,'#49404c',3);
    arc(c,0,0,16,16,-pi/2,a,m.fraction<.2?gold:tint,2.7);
    bead(c,cos(a)*16,sin(a)*16,1.9,pale);
  }else{
    for(const s of sides)arc(c,0,0,16,16,s*pi*.5-.8,s*pi*.5+.8,tint,1.6);
  }
  c.restore();
}

export function drawRetinue(c:Brush,marks:readonly RetinueMark[],time:number,mouse:{x:number;y:number},quiet:boolean){
  let hover;
  for(const m of marks){
    const k=ease(m.enter),t=quiet?0:time;
    const design=m.kind==='bond'?m.hp===undefined?RETINUE.cameo:RETINUE.tether:RETINUE.slotWidth;
    pose(c,m.x,m.y+(1-k)*4,0,k);
    const scale=Math.min(1,m.w/design)*(.87+.13*k);
    c.scale(scale,scale);c.lineJoin='round';c.lineCap='round';
    if(m.kind==='signal')order(c,m,t);
    else if(m.kind==='hive')hive(c,m,t);
    else bond(c,m,t);
    c.restore();
    if(!m.leaving&&Math.abs(mouse.x-m.x)<=m.w/2&&Math.abs(mouse.y-m.y)<=m.height/2){
      hover={x:m.x,y:m.y-m.height/2,lines:m.lines};
    }
  }
  return hover;
}
