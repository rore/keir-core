<a id="shared-conformance"></a>
# Shared Keir specification conformance

The compiler and both runtimes use shared fixtures to verify that the same rule produces the same observable behavior. The suites use checked-in source, host models, compiled artifacts and independently written expectations. The checks compare results, calls, traces and any write evidence.

- [Run the current examples](../examples/README.md) to compile and execute event extensions and decisions in both runtimes.
- [`keir-4/`](keir-4/) covers the current compiler: source `/3` with model `/4`, and source `/2` with model `/3`. It includes numbers, descriptors and host boundaries. The [stock and quote examples](../examples/numeric/README.md) run complete programs in both hosts.
- [`keir-3/`](keir-3/) and [`keir-2/`](keir-2/README.md) check that the runtimes still run artifacts from earlier compilers. The [compatibility table](../docs/specs/compiler-artifact.md#source-and-artifact-identity) lists them.
- [Contract workflow](../.github/workflows/keir-contract.yml) runs the structural checker, compiler and runtime tests, and the packaged host comparison.

<a id="earlier-profiles"></a>
## Other fixtures

[`cel-profile/`](cel-profile/README.md) and [`resource-qualification/`](resource-qualification/README.md) measure the expression engines and resource use. The remaining folders hold formats that Keir no longer compiles. Some tests still read them; don't use them as examples.

Compare typed values, exact call order and arguments, guard decisions, effects and termination classes. Keep compiler rejection tests, expression interoperability, runner conformance and real host adapter guarantees distinct.

Update fixtures and independent expectations together when the contract changes.

Fixtures here require explicit provenance and acceptance checks.
