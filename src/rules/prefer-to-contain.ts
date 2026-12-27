import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';
import {
  type CallExpressionWithSingleArgument,
  EqualityMatcher,
  type KnownCallExpression,
  ModifierName,
  createRule,
  getAccessorValue,
  getFirstMatcherArg,
  hasOnlyOneArgument,
  isBooleanLiteral,
  isSupportedAccessor,
  parseJestFnCall,
} from './utils';

type FixableIncludesCallExpression = KnownCallExpression<'includes'> &
  CallExpressionWithSingleArgument;

/**
 * Checks if the given `node` is a `CallExpression` representing the calling
 * of an `includes`-like method that can be 'fixed' (using `toContain`).
 *
 * @param {CallExpression} node
 *
 * @return {node is FixableIncludesCallExpression}
 */
const isFixableIncludesCallExpression = (
  node: TSESTree.Node,
): node is FixableIncludesCallExpression =>
  node.type === AST_NODE_TYPES.CallExpression &&
  node.callee.type === AST_NODE_TYPES.MemberExpression &&
  !(
    node.callee.computed &&
    node.callee.property.type === AST_NODE_TYPES.Identifier
  ) &&
  isSupportedAccessor(node.callee.property, 'includes') &&
  hasOnlyOneArgument(node) &&
  node.arguments[0].type !== AST_NODE_TYPES.SpreadElement;

// expect(array.includes(<value>)[not.]{toBe,toEqual}(<boolean>)
export default createRule({
  name: __filename,
  meta: {
    docs: {
      description: 'Suggest using `toContain()`',
    },
    messages: {
      useToContain: 'Use toContain() instead',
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

        const {
          arguments: [includesCall],
          range: [, expectCallEnd],
        } = expect;

        const { matcher } = jestFnCall;
        const matcherArg = getFirstMatcherArg(jestFnCall);

        if (
          !includesCall ||
          matcherArg.type === AST_NODE_TYPES.SpreadElement ||
          !EqualityMatcher.hasOwnProperty(getAccessorValue(matcher)) ||
          !isBooleanLiteral(matcherArg) ||
          !isFixableIncludesCallExpression(includesCall)
        ) {
          return;
        }

        const hasNot = jestFnCall.modifiers.some(
          nod => getAccessorValue(nod) === 'not',
        );

        context.report({
          fix(fixer) {
            const { sourceCode } = context;
            const { callee } = includesCall;
            const [argument] = includesCall.arguments;
            const [expected] = jestFnCall.args;

            // Skip closing parentheses around the object, e.g. (a || b).includes(x).
            const accessor = sourceCode.getTokenAfter(
              callee.object,
              token => token.value !== ')',
            )!;

            // Keep parentheses balanced and don't discard comments outside
            // the argument that we move to the matcher.
            if (
              includesCall.range[0] !== callee.range[0] ||
              sourceCode.commentsExistBetween(accessor, argument) ||
              sourceCode.commentsExistBetween(
                argument,
                sourceCode.getLastToken(includesCall)!,
              ) ||
              sourceCode.commentsExistBetween(
                expect,
                sourceCode.getLastToken(matcher.parent)!,
              ) ||
              (expected !== matcherArg &&
                sourceCode.getCommentsInside(expected).length > 0)
            ) {
              return null;
            }

            const argumentText = sourceCode.getText(argument);

            // we need to negate the expectation if the current expected
            // value is itself negated by the "not" modifier
            const addNotModifier = matcherArg.value === hasNot;

            return [
              // remove the "includes" call entirely
              fixer.removeRange([accessor.range[0], includesCall.range[1]]),
              // replace the current matcher with "toContain", adding "not" if needed
              fixer.replaceTextRange(
                [expectCallEnd, matcher.parent.range[1]],
                addNotModifier
                  ? `.${ModifierName.not}.toContain`
                  : '.toContain',
              ),
              // replace the matcher argument with the value from the "includes"
              fixer.replaceText(
                expected,
                argument.type === AST_NODE_TYPES.SequenceExpression
                  ? `(${argumentText})`
                  : argumentText,
              ),
            ];
          },
          messageId: 'useToContain',
          node: matcher,
        });
      },
    };
  },
});
