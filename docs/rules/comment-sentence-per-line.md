# comment-sentence-per-line

Starts each sentence of a comment on its own line when a sentence starts partway through a line and wraps
onto the next one, and putting every sentence of that paragraph on a line of its own would take no more
lines than it does now. Text that takes the same space reads more easily when each sentence starts at the
left edge.

The autofix reflows the paragraph: each sentence starts a new line, and a sentence too long for one line is
wrapped at the last word that fits within `maxLen`.

- A paragraph is a run of prose lines in a block or JSDoc comment, or in `//` comments that sit alone on
  consecutive lines at the same column. Two short sentences that share a line without wrapping are left
  alone.
- A sentence ends at `.`, `!` or `?` followed by a space and a capital letter. A period inside backticks,
  brackets, braces (such as `{@link …}`) or double quotes does not end one, and neither does a period
  after an abbreviation (`e.g.`, `i.e.`, `etc.`, `vs.`, `U.S.`), an initial or an ellipsis. A URL has no
  space after its periods, so it never splits.
- These lines end a paragraph and are never reflowed: blank lines, list items (`-`, `*`, `+`, `1.`),
  headings, quotes, tables, HTML tags, fenced code and lines indented past the paragraph's text, a JSDoc
  tag and every line after it, and the lines that hold a block comment's `/*` or `*/`.
- `//` comments after code on the same line, triple-slash directives and tool directives (`eslint-…`,
  `@ts-…`, `#region`, `global`, `istanbul`, …) are left alone.

## Options

- `maxLen` (default `120`): the longest a reflowed line may be, counting its indent and comment prefix.
- `tabWidth` (default `4`): the columns a tab counts for, as in `max-len`.

```js
'local-rules/comment-sentence-per-line' : [ 'error', { maxLen : 120 } ]
```

## Example

```ts
/**
 * What the rental application writes on the record; only a US property's asks for the driver's licence. The email too on
 * the listing link: an invite's is the one the Landlord invited.
 */
```

Gets autofixed to:

```ts
/**
 * What the rental application writes on the record; only a US property's asks for the driver's licence.
 * The email too on the listing link: an invite's is the one the Landlord invited.
 */
```

A paragraph whose sentences would need more lines on their own, such as two long sentences that each fill
most of a line, is left as it is.
