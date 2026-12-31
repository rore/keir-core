# Shared Keir specification conformance

The compiler and both runtimes use shared fixtures to verify that the same rule produces the same observable behavior. The suites use checked-in source, host models, compiled artifacts and independently written expectations. The checks compare results, calls, traces and any write evidence.

- [Run the current examples](../examples/README.md) to compile and execute event extensions and decisions in both runtimes.

| Folder | Covers |
| --- | --- |
| [`keir-4/`](keir-4/) | Extensions without settings: numbers, descriptors, host boundaries and [read-only evaluation](keir-4/evaluation/). The [stock and quote examples](../examples/numeric/README.md) run complete programs |
| [`keir-5/`](keir-5/) | Settings |
| [`keir-6/`](keir-6/) | Text matching, with and without settings |
| [`mini-app/`](mini-app/) | Mini-apps |
| [`model-binding/`](model-binding/) | Connecting a model to host code |

- [Contract workflow](../.github/workflows/keir-contract.yml) runs the structural checker, compiler and runtime tests, and the packaged host comparison.

## Other fixtures

[`cel-profile/`](cel-profile/README.md) and [`resource-qualification/`](resource-qualification/README.md) measure the expression engines and resource use. The remaining folders hold older formats. Tests still read them. Don't use them as examples.

Compare typed values, exact call order and arguments, guard decisions, effects and termination classes. Keep compiler rejection tests, expression interoperability, runner conformance and real host adapter guarantees distinct.

Update fixtures and independent expectations together when the contract changes.

Fixtures here require explicit provenance and acceptance checks.
