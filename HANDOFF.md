# World Fieldbook review handoff

## Scope and authority

Keep the release hold. This is an archival branch with its own history. No game build is selected here. The branch contains preserved files and research tools. Leave gameplay branches separate. Treat reports, status flags, checklists, generated labels and earlier handoffs as historical statements to investigate. The next review should establish what each revision contains before recommending any implementation.

## Look up one subject

1. Look up an exact `target` in [targets](catalog/targets.csv). Check both the original subject and any similarly named structure, setting, terrain or composition. Start with all runs visible.
2. Compare the family, original card, variant, recorded region and case-specific inputs. Read the per-record JSON for any substitutions, scale, staging or camera limitations. The viewer shows the archived images, never a rerender made for this handoff.
3. Check [membership evidence](relations/members.csv) and [recipe relationships](relations/relationships.csv). A stage illustration is allowed to stand on its own. Record uncertain attribution instead of assigning a nearby prop to it. A recorded source module may contain several independent render paths.
4. Trace the saved source variants. Inspect the matching commit, local file, patch or excerpt. Only attribute an image to a specific implementation when its saved inputs and output support that connection.
5. If a later review tests gameplay, record a fresh build ID, seeds, map, camera bounds, object inventory, animation time and any controlled setup as new evidence. Preserve earlier files and links in parallel. Keep author intent, implemented rendering, placement by the generator and observed behavior separate.

## Recover files locally

All commands run at the archive root. Extract only what you need. Restores require a new destination and preserve the original paths. A prefix can match more than one path. List candidates first.

```sh
node archive.cjs record W022551
node archive.cjs save W022551 harbor-study.webp
node archive.cjs save W079754 harbor-map.webp
node archive.cjs find prop/kennel_hut
node archive.cjs list stage37
node archive.cjs cat sources/README.md
node archive.cjs extract sources/index.json recovered-index
node archive.cjs extract sources/support/index.json recovered-support
node archive.cjs extract world/stage37.js recovered-stage
node archive.cjs extract world/round2/report.json recovered-report
```

Use `cat` for text, `save` for an individual record, and `extract` for large documents or binaries. The original offline books can be hundreds of megabytes. Keep them outside a live game checkout. Archived review pages and original scripts can refer to tools, worktrees or servers that existed when they were created. The standalone archive reader requires none of those.

For programmatic access, Node can read all records without a server.

```js
const archive = require('./archive.cjs')
archive.records(r => {
  if (r.family === 'prop/kennel_hut' && r.region === 'farmland') {
    console.log(r.id, r.label, r.kind, r.variant, r.file)
  }
})
```

## Map of the recovered material

| Archive prefix or file | Contents |
| --- | --- |
| `world/index.html`, `world/index.45.html` | Original offline books with their own data, historical frames and studies |
| `world/folio`, `world/plates`, `world/props46`, `world/gameprops46` | Saved comparison sets and raw drawing results |
| `world/recovery47.html`, `world/review48`, `world/revision569` | Recovery material, review pages, plate packets and object histories |
| `world/book-4c426bb3/` | Inventory, packed images, progress and camera records |
| `world/audit60/`, `world/study30/`, `world/playcheck/` | Investigations, alternate captures, patches and controls |
| `world/corpus/`, `world/round2/`, `world/round3/` | Reports, controls, maps, held renderer data, scan outputs and capture evidence associated with 5204–5206 |
| `world-plates/` | Individual images extracted from saved books and packets, keyed by content |
| `sources/index.json`, `sources/support/index.json` | Source provenance, paths, relations, additional rendering dependencies and recorded revision details |
| `sources/commits/`, `sources/baselines/` | World-related source snapshots and comparison bases. The recovered branches include 0b1b734d → 43174996 → 9a6c0448 and 00ed2942 → 4c426bb3. |
| `sources/working/`, `sources/support/` | Relevant working files in the surveyed workspaces. Six excerpts isolate World work from unrelated local development. |
| `sources/recovered/` | 497 source states reconstructed with matching patch context and result identifiers, including abbreviated Git identifiers where supplied |

Fourteen working patches were preserved in the original World folder. Eight supplied verifiable results. Six supply context without result IDs covering 19 path occurrences. Their original bytes and affected paths remain available in [the patch register](catalog/patches.csv). No source state was guessed for them. Separate patches for committed changes and the original bundle remain in the collection.

## Verification and extension

The packed data uses SHA-256 to reuse identical blocks. `catalog/files.jsonl` maps every original or reconstructed file to its ordered parts. A string names a block. A pair specifies base64 reconstruction of the block. `catalog/blocks.jsonl` stores the part file number, offset, stored length, uncompressed length and compression type. The reader uses only Node built-ins.

`node archive.cjs verify` checks the block order, storage lengths, block digests, reconstructed file digests, unique record IDs and inclusion of every image path. `node audit.cjs` checks option consistency, catalog and relation tables, the 20,079 comparison-image links, source and patch references, and rule-only inventory entries. These are preservation checks. Prior gameplay and animation findings still need their original evidence evaluated.

Keep this snapshot immutable. Append later findings in a separate manifest referencing the record ID, exact archived path and SHA-256. Include the finding's basis, input conditions and observed differences. If a new image appears, give it a new path. Never relabel a proposed scene as a generated map solely because the two show similar objects.
