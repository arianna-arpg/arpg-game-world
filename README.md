# Hollow Wake · World Fieldbook archive

**Publication remains on hold.** This standalone branch is a handoff for review. Keep it separate from gameplay branches. No design has been chosen for release. The Creature Fieldbook is outside the scope of this archive.

## Start here

Use the tip of `codex/world-fieldbook-archive-20261222`. The first seven commits transfer the underlying files in parts. The complete tip includes the catalog and viewer. Use Node.js 22 or later. No package installation is required.

```sh
git clone --single-branch --branch codex/world-fieldbook-archive-20261222 https://github.com/arianna-arpg/arpg-game-world.git world-fieldbook-review
cd world-fieldbook-review
node archive.cjs verify
node audit.cjs
node review.cjs
```

Open [the local viewer](http://127.0.0.1:5210/). To compare across searches or pages, select **Pin to compare** on two cards and then **Compare side by side**. Open **Details** for the original path, record metadata, variant label, frame and input information where recorded. **Full size** displays the archived file at its source resolution. **Read archived source** opens code as text.

- [All Kennel Hut references](http://127.0.0.1:5210/?family=prop/kennel_hut) includes parent studies and biome variations. [Group identical files](http://127.0.0.1:5210/?family=prop/kennel_hut&group=bytes) collapses only matches with the same family, recorded region and bytes. **All uses of file** opens the full list of references to those bytes.
- [Independent studies and staged scenes](http://127.0.0.1:5210/?category=Illustration%20or%20staged%20scene) includes proposal material. See also [the records with no surviving subject](http://127.0.0.1:5210/?category=Unassigned%20image) and [proofs and details](http://127.0.0.1:5210/?category=Proof%20sheet%20or%20detail).
- [Harborhold Landing](http://127.0.0.1:5210/?target=composition/harborhold_landing#W022551,W079754) shows the Edition 44 port illustration alongside a later capture labeled “Generated port” by the 5205 report. The former includes staged water and quay work in `world/stage37.js`. The latter records a beach, seed 813476087 and build 750950818230. The archived pairing only documents the comparison. It cannot establish that the illustrated harbor, water or port generator existed together in a playable build.
- [Source states](http://127.0.0.1:5210/?category=Source%20and%20recovery) include drawing, placement and animation code. The first-party artwork, map studies and reports retain their original contents. Review historic scripts as data before running them. This viewer never runs the embedded historical pages.

## What was preserved

| Coverage | Amount |
| --- | ---: |
| Original files from the available World Fieldbook workspace | 8,474 |
| All cataloged paths including original files, extracted images and preserved source material | 37,730 |
| Distinct image files by SHA-256 | 31,375 |
| Image paths including duplicated files | 35,564 |
| Image references across editions, placements, frames, sheets and reports | 108,312 |
| Source and recovery records | 1,404 |
| Total records | 109,716 |
| Distinct target IDs including source keys and sheet IDs | 6,486 |

An appearance can represent the same image in multiple contexts. A different file digest can represent a camera, size, compression, motion frame, seed or setting change. Those counts do not measure design changes. Every occurrence remains available. The raw study files also preserve recipes, context, logs of map scans stored as data, historic assertions, controls and intermediate views.

The source survey covered the World study, parity, integration rehearsal and held renderer workspaces. The recoverable history includes original Editions 44 and 45, earlier revisions embedded in those books, saved plate sets, the Edition 46 work, recovery 47, review 48, branch 4c426bb3, multiple audit and playcheck rounds, and captures from 5204, 5205 and 5206. See [runs](catalog/runs.csv) for actual coverage. Earlier iterations sometimes survive only as a reference, image, source file or patch. There is no claim that unsaved work, overwritten files with no surviving copy, inaccessible sessions or missing creation dates were recovered. Operational error logs, private settings, chats, credentials, saves, dependencies and unrelated development are outside the collection.

## Reading a record

Each `W` number identifies one occurrence. Each **Option A**, **Option B** and subsequent letter identifies unique bytes within the same family and region. Letters follow collection order. They carry no recommendation or timeline. Where a region is unknown the label omits it. A file date is the retained UTC modification date. A revision date belongs to its commit. Neither should be assumed to be the creation date of the design. Check `dateBasis` and the original run before inferring sequence.

- `target` is the archived comparison subject. `family` groups an explicitly identified variation with its parent. `reference`, `metadata.original`, `card`, `field`, `section`, `sourceId` and `frameId` retain provenance when present. `carriedFrom` identifies 25,523 unchanged references also carried into Edition 45.
- `region` records the setting associated with the view. Compare `studyRegion`, `referenceRegion`, `roll`, `style`, `seed`, `view`, `build` and `baseCommit` where available. A requested subject can differ from the visible one. Some views are expressly labeled as substitutions, controls, fallbacks or rejected captures.
- `kind` preserves the recorded evidence type or the collection method. `category` is a browsing aid. A label such as “Game capture” is a claim in the archived evidence. **The archive verifies file identity and linkage only.** A painter can draw an object without a generator placing it. Camera inventories can include hidden objects. A still cannot establish animation or collision.
- `related`, `relationBasis`, `observed`, `comparison` and `notes` describe recorded connections. Membership in a recipe, a staging instruction, a filename hint and an observation are different evidence. Keep uncoupled concepts and context studies independent when the relationship is unknown.

## Handoff indexes

[Catalog](catalog/) contains JSON Lines shards named `variants-*.jsonl` and smaller-column `options-*.csv` views of the same record ranges. [Targets](catalog/targets.csv) provides exact lookup keys. [Studies](catalog/studies.csv) keeps illustrative, sheet and unassigned work discoverable apart from implementation records. [Original files](catalog/original-files.csv) includes archived page and tool names. Long files are intended to be read locally.

| Question | Reference |
| --- | --- |
| Which World subject and components are involved? | [Original inventory](relations/inventory.csv), [members](relations/members.csv), [relationships](relations/relationships.csv), [original links](relations/records.csv) |
| Which IDs have rules and no direct image? | [47 rules](catalog/rules.csv) covering region logic and zone rules |
| What were the earlier comparisons? | [Original comparison](relations/main-original.csv), [review 48](relations/review48.csv), [object history](relations/revision569-history.csv) |
| Where is the source? | [Module links](catalog/modules.csv), [source options](catalog/source-options.csv), [patch coverage](catalog/patches.csv), [historical source map](relations/HANDOFF-paths.csv) |
| How can I locate references within source? | [Source mentions](catalog/source-mentions.csv) lists literal inventory token matches. They are search hints only. |

Historical recommendations in those original files remain visible as prior opinions. Read the [handoff notes](HANDOFF.md) before using the evidence to draw any conclusion about the game.
