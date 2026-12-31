# Files behind the authoring SDK

You don't need this folder to use Keir. The [authoring SDK](../authoring-sdk/README.md) loads these files for you. To learn what they do, read [Instructions for an assistant](../docs/agents/assistant-instructions.md).

| File | Content |
| --- | --- |
| `instructions/` | The text for the AI model: how to work, and the language |
| `candidate.mjs` | The tool that the model calls with a proposal, and the reader for its answer |
| `host-semantics.mjs` | Reads the application's description of its events and operations |
| `programs.mjs`, `review.mjs`, `links.mjs` | Describe in words what a proposal does |
| `altered-copies.mjs`, `examples.mjs` | Change one part at a time to find what the examples don't show |
| `bundle.mjs` | Joins the code into the one file that the SDK ships |

The SDK checks these files against one pinned digest before it uses them. After a change, run `node --test authoring/*.test.mjs`. The first test shows the new digest. Review the change, then set `PREPARATION_PIN` in `authoring-sdk/preparation-packet.mjs`.
