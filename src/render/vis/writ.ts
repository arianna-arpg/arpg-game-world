import type { WritArt, WritRig, WritToken } from '../../data/writArt';
import type { EffectVoiceFlash } from './effectVoice';

type Brush = CanvasRenderingContext2D;
type Point = readonly [number, number];
const outline = '#302525', cord = '#755136', light = '#e2c18d', tau = Math.PI * 2;
function ease(t: number, start: number, end: number): number {
  const u = Math.max(0, Math.min(1, (t-start)/(end-start)));
  return u*u*(3-2*u);
}
function path(c: Brush, points: readonly Point[]): void {
  c.beginPath(); c.moveTo(...points[0]);
  for (let i=1; i<points.length; i++) c.lineTo(...points[i]);
}
function line(c: Brush, points: readonly Point[], color: string, width: number): void {
  path(c, points); c.strokeStyle=color; c.lineWidth=width; c.stroke();
}
function face(c: Brush, points: readonly Point[], color: string): void {
  path(c,points); c.closePath(); c.fillStyle=color; c.fill(); c.strokeStyle=outline; c.lineWidth=.92; c.stroke();
}
function oval(c: Brush,x:number,y:number,rx:number,ry:number,color:string):void {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,tau); c.fillStyle=color; c.fill();
}

/** Each issuer makes a warrant from its own material. The split line and hanging knots
 *  sit in the same place through presentation, quiet carry and release. */
function document(c: Brush, rig: WritRig, tint: string): void {
  if (rig === 'bone') {
    face(c,[[-12,-4],[-8,-7],[-5,-4],[-6,-1],[-2,1],[3,1],[7,-3],[11,-6],[12,-2],[9,4],[3,7],[-4,6],[-10,2]],'#ac9978');
    line(c,[[-10,-3],[-7,1],[-2,4],[3,4],[9,-1]],'#eee0b9',1.7);
    for(const [x,y] of [[-5,1],[0,2],[5,0]]) face(c,[[x-1.6,y],[x-1.9,y-3],[x+.4,y-6],[x+1.6,y-1]],'#eadfc3');
    oval(c,-8,-3,1.45,1.1,outline);
  } else if (rig === 'iron') {
    face(c,[[-12,-2],[-10,-6],[7,-6],[12,-3],[10,-.3],[6,1],[5,4],[2,4],[1,6],[-2,5],[-3,7],[-7,5],[-8,6],[-11,4]],'#738784');
    face(c,[[-9,-4],[6,-5],[10,-3],[-5,-1],[-10,1]],'#9fb2aa');
    line(c,[[-9,3],[-6,4],[-4,2],[-2,3],[0,1],[2,2],[4,0],[7,-1]],'#d6d8c3',1);
    oval(c,-8,-2,1.65,1.3,outline);line(c,[[-2,-4],[-3,-1],[0,-2],[-1,1]],'#914d31',1.55);
  } else if (rig === 'bark') {
    face(c,[[-12,1],[-8,-3],[-5,-6],[-4,-4],[1,-7],[7,-7],[12,-5],[10,0],[6,4],[3,4],[0,7],[-4,5],[-8,6]],'#755544');
    face(c,[[-10,1],[-5,-2],[-2,-4],[7,-5],[4,-1],[0,1],[-3,1],[-7,4]],'#c58e5b');
    line(c,[[-10,3],[-2,0],[3,-2],[9,-4]],'#e7c88b',1);
    line(c,[[-5,4],[-1,2],[2,3],[6,0]],'#523e34',1);
    face(c,[[4,-4],[6,-9],[11,-10],[9,-6]],'#8a9d63');line(c,[[4,-4],[10,-9]],'#d2d9a1',.85);
  } else {
    face(c,[[-10,-6],[8,-7],[10,-3],[8,6],[-10,7],[-8,1]],'#d5b887');
    face(c,[[-10,-6],[8,-7],[1,-.5],[-2,1]],'#f0d9a7');
    line(c,[[-10,6],[-4,.8]],'#98744c',.9);line(c,[[8,5],[2,0]],'#98744c',.9);
    oval(c,0,0,3.2,2.7,'#682d30');oval(c,-.35,-.4,2.6,2.2,'#ad5045');
    line(c,[[-1.3,.3],[0,-1.4],[1.4,.4]],'#ead09c',.85);
  }
  // Issuer colour is a small livery patch; the material remains readable in monochrome.
  line(c,[[-9,-3],[-9,.3],[-7,1]],tint,1.45);
}
function ties(c:Brush,token:WritToken,progress:number,released:number):void {
  const n=Math.min(3,token.rank);
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*6,h=5+(i%2)*2,q=i===n-1?progress:1;
    if(q<=0)continue;
    c.save();c.translate(x,2);c.rotate((i-(n-1)/2)*-.12+released*(i%2?-.7:.7));
    c.scale(1,q);
    line(c,[[0,0],[-.4,h],[0,h+2]],cord,2.1);
    line(c,[[-.4,1],[-.9,h]],light,.85);
    c.translate(0,h+2);
    if(token.rig==='iron'){
      face(c,[[-2,-2],[1,-2],[2,0],[-1,2],[-2,1]],'#d3ab70');
    }else if(token.rig==='bone'){
      face(c,[[-1.6,-2],[1.6,-2],[1,1],[-1,4]],'#e2d2ab');
    }else if(token.rig==='bark'){
      face(c,[[0,-2],[2,-1],[1,3],[-1,4],[-2,1]],'#ae8454');
      line(c,[[.5,-.5],[-.7,2.8]],'#e1b77a',.7);
    }else{
      oval(c,0,0,2.1,2.2,'#693633');oval(c,-.25,-.3,1.6,1.5,'#c57457');
    }
    c.restore();
  }
}
function intact(c:Brush,token:WritToken,progress=1,release=0):void {
  document(c,token.rig,token.color);ties(c,token,progress,release);
}
function badgePose(c:Brush,r:number,show:number):void {
  const x=r*.87+5+4*show,y=-r*.44-3-10*show;
  line(c,[[r*.40,-r*.22],[x-3,y+4],[x+1,y+1]],outline,2.7);
  line(c,[[r*.40,-r*.22],[x-3,y+4],[x+1,y+1]],light,1.05);
  c.translate(x,y);c.rotate(-.28+show*.24);
}
export function wearWrit(c:Brush,r:number,token:WritToken):void {
  c.save();badgePose(c,r,0);const k=Math.max(.64,Math.min(.88,r/20));c.scale(k,k);intact(c,token);c.restore();
}
function fragments(c:Brush,token:WritToken,t:number):void {
  const split=ease(t,.24,.69),drop=ease(t,.55,1);
  for(const side of [-1,1]){
    c.save();c.translate(side*split*11,split*-4+drop*(side===1?12:9));c.rotate(side*(split*.53+drop*.18));
    c.beginPath();c.moveTo(0,-16);c.lineTo(-1,-3);c.lineTo(2,1);c.lineTo(-1,5);c.lineTo(1,18);
    c.lineTo(side*28,18);c.lineTo(side*28,-16);c.closePath();c.clip();intact(c,token,1,split);c.restore();
  }
}
/** A detached bearer’s token is torn in two only on a paid kill. On expiry it
 *  stays whole: the cord unwinds and the maker quietly takes it back. */
