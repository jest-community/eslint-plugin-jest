import { AST_NODE_TYPES } from '@typescript-eslint/utils';
import {
  EqualityMatcher,
  createRule,
  getAccessorValue,
  isSupportedAccessor,
  parseJestFnCall,
} from './utils';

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

        if (jestFnCall?.type !== 'expect') {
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
          !isSupportedAccessor(argument.property, 'length')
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
              // replace the current matcher with "toHaveLength"
              fixer.replaceTextRange(
                [matcher.parent.object.range[1], matcher.parent.range[1]],
                '.toHaveLength',
              ),
            ];
          },
          messageId: 'useToHaveLength',
          node: matcher,
        });
      },
    };
  },
});
