# Embed Keir in an application

This guide is for developers adding Keir to their own application. The application is called the **host**.

| The host | Keir |
| --- | --- |
| Decides when extensions can run | Defines the language |
| Exposes data and operations | Checks extensions against what the host exposes |
| Checks permissions and does the actual reads and writes | Runs compiled extensions within their limits |
| Handles review, approval, activation and storage | |

Before you start, read [Inside Keir](inside-keir.md) and [install the packages](installation.md). You can also [run a complete example](quickstart.md#run-the-example) first.

This guide connects the runtime, which works on its own. To let people describe, check and approve extensions in your application, continue with [Build an authoring assistant](agents/extension-assistant.md).

## Choose when extensions run

| | After an event | Before an operation |
| --- | --- | --- |
| **Example** | A task was completed | A task is about to be saved |
| **The extension can** | Read, then make at most one write | Read only |
| **It returns** | Any result you define | `ALLOW` or `DENY` |
| **If it fails** | The original operation stays done | The operation must not continue |

Each needs a [supported combination of formats](specs/compiler-artifact.md#source-and-artifact-identity).

<a id="1-define-what-the-host-exposes"></a>
## 1. Describe what your application exposes

Write a [model](specs/domain-model.md): a JSON file with the moments when an extension can run, the data it receives and returns, and the operations it may call. See the [example model](../examples/node-host/follow-up/dcm.json).

- **Expose general operations**, such as `tasks.create(projectId, title)`. Leave the conditions and wording to the extension, so that one operation serves many extensions. If your application has a business operation that must happen as a whole, keep it whole.
- **Keep identity out of the extension's reach.** The host supplies values such as the current user, separately from what the extension passes.
- **Don't put secrets or addresses in the model.** It describes operations. It doesn't grant access or say how to reach a service.

If an AI assistant writes extensions for your application, also write a [semantics document](specs/host-semantics.md). It says what the events and operations mean and how they affect each other, which the model cannot express.

Customers can combine published operations in new ways without a model change. When you do change the model, its fingerprint changes too.

## 2. Compile and review an extension

These steps are the same whether a developer or an assistant wrote the extension. In a Node.js application, the [authoring SDK](../authoring-sdk/README.md) handles them, and you supply the code that runs an example.

1. Put your model's [fingerprint](model-fingerprint.md) in the extension's header.
2. [Compile](../examples/README.md#compile-the-rule) the extension against the model. The result is the **artifact**.
3. Write down what should happen in each example *before* you run it.
4. Run the artifact with simulated operations and compare.
5. Record approval and activation as two separate decisions, for that exact artifact.

Include the cases that go wrong. For an extension that creates a follow-up: a matching task, a task in another project, and a lost reply after the write was requested. For a decision: `ALLOW`, `DENY`, a failure, and an extension that handles a rejected call and still returns `ALLOW`.

Try the [sample cases](../examples/README.md#run-both-hosts) or a [decision](quickstart.md#try-a-pre-operation-decision).

## 3. Bind, prepare and run

| Step | What you do | Call |
| --- | --- | --- |
| **Bind** | Connect every operation in the model to your code | `bindModel(dcmBytes, implementations)` |
| **Prepare** | Check that the artifact is the approved one, for example by its hash, then load it | `prepareProgram(artifactBytes, boundModel)` |
| **Run** | Pass the input and fresh context | `invokeProgram` in Node.js, `invokeBoundEffectProgram` in Java |

- Check for errors after both binding and preparing.
- Bind either all real operations or all simulated ones, never a mix. Both can use the same artifact.
- You can reuse a prepared artifact. If the model changes, compile and review the extensions that adopt it.
- Fresh context means the protected values, an absolute deadline, the original request key, and the ID and scope of the event or attempt.

[Exact API for Java and Node.js](specs/host-model-binding.md#api-shapes)

<a id="connect-a-task-service"></a>
## 4. Connect your real services

Your code receives the operation's arguments and the context. It calls your service, which checks the user's current permissions and that the request key is genuine. Then it reports what happened. For `tasks.create`:

| What your service knows | What your code returns |
| --- | --- |
| It refused before writing anything | `{kind: 'BUSINESS_REJECTION', code: 'ACCESS_DENIED', effect: 'NONE'}` |
| The task was saved | `{kind: 'SUCCESS', value: {id: taskId}, effect: 'CONFIRMED'}` |
| The connection dropped, and it can't tell | `{kind: 'UNKNOWN_COMMIT', effect: 'UNKNOWN'}` |

A timeout doesn't prove that nothing was written. Return `UNKNOWN`, then use the original request key to find out through your service before trying again.

[All responses](specs/runtime.md#adapter-responses)

## 5. Read the result

Keep these two apart:

- **The extension's result**, such as `CREATED`, is only what the extension returned.
- **The write record** says what your service reported. This is the one to trust about a write.

[What the write record means](specs/runtime.md#write-evidence)

<a id="before-a-native-operation"></a>
## Decisions before an operation

You bind, prepare and run a decision in the same way. What you do with the answer matters most.

**Continue only** if the run completed, the answer is `ALLOW`, and the list of effects is empty.

**Stop** for everything else: `DENY`, a handled rejection, a failure, a bad result, a timeout, or a selected extension that can't be loaded.

**No extension turned on?** Continue as usual. But first be sure that there really is none, and not one that failed to load.

`ALLOW` doesn't mean that the operation succeeded. In your own transaction:

1. Keep the proposed input unchanged.
2. Check again the approval, the selection, the permissions and any data that could have changed.
3. Save, and report that result separately.

Leave time for this. If the operation must end by `D` and you need `R` for your own work, give the extension until `D - R` at most. If no time is left, stop. Pass the overall deadline to any nested work. After a cancellation or timeout, ignore late answers.

[Exact rules for decisions](specs/pre-operation-decisions.md#host-invocation-and-consistency-obligations)

## Several extensions as one unit

One request can need extensions at several moments, such as "create a check" and later "block until the check is done". [Mini-apps](mini-apps.md#look-inside) shows how to load, test and turn on such a set together.

## Preview and apply a reviewed change

Suppose someone wants to tag a selection of records. Show the exact additions before asking them to confirm. With the reviewed-effects SDK candidate:

1. Use `previewEffects` from `@keir/authoring/effect-preview`. Run the same artifact against a fresh authorized snapshot, binding writes to the simulation. Compare observed before and after values. Only a complete, current manual preview can become a plan.
2. Save the confirmed plan before dispatch. Pin what will run, who approved it, the exact targets and versions, and the intended changes. An incomplete or changed plan needs a new preview.
3. Use `runReviewedEffects` from `@keir/authoring/reviewed-effects`. Your `claim` callback records an original operation key before dispatch. In the native transaction, check the claim, current authority and record version. Save the change and its receipt together.
4. On interruption, read the original receipt or close its claim under the same transaction lock so a late write cannot commit. Pause while the result is uncertain. Resume only after an explicit decision, for targets the run has not started.

The SDK does not provide storage or grant permission. If your host cannot enforce those native guarantees, offer preview only. The installed [paper fixture](../examples/authoring/paper-review.test.mjs) demonstrates the callbacks, including lost-reply recovery. The [planned-task fixture](../examples/authoring/planned-tasks-collection.test.mjs) shows a separate read-only collection adapter. See [candidate compatibility and fixture checks](internal/user-defined-workflows.md#integrate-and-verify-a-host).

<a id="example-node-host"></a>
<a id="use-the-same-artifact-in-java"></a>
## Example hosts

The same model, artifact and cases run in both languages.

| | Run it | Read it |
| --- | --- | --- |
| **Node.js** | [Commands](quickstart.md#run-the-example) | [run.mjs](../examples/node-host/follow-up/run.mjs) |
| **Java** | [Commands](quickstart.md#run-in-java) | [FollowUp.java](../examples/node-host/follow-up/FollowUp.java) |

Both use simulated services. The first completed task gets a confirmed follow-up. The third shows an uncertain write: the run is `UNCERTAIN` and the write record is `UNKNOWN`.

In Java, you register `BoundEffectAdapter` values and pass a new `BoundEffectInvocation` for each run. Calls return a `CompletionStage`, the clock is a `LongSupplier`, and the request key stays an object.

For a full application, see [How Daymark uses Keir](https://github.com/rore/keir-demo-app/blob/main/docs/read-extension-lifecycle.md). If a coding assistant is doing the work, give it the [integration checklist](agents/host-integration-assistant.md).
