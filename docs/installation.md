# Install Keir

Add a released version of Keir to your own application. To try Keir first, use [Getting started](quickstart.md) instead.

Keir packages come from [GitHub Releases](https://github.com/rore/keir-core/releases), not from npm or Maven Central. Their third-party dependencies still come from the usual npm and Maven repositories.

| Package | Install it if |
| --- | --- |
| Node.js runtime | your application runs extensions in Node.js |
| Java runtime | your application runs extensions in Java |
| Compiler | you need to compile extensions |
| [Authoring SDK](#install-the-authoring-sdk) | your Node app lets people author and check extensions with an assistant |
| [Authoring companion](#optional-authoring-companion) | you're building an AI assistant that writes extensions |

## Choose a release

Core and the optional Authoring SDK ship separately. For new installs, use this pairing:

| Core runtimes and compiler | Compatible Authoring SDK |
| --- | --- |
| [Core 0.5.2](https://github.com/rore/keir-core/releases/tag/v0.5.2) | [Authoring SDK 0.1.1](https://github.com/rore/keir-core/releases/tag/authoring-sdk-v0.1.1) |

The compiler and the Java runtime need JDK 21. The Node.js runtime needs Node.js 24. For [authoring](#install-the-authoring-sdk), use Node.js 24.14.1 or later and JDK 21.

For another release, read its notes for what it needs. Check that it [supports your application's model format](specs/compiler-artifact.md#source-and-artifact-identity). Then keep a record of the release tag, file names and checksums with your dependencies.

Installing a new release doesn't change your existing extensions. They keep their approved, compiled versions. Nothing is recompiled, migrated or approved automatically.

The commands below are for PowerShell. Start in an empty folder outside the Keir repository.

## Download and verify

This script downloads and verifies Core packages only. Enter the version without the leading `v`, for example `0.5.2`. For authoring, keep just the Node.js runtime in `$assets`, then [install the SDK](#install-the-authoring-sdk).

```powershell
$ErrorActionPreference = 'Stop'
$version = Read-Host 'Selected Core release version (without v)'
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Use an explicit release version' }
$release = "https://github.com/rore/keir-core/releases/download/v$version"
$assets = @(
  "keir-compiler-cli-$version.zip"
  "keir-runtime-node-$version.tgz"
  "keir-java-runtime-maven-$version.zip"
)
Invoke-WebRequest -UseBasicParsing "$release/SHA256SUMS" -OutFile SHA256SUMS
$pins = @{}
foreach ($line in Get-Content SHA256SUMS) {
  if ($line -notmatch '^([0-9a-f]{64})  ([^/\\]+)$') { throw 'Invalid checksum record' }
  $digest, $name = $Matches[1], $Matches[2]
  if ($pins.ContainsKey($name)) { throw "Duplicate checksum: $name" }
  $pins[$name] = $digest
}
foreach ($name in $assets) {
  if (-not $pins.ContainsKey($name)) { throw "Missing checksum: $name" }
  Invoke-WebRequest -UseBasicParsing "$release/$name" -OutFile $name
  if ((Get-FileHash $name -Algorithm SHA256).Hash.ToLowerInvariant() -ne $pins[$name]) {
    throw "Checksum mismatch: $name"
  }
}
```

Remove the lines you don't need from `$assets`. Keep `SHA256SUMS` with the packages, and check the files before you extract or load them. If you redistribute Keir, include its license and third-party notices.

## Use the compiler

You need the Java version named in the release notes.

```powershell
Expand-Archive "keir-compiler-cli-$version.zip" compiler
java -jar "./compiler/keir-compiler-java-$version-cli.jar" source.yaml dcm.json
if ($LASTEXITCODE -ne 0) { throw 'Compilation failed' }
```

Pass your extension's source and your application's model. The compiler writes the compiled extension to standard output. If there's a problem, it writes the error to standard error and exits with a nonzero code.

Save the output as raw bytes, because PowerShell can change text. The [full example](examples/installation-core-0.3.0.md#compile-the-bundled-rule) shows how.

<a id="install-and-run-in-nodejs"></a>
## Install the Node.js runtime

Run this in your application's folder, with the checked package in it:

```powershell
npm install --cache .npm-cache --no-audit --no-fund "./keir-runtime-node-$version.tgz"
if ($LASTEXITCODE -ne 0) { throw 'npm installation failed' }
```

Keep the package file where it is, because your lockfile points to it.

Import `bindModel`, `prepareProgram` and `invokeProgram` from `@keir/runtime-node`. [Embed Keir](embedding.md) explains how to use them.

<a id="configure-and-run-in-java"></a>
## Install the Java runtime

The ZIP contains a small Maven repository. Extract it into your project:

```powershell
Expand-Archive "keir-java-runtime-maven-$version.zip" java-runtime
```

Add it to your POM. Replace `SELECTED_VERSION` with your version:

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
    <version>SELECTED_VERSION</version>
  </dependency>
</dependencies>
```

Then build as usual. Keep the extracted folder with your project. The runtime JAR doesn't include its dependencies; Maven downloads them.

Maven may warn that checksum files are missing for the Keir packages. That's why you check the ZIP before extracting it. The [full Java example](examples/installation-core-0.3.0.md#configure-and-run-in-java) has a complete POM and host.

## Install the authoring SDK

Use the [verified Node.js runtime](#download-and-verify) from Core 0.5.2. Download `keir-authoring-0.1.1.tgz` and `SHA256SUMS` from [Authoring SDK 0.1.1](https://github.com/rore/keir-core/releases/tag/authoring-sdk-v0.1.1) into a separate folder. Check the SDK archive against that release's checksum. Put both verified archives in your Node application folder and run:

```powershell
npm install --cache .npm-cache --no-audit --no-fund "./keir-runtime-node-0.5.2.tgz" "./keir-authoring-0.1.1.tgz"
if ($LASTEXITCODE -ne 0) { throw 'npm installation failed' }
```

The SDK carries its own checked authoring packet, compiler and notices. Add React 18 or later to import Studio from `@keir/authoring/studio`. The server-side `@keir/authoring` entry does not need React. See [Embed authoring](../authoring-sdk/README.md) for the host inputs and workflow.

## Optional authoring companion

The companion gives an AI assistant the language instructions, schemas and examples it needs to write extensions. It isn't needed to run them, and it gives the assistant no permissions.

[Choose the edition](agents/authoring-companion.md#choose-an-edition) that matches your Keir version, and check it against its own published checksum. The Core `SHA256SUMS` file may not include it.

<a id="verification-boundary"></a>
## Next

- [Embed Keir in your application](embedding.md)
- [A complete installation, step by step](examples/installation-core-0.3.0.md), recorded with Core 0.3.0. It proves only that release.
