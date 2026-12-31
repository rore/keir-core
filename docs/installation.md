# Install Keir

Add a released version of Keir to your own application. To try Keir first, use [Getting started](quickstart.md) instead.

| Package | Install it if |
| --- | --- |
| [Node.js runtime](#install-and-run-in-nodejs) | your application runs extensions in Node.js |
| [Java runtime](#configure-and-run-in-java) | your application runs extensions in Java |
| [Compiler](#use-the-compiler) | you compile extensions yourself |
| [Authoring SDK](#install-the-authoring-sdk) | people create extensions with an assistant in your Node.js application. It includes the compiler |

Keir packages come from [GitHub Releases](https://github.com/rore/keir-core/releases), not from npm or Maven Central. Their third-party dependencies still come from the usual npm and Maven repositories.

## Choose a release

The authoring SDK has its own releases. For a new installation, use these together:

| Core runtimes and compiler | Authoring SDK |
| --- | --- |
| [Core 0.5.2](https://github.com/rore/keir-core/releases/tag/v0.5.2) | [Authoring SDK 0.1.2](https://github.com/rore/keir-core/releases/tag/authoring-sdk-v0.1.2) |

The compiler and the Java runtime need Java 21 (a JDK). The Node.js runtime needs Node.js 24. The authoring SDK needs Node.js 24.14.1 or later, and Java 21.

**These guides describe the next release.** Its extensions and models use a newer format that 0.5.2 can't run. To use the released packages, read the [guides and examples for 0.5.2](https://github.com/rore/keir-core/tree/11a68a1bfe9ea551d6467ad32abda936d49013f5).

**Not released yet:** [read-only evaluations](embedding.md#results-while-reading), [settings and text matching](embedding.md#values-that-people-can-change), and the SDK's [views](../authoring-sdk/README.md#show-a-saved-view) and [previewed changes](../authoring-sdk/README.md#preview-changes-and-apply-them). To try them, [build Keir from source](../CONTRIBUTING.md#build-and-test).

Installing a new release doesn't change your existing extensions. They keep their approved, compiled versions. Nothing is recompiled, migrated or approved automatically.

## Download and verify

Work in your application's folder. Remove the packages that you don't need:

```sh
CORE=0.5.2
RELEASE="https://github.com/rore/keir-core/releases/download/v$CORE"
curl -fLO "$RELEASE/keir-runtime-node-$CORE.tgz"
curl -fLO "$RELEASE/keir-java-runtime-maven-$CORE.zip"
curl -fLO "$RELEASE/keir-compiler-cli-$CORE.zip"
curl -fsSL "$RELEASE/SHA256SUMS" | sha256sum --check --ignore-missing
```

Each file must say `OK`. If your Mac has no `sha256sum`, use `shasum -a 256` with the same options.

<details>
<summary>Windows PowerShell</summary>

```powershell
$ErrorActionPreference = 'Stop'
$core = '0.5.2'
$release = "https://github.com/rore/keir-core/releases/download/v$core"
$files = "keir-runtime-node-$core.tgz", "keir-java-runtime-maven-$core.zip", "keir-compiler-cli-$core.zip"
foreach ($file in @($files) + 'SHA256SUMS') { Invoke-WebRequest -UseBasicParsing "$release/$file" -OutFile $file }
foreach ($file in $files) {
  $hash = (Get-FileHash $file -Algorithm SHA256).Hash.ToLowerInvariant()
  if (-not (Select-String -Path SHA256SUMS -SimpleMatch "$hash  $file" -Quiet)) { throw "Checksum mismatch: $file" }
}
```

</details>

Check the files before you extract or load them. Record the release and the checksums with your other dependencies. If you redistribute Keir, include its license and third-party notices.

<a id="install-and-run-in-nodejs"></a>
## Install the Node.js runtime

```sh
npm install ./keir-runtime-node-0.5.2.tgz
```

Keep the package file where it is, because your `package.json` and lockfile point to it.

Import `bindModel`, `prepareProgram` and `invokeProgram` from `@keir/runtime-node`. [Embed Keir](embedding.md) explains how to use them.

<a id="configure-and-run-in-java"></a>
## Install the Java runtime

The ZIP contains a small Maven repository. Extract it into a `java-runtime` folder in your project:

```sh
unzip keir-java-runtime-maven-0.5.2.zip -d java-runtime
```

In PowerShell, use `Expand-Archive keir-java-runtime-maven-0.5.2.zip java-runtime`.

Add it to your POM:

```xml
<repositories>
  <repository>
    <id>keir-release</id>
    <url>file://${project.basedir}/java-runtime/maven</url>
  </repository>
</repositories>
<dependencies>
  <dependency>
    <groupId>dev.keir</groupId>
    <artifactId>keir-runtime-java</artifactId>
    <version>0.5.2</version>
  </dependency>
</dependencies>
```

Then build as usual, and keep the extracted folder with your project. Maven downloads the runtime's own dependencies.

Maven may warn that checksum files are missing for the Keir packages. That's why you check the ZIP before you extract it.

[FollowUp.java](../examples/node-host/follow-up/FollowUp.java) is a complete Java host to start from.

## Use the compiler

```sh
unzip keir-compiler-cli-0.5.2.zip -d compiler
java -jar compiler/keir-compiler-java-0.5.2-cli.jar source.yaml dcm.json > artifact.json
```

In PowerShell, use `Expand-Archive keir-compiler-cli-0.5.2.zip compiler`. Use PowerShell 7.4 or later for the second line, because older versions change the output.

Pass your extension's source and your application's model. The compiler writes the compiled extension, called the **artifact**. If there's a problem, it writes the error to standard error and exits with a nonzero code.

## Install the authoring SDK

You need the [Node.js runtime](#download-and-verify) from Core 0.5.2 and the SDK, both in your application's folder. The SDK includes the compiler and the assistant's instructions, so you don't download those.

```sh
SDK=0.1.2
RELEASE="https://github.com/rore/keir-core/releases/download/authoring-sdk-v$SDK"
curl -fLO "$RELEASE/keir-authoring-$SDK.tgz" &&
curl -fsSL "$RELEASE/SHA256SUMS" | sha256sum --check &&
npm install ./keir-runtime-node-0.5.2.tgz "./keir-authoring-$SDK.tgz"
```

<details>
<summary>Windows PowerShell</summary>

```powershell
$ErrorActionPreference = 'Stop'
$release = 'https://github.com/rore/keir-core/releases/download/authoring-sdk-v0.1.2'
$file = 'keir-authoring-0.1.2.tgz'
Invoke-WebRequest -UseBasicParsing "$release/$file" -OutFile $file
Invoke-WebRequest -UseBasicParsing "$release/SHA256SUMS" -OutFile SHA256SUMS-authoring
$hash = (Get-FileHash $file -Algorithm SHA256).Hash.ToLowerInvariant()
if (-not (Select-String -Path SHA256SUMS-authoring -SimpleMatch "$hash  $file" -Quiet)) { throw "Checksum mismatch: $file" }
npm install ./keir-runtime-node-0.5.2.tgz "./$file"
```

</details>

For the optional screens, also install React 18 or later.

Next, [embed authoring](../authoring-sdk/README.md). It starts with an example that you can run.

**Building your own assistant instead?** Get the [instructions for an assistant](agents/assistant-instructions.md) for your model.

## Next

- [Embed Keir in your application](embedding.md)
- [Build an authoring assistant](agents/extension-assistant.md)
