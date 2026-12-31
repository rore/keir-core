# Keir source and expressions

A Keir source document describes one extension. It names the moment when the extension runs, the steps it takes and what it returns. The compiler checks the document against the application's [model](domain-model.md).

For a line-by-line example, start with [Inside Keir](../inside-keir.md#2-the-source-the-extension-itself). This page has the exact rules. [Expression rules](workflow-expressions.md) covers lists, optional values, numbers and time.

## Source document

The compiler accepts UTF-8 JSON or [restricted YAML](compiler-artifact.md#input-encodings). Every object accepts only the fields listed here, and field names are unique.

| Field | Meaning |
| --- | --- |
| `language` | `keir/3`, or `keir/5` for an extension with [settings](configured-settings.md) or [text matching](review-text.md). It must fit the model's format. See [which formats go together](compiler-artifact.md#source-and-artifact-identity). |
| `domain` | Exactly `id`, `version` and `fingerprint`. The first two equal the model's domain fields. The fingerprint is the model's [canonical digest](compiler-artifact.md#canonical-bytes-and-digest-rules): `sha256:` plus 64 lowercase hexadecimal digits. |
| `entrypoint` | The ID of a declared [entrypoint](domain-model.md#entrypoints). It sets the input and output records and which calls are allowed. |
| `name` | A label matching `[a-z][a-z0-9-]{0,63}`. |
| `params` | Required if the model has settings, otherwise not allowed. Exactly `{type, defaults}`. See [settings](configured-settings.md#declare-and-compile). |
| `steps` | An ordered list of one to eight steps. |
| `return` | Exactly `{record: {field: binding, ...}}`, with every required field of the entrypoint's output record. Optional scalar fields can be left out. |

All fields are required, except as noted for `params`.

Step IDs, argument names and output field names match `[A-Za-z][A-Za-z0-9]{0,63}`. Step IDs are unique within the document. A step ID can't be `input`, a [reserved word](domain-model.md#identifiers), a built-in type name or the name of a type in the model. If the model has settings, it also can't be `params`. Entrypoint and capability IDs match `[A-Za-z][A-Za-z0-9.]{0,99}`.

## Steps and data flow

| Step | Fields and behavior |
| --- | --- |
| Work out a value | `{id, let}`. Evaluates the [binding](#bindings) in `let` and names its result with `id`. The result is a scalar or a bounded list. A `let` always runs. |
| Call an operation | `{id, call, args}`, with optional `when` and `onError`. `call` names a capability. `args` supplies its `agent` parameters by name. Leave out an optional argument by leaving out its key, and use `{}` when there are none. |

An expression can use `input`, earlier `let` values and the results of earlier calls that always run. If the model has settings, it can also use `params`. It can't see values that the host protects, event metadata or the request key. The compiler reports a reference to a later step, the step itself or anything else that isn't available as `DATAFLOW_UNAVAILABLE`.

### Guards

`when` names an earlier `let` of type `Boolean`. It takes a step ID, not an expression. If the value is false, the call is skipped: its arguments and handlers aren't evaluated.

The result of a guarded call exists only if the guard was true, so using it needs proof. Write `g ? r.field : fallback`, where `g` is the exact step ID in the call's `when`:

```yaml
- id: needsCheck
  let: {cel: input.needsCheck}
- id: approval
  call: approvals.get
  when: needsCheck
  args: {claimId: {cel: input.claimId}}
- id: approved
  let: {cel: "needsCheck ? approval.status == 'APPROVED' : true"}
```

- Only the exact ID counts as proof. Another step with the same value, `g == true`, `g && other`, a negation and a constant don't.
- The proof covers the true branch and everything nested in it. It ends with the expression. A call's own `when` proves nothing for its arguments or handlers.
- An optional field needs both proofs: `g ? (has(r.note) ? r.note : "") : ""`.
- Only scalar fields can be read this way. A guarded record as a whole, its list fields, and conditionals that return a record or list aren't supported.

Missing proof is reported as `DATAFLOW_UNAVAILABLE`, and an unsupported record or list form as `CEL_POLICY_DENIED`.

Arguments and handlers are evaluated before their own call, so neither sees its result. A `let` built from a valid conditional is an ordinary value that later steps can use freely.

### Handling a business rejection

`onError` maps one to 16 of the capability's declared error codes to return records. Each has the same shape as the root `return`. Codes match `[A-Z][A-Z0-9_]{0,63}`.

When the operation rejects a call with a declared code, the extension ends. Later steps and the root `return` don't run. If a handler matches the code, its record becomes the result, but the outcome is still a rejection. A handler can't make calls. It also can't catch invalid data, limits, temporary failures or an unknown write. See [adapter responses](runtime.md#adapter-responses).

### Call and write limits

An extension has at most four calls. An extension that runs after an event has at most one write. A decision or a read-only evaluation has none. The compiler counts every call in the source, including calls behind a false guard and calls that could never both run. The model can [lower these limits](domain-model.md#call-and-write-policy).

A decision's return record contains a `decision` of `ALLOW` or `DENY`. `ALLOW` lets the host continue its own checks. It doesn't mean that anything was saved. See [pre-operation decisions](pre-operation-decisions.md).

## Bindings

A `let`, a call argument, a handler field and a return field all take a binding. A binding has exactly one of these forms:

| Form | Meaning |
| --- | --- |
| `{literal: true}` or `{literal: "Follow up"}` | A Boolean or a String. Where an enum is expected, a String literal can name one of its members. |
| `{literal: "project1", type: ProjectId}` | A fixed value of a nominal String type from the model. |
| `{literal: "10", type: Integer}` or `{literal: "0.075", type: Decimal}` | A number, written as a [canonical string](domain-model.md#numeric-values). Without `type`, `"10"` is a String. A JSON or YAML number such as `{literal: 10}` is invalid. |
| `{cel: input.taskId}` | A [CEL](https://cel.dev) expression. Its result is a scalar or a declared bounded list of the expected type. |

A String literal can be empty and has at most 256 UTF-8 bytes. A CEL expression has at most 512.

`type` gives a fixed string its business type. It doesn't grant access to the thing it names, and it can't convert a String worked out at run time. An unknown type, or one that isn't nominal or numeric, is reported as `NOMINAL_MISMATCH` at the binding's `/type`. A valid nominal type that doesn't fit is reported at `/literal`. Supplying a value for a protected argument is reported as `HOST_BINDING_OVERRIDE`.

## Types and CEL bridge

The model's [types](domain-model.md#types) are scalars, bounded lists of scalars, and records. An expression can read a record's fields and produce a scalar or a declared list. It can't build a record or a list.

### What an expression can use

| Kind | Allowed |
| --- | --- |
| Values | Boolean, String and Integer constants, names that are in scope, and declared fields |
| Logic | `!`, `&&`, <code>&#124;&#124;</code> and `?:` with branches of the same scalar type |
| Comparison | `==` and `!=` on Boolean, String, nominal, enum, Integer and Decimal values; `==` and `<` on Timestamps; `<`, `<=`, `>` and `>=` on numbers |
| Text | `+` on two plain Strings. In `keir/5`, also [`contains` and `matchesAny`](review-text.md) |
| Lists | [`value in list` and `size(list)`](workflow-expressions.md#bounded-scalar-lists) |
| Optional fields | [`has(record.field)`](workflow-expressions.md#optional-fields-and-arguments) |
| Numbers | [Exact arithmetic, conversions and explicit rounding](workflow-expressions.md#numeric-arithmetic-and-rounding) |
| Time | [`timestamp("…")`, `duration("…")` and Timestamp plus Duration](workflow-expressions.md#timestamps-and-elapsed-durations) |

Everything else is rejected, including CEL's other operators, functions, conversions and list macros. The compiler checks the parsed and typed expression, not its spelling.

### Types are exact

- Two nominal types never mix, even though both are strings. A plain String never becomes a nominal value or an enum member.
- An enum can be compared with the same enum or with a String literal that names a member. Assigning an enum needs an enum value, a member literal, or a conditional whose branches are either.
- That literal rule applies only inside the expression being checked. `let: {literal: "DONE"}` makes a String, and a later step can't use it as an enum.
- Integer and Decimal don't mix. Convert with `toDecimal` or `toInteger`.
- An omitted optional value is absent. `null` is invalid. Zero, `false` and the empty String are present.

Joining Strings keeps the text exactly. An intermediate String can reach 8,192 UTF-8 bytes, but a result is limited to 256.

The [descriptor bridge](compiler-artifact.md#descriptortype-bridge) says how these types map to CEL and protobuf.

## Numeric syntax and types

Integer constants are ordinary decimal numbers with an optional minus sign, within the signed 64-bit range. Hexadecimal, leading zeros, unsigned suffixes, fractions and exponents are rejected. Write a Decimal as a typed literal or as `decimal("12.5")`. `decimal` accepts one literal String, never a computed one.

```yaml
- id: rate
  let: {literal: '0.075', type: Decimal}
- id: amount
  let: {cel: 'multiplyRounded(input.subtotal, decimal("1") - rate, 2, "HALF_EVEN")'}
```

Here the model declares `input.subtotal` as Decimal. `1 == decimal("1")` and `g ? 1 : decimal("1")` fail the type check, because nothing is converted silently.

## Diagnostics and conformance

If anything is wrong, the compiler reports the first problem and produces no artifact. It checks the document's shape, the model's identity, names, references, literals and call counts first. Then it checks expressions in step order: a call's arguments by name, then its handlers by code and field name. Return fields come last. All sorting is in ASCII order.

| Problem | Code and path |
| --- | --- |
| `when` names a call or a later step | `DATAFLOW_UNAVAILABLE` at `/source/steps/<index>/when` |
| `when` names a `let` that isn't Boolean | `TYPE_MISMATCH` |
| A second possible write | `BUDGET_EXCEEDED` |
| A write where the entrypoint allows none | `ENTRY_GRANT_DENIED` |
| CEL that doesn't parse or has a type error | `TYPE_MISMATCH` |
| Valid CEL that Keir doesn't allow | `CEL_POLICY_DENIED` |

See [all diagnostics](compiler-artifact.md#diagnostics) and [limits](runtime.md#limits).

## Example source

| Extension | Source and model | Shows |
| --- | --- | --- |
| Follow-up | [Source](../../examples/node-host/follow-up/source.yaml) · [Model](../../examples/node-host/follow-up/dcm.json) | A read, a guard and one write after an event |
| Decision | [Source](../../examples/node-host/pre-operation/source.yaml) · [Model](../../examples/node-host/pre-operation/dcm.json) | A read, then `ALLOW` or `DENY` with a message |
| Stock | [Source](../../examples/numeric/stock/source.json) · [Model](../../examples/numeric/stock/dcm.json) | Integers, and using the result of a guarded write |
| Quote | [Source](../../examples/numeric/quote/source.json) · [Model](../../examples/numeric/quote/dcm.json) | Decimals, rounding and an optional value |
| Read-only evaluation | [Source](../../conformance/keir-4/evaluation/source.json) · [Model](../../conformance/keir-4/evaluation/dcm.json) | A result for one record that changes nothing |
| Settings and text matching | [Source](../../conformance/keir-6/text.keir.json) · [Model](../../conformance/keir-6/text-dcm.json) | `params`, `contains` and `matchesAny` |
