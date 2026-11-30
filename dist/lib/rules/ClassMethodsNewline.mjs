import { BaseESLintRule } from '../BaseESLintRule.mjs';
import { collapseExcessBlankLines, getLeadingJsDocComment, getLineBreakGap, hasCommentsInRange, isClassMethod } from '../utils.mjs';
const memberMessage = 'Class methods should be separated by exactly one blank line';
const closingBraceMessage = 'The final class method should be followed by exactly one blank line';
const getterSetterMessage = 'A getter and its setter should not be separated by a blank line';
/**
 * Require exactly one blank line between consecutive class methods and after
 * a class's final method.
 *
 * Getters, setters, constructors, and static methods are all represented by
 * `MethodDefinition` nodes, so they follow the same spacing requirement.
 */
export class ClassMethodsNewline extends BaseESLintRule {
    static meta = {
        type: 'layout',
        docs: {
            description: 'Require exactly one blank line between consecutive class methods',
            category: 'Stylistic Issues',
            recommended: false,
        },
        fixable: 'whitespace',
        schema: [],
    };
    static create(context) {
        const rule = new ClassMethodsNewline(context);
        return {
            ClassBody(node) {
                rule.checkClassBody(node);
            },
        };
    }
    checkClassBody(classBody) {
        for (let index = 1; index < classBody.body.length; index++) {
            const previousMember = classBody.body[index - 1];
            const currentMember = classBody.body[index];
            if (!isClassMethod(previousMember) || !isClassMethod(currentMember)) {
                continue;
            }
            if (hasCommentsBetweenMembers(previousMember, currentMember, this.sourceCode)) {
                this.checkCommentMemberGap(previousMember, currentMember);
                continue;
            }
            if (isGetterSetterPair(previousMember, currentMember, this.sourceCode)) {
                this.checkGetterSetterGap(previousMember, currentMember);
                continue;
            }
            this.checkMemberGap(previousMember, currentMember);
        }
        const finalMember = classBody.body.at(-1);
        if (finalMember && isClassMethod(finalMember)) {
            if (hasCommentsAfterMember(finalMember, classBody, this.sourceCode)) {
                this.checkCommentFinalGap(finalMember, classBody);
            }
            else {
                this.checkFinalMemberGap(finalMember, classBody);
            }
        }
    }
    checkMemberGap(previousMember, currentMember) {
        const blankLineCount = getBlankLineCount(previousMember, currentMember, this.sourceCode);
        if (blankLineCount === 1) {
            return;
        }
        const gapRange = [previousMember.range[1], getMemberStartRange(currentMember, this.sourceCode)];
        const hasComments = hasCommentsInRange(this.sourceCode, ...gapRange);
        const gap = getLineBreakGap(this.sourceCode, getMemberStartLine(currentMember, this.sourceCode), 1);
        this.context.report({
            node: currentMember,
            message: memberMessage,
            ...(hasComments ? {} : { fix: fixer => fixer.replaceTextRange(gapRange, gap) }),
        });
    }
    checkGetterSetterGap(getter, setter) {
        const blankLineCount = getBlankLineCount(getter, setter, this.sourceCode);
        if (blankLineCount === 0) {
            return;
        }
        const gapRange = [getter.range[1], getMemberStartRange(setter, this.sourceCode)];
        const hasComments = hasCommentsInRange(this.sourceCode, ...gapRange);
        const gap = getLineBreakGap(this.sourceCode, getMemberStartLine(setter, this.sourceCode), 0);
        this.context.report({
            node: setter,
            message: getterSetterMessage,
            ...(hasComments ? {} : { fix: fixer => fixer.replaceTextRange(gapRange, gap) }),
        });
    }
    checkCommentMemberGap(previousMember, currentMember) {
        const gapRange = [previousMember.range[1], getMemberStartRange(currentMember, this.sourceCode)];
        this.reportExcessCommentBlankLines(currentMember, gapRange, memberMessage);
    }
    checkCommentFinalGap(finalMember, classBody) {
        const gapRange = [finalMember.range[1], classBody.range[1] - 1];
        this.reportExcessCommentBlankLines(finalMember, gapRange, closingBraceMessage);
    }
    reportExcessCommentBlankLines(node, gapRange, message) {
        const gap = this.sourceCode.text.slice(...gapRange);
        const collapsedGap = collapseExcessBlankLines(gap);
        if (gap === collapsedGap) {
            return;
        }
        this.context.report({ node, message, fix: fixer => fixer.replaceTextRange(gapRange, collapsedGap) });
    }
    checkFinalMemberGap(finalMember, classBody) {
        const blankLineCount = getBlankLineCountAfterMember(finalMember, classBody, this.sourceCode);
        if (blankLineCount === 1) {
            return;
        }
        const gapRange = [finalMember.range[1], classBody.range[1] - 1];
        const hasComments = hasCommentsInRange(this.sourceCode, ...gapRange);
        this.context.report({
            node: finalMember,
            message: closingBraceMessage,
            ...(hasComments ? {} : {
                fix: fixer => fixer.replaceTextRange(gapRange, getLineBreakGap(this.sourceCode, classBody.loc.end.line, 1)),
            }),
        });
    }
}
function isGetterSetterPair(previousMember, currentMember, sourceCode) {
    const getter = previousMember;
    const setter = currentMember;
    return getter.kind === 'get'
        && setter.kind === 'set'
        && getter.static === setter.static
        && getter.key != null
        && setter.key != null
        && sourceCode.getText(getter.key) === sourceCode.getText(setter.key);
}
function hasCommentsBetweenMembers(previousMember, currentMember, sourceCode) {
    return hasCommentsInRange(sourceCode, previousMember.range[1], getMemberStartRange(currentMember, sourceCode));
}
function hasCommentsAfterMember(member, classBody, sourceCode) {
    return hasCommentsInRange(sourceCode, member.range[1], classBody.range[1] - 1);
}
function getBlankLineCount(previousMember, currentMember, sourceCode) {
    const firstGapLine = previousMember.loc.end.line;
    const lastGapLine = getMemberStartLine(currentMember, sourceCode) - 2;
    return sourceCode.lines
        .slice(firstGapLine, lastGapLine + 1)
        .filter(line => line.trim() === '')
        .length;
}
function getBlankLineCountAfterMember(member, classBody, sourceCode) {
    return sourceCode.lines
        .slice(member.loc.end.line, classBody.loc.end.line - 1)
        .filter(line => line.trim() === '')
        .length;
}
function getMemberStartRange(member, sourceCode) {
    return getLeadingJsDocComment(sourceCode, member)?.range[0] ?? member.range[0];
}
function getMemberStartLine(member, sourceCode) {
    return getLeadingJsDocComment(sourceCode, member)?.loc?.start.line ?? member.loc.start.line;
}
