# Share host semantics compatibility

Part of [Phase 2](../../roadmap/features/authoring-sdk-host-boundary.md). Bases: Core `2bf770f`, Daymark `49c23d8`.

<!-- agent-workflow:start -->
**Outcome:** Core and Daymark use the same saved-semantics comparison, and Daymark can verify and use saved rules without the authoring packet.
**Target:** Core authoring SDK and Daymark semantics adapter.
**Scope:** The shared comparison export, its Core and Daymark callers, offline saved-rule checks, and the Daymark SDK pin.
**Constraints:** Preserve existing compatibility outcomes, legacy version-zero behavior, host ownership of declarations and decisions, and all existing model, evidence and selection guards. Keep saved state and historical packet bytes intact. No semantics wording rewrite, new authorization, native effects, rollout, or provider spending.
**Completion criteria:** The installed comparison agrees with the retained packet for supported declarations. Daymark reads, activates and runs eligible saved Personal and Team rules without loading the authoring packet, rejects a new decision on incompatible or unknown semantics, and preserves saved history.
**Requirement baseline:**
{"source":"work-record-initial","outcome":"Core and Daymark use the same saved-semantics comparison, and Daymark can verify and use saved rules without the authoring packet.","scope":"The shared comparison export, its Core and Daymark callers, offline saved-rule checks, and the Daymark SDK pin.","constraints":"Preserve existing compatibility outcomes, legacy version-zero behavior, host ownership of declarations and decisions, and all existing model, evidence and selection guards. Keep saved state and historical packet bytes intact. No semantics wording rewrite, new authorization, native effects, rollout, or provider spending.","completion_criteria":"The installed comparison agrees with the retained packet for supported declarations. Daymark reads, activates and runs eligible saved Personal and Team rules without loading the authoring packet, rejects a new decision on incompatible or unknown semantics, and preserves saved history."}
**Relationships:**
{"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:authoring-sdk-host-boundary"}],"pull_requests":[]}
**Risk:** Elevated
**Complexity:** Moderate
**Reason:** Both repositories have gray paths. The comparison informs saved-rule eligibility, but the scope retains the existing trust and decision rules.
**Discovery:** Daymark duplicates `compareSemantics` from the retained packet in `semanticsStatus`; activation, native admission and the report of rules in use call it. Core validates scoped declarations and other saved pins before comparing in `selection`. Existing Daymark tests cover both scopes and outstanding work.
**Material assumptions:** The live decision can share a synchronous comparison without changing packet validation or historical execution. If a consumer requires a compatibility change or a new runtime trust rule, stop and review it separately.
**Plan:** Export the existing comparison from the SDK's existing `identity` entry point beside `semanticsIdentity`, and have both current callers use it. Keep Core's declaration validation and final context check, Daymark's decision wrapper and historical report, and the frozen packet implementation intact. Use the existing package and fixture machinery.
**Verification plan:**
- Version outcomes preserved → compare the installed export against retained packet output for same, compatible, incompatible, unknown and historical version zero.
- Daymark saved rules work without an authoring packet → reuse Personal and Team saved-rule fixtures after preparation; check readback, decision fences, real native outcomes and unchanged saved evidence; make the packet absence and zero new Sends observable.
- Offline adoption → exact archive and lock integrity, installed files, and preserved historical assets.
**Plan review:** Agent technical review: independent architecture GO on `d33dd62`. Keep Core's scoped document validation and all saved-state guards; Daymark keeps the decision wrapper and historical behavior. Validate comparison fields before comparing; keep frozen packet bytes and exports.
**Approvals:** Not required at this risk level.
**State:** Ready for review
<!-- agent-workflow:end -->

## Plan review

The standalone comparison requires a positive safe current version, a nonnegative safe saved version (nullish means zero), and two arrays of at most 256 earlier, nonnegative safe versions with no holes or repeats across either array. Malformed comparison data gives `UNKNOWN`, even on a version match. Wording changes do not affect compatibility. Reopen the existing Daymark task-rule fixtures with shared preparation absent; the separate Task View packet is outside that claim.

