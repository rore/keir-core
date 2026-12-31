# One Keir format and one instruction set

<!-- agent-workflow:start -->
**Outcome:** Keir has one source and model format and one set of assistant instructions, so a new feature changes the current version instead of adding another one.
**Target:** Core compiler, Java and Node runtimes, schemas, conformance and authoring SDK; then Daymark on the released packages.
**Scope:** Make settings optional in `keir/5` with `keir-dcm/6`. Move the SDK, examples and Daymark to it. Merge the layered instructions and checkers into one pinned set. Then remove the older formats.
**Constraints:** Existing configured documents keep their meaning and identities. The SDK verifies instruction and checker bytes before it runs them. No backward compatibility in the product. The owner's local demo keeps working through a one-off local migration. Paper settings lands before SDK changes.
**Completion criteria:** Compiler, Java and Node agree on every kept behavior in the one format. The SDK loads one instruction set with one pin and no options. Installed Booking, Paper and Daymark pass. The owner's local demo runs its existing customizations on the new version.
**Requirement baseline:**
{"source":"work-record-initial","outcome":"Keir has one source and model format and one set of assistant instructions, so a new feature changes the current version instead of adding another one.","scope":"Make settings optional in keir/5 with keir-dcm/6. Move the SDK, examples and Daymark to it. Merge the layered instructions and checkers into one pinned set. Then remove the older formats.","constraints":"Existing configured documents keep their meaning and identities. The SDK verifies instruction and checker bytes before it runs them. No backward compatibility in the product. The owner's local demo keeps working through a one-off local migration. Paper settings lands before SDK changes.","completion_criteria":"Compiler, Java and Node agree on every kept behavior in the one format. The SDK loads one instruction set with one pin and no options. Installed Booking, Paper and Daymark pass. The owner's local demo runs its existing customizations on the new version."}
**Risk:** Elevated
**Complexity:** Large
**Reason:** The change replaces the format in the compiler, two runtimes, the SDK and Daymark. There are no other users to migrate.
**Discovery:** Current-only packages cannot admit older artifacts. Daymark's historical source and proof readers used that admission to decide what to display. Removing that path exposed a gap in the one-off migration of the existing demo.
**Material assumptions:** Retired artifacts remain readable through their stored identities but have no new execution or approval authority. A fixture that is pending before startup has no saved outcome to reproduce. If either assumption fails, stop the cutover and reconcile the exact saved record.
**Plan:** Follow the sequence below. Use frozen retained-store expectations to diagnose what could be lost in the local migration. Keep earlier product formats retired. Preserve historical source, proof and receipt identities and access scope in the migrated local store, independently of current execution eligibility. Verify the exact released-package adoption and authorize live migration separately.
**Verification plan:**
- Preserved semantic coverage → review the obligation map and run shared compiler, Java and Node conformance.
- One pinned preparation path → offline schema, review and scripted Send comparisons.
- Local saved work and recovery → saved-row and readback checks, the original-key recovery control, and a migration rehearsal on a copy. Use synthetic earlier-store regressions as diagnostic evidence.
- Exact adoption candidate → one same-SHA full hosted run within ten minutes, with full Node, both Chromium lanes and all three mandatory JVM cases.
**Plan review:** Agent technical review: Core `213477b` and the plan review below. Daymark review requires separate saved-history checks without reactivating retired behavior.
**Approvals:** On 2026-12-31 the owner supported the direction and asked for the architect's review before building. The owner then approved ending support for the older formats without backward compatibility, because Keir has no users, and asked for the local demo's existing customizations to be migrated so it still works.
**State:** Blocked or returned to planning
<!-- agent-workflow:end -->

## Needs its own approval

A release, and paid AI calls.

## Order

1. Write the map of protected behavior and get it reviewed.
2. Make settings optional in the compiler and both runtimes together. The model alone decides whether settings exist. Reject missing, `null`, stray or mixed settings. An empty list inside valid settings stays valid. Done.
3. Move Core to the one format in a single cutover: compiler, runtimes, schemas, conformance, SDK, examples and specs. It is built as separate commits on a branch and lands on `main` together.
4. Merge the SDK's instructions. Package the checker as one file. One trusted pin outside the inputs covers every text and checker byte. Verify the bytes, then import that same buffer once.
5. Move Daymark, on exact released packages.
6. Migrate the owner's local demo.

`main` stays usable after each push. One live AI round at the end, if it's approved for that build.

## Plan review

The architect reviewed the plan independently at `213477b` and approved it. Conditions:

