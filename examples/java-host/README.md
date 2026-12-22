# Java host example

[Run the follow-up extension in Java](../../docs/quickstart.md#run-in-java). The [host](../node-host/follow-up/FollowUp.java) uses the same model, compiled extension and simulated task services as the Node.js example.

[Run the pre-operation decision](../../docs/quickstart.md#try-a-pre-operation-decision). The standalone [Java host](../node-host/pre-operation/BeforeOperation.java) uses the same model and artifact as Node and reports decision consumption separately from simulated native attempts. Both standalone examples need the runtime JAR and its runtime dependencies; they do not need the teaching-host JAR.

[Embed Keir in your application](../../docs/embedding.md) · [Java API](../../docs/specs/host-model-binding.md#api-shapes)

## Run the two-hook inventory fixture

Package the Java modules with `-DskipTests package` using the [checkout-local Maven setup](../../CONTRIBUTING.md#build-and-test). Run this from the Core root (PowerShell; use `:` instead of `;` in the classpath on POSIX):

```powershell
java -Xmx256m -cp 'compiler-java/target/keir-compiler-java-0.1.0-SNAPSHOT-cli.jar;examples/java-host/target/keir-java-host-0.1.0-SNAPSHOT.jar' examples/java-host/inventory/InventoryFixture.java
```

The command compiles [receive](inventory/receive.json) and [release](../node-host/pre-operation/source.yaml) independently against their existing models. It binds the actor, initial lot state, ordered actions, inputs and expected observations from [the fixed case](inventory/case.json) before invoking either hook. [`MiniApp`](../../docs/specs/mini-app.md) admits both exact artifacts and compares the host's ordered observations. Both runs reuse the same artifact bytes, bundle identity, case identity and expected rows.

- **Normal:** the host commits receipt of low-stock lot A, the after-commit rule marks A, and the pre-commit rule denies release of A. An unmarked lot B can be released.
- **Causal control:** the same rule still attempts the marker write, but the fixture suppresses it and records `NONE`. A stays unmarked and release succeeds. The comparator reports `FAIL` both for the full case (first mismatch: the missing marker) and for the unchanged `release.A` assertion alone. The unmarked and missing-lot observations stay unchanged.

The fixture uses isolated in-memory lot state. It proves refusal while the exact lot is marked, after the marker has settled. An unavailable read leaves release unavailable and makes no native commit. Release while marking is pending is outside this check. The command needs only Java and artifacts built in this Core checkout.

## Observe a compiled lot mini-app on JVM (`keir-dcm/4`)

[LotVerification.java](lot-verification/LotVerification.java) consumes compiled artifacts for the [receipt](lot-verification/receive-dcm.json) and [release](lot-verification/release-dcm.json) models. [semantics.json](lot-verification/semantics.json) states what their events and operations mean, in the [host semantics](../../docs/specs/host-semantics.md) format. Run the check with Java 21, the Keir runtime and its dependencies:

```powershell
Get-Content -Raw case-input.json | java -cp 'keir-runtime-java.jar;keir-compiler-java-cli.jar' examples/java-host/lot-verification/LotVerification.java examples/java-host/lot-verification bundle test-actor normal
```

The bundle directory contains the canonical `manifest.json` and each selected hook's exact artifact as `<entrypoint>.json`. The input contains `caseDigest`, `initial: {}`, and ordered `actions`. `lots.receive` takes `lot`, `labels`, and `receivedAt` (UTC with milliseconds); `lots.release` takes `lot`. The surrounding host supplies the authorized actor and holds the expectations separately. The fixture emits `{bundleDigest, caseDigest, rows}` for comparison and an `invocations` list of `{step, entrypoint}` receipts for coverage. A skipped hook, such as release on an absent lot, produces no invocation receipt. Each case starts with fresh native state. The `without-marker` test mode suppresses only the receipt marker so the same release assertion can be checked against the same bundle and case.

<a id="examples-for-earlier-profiles"></a>
<a id="implementation-reference-for-earlier-examples"></a>
<a id="read1-example"></a>
<a id="original-read-only-example"></a>
<a id="post-commit-effect-simulation"></a>
<a id="effect1-post-commit-simulation"></a>
<a id="original-post-commit-write-simulation"></a>
[Earlier Java examples](https://github.com/rore/keir-core/blob/8723d656123ec5c3016b50f4ecd60cd8413e9b23/examples/java-host/README.md)
