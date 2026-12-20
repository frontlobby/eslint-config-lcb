import { AssignAlignment } from './lib/rules/AssignAlignment.mjs';
import { ClassFieldsAlignment } from './lib/rules/ClassFieldsAlignment.mjs';
import { ClassFieldsNewline } from './lib/rules/ClassFieldsNewline.mjs';
import { ClassMethodsNewline } from './lib/rules/ClassMethodsNewline.mjs';
import { CommentSentencePerLine } from './lib/rules/CommentSentencePerLine.mjs';
import { EnumValueAlignment } from './lib/rules/EnumValueAlignment.mjs';
import { ImportAlignment } from './lib/rules/ImportAlignment.mjs';
import { InterfaceLayout } from './lib/rules/InterfaceLayout.mjs';
import { MultilineStatementPadding } from './lib/rules/MultilineStatementPadding.mjs';
import { MultilineTernary } from './lib/rules/MultilineTernary.mjs';
import { NoVoidReturnType } from './lib/rules/NoVoidReturnType.mjs';
import { PreferSmallTernary } from './lib/rules/PreferSmallTernary.mjs';
import { PreferUnescapedQuotes } from './lib/rules/PreferUnescapedQuotes.mjs';
import { SingleLineJsonObject } from './lib/rules/SingleLineJsonObject.mjs';
import { TypeAnnotationSpacing } from './lib/rules/TypeAnnotationSpacing.mjs';
import { VueFacingDecoratorPropRequirements } from './lib/rules/VueFacingDecoratorPropRequirements.mjs';
export const localRules = {
    'align-assign': AssignAlignment.toEslintRule(),
    'align-class-fields': ClassFieldsAlignment.toEslintRule(),
    'align-enum-values': EnumValueAlignment.toEslintRule(),
    'align-imports': ImportAlignment.toEslintRule(),
    'class-fields-newline': ClassFieldsNewline.toEslintRule(),
    'class-methods-newline': ClassMethodsNewline.toEslintRule(),
    'comment-sentence-per-line': CommentSentencePerLine.toEslintRule(),
    'interface-layout': InterfaceLayout.toEslintRule(),
    'multiline-statement-padding': MultilineStatementPadding.toEslintRule(),
    'multiline-ternary': MultilineTernary.toEslintRule(),
    'no-void-return-type': NoVoidReturnType.toEslintRule(),
    'prefer-small-ternary': PreferSmallTernary.toEslintRule(),
    'prefer-unescaped-quotes': PreferUnescapedQuotes.toEslintRule(),
    'single-line-json-object': SingleLineJsonObject.toEslintRule(),
    'type-annotation-spacing': TypeAnnotationSpacing.toEslintRule(),
    'vue-facing-decorator-prop-requirements': VueFacingDecoratorPropRequirements.toEslintRule(),
};
