import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';
import {
  createRule,
  isIdentifier,
  isStringNode,
  parseJestFnCall,
  replaceAccessorFixer,
} from './utils';

const hasStaticProperty = (member: TSESTree.MemberExpression, name: string) =>
  member.computed
    ? isStringNode(member.property, name)
    : isIdentifier(member.property, name);

export default createRule({
  name: __filename,
  meta: {
    fixable: 'code',
    docs: {
      description: 'Suggest using `toHaveBeenCalledTimes()`',
    },
    messages: {
      preferMatcher: 'Prefer `toHaveBeenCalledTimes`',
    },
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

        const { matcher } = jestFnCall;

        if (!hasStaticProperty(matcher.parent, 'toHaveLength')) {
          return;
        }

        const [argument] = expect.arguments;

        // check if the last property in the chain is `calls`
        if (
          argument?.type !== AST_NODE_TYPES.MemberExpression ||
          !hasStaticProperty(argument, 'calls')
        ) {
          return;
        }

        const { object } = argument;

        // check if the second-to-last property in the chain is `mock`
        if (
          object.type !== AST_NODE_TYPES.MemberExpression ||
          object.object.type === AST_NODE_TYPES.Super ||
          !hasStaticProperty(object, 'mock')
        ) {
          return;
        }

        context.report({
          messageId: 'preferMatcher',
          node: matcher,
          fix(fixer) {
            const { sourceCode } = context;
            const fixes = [];

            // Remove each accessor separately to preserve any enclosing parentheses.
            for (const member of [object, argument]) {
              const accessor = sourceCode.getTokenAfter(
                member.object,
                token => token.value !== ')',
              )!;

              if (
                sourceCode
                  .getCommentsInside(member)
                  .some(comment => comment.range[0] > accessor.range[0])
              ) {
                return null;
              }

              fixes.push(
                fixer.removeRange([accessor.range[0], member.range[1]]),
              );
            }

            return [
              ...fixes,
              replaceAccessorFixer(fixer, matcher, 'toHaveBeenCalledTimes'),
            ];
          },
        });
      },
    };
  },
});
