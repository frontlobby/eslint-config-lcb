import type { Rule, RuleTester, SourceCode }              from 'eslint';
import type { Comment, Expression, Node, SourceLocation } from 'estree';
import _ from 'lodash';

type NodeWithParent = Node & { parent?: Node | null };

/** Anything with a source location, so rules with their own node interfaces need no cast. */
interface Located {
	loc? : SourceLocation | null;
}

interface MaxLenOptions {
	maxLen       : number;
	maxLenBuffer : number;
}

export function hasPropsWithValues(node: Node | null | undefined, attributes: Record<string, unknown>): boolean {
	if (!node) {
		return false;
	}
	return _.isEmpty(attributes) ? true : _.every(attributes, (val, key) => _.get(node, key) === attributes[key]);
}

type SourceCodeContext = Rule.RuleContext & {
	sourceCode?: SourceCode;
	getSourceCode?: () => SourceCode;
};

export function getSourceCode(context: Rule.RuleContext): SourceCode {
	const ctx = context as SourceCodeContext;
	return ctx.sourceCode ?? ctx.getSourceCode!();
}

export function isSingleLine(node: Located): boolean {
	return node.loc!.start.line === node.loc!.end.line;
}

export function getLine(node: Located, sourceCode: SourceCode): string {
	return sourceCode.lines[node.loc!.start.line - 1]!;
}

/** The line `node` sits on with `replacement` in its place, from the start of its first line to the end of its last. */
export function getReplacementLine(node: Located, replacement: string, sourceCode: SourceCode): string {
	const firstLine = sourceCode.lines[node.loc!.start.line - 1]!;
	const lastLine  = sourceCode.lines[node.loc!.end.line - 1]!;

	return firstLine.slice(0, node.loc!.start.column) + replacement + lastLine.slice(node.loc!.end.column);
}

export function getLineIndent(node: Located, sourceCode: SourceCode): string {
	return getIndentOfLine(sourceCode, node.loc!.start.line);
}

/** The leading whitespace of a line, numbered from 1. */
export function getIndentOfLine(sourceCode: SourceCode, lineNumber: number): string {
	return sourceCode.lines[lineNumber - 1]!.match(/^\s*/)![0];
}

export function getChildIndent(baseIndent: string): string {
	return `${baseIndent}\t`;
}

/** `\r\n` when the file uses it anywhere, otherwise `\n`. */
export function getLineEnding(sourceCode: SourceCode): string {
	return sourceCode.text.includes('\r\n') ? '\r\n' : '\n';
}

/** How many columns a line takes up on screen, with each tab reaching the next multiple of `tabWidth`, as `max-len` counts it. */
export function getVisualWidth(text: string, tabWidth: number): number {
	let width = 0;

	for (const char of text) {
		width = char === '\t' ? width + tabWidth - (width % tabWidth) : width + 1;
	}
	return width;
}

/** The blank lines in a run of whitespace between two pieces of code: one fewer than its line breaks. */
export function countBlankLines(whitespace: string): number {
	return Math.max(0, (whitespace.match(/\n/g)?.length ?? 0) - 1);
}

/** Whether any comment overlaps the text from `start` to `end`, even in part. */
export function hasCommentsInRange(sourceCode: SourceCode, start: number, end: number): boolean {
	return sourceCode.getAllComments().some(comment => comment.range![1] > start && comment.range![0] < end);
}

/**
 * `blankLines` empty lines followed by the indent of line `lineNumber`: the whitespace that goes between two pieces of
 * code so the second one starts that line, in the file's own line ending.
 */
export function getLineBreakGap(sourceCode: SourceCode, lineNumber: number, blankLines: number): string {
	return getLineEnding(sourceCode).repeat(blankLines + 1) + getIndentOfLine(sourceCode, lineNumber);
}

/** Shrinks each run of two or more blank lines in `text` to one, keeping the indent of the line after the run. */
export function collapseExcessBlankLines(text: string): string {
	return text.replace(/(?:\r?\n[^\S\r\n]*){3,}/g, consecutiveLineBreaks => {
		const lineEnding = consecutiveLineBreaks.includes('\r\n') ? '\r\n' : '\n';
		const indent     = consecutiveLineBreaks.match(/[^\S\r\n]*$/)?.[0] ?? '';

		return `${lineEnding}${lineEnding}${indent}`;
	});
}

/** `lines` without the empty strings at either end. */
export function trimBlankLines(lines: string[]): string[] {
	const first = lines.findIndex(Boolean);

	return first === -1 ? [] : lines.slice(first, lines.findLastIndex(Boolean) + 1);
}

