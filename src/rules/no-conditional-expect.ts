import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';
import {
  type KnownCallExpression,
  createRule,
  getTestCallExpressionsFromDeclaredVariables,
  isSupportedAccessor,
  isTypeOfJestFnCall,
  parseJestFnCall,
} from './utils';

const isCatchCall = (
  node: TSESTree.CallExpression,
): node is KnownCallExpression<'catch'> =>
  node.callee.type === AST_NODE_TYPES.MemberExpression &&
  isSupportedAccessor(node.callee.property, 'catch');

/**
 * Checks if the given node is within the arguments of a `catch` call, rather
 * than being part of the promise that `catch` is being called on
 */
const isInPromiseCatch = (node: TSESTree.Node): boolean => {
  let child = node;
  let { parent } = node;

  while (parent) {
    if (
      parent.type === AST_NODE_TYPES.CallExpression &&
      parent.callee !== child &&
      isCatchCall(parent)
    ) {
      return true;
    }

    child = parent;
    ({ parent } = parent);
  }

  return false;
};

export default createRule({
  name: __filename,
  meta: {
    docs: {
      description: 'Disallow calling `expect` conditionally',
    },
    messages: {
      conditionalExpect: 'Avoid calling `expect` conditionally`',
    },
    type: 'problem',
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    let conditionalDepth = 0;
    let inTestCase = false;

    const increaseConditionalDepth = () => inTestCase && conditionalDepth++;
    const decreaseConditionalDepth = () => inTestCase && conditionalDepth--;

    return {
      FunctionDeclaration(node) {
        const declaredVariables = context.sourceCode.getDeclaredVariables(node);
        const testCallExpressions = getTestCallExpressionsFromDeclaredVariables(
          declaredVariables,
          context,
        );

        if (testCallExpressions.length > 0) {
          inTestCase = true;
        }
      },
      CallExpression(node: TSESTree.CallExpression) {
        const { type: jestFnCallType } = parseJestFnCall(node, context) ?? {};

        if (jestFnCallType === 'test') {
          inTestCase = true;
        }

        if (
          jestFnCallType === 'expect' &&
          ((inTestCase && conditionalDepth > 0) || isInPromiseCatch(node))
        ) {
          context.report({
            messageId: 'conditionalExpect',
            node,
          });
        }
      },
      'CallExpression:exit'(node) {
        if (isTypeOfJestFnCall(node, context, ['test'])) {
          inTestCase = false;
        }
      },
      CatchClause: increaseConditionalDepth,
      'CatchClause:exit': decreaseConditionalDepth,
      IfStatement: increaseConditionalDepth,
      'IfStatement:exit': decreaseConditionalDepth,
      SwitchStatement: increaseConditionalDepth,
      'SwitchStatement:exit': decreaseConditionalDepth,
      ConditionalExpression: increaseConditionalDepth,
      'ConditionalExpression:exit': decreaseConditionalDepth,
      LogicalExpression: increaseConditionalDepth,
      'LogicalExpression:exit': decreaseConditionalDepth,
    };
  },
});