- Optional settings can land first. The map is reviewed before any coverage is removed.
- One new exact producer identity covers the wider format.
- Results of guarded calls and number support stay protected without settings. Both runtimes test numbers, text and guarded results in models without settings.
- An artifact that can't be verified is still rejected before anything runs.
- The local demo migration is separate from this approval. New bytes need new evidence and the owner's explicit approval before activation.

## What stays the same and what changes

Configured documents keep their source, model and configuration digests. The compiler identity is part of an artifact, so artifact and bundle digests change. Documents relabelled from an older format also get new source and model digests.

## The local demo

This is a one-off local job, not a product feature.

- Back up the store and keep the earlier build, so it can be put back.
- Rehearse on a copy. Recompile each saved customization in the current format, run its own saved examples, and compare the results with the earlier build's.
- Settle an interrupted **Apply once** run on the earlier build first.
- Then migrate the real store and check the customizations in the running demo.

## Core cutover

- **One format.** The compiler and both runtimes accept only the current source, model, artifact and scenario formats, with one producer. The older schemas, fixtures and dead prototypes are gone. Producer tests only check rejection.
- **One instruction set.** The SDK ships three files: instructions, language and one checker. One pin covers all of their bytes. A missing or changed file is refused before any of its code runs.
- **Old and new checker compared.** They gave the same answer in all 1,695 comparisons, over 2,748 altered copies, except for these accepted differences:
  - Changed copies of a fixed Integer output now keep their type. Before, they could never compile, so they proved nothing.
  - Models without settings now also get changed copies of Integer outputs.
  - A few problems name a more exact place.
- **What `preparation` means now.** A new proposal must come from the current instructions and checks, and an open proposal from earlier ones is no longer offered. For an approved extension the value only records its origin, so a later SDK doesn't turn it off.
- **Removed on purpose.** Reading stored SDK state from before approvals recorded what they ran against, and the links that the review guessed by itself. Links that a proposal declares are still checked.
- **Known gap until the next release.** The released packages can't run the new format. The install pages say so and link to the matching earlier guides.

## Daymark candidate

