<a id="host-integration-assistant"></a>
<a id="design-a-host-integration-with-a-coding-assistant"></a>
# Integration checklist for a coding assistant

Give this checklist to a coding assistant that adds Keir to an application. For the explanation behind each step, read [Embed Keir](../embedding.md).

Data, services and permissions stay in the application, called the **host**. Keir compiles extensions and runs them within limits.

<a id="task-and-inputs"></a>
## Find out first

- When should extensions run, and what should users be able to customize?
- How does the application handle sign-in, permissions, transactions, repeated requests and deadlines?
- Which Keir packages are installed, and which [formats do they support](../specs/compiler-artifact.md#source-and-artifact-identity)?
- Which existing services will do the work?

<a id="workflow"></a>
## Steps

1. **Choose the moment.** After an event, an extension can make at most one write. Before a save, it can only read. A [completed `ALLOW`](../specs/pre-operation-decisions.md#decision-contract) lets the host's own checks continue. A handled rejection still blocks the save, even if its handler returns `ALLOW`.
2. **Describe the operations.** Expose [general operations](../embedding.md#1-define-what-the-host-exposes) and leave conditions and wording to the extension. Keep genuine all-or-nothing operations whole. Keep event data, the user's choices and protected host values separate. [Review how operations combine](#capability-composition) before publishing the model. For AI authoring, write the [semantics document](../specs/host-semantics.md) and test each relationship it declares, including when the first write fails.
3. <a id="authority-and-tools"></a> **Connect the real services.** Check permission on every call and keep the original request key. Report `NONE`, `CONFIRMED` or `UNKNOWN` only as far as the service can really tell. `READ` in the model is your promise that the code only reads. Keir can't enforce it.
4. **Bind, verify and prepare.** Connect every operation, check that the artifact is the approved one, then prepare it. Reuse a prepared artifact only for the same model and artifact. Pass fresh input, user, event or attempt, request key and absolute deadline each time.
5. **Simulate separately.** Run the same compiled artifact in Java and Node.js if you support both. Compare results, call order, protected arguments, traces and write records with expectations written beforehand.
6. **Add review, activation and recovery.** For an authoring assistant in a Node.js application, use the [authoring SDK](../../authoring-sdk/README.md) instead of building this. Compiling again makes a new version. It never inherits an approval or replaces the active version by itself.

<a id="capability-composition"></a>
## Review how operations combine

Two operations can each be fine and still be harmful together. For example, reading customer details and sending a notification could send those details to the wrong person. The compiler checks the model. It doesn't know your privacy rules.

Before publishing the operations, write down:

- which returned fields an extension needs, and which sensitive ones to leave out
- where returned data can end up, such as in messages or saved records, and who may receive it
- what enforces each limit: a protected host value, a check in the service, or a narrower operation. Instructions to the AI, simulation and user approval aren't enough
- whether you need limits across runs, such as a maximum number of messages

### A test to include

Use a host with a "read customer" operation and a "send notification" operation. The user may read the customer and notify approved colleagues, but not an outside address. Write a valid extension that sends a customer field to the outside address.

The notification service must refuse **before sending**. Check that nothing is sent and no confirmed write is recorded. Report `NONE` only if the service can tell that nothing was sent; otherwise report `UNKNOWN`. Also test an approved recipient, so that refusing everything doesn't pass.

Test the real service, because a simulated refusal proves nothing about it. This tests one policy of your application. It isn't general protection against data leaks, and Keir doesn't add one. The [shared host tests](../../roadmap/features/reusable-simulation.md) that would include this case aren't built yet.

<a id="pre-operation-decisions"></a>
## Decisions before a save

- If no extension is turned on, continue as usual. If one is selected but can't run, stop.
- Continue only after a completed `ALLOW` with no effects. Stop for `DENY`, a handled rejection, a failure, bad output, cancellation or a timeout.
- Keep the proposal unchanged. In the saving transaction, check again the approval, selection, permissions, changeable data and business rules, even if the extension made no calls.
- Leave time for that work, and pass the overall deadline to nested work.
- Ignore answers that arrive after a cancellation.
- An earlier read from another service doesn't guarantee that the data is still current. Test how your host handles that.

## Before you call it done

Test these with the real services, not only in simulation: ownership, genuine request keys, saved and unsaved results, competing requests, cancellation, revocation and uncertain writes.

Keir checks that a request key exists; the host must check that it's genuine. A successful result from the extension isn't proof of a write, and a timeout isn't proof that nothing happened.

<a id="adopting-guarded-result-scalar-dataflow"></a>
<a id="integrating-numeric-values"></a>
For conditional results and numbers, use the [language rules](../specs/language.md#steps-and-data-flow) and [exact-number host helpers](../specs/host-model-binding.md#exact-numeric-text-helpers).

<a id="archived-walkthrough"></a>
<a id="compatibility-walkthrough-for-catalog-bound-reads"></a>
<a id="implementation-reference-earlier-read-only-integration"></a>
<a id="legacy-read2-integration-example"></a>
<a id="walkthrough-design-and-verify-a-read2-host-integration"></a>
An older kind of integration is described in the [historical walkthrough](../internal/history/catalog-bound-host-walkthrough.md#compatibility-walkthrough-for-catalog-bound-reads).

<a id="run-the-packaged-hosts"></a>
<a id="hand-the-proposal-to-the-host-owner"></a>
Its [packaged-host commands](../internal/history/catalog-bound-host-walkthrough.md#run-the-packaged-hosts) and [host-owner handoff](../internal/history/catalog-bound-host-walkthrough.md#hand-the-proposal-to-the-host-owner) describe that earlier contract.

**Reference:** the [embedding guide](../embedding.md), [host API](../specs/host-model-binding.md), [decision contract](../specs/pre-operation-decisions.md) and [runtime contract](../specs/runtime.md). For language rules, use the [instructions that match the Keir version](authoring-companion.md). Don't invent callbacks or extra model fields to hide unsupported behavior.
