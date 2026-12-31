# Settings

Settings let people change an extension's values without a new program. For example, a view can have an `excluded` list of up to eight projects, and the extension tests `input.project in params.excluded`. Changing the list keeps the compiled artifact, but the new values need their own check and approval.

Settings need `keir/5` source and a `keir-dcm/6` model. See [which formats go together](compiler-artifact.md#source-and-artifact-identity).

## Declare and compile

The model names the settings record, and the source gives its defaults:

```yaml
# In the model
params: Settings
types:
  Settings: {kind: record, fields: {excluded: ProjectIds, enabled: Boolean}}

# In the source
params:
  type: Settings
  defaults: {excluded: [], enabled: true}
```

- **Model:** `params` names one declared record. Leave it out if the extensions have no settings. The source must then leave out `params` too. Every field is required. Fields may use Boolean, String, nominal String, enum, or bounded lists of these types. Record, Timestamp, Integer and Decimal settings fields are invalid.
- **Source:** `params` is exactly `{type, defaults}`. `type` must match the DCM's `params`. `defaults` is a complete record of literal JSON values. The compiler validates defaults against the closed type, including list, string and total value limits, and copies the declaration into the artifact.
- **Expressions** can use `params` alongside `input` from the first step through the return, with the same CEL type and field rules. `params` is reserved as a type name and step ID. The settings record cannot supply protected arguments or change capability grants.

## Prepare and execute

When creating a revision, the host may materialize defaults. Later, it must supply the revision's complete resolved settings to `prepareProgram(artifactBytes, boundModel, params)`. Preparation validates and copies the record. It does not merge defaults or accept partial values. An artifact without settings takes no third argument.

`configDigest` is the SHA-256 of the [canonical JSON](compiler-artifact.md#canonical-bytes-and-digest-rules) object `{type,defaults,types,values}`. `type` and `defaults` come from the validated artifact declaration. `types` contains the DCM definition of the settings record and every transitively referenced named type. It omits built-ins and unrelated definitions. `values` is the validated settings snapshot in the prepared handle.

Node returns `configDigest` alongside `prepared` for an artifact with settings. Java exposes it through `Preparation.configDigest()`. An invocation keeps its normal signature and includes the digest from the executing handle at the top level of its outcome, including failed or expired invocations with a valid handle. In Java it is also available as `Outcome.configDigest()`. Without settings there is no digest, and the Java accessors return `null`.

## Prepare a bundle and check evidence

Use `prepareMiniApp(manifestBytes, artifacts, models, params)` on Node or `MiniApp.prepare(manifestBytes, artifacts, models, params)` on Java. Every hook must use an artifact with settings, with identical settings type, referenced definitions, defaults and resolved values. Invalid or mixed bundles yield no handles. The bundle returns `configDigest` separately from `bundleDigest`. The manifest pins only the artifact bytes.

Keep exact model, artifact, host and approval pins separate from the settings witness. Check each actual invocation's `configDigest` against the selected revision when checking examples and on saved readback, even if two configurations return identical results. A request-supplied digest is not an invocation witness, and a digest alone is not an approval or a host authority check. A values-only edit keeps artifact bytes unchanged and needs its own evidence and approval.

A [scenario](scenarios.md) supplies the complete settings as `given.params`, and `expect.outcome.configDigest` pins the expected witness.
