# The Keir language

A program runs at one declared entrypoint. It has ordered steps and returns one record. The compiler checks it against the published model. If anything is wrong, nothing is produced.

## Program

`prepare_candidate` takes each program as fields and adds the language version and the model fingerprint.

| Field | Rule |
| --- | --- |
| `domain` | The `id` and `version` of the model that declares the entrypoint |
| `entrypoint` | The exact ID of a declared entrypoint. It sets the input and output records and which calls are allowed |
| `name` | A label matching `[a-z][a-z0-9-]{0,63}` |
| `params` | Only for a model that declares settings: the exact record type and complete initial values |
| `steps` | One to eight steps, in order |
| `return` | Every required field of the entrypoint's output record. Optional scalar fields can be left out |

Step IDs match `[A-Za-z][A-Za-z0-9]{0,63}` and are unique. A step ID cannot be `input`, `params`, `true`, `false`, `null`, `in`, a CEL reserved word, `String`, `Boolean`, `Integer`, `Decimal`, `Timestamp`, `Duration` or the name of a type in the model.

## Steps

- **Work out a value:** `{id, let}`. It always runs. Its result is a scalar or a declared bounded list.
- **Call an operation:** `{id, call, args, when, onError}`. `args` supplies the parameters whose binding is `agent`. The host supplies the others. Leave out an optional argument that is not needed.

An expression can use `input`, `params` if the model declares settings, earlier `let` values, and the results of earlier calls that always run. It cannot use its own step, later steps, protected host values, event metadata or the request key.

**Guards.** `when` names an earlier Boolean `let` by its step ID. It is not an expression. When it is false, the call is skipped and its arguments are not evaluated.

The result of a guarded call `r` with `when: g` exists only if `g` was true. Read it as `g ? r.field : fallback`, with the exact step ID `g`. An alias, `g == true`, `g && other` and a negation prove nothing. The proof covers only the true branch of that expression. A call's `when` proves nothing for its own arguments or for later calls. Only scalar fields can be read this way, never the whole record or a list field.

**Rejections.** `onError` maps a capability's declared error codes to full return records. A rejection ends the program, with the handler's record if one matches. Later steps and `return` do not run, and the outcome is still a rejection. A handler cannot make calls or catch invalid data, limits, temporary failures or an unknown write.

**Limits.** A program has at most four calls. After an event it has at most one write. A decision or an evaluation has none. Every call in the source counts, including calls behind a false guard and calls that could never both run. The model can lower these limits.

A decision returns the declared `decision` value `ALLOW` or `DENY`. `ALLOW` lets the host continue its own checks. It does not mean that anything was saved.

## Bindings

| Form | Use |
| --- | --- |
| `{literal: true}` or `{literal: "Follow up"}` | A Boolean or a String. Where an enum is expected, the String names one of its members |
| `{literal: "project1", type: "ProjectId"}` | A fixed value of a nominal type from the model |
| `{literal: "10", type: "Integer"}` or `{literal: "0.075", type: "Decimal"}` | A number, always written as text. Without `type`, `"10"` is a String |
| `{cel: "input.taskId"}` | An expression |

A String has at most 256 UTF-8 bytes. An expression has at most 512 bytes, 64 nodes and depth 16.

## Expressions

| Kind | Allowed |
| --- | --- |
| Logic | `!`, `&&`, `\|\|`, and `test ? a : b` with both branches of the same scalar type |
| Equality | `==` and `!=` on Boolean, String, nominal, enum, Integer and Decimal values of the same type. Timestamps have `==` but not `!=` |
| Order | `<`, `<=`, `>`, `>=` on numbers. Timestamps have only `<`: swap the sides for later, and negate for not before |
| Text | `+` joins two plain Strings. `contains` and `matchesAny` test text |
| Lists | `value in list` and `size(list)` on a declared bounded list |
| Optional fields | `has(record.field)` |
| Numbers | `+`, `-`, `*`, `/`, unary `-`, `toDecimal(i)`, `toInteger(d)`, `round`, `multiplyRounded`, `divideRounded` |
| Time | `timestamp("2026-01-01T00:00:00.000Z")`, `duration("3600s")`, and Timestamp `+` Duration in that order |

Nothing else is allowed. There is no indexing, list or record construction, list equality, string conversion, comprehension or lambda. There is no current time: use a time that the host puts in the input.

**Types are exact.** Nominal types never mix, and a plain String never becomes a nominal value or an enum member. To compare or test membership of a nominal ID, first bind it as a literal with its type. An enum compares with the same enum or a literal member. A `let` with a plain literal makes a String, so a later step cannot use it as an enum. `null` is never valid. Zero, `false` and empty text are present values.

**Optional fields.** Reading one needs proof in the same expression: `has(x.f) ? x.f : fallback`, `has(x.f) && …`, or the false branch of `!has(x.f) ? … : …`. A test in an earlier step does not count. An optional field of a guarded result needs both proofs: `g ? (has(r.note) ? r.note : "") : ""`.

**Lists.** The member must have the list's exact element type. A literal can name a member of an enum list. `size` returns an Integer.

**Numbers.** Integer constants are plain decimal numbers in the signed 64-bit range. Write a Decimal as a typed literal or as `decimal("12.5")` with literal text. Integer and Decimal never mix: `1 == decimal("1")` is invalid. Arithmetic is exact and fails instead of rounding or overflowing, so Integer `5/2` fails and so does dividing by zero. To round, use `round(d, scale, mode)`, `multiplyRounded(a, b, scale, mode)` or `divideRounded(a, b, scale, mode)` on Decimals. `scale` is a constant from 0 to 18. `mode` is constant text: `UNNECESSARY`, `DOWN`, `FLOOR`, `CEILING`, `HALF_UP` or `HALF_EVEN`. For example, `multiplyRounded(input.subtotal, decimal("1") - rate, 2, "HALF_EVEN")`.

**Time.** A Timestamp is UTC text with exactly three fractional digits. A Duration is literal whole seconds up to `31536000s`. It exists only inside an expression.

## Example

```yaml
steps:
  - id: claim
    call: claims.get
    args: {claimId: {cel: input.claimId}}
  - id: large
    let: {cel: 'claim.amount > decimal("500")'}
  - id: approval
    call: approvals.get
    when: large
    args: {claimId: {cel: input.claimId}}
  - id: allowed
    let: {cel: "large ? approval.status == 'APPROVED' : true"}
return:
  record:
    decision: {cel: "allowed ? 'ALLOW' : 'DENY'"}
    message: {cel: "allowed ? '' : 'Claims over 500 need an approval.'"}
```

In `prepare_candidate`, `args`, `return` and handler records are lists of `{name, value}` rows, and a call without a guard has `when: null`.
