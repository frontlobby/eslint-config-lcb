import js               from '@eslint/js';
import stylistic        from '@stylistic/eslint-plugin';
import tsPlugin         from '@typescript-eslint/eslint-plugin';
import tsParser         from '@typescript-eslint/parser';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import vuePlugin        from 'eslint-plugin-vue';
import globals          from 'globals';
import vueParser        from 'vue-eslint-parser';

import { localRules } from './dist/eslintLocalRules.mjs';

const parserOptions = { ecmaVersion : 2018 };

/**
 * Member order for @typescript-eslint/member-ordering. Members within one group may be mixed freely.
 */
const classMemberOrder = [
	'signature',
	[ 'instance-field', 'abstract-field', 'instance-accessor', 'abstract-accessor' ],
	[ 'instance-get', 'instance-set', 'abstract-get', 'abstract-set' ],
	'constructor',
	[ 'instance-method', 'abstract-method' ],
	[ 'static-field', 'static-accessor' ],
	[ 'static-get', 'static-set' ],
	'static-method',
	'static-initialization',
];

/**
 * Base rules for FrontLobby projects including this one.
 */
const rules = {
	// Possible Errors
	'no-cond-assign'           : 'error',
	'no-constant-condition'    : 'error',
	'no-debugger'              : 'error',	// Should be "error" in production builds
	'no-dupe-args'             : 'error',
	'no-dupe-keys'             : 'error',
	'no-duplicate-case'        : 'error',
	'no-empty-character-class' : 'error',
	'no-extra-boolean-cast'    : 'error',
	'no-func-assign'           : 'error',
	'no-inner-declarations'    : 'error',
	'no-invalid-regexp'        : 'error',
	'no-irregular-whitespace'  : 'error',
	'no-negated-in-lhs'        : 'error',
	'no-obj-calls'             : 'error',
	'valid-typeof'             : 'error',

	// Best Practices
	'no-eval'               : 'error',
	'no-else-return'        : [ 'error', { allowElseIf : false } ],
	'no-loop-func'          : 'error',
	'no-implied-eval'       : 'error',
	'no-buffer-constructor' : 'error',
	'no-prototype-builtins' : 'off',		// Turning off because this only slightly improves reliability at the expense of readability

	// Stylistic
	'arrow-body-style'         : [ 'error' ],
	'block-spacing'            : [ 'error' ],
	'brace-style'              : [ 'error', 'stroustrup' ],
	'no-nested-ternary'        : [ 'error' ],
	'no-mixed-spaces-and-tabs' : [ 'error', 'smart-tabs' ],
	'object-property-newline'  : [ 'error', { allowMultiplePropertiesPerLine : true } ],
	'func-style'               : [ 'error', 'declaration', { allowArrowFunctions : true } ],
	'max-len'                  : [ 'warn', { code : 150 } ],

	// Automatically fixable
	'no-unsafe-negation'            : [ 'error' ],
	'dot-location'                  : [ 'error', 'property' ],
	'dot-notation'                  : [ 'error', { allowPattern : '^[A-Za-z]+(_[A-Za-z0-9]+)+$' } ],
	'no-extra-bind'                 : [ 'error' ],
	'no-floating-decimal'           : [ 'error' ],
	'no-implicit-coercion'          : [ 'error', { allow : [ '!!' ] } ],
	'yoda'                          : [ 'error' ],
	'no-undef-init'                 : [ 'error' ],
	'array-bracket-spacing'         : [ 'error', 'always', { objectsInArrays : true, arraysInArrays : true } ],
	'comma-dangle'                  : [ 'error', { objects : 'always-multiline', arrays : 'always-multiline', functions : 'never' } ],
	'comma-spacing'                 : [ 'error' ],
	'comma-style'                   : [ 'error' ],
	'curly'                         : [ 'error' ],
	'eol-last'                      : [ 'error', 'always' ],
	'func-call-spacing'             : [ 'error' ],
	'key-spacing'                   : [ 'error', { beforeColon : true, afterColon : true, align : 'colon' } ],
	'keyword-spacing'               : [ 'error' ],
	'linebreak-style'               : [ 'error', 'unix' ],
	'logical-assignment-operators'  : [ 'error', 'always' ],
	'new-parens'                    : [ 'error' ],
	'no-lonely-if'                  : [ 'error' ],
	'no-multiple-empty-lines'       : [ 'error', { max : 2, maxEOF : 1, maxBOF : 0 } ],
	'no-trailing-spaces'            : [ 'error' ],
	'no-whitespace-before-property' : [ 'error' ],
	'object-curly-spacing'          : [ 'error', 'always' ],
	'operator-linebreak'            : [ 'error', 'before' ],
	'quote-props'                   : [ 'error', 'consistent-as-needed' ],
	'quotes'                        : [ 'error', 'single', { avoidEscape : true } ],
	'semi'                          : [ 'error', 'always' ],
	'computed-property-spacing'     : [ 'error', 'never' ],
	'semi-spacing'                  : [ 'error' ],
	'space-before-blocks'           : [ 'error' ],
	'space-before-function-paren'   : [ 'error', { anonymous : 'never', named : 'never', asyncArrow : 'always' } ],
	'space-in-parens'               : [ 'error', 'never' ],
	'space-infix-ops'               : [ 'error' ],
	'space-unary-ops'               : [ 'error', { words : true, nonwords : false } ],
	'spaced-comment'                : [ 'error', 'always', { markers : [ '/' ] } ],
	'capitalized-comments'          : [ 'error', 'always', {
		ignoreConsecutiveComments : true,
		ignoreInlineComments      : true, // Ignore /* comment */ style to preserve webpack magic comments
	} ],
	'arrow-parens'               : [ 'error', 'as-needed' ],
	'@stylistic/arrow-spacing'   : [ 'error' ], // Also covers the `=>` of function types, which @stylistic 6 moved here from type-annotation-spacing
	'generator-star-spacing'     : [ 'error', 'neither' ],
	'no-useless-rename'          : [ 'error' ],
	'no-var'                     : [ 'error' ],
	'prefer-const'               : 'error',
	'prefer-numeric-literals'    : [ 'error' ],
	'prefer-regex-literals'      : [ 'error', { disallowRedundantWrapping : true } ],
	'prefer-template'            : [ 'error' ],
	'prefer-spread'              : [ 'error' ],
	'template-curly-spacing'     : [ 'error' ],
	'yield-star-spacing'         : [ 'error' ],
	'no-return-await'            : [ 'error' ],
	'no-return-assign'           : [ 'error', 'always' ],
	'object-shorthand'           : [ 'error', 'properties' ],
	'padded-blocks'              : [ 'error', { blocks : 'never', classes : 'always' } ],
	'simple-import-sort/imports' : [ 'error', {
		groups : [
			[ '^\\u0000' ],           // Side effect imports (CSS, polyfills, etc.)
			[ '^node:' ],             // Node.js built-ins
			[ '^@?\\w' ],             // External packages
			[ '^\\$\\/lib\\/' ],      // Your lib files
			[ '^\\$\\/entities\\/' ], // Your entities
			[ '^\\$\\/' ],            // Other internal files
			[ '^\\.' ],               // Relative imports
		],
	} ],

	// Typescript specific rules
	'@typescript-eslint/adjacent-overload-signatures' : 'error',
	'@typescript-eslint/no-restricted-types'          : [ 'warn', {
		types : {
			'String'   : { message : 'Use string instead.', fixWith : 'string' },
			'Boolean'  : { message : 'Use boolean instead.', fixWith : 'boolean' },
			'Number'   : { message : 'Use number instead.', fixWith : 'number' },
			'Symbol'   : { message : 'Use symbol instead.', fixWith : 'symbol' },
			'BigInt'   : { message : 'Use bigint instead.', fixWith : 'bigint' },
			'Function' : { message : 'Prefer explicitly defining the function shape instead of using Function.' },
			'Object'   : { message : 'Prefer object or unknown based on the value shape you actually need.' },
			'{}'       : { message : 'Prefer object or unknown based on the value shape you actually need.' },
		},
	} ],
	// Class members go fields, getters/setters, constructor, methods, then statics. Decorated members (eg: @Prop, @Watch) and
	// abstract ones sort with their plain counterparts. Interfaces and type literals are left unordered.
	'@typescript-eslint/member-ordering' : [ 'error', {
		default          : 'never',
		classes          : { memberTypes : classMemberOrder },
		classExpressions : { memberTypes : classMemberOrder },
	} ],
	'@typescript-eslint/explicit-function-return-type'  : 'off',
	'@typescript-eslint/explicit-member-accessibility'  : 'off',
	'@typescript-eslint/explicit-module-boundary-types' : 'off',
	'indent'                                            : 'off',
	'@stylistic/indent'                                 : [ 'error', 'tab', {
		SwitchCase        : 1,
		ImportDeclaration : 'first',
		ignoredNodes      : [
			// Ignore properties with decorators
			'FunctionExpression > .params[decorators.length > 0]',
			'FunctionExpression > .params > :matches(Decorator, :not(:first-child))',
			'ClassBody.body > PropertyDefinition[decorators.length > 0] > .key',
		],
	} ],
	// The following rule has a bug with types and decorators: https://github.com/typescript-eslint/typescript-eslint/issues/4608
	// SHOULDDO: check once-in-a-while to see if it's been resolved successfully
	'@typescript-eslint/no-inferrable-types'         : [ 'error', { ignoreProperties : true } ],
	'@stylistic/member-delimiter-style'              : 'error',
	'no-array-constructor'                           : 'off',
	'@typescript-eslint/no-array-constructor'        : 'error',
	'@typescript-eslint/no-empty-interface'          : 'error',
	'@typescript-eslint/no-explicit-any'             : 'off',
	'@typescript-eslint/no-misused-new'              : 'error',
	'@typescript-eslint/no-namespace'                : 'error',
	'@typescript-eslint/no-non-null-assertion'       : 'error',
	'@typescript-eslint/consistent-type-assertions'  : 'error',
	'@typescript-eslint/consistent-type-imports'     : 'off', // { fixStyle: 'inline-type-imports' } ],
	'@typescript-eslint/parameter-properties'        : 'error',
	'no-unused-vars'                                 : 'off',	// Overridden by the next rule
	'@typescript-eslint/no-unused-vars'              : 'error',
	'no-use-before-define'                           : 'off',	// Overridden by the next rule
	'@typescript-eslint/no-use-before-define'        : [ 'off', { functions : false } ], // Off because it keeps flagging too many false positives
	'@typescript-eslint/no-var-requires'             : 'error',
	'@typescript-eslint/consistent-type-definitions' : [ 'error', 'interface' ],
	'@typescript-eslint/prefer-namespace-keyword'    : 'error',
	// Replaced by local-rules/type-annotation-spacing, which defers to local-rules/interface-layout on aligned interface fields
	'@stylistic/type-annotation-spacing'             : 'off',
	// Allow @ts-ignore since it's useful sometimes
	'@typescript-eslint/ban-ts-comment'              : [ 'error', { 'ts-ignore' : 'allow-with-description' } ],
	'@typescript-eslint/array-type'                  : [ 'error', { default : 'array' } ],
	'@typescript-eslint/naming-convention'           : [ 'error',
		{
			// Ignore formatting for properties that require quotes (eg: 'foo.bar')
			selector  : [ 'objectLiteralProperty', 'objectLiteralMethod', 'typeProperty', 'enumMember' ],
			format    : null,
			modifiers : [ 'requiresQuotes' ],
		}, {
			selector : 'enumMember',
			format   : [ 'camelCase', 'PascalCase' ],
		}, {
			selector           : 'variable',
			modifiers          : [ 'const' ],
			format             : [ 'camelCase', 'UPPER_CASE', 'PascalCase' ],
			leadingUnderscore  : 'allow',
			trailingUnderscore : 'allow',
		}, {
			selector  : 'function',
			modifiers : [ 'global', 'exported' ],
			format    : [ 'camelCase', 'PascalCase' ],
		}, {
			selector          : [ 'objectLiteralProperty', 'typeProperty' ],
			format            : [ 'camelCase', 'UPPER_CASE', 'PascalCase' ],
			leadingUnderscore : 'allow',
		}, {
			selector          : [ 'accessor', 'objectLiteralMethod' ],
			format            : [ 'camelCase', 'PascalCase' ],
			leadingUnderscore : 'allow',
		}, {
			selector : 'typeLike',
			format   : [ 'PascalCase' ],
		}, {
			selector           : 'default',
			format             : [ 'camelCase' ],
			leadingUnderscore  : 'allow',
			trailingUnderscore : 'allow',
		},
	],

	// Vue specific rules
	'vue/html-indent'                      : [ 'error', 'tab' ],
	'vue/array-bracket-spacing'            : [ 'error', 'always', { objectsInArrays : true, arraysInArrays : true } ],
	'vue/arrow-spacing'                    : [ 'error' ],
	'vue/block-spacing'                    : [ 'error' ],
	'vue/brace-style'                      : [ 'error', 'stroustrup' ],
	'vue/camelcase'                        : [ 'error' ],
	'vue/comma-dangle'                     : [ 'error', { objects : 'always-multiline', arrays : 'always-multiline', functions : 'never' } ],
	'vue/component-definition-name-casing' : [ 'error', 'kebab-case' ],
	'vue/dot-location'                     : [ 'error', 'property' ],
	'vue/key-spacing'                      : [ 'error', {
		beforeColon : true,
		afterColon  : true,
		align       : 'colon',
	} ],
	'vue/keyword-spacing'               : [ 'error' ],
	'vue/no-irregular-whitespace'       : [ 'error' ],
	'vue/object-curly-spacing'          : [ 'error', 'always' ],
	'vue/space-infix-ops'               : [ 'error' ],
	'vue/space-unary-ops'               : [ 'error', { words : true, nonwords : false } ],
	'vue/max-attributes-per-line'       : [ 'error', { singleline : 3 } ],
	'vue/no-v-text-v-html-on-component' : 'off', // We want to allow v-text but not v-html
	'vue/no-v-html'                     : 'warn',

	// Custom rules
	'local-rules/align-assign'       : [ 'error', { maxSpaces : 25 } ],
	'local-rules/align-class-fields' : [ 'error', { maxSpaces : 25 } ],
	'local-rules/align-enum-values'  : 'error',
	'local-rules/align-imports'      : [ 'error', {
		maxSpaces           : 30,
		collapseExtraSpaces : true,
		maxLen              : 140,  // +/- 5 buffer
	} ],
	'local-rules/class-fields-newline'                   : 'error',
	'local-rules/class-methods-newline'                  : 'error',
	'local-rules/comment-sentence-per-line'              : [ 'error', { maxLen : 120 } ],
	'local-rules/interface-layout'                       : [ 'error', { maxLen : 130 } ],
	'local-rules/multiline-statement-padding'            : 'error',
	'local-rules/multiline-ternary'                      : 'off', // Re-enable once properly tuned [ 'error', { maxLen : 100 } ],
	'local-rules/no-void-return-type'                    : 'error',
	'local-rules/prefer-small-ternary'                   : [ 'warn', { maxLen : 130 } ], // Downgraded to warn until behavior is finalized
	'local-rules/prefer-unescaped-quotes'                : 'error',
	'local-rules/single-line-json-object'                : [ 'error', { maxLen : 130 } ],
	'local-rules/type-annotation-spacing'                : 'error',
	'local-rules/vue-facing-decorator-prop-requirements' : 'error',
};

