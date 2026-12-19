/** Compare the live registries, including startup abilities, with the shared website/game manifest. */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { SKILLS } from '../src/data/skills';
import { SUPPORTS } from '../src/data/supports';
import '../src/data/commanders';
import { SKILL_ICON_CATALOG } from '../src/render/skillIconCatalog';
import { SUPPORT_ICON_CATALOG } from '../src/render/supportIconCatalog';
import { SKILL_ICONS, skillIconKey, supportIconFace } from '../src/render/skillIcons';

type Kind = 'skill' | 'support';
type Selection = {
  key: string; kind: Kind | 'unique'; id: string; name: string; src: string; imageSha256: string;
};
type Snapshot = { key: string; name: string; definition: Record<string, unknown> };

const args = process.argv.slice(2);
const library = option('--library');
const baseline = option('--baseline') ?? (library && resolve(library, 'sources/icon-catalogue-v1/inventory.json'));
const manifest = read<{ sourceCatalogue: string; entries: Selection[] }>('site/assets/art/icons/manifest.json');
const prepared = read<{ pendingRegistration: string[] }>('scripts/fixtures/prepared-ability-artwork.json').pendingRegistration;
const cataloguePath = manifest.sourceCatalogue.replace(/^Hollow Wake Assets\//, '');
const localPath = library && resolve(library, cataloguePath);
if (library && localPath && !localPath.startsWith(resolve(library) + sep)) throw new Error('Catalogue path leaves the asset library');
const local = localPath ? read<{ entries: Selection[] }>(localPath).entries : [];
const history = baseline ? read<{ entries: Snapshot[] }>(baseline).entries : [];
const snapshots = new Map(history.map(entry => [entry.key, entry]));
const localByKey = new Map(local.map(entry => [entry.key, entry]));
const shipped = new Map<string, Selection>();
const issues: string[] = [];

function option(flag: string): string | undefined {
  const index = args.indexOf(flag);
  if (index === -1) return;
  if (!args[index + 1] || args[index + 1].startsWith('--')) throw new Error('Expected a path after ' + flag);
  return args[index + 1];
}

function read<T>(file: string): T {
  const data = readFileSync(file);
  return JSON.parse((file.endsWith('.gz') ? gunzipSync(data) : data).toString('utf8'));
}

function normalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([field, child]) => [field, normalize(child)]));
  }
  return value;
}

for (const art of manifest.entries) {
  if (art.kind === 'unique') continue;
  if (art.key !== art.kind + ':' + art.id || shipped.has(art.key)) issues.push('Invalid or duplicate identity ' + art.key);
  shipped.set(art.key, art);
}

