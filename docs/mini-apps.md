# Mini-apps: extensions that work together

A **mini-app** is a set of extensions that together do one job. Each extension runs at its own moment. The application checks, approves and turns on the whole set as one unit.

The first half of this page is for everyone. [Look inside](#look-inside) is for developers.

## Why one extension isn't always enough

An extension runs at one moment, such as "after a task is saved" or "before a task is completed". Many requests need more than one moment. Take a team that lends out cameras:

> We lend out cameras. When someone adds a task tagged loan, create a linked task called Return check and assign it to Sam. Don’t let anyone complete the loan until the return check is done. Once the loan is completed, create a task called Clean and reshelve.

This request needs three extensions:

| Moment | What the extension does |
| --- | --- |
| After a loan is added | Create **Return check** |
| Before a loan is completed | Block it while **Return check** is open |
| After a loan is completed | Create **Clean and reshelve** |

Any one of them alone would be useless or even harmful. If only the second one were turned on, there would be no check to finish, so no loan could ever be completed. That's why they belong together.

## See it happen

These screens show a real session in [Daymark](https://github.com/rore/keir-demo-app), a task-management demo built with Keir. A real AI model wrote the extensions.

**1. One request, one proposal.** The user sends the message above. The assistant works out which moments it needs and writes an extension for each one.

![One proposal with three parts: after a task is saved, before a task is completed, and after a task is completed.](images/daymark-walkthrough/mini-app-01-proposal.png)

**2. The examples test the whole story.** The application runs the three extensions on made-up data, in the order in which things would really happen.

![Two examples, both matched. The first follows a loan through all four steps.](images/daymark-walkthrough/mini-app-02-examples.png)

**3. The user approves the set and turns it on.** No extension in the set can be turned on without the others.

**4. The extensions do their work.** Someone adds a loan, and **Return check** appears. Trying to complete the loan too early is blocked:

![Daymark says that the task stayed open and shows the extension's message.](images/daymark-walkthrough/mini-app-04-blocked.png)

After **Return check** is done, the loan can be completed, and **Clean and reshelve** appears.

![The loan and Return check are completed, and Clean and reshelve is open.](images/daymark-walkthrough/mini-app-05-finished.png)

The [full walkthrough](https://github.com/rore/keir-demo-app/blob/main/docs/team-walkthrough.md) shows every step.

## How it works

- **The extensions never call each other.** Each one reads and changes the application's data through the operations it was given. Here, the first extension creates a linked task, and the second one reads that task's status.
- **The application decides when each one runs.** Keir doesn't add a workflow engine or a schedule.
- **Each extension keeps its own limits.** For example, an extension that runs before an action can only allow or block it.
- **The set is exact.** If any extension in it changes, it's a different mini-app and needs new checks and a new approval.

The camera loan is only an example. In an inventory system, one extension could mark a batch for inspection when it arrives, and another could block its release until the mark is gone.

## Look inside

This half shows what a developer needs to support mini-apps. You should know how a single extension works first. See [Inside Keir](inside-keir.md).

In a Node.js application, the [authoring SDK](../authoring-sdk/README.md) does the compiling, loading, comparing and approving described here. You still declare how the parts connect, run the examples and call each extension at its moment.

### Each extension is compiled separately

There is no special "mini-app language". Each part is an ordinary extension with its own source and its own model. This is the one that blocks the loan, as the assistant wrote it, shown here as YAML:

```yaml
language: keir/5
domain: {id: daymark.shared-before-complete.team, version: '1', fingerprint: 'sha256:28d11fb0fbbc6dc6d514e99382260e13d6f5ec37914e00a72e66f5aa3d6ce8cd'}
entrypoint: TaskBeforeComplete
name: loan-return-gate
steps:
  - id: isLoan
    let: {cel: "'loan' in input.tags"}
  - id: linked
    call: tasks.linkedTask
    when: isLoan
    args:
      parentTaskId: {cel: input.taskId}
      originEventId: {cel: input.creationEventId}
  - id: linkedDone
    let: {cel: "isLoan ? linked.status == 'COMPLETED' : true"}
return:
  record:
    decision: {cel: "linkedDone ? 'ALLOW' : 'DENY'"}
    message: {cel: "linkedDone ? '' : 'Complete Return check before completing this loan.'"}
```

`tasks.linkedTask` is an operation that Daymark offers. Your application would offer its own.

### The application explains how the parts connect

An assistant can't guess that a task created by one extension can be read by another. The application states it in the `relationships` part of its [semantics document](specs/host-semantics.md). In Daymark, one of them says, in short:

| | |
| --- | --- |
| **From** | `tasks.create.parentTaskId` |
| **To** | `tasks.linkedTask.status` |
| **Fact** | The status is `OPEN` while the linked task is open, and `COMPLETED` once it's completed |
| **Otherwise** | If the linked task wasn't created, it can't be looked up, and the waiting task stays open |

Keir doesn't check that the statement is true. The application has to keep that promise.

### A manifest names the exact set

The manifest lists each moment with the hash of its compiled extension. This is the one for the camera loan, spread over several lines here to make it easier to read:

```json
{
  "format": "keir-mini-app/1",
  "hooks": {
    "TaskBeforeComplete": "sha256:cf3890cea3514b869444d57a7b935d83eaa373f6bb6879fb196586b1df325c88",
    "TaskCompleted": "sha256:391221b65202e82b9f6123cab13dafaa6d8f68d3386a73d7b7ea64fb1407d1dd",
    "TaskCreated": "sha256:896335270088ffc14a4639c9ec103aa554fcfb0c85510638e6d3d9257c4d3b50"
  }
}
```

A set can have one to eight extensions, with one per moment.

### Load it as a unit

`prepareMiniApp` takes the manifest, the compiled extensions and the [bound model](specs/host-model-binding.md) of each one:

```javascript
import { prepareMiniApp } from '@keir/runtime-node/mini-app';

const { bundleDigest, hooks } = prepareMiniApp(manifestBytes, artifacts, models);
```

It checks every extension against the manifest and its model. If one is missing, changed or in the wrong place, the call throws and you get nothing. Otherwise you get:

- **`bundleDigest`**, which identifies this exact set. Attach approvals and test results to it.
- **`hooks`**, with a prepared extension for each moment. When the moment comes, run `hooks.TaskBeforeComplete` with `invokeProgram`, like any other extension.

In Java, call `MiniApp.prepare(manifestBytes, artifacts, models)`.

### Test the story, not just the parts

Write down what should happen at each step **before** you run anything. Then run the steps against test data and compare:

```javascript
import { compareMiniApp } from '@keir/runtime-node/mini-app';

const result = compareMiniApp(
  { bundleDigest, caseDigest, rows: expected },
  { bundleDigest, caseDigest, rows: observed },
);
```

An expected row says what you should see after a step. An observed row says what you did see:

```javascript
// expected
{ step: 'loanBlocked', facts: { status: 'OPEN', message: 'Complete Return check before completing this loan.' } }
// observed
{ step: 'loanBlocked', state: 'KNOWN', facts: { status: 'OPEN', message: 'Complete Return check before completing this loan.' } }
```

| Result | Meaning |
| --- | --- |
| `PASS` | Every step matched |
| `FAIL` | A step differed. `row` says which one, counting from 0 |
| `INCONCLUSIVE` | A step's result isn't known, so nothing is proven |
| `REJECT` | The two sides don't describe the same set and test, or the data is malformed |

Your application runs the steps and collects the facts. Keir only compares them.

### What your application still does

| Your application | Why |
| --- | --- |
| Runs the right extension at the right moment | A manifest has no order |
| Checks permissions, and approves and turns on the set | Loading a set doesn't allow it to do anything |
| Decides which version applies to records that already exist | Otherwise a loan could start under one version and finish under another |
| Decides what happens when one part fails | Loading is all or nothing, but running isn't. If a later extension fails, the earlier changes stay |

[How Daymark does this](https://github.com/rore/keir-demo-app/blob/main/docs/read-extension-lifecycle.md#team-projects) is a complete example.

### Run one yourself

The [Java inventory example](../examples/java-host/README.md#run-the-two-hook-inventory-fixture) needs no AI and no Daymark. One extension marks a batch when it arrives, and another blocks its release. The example then leaves the mark out on purpose and shows that the test fails.

**Reference:** [Mini-app contract](specs/mini-app.md) · [Host semantics](specs/host-semantics.md) · [Decisions before an operation](specs/pre-operation-decisions.md)
