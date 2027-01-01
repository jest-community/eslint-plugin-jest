import {
  AST_NODE_TYPES,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';
import { createRule, getNodeName } from './utils';

const findNodeObject = (
  node: TSESTree.CallExpression | TSESTree.MemberExpression,
): TSESTree.Expression | null => {
  if ('object' in node) {
    return node.object;
  }

  if (node.callee.type === AST_NODE_TYPES.MemberExpression) {
    return node.callee.object;
  }

  return null;
};

const getJestFnCall = (node: TSESTree.Node): TSESTree.CallExpression | null => {
  if (
    node.type !== AST_NODE_TYPES.CallExpression &&
    node.type !== AST_NODE_TYPES.MemberExpression
  ) {
    return null;
  }

  const obj = findNodeObject(node);

  if (!obj) {
    return null;
  }

  if (obj.type === AST_NODE_TYPES.Identifier) {
    return node.type === AST_NODE_TYPES.CallExpression &&
      getNodeName(node.callee) === 'jest.fn'
      ? node
      : null;
  }

  return getJestFnCall(obj);
};

const getAutoFixMockImplementation = (
  jestFnCall: TSESTree.CallExpression,
  context: TSESLint.RuleContext<'useJestSpyOn', unknown[]>,
): string => {
  const hasMockImplementationAlready =
    jestFnCall.parent.type === AST_NODE_TYPES.MemberExpression &&
    jestFnCall.parent.property.type === AST_NODE_TYPES.Identifier &&
    jestFnCall.parent.property.name === 'mockImplementation';

  if (hasMockImplementationAlready) {
    return '';
  }

  const [arg] = jestFnCall.arguments;
  const argSource = arg && context.sourceCode.getText(arg);

  return argSource
    ? `.mockImplementation(${argSource})`
    : '.mockImplementation()';
};

export default createRule({
  name: __filename,
  meta: {
    docs: {
      description: 'Suggest using `jest.spyOn()`',
    },
    messages: {
      useJestSpyOn: 'Use jest.spyOn() instead',
    },
    fixable: 'code',
    schema: [],
    type: 'suggestion',
  },
  defaultOptions: [],
  create(context) {
    return {
      AssignmentExpression(node) {
        const { left, right } = node;

        // private fields cannot be spied on, and "super" cannot be used as a
        // value on its own
        if (
          left.type !== AST_NODE_TYPES.MemberExpression ||
          left.property.type === AST_NODE_TYPES.PrivateIdentifier ||
          left.object.type === AST_NODE_TYPES.Super
        ) {
          return;
        }

        const jestFnCall = getJestFnCall(right);

        if (!jestFnCall) {
          return;
        }

        context.report({
          node,
          messageId: 'useJestSpyOn',
          fix(fixer) {
            // removing the assignment would leave the parentheses unbalanced
            if (context.sourceCode.getTokenBefore(jestFnCall)?.value === '(') {
              return null;
            }

            const leftPropQuote =
              left.property.type === AST_NODE_TYPES.Identifier && !left.computed
                ? "'"
                : '';
            const mockImplementation = getAutoFixMockImplementation(
              jestFnCall,
              context,
            );

            // skip over any parentheses around the object, such as with
            // `(window as any).fetch = jest.fn()`, so that they are kept
            const tokenAfterObject = context.sourceCode.getTokenAfter(
              left.object,
              token => token.value !== ')',
            )!;

            return [
              fixer.insertTextBefore(left, `jest.spyOn(`),
              fixer.replaceTextRange(
                [tokenAfterObject.range[0], left.property.range[0]],
                `, ${leftPropQuote}`,
              ),
              fixer.replaceTextRange(
                [left.property.range[1], jestFnCall.range[1]],
                `${leftPropQuote})${mockImplementation}`,
              ),
            ];
          },
        });
      },
    };
  },
});