const missing = [], renamed = [], revised = [], added = [];
const seen = new Set<string>();
const missingDrawings: string[] = [];
const drawings = new Map<string, string>();
const hashes = new Map<string, string>();
for (const kind of ['skill', 'support'] as const) {
  const definitions = kind === 'skill' ? SKILLS : SUPPORTS;
  const recipes = kind === 'skill' ? SKILL_ICON_CATALOG : SUPPORT_ICON_CATALOG;
  for (const [id, def] of Object.entries(definitions)) {
    const key = kind + ':' + id;
    seen.add(key);
    // Audit the fallback independently of whether a painting exists. In
    // particular, include the six commanders installed by startup imports.
    if (!Object.hasOwn(recipes, id)) missingDrawings.push(key);
    else {
      const resolved = skillIconKey(kind === 'skill' ? SKILLS[id] : supportIconFace(SUPPORTS[id]));
      const drawing = SKILL_ICONS[resolved];
      if (resolved !== key || drawing?.source !== 'hollow-wake/' + kind + 's/' + id
        || !drawing.layers.length || drawing.layers.some(layer => !layer.path.trim() || (!layer.stroke && !layer.fill))) {
        issues.push('Invalid fallback drawing for ' + key);
      } else {
        // Skills and supports have different framing. Within each family,
        // color, name or source alone must not distinguish two drawings.
        const shape = kind + JSON.stringify(drawing.layers);
        if (drawings.has(shape)) issues.push('Identical drawing for ' + key + ' and ' + drawings.get(shape));
        drawings.set(shape, key);
      }
    }
    const art = shipped.get(key);
    const old = snapshots.get(key);
    if (baseline && !old) added.push(key);
    if (old) {
      if (old.name !== def.name) renamed.push({ key, from: old.name, to: def.name });
      const fields = [...new Set([...Object.keys(old.definition), ...Object.keys(def)])].filter(field => {
        if (['id', 'name', 'tree'].includes(field)) return false;
        const before = old.definition[field], after = Reflect.get(def, field);
        // The library snapshot records omitted noDrop flags explicitly as false.
        if (kind === 'skill' && field === 'noDrop') return !!before !== !!after;
        return JSON.stringify(normalize(before)) !== JSON.stringify(normalize(after));
      });
      if (fields.length) revised.push({ key, fields });
    }
    if (!art) {
      missing.push({ key, id, kind, name: def.name, description: def.description, color: def.color,
        recipe: Reflect.get(recipes, id) ?? null, localSelection: localByKey.get(key)?.imageSha256 ?? null });
      continue;
    }
    if (art.name !== def.name) issues.push('Stale display name for ' + key);
  }
  for (const id of Object.keys(recipes))
    if (!Object.hasOwn(definitions, id)) issues.push('Unregistered drawing for ' + kind + ':' + id);
}

// Verify the files for every selected identity, including art prepared ahead of a release.
for (const [key, art] of shipped) {
  if (library && localByKey.get(key)?.imageSha256 !== art.imageSha256) issues.push('Local selection differs for ' + key);
  const expected = 'assets/art/icons/' + art.kind + '/' + art.id + '.' + art.imageSha256.slice(0, 12) + '.webp';
  if (art.src !== expected) {
    issues.push('Unexpected file path for ' + key);
    continue;
  }
  const file = resolve('site', art.src);
  if (!existsSync(file)) issues.push('Missing file for ' + key);
  else if (createHash('sha256').update(readFileSync(file)).digest('hex') !== art.imageSha256)
    issues.push('Content hash mismatch for ' + key);
  if (hashes.has(art.imageSha256)) issues.push('Shared image for ' + key + ' and ' + hashes.get(art.imageSha256));
  hashes.set(art.imageSha256, key);
}
const unregistered = [...shipped.keys()].filter(key => !seen.has(key));
const preparedKeys = new Set(prepared);
for (const key of preparedKeys) {
  if (!shipped.has(key)) issues.push('Missing prepared painting for ' + key);
}
const pendingRegistration = unregistered.filter(key => preparedKeys.has(key));
const orphaned = unregistered.filter(key => !preparedKeys.has(key));
const summary = {
  arts: Object.keys(SKILLS).length, inscriptions: Object.keys(SUPPORTS).length,
  distinctDrawings: drawings.size, missingDrawings: missingDrawings.length,
  missingArts: missing.filter(entry => entry.kind === 'skill').length,
  missingInscriptions: missing.filter(entry => entry.kind === 'support').length,
  namedVectorRecipes: missing.filter(entry => entry.recipe).length,
  localSelectionsForMissing: missing.filter(entry => entry.localSelection).length,
  addedSinceBaseline: added.length, nameChanges: renamed.length, definitionChanges: revised.length,
  pendingRegistration: pendingRegistration.length, orphaned: orphaned.length, integrityIssues: issues.length,
};
console.log(JSON.stringify(args.includes('--json') ? { summary, missing, missingDrawings, added, renamed, revised, pendingRegistration, orphaned, issues } : summary, null, 2));
if (issues.length || (args.includes('--strict') && (missing.length || missingDrawings.length || orphaned.length))) process.exitCode = 1;
