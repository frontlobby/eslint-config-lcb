---
name: eslint-rule-authoring
description: How to write or change a custom ESLint rule in this repo (lib/rules/*.mts), including where small generic helpers go. Read before adding a rule, changing a rule, or writing a helper function such as isComment, isClassField, getLeadingComments or a line-break builder. Covers the shared helpers in lib/utils.mts, the rule class shape, tests, docs, and registering a rule in eslintLocalRules.mts and baseRules.mjs.
---

# Writing ESLint rules

## Scope

Custom rules under `lib/rules/`, the shared helpers in `lib/utils.mts` and `lib/alignment.mts`, their tests under
`tests/lib/rules/`, their docs under `docs/rules/`, and how they are registered and enabled. It does not cover the
choice of third-party rules in `baseRules.mjs`.

## Shared helpers go in `lib/utils.mts`

**A small helper that knows nothing about one rule belongs in `lib/utils.mts`, and every rule uses it from there.**
Examples: whether a token is a comment, whether a class member is a field or a method, the comments directly above a
node, the whitespace for a line break plus indent. Don't write a private copy in a rule file, even a one-liner.

- **Look before you write.** Read the exports of `lib/utils.mts` (and `lib/alignment.mts` for `=` alignment) before
  adding a helper to a rule. If one does nearly what you need, extend it, or add a small sibling next to it.
- **Move duplicates when you find them.** If a rule already has a private helper that another rule needs, move it to
  `lib/utils.mts` and update both rules in the same change. Check the tests of every rule that uses it.
- **Keep rule-specific helpers in the rule.** A helper that encodes one rule's policy (what counts as a short guard,
  how an import is rebuilt) stays at the bottom of that rule's file. The test is: would another rule want this exact
  behaviour? If yes, it goes in utils.
- **Write utils for any caller.** Take the `SourceCode` as the first argument rather than reading `this`, accept the
  loosest type that works (such as `{ type: string }`), and give each export a one-line doc comment saying what it
  returns, not how.

Helpers already in `lib/utils.mts`, by area:

| Area | Helpers |
|------|---------|
| Lines and whitespace | `isSingleLine`, `getLine`, `getReplacementLine`, `getLineIndent`, `getIndentOfLine`, `getChildIndent`, `getLineEnding`, `getVisualWidth`, `countBlankLines`, `getLineBreakGap`, `collapseExcessBlankLines`, `trimBlankLines` |
| Comments | `isComment`, `isTrailingComment`, `getLeadingComments`, `getLeadingJsDocComment`, `hasCommentsInRange` |
| Class members | `isClassField`, `isClassMethod` |
| Line length options | `getWrapMaxLen`, `getUnwrapMaxLen`, `maxLenSchema` |
| AST checks | `hasPropsWithValues`, `isLiteralTrue`, `isPropertyAnIdentifierWithName`, `isObjectAnIdentifierWithName`, `isRequireCall` and friends |
| Rule plumbing and tests | `getSourceCode`, `namedCase`, `trimCodeWhitespace` |

`lib/alignment.mts` holds the shared `=` alignment logic: `findAlignedToken`, `splitIntoRuns`, `reportMisalignedRun`.

## Rule shape

- Each rule is a class extending `BaseESLintRule` (`lib/BaseESLintRule.mts`) with `static meta`, `static create`,
  and instance methods that use `this.context` and `this.sourceCode`. It is exported to ESLint with
  `toEslintRule()`.
- A whitespace-only fix uses `fixable: 'whitespace'`. Don't fix a range that holds a comment: report without a fix
  (`hasCommentsInRange` checks this).
- In new code, build line breaks with `getLineEnding` or `getLineBreakGap` rather than a bare `'\n'`, so a file with
  CRLF line endings keeps them. Some older rules, such as `interface-layout`, still write `'\n'`.

## Adding a rule

1. Write `lib/rules/<Name>.mts` and `tests/lib/rules/<Name>.mts`. Tests use `RuleTester` and `namedCase`, with
   `@typescript-eslint/parser` whenever the rule handles TypeScript syntax.
2. Register it in `eslintLocalRules.mts` (alphabetical by rule name).
3. Enable it in `baseRules.mjs` in all three places: the `rules` object, the destructure that pulls local rules out,
   and the `rules` of the exported config.
4. Document it in `docs/rules/<rule-name>.md`.
5. Run `npm test`, then `npm run lint`, which builds `dist/` (committed, and what consumers load) and lints this repo
   with its own rules. Fix any new errors the rule finds in this repo's sources.

## Canonical files

| File | Why |
|------|-----|
| `lib/utils.mts` | Shared small helpers. Check here first |
| `lib/alignment.mts` | Shared `=` alignment logic |
| `lib/BaseESLintRule.mts` | Base class for every rule |
| `lib/rules/ClassFieldsNewline.mts` | A compact rule built on the shared comment and class-member helpers |
| `eslintLocalRules.mts` | Rule name to rule registry |
| `baseRules.mjs` | Where rules are enabled for consumers |

## Update triggers

Update this skill in the same change when:

- A helper is added to, renamed in, or removed from `lib/utils.mts` or `lib/alignment.mts` (update the table)
- The rule class shape, test setup, or registration steps change
- A canonical file moves or is renamed
