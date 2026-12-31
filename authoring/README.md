# Files behind the authoring SDK

You don't need this folder to use Keir. The [authoring SDK](../authoring-sdk/README.md) loads these files for you. To learn what they do, read [Instructions for an assistant](../docs/agents/assistant-instructions.md).

- `instructions/` holds the text for AI models, and a manifest for each part.
- The other files are the proposal tool and the code that describes and checks a proposal.

A number such as `v7` in a name is one part of the current set, not a version to choose. The SDK picks the parts from your options and checks their exact bytes, so don't edit or rename them.
