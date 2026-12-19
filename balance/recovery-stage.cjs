// Shared with the offscreen game. Use real engine routines in a controlled
// scene with an injured recipient, a full ally and allies outside the shape.
function exercise(w,p,a,foe,key,kit){
  const pos={...a.pos},tier=a.tier;
  const inst=kit.makeSkillInstance(kit.SKILLS.mend,1,5);
  const base={pos,tier,radius:78,remain:2,tick:0,owner:p,caster:p};
  switch(key){
    case 'heartwood':w.gardenPulse(p,pos,tier,78,0,60);break;
    case 'sanctuary':w.pulseCultivarSanctuaryMend(p,inst,pos,78,60,'sapling',1,tier);break;
    case 'glass':
      foe.pos={x:pos.x+25,y:pos.y};
      w.detonateGlassCage(foe,{applierId:p.id,radius:78,color:'#baf1ff',shatterHealPct:.17,
        maxHp:1,burstMult:0,damageType:'cold'},0);break;
    case 'lattice':case 'converge':case 'detonate':
      w.executeGestaltConduct(p,p,inst,{type:'gestaltConduct',sources:[],mode:key,
        width:key==='detonate'?95:27,damageScale:0,healAlliesPct:.13},pos,1,1,undefined,tier,'#d2f7ff');break;
    case 'squall':w.squallClouds.push({...base,dmg:90});w.updateExpansionEntities(.02);break;
    case 'harvest':
      a.owner=p;w.harvestGlobes.push(base);w.updateExpansionEntities(.02);break;
    case 'dawn':w.dawnGrounds.push({...base,power:0});w.updateExpansionEntities(.02);break;
    case 'spring':w.bloomFlowers.push({...base,power:1});w.updateExpansionEntities(.02);break;
    case 'sanctus_sentinel_host':case 'war_cry':case 'battle_standard':{
      const art=kit.makeSkillInstance(kit.SKILLS[key],1,5);
      if(key!=='sanctus_sentinel_host')art.sockets[0]={def:kit.SUPPORTS.consecrated_echo,level:1};
      else for(const id of ['chill','vulnerable','weaken'])p.applyStatus(id,0,1,'test');
      p.skills[0]=art;
      w.executeSkill(p,art,pos,{noCooldown:true,noRepeat:true});break;
    }
    default:throw Error(key);
  }
}
exports.exercise=exercise;
