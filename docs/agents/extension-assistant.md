<a id="customer-extension-assistant"></a>
# Build an authoring assistant

This guide is for developers building an assistant that turns a user's request into a Keir extension, inside their own application.

The assistant proposes. The application checks the proposal and owns approval, activation and running.

<a id="task-and-inputs"></a>
## What it needs

- Your exact model, and the [authoring packet](authoring-companion.md) that matches your Keir version.
- Your [semantics document](../specs/host-semantics.md): what your events and operations mean, and how one affects another. The assistant can only promise what you declare there.
- A fixed list of tools for looking things up, compiling, simulating and submitting. Each has strict arguments and works only within the current user's access.
- The identity of the saved draft, and the expected examples.

<a id="guarded-results-require-matching-host-support"></a>
<a id="numeric-authoring-requires-the-numeric-profile"></a>
Take syntax, types and number rules from that packet only. Don't copy language rules from another edition or from the current repository.

<a id="business-user-interaction"></a>
## The conversation

1. **Understand.** Ask for missing business choices. Look up real names and IDs; never invent them. If something isn't supported, or you haven't declared a guarantee that the request depends on, name the gap and ask before proposing something else.
2. **Write and compile.** Compile against your model. Give the assistant the error codes and paths so it can fix the proposal. Compile again after any change to the source or model.
3. **Agree on examples, then simulate.** Decide what should happen before seeing what does: a match, a non-match and a failure. Run the exact compiled artifact with simulated services. Nothing real is written. Keep expectations fixed. The [revision exception](authoring-companion.md#stage-the-edition-3-preparation-packet) applies only to unchanged saved examples that conflict with the new request.
4. **Compare everything:** results, calls, decisions and write records. Keep a rejection, a skipped call and an uncertain write apart. One passing failure example doesn't prove that every failure is safe. Then run the examples again on [altered copies](../specs/host-semantics.md#check-what-the-examples-show) of the extension, such as one that never refuses. An example must notice each copy. If none does, that part is untested: don't offer a refusal or an action that no example shows, and tell the user about any other gap.
5. **Hand over.** Show what the extension will do, in text that [code derives from the extension itself](../specs/host-semantics.md#describe-a-program). The assistant's own text is a summary; it can be wrong. Also show its exact version, the example results and what they don't cover. If it relies on a write, say what happens when that write fails. The user approves it, and the application turns that version on separately. Any edit needs new checks and a new approval.

Each Send allows at most two provider requests. Use the second for one diagnosed correction or for missing examples. A check that could not finish proves nothing. The assistant can't approve or turn on its own work.

<a id="example-authoring-session"></a>
## Example

A user asks: "Create a follow-up after an eligible task is completed."

1. The assistant finds the "task completed" moment and the approved read and create operations.
2. It asks which project and which title.
3. It checks a matching task, a task in another project and a failed read.
4. It shows the created tasks as examples, then hands the proposal to the application's review.

Tasks belong to this example application. They aren't part of Keir.

<a id="authority-and-tools"></a>
## Build it safely

- Check every argument, the current user and the exact draft on the server.
- Never let the assistant set the user's identity, the request key or credentials.
- Tie compiler output, results and approval to the exact model and artifact. Reject incomplete results.
- Bind either all real operations or all simulated ones.
- Running an approved extension makes no AI request.
- Test failed lookups and compiles, wrong examples, late replies, changed drafts and lost replies. Reloading must never repeat a paid request or a write.
- Save the semantics version with each proposal. When a guarantee changes, [check every version still in use](../specs/host-semantics.md#when-the-meaning-changes).
- <a id="author-a-pre-operation-decision"></a> For decisions before a save, compare the decision and the save separately. After `ALLOW`, the application still makes its own checks.

<a id="earlier-examples"></a>
<a id="first-worked-customization-classify-a-task"></a>
<a id="implementation-reference-earlier-task-examples"></a>
Older examples are kept for reference: [read-only source](../internal/history/compatibility-reference.md#original-read-source), [simulated-write scenarios](../../conformance/single-effect/README.md), and a [catalog-bound follow-up](../internal/history/compatibility-reference.md#earlier-follow-up).

[Embed Keir](../embedding.md) · [Several extensions as one mini-app](../specs/mini-app.md) · [Simulation contract](../specs/single-effect.md#ordered-simulation-protocol-and-acceptance) · [Before-save decisions](../specs/pre-operation-decisions.md)
