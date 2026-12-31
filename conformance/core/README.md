# Core conformance fixtures

Event extensions and pre-operation decisions that the compiler and both runtimes must agree on.

Source and model files are compiler inputs. Artifact files are the pinned compiled outputs. `scenarios/` has invocation inputs, simulated adapter responses and independently written outcomes. `scenario-vectors.json` tests parsing and rejection limits.

From the repository root, use [Contributing](../../CONTRIBUTING.md#build-and-test) to install local dependencies and run the default suites. Maven verification includes the Java corpus. Run the Node corpus with a Python environment that contains [the pinned checker dependencies](../../scripts/requirements-contracts.txt):

```sh
node runtime-node/test/scenario-conformance.mjs python
```

Replace `python` with that environment's Python executable if needed. The [contract workflow](../../.github/workflows/keir-contract.yml) also compares the Java and Node reports.
