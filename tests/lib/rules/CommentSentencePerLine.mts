import parser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';

import { CommentSentencePerLine } from '../../../lib/rules/CommentSentencePerLine.mts';
import { namedCase }              from '../../../lib/utils.mts';

const ruleTester = new RuleTester({
	languageOptions : {
		ecmaVersion : 2022,
		parser,
		sourceType  : 'module',
	},
});

const message = 'Start this sentence on its own line: one sentence per line fits in the same number of lines or fewer';
const options = [ { maxLen : 60 } ];

ruleTester.run('comment-sentence-per-line', CommentSentencePerLine.toEslintRule(), {
	valid : [
		namedCase('accepts one sentence per line', `
/**
 * The first sentence is here.
 * The second sentence is here.
 */
const a = 1;
`, { options }),

		namedCase('accepts two short sentences sharing a line that does not wrap', `
/**
 * Short one. Short two.
 * Another line.
 */
const a = 1;
`, { options }),

		namedCase('accepts a wrap when one sentence per line would take more lines', `
/**
 * A sentence that is long enough to need most of a line. And
 * another one that also needs most of a line to say its piece.
 */
const a = 1;
`, { options }),

		namedCase('does not split after e.g. or i.e.', `
/**
 * Pass a value, e.g. Monday or Tuesday, and the day
 * is set for you.
 */
const a = 1;
`, { options }),

		namedCase('does not split after an abbreviation such as etc.', `
// Fields such as names, dates etc. Are all checked here and
// nothing else is.
const a = 1;
`, { options }),

		namedCase('does not split inside backticks', `
/**
 * Calls \`load(). Then\` on the store and waits for the
 * result.
 */
const a = 1;
`, { options }),

		namedCase('does not split inside parentheses or a link tag', `
/**
 * Loads the row (see the docs. They explain) and then
 * returns {@link Row. Saved} to the caller.
 */
const a = 1;
`, { options }),

		namedCase('leaves a URL alone', `
/**
 * See https://example.com/a.B for more on how it
 * works.
 */
const a = 1;
`, { options }),

		namedCase('leaves list items alone', `
/**
 * - The first item. It wraps
 *   onto the next line.
 * - The second item.
 */
const a = 1;
`, { options }),

		namedCase('leaves JSDoc tags and everything after them alone', `
/**
 * Loads the row.
 * @param id The id. It wraps
 * onto the next line.
 */
function load(id) {}
`, { options }),

		namedCase('leaves fenced code alone', `
/**
 * \`\`\`
 * run(). Then
 * stop();
 * \`\`\`
 */
const a = 1;
`, { options }),

		namedCase('leaves a line that shares the comment opener alone', `
/** The first sentence. The second
 * sentence ends here. */
const a = 1;
`, { options }),

		namedCase('leaves trailing comments alone', `
const a = 1; // The first. The second
const b = 2; // ends here.
`, { options }),

		namedCase('leaves eslint directives alone', `
// eslint-disable-next-line no-console -- Logs. It
// is fine.
console.log(1);
`, { options }),

		namedCase('does not join paragraphs split by a blank line', `
/**
 * The first paragraph. Its second
 *
 * sentence ends in the next paragraph.
 */
const a = 1;
`, { options }),
	],

	invalid : [
		namedCase('reflows the example from the request', {
			code : `
/**
 * What the rental application writes on the record; only a US property's asks for the driver's licence. The email too on
 * the listing link: an invite's is the one the Landlord invited.
 */
export const fields = [];
`,
			output : `
/**
 * What the rental application writes on the record; only a US property's asks for the driver's licence.
 * The email too on the listing link: an invite's is the one the Landlord invited.
 */
export const fields = [];
`,
			options : [ { maxLen : 130 } ],
			errors  : [ { message, line : 3, column : 106 } ],
		}),

		namedCase('reflows a run of line comments', {
			code : `
function f() {
	// The first sentence is short. The second one
	// wraps onto the next line.
}
`,
			output : `
function f() {
	// The first sentence is short.
	// The second one wraps onto the next line.
}
`,
			options,
			errors : [ { message } ],
		}),

		namedCase('reflows a block comment without stars', {
			code : `
/*
  The first sentence is short. The second one
  wraps onto the next line.
*/
const a = 1;
`,
			output : `
/*
  The first sentence is short.
  The second one wraps onto the next line.
*/
const a = 1;
`,
			options,
			errors : [ { message } ],
		}),

		namedCase('reflows into fewer lines and keeps the rest of the comment', {
			code : `
/**
 * First. Second
 * goes here. Third
 * ends.
 *
 * @param id The id.
 */
function load(id) {}
`,
			output : `
/**
 * First.
 * Second goes here.
 * Third ends.
 *
 * @param id The id.
 */
function load(id) {}
`,
			options,
			errors : [ { message, line : 3, column : 11 } ],
		}),

		namedCase('rewraps a long sentence within the same number of lines', {
			code : `
/**
 * Short. A longer sentence
 * that needs most of the space
 * on a line and then a bit more.
 * Done.
 */
const a = 1;
`,
			output : `
/**
 * Short.
 * A longer sentence that needs most of the space on a line
 * and then a bit more.
 * Done.
 */
const a = 1;
`,
			options : [ { maxLen : 62 } ],
			errors  : [ { message } ],
		}),

		namedCase('splits after a question or exclamation mark', {
			code : `
// Why not? Because the second
// sentence wraps!
const a = 1;
`,
			output : `
// Why not?
// Because the second sentence wraps!
const a = 1;
`,
			options,
			errors : [ { message } ],
		}),

		namedCase('keeps CRLF line endings', {
			code   : '/**\r\n * First. Second\r\n * ends.\r\n */\r\nconst a = 1;\r\n',
			output : '/**\r\n * First.\r\n * Second ends.\r\n */\r\nconst a = 1;\r\n',
			options,
			errors : [ { message } ],
		}),
	],
});