export function paintWrit(c:Brush,f:EffectVoiceFlash,t:number,art:WritArt):void {
  const token={rig:art.rig,rank:art.rank,color:f.color};
  c.save();c.translate(f.pos.x,f.pos.y);c.lineJoin='round';c.lineCap='round';
  if(art.beat==='display'){
    const rest=Math.max(.64,Math.min(.88,f.radius/20)),show=ease(t,0,.30)*(1-ease(t,.60,.99));
    badgePose(c,f.radius,show);c.scale(rest+.65*show,rest+.65*show);
    c.globalAlpha*=.45+.55*ease(t,0,.16);intact(c,token);
  }else if(art.beat==='track'){
    c.rotate(f.facing??0);
    for(let i=0;i<3;i++){
      const step=i*.12,open=ease(t,step,step+.19),end=ease(t,step+.49,step+.72);
      if(open<=0||end>=1)continue;
      c.save();c.globalAlpha*=open*(1-end);c.translate(19-i*11,4*(i%2)-1);
      c.rotate(i%2?.24:-.21);c.scale(.56,.56);document(c,art.rig,f.color);c.restore();
    }
  }else{
    const lift=ease(t,0,.23),end=ease(t,.74,1),raising=art.beat==='raise',expiry=art.beat==='expire';
    c.globalAlpha*=lift*(1-end);
    oval(c,0,8,9+lift,2,'rgba(36,25,21,.25)');
    const broken = art.beat==='settle';
    c.translate(0,5-lift*(broken?25:8)+end*(broken?12:3));
    c.rotate(-.16+(1-lift)*-.55+(expiry?end*.7:0));c.scale(.85+lift*.37,.56+lift*.66);
    if(broken)fragments(c,token,t);
    else{
      const loose=expiry?ease(t,.20,.61):0;
      const bind=raising?ease(t,.32,.64):expiry?1-loose:1;
      if(raising||expiry){
        const pull=raising?1-ease(t,.23,.61):loose;
        c.save();c.globalAlpha*=raising?1-ease(t,.59,.78):ease(t,.16,.38)*(1-ease(t,.68,.95));
        c.beginPath();c.moveTo(-5,3);c.bezierCurveTo(-15*pull,9+7*pull,17*pull,19*pull,6,2+pull*6);
        c.strokeStyle=cord;c.lineWidth=2;c.stroke();c.strokeStyle=light;c.lineWidth=.8;c.stroke();c.restore();
      }
      if(expiry)c.scale(1-.36*end,1-.69*end);
      intact(c,token,bind,loose);
      if(art.beat==='issue'){
        const stamp=ease(t,.25,.42)*(1-ease(t,.50,.7));c.save();c.globalAlpha*=stamp;
        line(c,[[-6,-4],[-1,-5],[4,-5]],'#fff0c9',1.4);c.restore();
      }
    }
  }
  c.restore();
}
