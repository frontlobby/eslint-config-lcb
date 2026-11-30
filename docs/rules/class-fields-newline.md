# class-fields-newline

Requires exactly one blank line between two consecutive class fields when either of them has a comment
directly above it. Each documented field then reads as its own block, rather than its comment running
into the field above. Undocumented fields on consecutive lines are left together, where
[`align-class-fields`](align-class-fields.md) lines them up.

- A comment directly above a field, with no blank line in between, documents that field. JSDoc and line
  comments both count.
- A comment after a field on the same line belongs to that field, so the blank line goes after it.
- A gap that holds any other comment, such as a `#region` marker set apart by blank lines, is left
  alone.
- Only gaps between two fields are checked. Gaps next to methods belong to
  [`class-methods-newline`](class-methods-newline.md).

## Options

Set `between` to `'all'` to require the blank line between every pair of consecutive fields, documented
or not. The default is `'documented'`.

```js
'local-rules/class-fields-newline' : [ 'error', { between : 'all' } ]
```

## Example

```ts
class FormPage {
	/** The form as last saved. */
	savedForm: Form = null;
	/** Whether there is a page before this one. */
	hasPageBefore = false;
	isSaving      = false;
}
```

Gets autofixed to:

```ts
class FormPage {
	/** The form as last saved. */
	savedForm: Form = null;

	/** Whether there is a page before this one. */
	hasPageBefore = false;

	isSaving = false;
}
```

The padding on `isSaving` is removed by `align-class-fields`, since the field no longer has a neighbour
to align with.
