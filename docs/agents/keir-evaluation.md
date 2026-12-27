# Keir authoring preparation — edition 4

The edition-3 instructions and language reference also apply here.

An evaluation runs when the host reads one authorized record. Use only a published `REQUEST / ON_READ / EVALUATION` entrypoint. It returns the exact declared closed record. It has no writes, even behind a false guard, and does not authorize any native operation. An incomplete, failed, rejected or late evaluation is unavailable.

Use a synthetic evaluation action for each example. Its expected facts give every required returned value. Cover both matches and near misses, exclusions, and the record where competing conditions are both true. A condition that changes placement or another returned value still needs an example. The host compares exact results independently; an unavailable copy proves nothing.

If the host declares a section field and the request uses fixed sections, provide `view` with the evaluation entrypoint, its section field, and the ordered `{id, label}` sections. Use the same IDs in the program and examples. For first-match precedence, bind the Boolean conditions separately and keep the entire ordered choice in one expression, such as `first ? "a" : second ? "b" : "c"`. Use that expression or its name inside the visibility check. For competing adjacent choices, show the earlier choice winning with the later condition both true and false. Use `null` for an evaluation with no section view. Follow the host's declared result for a hidden record.
