// From the project root, node balance/recovery-trace.cjs
// Each simulation gets a fresh process. The observer runs only in children.
if (require.main === module) {
  const fs = require('node:fs');
  const { execFileSync } = require('node:child_process');
  const probes = [
    'recoveryPaths', 'combatSymbols', 'eliteaffixes', 'magicpackevents', 'cultivars',
    'feedingcues', 'passiveexpansion', 'bastionstartertrees', 'effectinterplay',
    'resourcevisuals', 'targetvisuals', 'recovery-triggers'
  ];
  const dir = 'balance/reports/gameplay-text-audit';
  const results = {}, lines = {};
  for (const name of probes) {
    const file = name === 'recovery-triggers' ? name + '.cjs' : 'probe_' + name + '.ts';
    const out = execFileSync(process.execPath, ['--enable-source-maps','--import','tsx','-e',
      "require('./balance/recovery-trace.cjs');require('./balance/" + file + "')"],
      { encoding: 'utf8', windowsHide: true, maxBuffer: 8 * 1024 * 1024 });
    const trace = JSON.parse(out.match(/^RECOVERY (.+)$/m)[1]);
    for (const [key, [attempts, paid]] of Object.entries(trace)) {
      if (!paid) continue;
      const [module, line] = key.split(':');
      const path = 'src/engine/' + module;
      lines[path] ??= fs.readFileSync(path, 'utf8').split(/\r?\n/);
      const source = lines[path][Number(line) - 1].trim();
      if (!source.includes('.healBy(')) throw Error('Check source maps at ' + key);
      const row = results[path + ':' + line] ??= { source, probes: [] };
      row.probes.push({ file, attempts, paid });
    }
    console.log(name, Object.keys(results).length, 'paths with life restored');
  }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dir + '/recovery-trace.json', JSON.stringify(results, null, 2) + '\n');
} else {
  // Capture payment separately from a heal attempted at cap. No save or game output changes.
  const { Actor }=require('../src/engine/actor.ts');
  const original=Actor.prototype.healBy;
  const calls=new Map();
  Actor.prototype.healBy=function(...args){
    const before=this.life, amount=original.apply(this,args);
    const where=new Error().stack.split('\n')[2]?.match(/src[\\/]engine[\\/]([\w-]+\.ts):(\d+):/);
    if(where){
      const key=where[1]+':'+where[2];
      const c=calls.get(key)??[0,0];c[0]++;if(amount>0&&this.life>before)c[1]++;
      calls.set(key,c);
    }
    return amount;
  };
  process.on('exit',()=>console.log('RECOVERY '+JSON.stringify(Object.fromEntries(calls))));
}
