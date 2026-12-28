import {
  AST_NODE_TYPES,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';
import {
  DescribeAlias,
  createRule,
  getAccessorValue,
  getNodeName,
  isFunction,
  isTypeOfJestFnCall,
  parseJestFnCall,
} from './utils';

const isJestBeforeEachHookCall = (
  node: TSESTree.CallExpression,
  context: TSESLint.RuleContext<string, unknown[]>,
): boolean => {
  const jestFnCall = parseJestFnCall(node, context);

  return jestFnCall?.type === 'hook' && jestFnCall.name === 'beforeEach';
};

const getBlockType = (
  statement: TSESTree.BlockStatement,
  context: TSESLint.RuleContext<string, unknown[]>,
): 'function' | 'describe' | null => {
  const func = statement.parent;

  // functionDeclaration: function func() {}
  if (func.type === AST_NODE_TYPES.FunctionDeclaration) {
    return 'function';
  }

  if (isFunction(func)) {
    const expr = func.parent;

    // a function that is not an argument or callee of a call is a helper,
    // such as a variable, an object or class method, or an assignment
    if (expr.type !== AST_NODE_TYPES.CallExpression) {
      return 'function';
    }

    // we only care about describe
    if (isTypeOfJestFnCall(expr, context, ['describe'])) {
      return 'describe';
    }
  }

  return null;
};

type BlockType =
  'test' | 'function' | 'describe' | 'hook' | 'arrow' | 'template';

export default createRule<
  [{ additionalTestBlockFunctions?: string[] }],
  'unexpectedExpect'
>({
  name: __filename,
  meta: {
    docs: {
      description: 'Disallow using `expect` outside of `it` or `test` blocks',
    },
    messages: {
      unexpectedExpect: 'Expect must be inside of a test block',
    },
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: {
          additionalTestBlockFunctions: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ additionalTestBlockFunctions: [] }],
  create(context, [{ additionalTestBlockFunctions = [] }]) {
    const callStack: BlockType[] = [];
    const callStackDepths = new WeakMap<TSESTree.CallExpression, number>();

    const isCustomTestBlockFunction = (
      node: TSESTree.CallExpression,
    ): boolean =>
      additionalTestBlockFunctions.includes(getNodeName(node) || '');

    return {
      CallExpression(node) {
        const jestFnCall = parseJestFnCall(node, context);

        if (jestFnCall?.type === 'expect') {
          if (
            jestFnCall.head.node.parent.type ===
              AST_NODE_TYPES.MemberExpression &&
            jestFnCall.members.length === 1 &&
            (callStack[callStack.length - 1] === 'hook' ||
              !['assertions', 'hasAssertions'].includes(
                getAccessorValue(jestFnCall.members[0]),
              ))
          ) {
            return;
          }

          const parent = callStack.findLast(blockType => blockType !== 'hook');

          if (!parent || parent === DescribeAlias.describe) {
            context.report({ node, messageId: 'unexpectedExpect' });
          }

          return;
        }

        const depth = callStack.length;

        if (jestFnCall?.type === 'test' || isCustomTestBlockFunction(node)) {
          callStack.push('test');
        } else if (isJestBeforeEachHookCall(node, context)) {
          callStack.push('hook');
        }

        if (node.callee.type === AST_NODE_TYPES.TaggedTemplateExpression) {
          callStack.push('template');
        }

        if (callStack.length > depth) {
          callStackDepths.set(node, depth);
        }
      },
      'CallExpression:exit'(node: TSESTree.CallExpression) {
        const depth = callStackDepths.get(node);

        if (depth !== undefined) {
          callStack.splice(depth);
        }
      },

      BlockStatement(statement) {
        const blockType = getBlockType(statement, context);

        if (blockType) {
          callStack.push(blockType);
        }
      },
      'BlockStatement:exit'(statement: TSESTree.BlockStatement) {
        if (
          callStack[callStack.length - 1] === getBlockType(statement, context)
        ) {
          callStack.pop();
        }
      },

      ArrowFunctionExpression(node) {
        if (node.parent.type !== AST_NODE_TYPES.CallExpression) {
          callStack.push('arrow');
        }
      },
      'ArrowFunctionExpression:exit'(node: TSESTree.ArrowFunctionExpression) {
        // only arrow functions that were pushed on entry should be popped
        if (
          node.parent.type !== AST_NODE_TYPES.CallExpression &&
          callStack[callStack.length - 1] === 'arrow'
        ) {
          callStack.pop();
        }
      },
    };
  },
});
