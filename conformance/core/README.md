# `keir-dcm/3` conformance fixtures

An older format. The runtimes still run these artifacts, and some tests read them, so keep their exact bytes. For current examples, see the [conformance guide](../README.md). The corpus covers event extensions and pre-operation decisions.

Source and model files are compiler inputs. Artifact files are pinned compiled outputs. `scenarios/` supplies invocation inputs, simulated adapter responses and independently specified outcomes; raw verification vectors exercise parsing and rejection boundaries. Both runtimes consume the same bytes and expectations.

From the repository root, use [Contributing](../../CONTRIBUTING.md#build-and-test) to install local dependencies and run the default suites. Maven verification includes the Java corpus. Run the Node corpus explicitly with a Python environment containing [the pinned checker dependencies](../../scripts/requirements-read2-contracts.txt):

```sh
node runtime-node/test/scenario-conformance.mjs python 3
```

Replace `python` with that environment's Python executable if needed. The `3` selects this corpus. The [contract workflow](../../.github/workflows/keir-contract.yml) also compares normalized Java and Node outputs.

