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
| `events` | For each event: `when` it runs, what it is `startedBy`, what the `input` identifies, and what the host does with the `result`. |
| `operations` | For each operation: what it `does` and which object it `appliesTo`. |
| `relationships` | How one part shows up in another. See below. |
| `limits` | Other facts that restrict what can be combined. |

A `WRITE` operation also has `outcomes`: the business consequence of each [write receipt](runtime.md), `CONFIRMED`, `NONE` and `UNKNOWN`. A `CONFIRMED` write stays even if the program fails afterwards.

Each relationship has these fields:

| Field | Content |
| --- | --- |
| `kind` | `visibility`: what one part writes, another reads. `causality`: one part starts, or does not start, another. |
| `from`, `to` | An event or operation, or one of its input or result fields, such as `policy.get.restricted`. |
| `fact` | The guarantee itself. |
| `sameObject` | How the objects on both sides correspond. |
| `condition` | What must be true for it to hold. |
| `holds` | From when, and until when. |

## Check it

`readHostSemantics(document, entries)` in the [preparation packet](../agents/authoring-companion.md#stage-the-edition-3-preparation-packet) checks the document against the current catalog. It rejects unknown names and missing fields. It also returns the catalog an assistant may use, and lists what it left out because nobody described it. Show that list to the host's developers. `undescribedUse(programs, entries)` finds a program that uses something left out.

The check cannot find a false statement or a missing relationship. Test each relationship against the real host, including its failure case.

An undeclared guarantee is unknown. The assistant must name the gap instead of promising the behavior.

## When the meaning changes

Save the `version` and a digest of the exact document with each proposal. The digest shows which text the author saw. A wording change affects only the digest.

`compareSemantics(savedVersion, document)` returns:

| Result | Meaning |
| --- | --- |
| `SAME`, `COMPATIBLE` | The saved program can keep running. |
| `INCOMPATIBLE` | The host must keep the old behavior or migrate the program before it releases the change. |
| `UNKNOWN` | The host has not decided. Review the program and declare the version one way or the other. |

Compare every version still in use. Include versions that are switched off but still serve existing work. Keir reports the result; the host decides what to do.
