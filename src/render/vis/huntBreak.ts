import type { QuarryTrack } from '../../data/worldMoments';
import type { EffectVoiceFlash } from './effectVoice';
import { type Brush, arc, bone, brass, cos, dusk, ember, frond, glint, oval, pale, panel, pearl, pi, pose, ramp, sides, silver, sin, tau, thread } from './callingBrush';

// Local +x is the actual escape heading. Work along the two flanks so the
// quarry's silhouette, first footprint and pursuer stay readable.
function feather(c:Brush,len:number,width:number,bend:number,ink:string) {
  frond(c,len,width,bend,ink,bone);
  thread(c,-3,0,len*.52,bend,len*.91,bend*.18,dusk,.85);
  for(let j=1;j<=3;j++) {
    const x=len*j/5;
    thread(c,x,bend*.45,x+len*.09,bend*.5-2,x+len*.14,bend*.45-width*.27,dusk,.7);
  }
}

function flank(c:Brush,id:QuarryTrack,hand:number,t:number,col:string) {
  const u=ramp(t,0,.78),q=ramp(t,.08,1),lift=sin(u*pi);
  switch(id) {
    case 'gorehornHooves': case 'gorehornFurrows': {
      // The first bolt sheds dry turf. The second piles a heavy plough
      // ridge at each shoulder and tumbles earth past the hind feet.
      const deep=id==='gorehornFurrows', run=deep?55:36;
      pose(c,22-9*u,17+lift*5,-.23*lift);
      panel(c,[6,-6,0,4,-13,8,-25,6,-15,3,-5,-3],deep?'#93502d':'#c48b50');
      thread(c,5,-5,-4,7,-20,6,col,2.4);
      if(deep)thread(c,2,4,-14,16,-38,11,'#8e532f',5);
      c.restore();
      for(let i=0;i<(deep?8:5);i++){
        const a=ramp(t,i*.039,.69+i*.04),h=sin(pi*a);
        pose(c,12-(run+4*i)*a,21+(9+i%4*4)*h+i%3,hand*(a*6+i),h);
        const r=deep?3+i%3:2+i%2;
        panel(c,[-r,0,0,-r,r,-1,r*.74,r,-1,r],'#734127');
        thread(c,-r,0,0,-r*1.65,r,-1,col,1.6);c.restore();
      }
      break;
    }
    case 'chimeraSpoor':
      // Three throats: a rasping lion, curling horn and snake tongue.
      for(let i=0;i<3;i++) {
        const k=ramp(t,i*.08,.7+i*.11),y=19+i*6;
        pose(c,13-28*k,y+lift*5,-.08-i*.12,sin(pi*k));
        const color=[col,'#cbb7ee','#9fdf87'][i];
        thread(c,7,-3,-6,4,-27-i*4,0,dusk,5);
        thread(c,7,-3,-6,4,-27-i*4,0,color,2.8);
        if(i===1)arc(c,-30,-4,6,5,pi*.48,2.25*pi,color,2);
        if(i===2)for(const s of sides)thread(c,-30,0,-36,0,-42,4*s,color,1.6);
        if(i===0)for(let j=0;j<3;j++)oval(c,-22-j*4,1-j,1.8,3.5,color,.5);
        c.restore();
      } break;
    case 'chimeraCinders':
      for(let i=0;i<(hand>0?6:3);i++) {
        const a=ramp(t,i*.05,.68+i*.055);
        pose(c,18-50*a,16+3*i+5*sin(pi*a+i),pi+.22*sin(t*10+i),sin(pi*a));
        frond(c,18+14*cos(i)**2,10,7*sin(t*15+i),'#a23523',col);
        frond(c,12+7*cos(i)**2,6,4,ember,bone);
        glint(c,28+14*a,4*sin(i),3,bone);c.restore();
      } break;
    case 'knuckerScales':
      for(let i=0;i<7;i++) {
        const a=ramp(t,i*.035,.7+i*.043);
        pose(c,22-58*a+6*cos(i*3),24+8*sin(i*.86+u*4)*hand+14*a,-.6+.82*sin(5*a+i),sin(pi*a));
        c.scale(1.13,1.2);
        panel(c,[6,0,0,5,-9,1,-4,-5,3,-4],'#356257');
        thread(c,-8,1,0,8,6,0,col,2.4);thread(c,-6,0,-1,3,4,0,pale,1.3);glint(c,3,1,3);c.restore();
      } break;
    case 'knuckerWake':
      for(let j=0;j<3;j++) {
        const a=ramp(t,.09*j,.79+.09*j),x=15-64*a,y=19+j*5+14*a;
        pose(c,0,0,0,sin(pi*a));
        thread(c,21,10,6,21+j*6,x,y,'#295263',7);
        thread(c,21,10,6,21+j*6,x,y,col,3);
        arc(c,x,y-5,7,5,pi*.5,pi*1.91,pale,2);
        for(let k=0;k<3;k++)oval(c,x-9+k*5,y+k*3,1.6,1.2,silver);
        c.restore();
      }break;
    case 'barghestSoot':
      for(let j=0;j<8;j++) {
        const a=ramp(t,.03*j,.74+.03*j);
        pose(c,11-56*a,15+3*(j%3)+10*a,0,sin(pi*a));
        oval(c,0,0,12-j*.55,7+j%3,'#231b31',-.25);
        arc(c,-2,0,9,6,.15*pi,.76*pi,col,1.4);
        if(j%3===0)oval(c,-2,2,3,.9,pale,-.24);
        c.restore();
      }break;
    case 'barghestRake': case 'wendigoGouges': {
      const cold=id==='wendigoGouges';
      for(let i=0;i<3;i++){
        const a=ramp(t,.04*i,.8+.06*i);
        pose(c,19-23*a-i*5,14+6*i+(cold?4:10)*lift,0,sin(pi*a));
        const d=16+31*a;
        thread(c,0,0,-d*.32,12,-d,3,dusk,5);
        thread(c,0,0,-d*.32,11,-d,3,col,2);
        if(cold){
          pearl(c,-4,3,3,bone);thread(c,-6,3,-15,9,-25,6,bone,3);
          glint(c,-d+2,3,3,silver);
        }else panel(c,[1,-4,3,2,-9,6],pale,col,1);
        c.restore();
      }break;
    }
    case 'barghestDrag':
      if(hand<0) {
        for(let i=0;i<3;i++){
          const a=ramp(t,.07*i,.72+.12*i);
          pose(c,-10-42*a,18+5*i,0,sin(pi*a));
          oval(c,0,0,9,4,dusk);arc(c,0,0,8,4,.1,pi,col,1.6);c.restore();
        }
      }else{
        const x=-18-50*q;
        thread(c,3,19,-22,19+lift*13,x,28,dusk,9);
        thread(c,3,19,-22,19+lift*13,x,28,col,2.5);
        for(let i=0;i<4;i++)oval(c,x+3*i,29+4*sin(i),2.1,3,col);
      }
      break;
    case 'wendigoDigits':
      for(let i=0;i<4;i++){
        const h=sin(pi*ramp(t,.045*i,.83+.045*i)),y=15+i*3;
        pose(c,14-39*u,y,-i*.035-h*(i*.125+.12),.45+h*.55);
        const l=8+9*h+5*sin(i);
        thread(c,10,-2,0,0,-l,0,dusk,6);
        thread(c,10,-2,0,0,-l,0,bone,3.6);
        pearl(c,-l,0,2.5,col);
        thread(c,-l,0,-l-8,3*h,-l-13,4-13*h,pale,2);
        glint(c,-l-13,4-13*h,2.7*h,col);c.restore();
      }break;
    case 'rocDownwash': case 'rocBrokenQuills': {
      const broken=id==='rocBrokenQuills'&&hand===1;
      const flap=sin(pi*ramp(t,.01,.78));
      const arcLen=broken?23:43;
      pose(c,0,0,0,flap);
      thread(c,14,14,-8,arcLen+19*flap,-50,arcLen-8,broken?bone:silver,2.3);
      thread(c,8,11,-17,arcLen+4*flap,-39,arcLen-13,pale,1.3);
      c.restore();
      for(let i=0;i<(broken?3:6);i++) {
        const a=ramp(t,.035*i,.78+i*.04);
        pose(c,12-38*a-i*4,19+i+flap*5,pi-(broken?.08:.48+.13*i)*sin(pi*a)-i*.05,sin(pi*a));
        feather(c,broken?16:25+8*sin(i*.65),11,6,broken?brass:col);c.restore();
      }
      if(broken){
        pose(c,-15-47*q,21+24*lift,6*q,sin(pi*q));
        feather(c,20,12,5,bone);c.restore();
      } break;
    }
    case 'draugrHeel':
      for(let i=0;i<6;i++){
        const a=ramp(t,.026*i,.74+.03*i);
        const snap=ramp(t,.39,.78);
        const x=12-i*(6+3*u)-(i>2?20*snap:0);
        pose(c,x,21+6*lift+sin(i*1.1)*4+(i>2?i*snap:0),i%2?.2:-.2,sin(pi*a));
        arc(c,0,0,7,i%2?4:2,0,tau,dusk,5);
        arc(c,0,0,7,i%2?4:2,0,tau,col,2.4);
        if(i===2||i===3)glint(c,i===2?-5:5,0,7*sin(pi*snap),pale);
        c.restore();
      }break;
  }
}

export function paintHuntBreak(c:Brush,f:EffectVoiceFlash,t:number,id:QuarryTrack) {
  const k=ramp(t,0,.13)*(1-ramp(t,.69,1));
  if(k<=0)return;
  const a=f.facing??0,r=f.radius,scale=Math.max(.83,Math.min(1.68,r/23));
  pose(c,f.pos.x,f.pos.y,a,k);
  c.translate(-r,0);c.scale(scale,scale);c.lineJoin=c.lineCap='round';
  for(const s of sides){
    pose(c,0,0);c.scale(1,s);flank(c,id,s,t,f.color);c.restore();
  }
  c.restore();
}
