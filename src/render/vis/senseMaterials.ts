import type { RimPainter } from './conditionMaterials';

type Brush=Parameters<RimPainter>[0];
const tau=Math.PI*2;
const unit=(n:number)=>Math.max(0,Math.min(1,n));
const ease=(n:number)=>unit(n)**2*(3-2*unit(n));

// Each pair shares a contour or a moving part. Keep the inside edge open
// to the playfield. The masonry, plumage and talons all grow from the rim.
function feather(b:Brush,wear:number){
  const {c,ink,color,mid,pale,tip,line,stone,breath}=b;
  stone(ink,0,20,-9,4,-8,-12,-2,-20,5,-24,10,-11,9,2);
  stone(mid,-1,16,-7,3,-6,-11,4,-22,1,-6);
  stone(color,0,15,1,-7,4,-22,8,-10,7,0);
  line(tip,1.8,-2,24,1,-5,4,-20);
  for(let i=0;i<5;i++){
    const y=10-5*i,x=(i-1)*.65;
    const loss=ease(wear*6-i);
    c.save();
    c.translate(x+loss*(3+3*breath),y+loss*(9+3*breath));
    c.rotate(loss*.73);
    stone(ink,0,2,8,-6,7,0,0,4);
    stone(i%2?pale:tip,0,0,8,-7,6,-1,0,2);
    c.restore();
    line(pale,1.4,x-1,y,-6,y-7);
  }
}

function effigy(b:Brush,solid:boolean){
  const {c,ink,mid,color,pale,tip,stone,line,reveal,stacks,sway}=b;
  // A single cutout keeps the advancing strata inside the face. At the
  // last stack even the hair locks and the eye becomes a cut in stone.
  const top=solid?-30:16-43*stacks;
  stone(ink,0,19,11,9,10,4,5,-4,4,-15,9,-22,21,-23,27,-18,27,-9,
    32,-2,28,0,28,7,19,8,20,11,30,16,32,23,0,23);
  c.save();c.beginPath();
  c.moveTo(1,20);
  for(const [x,y] of [[13,10],[12,2],[7,-6],[6,-15],[12,-21],[20,-21],[25,-17],
    [25,-9],[30,-3],[26,-2],[26,5],[17,5],[18,12],[29,17],[29,20]])c.lineTo(x,y);
  c.closePath();c.clip();
  c.fillStyle=mid;c.fillRect(0,-26,32,50);
  stone(color,12,-12,28,-20,32,7,17,4,12,-4);
  stone(pale,17,-12,27,-14,28,-8,21,-10);
  line(ink,2,18,-7,24,-8);line(tip,1.6,20,-6,23,-6);
  c.fillStyle=color;c.fillRect(0,top,32,52);
  for(let j=0;j<5;j++){
    const y=top+j*11;
    stone(mid,0,y,12,y,20,y+5,11,y+11,0,y+11);
    line(pale,1.6,0,y+1,13,y+1,20,y+5,32,y+4);
    line(ink,1.5,1,y+9,10,y+9,12,y+4);
  }
  if(solid){
    stone(pale,11,-20,26,-21,26,-12,17,-10);
    stone(mid,13,-2,19,-6,25,-6,22,1,27,4,14,3);
    line(ink,2.4,17,-7,24,-9);line(ink,1.4,22,1,27,1);
    line(ink,1.7,18,-22,15,-15,20,-11,13,-4,15,1);
    line(tip,1.3,20,-22,17,-15,22,-11);
  }else{
    line(tip,2,3,top,16,top-2,26,top,30,top-1);
  }
  c.restore();
  // Fluted collar and stepped plinth.
  stone(ink,0,13,10,8,24,16,30,21,0,21);
  for(let j=0;j<3;j++)line(color,2,3+j*5,18,8+j*4,12+j*2);
  line(ink,7,1,23,29,23);line(color,3,0,22,29,22);line(tip,1,0,20,27,20);
  if(!solid)for(let j=0;j<3;j++){
    const y=top+3*j+sway*(j+1);
    stone(pale,3,y,6,y-5,9,y+1,6,y+4);
  }
  else line(tip,1.6,5,-16,10,-22,10+11*reveal,-22);
}

function grip(b:Brush,k:number){
  const {c,line,stone,color,mid,ink,tip}=b;
  for(const side of [-1,1]){
    c.save();c.scale(1,side);c.translate(0,8*(1-k));
    for(let i=0;i<2;i++){
      c.save();c.translate(-5*i,6*i);c.rotate(-.09*i);
      line(ink,6,-1,22,9,15,19,15,25,11);
      line(i?mid:color,3.4,-1,22,9,15,19,15,25,11);
      stone(ink,21,15,31,4,29,13,22,18);
      stone(tip,21,15,30,6,27,13);
      line(tip,1,2,18,8,14,15,14);
      c.restore();
    }
    c.restore();
  }
}

