// Field prompts from the renderer have no floating text archive owner.
const course=require('./quay-review.cjs');
exports.entry=course.entry+`
import { makeSimWorld as counterWorld } from './sim/arena';
import { FEATURE as counterFeatures } from './meta/account';
window.counterCourse={makeSimWorld:counterWorld,FEATURE:counterFeatures};
`;
exports.buildPlugins=course.buildPlugins;
const stations=[
  ['read','Board · available postings','A loose sheet lifts from the slate.'],
  ['collect','Board · completed bounty','Coins rise out of the payment pouch.'],
  ['return','Board · failed posting','Two torn halves settle into the return tray.'],
  ['shelf','Board · unclaimed reward','The claim chest opens beneath two glints.'],
  ['oracle','Oracle storage','The violet stone floats between its carved uprights.'],
  ['salvage','Salvage bench','A mallet taps a loose brass gear.'],
].map(([mark,name,note])=>({id:'quay-invite-'+mark,mark,name,note}));

function capture({id,mark,name,note,before}){
  const {makeSimWorld,FEATURE}=window.counterCourse;
  const {ground}=window.ascentCourse,{asyncUpload,bakeBudgetMs}=ground;
  const r=__game.renderer,opt=__game.settings(),ctx=document.getElementById('game').getContext('2d'),fill=ctx.fillText;
  const saved=[r.directorFocus,r.directorCinematic,r.worldOnly,opt.noticeChannels,opt.floatKinds,r.baseZoom];
  const undo=window.familyReview.seedGlobalRandom(40115);
  const check=(ok,msg)=>{if(!ok)throw Error(id+' '+msg);};
  try{
    ground.asyncUpload=false;ground.bakeBudgetMs=5000;
    const w=makeSimWorld('warrior',40582),p=w.player;
    const key=mark==='salvage'||mark==='oracle'?mark:'bounty_board';
    w.account.features.add(FEATURE[{salvage:'SALVAGE_STATION',oracle:'ORACLE_STONE',bounty_board:'BOUNTY_BOARD'}[key]]);
    w.loadZone('crossroads');w.loadZone('lastlight');
    const a=w.stationAnchor(key);check(a,'no station');
    const get=()=>key==='bounty_board'?w.bountyBoardHint():key==='oracle'?w.oracleHint():w.salvageHint();
    if(key==='bounty_board'){
      const boardId=w.bountyBoardsHere()[0].id;
      if(mark==='collect'||mark==='return'){
        w.bountyHands.push({kind:'charge',id:'quay-deed',zoneId:'crossroads',beat:0,pay:{},boardId,failed:mark==='return'});
        if(mark==='collect')w.completedObjectives.add('crossroads');
      }else if(mark==='shelf')w.bountyRewards.push({id:'quay-prize',boardId});
    }
    const ink=new Set(),tiles=[],frames=[];
    ctx.fillText=function(text,...args){ink.add(text);return fill.call(this,text,...args);};
    opt.floatKinds=Object.fromEntries(window.popupBatch.floatKinds().map(k=>[k.id,before]));
    opt.noticeChannels=Object.fromEntries(['world','events','war','civic'].map(k=>[k,before]));
    r.directorCinematic=false;r.worldOnly=true;r.setBaseZoom(1.6);
    const cam=window.pairedCombat.camera(w,r,before,480,300,true);
    const focus={x:a.pos.x,y:a.pos.y-12};
    const draw=i=>{
      const restore=window.familyReview.seedGlobalRandom(31291+i);
      try{return cam.render(focus,338);}finally{restore();}
    };
    let caption,original,seen=0,peak=0;
    p.tier=a.tier??0;p.invulnerable=true;
    // A staged approach and withdrawal keeps the test in reach without
    // taking the actual payout. The signal uses the live eligibility read.
    const track=[];
    for(let i=0;i<50;i++){
      const x=Math.min(149,Math.max(38,149-i*5.4,(i-28)*6+38));
      p.pos={x:a.pos.x+x,y:a.pos.y+17};
      if(i<15||i>=29)w.localSeat.lastActedAt=w.localSeat.lastMovedAt=w.time;
      for(let j=0;j<3;j++)w.update(1/60);
      if(i===0)for(let j=0;j<7;j++)draw(0);
      const h=get();
      if(h){
        check(h.mark===mark,'wrong invitation '+h.mark);
        caption=h.text;
      }
      track.push(h?.mark??'');
      ink.clear();const tile=draw(i);
      if(before&&h){
        check(ink.has(caption),'missing original lettering');
        if(i===22)original=cam.still('Original prompt',caption,tile);
      }else if(!before){
        check(![...ink].some(s=>String(s).startsWith('Linger to')),'visible prompt');
        if(i%3===0||i===49){
          const paint=r.counterSigns.paint;
          let control;
          try{r.counterSigns.paint=()=>{};control=draw(i);}finally{r.counterSigns.paint=paint;}
          const bytes=t=>t.getContext('2d').getImageData(0,0,480,300).data;
          const x=bytes(tile),y=bytes(control);let d=0;
          for(let j=0;j<x.length;j+=4)if(Math.abs(x[j]-y[j])+Math.abs(x[j+1]-y[j+1])+Math.abs(x[j+2]-y[j+2])>90)d++;
          if(h&&d>130)seen++;
          if(i===49)check(d<45,'sign failed to clear '+d);peak=Math.max(peak,d);
        }
      }
      const k=[3,11,22,34,49].indexOf(i);
      if(k>=0)frames.push(cam.still(['Approach','In reach','Invitation','Withdrawal','Clear'][k],note,tile));
      tiles.push({tile});
    }
    check(track[0]===''&&track.at(-1)===''&&track[22]===mark&&(before?original:seen>=5&&peak>220),'motion '+[seen,peak,track.join('.'),w.time,r.counterSigns.time]);
    const pairing={track,focus,caption},motion=cam.pack(tiles,[{label:name,seconds:track.findIndex(Boolean)/20}]);
    if(before)return{id,paired:true,pairing,motion,original};
    return{id,paired:true,pairing,motion,name,note,frames,defaultFrame:2,previousCaption:caption};
  }finally{
    [r.directorFocus,r.directorCinematic,r.worldOnly,opt.noticeChannels,opt.floatKinds]=saved;
    r.setBaseZoom(saved[5]);Object.assign(ground,{asyncUpload,bakeBudgetMs});ctx.fillText=fill;undo();
  }
}
exports.inspectBatches=(win,dir,refresh)=>{
  const ids=process.env.POPUP_REVIEW_CASE?.split(',');
  return require('./combat-popup-batch.cjs').captureEncounters(win,dir,refresh,process.argv.includes('--counter-signs-before'),
    stations.filter(r=>!ids||ids.includes(r.id)),capture);
};
