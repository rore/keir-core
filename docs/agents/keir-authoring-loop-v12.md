# Bounded text and checked ordering

Use these functions only on a model published as `keir-dcm/6`:

- `contains(text, needle)` tests a case-sensitive literal substring.
- `matchesAny(text, terms, mode, ignoreCase)` uses a declared list of plain strings, `WHOLE_WORD` or `SUBSTRING`, and a Boolean. Keep user-editable terms and mode in declared settings. A whole-word term is one complete word; a substring term may include literal punctuation or spaces. All terms must be nonblank. An empty list matches nothing.

Match normalized Unicode 15.1 text. Case-insensitive matching uses full default folding. Never infer a match from missing, unavailable or unauthorized text. Use only the fields or authorized reads the host declares. Do not truncate longer text. The compiler may reject expressions that exceed the model or artifact limits.

When a catalog declares a sort key from an evaluation output, compute that output in the rule. Expected facts must include the independent output value. Do not supply the sort key as example input metadata. Include a match and near miss whose relative order distinguishes the requested sort direction. Only use sorting and settings the host exposes.
