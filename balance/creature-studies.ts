// Run before planning a new batch. See docs/ai/creature-studies.md.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MONSTERS } from '../src/data/monsters';
import { livingPeriods } from '../src/render/fieldbook/livingMotion';
import { fieldDesign } from '../src/render/fieldbook/art';

interface Ledger {
  volumes: { volume: string; title: string; first: string[]; again?: string[] }[];
  attached: Record<string, string[]>;
  drafts: string[];
}

export function checkStudies() {
  const file = new URL('./creature-studies.json', import.meta.url);
  const { volumes, attached, drafts }: Ledger = JSON.parse(readFileSync(file, 'utf8'));
  const history = new Map<string, string[]>();
  const owners = new Map<string, string>();
  const labels = new Set<string>();
  for (const { volume, first, again = [] } of volumes) {
    assert(!labels.has(volume), 'Repeated volume ' + volume);
    labels.add(volume);
    const ids = [...first, ...again];
    assert.equal(new Set(ids).size, ids.length, 'Duplicate in ' + volume);
    for (const id of first) {
      assert(!history.has(id), id + ' already appeared in ' + history.get(id) + '. Record an intentional return under again.');
      history.set(id, [volume]);
    }
    for (const id of again) {
      const previous = history.get(id);
      assert(previous, id + ' has no earlier study');
      previous.push(volume);
    }
  }
  for (const [host, parts] of Object.entries(attached)) {
    assert(history.has(host), 'Missing carrier ' + host);
    for (const id of parts) {
      assert(MONSTERS[host]?.parts?.some(p => p.monster === id), host + ' lost ' + id);
      assert(!owners.has(id), 'Duplicate attachment ' + id);
      owners.set(id, host);
    }
  }
  for (const id of drafts) {
    assert(history.has(id) && !livingPeriods.has(id), 'Reconcile promoted draft ' + id);
  }
  const covered = new Set([...history.keys(), ...owners.keys()]);
  for (const id of covered) {
    if (drafts.includes(id)) continue;
    assert(livingPeriods.has(id) && fieldDesign(id), id + ' lost its study');
  }
  for (const id of livingPeriods.keys()) {
    assert(covered.has(id), 'Record the volume or carrier of ' + id);
  }
  return { history, owners, covered, volumes, drafts };
}

// Read just the two JSON tables in the portable compilation. Never run the
// embedded game code. A correct ledger alone cannot catch a stale export.
function verifyGallery(file: string, studies: ReturnType<typeof checkStudies>) {
  const { history, owners, volumes, drafts } = studies;
  const html = readFileSync(file, 'utf8');
  function table<T>(name: string): T[] {
    const values = html.match(new RegExp('^const ' + name + '=(\\[.*\\]);$', 'm'));
    assert(values, 'Missing compilation table ' + name);
    return JSON.parse(values[1]);
  }
  const editions = table<{ roman: string; title: string; total: number }>('vols');
  assert.equal(editions.length, volumes.length, 'Stale volume list');
  volumes.forEach(({ volume, title, first, again }, i) => {
    const v = editions[i];
    assert.equal(v.roman, volume);
    assert.equal(v.title, title);
    assert.equal(v.total, first.length + (again?.length ?? 0), volume + ' card count');
  });
  const rows = table<{
    id: string; edits: number[]; fresh: boolean; draft?: boolean; period?: number; parts?: { id: string }[];
  }>('rows');
  const cards = new Map(rows.map(row => [row.id, row]));
  assert.equal(cards.size, rows.length, 'Duplicate archive cards');
  assert.equal(cards.size, history.size, 'Stale subject count');
  const first = new Set(volumes[volumes.length - 1].first);
  let appearances = 0;
  for (const [id, expected] of history) {
    const row = cards.get(id);
    assert(row, 'Missing study ' + id);
    assert.deepEqual(row.edits.map(n => editions[n - 1]?.roman), expected, id + ' volume history');
    assert.equal(row.fresh, first.has(id), id + ' first appearance flag');
    assert.equal(!!row.draft, drafts.includes(id), id + ' draft status');
    if (!row.draft) assert.equal(livingPeriods.get(id), row.period, id + ' timing');
    appearances += row.edits.length;
  }
  for (const [id, host] of owners) {
    assert(cards.get(host)?.parts?.some(p => p.id === id), 'Missing ' + id + ' on ' + host);
  }
  console.log('PASS compilation matches all ' + appearances + ' appearances and ' + owners.size + ' attachments.');
}

function main(args: string[]) {
  const studies = checkStudies();
  const { history, owners, covered, volumes, drafts } = studies;
  console.log(volumes.length + ' volumes, ' + history.size + ' subjects including ' + drafts.length +
    ' draft(s), ' + owners.size + ' additional parts, ' + livingPeriods.size + ' live motions.');
  if (args[0] === '--gallery') {
    assert(args.length === 2, 'Pass one compilation HTML path after --gallery');
    return verifyGallery(args[1], studies);
  }
  const planning = args[0] === '--new';
  const batch = new Set<string>();
  for (const id of planning ? args.slice(1) : args) {
    const owner = owners.get(id);
    const status = owner ? 'part of ' + owner : drafts.includes(id) ? 'draft' : 'studied';
    const known = covered.has(id), valid = known || !!(MONSTERS[id] && fieldDesign(id));
    const label = known ? status + ' in ' + history.get(owner ?? id)!.join(', ') :
      valid ? 'no study recorded' : 'unknown ID';
    console.log(id + '  ' + label + (batch.has(id) ? ' (duplicate)' : ''));
    if (!valid || (planning && (known || batch.has(id)))) process.exitCode = 1;
    batch.add(id);
  }
  if (planning && !batch.size) throw new Error('Pass the proposed creature IDs after --new');
}

if (process.argv[1]?.endsWith('creature-studies.ts')) main(process.argv.slice(2));
