import type { TSESTree } from '@typescript-eslint/utils';
import {
  type CallExpressionWithSingleArgument,
  DescribeAlias,
  type StringNode,
  TestCaseName,
  createRule,
  getAccessorValue,
  getStringValue,
  isStringNode,
  isTypeOfJestFnCall,
  parseJestFnCall,
} from './utils';

type IgnorableFunctionExpressions =
  TestCaseName.it | TestCaseName.test | DescribeAlias.describe;

const hasStringAsFirstArgument = (
  node: TSESTree.CallExpression,
): node is CallExpressionWithSingleArgument<StringNode> =>
  node.arguments[0] && isStringNode(node.arguments[0]);

const populateIgnores = (ignore: readonly string[]): string[] => {
  const ignores: string[] = [];

  if (ignore.includes(DescribeAlias.describe)) {
    ignores.push(...Object.keys(DescribeAlias));
  }
  if (ignore.includes(TestCaseName.test)) {
    ignores.push(
      ...Object.keys(TestCaseName).filter(k => k.endsWith(TestCaseName.test)),
    );
  }
  if (ignore.includes(TestCaseName.it)) {
    ignores.push(
      ...Object.keys(TestCaseName).filter(k => k.endsWith(TestCaseName.it)),
    );
  }

  return ignores;
};

export default createRule<
  [
    Partial<{
      ignore: readonly IgnorableFunctionExpressions[];
      allowedPrefixes: readonly string[];
      ignoreTopLevelDescribe: boolean;
      ignoreTodos: boolean;
    }>,
  ],
  'unexpectedCase'
>({
  name: __filename,
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Enforce lowercase test names',
    },
    fixable: 'code',
    messages: {
      unexpectedCase: '`{{ method }}`s should begin with lowercase',
    },
    schema: [
      {
        type: 'object',
        properties: {
          ignore: {
            type: 'array',
            items: {
              type: 'string',
              // for some reason TypeScript thinks this _must_ be a read-only
              // array, so we have to explicitly cast it as a mutable array
              enum: [
                DescribeAlias.describe,
                TestCaseName.test,
                TestCaseName.it,
              ] as string[],
            },
            additionalItems: false,
          },
          allowedPrefixes: {
            type: 'array',
            items: { type: 'string' },
            additionalItems: false,
          },
          ignoreTopLevelDescribe: {
            type: 'boolean',
            default: false,
          },
          ignoreTodos: {
            type: 'boolean',
            default: false,
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [
    {
      ignore: [],
      allowedPrefixes: [],
      ignoreTopLevelDescribe: false,
      ignoreTodos: false,
    },
  ],
  create(
    context,
    [
      {
        ignore = [],
        allowedPrefixes = [],
        ignoreTopLevelDescribe,
        ignoreTodos,
      },
    ],
  ) {
    const ignores = populateIgnores(ignore);
    let numberOfDescribeBlocks = 0;

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const jestFnCall = parseJestFnCall(node, context);

        if (!jestFnCall) {
          return;
        }

        if (jestFnCall.type === 'describe') {
          numberOfDescribeBlocks++;

          if (ignoreTopLevelDescribe && numberOfDescribeBlocks === 1) {
            return;
          }
        } else if (jestFnCall.type !== 'test') {
          return;
        }

        if (!hasStringAsFirstArgument(node)) {
          return;
        }

        // Ignore *.todo test and/or test suites
        if (
          ignoreTodos &&
          jestFnCall.members.some(s => getAccessorValue(s) === 'todo')
        ) {
          return;
        }

        const [firstArg] = node.arguments;

        const description = getStringValue(firstArg);

        if (allowedPrefixes.some(name => description.startsWith(name))) {
          return;
        }

        const firstCharacter = description.charAt(0);

        if (
          !firstCharacter ||
          firstCharacter === firstCharacter.toLowerCase() ||
          ignores.includes(jestFnCall.name)
        ) {
          return;
        }

        context.report({
          messageId: 'unexpectedCase',
          node: node.arguments[0],
          data: { method: jestFnCall.name },
          fix(fixer) {
            const start = firstArg.range[0] + 1;

            // lowercasing only the first letter would break an acronym (e.g. "dOM" or "e2E")
            if (/^\p{Lu}[^\s\p{Ll}]*\p{Lu}/u.test(description)) {
              return null;
            }

            // the first character could be written as an escape sequence
            if (context.sourceCode.text[start] !== firstCharacter) {
              return null;
            }

            return fixer.replaceTextRange(
              [start, start + 1],
              firstCharacter.toLowerCase(),
            );
          },
        });
      },
      'CallExpression:exit'(node: TSESTree.CallExpression) {
        if (isTypeOfJestFnCall(node, context, ['describe'])) {
          numberOfDescribeBlocks--;
        }
      },
    };
  },
});
