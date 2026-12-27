# Align the guides and document the authoring SDK

<!-- agent-workflow:start -->
**Outcome:** A developer can go from a first explanation to a working integration through one clear path, and the authoring SDK has a guide and a host example that run as written.

**Target:** keir-core and keir-demo-app

**Scope:** Reader documentation in Core and Daymark, package README text, a new runnable example in examples/authoring, removal of stale, duplicate and historical documents, old-version wording in the specifications, and the matching rule in the role guides. No product, package, schema, test or configuration change.

**Constraints:** Keep the messaging of the main READMEs and the explanation of what Keir is unchanged. Preserve every normative rule and supported combination in the specifications, and leave pinned inputs unchanged. Keep the anchors that current pages use. No live provider call without the user's approval.

**Completion criteria:** The documented install and example commands work with the released packages. Every relative link, repository link and anchor resolves. Reader pages describe only the current version. The assistant pages name one route for Node.js applications and one for custom assistants. Independent review finds no wrong instruction.

**Requirement baseline:**
{"source": "user-request-2026-12-27", "outcome": "A developer can go from a first explanation to a working integration through one clear path, and the authoring SDK has a guide and a host example that run as written.", "scope": "Reader documentation in Core and Daymark, package README text, a new runnable example in examples/authoring, removal of stale, duplicate and historical documents, old-version wording in the specifications, and the matching rule in the role guides. No product, package, schema, test or configuration change.", "constraints": "Keep the messaging of the main READMEs and the explanation of what Keir is unchanged. Preserve every normative rule and supported combination in the specifications, and leave pinned inputs unchanged. Keep the anchors that current pages use. No live provider call without the user's approval.", "completion_criteria": "The documented install and example commands work with the released packages. Every relative link, repository link and anchor resolves. Reader pages describe only the current version. The assistant pages name one route for Node.js applications and one for custom assistants. Independent review finds no wrong instruction."}

**Relationships:**
{"schema_version":1,"sources":[],"pull_requests":[]}

**Risk:** Elevated

**Complexity:** Moderate

**Reason:** Text and one example only, but package and example paths are gray and a wrong integration instruction could weaken a host.

**Discovery:** The README led to an assistant page that never mentioned the SDK. Five pages overlapped, the SDK guide had no host example, and installation showed only PowerShell and linked to a Core 0.3.0 walkthrough. Two unrelated instruction sets were both called "edition". Daymark's pages still described a manual packet setup and did not say what comes from the SDK.

**Material assumptions:** The released SDK 0.1.1 and Core 0.5.2 packages behave as documented. If a documented command or claim fails against them, correct the text before integration.

**Plan:** Build and run the example against the released packages first. Write the SDK guide around it, make the assistant page the single entry, separate the two instruction sets, and replace duplicated tables with links. Delete superseded pages, because the owner wants current material only and Git keeps the rest. Point roadmap links to the last commit that had them. Stop if a change needs the owner's README message or a pinned file.

**Verification plan:**
- Commands work → run them as written in sh and PowerShell with the released packages
- Example is correct → run its success, refusal, decline and failure paths
- Links resolve → check every link and anchor in both repositories
- Pinned guides are unchanged → companion tests

**Plan review:** Agent technical review: relay-reply-0262e03c21159bc5d686fdccdc49305164c465e81043fa74df04fa2f73639524. Plan accepted, with corrections to the example, store and version guidance.

**Approvals:** Not required at this risk level

**Exceptions:** —

**State:** Ready for review
<!-- agent-workflow:end -->

## Implementation

- Core: the SDK guide, the assistant and instruction pages, the documentation index, installation, the examples index, and short links from the embedding, mini-app, integration and release pages. Old-version text left the specifications, package pages and test guides.
- Example: [a booking host](../../examples/authoring/host.mjs) and [its run](../../examples/authoring/run.mjs), using the released packages.
- Daymark: what comes from the SDK and what is Daymark's own, and corrected setup text.
- Removed: history folders, release records, finished proposals, design studies, scripted prototypes, unused instruction editions and earlier acceptance transcripts. One short page stays at each old address that a released package links to.
- Kept: guide editions 3–9 and vendored packages, because packaging, tests and saved rules read their exact bytes. The design baseline and the authoring design stay because role guides and open roadmap items use them.

## Evidence

- Released packages: checksums passed, installation passed in sh and Windows PowerShell, a changed download was rejected, and the packaged compiler compiled the follow-up example.
- Example: a guest booking was refused in one room and saved in another. Declining a question saved nothing. A missing Java installation and an invalid configuration stopped with a clear code.
- Nested conditions and an example with two actions print correctly. A run without a request stays offline even when a provider is configured. A request without a provider fails with a clear message. A changed checksum stopped the install.
- SDK claims: resending a command repeated no provider call, checking a draft again removed its approval, and an unapproved draft could not be turned on. Both provider adapters were exercised with a fake network only.
- Links and anchors: checked in all tracked Markdown, including task records. None broken by this change. Two links in older task records were already broken before it. Companion tests: 23 passed. Authoring tests: 52 passed.
- Not run: a live provider, the React screens in a browser, and a real macOS or Linux machine.

## Result review

Agent technical review: relay-reply-a5845d944ff81b32a70d569a89deebc84a7a5021dfc987bab04793d4cc0e3c6f

Reviewed revision: Core b343d4f and Daymark a343471

Verification adequacy: Adequate for this scope: the documented install and example runs, the rejected checksum, 23 companion and 52 authoring tests, the link check over all tracked Markdown, and the reviewer's own source checks. The two links that were already broken are excluded.
