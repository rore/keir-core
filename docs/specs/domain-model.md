<a id="read-and-decide-dcm-contract"></a>
# Domain capability model

The domain capability model (DCM) is the host's contract for an extension: hooks, data and approved operations. The compiler and runtimes check decoded structure, references, byte limits and field relationships. Use the [profile matrix](compiler-artifact.md#source-and-artifact-identity) to select a supported source/model pair.

Use [`keir-dcm/5`](../../schemas/dcm-5/dcm.schema.json) for [configured settings](configured-settings.md) and [`keir-dcm/4`](../../schemas/dcm-4/dcm.schema.json) for unconfigured rules with numeric types or evaluation. [`keir-dcm/3`](../../schemas/dcm-3/dcm.schema.json) remains supported. See the [version rules](compiler-artifact.md#source-and-artifact-identity).

The model doesn't say what an event or operation means, or how one affects another. A host that offers AI authoring adds that in a separate [semantics document](host-semantics.md), which never changes the model or its fingerprint.

## Model fields and identity

Objects are closed, with unique keys and no extra fields. A null value is invalid. Each top-level field below is required where specified.

| Field | Meaning |
| --- | --- |
| `format` | `keir-dcm/3`, `keir-dcm/4` or `keir-dcm/5`. |
| `domain` | Exactly `{id, version}`. Both are nonempty strings. Together with the model's canonical digest they identify the snapshot used to compile and run an extension. |
| `types` | One to 16 named business types, plus built-in `String`, `Boolean`, `Timestamp` and, in `/4` and `/5`, `Integer` and `Decimal`. |
| `capabilities` | Zero to eight named host operations. An empty catalog supports extensions that use only their input and local bindings. |
| `entrypoints` | One to four named hooks that can run an extension. |
| `hostKey` | Exactly `{source, type}`. The source is `requestKey`. The type is a nonempty label for the host's native key contract. |
| `params` | Required in `/5` and forbidden in earlier formats. Names the [settings record](configured-settings.md#declare-and-compile) shared by every entrypoint. |

The [source document](language.md#source-document) names the domain ID, version and canonical digest. The [compiled artifact](compiler-artifact.md) references the exact model, including its format and descriptor recipe. The digest covers the complete DCM, including unused types and operations. Changing a model field changes the digest. To adopt the new model, recompile and select the new artifact. Existing artifacts continue to require the model they reference.

The compiler accepts UTF-8 JSON or YAML model bytes. Use UTF-8 JSON without a byte-order mark when binding the model in either runtime. Raw and canonical DCM bytes each have a 65,536-byte ceiling. Nonempty metadata strings such as the domain ID, version and key type have a 256 UTF-8 byte limit. See [canonical bytes and digest rules](compiler-artifact.md#canonical-bytes-and-digest-rules) and [limits](runtime.md#limits).

For a new or changed model, use the [standalone fingerprint recipe](../model-fingerprint.md), copy the result into source `domain.fingerprint`, and compile against that exact model. The recipe implements canonical JSON hashing; it does not replace compiler validation.

### Binding diagnostics

These are the required `bindModel` results with matching host registrations and otherwise valid input.

| Model input | Result |
| --- | --- |
| Valid UTF-8 JSON | Binds successfully. |
| The same model prefixed with a UTF-8 byte-order mark | `ADMISSION_INVALID` at `/binding/dcm`. |
| One capability declares 16 distinct valid error codes | Binds successfully. |
| One capability declares 17 distinct valid error codes | `BUDGET_EXCEEDED` at `/binding/dcm`. |

## Types

| Type | Declaration and use |
| --- | --- |
| Boolean and String | Built-in scalars. A business String can be empty and has a 256 UTF-8 byte limit. |
| Nominal String | `{kind: "nominal", base: "String"}`. Distinguishes identifiers such as `TaskId` and `ProjectId` even though both are carried as strings. |
| Enum | `{kind: "enum", values: [...]}`. One to 16 unique nonempty string values. Each has a 256 UTF-8 byte limit. |
| Timestamp | Built-in scalar with exact UTC wire form `YYYY-MM-DDTHH:mm:ss.SSSZ`, valid Gregorian dates in years 0001 through 9999, and seconds 00 through 59. |
| Integer and Decimal | Built-in scalars in `/4` and `/5`. Both use strict canonical String business values; see [numeric values](#numeric-values). |
| Bounded list | `{kind: "list", element: TypeName, maxItems: N}`. `N` is an integer from 0 through 16. Elements are Boolean, String, nominal String or enum; no Timestamp, records or nested lists. Ordered JSON arrays preserve duplicates. |
| Record | `{kind: "record", fields: {fieldName: TypeName, ...}}`. One to 16 fields, each a scalar or named bounded list. An optional scalar field uses `{type: TypeName, optional: true}` instead of the type name. |

Records are closed and cannot contain nested records. They are used for entrypoint input and output and capability results. Capability parameters accept scalars or named bounded lists. Lists are required values; only scalar fields and agent parameters can be optional. Omission means absence, `null` is invalid, and supplied `false` or empty String values remain present. A complete business value is bounded to 8,192 bytes, in addition to each String's 256-byte ceiling and each list's declared cap. `Duration` is an expression-only type, not a model value. See [language types and expressions](language.md#types-and-cel-bridge) for presence proofs, assignment, membership, timestamps and nominal literal rules.

### Numeric values

These rules apply to DCM `/4` and `/5`. Numeric scalars work in inputs, host/agent parameters, capability results, BINDs and handler/root output fields, including decision outputs. Required and optional numeric fields follow the existing declaration forms. Zero is present, never absent. Numeric list elements, nominal numeric bases and numeric settings fields are unsupported.

| Type | Exact value and canonical String |
| --- | --- |
| `Integer` | Signed int64, `-9223372036854775808` through `9223372036854775807`. Grammar `0` or `-?[1-9][0-9]*`, at most 20 ASCII characters, then range-check. |
| `Decimal` | Normalized `C × 10^-s`, `abs(C) <= 10^38-1`, scale `0..18`. Remove coefficient trailing zeros only while scale is positive; zero is `(0,0)`. Wire grammar `-?(0\|[1-9][0-9]*)(\.[0-9]*[1-9])?`, at most 40 ASCII characters, then precision/scale checks; reject `-0`. |

Decimal has up to 38 coefficient digits, **not** 38 integral plus 18 fractional digits. Ignore leading zeros when counting the coefficient; integral trailing zeros still count. Maximum magnitude is `99999999999999999999999999999999999999`; minimum positive value is `0.000000000000000001`. `10^37 + 0.1` would need 39 coefficient digits and is not representable. Arithmetic normalizes its result before checking each operation's bounds.

Both types reject whitespace, a leading plus, redundant leading zeros, exponents, separators and non-ASCII digits at strict boundaries. Decimal also rejects fractional trailing zeros (`"100.00"`), `.5`, `1.`, NaN and infinities. Host values must be strings, not Java Long/BigDecimal or Node number/bigint. The runtime does not silently normalize or round. Hosts can explicitly use the [exact String normalization helpers](host-model-binding.md#exact-numeric-text-helpers) before invocation or adapter return; `"100.00"` then becomes `"100"` without loss.

The DCM supplies numeric meaning, not the JSON spelling. String `"10"`, Integer `"10"` and Decimal `"10"` remain different semantic types. Core enforces no units, currency consistency, nonnegative quantity or percentage range. Those are host constraints or explicit customer predicates; Decimal alone is not a money model.

## Identifiers

Type names, record field names and parameter names match `[A-Za-z][A-Za-z0-9]{0,63}`. Capability, entrypoint and consumer IDs match `[A-Za-z][A-Za-z0-9.]{0,99}`.

These identifiers exclude the reserved words `as`, `break`, `const`, `continue`, `else`, `false`, `for`, `function`, `if`, `import`, `in`, `let`, `loop`, `namespace`, `null`, `package`, `return`, `true`, `var`, `void` and `while`. Type names also exclude `Boolean`, `String`, `Timestamp`, `Duration`, `bool`, `bytes`, `double`, `dyn`, `int`, `list`, `map`, `null_type`, `string`, `type`, `uint` and `input`.

DCM `/4` and `/5` also reserve `Integer` and `Decimal`. Only `/5` reserves `params` as a type name. Retained `/3` types named `Integer` or `Decimal` keep their declared nominal String meaning and descriptor encoding. Adopting a new format requires a new artifact approval.

Names are case-sensitive and unique within their defining maps. A capability and an entrypoint can use the same ID, and different capabilities can reuse a parameter name. When an extension uses the same protected parameter name in multiple calls, the host supplies one value under that name. The runtime validates it against every required declaration, including those on guarded calls.

## Capabilities

Each capability is a reusable operation implemented by the host. The catalog describes the operations available for composition. A runtime binding supplies a matching implementation for each catalog entry.

| Required field | Meaning |
| --- | --- |
| `version` | Nonempty version string. The registered implementation must match it. |
| `parameters` | Zero to 16 named parameters. Each is `{type, binding}` with a scalar or named bounded-list type and a binding of `agent` or `host`. An agent scalar parameter may also declare `optional: true`; no other flag value is valid. Source supplies agent parameters; the host supplies required protected host parameters separately. |
| `result` | Name of a record type returned on success. |
| `effect` | `READ` or `WRITE`. The model determines which calls count toward the write ceiling. |
| `errors` | Zero to 16 unique declared business rejection codes matching `[A-Z][A-Z0-9_]{0,63}`. An extension may define [handlers](language.md#steps-and-data-flow) for those codes. |

The native key label is separate from the business type namespace, even when the labels happen to match. Each registered implementation declares the exact model key type. At invocation, the host supplies the original key and the runtime passes it in protected context. The host checks current permissions and key authenticity and implements the operation. See [host model binding](host-model-binding.md#api-shapes) for registration and invocation.

## Entrypoints

| Field | Meaning |
| --- | --- |
| `input`, `output` | Required record type names. The first defines the business data made available as `input`. The second defines the root return and any handler result. |
| `trigger`, `placement` | Required. `EVENT`/`AFTER_COMMIT` reports after commit. `REQUEST`/`BEFORE_COMMIT` evaluates permission before an operation. In `/4` and `/5`, `REQUEST`/`ON_READ` evaluates authorized input for a read. |
| `consumer` | Required. Exactly `{id, version, kind}` with a [consumer ID](#identifiers) and nonempty version string. Kind is `EVENT_REPORT` for EVENT/AFTER_COMMIT, `DECISION` for REQUEST/BEFORE_COMMIT, or `EVALUATION` for REQUEST/ON_READ in `/4` and `/5`. No mixed combinations are valid. |
| `event` | Required for every lifecycle. Exactly `{idType, sourceType}`, resolving to declared nominal String types. The host supplies corresponding `{id,source}` invocation values outside source-visible input. For REQUEST/BEFORE_COMMIT they identify the operation attempt and its host-defined scope. For REQUEST/ON_READ they identify the fresh per-item request and the authorized record being evaluated. |
| `capabilityPolicy`, `effectGrant` | Optional [call and write limits](#call-and-write-policy). |

EVENT/AFTER_COMMIT/EVENT_REPORT semantics are unchanged: an extension's result cannot veto or roll back the operation that fired the event. The host owns the relation between event provenance, projected business data, and returned native entities. For example, a task ID carried as input and a task ID carried as event source have the same nominal type in the sample model. The host decides whether they identify the same task for that hook.

A DECISION output is a host-named closed record with required `decision` referring to a named enum with exactly two distinct values, `ALLOW` and `DENY`, in either order. Reordering still changes the model digest. Additional host-declared bounded scalar fields may be required or optional, such as `message:String`. There is no built-in business decision type. Only `decision` controls continuation; a message is plain data, not markup or native authority.

An EVALUATION output is an ordinary closed model record with no reserved decision field. It is not operation permission or evidence of a committed effect.

The host consumes only a fully validated COMPLETED decision with empty effects. DENY blocks the native attempt. ALLOW permits fresh native authorization, selection, consistency and deadline checks before the host commits through its existing path. Handled business rejection, failure, uncertainty, malformed output, expiry or cancellation block continuation. Verified absence of an active binding may follow the ordinary native path; a selected but unavailable or incompatible binding must block. See [decision consumption and host obligations](pre-operation-decisions.md#consumption-and-failure-policy) for the complete failure and consistency boundary.

## Call and write policy

The default capability selection is the published catalog. The hard ceilings are four total calls and one possible write; the lifecycle and `effectGrant` can narrow the write ceiling to zero. An entrypoint can narrow its operations with a `capabilityPolicy` object. Its only fields are optional:

| Field | Effect |
| --- | --- |
| `allow` | Retain only the listed operations. Omission retains the catalog. An empty list permits no operations. |
| `deny` | Remove the listed operations after applying `allow`. Denial wins when the same operation is in both lists. Omission or an empty list removes none. |
| `maxCalls` | Set a per-capability ceiling from zero to four. A quota cannot exceed the ceiling after applying `allow` and `deny`, so a denied operation can only have quota zero. Omitted IDs retain their ceiling. |

All IDs must exist in the catalog. Lists contain unique IDs. Each list or quota map has at most eight entries. An absent policy or `{}` leaves the catalog limits in place. Quotas count possible calls at compilation and preparation and reached calls during execution. They do not increase aggregate limits.

`effectGrant` is the number of allowed possible writes. EVENT defaults to 1 and accepts 0 or 1. DECISION and EVALUATION default to 0, accept explicit 0 and reject 1. They prohibit every potential WRITE, including one behind a false or mutually exclusive guard. The compiler and preparation reject such a WRITE with `ENTRY_GRANT_DENIED`, and dispatch enforces the ceiling independently. The catalog may still contain WRITEs for other entrypoints. A second possible write exceeds the global hard ceiling. These restrictions do not grant native permission or sandbox host adapter code.

## Complete example

The [current decision model](../../conformance/keir-3/dcm-guard.json) exposes `BeforeOperation`, typed input and an optional result message. The [walkthrough](../quickstart.md#try-a-pre-operation-decision) explains its input-only and READ-based extensions and the host's native commit boundary.

For a post-commit example, the table below explains the task operations in the [readable follow-up model](../../examples/node-host/follow-up/dcm.json), migrated to `/3` alongside its [source](../../examples/node-host/follow-up/source.yaml). Use each checked-in source/artifact with its exact model; the [format matrix](compiler-artifact.md#source-and-artifact-identity) identifies compatible producer and runtime versions.

| Part of the model | What it does in the example |
| --- | --- |
| `entrypoints.TaskCompleted` | The app runs the extension after it saves a task completion. `TaskCompletedInput` gives the extension one field, `taskId`. The app supplies event provenance separately. |
| `capabilities["tasks.get"]` | Reads the completed task by `taskId` and returns its ID, project, and status. |
| `capabilities["tasks.create"]` | Accepts the project and title chosen by the extension. Returns the new task’s ID on success. |
| `actorId` on both operations | A protected parameter. The app supplies the authenticated actor and passes the original request key in host context. |
| `types.FollowupResult` | Reports `CREATED` or `NO_OP` when the extension completes. The runtime reports write evidence separately. |

`TaskId` and `ProjectId` are distinct types, so the extension cannot pass a task ID where a project ID is expected. The example uses the default call and write limits. Each contract has its own model pin.

The [structural checker](../../scripts/check-keir-contracts.py) checks available fixtures against their versioned schemas. The [Java](../../runtime-java/src/test/java/dev/keir/runtime/BoundEffectRuntimeTest.java) and [Node.js](../../runtime-node/test/bound-effect.test.js) tests cover exact model binding, catalog registrations, and call and write ceilings. See the [installation guide](../installation.md) for package selection and verification.

<a id="legacy-read1-model"></a>
<a id="implementation-reference-original-read-only-model"></a>
<a id="closed-schema"></a>
<a id="sample-model"></a>
