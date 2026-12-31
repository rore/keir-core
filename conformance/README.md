# Shared Keir specification conformance

The compiler and both runtimes use shared fixtures to verify that the same rule produces the same observable behavior. The suites use checked-in source, host models, compiled artifacts and independently written expectations. The checks compare results, calls, traces and any write evidence.

- [Run the current examples](../examples/README.md) to compile and execute event extensions and decisions in both runtimes.

| Folder | Covers |
| --- | --- |
| [`core/`](core/) | Event extensions and pre-operation decisions: calls, guards, guarded results, handlers, effects and raw parsing limits |
| [`numbers/`](numbers/) | `Integer` and `Decimal`: every operation, stored descriptors and host boundaries. The [stock and quote examples](../examples/numeric/README.md) run complete programs |
| [`evaluation/`](evaluation/) | Read-only evaluation |
| [`settings/`](settings/) | Extension settings |
| [`text/`](text/) | Text matching, with and without settings |
| [`mini-app/`](mini-app/) | Mini-apps |
| [`model-binding/`](model-binding/) | Connecting a model to host code |

- [Contract workflow](../.github/workflows/keir-contract.yml) runs the structural checker, compiler and runtime tests, and the packaged host comparison.

## Measurements

[`cel-profile/`](cel-profile/README.md) and [`resource-qualification/`](resource-qualification/README.md) measure the expression engines and resource use.

## Changing fixtures

Compare typed values, exact call order and arguments, guard decisions, effects and termination classes. Keep compiler rejection tests, expression interoperability, runner conformance and real host adapter guarantees distinct.

Update fixtures and independent expectations together when the contract changes. Write the expected result yourself. Don't copy it from a runtime.
