# Align the guides and document the authoring SDK

<!-- agent-workflow:start -->
**Outcome:** A developer can go from a first explanation to a working integration through one clear path, and the authoring SDK has a guide and a host example that run as written.

**Target:** keir-core and keir-demo-app

**Scope:** Reader documentation in Core and Daymark, package README text, and a new runnable example in examples/authoring. No product, package, schema, test or configuration change.

**Constraints:** Keep the Core README and the explanation of what Keir is unchanged. Keep pinned guides, packets and specifications unchanged. Keep existing link anchors. No live provider call without the user's approval.

**Completion criteria:** The documented install and example commands work with the released packages. Every relative link, repository link and anchor resolves. The assistant pages name one route for Node.js applications and one for custom assistants. Independent review finds no wrong instruction.

**Requirement baseline:**
{"source": "user-request-2026-12-27", "outcome": "A developer can go from a first explanation to a working integration through one clear path, and the authoring SDK has a guide and a host example that run as written.", "scope": "Reader documentation in Core and Daymark, package README text, and a new runnable example in examples/authoring. No product, package, schema, test or configuration change.", "constraints": "Keep the Core README and the explanation of what Keir is unchanged. Keep pinned guides, packets and specifications unchanged. Keep existing link anchors. No live provider call without the user's approval.", "completion_criteria": "The documented install and example commands work with the released packages. Every relative link, repository link and anchor resolves. The assistant pages name one route for Node.js applications and one for custom assistants. Independent review finds no wrong instruction."}

**Relationships:**
{"schema_version":1,"sources":[],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Moderate

**Reason:** Text and one example only, but package and example paths are gray and a wrong integration instruction could weaken a host.

**Discovery:** The README led to an assistant page that never mentioned the SDK. Five pages overlapped, the SDK guide had no host example, and installation showed only PowerShell and linked to a Core 0.3.0 walkthrough. Two unrelated instruction sets were both called "edition". Daymark's pages still described a manual packet setup and did not say what comes from the SDK.

**Material assumptions:** The released SDK 0.1.1 and Core 0.5.2 packages behave as documented. If a documented command or claim fails against them, correct the text before integration.

**Plan:** Build and run the example against the released packages first. Write the SDK guide around it, make the assistant page the single entry, separate the two instruction sets, and replace duplicated tables with links. Move superseded pages to history. Stop if a change needs the owner's README message or a pinned file.

**Verification plan:**
- Commands work → run them as written in sh and PowerShell with the released packages
- Example is correct → run its success, refusal, decline and failure paths
- Links resolve → check every link and anchor in both repositories
- Pinned guides are unchanged → companion tests

**Plan review:** Agent technical review: pending, combined with the result review because the change is text and one example.

**Approvals:** Not required at this risk level

**Exceptions:** —

**State:** Ready for review
<!-- agent-workflow:end -->

## Implementation

- Core: the SDK guide, the assistant and instruction pages, the documentation index, installation, the examples index, and short links from the embedding, mini-app, integration and release pages. The Core 0.3.0 install walkthrough moved to history.
- Example: [a booking host](../../examples/authoring/host.mjs) and [its run](../../examples/authoring/run.mjs), using the released packages.
- Daymark: what comes from the SDK and what is Daymark's own, corrected setup text, and the superseded Studio embedding proposal moved to history.

## Evidence

- Released packages: checksums passed, installation passed in sh and Windows PowerShell, a changed download was rejected, and the packaged compiler compiled the follow-up example.
- Example: a guest booking was refused in one room and saved in another. Declining a question saved nothing. A missing Java installation and an invalid configuration stopped with a clear code.
- SDK claims: resending a command repeated no provider call, checking a draft again removed its approval, and an unapproved draft could not be turned on. Both provider adapters were exercised with a fake network only.
- Links and anchors: none broken in either repository. Companion tests: 23 passed.
- Not run: a live provider, the React screens in a browser, and a real macOS or Linux machine.

## Result review

Pending.
