# Host semantics

The [application model](domain-model.md) says which events, data and operations exist. It does not say what they mean. A semantics document adds that meaning, so an authoring assistant can combine operations without guessing from their names.

For example, the inventory models declare `lot.mark` and a read `policy.get` that returns `restricted`. Only the [semantics document](../../examples/java-host/lot-verification/semantics.json) says that `restricted` is true for a lot that was marked. A mini-app that marks lots on arrival and blocks their release depends on that fact.

The document explains. It does not grant access, change a model or affect a running program. Write facts only: no suggested workflows, instructions to the assistant or expected answers.

Describe the distinctions that could change a person's request. For example, having a due date is different from knowing its value, and ordering groups is different from sorting within them. State what the host fixes, what an extension can choose, and what a missing value means. Take the meaning from the native service and the authorized catalog. If the host does not expose a needed value or guarantee, describe the actual limit when it is known. Keep sample inputs and expected results in the example contract.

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

Labels and field words are read by people, because [the review of a program](#describe-a-program) is built from them. Each entry in `fields` has a `label`. Three parts are optional:

- `means`: what the name doesn't say, such as that notes with only spaces count as no notes. Don't say here how one step affects another. That belongs in `relationships`, so that a missing relationship stays visible.
- `values`: the words for each value. A Boolean used as a condition needs both, such as `{"true": "the lot is held", "false": "the lot is not held"}`.
- `contains`: phrases for membership, such as `{"true": "the lot is marked {#item}", "false": "the lot is not marked {#item}"}`. The field must be a list in every model that declares it. Supply both phrases, each with exactly one `{#item}`. Use a plural label for the default wording: “the lot's labels include …” or “the lot's labels do not include …”.

The review inserts the member once, using `values` for a known choice or quoting a text literal. In an operation result, `{item}` still names an argument. Inserted text is never expanded again. Update the reader before publishing `contains` because older readers reject unknown fields.

Describe the input fields of each event, what comes with a decision, the arguments a program supplies, and the result fields of each operation. In the words for a result, `{title}` stands for the value the program supplied as `title`. With [edition 4](../agents/keir-evaluation.md), also describe every declared output field of an evaluation, using the same `Entrypoint.field` keys.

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

The check cannot find a false statement or a missing relationship. Test a declared behavior and a nearby case where it does not hold against the real host, including failure cases for relationships. Verify what reaches the assistant in the authorized catalog and semantics: a guarantee available elsewhere in the application may be absent for the current scope.

An undeclared guarantee is unknown. Omit a relationship when either endpoint or either named event is unavailable. For a visibility link, specify `during` if several events offer the write and `readDuring` if several offer the read. The reader checks each end against the authorized catalog before filtering out undescribed events. For `match`, the review requires equal fixed values for every named pair. Computed arguments alone cannot establish a match.

Earlier readers reject an unknown field. Upgrade the packet before publishing `readDuring`, or roll back the host and its pinned packet together.

## Describe a program

An assistant's own summary of a program can be wrong. [`review.mjs`](../../authoring/review.mjs) in the same packet describes the program from its source and this document instead. Neither the assistant nor the host writes that text. Both functions take an optional `names`, such as `{"UserId": {"u7": "Sam"}}`, to show a name instead of an exact ID.

- `reviewPrograms(programs, entries, semantics)` returns one rule per program: when it acts or refuses, the values it sets and leaves unset, what follows when a step fails, and what the other programs then find. If any part can't be described exactly, it returns a `problem` instead. Don't let a person confirm such a program.
- `alteredPrograms(programs, entries, semantics)` returns copies that each differ in one way: a refusal or action that never or always happens, or a condition, value or rejection handler that is left out. If every example still passes on a copy, no example shows that part of the rule.
- `verifyExamples({ programs, cases, artifacts }, altered, host)` [runs the examples](#check-what-the-examples-show) on the originals and on each copy, and decides whether the proposal can be offered.
- `changedExamples(saved, cases)` lists saved examples that changed or disappeared. Compare ordered actions, including their IDs and references, inputs and expected results. An omitted value differs from an explicit `null`. Show the list in the host's words before the person confirms. New examples are not listed.

Apply the [decision contract](pre-operation-decisions.md#decision-contract) when describing a handler. A business rejection blocks the operation even when the handler returns `ALLOW`. Only a completed decision can allow the host's own checks to continue.

An evaluation review describes what the program returns, using the host's field labels. An optional view names the String output field used for placement and lists the fixed section IDs and labels in display order. The SDK saves this view as part of the checked source; the host applies it only to usable [evaluation results](host-model-binding.md#read-only-evaluation).

The review describes one run of each program. It can't tell whether the program is what the person wanted.

## Check what the examples show

`verifyExamples` first requires every original example to pass. Then it runs them on the altered copies. An example detects a change only when it gives a known result that contradicts its fixed expectation. A compilation failure, a timeout, a malformed report or an unknown observation proves nothing.

An evaluation example declares one evaluation invocation for its step and expects the complete output record. The observer reports the exact values and the matching `{step, entrypoint}`. A valid result with an unexpected value is a mismatch; failed or late evaluation is unavailable. The evaluation proposal is withheld when an altered result has not been distinguished by an example.

```js
const verdict = await verifyExamples({ programs, cases, artifacts }, alteredPrograms(programs, entries, semantics), {
  async run({ programs, artifacts, scenario, altered }) {
    // Fix what must run, and what it must show, before anything runs.
    const { initial, actions, expected } = scenario, bundle = admit(programs, artifacts);
    const fixed = { bundleDigest: bundle.bundleDigest, caseDigest: digest(scenario), rows: expected };
    // The observer gets the case identity, but not the expected rows. It returns the identities of what it really ran.
    const { bundleDigest, caseDigest, rows, invocations } = await observe(bundle, { initial, actions, caseDigest: fixed.caseDigest });
    return { outcome: compareMiniApp(fixed, { bundleDigest, caseDigest, rows }), rows, invocations };
  },
  compile: (copies, expires) => compileTogether(copies, expires),
  check(error) { if (error ? isStop(error) : cancelled()) throw error ?? new Error('Stopped.'); },
});
```

The host keeps its authority. It resolves the trusted definitions, compiles, admits each set of artifacts, runs each example in isolation, and compares the rows with [`compareMiniApp`](mini-app.md#compare-a-fixed-case) or its Java equivalent. Compute the expected bundle and case identities yourself before the run. Never copy them from the observation, and never pass `expected` to the code that runs the example.

| Callback | Contract |
| --- | --- |
| `run` | Returns `outcome`, the `rows` that were compared and `invocations`. The outcome must be the one that these rows and the expected facts give. Otherwise the report is malformed. `invocations` lists `{step, entrypoint}` for every rule that ran, and is empty when none did. Leave it out if nothing records this. Then every example runs on every copy. |
| `compile` | Returns one artifact for each copy, in order, or `null` for a copy that did not compile. `expires` is on the `performance.now()` clock. The [batch launcher](../../compiler-java/README.md#compile-several-sources-in-one-process) compiles all copies in one process. If the call fails, no copy counts as tested. |
| `check` | Called before each copy, and with the error when `run` or `compile` fails. Throw to stop, for example after a cancellation. If it returns, the error only means that this result is missing. |

An error or a malformed report ends the check of that copy, so no later example can count for it. After a valid unknown result, a later example can still detect the copy.

The copies share a budget of 60 seconds, including compilation. When it runs out, no other example starts and a late result is dropped. Up to three copies run at once. Change these with `limitMs` and `workers`. The host bounds a single run.

| `status` | Meaning for the host |
| --- | --- |
| `FAILED` | `failures` lists each example that gave another known result. Don't offer the proposal. |
| `UNAVAILABLE` | The original example at index `at` gave no usable result. Without `at`, a `never` copy could not be tested. Don't offer the proposal. |
| `UNPROVED` | Every example still passes when an action or a refusal never happens. Don't offer the proposal. |
| `PASSED` | The proposal can be offered. Show each of the `gaps`. |

A gap has the `kind`, `rule` and `what` of its copy. If the host supplies a `copyId` on a copy, the gap includes it too. Use a distinct ID for each copy when matching gaps across checks of the same programs. Two copies can have the same wording. `checked` is `true` when every example passed on the copy, so another example can close the gap. It is `false` when the check could not finish.

## When the meaning changes

Save the `version` and a digest of the exact document with each proposal. The digest shows which text the author saw. A wording change affects only the digest.

`compareSemantics(savedVersion, document)` returns:

| Result | Meaning |
| --- | --- |
| `SAME`, `COMPATIBLE` | The saved program can keep running. |
| `INCOMPATIBLE` | The host must keep the old behavior or migrate the program before it releases the change. |
| `UNKNOWN` | The host has not decided. Review the program and declare the version one way or the other. |

Compare every version still in use. Include versions that are switched off but still serve existing work. Keir reports the result; the host decides what to do.
