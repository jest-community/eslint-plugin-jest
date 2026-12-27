import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';
import { createRule, parseJestFnCall } from './utils';

const HooksOrder = ['beforeAll', 'beforeEach', 'afterEach', 'afterAll'];

export default createRule({
  name: __filename,
  meta: {
    docs: {
      description: 'Prefer having hooks in a consistent order',
    },
    messages: {
      reorderHooks: `\`{{ currentHook }}\` hooks should be before any \`{{ previousHook }}\` hooks`,
    },
    schema: [],
    type: 'suggestion',
  },
  defaultOptions: [],
  create(context) {
    const checkStatements = (statements: TSESTree.Statement[]) => {
      let previousHookIndex = -1;

      for (const statement of statements) {
        const jestFnCall =
          statement.type === AST_NODE_TYPES.ExpressionStatement &&
          statement.expression.type === AST_NODE_TYPES.CallExpression
            ? parseJestFnCall(statement.expression, context)
            : null;

        if (jestFnCall?.type !== 'hook') {
          // Any statement that is not a hook ends the current group of hooks
          previousHookIndex = -1;

          continue;
        }

        const currentHook = jestFnCall.name;
        const currentHookIndex = HooksOrder.indexOf(currentHook);

        if (currentHookIndex < previousHookIndex) {
          context.report({
            messageId: 'reorderHooks',
            node: statement,
            data: {
              previousHook: HooksOrder[previousHookIndex],
              currentHook,
            },
          });

          continue;
        }

        previousHookIndex = currentHookIndex;
      }
    };

    return {
      Program: node => checkStatements(node.body),
      BlockStatement: node => checkStatements(node.body),
      SwitchCase: node => checkStatements(node.consequent),
    };
  },
});
