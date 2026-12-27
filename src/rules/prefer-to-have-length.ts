import {
  ASTUtils,
  AST_NODE_TYPES,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';
import {
  EqualityMatcher,
  createRule,
  getAccessorValue,
  isSupportedAccessor,
  parseJestFnCall,
  replaceAccessorFixer,
} from './utils';

/**
 * Checks if the given `node` could be a length, which is assumed to be the case
 * unless it is statically known to not be a number.
 *
 * Other values mean that either `length` is not a standard length (e.g. it's the
 * duration of a track), or that it's expected to not exist.
 */
const couldBeLength = (
  node: TSESTree.CallExpressionArgument,
  context: TSESLint.RuleContext<string, unknown[]>,
): boolean => {
  const staticValue = ASTUtils.getStaticValue(
    node,
    context.sourceCode.getScope(node),
  );

  return !staticValue || typeof staticValue.value === 'number';
};

export default createRule({
  name: __filename,
  meta: {
    docs: {
      description: 'Suggest using `toHaveLength()`',
    },
    messages: {
      useToHaveLength: 'Use toHaveLength() instead',
    },
    fixable: 'code',
    type: 'suggestion',
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    return {
      CallExpression(node) {
        const jestFnCall = parseJestFnCall(node, context);

        if (jestFnCall?.type !== 'expect' || jestFnCall.args.length === 0) {
          return;
        }

        const { parent: expect } = jestFnCall.head.node;

        if (expect.type !== AST_NODE_TYPES.CallExpression) {
          return;
        }

        const [argument] = expect.arguments;
        const { matcher } = jestFnCall;

        if (
          !EqualityMatcher.hasOwnProperty(getAccessorValue(matcher)) ||
          argument?.type !== AST_NODE_TYPES.MemberExpression ||
          // "super" cannot be used as a value on its own
          argument.object.type === AST_NODE_TYPES.Super ||
          (argument.computed &&
            argument.property.type === AST_NODE_TYPES.Identifier) ||
          !isSupportedAccessor(argument.property, 'length') ||
          !couldBeLength(jestFnCall.args[0], context)
        ) {
          return;
        }

        context.report({
          fix(fixer) {
            // Keep parentheses around the object and remove the entire accessor.
            const accessor = context.sourceCode.getTokenAfter(
              argument.object,
              token => token.value !== ')',
            )!;

            if (
              context.sourceCode
                .getCommentsInside(argument)
                .some(comment => comment.range[0] > accessor.range[0])
            ) {
              return null;
            }

            return [
              fixer.removeRange([accessor.range[0], argument.range[1]]),
              replaceAccessorFixer(fixer, matcher, 'toHaveLength'),
            ];
          },
          messageId: 'useToHaveLength',
          node: matcher,
        });
      },
    };
  },
});
