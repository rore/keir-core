# Text matching

Use `contains(input.title, "renewal")` for a case-sensitive literal substring. Use `matchesAny(input.title, params.terms, params.mode, params.ignoreCase)` for editable criteria. Both return Boolean and make no host calls.

```yaml
- id: matched
  let: {cel: "matchesAny(input.title, params.terms, params.mode, params.ignoreCase)"}
```

Both functions need `keir/5` source and a `keir-dcm/6` model. See [which formats go together](compiler-artifact.md#source-and-artifact-identity) and a [complete source](../../conformance/keir-6/text.keir.json). Both take plain `String` text. `contains` takes one plain `String` needle. `matchesAny` takes a model-declared list of plain `String` values with at most 16 entries, a model enum containing exactly `WHOLE_WORD` and `SUBSTRING`, and a Boolean `ignoreCase`. Substring metacharacters have no special meaning.

- Normalize both text and terms to NFC using Unicode 15.1.0. If `ignoreCase` is true, apply the Unicode 15.1.0 full default fold (C and F mappings), then normalize to NFC again. Match transformed Unicode scalar sequences. There is no locale, compatibility normalization, or mark removal.
- In `WHOLE_WORD`, a word is a maximal run of Unicode letters, marks, numbers, or ASCII underscore with at least one letter or number. A term must be one such word after transformation. In `SUBSTRING` and `contains`, punctuation and surrounding whitespace are literal.
- A term cannot be empty or entirely Unicode 15.1.0 `White_Space`. Validate all terms before matching, including those after a would-be hit. Valid empty text or an empty list returns false. Invalid terms or modes fail the expression.
- Each original text or term is limited to 256 UTF-8 bytes, each intermediate transformed value to 1,024. Reject overflow. A host can expose a separately authorized and bounded equivalent read for private or longer text, or report the value unavailable.

Node hosts can call `validTextMatchSettings(terms, mode, ignoreCase)` before offering or approving editable criteria, even with an empty record set. It uses the same validation as `matchesAny`. The model and host still enforce any tighter list limit.

## Limits

The compiler and both runtimes independently count every checked occurrence, including skipped branches and handlers. Charge 2,048 per `contains` and `1,024 × (1 + declared maxItems)` per `matchesAny`. Actual list length, duplicates and early hits do not reduce the charge. An artifact exceeding 34,816 is rejected with `BUDGET_EXCEEDED`.

## Rank by a match

For a reviewed [collection](../../authoring-sdk/README.md#show-a-saved-view), a host may bind a declared integer sort key to a required `Integer` field of the checked evaluation output. Declare the binding in `isolation.collection.fields.outputFields` and pin the full declaration with the review evidence. `view.collection` continues to name the sort key. The same ordering code reads the checked output for examples and live results. It compares canonical int64 strings as exact integers. Example metadata cannot override a bound key. A missing or invalid active output fails the row and prevents a definitive result.
