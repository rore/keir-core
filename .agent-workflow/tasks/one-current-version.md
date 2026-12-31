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
**Verification plan:** An obligation-to-new-case map reviewed before any fixture is removed; shared compiler, Java and Node conformance; offline schema, review and scripted Send comparisons at each step; a rehearsal of the local migration on a copy of the demo's store; hosted suites in both repos within ten minutes.
**Approvals:** On 2026-12-31 the owner supported the direction and asked for the architect's review before building. The owner then approved ending support for the older formats without backward compatibility, because Keir has no users, and asked for the local demo's existing customizations to be migrated so it still works.
**State:** Implementing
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
