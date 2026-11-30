import { BaseESLintRule } from '../BaseESLintRule.mjs';
import { countBlankLines, getLeadingComments, getLineBreakGap, hasCommentsInRange, isClassField } from '../utils.mjs';
const documentedMessage = 'A documented class field should be separated from the fields around it by exactly one blank line';
const allMessage = 'Class fields should be separated by exactly one blank line';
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
        type: 'layout',
        docs: {
            description: 'Require one blank line around documented class fields',
            category: 'Stylistic Issues',
            recommended: false,
        },
        fixable: 'whitespace',
        schema: [{
                type: 'object',
                properties: {
                    between: { enum: ['documented', 'all'] },
                },
                additionalProperties: false,
            }],
    };
    between;
    constructor(context) {
        super(context);
        this.between = context.options[0]?.between ?? 'documented';
    }
    static create(context) {
        const rule = new ClassFieldsNewline(context);
        return {
            ClassBody(node) {
                rule.checkClassBody(node);
            },
        };
    }
    checkClassBody(classBody) {
        for (let index = 1; index < classBody.body.length; index++) {
            const previousField = classBody.body[index - 1];
            const field = classBody.body[index];
            if (isClassField(previousField) && isClassField(field)) {
                this.checkFieldGap(previousField, field);
            }
        }
    }
    checkFieldGap(previousField, field) {
        if (this.between === 'documented' && !this.isDocumented(previousField) && !this.isDocumented(field)) {
            return;
        }
        const gapRange = [this.getEndWithTrailingComments(previousField), this.getStartWithLeadingComments(field)];
        if (hasCommentsInRange(this.sourceCode, ...gapRange)) {
            return;
        }
        if (countBlankLines(this.sourceCode.text.slice(...gapRange)) === 1) {
            return;
        }
        const gap = getLineBreakGap(this.sourceCode, this.sourceCode.getLocFromIndex(gapRange[1]).line, 1);
        this.context.report({
            node: field,
            message: this.between === 'all' ? allMessage : documentedMessage,
            fix: fixer => fixer.replaceTextRange(gapRange, gap),
        });
    }
    isDocumented(field) {
        return getLeadingComments(this.sourceCode, field).length > 0;
    }
    getStartWithLeadingComments(field) {
        return getLeadingComments(this.sourceCode, field)[0]?.range[0] ?? field.range[0];
    }
    /** Where the field ends, or where the last comment after it on its final line ends. */
    getEndWithTrailingComments(field) {
        const endLine = field.loc.end.line;
        const trailingComments = this.sourceCode.getCommentsAfter(field).filter(comment => comment.loc.start.line === endLine);
        return trailingComments.at(-1)?.range[1] ?? field.range[1];
    }
}
