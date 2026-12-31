# Author and revise a grouped paper view from installed Keir packages

First [Phase 3](../../roadmap/features/authoring-sdk-host-boundary.md) increment. Initial Core base `35d855b`, updated to `1139eb3` after the packet-source move. Use a disposable, headless consumer.

<!-- agent-workflow:start -->
**Outcome:** An independent paper host authors and checks a grouped view, then checks a settings-only revision through installed Keir exports.
**Target:** Core authoring SDK and the independent paper fixture.
**Scope:** Grouped paper view authoring and the smallest shared settings revision operation needed by that host.
**Constraints:** No Daymark imports or copied adapter logic, private package paths, real provider calls, writes to paper records, or changes to native effect authority. Preserve original program bytes, historical revisions, existing approval and selection rules, and all Daymark pins and behavior.
**Completion criteria:** A clean installed consumer authors and checks a grouped paper view from a scripted Send with independent expected membership and order. A settings-only revision keeps its program bytes and bundle digest, binds new settings and evidence to a new draft, and leaves Live and its approval intact until separate decisions. Stale edits and wrong expectations cannot grant approval.
**Requirement baseline:**
{"source":"work-record-initial","outcome":"An independent paper host authors and checks a grouped view, then checks a settings-only revision through installed Keir exports.","scope":"Grouped paper view authoring and the smallest shared settings revision operation needed by that host.","constraints":"No Daymark imports or copied adapter logic, private package paths, real provider calls, writes to paper records, or changes to native effect authority. Preserve original program bytes, historical revisions, existing approval and selection rules, and all Daymark pins and behavior.","completion_criteria":"A clean installed consumer authors and checks a grouped paper view from a scripted Send with independent expected membership and order. A settings-only revision keeps its program bytes and bundle digest, binds new settings and evidence to a new draft, and leaves Live and its approval intact until separate decisions. Stale edits and wrong expectations cannot grant approval."}
**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-host-boundary"}],"pull_requests":[]}
**Risk:** Elevated
**Complexity:** Moderate
**Reason:** Gray SDK paths and a new entry to save a checked settings revision. Existing authorization, evidence, approval and execution trust rules remain in force.
**Discovery:** The installed planned-task fixture authors collections; the paper fixture starts from compiled rules. The SDK admits exact resolved settings and verifies invocation witnesses, but `createAuthoring().command()` has no provider-free settings revision entry point.
**Material assumptions:** Existing settings, collection, admission and check code can verify a revision without recompilation or changing decision authority. Stop if the fixture needs a host-side grader or the approach requires changing execution trust.
**Plan:** Start with a no-write paper collection on the existing SDK: two shelf groups, order/cutoff witnesses and a typed visibility setting. Keep paper facts, request and examples in the fixture. Add the smallest exact-source settings entry into the existing saved-but-unchecked and check pipeline. Use independently supplied expectations, never observed answers. Preserve previous source, inputs, artifact bytes and separate decisions. Do not add UI, change the packet builder, or start the authored manual-write slice.
**Verification plan:**
- Authored collection → clean installed `createAuthoring()` Send/Confirm/Approve/Activate with real compiler/runtime, two groups, exact order, cutoff and hidden rows.
- Typed settings revision → same bundle and bytes, new configuration and checked evidence, no provider calls or paper writes, exact source and stale decision controls, wrong expectations ineligible, Live untouched until separate approval and activation.
- Compatibility → reuse installed Booking and configured lifecycle controls on affected SDK code; check historic packet asset equality.
**Plan review:** Agent technical review: independent GO on `074387a`, reaffirmed after installed baseline `6f9489f`. Keep exact current Live or Draft source, independent expected rows, typed admission, existing coverage, pending-offer fence, and separate approval and activation. Capture bounded nested data before authorization and use the existing unchecked save and retry contract.
**Approvals:** Not required at this risk level.
**State:** Ready to implement
<!-- agent-workflow:end -->

The settings command will refuse a pending offer, stale source or review snapshot, and no-op settings before saving. It changes only resolved settings and expected outcomes on the fixed case inputs. It inherits no approval, execution, or evidence. The authenticated draft request grants no approval or native authority.

## Installed baseline

An isolated consumer of Core `f99ef6f`'s SDK (`0.1.3-semantics-compatibility`) and Node runtime `0.6.0-review-text` authored the paper view in one scripted Send through `createAuthoring()`. The real compiler and runtime checked it; separate Confirm, Approve and Activate succeeded, and reopening read the selected revision. The Methods shelf matched two papers and showed `Newer`; Theory showed `Atlas`. One paper was hidden and one fell below the cutoff. Both SDK packages were imported only by their exported paths.

The same installed `readBundle()` and `observe()` rejected an invalid status setting and the old expected rows. With independently supplied expectations, a typed setting that includes reviewed papers passed: Methods now matches three and shows `Reviewed`, Theory is unchanged, and two papers fall below cutoff. Bundle digest `cd760757…e33ef` and executable bytes stayed exact, while the configuration digest changed from `e0cbe3a6…9a16` to `4948aff2…fb82`. No further provider calls or saved changes occurred. This checks alternate settings on the compiled view; it does not yet create a saved settings revision.

After the packet-source move in Core `1139eb3`, an isolated install built from that commit verified all 62 bundled files against the earlier archive. The source-path and installed configured-collection packets returned identical bytes and both validated. On that install the same typed settings and independent examples passed, but the proposed `revise-settings` command returned `INVALID_COMMAND`, wrote no receipt and left the whole stored snapshot unchanged. This is the failing save step to replace once the settings contract clears review.

The same installed consumer projected the actual paper records under each exact configuration using the exported collection evaluator and comparison. `Reviewed` became visible, `Newer` moved below the cutoff, and the other two rows stayed in their original states. Both complete projections matched independently specified order and counts. The paper records and stored Live remained unchanged, with one provider call total for the original Send.

Daymark's separate settings contract inventory found a compatibility case for later adoption: re-including Work can change a row from hidden to below cutoff without changing displayed membership. Daymark retains its question wording, project authorization, historical answer lookup, and save versus use policy.
