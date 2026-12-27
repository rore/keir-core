# Java compiler

For the packaged CLI, follow [released-package installation](../docs/installation.md). The build commands below are for contributors working from source.

The Java library and standalone CLI compile Keir against the application’s domain capability model (DCM). The output is a compiled artifact that refers to the exact model used for validation. [Compile and run the follow-up rule](../examples/README.md#compile-the-rule)

The current source compiler accepts source `keir/2` with model `keir-dcm/3`, or numeric source `keir/3` with model `keir-dcm/4`. Both produce `keir-artifact/4`. The retained pair keeps its old type meanings, including nominal String types named Integer or Decimal. The numeric pair adds signed int64 Integer, exact Decimal, explicit rounding and supplied bounded-list length. These source capabilities do not upgrade an installed host or its approved artifacts. See the [numeric examples](../examples/numeric/README.md), [decision walkthrough](../docs/quickstart.md#try-a-pre-operation-decision) and [exact compatibility matrix](../docs/specs/compiler-artifact.md#source-and-artifact-identity).

<a id="legacy-profile-selection"></a>
For document identities and the Java compiler API, see the [compiler reference](../docs/specs/compiler-artifact.md).

## Build and run

Use the source-build prerequisites in [Contributing](../CONTRIBUTING.md#build-and-test). The [Maven wrapper](../.mvn/wrapper/maven-wrapper.properties) and [parent POM](../pom.xml) pin the build tools. Development builds use the `dev.keir` snapshot coordinates. Release packages carry their versioned compiler JAR and runtime Maven POMs.

From the repository root, in a disposable PowerShell process:

```powershell
$env:MAVEN_USER_HOME = "$PWD/.tools/maven"
.\mvnw.cmd "-Dmaven.repo.local=.tools/maven/repository" -pl compiler-java -am verify
```

On POSIX:

```sh
MAVEN_USER_HOME="$PWD/.tools/maven" ./mvnw -Dmaven.repo.local=.tools/maven/repository -pl compiler-java -am verify
```

Omit `-pl compiler-java -am` to build all Java modules. The wrapper downloads its pinned, checksum-verified Maven distribution; these commands keep its cache and dependencies under ignored `.tools/` without a global Maven installation.

The compiler returns artifact bytes and their SHA-256 on success, or an ordered diagnostic list on failure. The caller owns finite compilation time and concurrency budgets. The host separately verifies and approves the selected artifact before activation. The [compiler POM](pom.xml) pins its dependencies; the [artifact contract](../docs/specs/compiler-artifact.md#descriptortype-bridge) identifies the matching execution environment. Unsupported environment/profile selections fail closed.

Packaging also creates `target/keir-compiler-java-0.1.0-SNAPSHOT-cli.jar` with its dependencies. The CLI takes the source and DCM paths in that order. On success the compiler writes canonical artifact bytes to stdout. On failure it writes safe JSON diagnostics to stderr and returns nonzero. Input reads stop at the raw-byte ceiling. A host launching the CLI must bound output, wall time and concurrency, terminate and reap the process on cancellation, and preserve stdout as bytes.

## Compile several sources in one process

Starting Java takes far longer than compiling one source. To compile many, such as the [altered copies](../docs/specs/host-semantics.md#describe-a-program) of a proposal, use the [batch launcher](batch/dev/keir/compiler/batch/BatchCli.java). It calls the unchanged compiler once for each source, so every artifact has the same bytes as from the CLI.

Build it against the compiler JAR your host pins:

```sh
node compiler-java/batch/build.mjs keir-compiler-java-0.5.0-cli.jar keir-compiler-batch.jar
```

The same JDK build always produces the same bytes. Pin them next to the compiler. The [authoring SDK](../authoring-sdk/README.md) includes a built launcher. The compiler ZIP doesn't.

Run `dev.keir.compiler.batch.BatchCli` with both JARs on the class path and one input file. The class comment gives the binary format. Each source gets an artifact, a code and path that explain the rejection, or a failure without details. A rejected source doesn't affect the others.

Use the output only when the process exits with 0 and it holds exactly one result per source, followed by the count. Otherwise discard all of it. The host bounds time and output as for the CLI. One batch takes at most 8,192 sources, 48 MiB of input and 64 MiB of output, with the usual limits for each document.

To test the launcher against a built compiler: `node --test compiler-java/batch/batch.test.mjs`.

<a id="implementation-reference-for-earlier-examples"></a>

[Build the original read and simulated-write artifacts](../docs/internal/implementation-reference.md#original-compiler-examples).

Tests cover canonical byte/hash vectors, JSON/YAML rejection, Unicode, model and expression boundaries, host overrides, nominal/enum/dataflow failures, deterministic descriptors/checked metadata, and real CEL classification evaluation. They do not implement the runtimes or establish hard deadlines, complete memory isolation, production containment, or the broader language.
