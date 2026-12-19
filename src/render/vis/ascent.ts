import { COSMETICS } from '../../engine/cosmetics';
import { ASCENT_SIGNS, type AscentArt } from '../../data/ascentArt';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, arc, bone, brass, cos, dusk, ember, frond, glint, oval, pale, panel, pearl, pi, pose, ramp, sides, sin, tau, thread } from './callingBrush';
import { drawEngraving } from './rewardEngraving';
import { drawLevelPoint } from './levelPoint';
import { gestures } from './ascentFigures';

const gold='#ffcf54', velvet='#3b2949', lilac='#dab2ff';
function vault(c:Brush,t:number) {
  const open=ramp(t,.1,.42),light=sin(pi*open);
  // Keystone stays fixed. The visible width of each hinged leaf follows
  // its projected angle, and the inner edges catch the light first.
  pose(c,0,0,0,1-.45*ramp(t,.38,.64));
  panel(c,[-22,22,-22,-10,-15,-22,0,-29,15,-22,22,-10,22,22],velvet,dusk,2);
  for(const s of sides){
    pose(c,0,0);c.scale(s,1);
    panel(c,[0,-30,16,-23,25,-10,25,22,20,22,20,-9,13,-19,0,-26],'#866699',bone,1.15);
    thread(c,20,-7,23,-6,25,-7,brass,3);
    if(light>0){
      pose(c,0,0,0,.7*light);
      panel(c,[0,-25,33,-17,0,17],'#fae4ae',lilac,.75);
      c.restore();
    }
    pose(c,20,0);c.scale(cos(open*1.37),1);
    panel(c,[-20,20,-20,-25,-7,-18,0,-8,0,20],'#66477c',lilac,1.3);
    panel(c,[-16,14,-16,-17,-4,-7,-4,14],velvet,brass,1);
    pearl(c,-15,1,2.6,brass);c.restore();c.restore();
  }
  panel(c,[-5,-27,0,-33,5,-27,0,-20],gold);
  thread(c,-26,22,0,21,26,22,bone,2);
  glint(c,0,-25,11*light);
  c.restore();
}

type Cloth=Extract<AscentArt,{stage:'cloth'}>['device'];
function loom(c:Brush,t:number,id:Cloth) {
  const tint=COSMETICS[id]?.paint.color??lilac,unroll=ramp(t,0,.28),q=ramp(t,.16,.68);
  const end=-18+41*unroll,fold=sin(10*t)*3;
  panel(c,[-19,-20,19,-20,17+fold,end,0,end+5,-16+fold,end],velvet,tint,1.5);
  for(const s of sides){
    thread(c,s*15,-18,s*16,-5,s*13+fold,end-2,brass,1.2);
    pearl(c,s*23,-21,3.5,brass);
  }
  thread(c,-21,-21,0,-21,21,-21,bone,3);
  pose(c,0,1,0,ramp(t,.16,.32));
  switch(id){
    case 'gold_tint':
      for(let i=0;i<6;i++){
        const u=ramp(t,.14+.042*i,.48+.04*i);
        thread(c,-11,-11+4*i,0,-4+4*i,22*u-11,-11+4*i,tint,3);
        glint(c,22*u-11,-11+4*i,4*sin(pi*u));
      }
      pose(c,q*28-13,q*24-14,q*pi*2);
      panel(c,[-7,-6,7,-6,5,5,-5,5],tint);thread(c,-8,-6,0,-5,8,-6,bone,2);
      thread(c,-8,5,0,4,8,5,bone,2);c.restore();break;
    case 'ember_crown':
      panel(c,[-13,-6,-6,1,0,-10,6,1,13,-6,9,9,-9,9],brass,bone,1);
      for(let i=0;i<7;i++){
        const a=i*tau/7+q*4;glint(c,18*cos(a),-8+8*sin(a),3+sin(19*t+i),ember);
      }
      break;
    case 'ember_steps':
      for(let i=0;i<4;i++){
        const k=ramp(t,.16+.095*i,.31+.095*i);
        pose(c,(i%2?1:-1)*6,11-i*7,.3*(i%2?1:-1),k);
        panel(c,[-3,1,-4,-4,-2,-7,2,-7,4,-5,3,1],tint);
        oval(c,0,4,2.9,1.8,ember);
        for(const s of sides)glint(c,s*3,-4-7*k,4*sin(pi*k),bone);
        c.restore();
      }
      break;
    case 'astral_kin':
      for(const s of sides){
        pose(c,0,1);c.scale(s,1);
        thread(c,0,8,6,-5,18,-13,tint,1);
        for(let i=0;i<3;i++){
          pose(c,3,i*3,-q*(1.17-.32*i));
          frond(c,17-i*2,7,-1,tint,pale);c.restore();
        }
        glint(c,17,-13,4*q);c.restore();
      }
      pearl(c,0,4,5,tint);break;
    case 'ember_sigil':
      arc(c,0,1,12,13,-pi/2,-pi/2+tau*q,brass,2);
      for(let i=-1;i<=1;i++){
        pose(c,i*4,8,-pi/2+.36*i+.12*sin(t*25+i));
        frond(c,i?13:20,9,i*3,i?ember:tint,pale);c.restore();
      }
      glint(c,0,3,6*q);break;
  }
  c.restore();
}

export function paintAscent(c:Brush,f:EffectVoiceFlash,t:number,art:AscentArt):void {
  const enter=ramp(t,0,.14),leave=ramp(t,.74,1);
  if(!enter||leave===1)return;
  if(art.stage==='level')return drawLevelPoint(c,f.pos.x,f.pos.y,f.radius/38,t,art.device,f.color);
  const scale=f.radius/38*(.62+.38*enter-.28*leave);
  pose(c,f.pos.x,f.pos.y+10*(1-enter)-8*leave,0,enter*(1-leave));
  c.scale(scale,scale);c.lineCap='round';c.lineJoin='round';
  if(art.stage==='cloth')loom(c,t,art.device);
  else {
    vault(c,t);
    const u=ramp(t,.18,.76),lift=ramp(u,0,.4);
    pose(c,0,3,0,lift);
    pose(c,0,0,0,1-.45*ramp(u,.72,1));
    gestures[art.device](c,u,f.color);c.restore();
    const size=ramp(u,.13,.55)*(1.43-.21*ramp(u,.55,.9));
    if(size>0){
      pose(c,0,0,0,ramp(u,.12,.43));c.scale(size,size);
      drawEngraving(c,ASCENT_SIGNS[art.device],f.color,true);c.restore();
    }
    c.restore();
  }
  c.restore();
}
