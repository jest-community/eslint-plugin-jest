import {
  ASTUtils,
  AST_NODE_TYPES,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';
import {
  type KnownCallExpression,
  type ParsedExpectFnCall,
  createRule,
  getAccessorValue,
  getTestCallExpressionsFromDeclaredVariables,
  hasOnlyOneArgument,
  isFunction,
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
 * Checks if the given node is the `done` callback of a test or hook
 */
const isDoneCallback = (
  node: TSESTree.Node,
  context: TSESLint.RuleContext<string, unknown[]>,
): boolean => {
  if (node.type !== AST_NODE_TYPES.Identifier) {
    return false;
  }

  const variable = ASTUtils.findVariable(
    context.sourceCode.getScope(node),
    node,
  );

  return !!variable?.defs.some(
    ({ name, node: fn }) =>
      isFunction(fn) &&
      fn.params[fn.params.length - 1] === name &&
      fn.parent.type === AST_NODE_TYPES.CallExpression &&
      isTypeOfJestFnCall(fn.parent, context, ['test', 'hook']),
  );
};

/**
 * Checks if the given `catch` call passes the error on to the `done` callback,
 * so that the test still fails if an `expect` earlier in the chain does
 */
const isCatchingWithDone = (
  node: TSESTree.CallExpression,
  context: TSESLint.RuleContext<string, unknown[]>,
): boolean => {
  if (!hasOnlyOneArgument(node)) {
    return false;
  }

  const [handler] = node.arguments;

  if (!isFunction(handler)) {
    return isDoneCallback(handler, context);
  }

  let { body }: { body: TSESTree.Node } = handler;

  if (body.type === AST_NODE_TYPES.BlockStatement && body.body.length === 1) {
    [body] = body.body;
  }

  if (body.type === AST_NODE_TYPES.ExpressionStatement) {
    body = body.expression;
  }

  // calling `done` without an error would make the test pass
  return (
    body.type === AST_NODE_TYPES.CallExpression &&
    body.arguments.length > 0 &&
    isDoneCallback(body.callee, context)
  );
};

/**
 * Checks if the given node is within a `catch` call, either in its arguments or
 * in the promise it is called on if the `catch` could be hiding a failure
 */
const isInPromiseCatch = (
  node: TSESTree.Node,
  context: TSESLint.RuleContext<string, unknown[]>,
): boolean => {
  let child = node;
  let { parent } = node;
  let isPassedToDone = false;

  while (parent) {
    if (parent.type === AST_NODE_TYPES.CallExpression && isCatchCall(parent)) {
      // only the first `catch` after the node gets its error
      isPassedToDone ||= isCatchingWithDone(parent, context);

      if (parent.callee !== child || !isPassedToDone) {
        return true;
      }
    }

    child = parent;
    ({ parent } = parent);
  }

  return false;
};

/**
 * Checks if the given `expect` call is an asymmetric matcher, such as
 * `expect.any(String)`, which is a value rather than an assertion
 */
const isAsymmetricMatcher = ({ head, members }: ParsedExpectFnCall): boolean =>
  head.node.parent.type === AST_NODE_TYPES.MemberExpression &&
  !['assertions', 'hasAssertions'].includes(getAccessorValue(members[0]));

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

    // function declarations can be nested, including within test cases
    const inTestCaseBeforeFunction: boolean[] = [];

    const increaseConditionalDepth = () => inTestCase && conditionalDepth++;
    const decreaseConditionalDepth = () => inTestCase && conditionalDepth--;

    return {
      FunctionDeclaration(node) {
        inTestCaseBeforeFunction.push(inTestCase);

        const declaredVariables = context.sourceCode.getDeclaredVariables(node);
        const testCallExpressions = getTestCallExpressionsFromDeclaredVariables(
          declaredVariables,
          context,
        );

        if (testCallExpressions.length > 0) {
          inTestCase = true;
        }
      },
      'FunctionDeclaration:exit'() {
        inTestCase = inTestCaseBeforeFunction.pop()!;
      },
      CallExpression(node: TSESTree.CallExpression) {
        const jestFnCall = parseJestFnCall(node, context);

        if (jestFnCall?.type === 'test') {
          inTestCase = true;
        }

        if (
          jestFnCall?.type === 'expect' &&
          !isAsymmetricMatcher(jestFnCall) &&
          ((inTestCase && conditionalDepth > 0) ||
            isInPromiseCatch(node, context))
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
