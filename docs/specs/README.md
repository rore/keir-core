# Keir specification

The exact rules, for looking things up. To learn Keir, start with [Inside Keir](../inside-keir.md) or the [quickstart](../quickstart.md).

| Question | Page |
| --- | --- |
| **Writing an extension** | |
| What can an extension say? | [Source and expressions](language.md) |
| How do lists, optional values, numbers and time behave? | [Expression rules](workflow-expressions.md) |
| How can people change an extension's values without a new program? | [Settings](configured-settings.md) |
| How do extensions match words and substrings? | [Text matching](review-text.md) |
| **Describing the application** | |
| What data, operations and moments can an application offer? | [Application model](domain-model.md) |
| What do its events and operations mean? | [Host semantics](host-semantics.md) |
| **Compiling and running** | |
| What does the compiler produce, and what are the document formats? | [Compiler and artifacts](compiler-artifact.md) |
| How does an application connect its operations and run an extension? | [Host API](host-model-binding.md) |
| What happens during a run, a failure or a timeout? What are the limits? | [Runtime](runtime.md) |
| **Kinds of extensions** | |
| How does an extension allow or block an operation? | [Pre-operation decisions](pre-operation-decisions.md) |
| How does an extension work out a result for a record without changing it? | [Read-only evaluation](host-model-binding.md#read-only-evaluation) |
| How do several extensions work as one unit? | [Mini-app contract](mini-app.md) |
| **Checking** | |
| How is a simulated run described and compared? | [Verification scenarios](scenarios.md) |

The [JSON schemas](../../schemas/) describe the structure of each file. A schema can't check types, permissions or whether two files belong together.

Grouping records, previewing changes and applying them safely are part of the [authoring SDK](../../authoring-sdk/README.md), not the language.
