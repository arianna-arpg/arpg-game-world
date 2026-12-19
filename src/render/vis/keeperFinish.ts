import type { KeeperFinish } from '../../data/keeperFinish';
import type { ApparitionBodyPart } from '../../data/apparitionArt';
import type { EffectVoiceFlash } from './effectVoice';
import { bodySprite, bodyTracksFacing, lookOf, spriteHalf } from './body';
import { expeditionMotifs } from './expeditionFinish';
import { type Brush, type Motif, pi,tau,sin,cos,sides,ramp,dusk,bone,pale,brass,ember,
  pose,arc,frond,vapour,dust } from './keeperBrush';
import { oval, panel, thread } from './odysseyBrush';

function portrait(c:Brush,p:ApparitionBodyPart,unit:number) {
  const h=spriteHalf(p.radius)/unit;
  pose(c,0,0,bodyTracksFacing(p.shape,lookOf(p.look))?p.facing:0);
  c.drawImage(bodySprite(p),-h,-h,2*h,2*h);
  c.restore();
}

const motifs:Record<KeeperFinish,Motif>={
  ...expeditionMotifs,

  dryRosette(c,t) {
    const fold=ramp(t,.1,.69);
    for(let i=0;i<9;i++){
      const a=i*tau/9;
      pose(c,cos(a)*6,sin(a)*6+fold*9,a+.67*fold);
      frond(c,22-10*fold,8-3*fold,8*fold,i%2?'#759043':'#a89041','#e0dc81');
      c.restore();
    }
    oval(c,0,9*fold,8,7-3*fold,'#734323');
    for(let i=0;i<8;i++){
      const a=i*2.4,q=ramp(t,.1+i*.034,.76+i*.03);
      pose(c,cos(a)*(4+27*q),sin(a)*(5+15*q)-sin(pi*q)*14+q*18,a+q*6);
      oval(c,0,0,2.3,1.4,bone);
      oval(c,4,-2,4,1.35,'#dcd488',-.6);
      c.restore();
    }
  },
  silentManual(c,t) {
    // Descending register, following the curvature of the organ ribs.
    for(let j=-5;j<=5;j++) {
      const q=ramp(t,.045*(5-j),.34+.045*(5-j));
      pose(c,j*(1.82+q),2-j*j*.19+q*9,-j*(.07+.13*q),1-.7*q);
      panel(c,[-.9,-4,.9,-4,1,3,-1,3],bone,dusk,.6);
      if(j%3)oval(c,-.49,-1.9,.46,2,dusk);
      c.restore();
    }
    for(const s of sides)for(let i=0;i<3;i++){
      const q=ramp(t,.07*i,.52+.09*i);
      pose(c,0,8*q,0,1-q);
      thread(c,0,-i*4,8*s,-i*4,14*s,-5-i*4+9*q,'#fff1c6',1.1);
      c.restore();
    }
  },
  coldFirebox(c,t) {
    const shut=ramp(t,.08,.57),cool=ramp(t,.38,.84);
    pose(c,0,3+4*cool);
    oval(c,0,0,16,11,'#432829');
    arc(c,0,0,15,10,0,tau,'#976049',1.5);
    // Only the narrowing aperture can shine. Bank the very last coal in the seam.
    pose(c,0,0,0,1-cool);
    oval(c,0,0,12-11*shut,8,ember);
    oval(c,0,0,10-9*shut,6-4*cool,'#ffe9a1');
    c.restore();
    for(const s of sides)for(let j=-1;j<2;j++){
      const x=13-7.6*shut-Math.abs(j)*1.1*(1-shut);
      pose(c,s*x,j*5.3); c.scale(s,1);
      panel(c,[-5,-2.6,4,-2.6,6,0,4,2.6,-5,2.6],'#663934',dusk,.72);
      thread(c,-4,-1.6,0,-1.6,4,-1.6,'#b27354',.85);
      oval(c,3.6,.2,.75,.75,'#cc9563');
      pose(c,0,0,0,1-cool);
      thread(c,-4.6,-1.6,-4.7,0,-4.6,1.6,'#ff9f51',.94);
      c.restore();c.restore();
    }
    c.restore();
    dust(c,t-.14,-5,9,-1,ember); dust(c,t-.31,5,10,1,brass);
  },
  stillVentricle(c,t) {
    const beat=sin(pi*ramp(t,0,.27)),empty=ramp(t,.19,.75);
    pose(c,0,7*empty);
    c.scale(1+beat*.18-.34*empty,1+beat*.11-.59*empty);
    for(const s of sides){
      for(let i=0;i<3;i++){
        const y=i*10-10,drain=ramp(t,.07*i,.54+.1*i);
        thread(c,4*s,1,13*s,y*.3,20*s,y,'#4c5432',2.3);
        thread(c,4*s,1,(13-7*drain)*s,y*.3*(1-drain),(20-16*drain)*s,y*(1-drain),'#d1ed75',1.1);
      }
      oval(c,s*3,-1,5.4,8.8,'#783847',s*.34);
      oval(c,s*3,-2,4.4,7,'#b2525a',s*.34);
      thread(c,s*5,-6,s*8,-3,s*5,2,'#ffaf91',1.3);
    }
    c.restore();
    for(const s of sides)oval(c,s*5,8,8*empty,1.8*empty,'#849247');
  },
  unquietCrown(c,t) {
    const fall=ramp(t,.12,.52);
    for(let i=-1;i<=1;i++){
      const q=ramp(t,.06*(i+1),.81+i*.09);
      pose(c,0,0,0,1-ramp(q,.66,1));
      const x=i*18*q+6*sin(9*q+i),y=-5-37*q;
      thread(c,0,3,14*sin(6*q+i),y*.4,x,y,'#8c69c9',4*(1-q)+1);
      thread(c,0,3,14*sin(6*q+i),y*.4,x,y,'#e9c9ff',1.3);
      oval(c,x,y,2.4,4.2,'#f5eaff',i*.44); c.restore();
    }
    pose(c,-4*fall,-9+21*fall,-.51*fall);
    panel(c,[-13,-6,-7,-1,-5,-9,0,-3,5,-9,8,-1,13,-6,10,6,-10,6],brass);
    thread(c,-10,3,0,6,10,3,bone,2);
    oval(c,0,1,2,2.7,'#9c5b9e'); c.restore();
  },
  ashScutes(c,t,facing) {
    pose(c,0,4*ramp(t,0,.58),facing);
    for(let j=-2;j<=2;j++){
      const close=ramp(t,.08*(2-j),.54+.08*(2-j)), h=13-1.4*Math.abs(j);
      pose(c,j*6,0,.12*j*close);
      for(const s of sides){
        panel(c,[-4,0,1,-s*h,5,-s*(h-3),2,0],'#7b382b','#3a2421',1);
        pose(c,0,0,0,1-close);
        thread(c,-3,0,0,-s*h*.52,1,-s*(h-1),'#ffaf51',1.8);
        c.restore();
      }
      c.restore();
    }
    c.restore();
    vapour(c,t-.08,-4,-6,13,24,'#b2a494');
    dust(c,t-.32,-6,0,-1,'#f8a759');
  },

  foldedPrayer(c,t,facing) {
    const fold=ramp(t,.07,.59);
    pose(c,0,8*fold,facing-pi/2);
    for(const s of sides) {
      thread(c,4*s,6,(16-10*fold)*s,17,(12+10*fold)*s,30-15*fold,'#abc974',1.5);
      pose(c,6*s,-7,s*(-.61+.97*fold)); c.scale(s,1);
      panel(c,[0,-4,7,5,9,16,6,15,5,19,3,13,0,2],'#5f913e');
      pose(c,6,15,2.8+1.38*fold);
      frond(c,20,5,5,'#a6c969','#f8f4bd');
      for(let j=1;j<4;j++)panel(c,[j*4,5,j*4-2,9,j*4-3,4],bone,dusk,.7);
      c.restore();c.restore();c.restore();
    }
    c.restore();
  },
  hornfall(c,t,facing) {
    // The horns belong to the portrait. Follow the two tips as the skull rocks.
    pose(c,0,10,facing);
    for(const s of sides){
      const impact=s<0? .22:.4;
      // A low furrow fans away perpendicular to the hit, leaving two gouges.
      pose(c,30,12*s,s*1.24);
      const sweep=ramp(t,impact,impact+.39);
      pose(c,0,0,0,sin(pi*sweep));
      thread(c,0,0,9*sweep,2,21*sweep,6,'#79492e',5);
      thread(c,1,-1,9*sweep,-1,19*sweep,4,'#e5b678',1.6);
      c.restore();
      dust(c,t-impact,0,0,1,'#fad797');
      for(let j=0;j<6;j++){
        const q=ramp(t-impact,j*.023,.32+j*.029);
        pose(c,(14+j*2)*q,(j-3)*q*5,4*q+j,sin(pi*q));
        oval(c,0,0,4.6,2.8,j%2?'#a56b42':'#d19a64');
        oval(c,1,-2,2.6,1.2,'#ebc38a');c.restore();
      }
      c.restore();
      pose(c,29,13*s,s*.48,ramp(t,impact,impact+.12)*(1-ramp(t,.55,.85)));
      oval(c,0,0,9,2.8,'#39281c');
      thread(c,-7,1,0,4,7,1,'#b98758',1.2); c.restore();
    }
    c.restore();
  },
  lastRime(c,t,facing) {
    // Keep the actual tusks and breathe out between them, never grow new armor.
    pose(c,0,7*ramp(t,0,.58),facing);
    for(const s of sides){
      const exhale=ramp(t,.06,.63);
      pose(c,15,0,0,sin(pi*exhale));c.scale(1,s);
      thread(c,0,0,18*exhale,1,22*exhale,15*exhale,'#d8f4ff',1.5);
      c.restore();
      for(let j=0;j<9;j++){
        const q=ramp(t,.032*j,.57+j*.053), a=(.9+j*.083)*q;
        pose(c,14+sin(a*2)*12+q*6,s*(2+q*q*(16+j*2)),s*(a+.3*sin(j*7)),sin(pi*q));
        pose(c,0,0,0,.23);
        oval(c,0,0,5+q*7,2+q*5,'#b2e3f7');c.restore();
        if(j%2){
          const len=1.1+q*2;
          for(let k=0;k<3;k++){
            c.rotate(pi/3);
            thread(c,-len,0,0,0,len,0,'#e1faff',.86);
          }
        }
        c.restore();
      }
    }
    c.restore();
  },
  vacantCowl(c,t) {
    // The courser can outlive the rider and still occupies the saddle point.
    const peel=ramp(t,.03,.43),q=ramp(t,.38,.81);
    const x=-33*peel,y=-9*peel+22*q;
    for(let j=0;j<5;j++) {
      const u=ramp(t,.045*j,.62+.08*j);
      pose(c,0,0,0,1-ramp(u,.67,1));
      const h=6-j*4,drift=h+sin(9*u+j)*11;
      thread(c,4,h,-10-u*8,drift,x-6-u*12,y+h-7*u,'#396764',4);
      thread(c,4,h,-10-u*8,drift,x-6-u*12,y+h-7*u,'#a4e9be',1.25);
      c.restore();
    }
    pose(c,x,y,.2*peel-q*.63);c.scale(1,1-.7*q);
    panel(c,[-15,10,-10,-8,0,-18,11,-9,15,9,3,15],'#344852','#152330',2);
    oval(c,0,0,8,11,'#121821');
    thread(c,-9,3,0,-20,9,3,'#85ccb0',1.9);
    for(const s of sides)oval(c,4*s,-1,2.2,1.3*(1-q),'#caffc4',-s*.31);
    c.restore();
  },
  tidalRecoil(c,t) {
    const close=ramp(t,.18,.67);
    for(let j=0;j<3;j++){
      const q=ramp(t,j*.074,.61+.08*j);
      const r=30-25*q;
      pose(c,0,6,0,sin(pi*q));
      for(const s of sides){
        pose(c,0,0);c.scale(s,1);
        arc(c,0,0,r,r*.62,-1.24,1.4,'#378f91',3.6);
        arc(c,0,0,r,r*.62,-.9,1.22,'#b3efe5',1.3);
        c.restore();
      }
      c.restore();
    }
    for(let j=-4;j<=4;j++){
      pose(c,0,12,(j*.39)*(1-close*.75)-pi/2);
      frond(c,25-7*close,6,j*.72,j%2?'#6da59a':'#bcb99a','#f8efcd');
      c.restore();
    }
    oval(c,0,11,5,3.6,'#f4d5a5');
  },
  finalRap(c,t) {
    for(const s of sides) {
      const start=s<0?0:.24,fall=ramp(t,start+.16,start+.31);
      const lift=ramp(t,start,start+.16)-fall;
      pose(c,s*(13+6*fall),-5-11*lift+17*fall,s*(.4-.55*lift+.66*fall));
      const k=s<0? .78:1.14;c.scale(s*k,k);
      oval(c,0,0,9,9,'#622e22');oval(c,0,-1,8,7,'#c25c2e');
      panel(c,[-7,0,-11,-8,-7,-18,0,-22,-4,-12,0,-4],'#ed9046');
      pose(c,3,-4,.53*lift);
      panel(c,[-1,0,2,-5,3,-13,0,-18,7,-13,7,-5,5,3],'#e57739');c.restore();
      thread(c,-5,-4,-1,-8,4,-4,'#ffcc8e',1.7);c.restore();
      dust(c,t-start-.26,14*s,12,s,'#e7b17f');
    }
  },
  slackDrive(c,t) {
    const stop=ramp(t,0,.8);
    for(const s of sides)for(let j=0;j<6;j++){
      const q=ramp(t,.049*j,.42+.048*j);
      pose(c,s*(3+j*4.5+q*5),-10+q*(21+4*sin(j*2)),s*q*(3+j));
      arc(c,0,0,3.4,j%2?1.3:2.2,0,tau,dusk,3.7);
      arc(c,0,0,3.4,j%2?1.3:2.2,0,tau,'#b4b4ab',1.9); c.restore();
    }
    pose(c,-7*stop,9*stop,5*(1-(1-Math.min(1,t/.76))**3));
    for(let j=0;j<9;j++){
      c.rotate(tau/9);panel(c,[8,-2,13,-2,13,2,8,2],brass);
    }
    arc(c,0,0,8,8,0,tau,'#673e29',6);
    arc(c,0,0,8,8,0,tau,'#da9955',3.5);
    for(let j=0;j<3;j++){c.rotate(tau/3);thread(c,0,0,4,0,8,0,'#eed299',2.6);}
    oval(c,0,0,3,3,'#47505a'); c.restore();
  },
  lostPinions(c,t) {
    const bank=ramp(t,.03,.58);
    for(const s of sides)for(let j=0;j<5;j++){
      const q=ramp(t,.05*j,.64+.078*j),a=j*1.6+s;
      const x=s*(7+q*(14+7*sin(6*q+a))),y=bank*10+(j-2)*4+q*16-24*sin(q*pi);
      pose(c,x,y,(s<0?pi:0)+s*(j*.29-.86+q*(2+j)));
      frond(c,18-1.6*j,5,3,j%2?'#639ab6':'#98cce3','#f4ffff');
      thread(c,9,0,9,2,7,4,'#345b7a',1.7);
      c.restore();
    }
  },

  spentCrop(c,t) {
    const drain=ramp(t,.08,.72);
    for(let j=-2;j<=2;j++){
      const x=j*6,y=13+Math.abs(j)*2;
      const q=ramp(t,.044*(2+j),.53+.08*(2+j)),split=ramp(q,.52,.87);
      thread(c,x*.7,1+split*y,x*.87,8,x,y*q,'#ffc34c',2.4*(1-split)+.1);
      oval(c,x,y*q,2.4+q,3,'#ffbc37');
      oval(c,x,y,7*q,2.1*q,'#da8924');
      oval(c,x-1,y*q-1,1,1.2,pale);
    }
    pose(c,0,-5+6*drain);c.scale(1-.55*drain,1-.58*drain);
    oval(c,0,0,18,12,'#7b4523');
    for(let j=-2;j<=2;j++){
      const h=11-j*j*1.55;
      oval(c,j*6,0,4.8,h,'#c37013');
      oval(c,j*6,2*drain,4.1,h*(1-.63*drain),'#ffb62f');
      oval(c,j*6,-h*.5,2,1.4,'#fff09b');
    }
    c.restore();
  },
  shellVapour(c,t) {
    const sag=ramp(t,0,.58);
    pose(c,0,8*sag);c.scale(1,1-.53*sag);
    panel(c,[-18,2,-12,-9,0,-13,12,-9,18,2,12,9,-12,9],'#824331');
    for(let j=-1;j<=1;j++){
      oval(c,j*10,-4,4.3,5,'#4f2926');
      pose(c,j*10,-4,0,1-ramp(t,.04*(j+1),.51+.1*j));
      oval(c,0,0,3.2,4,ember);
      thread(c,0,1,4,3,1,10,'#ffb352',1.7); c.restore();
    }
    c.restore();
    for(let j=-1;j<=1;j++)vapour(c,t-.072*(j+1),j*10,-5,6,27+(j===0?10:0),'#c2e3dd');
  },
  tawnyBlink(c,t) {
    const droop=ramp(t,.16,.61);
    pose(c,0,7*droop,.24*droop);
    for(const s of sides) {
      pose(c,0,0);c.scale(s,1);
      panel(c,[2,2,3,-9,12,-14,17,-11,15,-3,19,4,10,12,3,10],'#bc7b37');
      for(let i=0;i<5;i++)oval(c,11+4*cos(i*3),-10+i*4,1.6,1.2,'#4d2f24');
      const lid=ramp(t,s<0? .13:.19,s<0? .48:.53);
      pose(c,7,-3,-.21);c.scale(1,1-.88*lid);
      oval(c,0,0,6,5,dusk);oval(c,0,0,4.7,3.8,'#ffcc50');oval(c,-1,0,1.2,4,dusk);
      oval(c,-2,-1,1,1.1,pale);c.restore();
      thread(c,2,-4,8,-1-9*(1-lid),13,-5,dusk,1.8);
      oval(c,4,6,5.6,4.6,'#e1be83');
      for(let j=0;j<3;j++)thread(c,5,6,16,j*4-1,25-j*2,j*6-1+droop*9,bone,1);
      c.restore();
    }
    panel(c,[-3,2,3,2,0,5],'#492d2c');c.restore();
  },
  middenCrown(c,t) {
    const sag=ramp(t,.06,.69);
    for(let i=-5;i<=5;i++){
      const a=i*.43-pi/2;
      pose(c,cos(a)*8,sin(a)*9+9*sag,a+sag*i*.29);
      frond(c,16-4*sag,7,3*sin(i),i%2?'#92512d':'#b76e38','#ecc38b');c.restore();
    }
    oval(c,0,4+6*sag,9,12-7*sag,'#4e342e');
    for(let j=0;j<5;j++){
      const s=j%2?1:-1,q=ramp(t,.06*j,.65+.07*j);
      const hop=12*(1-q)*Math.abs(sin(pi*q*2.5));
      pose(c,s*(6+(27-j*3)*q),-5+q*22-hop,q*s*7);
      panel(c,[-5,-1,-3,-5,2,-4,5,1,1,4,-4,3],'#7b736a');
      thread(c,-3,-2,-1,-4,2,-3,'#cfc3a5',1.3);c.restore();
    }
  },
  blindWatch(c,t,facing) {
    const shut=ramp(t,.09,.56),dim=ramp(t,.47,.81);
    pose(c,0,7*dim,facing+.32*sin(pi*shut));
    for(let j=1;j<=3;j++){
      const spread=(.17*j)*(1-shut),reach=52-27*shut;
      pose(c,0,0,0,(1-shut)*.21);
      c.beginPath(); c.moveTo(0,0);c.arc(0,0,reach,-spread,spread);
      c.closePath();c.fillStyle='#ffd867';c.fill();c.restore();
    }
    panel(c,[-15,-4,-9,-12,3,-12,11,-7,11,7,3,12,-9,12,-15,4],'#635241');
    oval(c,0,0,10,10,dusk);
    pose(c,0,0,0,1-dim);
    oval(c,0,0,9-4*shut,9,'#ffaf3d');
    oval(c,0,0,6-4*shut,7,'#fff8c6');c.restore();
    for(const s of sides){
      thread(c,0,s*13,14,s*12,12,s*2,brass,2);
      thread(c,-8,s*(9-8*shut),0,s*(11-10*shut),9,s*(9-8*shut),'#a68655',2);
    }
    c.restore();
    vapour(c,t-.47,0,0,5,17,'#b9ad99');
  },
  drainedThroat(c,t) {
    // Leave the initial guttering vent burst clear.
    const drain=ramp(t,.24,.79);
    for(let j=0;j<3;j++){
      const q=ramp(t,.15+j*.087,.74+.09*j);
      pose(c,0,5,0,sin(pi*q));
      const r=11+15*q;
      arc(c,0,0,r,r*.67,.08,pi-.08,'#4baaba',2.9);
      arc(c,0,0,r,r*.67,.32,pi-.47,'#cefdff',1.3);
      arc(c,0,0,r,r*.67,pi+.54,tau-.25,'#87cbd0',1.4);c.restore();
    }
    pose(c,0,4+5*drain,0,1-ramp(t,.59,.83));
    c.scale(1-.58*drain,1-.75*drain);
    oval(c,0,0,13,9,'#336671');oval(c,0,0,11,7,'#183c4a');
    for(let j=0;j<9;j++){
      const a=j*tau/9;
      pose(c,12*cos(a),8*sin(a),a);
      panel(c,[-5,0,1,-2,1,2],'#c6decf','#466872',.65);c.restore();
    }
    c.restore();
    for(let i=0;i<8;i++){
      const q=ramp(t,.25+.044*i,.63+i*.05);
      pose(c,(i%2?1:-1)*(8+q*(6+i)),10-16*sin(pi*q)+i%3,0,sin(pi*q));
      arc(c,0,0,1+i%3,1+i%3,0,tau,'#c2eff5',.95);c.restore();
    }
  },

  sealedGaster(c,t,facing) {
    const curl=ramp(t,.05,.67);
    pose(c,0,6*curl,facing);
    for(const s of sides){
      thread(c,12,4*s,19,17*s,30-curl*23,s*(12+curl*5),'#ce9d6c',1.6);
      for(let j=-1;j<=1;j++){
        pose(c,j*6,6*s,-s*curl*1.3);c.scale(1,s);
        panel(c,[0,-1,7*j-2,10,12*j,19-6*curl,7*j+2,9,2,1],'#9b592c');c.restore();
      }
    }
    for(let j=0;j<5;j++){
      const q=ramp(t,j*.056,.45+j*.056);
      pose(c,-20+j*7+(14-4*j)*q,0);
      const h=13-1.38*(j-2)**2;
      oval(c,0,0,7,h,'#42241f');oval(c,1,0,5.7,h-1,'#995530');
      arc(c,1,0,5,h-1,pi*.58,pi*1.48,'#edb171',1.6);
      c.restore();
    }
    c.restore();
  },
  fadingBait(c,t) {
    const wilt=ramp(t,.1,.67);
    const x=13*wilt,y=-13+23*wilt;
    thread(c,-5,10,-14,-23+14*wilt,x,y,'#65753d',3);
    for(let i=0;i<10;i++){
      const a=i*2.4,q=ramp(t,.019*i,.64+.033*i);
      const r=9+(32+8*sin(i*2))*q;
      pose(c,r*cos(a+.5*q),r*sin(a+.5*q)-12*q+sin(q*10+i)*3,a+q*8,1-ramp(q,.66,1));
      pose(c,1,0,0,.21+.1*sin(i+q*10));
      oval(c,0,0,5,5,'#dbff82');c.restore();
      for(const s of sides)oval(c,0,s*2,3,1.25,'#f0fadc',s*(.51+.3*sin(i+q*26)));
      oval(c,1.6,0,2,1.8,'#e6ff83');c.restore();
    }
    pose(c,x,y,wilt*1.4);
    oval(c,0,0,10,9,'#40513b');
    pose(c,0,0,0,1-wilt);
    oval(c,0,0,8,7,'#acde56');oval(c,0,0,5,5,'#ffffba');c.restore();
    for(const s of sides)thread(c,-8,0,0,s*11,8,0,'#a3b684',1.6);c.restore();
  },
  sootyMantle(c,t) {
    for(const s of sides) {
      const slump=ramp(t,s<0? .03:.19,s<0? .48:.65);
      pose(c,s*(11+7*slump),-3+17*slump,s*(.28+slump*.95));c.scale(s,1);
      for(let j=2;j>=0;j--){
        pose(c,2*j,4*j,0);
        panel(c,[-9,0,-6,-8,4,-9,11,-3,10,3,-6,4],j?'#50515a':'#72747b');
        thread(c,-6,1,1,3,9,0,'#d09c5d',1.6);
        oval(c,6,-3,1.3,1.3,bone);c.restore();
      }
      c.restore();
    }
    vapour(c,t,0,-3,7,34,'#8f827e');
    vapour(c,t-.08,2,-4,9,31,'#4c4344');
    for(let j=0;j<7;j++){
      const q=ramp(t,.028*j,.45+.05*j);
      oval(c,9*sin(6*q+j)*q,-1-26*q,1.2*(1-q),2*(1-q),ember);
    }
  },
  fallingSyzygy(c,t) {
    const wane=ramp(t,.08,.8);
    for(let j=0;j<9;j++) {
      const a=-pi*.93+j*.35,q=ramp(t,j*.061,.29+j*.061);
      pose(c,25*cos(a),22*sin(a)+11*q,a+q*1.4,1-q);
      c.scale(1-q*.83,1-q*.83);
      panel(c,[0,-4,1,-1,3,0,1,1,0,4,-1,1,-3,0,-1,-1],'#f5eaff','#997cdd',.7);c.restore();
    }
    pose(c,0,6*wane,-.63,1-ramp(t,.65,.87));
    c.scale(1-.56*wane,1-.56*wane);
    oval(c,0,0,16,16,'#6964aa');oval(c,0,0,14,14,'#e3e4ff');
    c.beginPath();c.arc(0,0,15,0,tau);c.clip();
    oval(c,11*(1-wane),0,15,15,'#191632');c.restore();
  },
  spentSquall(c,t) {
    for(let j=0;j<15;j++){
      const q=ramp(t,.033*j,.39+.04*j),x=-21+(j*13)%41;
      pose(c,x+q*10,28*q,0,sin(pi*q));
      thread(c,0,0,1,3,3,7,'#b8dbff',1.5);c.restore();
    }
    for(let j=0;j<3;j++){
      const s=j%2?-1:1,q=ramp(t,j*.084,.71+.084*j);
      pose(c,s*(q*27-5),-8+j*8-q*5,s*.11,1-ramp(q,.53,1));
      for(let k=-2;k<=2;k++){
        const r=7-Math.abs(k);
        oval(c,k*6,k*k,1.4*r,r,'#495773');
        oval(c,k*6-1,k*k-2,1.3*r,r*.82,j===1?'#7488a7':'#92a5c1');
      }
      const spark=sin(pi*ramp(t,.098*j,.32+.14*j));
      pose(c,0,0,0,spark);
      panel(c,[-10,4,0,-3,-1,1,12,-1,0,6,1,3],'#fff4ae','#e2e6ff',.8);
      c.restore(); c.restore();
    }
  },
};

