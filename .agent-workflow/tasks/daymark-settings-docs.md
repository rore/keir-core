# Daymark assistant settings and walkthroughs

<!-- agent-workflow:start -->
**Outcome:** People can reopen assistant settings and follow the published instructions through a working Daymark rule.

**Target:** Demo `7d00a2a` and Core `ac5c187`.

**Scope:** Expose existing settings in current Studio, align messages and tests, and refresh both repositories' affected guides, screenshots and verification records.

**Constraints:** Keep access, provider configuration, limits, saved work, credentials and runtime behavior unchanged. Use isolated synthetic data.

**Completion criteria:** Personal and Team authors can revisit settings after setup and at a spending limit. Instructions, screenshots and recovery steps match the app. Both walkthroughs use the same verified images.

**Requirement baseline:** {"source":"work-record-initial","outcome":"People can reopen assistant settings and follow the published instructions through a working Daymark rule.","scope":"Expose existing settings in current Studio, align messages and tests, and refresh both repositories' affected guides, screenshots and verification records.","constraints":"Keep access, provider configuration, limits, saved work, credentials and runtime behavior unchanged. Use isolated synthetic data.","completion_criteria":"Personal and Team authors can revisit settings after setup and at a spending limit. Instructions, screenshots and recovery steps match the app. Both walkthroughs use the same verified images."}

**Relationships:** {"schema_version":1,"sources":[{"provider":"minimap","scope_ref":"roadmap:v1:git:github.com/rore/keir-core#roadmap","local_ref":"item:v1:daymark-composed-business-capabilities"}],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Large

**Reason:** Studio components and browser tests fall in the gray zone. The change spans two repositories and reuses existing settings behavior.

**Discovery:** Both current scopes use `src/web/SharedCompletionStudio.tsx`. Configure appears only for missing or invalid setup. The earlier Team editor cannot send requests. `Studio.tsx` contains the shared dialog. The recovery buttons in `main.tsx` and available fields in `host-semantics.mjs` differ from the user guides. The screenshots in both walkthroughs show the earlier layout and used a simplified test packet.

**Material assumptions:** Existing setup and authorization suffice. Stop and reassess if a change to permissions, spending, storage, provider requests or secret handling is necessary.

**Plan:** Reuse AssistantSetup in current Personal and Team Studio. Keep first setup and a clear path back to settings, including after a spending refusal. Preserve pending work, read-only restrictions and focus. Check what changing settings does to conversations before aligning the dialog and instructions. Correct rule scope, limitations, recovery steps, developer guidance and current test references. Capture the walkthrough with a scripted reply and real checks, approval and tasks. Use the same images in Core with provenance. Preserve historical guides.

**Verification plan:** Settings access → build Demo and run focused phone and desktop browser checks for initial setup, configured and limited states, member access, pending actions and focus.
Conversation safety → verify unsent text, key privacy, no automatic requests and the next explicit Send with a scripted provider.
Walkthrough accuracy → compare instructions against source and tests, inspect screenshots, verify sizes, hashes and links, and check both diffs and hosted results for the preceding change.

**Plan review:** Agent technical review: independent [Studio settings review](#plan-review) on Demo `7d00a2a` and Core `ac5c187`. GO after both amendments.

**Approvals:** Not required at this risk level.

**State:** Ready for review
<!-- agent-workflow:end -->

## Plan review

The independent reviewer agreed with Elevated risk and Large scope. Two changes were required before implementation:

1. In the current Studio, a settings save does not start a new discussion. The next explicit Send uses the new settings and can include recent messages from the same discussion (`team-authoring-turns.mjs`). Tell people before saving. Verify this with a real settings save in an existing discussion and a scripted provider. Preserve unsent text and saved work. No request or replay on save.
2. Settings apply to all demo users. Keep key re-entry and shared impact visible. Keep the entry point out of Team member and read-only history views. Trigger a real spending refusal even when availability is ready, open settings without resending and return focus to a visible control. Retain the existing busy and spending safeguards.

## Verification

On Demo `7d00a2a`, the reviewer reproduced the missing settings control in configured Personal and Team discussions. On the corrected Demo `src` tree `b23166488c38c48fef8330684e9aae02af6205b7`, the reviewer used the pinned Core packet and isolated Chromium sessions at 1440 px for Personal and at 390 and 320 px for Team. The app saved settings to a disposable file. Provider responses were scripted.

Each run began with a successful message. Saving a lower limit kept unsent text. Sending then hit the real spending check before dispatch. The settings control remained available, showed the estimate and left the key field blank. Switching services and saving made no provider request. The next explicit Send used the new service and included the earlier question. Closing the dialog returned focus to the visible button.

Independent review of Demo `bc4ee105` found that read-only Team history could still show **Configure** if credentials were missing. At 390 px the reviewer simulated that availability response on opening a saved discussion. The button appeared on the earlier build. After the correction, both settings controls were absent from history and **Configure** was available after **Resume this discussion**. No message was sent on resume.

The [owning feature](../../roadmap/features/daymark-composed-business-capabilities.md#walkthrough-fix-list) and previous review record now reflect successful hosted checks. The [verification guide](../../docs/internal/daymark-studio-journey-and-verification.md) separates the earlier development plan from release criteria. All 18 referenced Demo source and test paths exist. The reviewer ran the browser case that reads the JVM catalog from the documented Core source root. It passed. The separate lot verification case requires a packaged Java runtime.

The reviewer inspected the proposal, approval and task result in both walkthroughs. The screenshots show the **ready** condition, approval with the rule still off, and the completed **Confirm venue** task with a link to **Follow up**. The images are identical across repositories. The independent settings and configuration unit run passed 16 checks with one platform skip.

## Result review

Agent technical review: Independent [settings and walkthrough review](#verification) plus independent browser replay.
Reviewed revision: 38eb4300b6ded3af5befaf1b765fcc1f031383f8
Verification adequacy: Sufficient for settings access, saved discussion behavior, recovery and the updated guides.

**Local GO.** The independent reviewer accepted the history correction on Demo tree `3e1d2a27`. Only the JavaScript digest in screenshot provenance changed after that review. The Core guide and image changes match the reviewed Core tree `c4aa2446`. The final Demo build passed. The implementer recorded 104 server tests and 164 browser passes before the history correction, then all 10 affected browser checks passed again. Of the two skipped JVM browser cases, the reviewer ran the catalog case separately. The full suites and live provider were outside this check.

Recapturing the walkthrough after the correction produced the same three images. Both sets of image sizes and SHA-256 values match, and the independently built JavaScript and CSS match the Demo capture record. Local links and anchors in the changed guides passed.

## Integration

The user authorized integration of both repositories. Demo `main` now contains the reviewed tree at [23ac909](https://github.com/rore/keir-demo-app/commit/23ac909f42b9964762c118f51925fea8dfc98d62). The [image source](../../docs/images/daymark-walkthrough/README.md) points to that commit. [Hosted verification](https://github.com/rore/keir-demo-app/actions/runs/51556773164) started on push. The owning feature links to this record. Preview verification remains separate.
