# Keir evaluation preparation — edition 7

An evaluation runs on one authorized record at a time. Use only a published `REQUEST / ON_READ / EVALUATION` entrypoint. Return the complete declared record. The program cannot write, including through a guarded call. An incomplete, failed, rejected or late result is unavailable.

Use one synthetic evaluation action with every expected result field. Cover matches, near misses, exclusions and feasible intersections where one choice wins over another. For a fixed section view, supply its entrypoint, String section field and ordered section IDs and labels. Use the same IDs in the program and examples. Follow the declared hidden-record result. If there are no sections, use `null` for the view.

Keep first-match choices in one ordered expression, for example `first ? "a" : second ? "b" : "c"`. Bind conditions separately and wrap the choice in the visibility check if needed. For adjacent choices, show the earlier choice winning with the later condition both true and false if both are possible. A reported gap means the current examples did not distinguish a change; it does not establish that another example can. Append only feasible missing cases. Keep all existing cases and expected results unchanged.

Use at least one step even for a constant result. For example, bind `show` with `{"id":"show","let":{"literal":true}}`, use `{"cel":"show"}` for the Boolean result and supply literal values for the other returned fields.
