# Inside Keir

This page explains how Keir works, for developers. It follows one real extension through the parts of Keir and links to the full reference for each part.

If you're new here, start with the [README](../README.md) and the [guided tour](guided-tour.md).

| Part | What it is | Who writes it |
| --- | --- | --- |
| [Model](#1-the-model-what-the-app-offers) | What the app offers to extensions | The app's developers |
| [Source](#2-the-source-the-extension-itself) | The extension | An AI assistant |
| [Compiler](#3-the-compiler-checking-the-extension) | Checks the source against the model and produces an **artifact** | Keir |
| [Runtime](#4-the-runtime-running-the-extension) | Runs the artifact inside the app | Keir |

The app that uses Keir is called the **host**.

## 1. The model: what the app offers

The model is a JSON file. It's also called the **domain capability model**, or **DCM**. It lists:

- **Entrypoints:** the moments when an extension can run, such as "a task was completed", with the data the extension receives and must return.
- **Capabilities:** the operations an extension may call. Each one is marked `READ` or `WRITE`.
- **Types:** the shape of the data. A project ID and a task ID have different types, so an extension can't mix them up.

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

Look at `binding`. The extension supplies the `agent` values. The app supplies the `host` values, and the extension can't see or change them. That's why an extension can't act as another user.

Every model has a **fingerprint**, a hash of its content. If the model changes, so does the fingerprint.

**Reference:** [Model](specs/domain-model.md) · [Calculating a fingerprint](model-fingerprint.md)

## 2. The source: the extension itself

This is the complete extension for "when a task in this project is completed, create a follow-up":

It's a simpler version of the extension in the [guided tour](guided-tour.md): it checks the project instead of a tag.

```yaml
language: keir/3
domain: {id: sample.tasks, version: '4', fingerprint: 'sha256:f4e042f7c6aae24aa0a95e89ba2dd0f369e5e3ba5aebe76a2802f3c2131a62d5'}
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

1. **The header** names the model, with its fingerprint, and the moment the extension runs.
2. **The steps** run in order. A step either works out a value (`let`) or calls the app (`call`).
3. **`when`** makes a call conditional. Here, the task is created only if `eligible` is true.
4. **`return`** is what the extension reports back.

`literal` is a fixed value. The parts marked `cel` are small expressions in [CEL](https://cel.dev), an existing expression language. Keir allows a limited set of it.

An extension can also have **settings**: values that people can change without a new program, such as a list of projects or words. See [Settings](specs/configured-settings.md).

There are no loops, imports or network calls. An extension has at most 8 steps, 4 calls and 1 write.

**Reference:** [Language](specs/language.md) · [Expressions](specs/workflow-expressions.md)

## 3. The compiler: checking the extension

The compiler takes the source and the model. It checks that:

- the extension was written for exactly this model
- every operation exists and is allowed at this moment
- every value has the right type
- each step uses only values that are available by then
- the extension stays within the limits

If something is wrong, it reports the first problem and produces nothing. If all is well, it produces the **artifact**: the compiled extension.

With the same compiler version, the same source and model always give exactly the same artifact, byte for byte. So an app can approve one artifact and later be sure that it's running that one and no other.

The compiler is needed only when an extension is created or changed, not when it runs.

**Reference:** [Compiler and artifacts](specs/compiler-artifact.md), including [which formats go together](specs/compiler-artifact.md#source-and-artifact-identity)

## 4. The runtime: running the extension

The runtime is a library inside the app. There is one for Java and one for Node.js, and both run the same artifact. The app uses it in three steps:

1. **Bind:** connect each capability in the model to real code in the app.
2. **Prepare:** load the approved artifact.
3. **Run:** pass in the event's data, the user and a deadline.

The runtime carries out the steps and calls the app's code when the extension asks for it. The app's code checks permissions and does the work.

### What comes back

The app gets the extension's own result, plus a record of what happened to any write:

| Write | Meaning |
| --- | --- |
| `CONFIRMED` | It happened. |
| `NONE` | The app tried, and nothing was changed. |
| `UNKNOWN` | The app can't tell, for example after a timeout or a lost connection. |

If the extension never asked for a write, there is no record.

`UNKNOWN` matters. Trying again could create the same task twice, so Keir never retries by itself. The app has to check first.

**Reference:** [Runtime](specs/runtime.md) · [Java and Node.js API](specs/host-model-binding.md)

## Three kinds of extensions

| | Before saving | After saving | While reading |
| --- | --- | --- | --- |
| **What it can do** | Read, then allow or block | Read, then make one change at most | Work out a result for one record |
| **If it fails** | The app doesn't save | The original save stays | The app shows that the record couldn't be checked |
| **Example** | Require notes | Create a follow-up | Put a task in a section of a view |

The third kind isn't in a release yet, and neither are settings.

Some requests need several kinds, or several moments. Then the app can treat a set of extensions as one unit. See [Mini-apps](mini-apps.md).

**Reference:** [Decisions before saving](specs/pre-operation-decisions.md) · [Read-only evaluation](specs/host-model-binding.md#read-only-evaluation)

## What the app provides

The app keeps everything else: its data, permissions and services, the authoring assistant, simulation, the review and activation flow, and storage.

[Embed Keir](embedding.md) covers this side.

## Words you'll meet in the reference

| Word | Meaning |
| --- | --- |
| Host | The app that uses Keir |
| DCM or model | The file that says what the app offers |
| Capability | One operation an extension may call |
| Entrypoint or hook | A moment when an extension can run |
| Artifact | A compiled extension |
| Adapter | The app's code behind a capability |
| Evaluation | An extension that works out a result while the app reads. It changes nothing |
| Receipt | The record of what happened to a write |
| Digest or fingerprint | A hash that identifies exact content |

## Next

[Run this extension yourself](quickstart.md), then change it.
