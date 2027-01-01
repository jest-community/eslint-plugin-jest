import {
  AST_NODE_TYPES,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';
import { createRule, getArgumentText, getNodeName } from './utils';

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
  const argSource = arg && getArgumentText(context, arg);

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
            // removing the assignment would leave the parentheses unbalanced
            if (context.sourceCode.getTokenBefore(jestFnCall)?.value === '(') {
              return null;
            }

            const object = getArgumentText(context, left.object);
            const property =
              left.property.type === AST_NODE_TYPES.Identifier && !left.computed
                ? `'${left.property.name}'`
                : getArgumentText(context, left.property);

            // the start of the assignment includes any parentheses around the left side
            return fixer.replaceTextRange(
              [node.range[0], jestFnCall.range[1]],
              `jest.spyOn(${object}, ${property})${getAutoFixMockImplementation(jestFnCall, context)}`,
            );
          },
        });
      },
    };
  },
});