/** Local art space is one body radius per 20 units. Use the frozen killing pose,
 * including the actual sides still attached, even on spectator clients. */
export function paintKeeperFinish(c:Brush,f:EffectVoiceFlash,t:number,form:KeeperFinish) {
  const p=f.apparitionBody;
  if(!p || !(p.radius>0))return;
  const unit=p.radius/20, drop=ramp(t,0,.52);
  pose(c,f.pos.x,f.pos.y,0,1-ramp(t,.71,1));
  c.scale(unit,unit); c.lineCap='round'; c.lineJoin='round';
  const sink=form==='drainedThroat'?ramp(t,.18,.66):drop;
  // Two contacts rock the whole head. Keep the silhouette through the second impact.
  const rock=.29*(ramp(t,.04,.22)-ramp(t,.23,.4));
  const horned=form==='hornfall'||form==='moultedRack';
  const tilt=form==='lostPinions'?-.76*drop:horned?rock:form==='unquietCrown'?-.35*drop:0;
  const beast=horned||form==='lastRime';
  pose(c,0,9*sink,tilt,1-ramp(t,beast? .43:.27,beast? .84:.72));
  c.scale(1-.23*sink,1-(beast? .43:.63)*sink);
  portrait(c,p,unit);
  c.restore();
  for(const part of p.parts??[]) {
    const x=part.dx/unit, y=part.dy/unit, sign=x<0?-1:1;
    const fall=ramp(t,sign<0? .09:.16,.65);
    pose(c,x+sign*7*fall,y+14*fall,sign*fall*1.18,1-ramp(t,.4,.79));
    portrait(c,part,unit);
    c.restore();
  }
  c.globalAlpha*=ramp(t,form==='drainedThroat'? .14:0,form==='drainedThroat'? .31:.17);
  motifs[form](c,t,p.facing);
  c.restore();
}
