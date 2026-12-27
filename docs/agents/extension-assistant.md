<a id="customer-extension-assistant"></a>
# Build an authoring assistant

People describe the behavior they want in your application. An AI assistant turns it into a Keir extension, and your application checks it with them. This page is for developers who want to add that.

**The assistant proposes. The application checks. A person approves.** The assistant can never approve or turn on its own work, and an extension makes no AI requests when it runs.

## Two ways to build it

| | Use the authoring SDK | Build your own |
| --- | --- | --- |
| **Choose it if** | You have a Node.js server | You use another language, or need a different conversation |
| **You get** | The conversation, compiling, checks, approval, storage and optional React screens | The assistant's instructions and the checks as separate files |
| **You write** | A description of your application and a way to run examples | All of that, and the rest of this page |
| **Start with** | [The SDK guide](../../authoring-sdk/README.md) and its [example](../../examples/authoring/) | [The assistant's instructions](authoring-companion.md) |

Your application can run the finished extensions in Node.js or Java either way.

The rest of this page explains what a good assistant does. The SDK already works this way. If you build your own, use it as your checklist.

<a id="business-user-interaction"></a>
## The conversation

1. **Understand.** Ask for missing business choices. Look up real names and IDs; never invent them. If something isn't supported, or the request depends on a guarantee you haven't declared, say so and ask before proposing something else.
2. **Write and compile.** Compile against your model. Give the assistant the error codes and paths so it can fix the proposal. Compile again after any change to the source or model.
3. **Agree on examples, then simulate.** Decide what should happen before seeing what does: a match, a non-match and a failure. Run the exact compiled artifact with simulated services, so nothing real is written. Keep the expected results fixed. The one exception is a [saved example that conflicts with the new request](authoring-companion.md#correct-a-proposal).
4. **Test the examples too.** Run them again on [altered copies](../specs/host-semantics.md#check-what-the-examples-show) of the extension, such as one that never refuses. An example must notice each copy. If none does, that part is untested. Don't offer a refusal or an action that no example shows, and tell the person about any other gap.
5. **Hand over.** Show what the extension will do, in text that [code derives from the extension itself](../specs/host-semantics.md#describe-a-program). The assistant's own text is a summary and can be wrong. Also show the examples, what they don't cover, and what happens if a write fails.
6. **Approve, then turn on.** These are two separate decisions about one exact version. Any edit needs new checks and a new approval.

<a id="example-authoring-session"></a>
## Example

A user asks: "Create a follow-up after an eligible task is completed."

1. The assistant finds the "task completed" moment and the approved read and create operations.
2. It asks which project and which title.
3. It checks a matching task, a task in another project and a failed read.
4. It shows the created tasks as examples, then hands the proposal to the application's review.

Tasks belong to this example application. They aren't part of Keir.

<a id="task-and-inputs"></a>
## What the assistant needs

- **Your exact model**, and [instructions](authoring-companion.md) that match your Keir version. Take syntax, types and number rules from those instructions only.
- **Your [semantics document](../specs/host-semantics.md):** what your events and operations mean, and how one affects another. The assistant can only promise what you declare there.
- **A fixed list of tools** for looking things up, compiling, simulating and submitting. Each has strict arguments and works only within the current user's access.
- **The saved draft** and its expected examples.

<a id="guarded-results-require-matching-host-support"></a>
<a id="numeric-authoring-requires-the-numeric-profile"></a>
<a id="authority-and-tools"></a>
## Build it safely

- Check every argument, the current user and the exact draft on the server.
- Never let the assistant set the user's identity, the request key or credentials.
- Tie compiler output, results and approval to the exact model and artifact. Reject incomplete results.
- Bind either all real operations or all simulated ones.
- Compare everything: results, calls, decisions and write records. Keep a rejection, a skipped call and an uncertain write apart. A check that couldn't finish proves nothing.
- Limit AI requests. The SDK allows two for each message: one proposal, and one correction or added example.
- Test failed lookups and compiles, wrong examples, late replies, changed drafts and lost replies. Reloading must never repeat a paid request or a write.
- Save the semantics version with each proposal. When a guarantee changes, [check every version still in use](../specs/host-semantics.md#when-the-meaning-changes).
- <a id="author-a-pre-operation-decision"></a> For decisions before a save, compare the decision and the save separately. After `ALLOW`, the application still makes its own checks.

<a id="earlier-examples"></a>
<a id="first-worked-customization-classify-a-task"></a>
<a id="implementation-reference-earlier-task-examples"></a>
**Reference:** [Embed Keir](../embedding.md) · [Mini-apps](../mini-apps.md) · [Simulation contract](../specs/single-effect.md#ordered-simulation-protocol-and-acceptance) · [Decisions before a save](../specs/pre-operation-decisions.md) · [Earlier examples](../internal/history/README.md)
