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
2. Make settings optional in the compiler and both runtimes together. The model alone decides whether settings exist. Reject missing, `null`, stray or mixed settings. An empty list inside valid settings stays valid. If current runtimes can't accept the new output, use one new producer pin.
3. Move the SDK and examples, and merge the instructions. Package the checker as one file. One trusted pin outside the inputs covers every text and checker byte. Verify the bytes, then import that same buffer once.
4. Move Daymark, on exact released packages.
5. Remove the older formats, after their replacement cases pass.
6. Migrate the owner's local demo.

`main` stays usable after each commit. One live AI round at the end, if it's approved for that build.

## The local demo

This is a one-off local job, not a product feature.

- Back up the store and keep the earlier build, so it can be put back.
- Rehearse on a copy. Recompile each saved customization in the current format, run its own saved examples, and compare the results with the earlier build's.
- Settle an interrupted **Apply once** run on the earlier build first.
- Then migrate the real store and check the customizations in the running demo.
