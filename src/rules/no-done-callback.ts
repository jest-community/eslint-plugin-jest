import {
  AST_NODE_TYPES,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';
import {
  createRule,
  getNodeName,
  isFunction,
  isIdentifier,
  parseJestFnCall,
} from './utils';

const findCallbackArg = (
  node: TSESTree.CallExpression,
  isJestEach: boolean,
  context: TSESLint.RuleContext<string, unknown[]>,
): TSESTree.CallExpression['arguments'][0] | null => {
  if (isJestEach) {
    return node.arguments[1];
  }

  const jestFnCall = parseJestFnCall(node, context);

  if (jestFnCall?.type === 'hook' && node.arguments.length >= 1) {
    return node.arguments[0];
  }

  if (jestFnCall?.type === 'test' && node.arguments.length >= 2) {
    return node.arguments[1];
  }

  return null;
};

export default createRule({
  name: __filename,
  meta: {
    docs: {
      description: 'Disallow using a callback in asynchronous tests and hooks',
    },
    messages: {
      noDoneCallback:
        'Return a Promise instead of relying on callback parameter',
      suggestWrappingInPromise: 'Wrap in `new Promise({{ callback }} => ...`',
      useAwaitInsteadOfCallback:
        'Use await instead of callback in async functions',
    },
    schema: [],
    type: 'suggestion',
    hasSuggestions: true,
  },
  defaultOptions: [],
  create(context) {
    return {
      CallExpression(node) {
        // done is the second argument for it.each, not the first
        const isJestEach = getNodeName(node.callee)?.endsWith('.each') ?? false;

        if (
          isJestEach &&
          node.callee.type !== AST_NODE_TYPES.TaggedTemplateExpression
        ) {
          // isJestEach but not a TaggedTemplateExpression, so this must be
          // the `jest.each([])()` syntax which this rule doesn't support due
          // to its complexity (see jest-community/eslint-plugin-jest#710)
          return;
        }

        const callback = findCallbackArg(node, isJestEach, context);
        const callbackArgIndex = Number(isJestEach);

        if (!callback || !isFunction(callback)) {
          return;
        }

        // TypeScript `this` parameters don't exist at runtime, so jest doesn't
        // count them when deciding whether to pass a `done` callback
        const paramsWithoutThis = callback.params.filter(
          param => !isIdentifier(param, 'this'),
        );

        if (paramsWithoutThis.length !== 1 + callbackArgIndex) {
          return;
        }

        const argument = paramsWithoutThis[callbackArgIndex];

        if (argument.type !== AST_NODE_TYPES.Identifier) {
          context.report({
            node: argument,
            messageId: 'noDoneCallback',
          });

          return;
        }

        if (callback.async) {
          context.report({
            node: argument,
            messageId: 'useAwaitInsteadOfCallback',
          });

          return;
        }

        context.report({
          node: argument,
          messageId: 'noDoneCallback',
          suggest: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: argument.name },
              fix(fixer) {
                const { body } = callback;
                const { sourceCode } = context;

                const tokenBefore = sourceCode.getTokenBefore(argument)!;
                const tokenAfter = sourceCode.getTokenAfter(
                  argument,
                  token => token.value !== ',',
                )!;

                const argumentFix =
                  // the parameter might not be wrapped in parentheses
                  tokenAfter.value === '=>'
                    ? fixer.replaceText(argument, '()')
                    : fixer.removeRange([
                        // keep the opening parenthesis, but not a comma
                        tokenBefore.value === '('
                          ? tokenBefore.range[1]
                          : tokenBefore.range[0],
                        tokenAfter.range[0],
                      ]);

                const newCallback = argument.name;

                if (body.type === AST_NODE_TYPES.BlockStatement) {
                  return [
                    argumentFix,
                    fixer.insertTextAfter(
                      sourceCode.getFirstToken(body)!,
                      `return new Promise(${newCallback} => {`,
                    ),
                    fixer.insertTextAfter(body, ')}'),
                  ];
                }

                // the body could be wrapped in parentheses, which are not part
                // of its range but are needed for objects and sequences
                const arrowToken = sourceCode.getTokenBefore(
                  body,
                  token => token.value === '=>',
                )!;

                return [
                  argumentFix,
                  fixer.insertTextAfter(
                    arrowToken,
                    ` new Promise(${newCallback} =>`,
                  ),
                  fixer.insertTextAfter(callback, ')'),
                ];
              },
            },
          ],
        });
      },
    };
  },
});
