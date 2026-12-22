# Creature Studies

Use the creature ID to find earlier work. A display name can cover multiple IDs, and some early cards showed the shared gait before a later volume gave that actor its own motion. An appearance records what was shown. It does not imply a separate redesign or an individual sign-off.

## Planning a pass

From the game repository, look up a subject, a mounted part and an expansion draft together.

```sh
node --import tsx balance/creature-studies.ts arcane_familiar ogre_maw_ember plague_sutureback
```

Use `--new` with a proposed list before editing. It returns a nonzero status for any earlier subject, registered part, duplicate or unknown ID.

```sh
node --import tsx balance/creature-studies.ts --new bat_roost jaw_snare
```

Replace the two example IDs with the candidates under consideration. Check the actual anatomy, attacks, sockets and shared gait before selecting anything. Prioritize uncovered creatures with distinctive behavior. Keep previous work intact unless a specific correction is intended. Shared family movement is often enough.

## Reading the record

[The volume index](../../balance/creature-studies.json) records each volume's first appearances and any returns under `again`. Returns include comparison cards. Earlier collections embedded wholesale for navigation count only in their source volume. The earliest volumes use short descriptive titles. The optional commit points to the local animation revision. Fill in the last volume's revision when recording the next one.

- Look under `attached` for animated components without separate study cards. Their carrier gives the relevant volume history. A component with its own card is already in the main list.
- The draft Sutureback Husk is an independent biped in volume XXII. Its ID stays reserved even though the game does not spawn it.
- For a new volume, append its record and add any additional animated components. When adding a previously unlisted part to a gallery as a separate subject, retain its carrier history. `balance/body-motion-check.ts` checks that the index agrees with the living animation registry and that recorded attachments still belong to their hosts.

## Updating the compilation

Generate a new portable archive for each volume. Keep older volumes intact. Include the current renderer and one card per subject. Use the volume index to populate each card's full appearance history, including intentional returns. When importing a previous compilation, use only the rows whose `edits` include that volume. Counting its entire archive as new appearances would duplicate earlier work.

Verify the exported file before sharing it. The check compares the gallery's embedded JSON with the project index and living motion periods, including the draft and all additional parts. Select an older card in the gallery and check its links to the original studies as well.

```sh
node --import tsx balance/creature-studies.ts --gallery path/to/compilation.html
```

## Checking prior work

Before committing, run the motion check and compare the working tree with the pre-pass revision. The baseline defaults to HEAD. After a local commit, specify its parent explicitly.

```sh
node --import tsx balance/body-motion-check.ts
node balance/creature-studies-compare.cjs HEAD
```

The comparison builds both renderers locally and samples them in the same hidden Electron window. It compares the motion profile and sample counts, three signed poses, sixteen points in the idle cycle, articulated strides and available trail sections. New IDs are listed separately. Missing studies and unexpected changes fail the comparison. To report a deliberate revision separately, add only the intended IDs after the revision, for example `node balance/creature-studies-compare.cjs HEAD arcane_familiar`.

This samples the painted layers. Also examine whole multipart actors, speed, effects and the transition into combat in the game or gallery. The original volume files remain separate, and the combined archive shows the latest motion with links to earlier appearances when served locally.
