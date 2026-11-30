import parser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';

import { NoVoidReturnType } from '../../../lib/rules/NoVoidReturnType.mts';
import { namedCase }        from '../../../lib/utils.mts';

const ruleTester = new RuleTester({
	languageOptions : {
		ecmaVersion : 2022,
		parser,
		sourceType  : 'module',
	},
});

const voidError        = { message : 'Leave out a `void` return type: TypeScript infers it' };
const promiseVoidError = { message : 'Leave out a `Promise<void>` return type: TypeScript infers it' };

ruleTester.run('no-void-return-type', NoVoidReturnType.toEslintRule(), {
	valid : [
		namedCase('accepts functions without a return type', `
			function run() {}
			async function load() { await fetch(''); }
		`),

		namedCase('keeps a return type other than void', `
			function count(): number { return 1; }
			async function load(): Promise<string> { return ''; }
			async function loadMaybe(): Promise<void | string> { return; }
		`),

		namedCase('keeps void on a function that returns a value', `
			function run(): void { return other(); }
		`),

		namedCase('keeps Promise<void> on a function that is not async', `
			function load(): Promise<void> { return fetch('').then(() => {}); }
			function wait(): Promise<void> {}
		`),

		namedCase('keeps void on an expression-bodied arrow function', `
			const run = (): void => other();
			items.forEach((item): void => list.push(item));
		`),

		namedCase('keeps signatures without a body', `
			declare function run(): void;
			function format(value: string): void;
			function format(value: number): void;
			function format(value: string | number) {}
			interface Runner { run(): void; load(): Promise<void>; }
			type Callback = () => void;
			abstract class Base {
				abstract run(): void;
			}
		`),

		namedCase('keeps void on a getter', `
			class Example {
				get value(): void {}
			}
		`),

		namedCase('keeps void on an arrow function that ends in throw', `
			const fail = (): void => {
				throw new Error('failed');
			};
		`),

		namedCase('keeps void on a generator', `
			function* items(): void {}
		`),
	],

	invalid : [
		namedCase('removes void from a function declaration', {
			code   : 'function run(): void { other(); }',
			output : 'function run() { other(); }',
			errors : [ voidError ],
		}),

		namedCase('removes void from a method with a bare return', {
			code : `
				class Example {
					run(value: string) : void {
						if (!value) {
							return;
						}
						other(value);
					}
				}
			`,
			output : `
				class Example {
					run(value: string) {
						if (!value) {
							return;
						}
						other(value);
					}
				}
			`,
			errors : [ voidError ],
		}),

		namedCase('removes Promise<void> from async functions, methods, and arrow functions', {
			code : `
				async function load(): Promise<void> { await fetch(''); }
				class Example {
					async save(): Promise<void> { await fetch(''); }
					handler = async (): Promise<void> => { await fetch(''); };
				}
			`,
			output : `
				async function load() { await fetch(''); }
				class Example {
					async save() { await fetch(''); }
					handler = async () => { await fetch(''); };
				}
			`,
			errors : [ promiseVoidError, promiseVoidError, promiseVoidError ],
		}),

		namedCase('ignores values returned by nested functions', {
			code   : 'function run(): void { items.map(item => { return item; }); }',
			output : 'function run() { items.map(item => { return item; }); }',
			errors : [ voidError ],
		}),

		namedCase('removes void from the outer function only when the inner one returns a value', {
			code   : 'function outer(): void { function inner(): void { return other(); } }',
			output : 'function outer() { function inner(): void { return other(); } }',
			errors : [ voidError ],
		}),

		namedCase('removes void from a method that ends in throw', {
			code : `
				class Example {
					fail(): void {
						throw new Error('failed');
					}
				}
			`,
			output : `
				class Example {
					fail() {
						throw new Error('failed');
					}
				}
			`,
			errors : [ voidError ],
		}),

		namedCase('removes void from a function with type parameters and an object method', {
			code   : 'function run<T>(value: T): void {} const handlers = { start(): void {} };',
			output : 'function run<T>(value: T) {} const handlers = { start() {} };',
			errors : [ voidError, voidError ],
		}),

		namedCase('reports without fixing when a comment sits in the return type', {
			code   : 'function run(): /* nothing */ void {}',
			output : null,
			errors : [ voidError ],
		}),
	],
});
