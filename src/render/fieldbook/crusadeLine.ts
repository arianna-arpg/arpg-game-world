import {study} from './passEighteen';
import {footfall,gripPoint,pulseAt,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';

const blue='#384763',ivory='#f7edcf',red='#b53f34',steel='#acbcc9',wood='#865335';
// A single pace for the line and its officers, with the heel tucked on recovery.
export function crusadeBoot(d:Brush,s:number,color:string,x:number,y:number,angle:number){
  if(d.stride===undefined)return d.oval(color,x,y,25,14,angle);
  const {reach,lift}=footfall(d.stride,s,0);
  d.oval(color,-45+34*reach,42-10*lift,25,14,angle-.3*lift);
}
export function sunburst(d:Brush,x:number,y:number,k=1){
  const {gold,glow,at,oval,hook,fleck}=d;
  at(x,y,0,()=>{
    for(let i=0;i<8;i++)at(0,0,i*Math.PI/4,()=>hook(i%2?gold:'#d59641',6,6,0,15,0,i%2?16:23,0));
    oval(gold,0,0,10);fleck(glow,0,0,7);
  },k);
}
function march(d:Brush,kind:number){
  const {t,dark,bone,gold,at,pair,layer,e,oval,ring,p,b,l,cord,hook,gem}=d;
  const zeal=kind===1,bow=kind===2;
  const check=bow?pulseAt(d.phase,2.78,5):0;
  const active=bow&&(d.phase!==undefined||d.stride!==undefined);
  const brace=69+5*t+18*check+4*swayAt(d.stride,1.56);
  const tilt=.13*swayAt(d.phase,2.7)+.07*swayAt(d.stride,.7);
  const tip=-8-7*check,span=73-5*check;
  pair(s=>{
    if(active)crusadeBoot(d,s,'#6e4c3d',-55+s*t*13,25,.2);
    else oval('#6e4c3d',-55+s*t*13,25,25,14,.2);
    if(zeal)hook(ivory,24,7,32,-37,59,-103,47+s*t*17);
  });
  oval(blue,-13,0,55,44);
  p(ivory,9,27,-61,34,-83,21,-75,0,-83,-21,-61,-34,9,-27);
  pair(s=>{
    const grip=gripPoint(brace,0,tilt,tip+9,s*(span-9));
    const x=active?grip.x:bow?68+5*t:43+s*11*t,y=active?s*grip.y:64;
    l(gold,3,-76,20,-62,28,-21,23);
    cord(zeal?'#a3684a':steel,18,-7,36,14,62,x,y);
    oval(blue,x,y,16,15);
    oval(zeal?red:steel,-5,45,26,20,.37);
    ring(zeal?gold:ivory,5,-5,45,22,17,.37,.31,3.53);
  });
  sunburst(d,-44,0,.96);
  if(bow){
    at(brace,0,tilt,()=>{
      cord(wood,12,active?-33:-13,0,42,0);
      cord('#a96e45',9,tip,-span,36,-41,42,0,36,41,tip,span);
      const nock=-20-18*check;
      if(active){
        // A taut string has a sharp corner at the bolt. The brush's usual
        // smoothed stroke would round it away from the nock.
        l(bone,3,tip,-span,nock,0);l(bone,3,nock,0,tip,span);
      }else l(bone,3,-8,-73,-20,0,-8,73);
      // Leave the head beyond the limbs even at full draw.
      const head=nock+(active?94:74);
      l(steel,4,nock+(active?0:2),0,head-6,0);gem(steel,head,0,12);
      pair(()=>l(gold,6,15-4*check,54-2.5*check,22-3*check,47-2*check));
    });
  }else{
    at(43+11*t,-64,.1*t,()=>{
      cord(wood,7,-15,0,53,0);
      if(zeal){
        oval(steel,52,0,17);sunburst(d,52,0,.82);
      }else{
        p(steel,5,-8,55,-7,79,0,55,7,5,8);
        p(ivory,5,-8,55,-7,79,0,5,0);l(gold,6,3,-15,3,15);
      }
    });
    layer('board',()=>at(43-t*11,69,-.12*t,()=>{
      if(zeal){
        oval(red,0,0,26,24);ring(gold,4,0,0,24,22);
      }else{
        p(gold,-42,0,-15,-26,31,-26,40,0,31,26,-15,26);
        p(blue,-35,0,-13,-21,27,-21,34,0,27,21,-13,21);
      }
      sunburst(d,3,0,zeal?.81:1.04);
    }));
  }
  layer('head',()=>at(bow?10:20,0,.07*t,()=>{
    if(zeal){
      oval('#ce8a5c',0,0,31,28);
      hook(red,29,-16,-6,-36,-25,-71,-11);
      l(ivory,9,0,-26,15,-9,10,25);
      pair(()=>{e(dark,21,11,4);l('#804428',3,14,7,17,15)});
      gem(gold,8,0,6);
    }else{
      oval(steel,0,0,32,29);
      if(bow){
        b('#b57958',7,-21,29,-19,31,0,29,19,7,21);
        pair(()=>e(dark,21,10,4));
        l(blue,6,4,-29,14,0,4,29);
      }else{
        pair(()=>{p(blue,22,3,12,27,26,19,31,5);l(ivory,2,24,7,19,18)});
        l(gold,6,-24,0,30,0);
      }
      hook(ivory,7,-26,0,-15,-19,-3,-19);
    }
  }));
}
study('crusade_footman','Iron Crusade','line infantry','sun shield and a sealed nasal helm',21,d=>march(d,0));
study('crusade_zealot','Iron Crusade','bareheaded zealot','scarlet buckler and white headband',18,d=>march(d,1));
study('crusade_arbalest','Iron Crusade','ranged crusader','open helm behind a forward bow',19,d=>march(d,2));