const {
	'local-rules/align-assign'                           : alignAssignRule,
	'local-rules/align-class-fields'                     : alignClassFieldsRule,
	'local-rules/align-enum-values'                      : alignEnumValuesRule,
	'local-rules/align-imports'                          : alignImportsRule,
	'local-rules/class-fields-newline'                   : classFieldsNewlineRule,
	'local-rules/class-methods-newline'                  : classMethodsNewlineRule,
	'local-rules/comment-sentence-per-line'              : commentSentencePerLineRule,
	'local-rules/interface-layout'                       : interfaceLayoutRule,
	'local-rules/multiline-statement-padding'            : multilineStatementPaddingRule,
	'local-rules/multiline-ternary'                      : multilineTernaryRule,
	'local-rules/no-void-return-type'                    : noVoidReturnTypeRule,
	'local-rules/prefer-small-ternary'                   : preferSmallTernaryRule,
	'local-rules/prefer-unescaped-quotes'                : preferUnescapedQuotesRule,
	'local-rules/single-line-json-object'                : singleLineJsonObjectRule,
	'local-rules/type-annotation-spacing'                : typeAnnotationSpacingRule,
	'local-rules/vue-facing-decorator-prop-requirements' : vueFacingDecoratorPropRequirementsRule,
	...sharedRules
} = rules;

