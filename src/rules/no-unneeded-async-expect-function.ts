import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';
import {
  ModifierName,
  createRule,
  getAccessorValue,
  isFunction,
  parseJestFnCall,
  replaceWithNodeFixer,
} from './utils';

export default createRule({
  name: __filename,
  meta: {
    docs: {
      description:
        'Disallow unnecessary async function wrapper for expected promises',
    },
    fixable: 'code',
    messages: {
      noAsyncWrapperForExpectedPromise: 'Unnecessary async function wrapper',
    },
    schema: [],
    type: 'suggestion',
  },
  defaultOptions: [],
  create(context) {
    return {
      CallExpression(node: TSESTree.CallExpression) {
        const jestFnCall = parseJestFnCall(node, context);

        if (jestFnCall?.type !== 'expect') {
          return;
        }

        const { parent } = jestFnCall.head.node;

        if (parent.type !== AST_NODE_TYPES.CallExpression) {
          return;
        }

        const [awaitNode] = parent.arguments;

        if (
          !awaitNode ||
          !isFunction(awaitNode) ||
          !awaitNode.async ||
          awaitNode.body.type !== AST_NODE_TYPES.BlockStatement ||
          awaitNode.body.body.length !== 1
        ) {
          return;
        }

        // only `resolves` and `rejects` call the function and wait for its
        // promise; other matchers such as `toThrow` are given the function
        if (
          !jestFnCall.modifiers.some(nod => {
            const modifier = getAccessorValue(nod);

            return (
              modifier === ModifierName.resolves ||
              modifier === ModifierName.rejects
            );
          })
        ) {
          return;
        }

        const [callback] = awaitNode.body.body;

        if (
          callback.type === AST_NODE_TYPES.ExpressionStatement &&
          callback.expression.type === AST_NODE_TYPES.AwaitExpression &&
          (callback.expression.argument.type ===
            AST_NODE_TYPES.CallExpression ||
            (callback.expression.argument.type ===
              AST_NODE_TYPES.ChainExpression &&
              callback.expression.argument.expression.type ===
                AST_NODE_TYPES.CallExpression))
        ) {
          const innerAsyncFuncCall = callback.expression.argument;

          context.report({
            node: awaitNode,
            messageId: 'noAsyncWrapperForExpectedPromise',
            fix(fixer) {
              return [
                replaceWithNodeFixer(
                  fixer,
                  context,
                  awaitNode,
                  innerAsyncFuncCall,
                ),
              ];
            },
          });
        }
      },
    };
  },
});
