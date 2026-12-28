# Mini-app contract

This page has the exact rules. For an introduction with an example, read [Mini-apps](../mini-apps.md).

A mini-app pins independently compiled Keir programs to several host hooks. A host can admit those programs as a unit and compare an ordered set of native observations with independent expectations. For example, the [JVM inventory fixture](../../examples/java-host/README.md#run-the-two-hook-inventory-fixture) checks that receiving a lot marks it for inspection and that the mark prevents release of the same lot.

## Package entry points

Use [the normal package installation](../installation.md) and pin a distribution that includes this contract:

| Package | Import | Calls |
| --- | --- | --- |
| Java `dev.keir:keir-runtime-java` | `dev.keir.runtime.MiniApp` | `MiniApp.prepare(manifestBytes, artifacts, models)`, `MiniApp.compare(expected, observed)` |
| Node `@keir/runtime-node` | `@keir/runtime-node/mini-app` | `prepareMiniApp(manifestBytes, artifacts, models)`, `compareMiniApp(expected, observed)` |

Use the exact [runtime profile rules](compiler-artifact.md#source-and-artifact-identity). The mini-app format remains `/1` for both configured and retained rules.

## Admit the exact bundle

The manifest contains only `format: "keir-mini-app/1"` and `hooks`. `hooks` is an object of one to eight entries. Each key is the artifact entrypoint and matches `[A-Za-z][A-Za-z0-9.]{0,99}`. Each value is `sha256:` plus 64 lowercase hex digits, calculated over the exact artifact bytes. Supply the manifest as at most 4096 bytes of [canonical JSON](compiler-artifact.md), with no duplicate keys.

Pass the artifact bytes and [bound model](host-model-binding.md) for each hook, keyed by the exact same hook set. Admission checks the bytes, entrypoint and existing artifact/model preparation rules for every hook. Invalid admission throws; it returns no partial bundle. On success it returns the manifest byte digest (`bundleDigest`) and an immutable map (`hooks`) of the prepared program handles. Invoke only the handle selected for the host operation, using normal runtime APIs and fresh host-owned invocation context.

When one hook relies on what another hook did, the host declares that link in its [semantics document](host-semantics.md). Admission does not check it.

A configured bundle takes one additional argument with the [resolved settings](configured-settings.md#prepare-a-bundle-and-check-evidence). It returns a separate `configDigest`; the host checks each actual invocation's witness before comparing facts.

The map does not define execution order. Admission does not grant permissions, activate a policy, dispatch a hook or validate a native effect. The host owns those decisions, native ordering and effect settlement.

## Compare a fixed case

Bind the complete case, including its initial facts, actions and independent expectations, to a `caseDigest` before running it. Core compares supplied identities; the host must compute the case identity and associate observations with the actual case and admitted bundle that produced them.

Both inputs are closed objects `{bundleDigest, caseDigest, rows}`. The two digests must match pairwise and use the same `sha256:` spelling as artifact pins. Each input must fit in 32,000 canonical JSON bytes. Each `rows` list contains one to 64 entries.

- An expected row is `{step, facts}`. `step` matches the hook identifier syntax and is unique within the case. `facts` is a nonempty object of canonical values.
- A known observation is `{step, state: "KNOWN", facts}`. Core compares the entire `facts` object by canonical bytes.
- An unknown observation is `{step, state: "UNKNOWN"}` with no `facts`. Unknown never proves absence. Use known facts for verified no effect, verified no capture or a settled no-op if the host can distinguish them.
- Observations must have exactly the same step identities in the same order as the expectations.

Malformed inputs and foreign identities return `REJECT`, even if an earlier row already differs. Otherwise the first known mismatch returns `FAIL` and its zero-based `row`. With no mismatch, the first unknown returns `INCONCLUSIVE` and its `row`. All known matches return `PASS`. Java has a null `row` for `PASS` and `REJECT`; Node omits it.

The bundle digest, case digest and host approval/activation are separate identities. Changing the case does not change the artifacts. The earlier `keir-mini-app-prototype/1` manifest is not admitted as `/1`; its evidence and approvals keep their original identities.
