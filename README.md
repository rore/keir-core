# Keir

**Keir lets people add their own rules to an app, safely, by asking for them in plain language.**

Every app has settings. But sooner or later someone wants something the settings don't cover: "when I finish a task like this, create a follow-up". Usually that means custom code, or waiting for a new feature.

With Keir, an AI assistant turns the request into a small rule. Keir checks the rule before it can run, and the app stays in control of what it does.

![Keir fills the gap between fixed settings and custom code.](docs/images/missing-middle.svg)

## How it works

1. **The app says what rules may do.** For example: read a task, create a task.
2. **An AI assistant writes the rule** in the Keir language, using only what the app allows.
3. **Keir checks it.** A rule that uses anything else is rejected.
4. **The app tries it on examples, and a person approves it.**
5. **Keir runs it inside the app.** No AI is involved at this point, so the rule does the same thing every time.

![The app publishes what rules may do, AI writes a rule, Keir checks it, and the app runs it.](docs/images/how-it-works.svg)

Keir provides three things: the **language** rules are written in, the **compiler** that checks them, and the **runtime** that runs them, for Java and Node.js. Your app provides the rest: its data, permissions, the AI assistant and the approval screens.

## See it

- [Watch the 1.5-minute video](https://youtu.be/1gO92NGgxmo)
- [Follow one rule from request to result](docs/guided-tour.md), with screenshots
- [Run the demo app](https://github.com/rore/keir-demo-app)

## Use it

- [Run your first rule](docs/quickstart.md)
- [Look inside: how Keir really works](docs/inside-keir.md)
- [All documentation](docs/README.md)

## Project

Download packages from [GitHub Releases](https://github.com/rore/keir-core/releases). To help build Keir, see [Contributing](CONTRIBUTING.md) and the [roadmap](roadmap/scope.md).

Keir Core uses the [Apache License 2.0](LICENSE). Bundled components keep their [own notices](THIRD-PARTY.md).