function eye(b:Brush,x:number,y:number,iris:number){
  const {ink,mid,color,tip,line,stone,bead,c}=b;
  c.save();c.translate(x,y);
  stone(ink,-16,0,-8,-9,2,-11,10,-8,17,0,8,9,-3,10,-11,6);
  stone(tip,-13,0,-5,-7,4,-7,14,0,4,6,-4,6);
  line(color,1.3,-13,-3,-6,-9,3,-10,12,-6);
  bead(iris,0,6.8,mid);bead(iris,0,5.1,color);
  bead(iris,0,3.3,ink,1.6);bead(iris+2,-3,1.45,tip);
  c.restore();
}

export const senseMaterials={
  snowBranch({c,stacks,ink,color,tip,mid,line,stone,bead,sway,reveal}){
    const r=12+6*stacks;
    c.translate(14,0);c.rotate(.055*sway+.32*(1-reveal));
    c.scale(.92,1.25);
    for(let i=0;i<6;i++){
      c.rotate(tau/6);
      line(ink,5,0,0,0,-r);
      line(color,3.2,0,0,0,-r);
      line(tip,1.2,0,0,0,-r);
      for(const side of [-1,1]){
        const d=1.6+4*ease(stacks*2.2);
        line(mid,3,0,-r+7,d*side,-r+7-d);
        line(tip,1.5,0,-r+7,d*side,-r+7-d);
        const h=4*ease((stacks-.45)*2.8);
        if(h>.1)line(color,2,0,-r+3,h*side,-r+3-h);
      }
    }
    stone(mid,0,-7,6,-3,6,4,0,7,-6,4,-6,-3);
    bead(0,0,4,color);bead(0,0,2,tip);
  },
  icePrison({c,ink,mid,color,pale,tip,line,bead,stone,breath,reveal}){
    c.translate(0,4*(1-reveal));
    stone(ink,0,-15,17,-30,32,-12,30,15,17,29,0,18);
    stone(mid,2,-13,17,-27,30,-11,28,14,17,26,2,16);
    stone(color,6,-11,18,-20,26,-10,23,12,16,19,7,11);
    bead(16,-7,4.6,ink,1.15);
    stone(ink,7,7,9,-1,16,-4,23,-1,25,5,20,3,19,14,13,14,12,3);
    stone(pale,1,-13,17,-27,7,-6,4,5);stone(tip,17,-27,29,-12,17,-18);
    stone(color,23,4,29,-11,28,13,16,26);
    stone(pale,1,4,11,12,16,26,2,16);
    line(tip,1.5,29,-10,23,9,15,24);line(tip,1.4,2,-12,6,11,17,17);
    const y=18-30*breath;
    stone(tip,23,y-6,24,y-1,28,y,24,y+1,23,y+5,22,y+1,18,y,22,y-1);
  },
  moult(b){
    const {c,stacks,sway,reveal}=b;
    c.translate(13,4*sway+6*(1-reveal));c.rotate(.21+.19*stacks+.1*sway);
    feather(b,stacks);
  },
  drooping(b){
    const {c,ink,mid,pale,tip,stone,bead,line,breath,reveal,sway}=b;
    c.save();c.translate(7,3*sway);c.scale(.68,.91);c.rotate(-.25);feather(b,.72);c.restore();
    c.translate(16,-4+6*breath+7*(reveal-1));c.rotate(.45+.26*breath);
    bead(0,0,10,ink,1.27);bead(1,0,8.3,pale,1.24);
    stone(ink,-8,0,-9,-9,0,-13,9,-9,11,-4,3,-6,-1,-1,-5,1,-6,8);
    line(mid,2,-7,-7,0,-11,7,-8);line(tip,1.2,-5,-8,1,-10,5,-9);
    line(ink,2,0,1,3,3,7,1);line(mid,1.4,2,7,5,7);
    line(tip,1.5,4,-16,9,-14,13,-10);
  },
  calcify(b){effigy(b,false)},
  marble(b){effigy(b,true)},
  talons(b){
    const {stacks,sway,angle}=b;
    eye(b,15,0,3*Math.tanh(4*sway));
    grip(b,.08+.96*stacks+.04*Math.sin(2*angle));
  },
  wail(b){
    const {c,stone,ink,mid,pale,tip,bead,line,reveal,breath}=b;
    c.save();c.translate(15,0);c.scale(1,.92+.12*breath);
    stone(ink,-11,-11,-8,-19,1,-22,11,-16,13,-4,7,18,0,23,-8,16,-12,0);
    stone(pale,-9,-10,-6,-17,1,-19,9,-15,10,-5,6,15,0,20,-6,14,-10,-1);
    stone(mid,-8,-11,-2,-7,0,-2,-3,3,-6,9);
    for(const side of [-1,1]){
      bead(5*side,-6,3.2,ink,1.48);
      line(tip,1.6,3*side,-13,7*side,-11);
    }
    bead(0,8,3.3+1.6*breath,ink,(1.1+.9*reveal));
    c.restore();grip(b,.65+.17*breath);
  },
  blindfold(b){
    const {c,ink,mid,pale,color,tip,line,stone,bead,breath,reveal}=b;
    // Follow the closed lid on the status icon. Leave the lashes in
    // silhouette against a silver arc, clear of the moving lower tear.
    c.translate(15,0);
    const open=1-ease(reveal);
    if(open>0){
      c.save();c.translate(0,2*reveal);c.scale(1,open);eye(b,0,0,0);c.restore();
    }
    const y=4-8*open;
    line(ink,5,-13,-7,-7,-12,1,-14,9,-12,15,-7);
    line(mid,2.5,-13,-7,-7,-12,1,-14,9,-12,15,-7);
    line(pale,1.4,-11,-10,-5,-13,2,-14,8,-12);
    for(const [paint,width] of [[ink,6],[tip,2.7]] as const){
      for(let i=-2;i<3;i++){
        const a=i*5,v=y-i*i*1.3;
        line(paint,width,a,v,a+i*2,v+reveal*(7-Math.abs(i)));
      }
      line(paint,width,-14,-4,-10,y-5,-5,y-1,0,y,5,y-1,10,y-5,14,-4);
    }
    const drop=16+5*breath;
    c.globalAlpha*=reveal;
    stone(color,0,drop-6,3,drop,-3,drop);bead(0,drop,3,color);
    bead(-1,drop,1.35,tip);
  },
  brassBell({c,ink,mid,color,pale,tip,line,stone,bead,reveal,angle,sway}){
    c.translate(17,-15);
    line(ink,5,-16,-9,-3,-9,0,-4);line(pale,2,-16,-10,-3,-10,0,-4);
    const swing=.225*sway+.33*(1-reveal);
    c.rotate(swing);
    bead(0,-2,5,ink);bead(0,-2,3.6,color);bead(0,-2,1.7,ink);
    stone(ink,-14,22,-10,14,-9,5,-4,0,4,0,9,5,10,14,14,22);
    stone(color,-12,20,-8,14,-7,6,-3,2,3,2,7,6,8,14,12,20);
    stone(mid,1,2,7,6,8,14,11,19,4,18);
    line(tip,2,-6,13,-5,7,-2,4);line(pale,1.6,-9,15,9,15);
    bead(0,22,14,ink,.32);bead(0,22,11,mid,.22);
    line(tip,1.7,-12,20,12,20);
    const x=7*Math.sin(angle+.64);
    line(ink,3,0,21,x,28);bead(x,28,4.5,ink);bead(x,28,3,color);bead(x-1,27,1.3,tip);
    for(const side of [-1,1]){
      const k=1+side*swing;
      line(pale,1.7,side*11,4,side*(13+2*k),9,side*13,13);
    }
  },
  turnabout({c,ink,mid,pale,tip,color,line,stone,bead,reveal,sway}){
    c.translate(15,0);
    // Opposed recurved ends, with a single red north point now facing down.
    for(let j=0;j<2;j++){
      c.rotate(Math.PI);
      for(const [paint,width] of [[ink,6],[color,3.3]] as const)
        line(paint,width,-13,4,-12,-8,-6,-15,2,-17,10,-15);
      stone(ink,5,-24,17,-12,2,-9,7,-15);
      stone(pale,6,-21,15,-13,4,-11,9,-15);
      line(tip,1,-12,-7,-6,-14,1,-16);
    }
    bead(0,0,10,ink);
    c.rotate(-Math.PI*reveal+.14*sway);
    stone('#ff8266',0,-13,5,0,-5,0);stone(tip,0,-13,0,0,-5,0);
    stone(mid,0,13,5,0,-5,0);stone(color,0,13,0,0,-5,0);
    bead(0,0,3.8,ink);bead(0,0,2,pale);
  },
} satisfies Record<string,RimPainter>;