/** Whether a token, such as one from `getTokenBefore` with `includeComments`, is a comment. */
export function isComment(token: { type: string } | null | undefined): token is Comment {
	return token?.type === 'Line' || token?.type === 'Block';
}

/**
 * Whether a comment starts on the line where the code before it ends, so it belongs to that code.
 * A comment after an opening `{` does not count, since no code before it on that line could own it.
 */
export function isTrailingComment(sourceCode: SourceCode, comment: Comment): boolean {
	const before = sourceCode.getTokenBefore(comment, { includeComments : true });

	return Boolean(before) && !isComment(before) && before!.value !== '{' && before!.loc!.end.line === comment.loc!.start.line;
}

/**
 * The comments directly above `node`, with no blank line between any two of them or between the last one and `node`,
 * leaving out a comment that trails other code on its line.
 */
export function getLeadingComments(sourceCode: SourceCode, node: Node): Comment[] {
	const comments: Comment[] = [];
	let nextStartLine         = node.loc!.start.line;
	let candidate             = sourceCode.getTokenBefore(node, { includeComments : true });

	while (isComment(candidate) && candidate.loc!.end.line >= nextStartLine - 1 && !isTrailingComment(sourceCode, candidate)) {
		comments.unshift(candidate);
		nextStartLine = candidate.loc!.start.line;
		candidate     = sourceCode.getTokenBefore(candidate, { includeComments : true });
	}

	return comments;
}

/** The JSDoc block right before `node`, with nothing but whitespace between them. */
export function getLeadingJsDocComment(sourceCode: SourceCode, node: Node): Comment | null {
	const before = sourceCode.getTokenBefore(node, { includeComments : true });

	return isComment(before) && before.type === 'Block' && before.value.startsWith('*') ? before : null;
}

const classFieldTypes  = new Set([ 'PropertyDefinition', 'TSAbstractPropertyDefinition', 'AccessorProperty', 'TSAbstractAccessorProperty' ]);
const classMethodTypes = new Set([ 'MethodDefinition', 'TSAbstractMethodDefinition' ]);

/** Whether a class member is a field: a property, an `accessor` property, or an abstract one of either. */
export function isClassField(member: { type: string }): boolean {
	return classFieldTypes.has(member.type);
}

/** Whether a class member is a method, including constructors, getters, setters, and abstract methods. */
export function isClassMethod(member: { type: string }): boolean {
	return classMethodTypes.has(member.type);
}

/**
 * The longest a line may be before a rule wraps it over several lines.
 *
 * Rules that wrap a construct whose line is too long, and unwrap it again once it fits, take a `maxLen` and a
 * `maxLenBuffer`. The buffer adds hysteresis on both sides of `maxLen`, so a construct sitting just above the limit
 * does not ping-pong between the two forms on successive lint passes:
 *
 * - **Wrap** when the single-line length is `> maxLen + maxLenBuffer`
 * - **Unwrap** when the collapsed length is `<= maxLen - maxLenBuffer` (see getUnwrapMaxLen)
 *
 * Lengths between those thresholds are left unchanged.
 * The rules default `maxLenBuffer` to `5`; set it to `0` to wrap above `maxLen` and unwrap at or below it.
 *
 * @example maxLen 140, maxLenBuffer 10
 * - Single line 141 chars → stay single line (141 <= 150)
 * - Single line 151 chars → wrap to multiline
 * - Collapsed 138 chars → stay multiline (138 > 130)
 * - Collapsed 129 chars → unwrap to single line (129 <= 130)
 */
export function getWrapMaxLen({ maxLen, maxLenBuffer }: MaxLenOptions): number {
	return maxLen + maxLenBuffer;
}

/** The longest a collapsed line may be for a rule to unwrap it onto one line; see getWrapMaxLen. */
export function getUnwrapMaxLen({ maxLen, maxLenBuffer }: MaxLenOptions): number {
	return Math.max(0, maxLen - maxLenBuffer);
}

/** Schemas for the `maxLen` and `maxLenBuffer` options that getWrapMaxLen and getUnwrapMaxLen read. */
export const maxLenSchema = {
	maxLen : {
		type    : 'integer',
		minimum : 1,
	},
	maxLenBuffer : {
		type    : 'integer',
		minimum : 0,
	},
} as const;

function isNodeAnIdentifierWithName(node: Node, subNode: string, name: string): boolean {
	return hasPropsWithValues(node, { [`${subNode}.type`] : 'Identifier', [`${subNode}.name`] : name });
}

export function isPropertyAnIdentifierWithName(node: Node, name: string): boolean {
	return isNodeAnIdentifierWithName(node, 'property', name);
}