## Baseline evidence

The installed Daymark-pinned SDK's retained packet returns `SAME`, `COMPATIBLE`, `INCOMPATIBLE`, `UNKNOWN`, and `COMPATIBLE` for saved versions 3, 2, 1, 4, and absent against current version 3 with versions 0 and 2 declared compatible and 1 incompatible. An absent document returns `UNKNOWN`. The installed `identity` export has no comparison, so a host must currently load the packet or duplicate the rule. Daymark's existing Personal and Team test already checks blocked decisions and an older revision serving open work; verify those same paths with no authoring packet.

The retained comparator assumes a validated declaration. Without version lists it can return `SAME` or throw, and a string `compatibleWith: "10"` incorrectly reports `COMPATIBLE` for saved version 1. The plan review will settle validation for the standalone export. Retained packet behavior and supported declarations remain unchanged.

## Core implementation and evidence

Core `f99ef6f90a100c24875c34e56ece6315aa583b7f` exports the comparison from `@keir/authoring/identity` and uses it after the existing scoped validation in `createAuthoring()`. Its offline `0.1.3-semantics-compatibility` archive (SHA-256 `b4b8ef8c8299c901910e398c23166aaae2d2abc39970f29484ba7ad8e862034f`) passed the installed stock, SQLite and custom-store lifecycle smoke, exact parity for supported comparisons, and rejection of malformed comparison fields. All 88 installed files matched staging and the lock integrity; all 62 bundled assets were unchanged. Only `identity.mjs`, `index.mjs`, and the version differ substantively from the previous archive. The package is with the Daymark owner for the scoped packet-absent task rules and with the architect for independent source review.

In a separate offline consumer of that exact archive, the installed comparison returned `SAME`, legacy `COMPATIBLE`, and `UNKNOWN` for conflicting lists while the entire SDK `dist` directory was unavailable. This verifies that the comparison export itself does not load bundled assets. The Daymark test separately verifies saved automation behavior without shared preparation.

Independent readback in the Daymark candidate checkout matched the archive and its SHA-256 to `f99ef6f`, the package and lockfile pin and SHA-512 to provenance, and all 88 installed files to the manifest. The prior archive and all 62 bundled assets are unchanged.

Daymark `00978e9796cdf02b3c5c4c496d74be86cc0e2855` (tree `c75c7f740a94d0745d67ed147062e81aab9c6a52`) passed three focused semantics tests in 42.0 seconds on the exact new pin after a fresh offline install. Personal and Team task rules reopened with shared preparation absent. Held approval and activation tokens were refused without writes under `UNKNOWN` and `INCOMPATIBLE`. Under `COMPATIBLE`, the saved draft could be approved and activated. An older rule still served open work and both newly selected task hooks ran. Saved revisions and evidence were unchanged, and there were zero provider attempts. The separate Task View packet is outside this check. All 32 retained-work cases, nine distribution checks and two compiler-provenance checks passed.

## Result review

Agent technical review: Independent architecture GO on the exact Core and Daymark pair. Only the version comparison moves. Scoped validation, stored pins, the final fingerprint, Daymark's decision fences, and historical reporting and execution are preserved.

Reviewed revision: Core `f99ef6f90a100c24875c34e56ece6315aa583b7f` (tree `af22c3d589f5c14c386d57f82ac825524a01d4cd`) and Daymark `00978e9796cdf02b3c5c4c496d74be86cc0e2855` (tree `c75c7f740a94d0745d67ed147062e81aab9c6a52`).

Verification adequacy: The reviewer matched installed source bytes and verified the 256-entry limit for both lists. A 257th entry or a final overlap gives `UNKNOWN` before any match. The reviewer accepted the exact-pin Daymark tests, including native execution in both task scopes without shared preparation. Historical packet sources are unchanged. Updating the package-provenance links is a documentation-only follow-up for the existing docs owner.
