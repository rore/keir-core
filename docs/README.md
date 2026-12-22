# Keir documentation

Start at the top. Go further down only when you need more detail.

## 1. Get the idea

No technical background needed.

- [How Keir works](guided-tour.md): one rule, from request to result.
- [What rules can do](customizations.md): five examples in plain words.

## 2. Try it and use it

For developers.

- [Run your first rule](quickstart.md)
- [Install Keir](installation.md) in your own project
- [Add Keir to your app](embedding.md)
- [Build an AI assistant that writes rules](agents/README.md)

## 3. Understand how it works

Start with [Inside Keir](inside-keir.md). It explains the model, the language, the compiler and the runtime, using one real rule. It's the best way into the reference below.

## 4. Look up exact behavior

The [specification](specs/README.md) is precise and complete. It's meant for looking things up, not for reading from start to finish.

| I need the exact rules for… | Read |
| --- | --- |
| Writing a rule | [Language](specs/language.md) |
| Expressions, lists and time | [Expressions](specs/workflow-expressions.md) |
| Describing what an app offers | [Model](specs/domain-model.md) |
| What the compiler checks and produces, and which versions fit together | [Compiler](specs/compiler-artifact.md) |
| Running a rule, limits and failures | [Runtime](specs/runtime.md) |
| Calling Keir from Java or Node.js | [API](specs/host-model-binding.md) |
| Rules that run before something is saved | [Decisions before saving](specs/pre-operation-decisions.md) |
| File formats | [JSON schemas](../schemas/) |

## For people working on Keir

[Contributing](../CONTRIBUTING.md) · [Roadmap](../roadmap/scope.md) · [Release records](releases/) · [Design notes and history](internal/README.md)
