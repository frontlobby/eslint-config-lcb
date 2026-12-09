import type { AST, Rule } from 'eslint';
import type { Comment }   from 'estree';

import { BaseESLintRule }                from '../BaseESLintRule.mts';
import { getLineEnding, getVisualWidth } from '../utils.mts';

const message = 'Start this sentence on its own line: one sentence per line fits in the same number of lines or fewer';

const defaultMaxLen   = 120;
const defaultTabWidth = 4;

/** Words that end in a period without ending a sentence, compared in lower case without the period. */
const abbreviations = new Set([
	'al', 'approx', 'cf', 'co', 'dr', 'eg', 'etc', 'fig', 'ie', 'inc', 'jr', 'ltd', 'mr', 'mrs', 'ms', 'no', 'sr', 'st', 'viz', 'vs',
]);

/** Line comments that configure a tool rather than describe code, such as `// eslint-disable-line`. */
const directivePattern = /^(?:eslint\b|eslint-|global\b|globals\b|exported\b|jshint\b|@ts-|#(?:end)?region\b|prettier-ignore|istanbul\b|c8\b|webpack[A-Z])/;

/** A line of a comment that is not running prose: a list item, heading, quote, table row or HTML tag. */
const structuredLinePattern = /^(?:[-*+]\s|\d+[.)]\s|[#>|<])/;

/** A comment line, split into the prefix that sets it apart as a comment (indent, `*` or `//`) and its text. */
interface CommentLine {
	prefix       : string;
	content      : string;
	contentStart : number;
	contentEnd   : number;
	/** Whether the line is running prose that may be reflowed with the lines around it. */
	isProse      : boolean;
}

interface Sentence {
	start : number;
	end   : number;
}

interface CommentSentencePerLineOptions {
	maxLen?   : number;
	tabWidth? : number;
}

/**
 * Report a comment sentence that starts partway through a line and wraps onto the next one, when putting every sentence
 * of the paragraph on a line of its own would take no more lines than it does now. The autofix does that reflow.
 *
 * A paragraph is a run of prose lines in a block comment or in consecutive `//` comments. Blank lines, list items,
 * headings, fenced or indented code, JSDoc tags and everything after the first tag, and lines that share the `/*` or
 * `*\/` of a block comment all end a paragraph and are never reflowed. A period inside backticks, brackets or quotes, or
 * after an abbreviation such as `e.g.`, does not end a sentence, and a sentence only starts with a capital letter.
 */
export class CommentSentencePerLine extends BaseESLintRule {

	static meta = {
		type : 'layout',
		docs : {
			description : 'Start each sentence of a comment on its own line when that takes no more lines',
			category    : 'Stylistic Issues',
			recommended : false,
		},
		fixable : 'code',
		schema  : [ {
			type       : 'object',
			properties : {
				maxLen : {
					type    : 'integer',
					minimum : 1,
				},
				tabWidth : {
					type    : 'integer',
					minimum : 1,
				},
			},
			additionalProperties : false,
		} ],
	} as const;

	maxLen: number;
	tabWidth: number;

	constructor(context: Rule.RuleContext) {
		super(context);

		const options = context.options[0] as CommentSentencePerLineOptions | undefined;
		this.maxLen   = options?.maxLen ?? defaultMaxLen;
		this.tabWidth = options?.tabWidth ?? defaultTabWidth;
	}

	static create(context: Rule.RuleContext): Rule.RuleListener {
		const rule = new CommentSentencePerLine(context);

		return {
			Program() {
				rule.checkComments();
			},
		};
	}

	checkComments() {
		const lineCommentGroup: Comment[] = [];

		for (const comment of this.sourceCode.getAllComments() as Comment[]) {
			if (comment.type === 'Block') {
				this.checkLines(this.getBlockCommentLines(comment));
				continue;
			}

			if (!this.isAloneOnLine(comment)) {
				continue;
			}

			const previous = lineCommentGroup.at(-1);
			if (previous && (comment.loc!.start.line !== previous.loc!.start.line + 1 || comment.loc!.start.column !== previous.loc!.start.column)) {
				this.checkLines(this.getLineCommentLines(lineCommentGroup.splice(0)));
			}

			lineCommentGroup.push(comment);
		}

		this.checkLines(this.getLineCommentLines(lineCommentGroup));
	}

	/** The lines of a block comment, where those holding its opening `/*` or closing `*\/` are never prose. */
	getBlockCommentLines(comment: Comment): CommentLine[] {
		const { start, end } = comment.loc!;
		if (start.line === end.line || /^\*?\s*(?:eslint|global|exported|jshint|istanbul|c8|webpack)/.test(comment.value)) {
			return [];
		}

		const lines: CommentLine[] = [];

		for (let lineNumber = start.line + 1; lineNumber < end.line; lineNumber++) {
			const text      = this.sourceCode.lines[lineNumber - 1]!;
			const lineStart = this.sourceCode.getIndexFromLoc({ line : lineNumber, column : 0 });
			const prefix    = /^[ \t]*(?:\*(?!\/)[ \t]*)?/.exec(text)![0];
			const content   = text.slice(prefix.length).trimEnd();

			lines.push(this.makeLine(prefix, content, lineStart + prefix.length));
		}

		return lines;
	}

	/** The lines of a run of `//` comments, each alone on its own line, one under the other. */
	getLineCommentLines(comments: Comment[]): CommentLine[] {
		return comments.map(comment => {
			const text    = this.sourceCode.lines[comment.loc!.start.line - 1]!;
			const indent  = text.slice(0, comment.loc!.start.column);
			const spacing = /^[ \t]*/.exec(comment.value)![0];
			const content = comment.value.slice(spacing.length).trimEnd();
			const line    = this.makeLine(`${indent}//${spacing}`, content, comment.range![0] + 2 + spacing.length);
			if (comment.value.startsWith('/') || directivePattern.test(content)) {
				line.isProse = false;
			}
			return line;
		});
	}

	makeLine(prefix: string, content: string, contentStart: number): CommentLine {
		return { prefix, content, contentStart, contentEnd : contentStart + content.length, isProse : content !== '' };
	}

	/** Mark the lines that are not prose, then check each paragraph of two or more prose lines. */
	checkLines(lines: CommentLine[]) {
		let inFence = false;
		let pastTag = false;

		for (const line of lines) {
			const isFence   = line.content.startsWith('```');
			pastTag       ||= !inFence && !isFence && line.content.startsWith('@');
			if (isFence || inFence || pastTag || structuredLinePattern.test(line.content)) {
				line.isProse = false;
			}

			if (isFence) {
				inFence = !inFence;
			}
		}

		const proseWidths = lines.filter(line => line.isProse).map(line => this.width(line.prefix));
		const baseWidth   = Math.min(...proseWidths);

		for (const line of lines) {
			if (line.isProse && this.width(line.prefix) > baseWidth) {
				line.isProse = false;
			}
		}

		let paragraph: CommentLine[] = [];

		for (const line of [ ...lines, null ]) {
			if (line?.isProse) {
				paragraph.push(line);
				continue;
			}

			if (paragraph.length > 1) {
				this.checkParagraph(paragraph);
			}

			paragraph = [];
		}
	}

	checkParagraph(paragraph: CommentLine[]) {
		const lineStarts: number[] = [];
		let text                   = '';

		for (const line of paragraph) {
			lineStarts.push(text.length);
			text += `${line.content} `;
		}
		text = text.trimEnd();

		const lineOf    = (offset: number) => lineStarts.findLastIndex(start => start <= offset);
		const sentences = splitSentences(text);

		const wrapped = sentences.find((sentence, index) => {
			const startLine = lineOf(sentence.start);
			return index > 0 && lineStarts[startLine] !== sentence.start && lineOf(sentence.end - 1) > startLine;
		});
		if (!wrapped) {
			return;
		}

		const prefix   = paragraph[0]!.prefix;
		const reflowed = sentences.flatMap(sentence => this.wrapWords(prefix, text.slice(sentence.start, sentence.end)));
		if (reflowed.length > paragraph.length) {
			return;
		}

		const startLine        = paragraph[lineOf(wrapped.start)]!;
		const reportStart      = startLine.contentStart + wrapped.start - lineStarts[lineOf(wrapped.start)]!;
		const range: AST.Range = [ paragraph[0]!.contentStart, paragraph.at(-1)!.contentEnd ];

		this.context.report({
			loc : {
				start : this.sourceCode.getLocFromIndex(reportStart),
				end   : this.sourceCode.getLocFromIndex(startLine.contentEnd),
			},
			message,
			fix : fixer => fixer.replaceTextRange(range, reflowed.join(getLineEnding(this.sourceCode) + prefix)),
		});
	}

	/** A sentence wrapped greedily into as few lines as fit within maxLen behind the prefix. */
	wrapWords(prefix: string, sentence: string): string[] {
		const lines: string[] = [];

		for (const word of sentence.split(/ +/)) {
			const last = lines.at(-1);

			if (last !== undefined && this.width(`${prefix}${last} ${word}`) <= this.maxLen) {
				lines[lines.length - 1] = `${last} ${word}`;
			}
			else {
				lines.push(word);
			}
		}
		return lines;
	}

	width(text: string): number {
		return getVisualWidth(text, this.tabWidth);
	}

	/** Whether a line comment is the only thing on its line, rather than trailing after code. */
	isAloneOnLine(comment: Comment): boolean {
		const text = this.sourceCode.lines[comment.loc!.start.line - 1]!;
		return text.slice(0, comment.loc!.start.column).trim() === '';
	}

}

/**
 * The sentences of a paragraph, as ranges of its text. A sentence ends at `.`, `!` or `?` followed by a space and a
 * capital letter, unless that mark is inside backticks, brackets or double quotes, or ends an abbreviation.
 */
function splitSentences(text: string): Sentence[] {
	const masked                = getMaskedOffsets(text);
	const sentences: Sentence[] = [];
	let start                   = 0;

	for (const match of text.matchAll(/[.!?]( +)(?=[A-Z])/g)) {
		const markIndex = match.index;
		if (masked[markIndex] || (text[markIndex] === '.' && isAbbreviation(text, markIndex))) {
			continue;
		}

		sentences.push({ start, end : markIndex + 1 });
		start = markIndex + 1 + match[1]!.length;
	}
	sentences.push({ start, end : text.length });

	return sentences;
}

/** Whether the period at `periodIndex` ends an abbreviation, an initial or an ellipsis rather than a sentence. */
function isAbbreviation(text: string, periodIndex: number): boolean {
	const word = text.slice(text.lastIndexOf(' ', periodIndex) + 1, periodIndex + 1);

	return word.endsWith('..')
		|| /^(?:[A-Za-z]\.){2,}$/.test(word)
		|| /^[A-Z]\.$/.test(word)
		|| abbreviations.has(word.slice(0, -1).toLowerCase());
}

/**
 * For each offset of the text, whether it is inside backticks, brackets or double quotes.
 * An unclosed opener masks the rest of the text, so an unbalanced line never splits.
 */
function getMaskedOffsets(text: string): boolean[] {
	const closers: Record<string, string> = { '(' : ')', '[' : ']', '{' : '}' };
	const masked: boolean[]               = [];
	const stack: string[]                 = [];

	for (let index = 0; index < text.length; index++) {
		const char     = text[index]!;
		const expected = stack.at(-1);

		if (expected === '`' || expected === '"') {
			masked.push(true);
			if (char === expected) {
				stack.pop();
			}

			continue;
		}

		if (char === expected) {
			stack.pop();
		}
		else if (char === '`' || char === '"') {
			stack.push(char);
		}
		else if (closers[char]) {
			stack.push(closers[char]);
		}

		masked.push(stack.length > 0 || char === expected);
	}

	return masked;
}
