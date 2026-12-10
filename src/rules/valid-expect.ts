/*
 * This implementation is ported from from eslint-plugin-jasmine.
 * MIT license, Tom Vincent.
 */

import {
  AST_NODE_TYPES,
  ESLintUtils,
  type ParserServicesWithTypeInformation,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';
import type ts from 'typescript';
import {
  type FunctionExpression,
  ModifierName,
  createRule,
  getAccessorValue,
  isFunction,
  isSupportedAccessor,
  parseJestFnCallWithReason,
} from './utils';

/**
 * Async assertions might be called in Promise
 * methods like `Promise.x(expect1)` or `Promise.x([expect1, expect2])`.
 * If that's the case, Promise node have to be awaited or returned.
 *
 * @Returns CallExpressionNode
 */
const getPromiseCallExpressionNode = (node: TSESTree.Node) => {
  if (
    node.type === AST_NODE_TYPES.ArrayExpression &&
    node.parent.type === AST_NODE_TYPES.CallExpression
  ) {
    node = node.parent;
  }

  if (
    node.type === AST_NODE_TYPES.CallExpression &&
    node.callee.type === AST_NODE_TYPES.MemberExpression &&
    isSupportedAccessor(node.callee.object, 'Promise')
  ) {
    return node;
  }

  return null;
};

const findPromiseCallExpressionNode = (node: TSESTree.Node) =>
  node.parent?.parent &&
  [AST_NODE_TYPES.CallExpression, AST_NODE_TYPES.ArrayExpression].includes(
    node.parent.type,
  )
    ? getPromiseCallExpressionNode(node.parent)
    : null;

const findFirstFunctionExpression = ({
  parent,
}: TSESTree.Node): FunctionExpression | null => {
  if (!parent) {
    return null;
  }

  return isFunction(parent) ? parent : findFirstFunctionExpression(parent);
};

const getAsyncInsertionPoint = (
  fn: FunctionExpression,
  sourceCode: TSESLint.SourceCode,
): TSESTree.Node | TSESTree.Token | null => {
  const { parent } = fn;

  // constructors, getters and setters can't be async
  if (
    (parent.type === AST_NODE_TYPES.MethodDefinition &&
      parent.kind !== 'method') ||
    (parent.type === AST_NODE_TYPES.Property && parent.kind !== 'init')
  ) {
    return null;
  }

  const isMethod =
    parent.type === AST_NODE_TYPES.MethodDefinition ||
    (parent.type === AST_NODE_TYPES.Property && parent.method);

  if (!isMethod) {
    return fn;
  }

  let token = sourceCode.getFirstToken(parent.key)!;

  // `[` & `*`
  if (parent.computed) {
    do {
      token = sourceCode.getTokenBefore(token)!;
    } while (token.value !== '[');
  }

  if (fn.generator) {
    token = sourceCode.getTokenBefore(token)!;
  }

  return token;
};

const getParentIfThenified = (node: TSESTree.Node): TSESTree.Node => {
  const grandParentNode = node.parent?.parent;

  if (
    grandParentNode?.type === AST_NODE_TYPES.CallExpression &&
    grandParentNode.callee.type === AST_NODE_TYPES.MemberExpression &&
    isSupportedAccessor(grandParentNode.callee.property) &&
    ['then', 'catch'].includes(
      getAccessorValue(grandParentNode.callee.property),
    )
  ) {
    // Just in case `then`s are chained look one above.
    return getParentIfThenified(grandParentNode);
  }

  return node;
};

const isAcceptableReturnNode = (
  node: TSESTree.Node,
  allowReturn: boolean,
): node is
  | TSESTree.ConditionalExpression
  | TSESTree.ArrowFunctionExpression
  | TSESTree.AwaitExpression
  | TSESTree.ReturnStatement => {
  if (allowReturn && node.type === AST_NODE_TYPES.ReturnStatement) {
    return true;
  }

  if (node.type === AST_NODE_TYPES.ConditionalExpression) {
    return isAcceptableReturnNode(node.parent, allowReturn);
  }

  return [
    AST_NODE_TYPES.ArrowFunctionExpression,
    AST_NODE_TYPES.AwaitExpression,
  ].includes(node.type);
};

const promiseArrayExceptionKey = ({ start, end }: TSESTree.SourceLocation) =>
  `${start.line}:${start.column}-${end.line}:${end.column}`;

interface Options {
  typecheck?: boolean;
  alwaysAwait?: boolean;
  asyncMatchers?: string[];
  minArgs?: number;
  maxArgs?: number;
}

type MessageIds =
  | 'toThrowWithoutCallable'
  | 'tooManyArgs'
  | 'notEnoughArgs'
  | 'modifierUnknown'
  | 'matcherNotFound'
  | 'matcherNotCalled'
  | 'asyncMustBeAwaited'
  | 'promisesWithAsyncAssertionsMustBeAwaited';

const defaultAsyncMatchers = ['toReject', 'toResolve'];

export default createRule<[Options], MessageIds>({
  name: __filename,
  meta: {
    docs: {
      description: 'Enforce valid `expect()` usage',
    },
    messages: {
      toThrowWithoutCallable:
        'Expect should be provided a function when using {{ matcher }}',
      tooManyArgs: 'Expect takes at most {{ amount }} argument{{ s }}',
      notEnoughArgs: 'Expect requires at least {{ amount }} argument{{ s }}',
      modifierUnknown: 'Expect has an unknown modifier',
      matcherNotFound: 'Expect must have a corresponding matcher call',
      matcherNotCalled: 'Matchers must be called to assert',
      asyncMustBeAwaited: 'Async assertions must be awaited{{ orReturned }}',
      promisesWithAsyncAssertionsMustBeAwaited:
        'Promises which return async assertions must be awaited{{ orReturned }}',
    },
    fixable: 'code',
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: {
          typecheck: {
            type: 'boolean',
            default: false,
          },
          alwaysAwait: {
            type: 'boolean',
            default: false,
          },
          asyncMatchers: {
            type: 'array',
            items: { type: 'string' },
          },
          minArgs: {
            type: 'number',
            minimum: 0,
          },
          maxArgs: {
            type: 'number',
            minimum: 1,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      typecheck: false,
      alwaysAwait: false,
      asyncMatchers: defaultAsyncMatchers,
      minArgs: 1,
      maxArgs: 1,
    },
  ],
  create(
    context,
    [
      {
        typecheck,
        alwaysAwait,
        asyncMatchers = defaultAsyncMatchers,
        minArgs = 1,
        maxArgs = 1,
      },
    ],
  ) {
    // Context state
    const arrayExceptions = new Set<string>();
    const descriptors: Array<{
      node: TSESTree.Node;
      messageId: Extract<
        MessageIds,
        'asyncMustBeAwaited' | 'promisesWithAsyncAssertionsMustBeAwaited'
      >;
    }> = [];

    const pushPromiseArrayException = (loc: TSESTree.SourceLocation) =>
      arrayExceptions.add(promiseArrayExceptionKey(loc));

    /**
     * Promise method that accepts an array of promises,
     * (eg. Promise.all), will throw warnings for the each
     * unawaited or non-returned promise. To avoid throwing
     * multiple warnings, we check if there is a warning in
     * the given location.
     */
    const promiseArrayExceptionExists = (loc: TSESTree.SourceLocation) =>
      arrayExceptions.has(promiseArrayExceptionKey(loc));

    const findTopMostMemberExpression = (
      node: TSESTree.MemberExpression,
    ): TSESTree.MemberExpression => {
      let topMostMemberExpression = node;
      let { parent } = node;

      while (parent) {
        if (parent.type !== AST_NODE_TYPES.MemberExpression) {
          break;
        }

        topMostMemberExpression = parent;
        parent = parent.parent;
      }

      return topMostMemberExpression;
    };

    let services: ParserServicesWithTypeInformation | null = null;

    if (typecheck) {
      services = ESLintUtils.getParserServices(context);
    }

    return {
      CallExpression(node) {
        const jestFnCall = parseJestFnCallWithReason(node, context);

        if (typeof jestFnCall === 'string') {
          const reportingNode =
            node.parent.type === AST_NODE_TYPES.MemberExpression
              ? findTopMostMemberExpression(node.parent).property
              : node;

          if (jestFnCall === 'matcher-not-found') {
            context.report({
              messageId: 'matcherNotFound',
              node: reportingNode,
            });

            return;
          }

          if (jestFnCall === 'matcher-not-called') {
            context.report({
              messageId:
                isSupportedAccessor(reportingNode) &&
                ModifierName.hasOwnProperty(getAccessorValue(reportingNode))
                  ? 'matcherNotFound'
                  : 'matcherNotCalled',
              node: reportingNode,
            });
          }

          if (jestFnCall === 'modifier-unknown') {
            context.report({
              messageId: 'modifierUnknown',
              node: reportingNode,
            });

            return;
          }

          return;
        } else if (jestFnCall?.type !== 'expect') {
          return;
        }

        const { parent: expect } = jestFnCall.head.node;

        if (expect.type !== AST_NODE_TYPES.CallExpression) {
          return;
        }

        if (expect.arguments.length < minArgs) {
          const expectLength = getAccessorValue(jestFnCall.head.node).length;

          const loc: TSESTree.SourceLocation = {
            start: {
              column: expect.loc.start.column + expectLength,
              line: expect.loc.start.line,
            },
            end: {
              column: expect.loc.start.column + expectLength + 1,
              line: expect.loc.start.line,
            },
          };

          context.report({
            messageId: 'notEnoughArgs',
            data: { amount: minArgs, s: minArgs === 1 ? '' : 's' },
            node: expect,
            loc,
          });
        }

        if (expect.arguments.length > maxArgs) {
          const { start } = expect.arguments[maxArgs].loc;
          const { end } = expect.arguments[expect.arguments.length - 1].loc;

          const loc = {
            start,
            end: {
              column: end.column - 1,
              line: end.line,
            },
          };

          context.report({
            messageId: 'tooManyArgs',
            data: { amount: maxArgs, s: maxArgs === 1 ? '' : 's' },
            node: expect,
            loc,
          });
        }

        const { matcher } = jestFnCall;

        // when typechecking is available then for toThrow assertions check
        // that "expect" is being passed a callable, rather than a value
        if (
          services &&
          expect.arguments.length > 0 &&
          [
            'toThrow',
            'toThrowError',
            'toThrowErrorMatchingSnapshot',
            'toThrowErrorMatchingInlineSnapshot',
          ].includes(getAccessorValue(matcher))
        ) {
          const [firstArg] = expect.arguments;

          const type = services.getTypeAtLocation(firstArg);

          if (type.getCallSignatures().length === 0) {
            context.report({
              messageId: 'toThrowWithoutCallable',
              data: { matcher: getAccessorValue(matcher) },
              node: firstArg,
              fix(fixer) {
                // might be possible to fix, but could be messy, so leaving it for now
                if (
                  firstArg.type === AST_NODE_TYPES.CallExpression &&
                  firstArg.callee.type === AST_NODE_TYPES.AwaitExpression
                ) {
                  return null;
                }

                // unions are not safe to fix, since the value might be a callable
                if (type.isUnion()) {
                  return null;
                }

                // eslint-disable-next-line @typescript-eslint/no-require-imports
                const { TypeFlags } = require('typescript') as typeof ts;

                // any and unknown is not safe to fix, since they might be a callable
                if (type.flags & (TypeFlags.Any | TypeFlags.Unknown)) {
                  return null;
                }

                return fixer.insertTextBefore(firstArg, '() => ');
              },
            });
          }
        }

        const parentNode = matcher.parent.parent;
        const shouldBeAwaited =
          jestFnCall.modifiers.some(nod => getAccessorValue(nod) !== 'not') ||
          asyncMatchers.includes(getAccessorValue(matcher));

        if (!parentNode.parent || !shouldBeAwaited) {
          return;
        }
        /**
         * If parent node is an array expression, we'll report the warning,
         * for the array object, not for each individual assertion.
         */
        const isParentArrayExpression =
          parentNode.parent.type === AST_NODE_TYPES.ArrayExpression;
        /**
         * An async assertion can be chained with `then` or `catch` statements.
         * In that case our target CallExpression node is the one with
         * the last `then` or `catch` statement.
         */
        const targetNode = getParentIfThenified(parentNode);
        const finalNode =
          findPromiseCallExpressionNode(targetNode) || targetNode;

        if (
          finalNode.parent &&
          // If node is not awaited or returned
          !isAcceptableReturnNode(finalNode.parent, !alwaysAwait) &&
          // if we didn't warn user already
          !promiseArrayExceptionExists(finalNode.loc)
        ) {
          descriptors.push({
            node: finalNode,
            messageId:
              targetNode === finalNode
                ? 'asyncMustBeAwaited'
                : 'promisesWithAsyncAssertionsMustBeAwaited',
          });
        }
        if (isParentArrayExpression) {
          pushPromiseArrayException(finalNode.loc);
        }
      },
      'Program:exit'() {
        const fixes: TSESLint.RuleFix[] = [];

        descriptors.forEach(({ node, messageId }, index) => {
          const orReturned = alwaysAwait ? '' : ' or returned';

          context.report({
            loc: node.loc,
            data: { orReturned },
            messageId,
            node,
            fix(fixer) {
              const isLast = index === descriptors.length - 1;
              const functionExpression = findFirstFunctionExpression(node);
              const asyncInsertionPoint =
                functionExpression &&
                getAsyncInsertionPoint(functionExpression, context.sourceCode);

              if (!asyncInsertionPoint) {
                return isLast ? fixes : null;
              }

              const foundAsyncFixer = fixes.some(
                fix =>
                  fix.text === 'async ' &&
                  fix.range[0] === asyncInsertionPoint.range[0],
              );

              if (!functionExpression.async && !foundAsyncFixer) {
                fixes.push(
                  fixer.insertTextBefore(asyncInsertionPoint, 'async '),
                );
              }

              const returnStatement =
                node.parent?.type === AST_NODE_TYPES.ReturnStatement
                  ? node.parent
                  : null;

              if (alwaysAwait && returnStatement) {
                const sourceCodeText =
                  context.sourceCode.getText(returnStatement);
                const replacedText = sourceCodeText.replace('return', 'await');

                fixes.push(fixer.replaceText(returnStatement, replacedText));
              } else {
                fixes.push(fixer.insertTextBefore(node, 'await '));
              }

              return isLast ? fixes : null;
            },
          });
        });
      },
    };
  },
});
