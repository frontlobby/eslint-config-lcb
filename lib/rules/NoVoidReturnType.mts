import type { Rule } from 'eslint';
import type { Node } from 'estree';

import { BaseESLintRule }     from '../BaseESLintRule.mts';
import { hasCommentsInRange } from '../utils.mts';

const message = 'Leave out a `{{ type }}` return type: TypeScript infers it';

interface FunctionNode {
	type       : string;
	async      : boolean;
	generator  : boolean;
	body       : Node & { type: string; body?: Node[] };
	returnType : (Node & { typeAnnotation: TypeNode }) | null | undefined;
	parent     : Node & { type: string; kind?: string; method?: boolean };
	range      : [ number, number ];
}

interface TypeNode {
	type           : string;
	typeName?      : {
		type  : string;
		name? : string;
	};
	typeArguments? : { params: TypeNode[] } | null;
}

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
		type : 'suggestion',
		docs : {
			description : 'Disallow `void` and `Promise<void>` return types that TypeScript would infer',
			category    : 'Stylistic Issues',
			recommended : false,
		},
		fixable : 'code',
		schema  : [],
	} as const;

	/** One entry per function being walked, innermost last, noting whether it has returned a value so far. */
	functionStack: {
		node         : FunctionNode;
		returnsValue : boolean;
	}[] = [];

	static create(context: Rule.RuleContext): Rule.RuleListener {
		const rule  = new NoVoidReturnType(context);
		const enter = (node: Node) => rule.functionStack.push({ node : node as unknown as FunctionNode, returnsValue : false });
		const exit  = () => rule.checkFunction(rule.functionStack.pop()!);

		return {
			'FunctionDeclaration'          : enter,
			'FunctionExpression'           : enter,
			'ArrowFunctionExpression'      : enter,
			'FunctionDeclaration:exit'     : exit,
			'FunctionExpression:exit'      : exit,
			'ArrowFunctionExpression:exit' : exit,
			ReturnStatement(node) {
				const current = rule.functionStack.at(-1);
				if (current && node.argument) {
					current.returnsValue = true;
				}
			},
		};
	}

	checkFunction({ node, returnsValue }: { node: FunctionNode; returnsValue: boolean }) {
		const returnType = node.returnType;
		if (!returnType || returnsValue || node.generator || node.body.type !== 'BlockStatement') {
			return;
		}

		const typeName = getInferableTypeName(returnType.typeAnnotation, node.async);
		if (!typeName || isGetter(node) || (!isMethodOrDeclaration(node) && endsInThrow(node))) {
			return;
		}

		const tokenBefore               = this.sourceCode.getTokenBefore(returnType as unknown as Rule.Node)!;
		const range: [ number, number ] = [ tokenBefore.range[1], returnType.range![1] ];

		this.context.report({
			node : returnType as unknown as Rule.Node,
			message,
			data : { type : typeName },
			...(hasCommentsInRange(this.sourceCode, ...range) ? {} : { fix : fixer => fixer.removeRange(range) }),
		});
	}

}

/** `void` for a plain function, `Promise<void>` for an async one, or null when the type is neither of those. */
function getInferableTypeName(type: TypeNode, isAsync: boolean): string | null {
	if (!isAsync) {
		return type.type === 'TSVoidKeyword' ? 'void' : null;
	}

	const isPromiseOfVoid = type.type === 'TSTypeReference'
		&& type.typeName?.type === 'Identifier'
		&& type.typeName.name === 'Promise'
		&& type.typeArguments?.params.length === 1
		&& type.typeArguments.params[0]!.type === 'TSVoidKeyword';

	return isPromiseOfVoid ? 'Promise<void>' : null;
}

function isGetter(node: FunctionNode): boolean {
	return node.parent.kind === 'get';
}

/** Methods and function declarations whose end can't be reached are still inferred as `void`, not `never`. */
function isMethodOrDeclaration(node: FunctionNode): boolean {
	return node.type === 'FunctionDeclaration'
		|| node.parent.type === 'MethodDefinition'
		|| (node.parent.type === 'Property' && node.parent.method === true);
}

function endsInThrow(node: FunctionNode): boolean {
	return node.body.body?.at(-1)?.type === 'ThrowStatement';
}
