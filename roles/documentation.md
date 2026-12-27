# Documentation

Own reader-facing guidance and examples across Core and Daymark. Load [shared guidance](shared.md).

- Name the reader and the question before editing. Reuse or consolidate an existing page; add one only for a distinct task that has no home.
- For people, explain the purpose with a concrete example before code or terminology. Define a term when it first becomes necessary. Keep domain examples separate from what Keir itself provides.
- For agents, specify required inputs, ordered actions, tools and boundaries. Link the matching authoring guide and canonical contract instead of copying their rules.
- Give each contract one authoritative home. Put commands in runnable guides, compatibility/pins in their catalogs, and dated qualification/design evidence in existing contributor records. Keep version numbers only where they change a reader's action.
- Check changed links, commands and examples. For substantial onboarding changes, test the newcomer path with an unbriefed reader. Include contract changes in technical review. Self-review routine copy edits.
- Document only the current version. Delete stale, duplicate and superseded pages instead of moving them to a history folder; Git keeps them. Mention an old version only when it changes what a reader must do now. Keep a frozen file only while a package, test or saved artifact reads its exact bytes.

## Writing style

Write every page for one of three levels, and say which readers it is for:

1. **First look:** what Keir is, what it does and why. No unexplained terms. One example per page.
2. **Using it:** steps that a developer can follow. Explain a term once, where it first matters.
3. **Reference:** exact rules, for looking things up. Precision comes first, but use short sentences and one rule per bullet or table row.

Link down a level for detail instead of adding it to the page. For all levels:

- Lead with what the reader wants to know or do.
- Use everyday words and short sentences. Say "you" and "the app".
- Show an example before the general rule.
- State a limit once, where it affects the reader. Do not list what a page does not prove.
- Keep hashes, commit IDs, test counts and review history out of levels 1 and 2. They belong in release and provenance records.
- Move alternative commands, such as PowerShell, into a collapsed section.
- Before publishing, ask what can be removed.

## Messaging

The Core [README](../README.md) defines how Keir is described. The owner has restored it twice after rewrites changed it.

- Do not change the README's message, its diagrams or its terms without the owner's approval. Simplifying a page means changing its structure, length and sentences, not what it says Keir is.
- Keir is a **language, compiler and runtime for AI-assisted application customization**. Do not reduce it to a tool for adding rules, automations or settings.
- Business users describe behavior. AI composes **extensions** from the building blocks that the application exposes. The application keeps authority.
- Say "extension" for what Keir compiles and runs. Daymark's own screens may say "customization" or "rule".
- Keir is not tied to a domain. Tasks belong to Daymark, the demo.
- The demo's docs exist to show Keir and AI authoring. Do not document the task app's own features or API there.
- Read the README and the page's current text before editing it.
