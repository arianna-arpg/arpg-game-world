import {study} from './passSeven';
import {next} from './pageForty';
import {hoofPose} from './herdMotion';
import {footfall,golemStep,hoofStep,pulseAt,ramHooves,swayAt} from './livingMotion';
import type {Brush} from './portraitInk';
import {render,sketch} from './art';
import {snare} from './shellArt';
import {firelight,shedEmber} from './vigilMotion';
import {bull,horde} from './burdenArt';
function trapper(d:Brush){
  const {c,t,bone,gold,at,l,cord}=d;
  sketch(c,'gnoll_trapper',t);
  at(42+6*t,-56,.14+.13*t,()=>{
    l(bone,3,-59,-14,56,-23);
    cord('#9b5f32',7,-59,-14,-45,-14,9,15,46,-23,56,-23);
    l(gold,5,-1,8,10,9);
  });
  at(45-6*t,55,-.27-.14*t,()=>snare(d),.34);
}
function rider(d:Brush){
  render(d.c,'howdah_archer','draft',100,d.t,0);
}
function father(d:Brush){
  const {c,t,bone,glow,at,pair,p,l,hook,fleck}=d;
  horde(d,()=>{
    // Keep the retained glyph neutral. Its own action joint would otherwise
    // move the skin a second time underneath the tusks and clan paint.
    const reach=9.7*t+6*swayAt(d.phase??d.stride,.95);
    at(20+reach,0,-.05*t,()=>{
      pair(()=>{
        p('#555c5b',-39,4,-16,58,11,49,36,15);
        hook(bone,27,-13,43,15,94,79,71);
        l('#896844',6,-14,63,5,48);
      });
      at(0,0,0,()=>sketch(c,'goblin_colossus',0,'face'),1.47);
      pair(()=>{
        l('#ae3f2b',4,32,25,14,33,17,22,-1,26);
        hook(bone,8,45,27,65,31,68,12);
        fleck(glow,52,18,4.5);
      });
      p('#544535',44,0,51,-5,59,0,51,5);
    });
  });
}
study('gnoll_trapper','Upright','pack trapper','short bow and jaw snare',18,trapper);
study('siegeback_aurochs','Beast','war aurochs','two restored archers',38,d=>bull(d,rider));
study('howdah_archer','Part','cloven archer','original study',13,rider);
study('goblin_colossus','Upright','goblin hordefather','swept horns and clan paint',46,father);
const wood='#915534',steel='#9a9da4',moss='#789341';
function goblin(d:Brush,n:number){
  const {c,t,bone,glow,at,pair,oval,p,l,cord,hook,fleck}=d;
  if(n===0){
    const phase=d.phase??d.stride;
    const hitch=9*pulseAt(d.phase,1.83,8);
    const stride=d.stride;
    if(stride!==undefined){
      pair(s=>{
        const step=footfall(stride,s,0);
        const x=-52+24*step.reach,y=33-9*step.lift;
        cord('#775949',15,-17,16,x,y);
        oval('#775949',x,y,15,11,.4*step.lift);
      });
      sketch(c,'goblin_sapper',t,'torso');
    }else sketch(c,'goblin_sapper',t);
    at(-42+hitch,-28+6*swayAt(phase,1.07),.18*t+.19*swayAt(phase,1.21),()=>{
      p(wood,-34,-25,34,-26,34,26,-34,25);
      for(let j=-1;j<2;j++)l('#573725',4,-33,13*j,33,13*j);
      for(const i of [-1,1])cord(steel,6,22*i,-25,22*i,26);
      oval(wood,35,0,9,26);
      if(phase!==undefined){
        const fire=firelight(d),x=-28+7*fire.lean,y=-47-6*fire.lift;
        l(bone,4,-21,-16,-39,-31,x,y);
        hook('#fc8839',13,x,y,x-15,y-5,x-8+10*fire.curl,y-23+7*fire.lean);
        fleck(glow,x,y,6);
        d.halo('#ff8d3e',x,y,22+6*fire.lift);
        for(const offset of [0,2.1,4.2])shedEmber(d,x,y-7,offset,46,5);
      }
    });
    if(phase!==undefined)return;
    l(bone,4,-63,-44,-81,-59,-70,-73);
    hook('#fc8839',13,-70,-73,-86,-78,-75,-96+t*12);fleck(glow,-71,-77,6);
  }else if(n===1){
    const beat=d.stride??d.phase;
    if(beat!==undefined){
      // Pass the full brush to the same fifth-edition wolf underneath the rider.
      at(5,0,0,()=>next.get('dire_wolf')!.paint(d),.97);
      const glance=pulseAt(d.phase,2.2,5)-.6*pulseAt(d.phase,4.6,7);
      const rock=swayAt(d.stride,.8);
      at(-19+4*rock,0,.1*rock+.14*glance,()=>{
        at(0,0,0,()=>{oval(wood,-9,0,44,39);sketch(c,'goblin_sapper',.5*t+.4*glance)},.82);
        cord(moss,11,10,26,44,61);
        at(44,61,.13*swayAt(d.stride,1.55)-.16*glance,()=>{
          cord(wood,7,-81,0,81,0);
          for(let j=-1;j<=1;j++)hook(steel,10,45,0,71,j*17,97,j*15);
        });
      });
      return;
    }
    at(5,0,0,()=>render(c,'dire_wolf','fifth',97,t,0));
    at(-19,0,.08*t,()=>{oval(wood,-9,0,44,39);sketch(c,'goblin_sapper',t)},.82);
    cord(wood,7,-56,61,87+9*t,61);
    for(let j=-1;j<=1;j++)hook(steel,10,70+9*t,61,96,61+j*17,122+t*13,61+j*15);
    cord(moss,11,-9,26,25,61);
  }else{
    sketch(c,'hobgoblin_taskmaster',t);
    at(16,0,0,()=>sketch(c,'goblin_sapper',t,'face'),1.27);
    pair(()=>{
      hook(bone,10,53,16,64,34,69,7);
      l('#902f21',6,35,24,11,16,17,27);
    });
    at(32,51,.23*t,()=>{
      cord(wood,9,-14,0,31,0);
      l('#c78752',5,31,0,102,3,116,62,76,77,14,50+t*22);
    });
  }
}
function warden(d:Brush){
  const {c,t,bone,pair,oval,hook,at,cord}=d;
  const beat=d.phase??d.stride,brace=pulseAt(d.phase,2.22,5);
  const id='troll_bridgewarden';
  if(beat===undefined)render(c,id,'sixth',100,t,0);
  else{
    for(const s of [-1,1]){
      const leg=d.stride===undefined?undefined:golemStep(d.stride,s);
      const x=-46+26*(leg?.reach??0),y=54-12*(leg?.lift??0);
      cord('#586c4f',28,-8,s*21,x,s*y);
      oval('#71815f',x,s*y,28,16,s*.22*(leg?.lift??0));
      // The log wall leads. Pivot the whole grip about the shoulder.
      const guard=s<0;
      const push=guard?12*brace:-9*brace;
      const swing=(leg?.swing??0)*(guard?7:18);
      const turn=guard?.15*brace+.05*t:.28*brace+.19*swayAt(beat,1.44);
      at(-11+push+swing,s*43,turn,()=>at(11,-s*43,0,()=>sketch(c,id,0,guard?'guard':'maul')));
    }
    sketch(c,id,0,'body');
  }
  for(const j of [-1,0,1]){
    hook('#4d623e',18,-17,28*j,-52,34*j,-91,47*j+7*t);
    oval(moss,-39,28*j,15,11);
  }
  at(5*brace,0,-.21*brace+.1*swayAt(beat,.56),()=>{
    if(beat!==undefined)sketch(c,id,0,'face');
    pair(()=>hook(bone,8,45,17,70,24,77,6));
  });
}
function pack(d:Brush,n:number){
  const {c,t,dark,bone,gold,glow,at,pair,e,oval,p,l,cord,hook,fleck,gem}=d;
  const id=['gnoll_bonepicker','gnoll_pyrekeeper','gnoll_matron','gnoll_skinner'][n];
  sketch(c,id,t);
  if(n===0){
    for(let j=-1;j<=1;j++)at(-38,-27,.34*j+.1*t,()=>{
      cord(bone,7,-33,0,31,0);pair(()=>oval(bone,-33,4,7));
    });
    at(46,49,-.12*t,()=>{
      oval(bone,0,0,18,21);pair(()=>e(dark,4,8,6));p(bone,12,-10,28,-9,23,9,13,10);
    });
  }else if(n===1){
    at(35,49,.2*t,()=>{
      cord(wood,8,-97,0,46,0);
      for(let j=-1;j<=1;j++)hook('#fc662e',17,31,j*10,55,20*j+t*21,87+17*j,25*j);
      fleck(glow,46,0,14);l(gold,7,24,-13,26,13);
    });
  }else if(n===2){
    cord(wood,7,-27,-18,-85,-77);
    p('#ae5529',-56,-46,-123,-41+t*18,-109,-60,-130,-83,-82,-76);
    p(bone,-101,-67,-72,-61,-84,-53);
    at(35,58,-.18*t,()=>{cord(wood,8,-93,0,58,0);oval(bone,62,0,16);gem('#8ed6a4',67,0,10)});
    for(let j=-1;j<=1;j++)hook(bone,9,-25,j*16,-46,14*j,-56,j*24);
  }else{
    pair(s=>{
      at(40+s*12*t,46,.21*s*t,()=>{
        cord(wood,7,-17,1,12,1);
        hook(steel,15,11,0,48,8,71,-13);
      });
      l('#893931',4,28,19,15,13);
    });
  }
}
function ram(d:Brush){
  const {c,t,bone,at,pair,ring,p,l,fleck}=d;
  const phase=d.phase??d.stride;
  ramHooves(d);
  // Keep the inherited face, the horn ridges and the collar in one frame.
  const toss=pulseAt(d.phase,1.45,7)-.58*pulseAt(d.phase,2.34,9);
  at(6*toss,0,.17*toss+.07*swayAt(d.stride,.95),()=>{
    render(c,'wool_sheep','sixth',92,phase===undefined?t:0,0);
    pair(()=>{
      ring('#7d5e43',23,26,52,32,33,.1,-1.1,4.6);
      ring(bone,14,26,52,32,33,.1,-1.1,4.6);
      for(let j=0;j<5;j++)at(26,52,j*.73,()=>l('#a8875c',4,23,0,39,0));
    });
    at(8,19,.18*t,()=>{
      l(wood,8,0,-52,-12,21,7,21);
      if(phase===undefined){
        p(steel,12,7,12,31,-18,36,-18,0);
        l(bone,4,-13,4,-13,34);
        fleck(steel,-23,17,6);
        return;
      }
      const swing=.63*swayAt(d.stride,.74)+.56*swayAt(d.phase,1.27)*pulseAt(d.phase,2.44,2);
      at(7,17,swing,()=>{
        p(steel,5,-10,5,14,-25,19,-25,-17);
        l(bone,4,-20,-13,-20,17);
        fleck(steel,-30,8*swayAt(phase,1.95),6);
      });
    });
  });
}
function sow(d:Brush,little:boolean){
  const {t,dark,bone,pair,e,oval,ring,hook,fleck,at,phase,stride}=d;
  const hide=little?'#d3977b':'#a36d5c',beat=stride??phase;
  const sniff=pulseAt(phase,1.4,12)+.7*pulseAt(phase,2.4,11);
  const turn=little?.2*swayAt(phase,1.6):.24*pulseAt(phase,4,4)-.12*sniff;
  pair(s=>{
    for(const x of [-42,37]){
      const {reach,lift}=hoofPose(d,s,Math.sign(x),little?19:23,13*t*s);
      const y=beat===undefined?39:(little?45:53)-11*lift;
      if(beat!==undefined)d.cord(hide,17,x,18,x+reach,y);
      oval('#754739',x+reach,y,20,12,.4*lift);
    }
  });
  ring(hide,7,-89,2+t*10,12,15,.8*swayAt(beat,1.2),0,5.6);
  oval(hide,-13,0,76,little?43:53);
  if(!little)for(const [x,y,r] of [[-41,-24,19],[-59,-14,15],[0,29,11],[12,19,9]])e('#785646',x,y,r);
  if(!little&&beat!==undefined)pair(s=>hook('#764838',17,-5,42,-40,78+6*swayAt(beat,s),-67,45));
  at(sniff*(little?10:7)+4*swayAt(stride,1),0,turn+.07*swayAt(stride,.6),()=>{
    oval(hide,43,0,42,37);
    pair(s=>{
      const flop=10*swayAt(stride,.7*s)+9*pulseAt(phase,3+s*.28,15);
      hook('#c78e75',26,35,23,21,54,(little?13:3)+flop,(little?56:41)+6*s*t);
      fleck(dark,60,19,6);
      if(!little){
        hook(bone,13,66,19,95,50,108,17);
        if(beat===undefined)hook('#764838',17,-5,42,-40,78,-67,45);
      }
    });
    oval('#e5a38a',83,0,17,21);pair(()=>e('#704035',87,9,4+sniff));
  });
}
function rooster(d:Brush){
  const {c,t,bone,gold,pair,oval,cord,hook}=d;
  const crow=pulseAt(d.phase,2,6),beat=d.stride??d.phase;
  pair(s=>{
    for(let j=0;j<3;j++){
      const curl=swayAt(beat,1+.4*j);
      hook(j%2?'#466763':'#27414b',24,-14,12,-137,105+35*crow,-155+j*19+19*curl,t*22+j*(30+13*crow)+14*s*curl);
    }
    const step=d.stride===undefined?undefined:footfall(d.stride,s,0);
    const reach=step?28*step.reach:d.phase===undefined?s*t*16:0;
    const x=29+reach,y=54-15*(step?.lift??0);
    cord(gold,7,12,18,x,y);
    for(let j=0;j<3;j++)hook(bone,6,x,y,beat===undefined?51:x+22,y+17-j*10,x+38+(beat===undefined?s*t:0),y+15-j*11);
  });
  // Carry the crest and hackles with the borrowed hen body.
  d.at(13*crow+7*swayAt(d.stride===undefined?undefined:2*d.stride),0,.11*swayAt(d.phase,.84),()=>{
    render(c,'dooryard_hen','sixth',84,t,0);
    pair(()=>hook('#8e301a',19,37,17,21,38,0,32));
    for(let j=0;j<4;j++)oval('#c64125',19+11*j,0,9,11+j);
  });
}
function yoke(d:Brush){
  const {c,t,gold,at,pair,ring,cord,fleck,phase,stride,oval}=d;
  const beat=stride??phase;
  // The beam can yaw, but both collars must stay on it. Pivot the oxen
  // about their respective fastening points and stagger the two gaits.
  at(0,0,.046*swayAt(stride,.64)+.021*swayAt(phase,1),()=>{
    pair(s=>{
      if(beat===undefined){
        at(8*s*t,62,0,()=>render(c,'plow_ox','sixth',105,s*t,0));
        return;
      }
      const offset=s===1?0:2.45;
      const lean=.095*swayAt(stride,offset)+.045*swayAt(phase,offset);
      at(16,62,lean,()=>at(-16,0,0,()=>{
        pair(side=>{
          for(const x of [-64,38]){
            const step=stride===undefined?{reach:0,lift:0}:hoofStep(stride-offset,side*s,x>0);
            const u=x+28*step.reach,v=(side>0?75:54)-12*step.lift;
            cord('#855639',19,x,34,u,v);
            oval('#483632',u,v,16,11,.37*step.lift);
          }
        });
        render(c,'plow_ox','sixth',105,0,0);
      }));
    });
    cord(wood,17,16,-123,16,123);
    pair(()=>{for(let j=0;j<2;j++)cord('#483632',7,5,33+j*61,26,34+j*61);fleck(gold,16,112,7)});
    cord(wood,12,15,0,-95,0);ring(steel,6,-107,0,12);
  });
}
study('goblin_sapper','Upright','sapper','lashed keg and lit fuse',16,d=>goblin(d,0));
study('goblin_wolfrider','Beast','mounted skirmisher','warg and trident',25,d=>goblin(d,1));
study('hobgoblin_taskmaster','Upright','taskmaster','painted cheek and lash',23,d=>goblin(d,2));
study('troll_bridgewarden','Upright','toll troll','moss mantle and timber guard',36,warden);
study('gnoll_bonepicker','Upright','bonepicker','scavenged skull and long bones',16,d=>pack(d,0));
study('gnoll_pyrekeeper','Upright','pyrekeeper','ridge torch',19,d=>pack(d,1));
study('gnoll_matron','Upright','den mother','pack banner and healing stone',23,d=>pack(d,2));
study('gnoll_skinner','Upright','skinner','twin curved knives',16,d=>pack(d,3));
study('bell_ram','Beast','bell ram','flock fleece and iron bell',22,ram);
study('muck_sow','Beast','wallow sow','mud patches and tusks',26,d=>sow(d,false));
study('muck_farrow','Beast','muck farrow','soft ears and curled tail',10,d=>sow(d,true));
study('pen_harrower','Winged','spur rooster','dark sickle tail and red comb',18,rooster);
study('the_long_yoke','Beast','draft pair','double team under a single beam',46,yoke);
