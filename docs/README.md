# Keir documentation

The pages are in four levels. Start at the top, and go deeper when you need more detail.

## 1. Understand what Keir is

- [What Keir is and how it works](../README.md)
- [Guided tour](guided-tour.md): follow a request until it's a running extension
- [Mini-apps](mini-apps.md): several extensions that work together, with a walkthrough
- [Keir rules by example](customizations.md): what extensions can express

## 2. Build with Keir

- [Getting started](quickstart.md): run and change an extension
- [Install the packages](installation.md) in your application
- [Embed Keir](embedding.md): connect your application's data and operations
- [Build an authoring assistant](agents/README.md)

## 3. Look inside

- [Inside Keir](inside-keir.md): the model, the language, the compiler and the runtime, followed through one real extension

## 4. Look up exact behavior

The [Keir specification](specs/README.md) is the complete technical reference.

| Question | Reference |
| --- | --- |
| What can an extension say? | [Language](specs/language.md) |
| How do expressions, lists and time behave? | [Expressions](specs/workflow-expressions.md) |
| What can an application expose? | [Application model](specs/domain-model.md) |
| How does an application tell an assistant what its events and operations mean? | [Host semantics](specs/host-semantics.md) |
| What does the compiler check and produce, and which versions work together? | [Compiler and artifacts](specs/compiler-artifact.md) |
| What happens during execution, failure or timeout? | [Runtime](specs/runtime.md) |
| How does an application call Keir? | [Java and Node.js API](specs/host-model-binding.md) |
| How does an extension check an operation before it's saved? | [Pre-operation decisions](specs/pre-operation-decisions.md) |
| How do several extensions work together as one mini-app? | [Mini-app contract](specs/mini-app.md). Start with [Mini-apps](mini-apps.md) |
| How are example results checked? | [Simulation protocol](specs/single-effect.md#ordered-simulation-protocol-and-acceptance) |
| What do the files look like? | [JSON schemas](../schemas/) |

## For contributors

[Contributing](../CONTRIBUTING.md) · [Roadmap](../roadmap/scope.md) · [Release records](releases/) · [Engineering records](internal/README.md)
