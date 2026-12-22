# Inside Keir

This page explains how Keir works, for developers. It follows one real rule through the four parts of Keir and links to the exact rules for each part.

If you're new here, read [How Keir works](guided-tour.md) first.

| Part | What it is | Who writes it |
| --- | --- | --- |
| [Model](#1-the-model-what-the-app-offers) | What the app offers to rules | The app's developers |
| [Source](#2-the-source-the-rule-itself) | The rule | An AI assistant, or a person |
| [Compiler](#3-the-compiler-checking-the-rule) | Checks the source against the model and produces an **artifact** | Keir |
| [Runtime](#4-the-runtime-running-the-rule) | Runs the artifact inside the app | Keir |

The app that uses Keir is called the **host**.

## 1. The model: what the app offers

The model is a JSON file. It's also called the **domain capability model**, or **DCM**. It lists:

- **Entrypoints:** the moments when a rule can run, such as "a task was completed", with the data the rule receives and must return.
- **Capabilities:** the operations a rule may call. Each one is marked `READ` or `WRITE`.
- **Types:** the shape of the data. A project ID and a task ID have different types, so a rule can't mix them up.

Here is one capability from the [example model](../examples/node-host/follow-up/dcm.json), shortened:

```json
"tasks.create": {
  "effect": "WRITE",
  "parameters": {
    "actorId":   { "type": "UserId",    "binding": "host" },
    "projectId": { "type": "ProjectId", "binding": "agent" },
    "title":     { "type": "String",    "binding": "agent" }
  }
}
```

Look at `binding`. The rule supplies the `agent` values. The app supplies the `host` values, and the rule can't see or change them. That's why a rule can't act as another user.

Every model has a **fingerprint**, a hash of its content. If the model changes, so does the fingerprint.

**Exact rules:** [Model](specs/domain-model.md) · [Calculating a fingerprint](model-fingerprint.md)

## 2. The source: the rule itself

This is the complete rule for "when a task in this project is completed, create a follow-up":

It's a simpler version of the rule in [How Keir works](guided-tour.md): it checks the project instead of a tag.

```yaml
language: keir/2
domain: {id: sample.tasks, version: '4', fingerprint: 'sha256:a8d4195bb72f78a1140f88f5a74ad29294beddacb9a96a18e837bd8bada757d6'}
entrypoint: TaskCompleted
name: follow-up-in-selected-project
steps:
  - id: eligibleProject
    let: {literal: 'project1', type: ProjectId}
  - id: source
    call: tasks.get
    args:
      taskId: {cel: input.taskId}
  - id: eligible
    let: {cel: 'source.status == "COMPLETED" && source.projectId == eligibleProject'}
  - id: created
    call: tasks.create
    when: eligible
    args:
      projectId: {cel: eligibleProject}
      title: {literal: 'Follow up'}
return:
  record:
    status: {cel: 'eligible ? "CREATED" : "NO_OP"'}
```

Read it from top to bottom:

1. **The header** names the model, with its fingerprint, and the moment the rule runs.
2. **The steps** run in order. A step either works out a value (`let`) or calls the app (`call`).
3. **`when`** makes a call conditional. Here, the task is created only if `eligible` is true.
4. **`return`** is what the rule reports back.

`literal` is a fixed value. The parts marked `cel` are small expressions in [CEL](https://cel.dev), an existing expression language. Keir allows a limited set of it.

There are no loops, imports or network calls. A rule has at most 8 steps, 4 calls and 1 write.

**Exact rules:** [Language](specs/language.md) · [Expressions](specs/workflow-expressions.md)

## 3. The compiler: checking the rule

The compiler takes the source and the model. It checks that:

- the rule was written for exactly this model
- every operation exists and is allowed at this moment
- every value has the right type
- each step uses only values that are available by then
- the rule stays within the limits

If something is wrong, it reports the first problem and produces nothing. If all is well, it produces the **artifact**: the compiled rule.

With the same compiler version, the same source and model always give exactly the same artifact, byte for byte. So an app can approve one artifact and later be sure that it's running that one and no other.

The compiler is needed only when a rule is created or changed, not when it runs.

**Exact rules:** [Compiler and artifacts](specs/compiler-artifact.md), including which versions work together

## 4. The runtime: running the rule

The runtime is a library inside the app. There is one for Java and one for Node.js, and both run the same artifact. The app uses it in three steps:

1. **Bind:** connect each capability in the model to real code in the app.
2. **Prepare:** load the approved artifact.
3. **Run:** pass in the event's data, the user and a deadline.

The runtime carries out the steps and calls the app's code when the rule asks for it. The app's code checks permissions and does the work.

### What comes back

The app gets the rule's own result, plus a record of what happened to any write:

| Write | Meaning |
| --- | --- |
| `CONFIRMED` | It happened. |
| `NONE` | The app tried, and nothing was changed. |
| `UNKNOWN` | The app can't tell, for example after a timeout or a lost connection. |

If the rule never asked for a write, there is no record.

`UNKNOWN` matters. Trying again could create the same task twice, so Keir never retries by itself. The app has to check first.

**Exact rules:** [Runtime](specs/runtime.md) · [Java and Node.js API](specs/host-model-binding.md)

## Two kinds of rules

| | Before saving | After saving |
| --- | --- | --- |
| **What it can do** | Read, then allow or block | Read, then make one change at most |
| **If it fails** | The app doesn't save | The original save stays |
| **Example** | Require notes | Create a follow-up |

**Exact rules:** [Decisions before saving](specs/pre-operation-decisions.md)

## What Keir leaves to the app

Keir doesn't store anything, check permissions, talk to an AI or decide which rules are on. The app does all of that. It should also try each new rule on examples before anyone approves it.

[Add Keir to your app](embedding.md) covers this side.

## Words you'll meet in the reference

| Word | Meaning |
| --- | --- |
| Host | The app that uses Keir |
| DCM or model | The file that says what the app offers |
| Capability | One operation a rule may call |
| Entrypoint or hook | A moment when a rule can run |
| Artifact | A compiled rule |
| Adapter | The app's code behind a capability |
| Receipt | The record of what happened to a write |
| Digest or fingerprint | A hash that identifies exact content |

## Next

[Run this rule yourself](quickstart.md), then change it.