export function isObjectAnIdentifierWithName(node: Node, name: string): boolean {
	return isNodeAnIdentifierWithName(node, 'object', name);
}

function isUnaryExpression(scope: NodeWithParent, operator: string): boolean {
	return scope.parent?.type === 'UnaryExpression' && (scope.parent as { operator: string }).operator === operator;
}

export function isRequireCallLiteral(node: Node | null | undefined): boolean {
	if (!node || node.type !== 'CallExpression') {
		return false;
	}

	return isNodeAnIdentifierWithName(node, 'callee', 'require')
		&& node.arguments.length === 1
		&& node.arguments[0]!.type === 'Literal';
}

export function isRequireCallArrayExpression(node: Node | null | undefined): boolean {
	if (!node || node.type !== 'CallExpression') {
		return false;
	}

	return isNodeAnIdentifierWithName(node, 'callee', 'require')
		&& node.arguments.length > 0
		&& node.arguments[0]!.type === 'ArrayExpression';
}

export function isRequireCall(node: Node | null | undefined): boolean {
	return isRequireCallLiteral(node) || isRequireCallArrayExpression(node);
}

export function getLiteralModuleNamesFromRequireCall(node: Node): Expression[] {
	if (!isRequireCall(node) || node.type !== 'CallExpression') {
		return [];
	}

	if (isRequireCallLiteral(node)) {
		return node.arguments.filter((arg): arg is Expression => arg.type === 'Literal');
	}

	const firstArgument = node.arguments[0];
	if (!firstArgument || firstArgument.type !== 'ArrayExpression') {
		return [];
	}
	return firstArgument.elements.filter((element): element is Expression => element !== null && element.type === 'Literal');
}

export function lodashAutofix(
	node: NodeWithParent,
	context: Rule.RuleContext,
	type: string,
	fixer: Rule.RuleFixer
): ReturnType<Rule.RuleFixer['replaceText']> | undefined {
	let scope: NodeWithParent = node.parent as NodeWithParent;
	if (!scope || scope.type !== 'CallExpression' || scope.arguments.length > 1) {
		return;
	}

	const arg  = scope.arguments[0] as Node;
	let negate = false;

	if (isUnaryExpression(scope, '!')) {
		negate = !negate;
		scope  = scope.parent as NodeWithParent;
	}

	if (isUnaryExpression(scope, '!')) {
		negate = !negate;
		scope  = scope.parent as NodeWithParent;
	}

	const fixToAppend = negate ? ` !== ${type}` : ` === ${type}`;
	const sourceCode  = getSourceCode(context);
	let fixedCode     = sourceCode.getText(arg) + fixToAppend;
	if (scope.parent?.type === 'BinaryExpression') {
		fixedCode = `(${fixedCode})`;
	}
	return fixer.replaceText(scope, fixedCode);
}

export function namedCase(
	name: string,
	testCase: string,
	options?: Omit<RuleTester.ValidTestCase, 'name' | 'code'>,
): RuleTester.ValidTestCase & { name: string };

export function namedCase(
	name: string,
	testCase: RuleTester.InvalidTestCase,
	options?: Omit<RuleTester.ValidTestCase, 'name' | 'code'>,
): RuleTester.InvalidTestCase & { name: string };

export function namedCase(
	name: string,
	testCase: RuleTester.ValidTestCase,
	options?: Omit<RuleTester.ValidTestCase, 'name' | 'code'>,
): RuleTester.ValidTestCase & { name: string };

export function namedCase(
	name: string,
	testCase: string | RuleTester.ValidTestCase | RuleTester.InvalidTestCase,
	options: Omit<RuleTester.ValidTestCase, 'name' | 'code'> = {}
): (RuleTester.ValidTestCase | RuleTester.InvalidTestCase) & { name: string } {
	const base = typeof testCase === 'string' ? { code : testCase } : testCase;
	return { ...base, ...options, name };
}

export function trimCodeWhitespace<T>(testCases: T): T {
	if (Array.isArray(testCases)) {
		return testCases.map(trimCodeWhitespace) as T;
	}

	if (typeof testCases === 'object' && testCases !== null) {
		return Object.fromEntries(Object.entries(testCases).map(([ key, value ]) => {
			if ((key === 'code' || key === 'output') && typeof value === 'string') {
				return [ key, value
					.split('\n')
					.map(line => line.replace(/^\s+/, ''))
					.join('\n')
					.trim() ];
			}

			return [ key, trimCodeWhitespace(value) ];
		})) as T;
	}

	return testCases;
}

export function isLiteralTrue(node: Node): boolean {
	return node.type === 'Literal' && node.value === true;
}
