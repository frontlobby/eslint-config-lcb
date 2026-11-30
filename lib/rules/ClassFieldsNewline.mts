import type { AST, Rule }     from 'eslint';
import type { Comment, Node } from 'estree';

import { BaseESLintRule } from '../BaseESLintRule.mts';
import { countBlankLines, getIndentOfLine, getLineEnding, hasCommentsInRange } from '../utils.mts';

const documentedMessage = 'A documented class field should be separated from the fields around it by exactly one blank line';
const allMessage        = 'Class fields should be separated by exactly one blank line';

const fieldTypes = new Set([ 'PropertyDefinition', 'TSAbstractPropertyDefinition', 'AccessorProperty', 'TSAbstractAccessorProperty' ]);

type ClassBody = Node & { body: Node[] };

type Between = 'documented' | 'all';

/**
 * Require exactly one blank line between two consecutive class fields when either of them has a comment above it, so
 * each documented field reads as its own block instead of running into the next field's comment. Undocumented fields
 * on consecutive lines stay together, where `align-class-fields` can line them up.
 *
 * With `between: 'all'`, every pair of consecutive fields needs the blank line.
 *
 * A comment directly above a field, with no blank line in between, belongs to that field. A comment after a field on
 * the same line belongs to the field before it. A gap holding any other comment, such as a `#region` marker set apart
 * by blank lines, is left alone.
 */
export class ClassFieldsNewline extends BaseESLintRule {

	static meta = {
		type : 'layout',
		docs : {
			description : 'Require one blank line around documented class fields',
			category    : 'Stylistic Issues',
			recommended : false,
		},
		fixable : 'whitespace',
		schema  : [ {
			type       : 'object',
			properties : {
				between : { enum : [ 'documented', 'all' ] },
			},
			additionalProperties : false,
		} ],
	} as const;

	between: Between;

	constructor(context: Rule.RuleContext) {
		super(context);
		this.between = (context.options[0] as { between?: Between } | undefined)?.between ?? 'documented';
	}

	static create(context: Rule.RuleContext): Rule.RuleListener {
		const rule = new ClassFieldsNewline(context);

		return {
			ClassBody(node: Node) {
				rule.checkClassBody(node as ClassBody);
			},
		};
	}

	checkClassBody(classBody: ClassBody): void {
		for (let index = 1; index < classBody.body.length; index++) {
			const previousField = classBody.body[index - 1]!;
			const field         = classBody.body[index]!;
			if (isField(previousField) && isField(field)) {
				this.checkFieldGap(previousField, field);
			}
		}
	}

	checkFieldGap(previousField: Node, field: Node): void {
		if (this.between === 'documented' && !this.isDocumented(previousField) && !this.isDocumented(field)) {
			return;
		}

		const gapRange: [ number, number ] = [ this.getEndWithTrailingComments(previousField), this.getStartWithLeadingComments(field) ];
		if (hasCommentsInRange(this.sourceCode, ...gapRange)) {
			return;
		}

		if (countBlankLines(this.sourceCode.text.slice(...gapRange)) === 1) {
			return;
		}

		const lineEnding = getLineEnding(this.sourceCode);
		const indent     = getIndentOfLine(this.sourceCode, this.sourceCode.getLocFromIndex(gapRange[1]).line);

		this.context.report({
			node    : field,
			message : this.between === 'all' ? allMessage : documentedMessage,
			fix     : fixer => fixer.replaceTextRange(gapRange, `${lineEnding}${lineEnding}${indent}`),
		});
	}

	isDocumented(field: Node): boolean {
		return this.getLeadingComments(field).length > 0;
	}

	getStartWithLeadingComments(field: Node): number {
		return this.getLeadingComments(field)[0]?.range![0] ?? field.range![0];
	}

	/** Where the field ends, or where the last comment after it on its final line ends. */
	getEndWithTrailingComments(field: Node): number {
		const endLine          = field.loc!.end.line;
		const trailingComments = this.sourceCode.getCommentsAfter(field).filter(comment => comment.loc!.start.line === endLine);

		return trailingComments.at(-1)?.range![1] ?? field.range![1];
	}

	/**
	 * The comments directly above a field, with no blank line between any of them and the field, leaving out a comment
	 * that follows other code on its line, since that one belongs to the code before it.
	 */
	getLeadingComments(field: Node): Comment[] {
		const comments: Comment[] = [];
		let next: Node | Comment  = field;
		let candidate             = this.sourceCode.getTokenBefore(field, { includeComments : true });

		while (candidate && isComment(candidate) && candidate.loc!.end.line >= next.loc!.start.line - 1) {
			const before = this.sourceCode.getTokenBefore(candidate, { includeComments : true });
			if (before && !isComment(before) && before.loc!.end.line === candidate.loc!.start.line) {
				break;
			}

			comments.unshift(candidate);
			next      = candidate;
			candidate = before;
		}

		return comments;
	}

}

function isField(member: Node): boolean {
	return fieldTypes.has((member as { type: string }).type);
}

function isComment(token: AST.Token | Comment): token is Comment {
	return token.type === 'Line' || token.type === 'Block';
}