Daymark `f2f5af9` has unpublished package provenance, omits the original historical read assertions and deletes the retained-store suite. [Hosted attempt 1](https://github.com/rore/keir-demo-app/actions/runs/52970141049/attempts/1) passed Node but failed both Chromium lanes in 8m34s including queue and setup. This candidate is held. The [host-boundary feature](../../roadmap/features/authoring-sdk-host-boundary.md) records the field-level saved-history rehearsal.

Daymark contribution `82a31bc8cb7b141e94d20df3b71d5977278d107e` restores the retired Personal selection, exact source and artifact reads, historical proof inspection and the previous-selection marker. It restores the original 32-store fixture bytes, recorded expectations and test unchanged. The build and the original schema-12 and Apply once checks passed (8/8), with additional original-source and cross-owner assertions. The strict earlier-store suite is still 9/32. An integration dry run found no overlap with the three in-progress browser test changes. Independent review held this contribution because contradictory saved artifact pins and mismatched evidence identities could escape the historical reader.

The follow-up `da44172816adb572caa688a80625dd0cfe4ea062` strengthened those identity checks. All three focused cutover tests passed, including corrupted reads over genuine single-rule, shared and bundled fixtures. This was prototype evidence, not a requirement for the current-format product.

### Current decision: verify the one-off migration

The owner approved a current-only product and a separate migration of the existing local demo. The adoption owner declined integration of the generic historical reader accordingly. The synthetic old-store results are diagnostic evidence, not a requirement to support every historical format in Daymark. Preserving usable saved work in the authorized local migration remains an acceptance requirement.

The adoption owner reported that a disposable migration preserved nine working customizations and their examples, 79 task-create keys, 16 Team control receipts, 101 tasks, 83 events, six effect receipts, 41 conversations, and 216 messages. The copy had no pending or uncertain work. The rehearsal also reported that 27 of 32 older Personal revisions remain stored but no longer open. Verify the migration evidence and make those saved records accessible as a local migration outcome before claiming preservation. Keep the live demo and the release unchanged.

Independent readback on separate, byte-verified rehearsal copies confirmed that all 32 old revision, content, evidence and approval records were retained unchanged. The five deleted customizations refused on both builds. The earlier build opened the other 27 exact sources and artifacts, 24 recorded proofs and 20 approvals; all 51 cross-owner source and proof reads refused. A disposable static export rendered the 27 versions from those reads without a server, provider or dispatch. This is a local read-only access path; migrated Studio itself still refuses the older formats. The verification copies and export were removed, and both original input checksums stayed unchanged. Before any live migration, repeat on a fresh backup and retain the earlier build with the verified private history export.

## Daymark adoption

Branch `work/one-keir-version` in `keir-demo-app`, tip `38e75a54f2504f874fce1f144024d40922f6fcd5`. Not merged: `main` waits for released packages.

- **Packages.** Built offline from Core `9080d3e` and staged locally. `verify-core-release.py` passed on them, including clean installs and the packaged compiler, Java and Node examples.
  - Compiler CLI 0.6.0: `11c0911ba2850de6cf9b09ac30a3b548be10797207a51e8f0eff34c18b280816`
  - Java runtime 0.6.0: `16d397d117784a0b52e9955721891e7144b0f590f48228081081082cd07f470b`
  - Node runtime 0.6.0: `a5fe62c08ad09629c0d3249546c4c3ebe6564c8c9f3d80e9a4be858adcba0ea1`
  - Authoring SDK 0.2.0: `d88ea96083729b256b6dcdbd5fe26a13d2a8afda49dbe287a187b9cd5e8a8707`
- **First hosted run** (52970141049, on `f2f5af9`). Node and JVM tests passed. In the browser 418 passed and 7 failed, all from outdated fixtures. The fix changed tests only.
- **Hosted run on the first package pair.** [Attempt 1 on `8c69bb4`](https://github.com/rore/keir-demo-app/actions/runs/52973100157/attempts/1) passed: 916 Node checks with 12 skipped, both Chromium lanes (108 and 317), and all three mandatory JVM cases. Total elapsed time was 7m35s including queue and setup; summed job time was 19m39s.
- **Second package pair.** Two independent normal builds at Core `13e7412` produced matching assets including the merged Studio fix. SDK SHA-256 is `720788574eea417493d93f43a31615d977bd133551e27c33f957abf7d2aa33b3`. The compiler and both runtime archives match `9080d3e`. The full installed package verifier exited cleanly after 134 matching outcomes per runtime, the packaged compiler and host checks, and the headless SDK smokes. Daymark `38e75a5` pins the new SDK with no app or test changes. Both archive SHA-256s and lockfile integrities match the declared unpublished provenance.
- **Independent paper host on the second package pair.** A clean install without React passed the grouped settings and precompiled paper controls and both authored annotation requests. Each authored request checked three examples, previewed with zero writes, and produced two receipts. The yellow request reconciled the untouched `reviewed-yellow` receipt in a fresh process before resuming.
- **Hosted run on the second package pair.** [Attempt 1 on `38e75a5`](https://github.com/rore/keir-demo-app/actions/runs/52974883878/attempts/1) passed: 916 Node checks with 12 skipped, both Chromium lanes (108 and 317), and all three mandatory JVM cases. Total elapsed time was 8m57s including queue and setup; summed job time was 21m50s. This exact commit still uses unpublished provenance.
- **No reader for retired formats.** The owner decided on 2026-12-31 that backward compatibility isn't needed now, only a one-off move of the local demo.

## Local demo rehearsal

Run on a copy, with the earlier build for comparison. The real demo hasn't been touched.

- All 9 live customizations moved, and every saved example passes. Each converted version was checked, approved and turned on through the app's own services.
- Both builds behaved the same in every view, Team page and task action compared. That includes completing 8 open tasks that were added under older rules.
- Task-create keys (79), Team receipts (16), tasks, events, effect receipts and conversations read back unchanged. The store had no unfinished work, so nothing was replayed.
- Every older version, check result and approval is still stored byte for byte.
- **What is lost.** The new app can't open 27 of the 32 older Personal versions. The other 5 belong to deleted customizations and couldn't be opened before either. Ten of the 27 belong to six untitled drafts that are off and were not converted. The earlier build with the backup can still open them.

## Before the final merge

The package pair still needs a release. Then verify the exact Daymark commit with released provenance. Keep paid authoring and live demo migration separate.

## Release text

The guides and the README inside the SDK package still called 0.1.2 the released version and marked shipped features as unreleased. Published packages can't be changed, so the release must be cut after this text is corrected.

- Branch `work/release-0.6.0` updates the guides, the SDK README and the example's package names. It lands only when the owner approves the release, because its links point to the new release pages.
- Packages built from `ed18dcb` pass `verify-core-release.py`. Only the SDK archive differs from the `13e7412` build. The booking example runs from those packages as its README describes.
- The mini-app guide's rule and manifest were recompiled in the current format.
- After publication, Daymark must pin the published SDK archive and run its hosted suite once more.
