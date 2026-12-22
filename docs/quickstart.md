# Getting started with Keir

Run an extension that creates a follow-up whenever someone completes a task in one project. Then change it and compile your version.

**You need:**

- a copy of this repository
- Node.js 24, which includes npm
- JDK 21, for changing the extension or running it in Java

Run every command from the top folder of the repository. The first run downloads some packages.

<a id="run-the-example"></a>
## Run the precompiled example

Set it up once:

```sh
node scripts/setup-node-example.mjs
```

Then run it:

```sh
node examples/node-host/follow-up/run.mjs
```

You should see:

```text
task1 CREATED CONFIRMED | Follow up
task2 NO_OP -
task3 UNCERTAIN UNKNOWN
```

The first word is the extension's result, and the second says what happened to the write. Three tasks were completed:

- **task1** is in the chosen project, so the extension created a follow-up.
- **task2** is in another project, so nothing happened.
- **task3** shows a lost connection. The follow-up may or may not have been created, and Keir says so instead of guessing.

This example uses a pretend task app, so nothing real is saved.

## Change the extension and compile it

Here is the extension: [source.yaml](../examples/node-host/follow-up/source.yaml). [Inside Keir](inside-keir.md#2-the-source-the-extension-itself) explains it line by line.

1. Copy it:

   ```sh
   mkdir -p .tools/follow-up
   cp examples/node-host/follow-up/source.yaml .tools/follow-up/source.yaml
   ```

2. Open the copy and change `Follow up` to `Review launch task`.

3. Build the compiler, compile your extension and run it:

   ```sh
   MAVEN_USER_HOME="$PWD/.tools/maven" ./mvnw -Dmaven.repo.local=.tools/maven/repository -pl compiler-java -am -DskipTests package &&
     java -jar compiler-java/target/keir-compiler-java-0.1.0-SNAPSHOT-cli.jar \
       .tools/follow-up/source.yaml examples/node-host/follow-up/dcm.json > .tools/follow-up/artifact.json &&
     node examples/node-host/follow-up/run.mjs .tools/follow-up/artifact.json
   ```

<details>
<summary>Windows PowerShell 7.4 or later</summary>

Edit the copied file after `Copy-Item`, before you run the rest.

```powershell
New-Item -ItemType Directory -Force .tools/follow-up | Out-Null
Copy-Item examples/node-host/follow-up/source.yaml .tools/follow-up/source.yaml
$env:MAVEN_USER_HOME = "$PWD/.tools/maven"
.\mvnw.cmd "-Dmaven.repo.local=.tools/maven/repository" -pl compiler-java -am "-DskipTests" package
if ($LASTEXITCODE -ne 0) { throw 'Compiler build failed' }
java -jar compiler-java/target/keir-compiler-java-0.1.0-SNAPSHOT-cli.jar .tools/follow-up/source.yaml examples/node-host/follow-up/dcm.json > .tools/follow-up/artifact.json
if ($LASTEXITCODE -ne 0) { throw 'Compilation failed' }
node examples/node-host/follow-up/run.mjs .tools/follow-up/artifact.json
```

</details>

The first line now shows your title:

```text
task1 CREATED CONFIRMED | Review launch task
```

If you make a mistake, the compiler tells you what's wrong and nothing runs. Try it: change `tasks.create` to `tasks.delete`.

You've now changed an extension, compiled it and run it.

<a id="run-in-java"></a>
## Optional: run it in Java

The same compiled extension runs in Java. You need JDK 21.

```sh
MAVEN_USER_HOME="$PWD/.tools/maven" ./mvnw -Dmaven.repo.local=.tools/maven/repository -pl runtime-java -am -Dmaven.test.skip=true package org.apache.maven.plugins:maven-dependency-plugin:3.11.0:copy-dependencies -DincludeScope=runtime
java -cp 'runtime-java/target/keir-runtime-java-0.1.0-SNAPSHOT.jar:runtime-java/target/dependency/*' examples/node-host/follow-up/FollowUp.java
```

<details>
<summary>Windows PowerShell</summary>

```powershell
$env:MAVEN_USER_HOME = "$PWD/.tools/maven"
.\mvnw.cmd "-Dmaven.repo.local=.tools/maven/repository" -pl runtime-java -am "-Dmaven.test.skip=true" package org.apache.maven.plugins:maven-dependency-plugin:3.11.0:copy-dependencies "-DincludeScope=runtime"
if ($LASTEXITCODE -ne 0) { throw 'Runtime build failed' }
java -cp 'runtime-java/target/keir-runtime-java-0.1.0-SNAPSHOT.jar;runtime-java/target/dependency/*' examples/node-host/follow-up/FollowUp.java
```

</details>

It prints the same three lines. To run your changed extension, add `.tools/follow-up/artifact.json` to the end of the last command.

<a id="try-a-pre-operation-decision"></a>
## Optional: try a pre-operation decision

This extension checks an operation before the application saves it, and returns ALLOW or DENY. Here are its [source](../examples/node-host/pre-operation/source.yaml) and [model](../examples/node-host/pre-operation/dcm.json).

```sh
node examples/node-host/pre-operation/run.mjs
```

You'll see three attempts to save something. "Native attempts" counts how often the app went on to save.

```text
allow ALLOWED | native attempts=1
deny DENIED | native attempts=0 | Operation restricted.
unavailable BLOCKED | native attempts=0
```

- **allow:** the app may go on to its own checks and save.
- **deny:** the extension said no and gave a reason.
- **unavailable:** the extension couldn't read what it needed, so the app didn't save.

<details>
<summary>Run it in Java</summary>

Build the Java runtime first, as shown above. Then:

```sh
java -cp 'runtime-java/target/keir-runtime-java-0.1.0-SNAPSHOT.jar:runtime-java/target/dependency/*' examples/node-host/pre-operation/BeforeOperation.java
```

In PowerShell, replace the `:` between the two paths with `;`.

</details>

## Next

- [Look inside Keir](inside-keir.md) to understand what just happened.
- [Install the packages](installation.md) in your own project.
- [Embed Keir](embedding.md) in your application.
- [See all examples](../examples/README.md).
