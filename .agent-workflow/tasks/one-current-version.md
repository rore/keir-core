# One Keir format and one instruction set

<!-- agent-workflow:start -->
**Outcome:** Keir has one source and model format and one set of assistant instructions, so a new feature changes the current version instead of adding another one.
**Target:** Core compiler, Java and Node runtimes, schemas, conformance and authoring SDK; then Daymark on the released packages.
**Scope:** Make settings optional in `keir/5` with `keir-dcm/6`. Move the SDK, examples and Daymark to it. Merge the layered instructions and checkers into one pinned set. Then remove the older formats.
**Constraints:** Existing configured documents keep their meaning and identities. The SDK verifies instruction and checker bytes before it runs them. An upgrade never silently turns off a rule, loses history or repeats a write. Paper settings lands first.
**Completion criteria:** Compiler, Java and Node agree on every kept behavior in the one format. The SDK loads one instruction set with one pin and no options. Installed Booking, Paper and Daymark pass. Saved work is either settled before the upgrade or blocks it.
**Requirement baseline:**
{"source":"work-record-initial","outcome":"Keir has one source and model format and one set of assistant instructions, so a new feature changes the current version instead of adding another one.","scope":"Make settings optional in keir/5 with keir-dcm/6. Move the SDK, examples and Daymark to it. Merge the layered instructions and checkers into one pinned set. Then remove the older formats.","constraints":"Existing configured documents keep their meaning and identities. The SDK verifies instruction and checker bytes before it runs them. An upgrade never silently turns off a rule, loses history or repeats a write. Paper settings lands first.","completion_criteria":"Compiler, Java and Node agree on every kept behavior in the one format. The SDK loads one instruction set with one pin and no options. Installed Booking, Paper and Daymark pass. Saved work is either settled before the upgrade or blocks it."}
**Risk:** High
**Complexity:** Large
**Reason:** The change ends support for older formats in two runtimes and an application with saved, running rules.
**Verification plan:** An obligation-to-new-case map reviewed before any fixture is removed; shared compiler, Java and Node conformance; offline schema, review and scripted Send comparisons at each step; upgrade tests on copies of saved stores; hosted suites in both repos within ten minutes.
**Approvals:** On 2026-12-31 the owner supported the direction and asked for the architect's review before building. The architect's changes are included below. Ending support for the older formats is waiting for the owner's explicit answer.
**State:** Planning
<!-- agent-workflow:end -->

## Not yet approved

These need their own approval: removing readers for older formats, migrating saved state, a release, a restart or update of a running demo, and paid AI calls.

## Order

1. Write the map of protected behavior and get it reviewed.
2. Make settings optional in the compiler and both runtimes together. The model alone decides whether settings exist. Reject missing, `null`, stray or mixed settings. An empty list inside valid settings stays valid. If current runtimes can't accept the new output, use one new producer pin.
3. Move the SDK and examples, and merge the instructions. Package the checker as one file. One trusted pin outside the inputs covers every text and checker byte. Verify the bytes, then import that same buffer once.
4. Move Daymark, on exact released packages.
5. Remove the older formats, after their replacement cases pass.

`main` stays usable after each commit. One live AI round at the end, if it's approved for that build.

## How saved work is preserved

- **Running rules.** The preparation pin controls only new authoring decisions. It never turns off a live rule, so a later change to the instructions doesn't retire one either.
- **Before an upgrade.** List the selected, open, pending and uncertain work on a copy of the store. Settle it on the earlier build with its original keys. Replace each live rule with a checked and approved one, or turn it off explicitly. If anything is left, or a selection is unknown or corrupt, the upgrade stops and the earlier build stays in use.
- **History.** Exact bytes, evidence, decisions and receipts stay stored and readable. Old offers and tokens, and Restore into an older format, are refused.
- **Apply once.** Saved claims and receipts keep their format and keys. Reconciling an interrupted change reads its original receipt and doesn't run the rule, so it must keep working after the upgrade. A run that is still active or uncertain is settled first. After the upgrade, a run made with an older format can be read and reconciled but not resumed.
- **Evidence.** Release tags, downloads, checksums and the original fixtures stay in Git and on their releases.

Test the upgrade and the refusal on copies: the retained test databases, plus stores with live, open and uncertain work.
