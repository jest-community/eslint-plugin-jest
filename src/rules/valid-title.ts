import {
  AST_NODE_TYPES,
  type JSONSchema,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';
import {
  DescribeAlias,
  type StringNode,
  TestCaseName,
  createRule,
  getStringValue,
  isStringNode,
  isSupportedAccessor,
  parseJestFnCall,
} from './utils';

const trimFXprefix = (word: string) =>
  ['f', 'x'].includes(word.charAt(0)) ? word.substring(1) : word;

const doesBinaryExpressionContainStringNode = (
  binaryExp: TSESTree.BinaryExpression,
): boolean => {
  if (isStringNode(binaryExp.right)) {
    return true;
  }

  if (binaryExp.left.type === AST_NODE_TYPES.BinaryExpression) {
    return doesBinaryExpressionContainStringNode(binaryExp.left);
  }

  return isStringNode(binaryExp.left);
};

const lineContinuations = /(?:\\(?:\r\n|[\n\r\u2028\u2029]))*/u.source;
const escapeSequence = /\\(?:u\{[^}]+\}|u.{4}|x..|[0-3]?[0-7]{1,2}|[^])/u
  .source;

// matches each character of a string as it is written in the source, along with
// any line continuations next to it since those are not part of the actual value
const sourceCharacterRegexp = new RegExp(
  `${lineContinuations}(?:${escapeSequence}|\\r\\n|[^])${lineContinuations}`,
  'gu',
);

/**
 * Creates a fix that removes the given number of characters from the start and
 * end of the title, leaving the rest of it as it is written in the source
 */
const trimTitleFixer = (
  context: TSESLint.RuleContext<string, unknown[]>,
  node: StringNode,
  fromStart: number,
  fromEnd: number,
): TSESLint.RuleFix | null => {
  const characters = context.sourceCode
    .getText(node)
    .slice(1, -1)
    .match(sourceCharacterRegexp)!;
  const text = characters
    .slice(fromStart, characters.length - fromEnd)
    .join('');

  // don't provide a fix if it would change nothing, or leave the title empty
  if (!text || fromStart + fromEnd === 0) {
    return null;
  }

  return { range: [node.range[0] + 1, node.range[1] - 1], text };
};

const compileMatcherPattern = (
  matcherMaybeWithMessage: MatcherAndMessage | string,
): CompiledMatcherAndMessage => {
  const [matcher, message] = Array.isArray(matcherMaybeWithMessage)
    ? matcherMaybeWithMessage
    : [matcherMaybeWithMessage];

  return [new RegExp(matcher, 'u'), message];
};

const compileMatcherPatterns = (
  matchers:
    | Partial<Record<MatcherGroups, string | MatcherAndMessage>>
    | MatcherAndMessage
    | string,
): Record<MatcherGroups, CompiledMatcherAndMessage | null> &
  Record<string, CompiledMatcherAndMessage | null> => {
  if (typeof matchers === 'string' || Array.isArray(matchers)) {
    const compiledMatcher = compileMatcherPattern(matchers);

    return {
      describe: compiledMatcher,
      test: compiledMatcher,
      it: compiledMatcher,
    };
  }

  return {
    describe: matchers.describe
      ? compileMatcherPattern(matchers.describe)
      : null,
    test: matchers.test ? compileMatcherPattern(matchers.test) : null,
    it: matchers.it ? compileMatcherPattern(matchers.it) : null,
  };
};

// %p - pretty-format.
// %s- String.
// %d- Number.
// %i - Integer.
// %f - Floating point value.
// %j - JSON.
// %o - Object.
// %# - Index of the test case.
// %$ - Number of the test case.
// %% - single percent sign ('%'). This does not consume an argument.

// const re = /%([^psdifjo#$%])/u;

type CompiledMatcherAndMessage = [matcher: RegExp, message?: string];
type MatcherAndMessage = [matcher: string, message?: string];

const MatcherAndMessageSchema: JSONSchema.JSONSchema4 = {
  type: 'array',
  items: { type: 'string' },
  minItems: 1,
  maxItems: 2,
  additionalItems: false,
};

type MatcherGroups = 'describe' | 'test' | 'it';

interface Options {
  ignoreSpaces?: boolean;
  ignoreTypeOfDescribeName?: boolean;
  ignoreTypeOfTestName?: boolean;
  disallowedWords?: string[];
  mustNotMatch?:
    | Partial<Record<MatcherGroups, string | MatcherAndMessage>>
    | MatcherAndMessage
    | string;
  mustMatch?:
    | Partial<Record<MatcherGroups, string | MatcherAndMessage>>
    | MatcherAndMessage
    | string;
}

type MessageIds =
  | 'titleMustBeString'
  | 'emptyTitle'
  | 'duplicatePrefix'
  | 'accidentalSpace'
  | 'disallowedWord'
  | 'mustNotMatch'
  | 'mustMatch'
  | 'mustNotMatchCustom'
  | 'mustMatchCustom'
  | 'invalidEachSpecifier';

