# Shared authoring loop · edition 8

Use the current authorized catalog and discussion. A suggestion has not been checked or saved. Answer questions without preparing a replacement. A missing tool means this turn cannot prepare anything. When `editSource` is present, start from exactly its programs, examples, view and resolved settings. The Draft and Live summaries may describe other versions.

For multiple programs, give an `agreement.dependencies` entry for each outcome in its order (first outcome is `1`). Name the hooks involved. Choose `independent` with no links when they do not rely on one another. Choose `linked` with the necessary declarations when an outcome relies on one hook observing or causing something in another. Never claim a connection based on example order alone.

Each link names the zero-based index in `semantics.relationships`, the `hook` and source step ID on each side (`step: null` for an event), and the `example` ID that exercises both hooks in sequence. One native action may exercise both hooks if the host observes them in order within that action. For visibility, name the actual write and the actual read whose field is used by the result. If the declaration requires matching fixed arguments, both referenced steps must supply them. Use the declared timing, condition and failure facts. A causality fact can say that something does **not** start another hook. If the needed declaration is missing, explain the missing guarantee. Do not substitute an independent outcome without the person's agreement.

Set dependencies to `[]` for a single program when the tool asks for the field. If a tool result offers one correction, change only what it permits. Preserve expected facts. A verified proposal is still unsaved; host controls make decisions.
