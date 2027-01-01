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
      noConditionalMock:
        'Ensure this property always exists, then use jest.spyOn() instead',
    },
    fixable: 'code',
    schema: [],
    type: 'suggestion',
  },
  defaultOptions: [],
  create(context) {
    return {
      AssignmentExpression(node) {
        const { left, operator, right } = node;

        if (left.type !== AST_NODE_TYPES.MemberExpression) {
          return;
        }

        const jestFnCall = getJestFnCall(right);

        if (!jestFnCall) {
          return;
        }

        // logical assignments imply the property might not exist, in which case
        // `jest.spyOn()` would throw an error, so we don't provide a fix
        if (operator !== '=') {
          context.report({ node, messageId: 'noConditionalMock' });

          return;
        }

        context.report({
          node,
          messageId: 'useJestSpyOn',
          fix(fixer) {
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