export const config = [
	js.configs.recommended,
	...tsPlugin.configs['flat/recommended'],
	...vuePlugin.configs['flat/vue2-recommended'],
	{
		name            : '@frontlobby/eslint-config-lcb/base',
		languageOptions : {
			ecmaVersion   : parserOptions.ecmaVersion,
			parser        : vueParser,
			parserOptions : {
				parser : tsParser,
			},
			globals : globals.es2015,
		},
		plugins : {
			'@stylistic'         : stylistic,
			'@typescript-eslint' : tsPlugin,
			'local-rules'        : { rules : localRules },
			'simple-import-sort' : simpleImportSort,
			'vue'                : vuePlugin,
		},
		rules : {
			...sharedRules,
			'local-rules/align-assign'                           : alignAssignRule,
			'local-rules/align-class-fields'                     : alignClassFieldsRule,
			'local-rules/align-enum-values'                      : alignEnumValuesRule,
			'local-rules/align-imports'                          : alignImportsRule,
			'local-rules/class-fields-newline'                   : classFieldsNewlineRule,
			'local-rules/class-methods-newline'                  : classMethodsNewlineRule,
			'local-rules/comment-sentence-per-line'              : commentSentencePerLineRule,
			'local-rules/interface-layout'                       : interfaceLayoutRule,
			'local-rules/multiline-statement-padding'            : multilineStatementPaddingRule,
			'local-rules/multiline-ternary'                      : multilineTernaryRule,
			'local-rules/no-void-return-type'                    : noVoidReturnTypeRule,
			'local-rules/prefer-small-ternary'                   : preferSmallTernaryRule,
			'local-rules/prefer-unescaped-quotes'                : preferUnescapedQuotesRule,
			'local-rules/single-line-json-object'                : singleLineJsonObjectRule,
			'local-rules/type-annotation-spacing'                : typeAnnotationSpacingRule,
			'local-rules/vue-facing-decorator-prop-requirements' : vueFacingDecoratorPropRequirementsRule,
		},
	},
];
