import { BaseESLintRule } from '../BaseESLintRule.mjs';
import { hasCommentsInRange } from '../utils.mjs';
const message = 'Leave out a `{{ type }}` return type: TypeScript infers it';
/**
 * Remove `: void` from functions and methods, and `: Promise<void>` from async ones, when TypeScript would infer the
 * same type without it.
 *
 * Only functions with a block body that never returns a value are changed, since that is when the inferred type is
 * `void`. The rule leaves alone an expression-bodied arrow function, where `void` deliberately discards the value of
 * its expression; a getter, which TypeScript requires to return a value unless typed otherwise; a function or arrow
 * function whose body ends in `throw`, which TypeScript would type as returning `never`; and signatures without a
 * body, such as overloads, abstract methods, and interface members, which have nothing to infer from.
 */
export class NoVoidReturnType extends BaseESLintRule {
    static meta = {
        type: 'suggestion',
        docs: {
            description: 'Disallow `void` and `Promise<void>` return types that TypeScript would infer',
            category: 'Stylistic Issues',
            recommended: false,
        },
        fixable: 'code',
        schema: [],
    };
    /** One entry per function being walked, innermost last, noting whether it has returned a value so far. */
    functionStack = [];
    static create(context) {
        const rule = new NoVoidReturnType(context);
        const enter = (node) => rule.functionStack.push({ node: node, returnsValue: false });
        const exit = () => rule.checkFunction(rule.functionStack.pop());
        return {
            'FunctionDeclaration': enter,
            'FunctionExpression': enter,
            'ArrowFunctionExpression': enter,
            'FunctionDeclaration:exit': exit,
            'FunctionExpression:exit': exit,
            'ArrowFunctionExpression:exit': exit,
            ReturnStatement(node) {
                const current = rule.functionStack.at(-1);
                if (current && node.argument) {
                    current.returnsValue = true;
                }
            },
        };
    }
    checkFunction({ node, returnsValue }) {
        const returnType = node.returnType;
        if (!returnType || returnsValue || node.generator || node.body.type !== 'BlockStatement') {
            return;
        }
        const typeName = getInferableTypeName(returnType.typeAnnotation, node.async);
        if (!typeName || isGetter(node) || (!isMethodOrDeclaration(node) && endsInThrow(node))) {
            return;
        }
        const tokenBefore = this.sourceCode.getTokenBefore(returnType);
        const range = [tokenBefore.range[1], returnType.range[1]];
        this.context.report({
            node: returnType,
            message,
            data: { type: typeName },
            ...(hasCommentsInRange(this.sourceCode, ...range) ? {} : { fix: fixer => fixer.removeRange(range) }),
        });
    }
}
/** `void` for a plain function, `Promise<void>` for an async one, or null when the type is neither of those. */
function getInferableTypeName(type, isAsync) {
    if (!isAsync) {
        return type.type === 'TSVoidKeyword' ? 'void' : null;
    }
    const isPromiseOfVoid = type.type === 'TSTypeReference'
        && type.typeName?.type === 'Identifier'
        && type.typeName.name === 'Promise'
        && type.typeArguments?.params.length === 1
        && type.typeArguments.params[0].type === 'TSVoidKeyword';
    return isPromiseOfVoid ? 'Promise<void>' : null;
}
function isGetter(node) {
    return node.parent.kind === 'get';
}
/** Methods and function declarations whose end can't be reached are still inferred as `void`, not `never`. */
function isMethodOrDeclaration(node) {
    return node.type === 'FunctionDeclaration'
        || node.parent.type === 'MethodDefinition'
        || (node.parent.type === 'Property' && node.parent.method === true);
}
function endsInThrow(node) {
    return node.body.body?.at(-1)?.type === 'ThrowStatement';
}
