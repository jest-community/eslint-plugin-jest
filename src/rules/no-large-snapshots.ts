import { isAbsolute } from 'path';
import {
  AST_NODE_TYPES,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';
import {
  type ParsedExpectFnCall,
  createRule,
  getAccessorValue,
  getFirstMatcherArg,
  isSupportedAccessor,
  parseJestFnCall,
} from './utils';

interface RuleOptions {
  maxSize?: number;
  inlineMaxSize?: number;
  allowedSnapshots?: Record<string, Array<string | RegExp>>;
}

type MessageId = 'noSnapshot' | 'tooLongSnapshots';

type RuleContext = TSESLint.RuleContext<MessageId, [RuleOptions]>;

const reportOnViolation = (
  context: RuleContext,
  node: TSESTree.CallExpressionArgument | TSESTree.ExpressionStatement,
  { maxSize: lineLimit = 50, allowedSnapshots = {} }: RuleOptions,
) => {
  const startLine = node.loc.start.line;
  const endLine = node.loc.end.line;
  const lineCount = endLine - startLine;

  const allPathsAreAbsolute = Object.keys(allowedSnapshots).every(isAbsolute);

  if (!allPathsAreAbsolute) {
    throw new Error(
      'All paths for allowedSnapshots must be absolute. You can use JS config and `path.resolve`',
    );
  }

  let isAllowed = false;

  if (
    node.type === AST_NODE_TYPES.ExpressionStatement &&
    'left' in node.expression &&
    node.expression.left.type === AST_NODE_TYPES.MemberExpression &&
    isSupportedAccessor(node.expression.left.property)
  ) {
    const fileName = context.filename;
    const allowedSnapshotsInFile = allowedSnapshots[fileName];

    if (allowedSnapshotsInFile) {
      const snapshotName = getAccessorValue(node.expression.left.property);

      isAllowed = allowedSnapshotsInFile.some(name => {
        if (typeof name === 'string') {
          return snapshotName === name;
        }

        return name.test(snapshotName);
      });
    }
  }

  if (!isAllowed && lineCount > lineLimit) {
    context.report({
      messageId: lineLimit === 0 ? 'noSnapshot' : 'tooLongSnapshots',
      data: { lineLimit, lineCount },
      node,
    });
  }
};

const findInlineSnapshot = (
  jestFnCall: ParsedExpectFnCall,
): TSESTree.CallExpressionArgument | null => {
  const [firstArg, secondArg] = jestFnCall.args;

  if (getAccessorValue(jestFnCall.matcher) === 'toMatchInlineSnapshot') {
    // the snapshot comes after the optional 'propertyMatchers' argument
    if (secondArg) {
      return secondArg;
    }

    if (
      getFirstMatcherArg(jestFnCall).type === AST_NODE_TYPES.ObjectExpression
    ) {
      return null;
    }
  }

  return firstArg;
};

export default createRule<[RuleOptions], MessageId>({
  name: __filename,
  meta: {
    docs: {
      description: 'Disallow large snapshots',
    },
    messages: {
      noSnapshot:
        'Expected to not encounter a Jest snapshot but one was found that is {{ lineCount }} lines long',
      tooLongSnapshots:
        'Expected Jest snapshot to be smaller than {{ lineLimit }} lines but was {{ lineCount }} lines long',
    },
    type: 'suggestion',
    schema: [
      {
        type: 'object',
        properties: {
          maxSize: {
            type: 'number',
          },
          inlineMaxSize: {
            type: 'number',
          },
          allowedSnapshots: {
            type: 'object',
            additionalProperties: { type: 'array' },
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{}],
  create(context, [options]) {
    if (context.filename.endsWith('.snap')) {
      return {
        ExpressionStatement(node) {
          reportOnViolation(context, node, options);
        },
      };
    }

    return {
      CallExpression(node) {
        const jestFnCall = parseJestFnCall(node, context);

        if (jestFnCall?.type !== 'expect') {
          return;
        }

        if (
          [
            'toMatchInlineSnapshot',
            'toThrowErrorMatchingInlineSnapshot',
          ].includes(getAccessorValue(jestFnCall.matcher)) &&
          jestFnCall.args.length
        ) {
          const snapshot = findInlineSnapshot(jestFnCall);

          if (snapshot) {
            reportOnViolation(context, snapshot, {
              ...options,
              maxSize: options.inlineMaxSize ?? options.maxSize,
            });
          }
        }
      },
    };
  },
});
