# Host semantics

The [application model](domain-model.md) says which events, data and operations exist. It does not say what they mean. A semantics document adds that meaning, so an authoring assistant can combine operations without guessing from their names.

For example, the inventory models declare `lot.mark` and a read `policy.get` that returns `restricted`. Only the [semantics document](../../examples/java-host/lot-verification/semantics.json) says that `restricted` is true for a lot that was marked. A mini-app that marks lots on arrival and blocks their release depends on that fact.

The document explains. It does not grant access, change a model or affect a running program. Write facts only: no suggested workflows, instructions to the assistant or expected answers.

## Format

The host supplies one JSON object for the current scope, with every condition already resolved. All fields are required, and no others are allowed.

| Field | Content |
| --- | --- |
| `format` | `keir-host-semantics/1`. |
| `version` | A positive whole number for the guarantees described here. Raise it when a guarantee changes. Keep it when only the wording changes. |
| `compatibleWith`, `incompatibleWith` | Earlier versions whose saved programs still get, or no longer get, the guarantees they were written for. Use `0` for programs saved before versions were recorded. |
| `domains` | The `{id, version}` of each model the document covers. |
| `events` | For each event: a `label`, `when` it runs, what it is `startedBy`, what the `input` identifies, what the host does with the `result`, and what is left behind when the program itself fails (`failure`). |
| `operations` | For each operation: a `label`, what it `does` and which object it `appliesTo`. |
| `fields` | The words for each field, keyed like `policy.get.restricted`. See below. |
| `relationships` | How one part shows up in another. See below. |
| `limits` | Other facts that restrict what can be combined. |

A `WRITE` operation also has `outcomes`: the business consequence of each [write receipt](runtime.md), `CONFIRMED`, `NONE` and `UNKNOWN`. A `CONFIRMED` write stays even if the program fails afterwards.

Labels and field words are read by people, because [the review of a program](#describe-a-program) is built from them. Each entry in `fields` has a `label`. Two parts are optional:

- `means`: what the name doesn't say, such as that notes with only spaces count as no notes. Don't say here how one step affects another. That belongs in `relationships`, so that a missing relationship stays visible.
- `values`: the words for each value. A Boolean used as a condition needs both, such as `{"true": "the lot is held", "false": "the lot is not held"}`.

Describe the input fields of each event, what comes with a decision, the arguments a program supplies, and the result fields of each operation. In the words for a result, `{title}` stands for the value the program supplied as `title`.

Each relationship has these fields:

| Field | Content |
| --- | --- |
| `kind` | `visibility`: what one part writes, another reads. `causality`: one part starts, or does not start, another. |
| `from`, `to` | An event or operation, or one of its input or result fields, such as `policy.get.restricted`. |
| `fact` | The guarantee itself. |
| `sameObject` | How the objects on both sides correspond. |
| `condition` | What must be true for it to hold. |
| `holds` | From when, and until when. |
| `otherwise` | Only for `visibility`, and required there: what the reading side finds when the write did not happen. |
| `during` | Optional. The one event whose program can make this link. |
| `readDuring` | Optional for `visibility`. The later event whose program can observe the write. |
| `match` | Optional. Pairs of arguments that must be equal, such as `{"title": "title"}`. |

To tie a link to one argument, name it in `from`. For example, `tasks.create.parentTaskId` applies only when a program supplies that argument.

## Check it

`readHostSemantics(document, entries)` in the [preparation packet](../agents/authoring-companion.md#stage-the-edition-3-preparation-packet) checks the document against the current catalog. It rejects unknown names and missing fields. It also returns the catalog an assistant may use, without the facts about anything it left out, and lists what nobody described. Show that list to the host's developers. `undescribedUse(programs, entries)` finds a program that uses something left out.

The check cannot find a false statement or a missing relationship. Test each relationship against the real host, including its failure case.

An undeclared guarantee is unknown. Omit a relationship when either endpoint or either named event is unavailable. For a visibility link, specify `during` if several events offer the write and `readDuring` if several offer the read. The reader checks each end against the authorized catalog before filtering out undescribed events. For `match`, the review requires equal fixed values for every named pair. Computed arguments alone cannot establish a match.

Earlier readers reject an unknown field. Upgrade the packet before publishing `readDuring`, or roll back the host and its pinned packet together.

## Describe a program

An assistant's own summary of a program can be wrong. [`review.mjs`](../../authoring/review.mjs) in the same packet describes the program from its source and this document instead. Neither the assistant nor the host writes that text. Both functions take an optional `names`, such as `{"UserId": {"u7": "Sam"}}`, to show a name instead of an exact ID.

- `reviewPrograms(programs, entries, semantics)` returns one rule per program: when it acts or refuses, the values it sets and leaves unset, what follows when a step fails, and what the other programs then find. If any part can't be described exactly, it returns a `problem` instead. Don't let a person confirm such a program.
- `alteredPrograms(programs, entries, semantics)` returns copies that each differ in one way: a refusal or action that never or always happens, or a condition, value or rejection handler that is left out. Run the examples against each copy. If every example still passes, no example shows that part of the rule.
- `changedExamples(saved, cases)` lists saved examples that changed or disappeared. Compare ordered actions, including their IDs and references, inputs and expected results. An omitted value differs from an explicit `null`. Show the list in the host's words before the person confirms. New examples are not listed.

Apply the [decision contract](pre-operation-decisions.md#decision-contract) when describing a handler. A business rejection blocks the operation even when the handler returns `ALLOW`. Only a completed decision can allow the host's own checks to continue.

First require the originals to pass. An example detects a change only when it gives a known result that contradicts its fixed expectation. Compilation failure, timeout and unknown observations provide no such evidence. Every `never` copy needs a demonstrated difference before the host can offer the proposal. For `always`, `condition`, `value` and `handler`, show each remaining gap. Distinguish examples that all passed on the copy from a check that could not finish.

The review describes one run of each program. It can't tell whether the program is what the person wanted.

## When the meaning changes

Save the `version` and a digest of the exact document with each proposal. The digest shows which text the author saw. A wording change affects only the digest.

`compareSemantics(savedVersion, document)` returns:

| Result | Meaning |
| --- | --- |
| `SAME`, `COMPATIBLE` | The saved program can keep running. |
| `INCOMPATIBLE` | The host must keep the old behavior or migrate the program before it releases the change. |
| `UNKNOWN` | The host has not decided. Review the program and declare the version one way or the other. |

Compare every version still in use. Include versions that are switched off but still serve existing work. Keir reports the result; the host decides what to do.
