import parser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';

import { ClassFieldsNewline } from '../../../lib/rules/ClassFieldsNewline.mts';
import { namedCase }          from '../../../lib/utils.mts';

const ruleTester = new RuleTester({
	languageOptions : {
		ecmaVersion : 2022,
		parser,
		sourceType  : 'module',
	},
});

const documentedMessage = 'A documented class field should be separated from the fields around it by exactly one blank line';
const allMessage        = 'Class fields should be separated by exactly one blank line';

ruleTester.run('class-fields-newline', ClassFieldsNewline.toEslintRule(), {
	valid : [
		namedCase('leaves undocumented fields on consecutive lines together', `
			class Example {
				first  = 1;
				second = 2;
			}
		`),

		namedCase('accepts documented fields each set apart by one blank line', `
			class Example {
				/** The first value. */
				first = 1;

				/** The second value. */
				second = 2;

				third = 3;
				fourth = 4;
			}
		`),

		namedCase('accepts a multiline JSDoc and a line comment as documentation', `
			class Example {
				/**
				 * The first value.
				 */
				first = 1;

				// The second value.
				second = 2;
			}
		`),

		namedCase('leaves a trailing comment with the field before it', `
			class Example {
				first = 1; // Not documentation for second.
				second = 2;
			}
		`),

		namedCase('leaves a gap holding a comment set apart by blank lines', `
			class Example {
				/** The first value. */
				first = 1;
				// #region MORE


				second = 2;
			}
		`),

		namedCase('ignores gaps between a field and a method', `
			class Example {
				/** The value. */
				value = 1;
				method() {}
			}
		`),

		namedCase('accepts typed fields without initializers', `
			class Example {
				/** The form as last saved. */
				savedForm: Form | null = null;

				isSaving: boolean;
			}
		`),

		namedCase('accepts decorated documented fields', `
			class Example {
				/** The label. */
				@Prop() label!: string;

				@Prop() value!: string;
			}
		`),
	],

	invalid : [
		namedCase('adds blank lines around documented fields', {
			code : `
				class Example {
					/** The form as last saved. */
					savedForm: Form = null;
					/** The questions the switches opened with. */
					startingFields: string[] = [];
					/** Whether there is a page before this one. */
					hasPageBefore = false;
					isSaving      = false;
					/** Set by Cancel and by a save. */
					isLeavingOnPurpose = false;
					templatePickerKey  = 0;
				}
			`,
			output : `
				class Example {
					/** The form as last saved. */
					savedForm: Form = null;

					/** The questions the switches opened with. */
					startingFields: string[] = [];

					/** Whether there is a page before this one. */
					hasPageBefore = false;

					isSaving      = false;

					/** Set by Cancel and by a save. */
					isLeavingOnPurpose = false;

					templatePickerKey  = 0;
				}
			`,
			errors : Array(5).fill({ message : documentedMessage }),
		}),

		namedCase('adds the blank line above a multiline JSDoc block', {
			code : `
				class Example {
					first = 1;
					/**
					 * The second value.
					 */
					second = 2;
				}
			`,
			output : `
				class Example {
					first = 1;

					/**
					 * The second value.
					 */
					second = 2;
				}
			`,
			errors : [ { message : documentedMessage } ],
		}),

		namedCase('adds the blank line after a trailing comment', {
			code : `
				class Example {
					first = 1; // Trailing.
					/** The second value. */
					second = 2;
				}
			`,
			output : `
				class Example {
					first = 1; // Trailing.

					/** The second value. */
					second = 2;
				}
			`,
			errors : [ { message : documentedMessage } ],
		}),

		namedCase('collapses several blank lines around a documented field', {
			code : `
				class Example {
					first = 1;



					/** The second value. */
					second = 2;
				}
			`,
			output : `
				class Example {
					first = 1;

					/** The second value. */
					second = 2;
				}
			`,
			errors : [ { message : documentedMessage } ],
		}),

		namedCase('adds blank lines around decorated documented fields', {
			code : `
				class Example {
					/** The label. */
					@Prop() label!: string;
					@Prop() value!: string;
				}
			`,
			output : `
				class Example {
					/** The label. */
					@Prop() label!: string;

					@Prop() value!: string;
				}
			`,
			errors : [ { message : documentedMessage } ],
		}),

		namedCase('separates every field with between: all', {
			code : `
				class Example {
					first  = 1;
					second = 2;
				}
			`,
			output : `
				class Example {
					first  = 1;

					second = 2;
				}
			`,
			options : [ { between : 'all' } ],
			errors  : [ { message : allMessage } ],
		}),

		namedCase('keeps CRLF line endings', {
			code   : 'class Example {\r\n\tfirst = 1;\r\n\t/** Second. */\r\n\tsecond = 2;\r\n}',
			output : 'class Example {\r\n\tfirst = 1;\r\n\r\n\t/** Second. */\r\n\tsecond = 2;\r\n}',
			errors : [ { message : documentedMessage } ],
		}),
	],
});
