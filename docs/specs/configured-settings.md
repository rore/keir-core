# Configured rule settings

Use the [configured tuple](compiler-artifact.md#source-and-artifact-identity) when a host lets people change rule values without recompiling. For example, the host can give a review an `excluded` list of up to eight `ProjectId` values. The rule can test `input.project in params.excluded`.

## Declare and compile

- DCM `/5` has a required top-level `params` naming one declared record. Every field is required. Fields may use Boolean, String, nominal String, enum, or existing bounded lists of these types. Record, Timestamp, Integer and Decimal settings fields are invalid.
- Source `keir/4` requires `params: {type, defaults}`. `type` must match the DCM's `params`. `defaults` is a complete record of literal JSON values. The compiler validates defaults against the closed type, including list, string and total value limits, and copies the declaration into artifact `/5`.
- Configured expressions can use `params` alongside `input` from the first step through the return, with the same CEL type and field rules. Only the configured tuple reserves `params` as a type name and step ID. The settings record cannot supply protected arguments or change capability grants.

## Prepare and execute

When creating a revision, the host may materialize defaults. Later, it must supply the revision's complete resolved settings to `prepareProgram(artifactBytes, boundModel, params)`. Preparation validates and copies the record. It does not merge defaults or accept partial values. Omit the extra argument for a retained artifact; supplying it is invalid.

`configDigest` is the SHA-256 of the [canonical JSON](compiler-artifact.md#canonical-bytes-and-digest-rules) object `{type,defaults,types,values}`. `type` and `defaults` come from the validated artifact declaration. `types` contains the DCM definition of the settings record and every transitively referenced named type. It omits built-ins and unrelated definitions. `values` is the validated settings snapshot in the prepared handle.

Node returns `configDigest` alongside `prepared` for a configured result. Java exposes it through `Preparation.configDigest()`. A configured invocation keeps its normal signature and includes the digest from the executing handle at the top level of its outcome, including failed or expired invocations with a valid handle. In Java it is also available as `Outcome.configDigest()`. Retained result documents have no digest field; Java accessors return `null` when there is no digest.

## Prepare a bundle and check evidence

Use `prepareMiniApp(manifestBytes, artifacts, models, params)` on Node or `MiniApp.prepare(manifestBytes, artifacts, models, params)` on Java. Every hook must use configured artifacts with identical settings type, referenced definitions, defaults and resolved values. Invalid or mixed bundles yield no handles. The bundle returns `configDigest` separately from `bundleDigest`; the unchanged manifest still pins only exact artifact bytes.

Keep exact model, artifact, host and approval pins separate from the settings witness. Check each actual invocation's `configDigest` against the selected revision when checking examples and on saved readback, even if two configurations return identical results. A request-supplied digest is not an invocation witness, and a digest alone is not an approval or a host authority check. A values-only edit keeps artifact bytes unchanged and needs its own evidence and approval.

Scenario `/5` supplies the complete resolved settings as `given.params`. `expect.outcome.configDigest` pins the expected witness. The [shared fixture](../../conformance/keir-5/configured/) checks two hooks with empty and nonempty settings and compares complete outcomes in both runtimes.
