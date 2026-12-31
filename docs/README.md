# Keir documentation

The pages are in four levels. Start at the top, and go deeper when you need more detail.

## 1. Understand what Keir is

- [What Keir is and how it works](../README.md)
- [Guided tour](guided-tour.md): follow a request until it's a running extension
- [Mini-apps](mini-apps.md): several extensions that work together, with a walkthrough
- [Keir rules by example](customizations.md): what extensions can express

## 2. Build with Keir

Follow these in order:

1. [Getting started](quickstart.md): run and change an extension
2. [Install the packages](installation.md) in your application
3. [Embed Keir](embedding.md): connect your application's data and operations, choose when extensions run, and apply changes safely
4. [Build an authoring assistant](agents/extension-assistant.md): let people describe the behavior they want. For Node.js, there's an [SDK with a runnable example](../authoring-sdk/README.md)

A coding assistant can do steps 2 and 3 with the [integration checklist](agents/host-integration-assistant.md). There are more [examples](../examples/README.md) to run and read.

## 3. Look inside

- [Inside Keir](inside-keir.md): the model, the language, the compiler and the runtime, followed through one real extension
- [How Daymark uses Keir](https://github.com/rore/keir-demo-app/blob/main/docs/read-extension-lifecycle.md): a complete application, from the request to the saved result

## 4. Look up exact behavior

The [Keir specification](specs/README.md) is the complete technical reference. It lists each question with the page that answers it, including [which formats go together](specs/compiler-artifact.md#source-and-artifact-identity). The [JSON schemas](../schemas/) show what the files look like.

## For contributors

[Contributing](../CONTRIBUTING.md) · [Roadmap](../roadmap/scope.md) · [Releases](https://github.com/rore/keir-core/releases) · [Engineering records](internal/README.md)