export default createRule<[Options], MessageIds>({
  name: __filename,
  meta: {
    docs: {
      description: 'Enforce valid titles',
    },
    messages: {
      titleMustBeString: 'Title must be a string',
      emptyTitle: '{{ jestFunctionName }} should not have an empty title',
      duplicatePrefix: 'should not have duplicate prefix',
      accidentalSpace: 'should not have leading or trailing spaces',
      disallowedWord: '"{{ word }}" is not allowed in test titles',
      mustNotMatch: '{{ jestFunctionName }} should not match {{ pattern }}',
      mustMatch: '{{ jestFunctionName }} should match {{ pattern }}',
      mustNotMatchCustom: '{{ message }}',
      mustMatchCustom: '{{ message }}',
      invalidEachSpecifier: '"{{ specifier }}" is not a valid format specifier',
    },
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: {
          ignoreSpaces: {
            type: 'boolean',
            default: false,
          },
          ignoreTypeOfDescribeName: {
            type: 'boolean',
            default: false,
          },
          ignoreTypeOfTestName: {
            type: 'boolean',
            default: false,
          },
          disallowedWords: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        patternProperties: {
          [/^must(?:Not)?Match$/u.source]: {
            oneOf: [
              { type: 'string' },
              MatcherAndMessageSchema,
              {
                type: 'object',
                // @ts-expect-error https://github.com/eslint/eslint/discussions/17573
                propertyNames: { enum: ['describe', 'test', 'it'] },
                additionalProperties: {
                  oneOf: [{ type: 'string' }, MatcherAndMessageSchema],
                },
              },
            ],
          },
        },
        additionalProperties: false,
      },
    ],
    fixable: 'code',
  },
  defaultOptions: [
    {
      ignoreSpaces: false,
      ignoreTypeOfDescribeName: false,
      ignoreTypeOfTestName: false,
      disallowedWords: [],
    },
  ],
  create(
    context,
    [
      {
        ignoreSpaces,
        ignoreTypeOfDescribeName,
        ignoreTypeOfTestName,
        disallowedWords = [],
        mustNotMatch,
        mustMatch,
      },
    ],
  ) {
    const disallowedWordsRegexp = new RegExp(
      `\\b(${disallowedWords.join('|')})\\b`,
      'iu',
    );

    const mustNotMatchPatterns = compileMatcherPatterns(mustNotMatch ?? {});
    const mustMatchPatterns = compileMatcherPatterns(mustMatch ?? {});

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const jestFnCall = parseJestFnCall(node, context);

        if (jestFnCall?.type !== 'describe' && jestFnCall?.type !== 'test') {
          return;
        }

        const [argument] = node.arguments;

        if (!argument) {
          return;
        }

        if (!isStringNode(argument)) {
          if (
            argument.type === AST_NODE_TYPES.BinaryExpression &&
            doesBinaryExpressionContainStringNode(argument)
          ) {
            return;
          }

          if (
            !(
              (jestFnCall.type === 'describe' && ignoreTypeOfDescribeName) ||
              (jestFnCall.type === 'test' && ignoreTypeOfTestName)
            ) &&
            argument.type !== AST_NODE_TYPES.TemplateLiteral
          ) {
            context.report({
              messageId: 'titleMustBeString',
              loc: argument.loc,
            });
          }

          return;
        }

        const title = getStringValue(argument);

        if (!title) {
          context.report({
            messageId: 'emptyTitle',
            data: {
              jestFunctionName:
                jestFnCall.type === 'describe'
                  ? DescribeAlias.describe
                  : TestCaseName.test,
            },
            node,
          });

          return;
        }

        // check array-based .each titles for invalid printf specifiers
        if (
          jestFnCall.members.find(s => isSupportedAccessor(s, 'each'))?.parent
            .parent.type === AST_NODE_TYPES.CallExpression
        ) {
          const [unknownSpecifier] =
            /%[^psdifjo#$%]/u.exec(title.replaceAll('%%', '')) ?? [];

          if (unknownSpecifier) {
            context.report({
              messageId: 'invalidEachSpecifier',
              data: { specifier: unknownSpecifier },
              node: argument,
            });
          }
        }

        if (disallowedWords.length > 0) {
          const disallowedMatch = disallowedWordsRegexp.exec(title);

          if (disallowedMatch) {
            context.report({
              data: { word: disallowedMatch[1] },
              messageId: 'disallowedWord',
              node: argument,
            });

            return;
          }
        }

        if (ignoreSpaces === false && title.trim().length !== title.length) {
          context.report({
            messageId: 'accidentalSpace',
            node: argument,
            fix() {
              // the title of a template literal is its raw value
              const value =
                argument.type === AST_NODE_TYPES.TemplateLiteral
                  ? argument.quasis[0].value.cooked
                  : argument.value;

              return trimTitleFixer(
                context,
                argument,
                value.length - value.trimStart().length,
                value.length - value.trimEnd().length,
              );
            },
          });
        }

        const unprefixedName = trimFXprefix(jestFnCall.name);
        const [firstWord] = title.split(' ');

        if (firstWord.toLowerCase() === unprefixedName) {
          context.report({
            messageId: 'duplicatePrefix',
            node: argument,
            fix: () =>
              trimTitleFixer(context, argument, firstWord.length + 1, 0),
          });
        }

        const jestFunctionName = unprefixedName;

        const [mustNotMatchPattern, mustNotMatchMessage] =
          mustNotMatchPatterns[jestFunctionName] ?? [];

        if (mustNotMatchPattern) {
          if (mustNotMatchPattern.test(title)) {
            context.report({
              messageId: mustNotMatchMessage
                ? 'mustNotMatchCustom'
                : 'mustNotMatch',
              node: argument,
              data: {
                jestFunctionName,
                pattern: mustNotMatchPattern,
                message: mustNotMatchMessage,
              },
            });

            return;
          }
        }

        const [mustMatchPattern, mustMatchMessage] =
          mustMatchPatterns[jestFunctionName] ?? [];

        if (mustMatchPattern) {
          if (!mustMatchPattern.test(title)) {
            context.report({
              messageId: mustMatchMessage ? 'mustMatchCustom' : 'mustMatch',
              node: argument,
              data: {
                jestFunctionName,
                pattern: mustMatchPattern,
                message: mustMatchMessage,
              },
            });

            return;
          }
        }
      },
    };
  },
});
