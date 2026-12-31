import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';
import {
  createRule,
  getAccessorValue,
  getFirstMatcherArg,
  parseJestFnCall,
  removeExtraArgumentsFixer,
} from './utils';

export default createRule({
  name: __filename,
  meta: {
    docs: {
      description: 'Suggest using `toHaveBeenCalled`',
    },
    messages: {
      preferMatcher: 'Use `toHaveBeenCalled`',
    },
    fixable: 'code',
    type: 'suggestion',
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    return {
      CallExpression(node) {
        const jestFnCall = parseJestFnCall(node, context);

        if (jestFnCall?.type !== 'expect' || jestFnCall.args.length === 0) {
          return;
        }

        const { matcher } = jestFnCall;

        if (
          !['toBeCalledTimes', 'toHaveBeenCalledTimes'].includes(
            getAccessorValue(matcher),
          )
        ) {
          return;
        }

        const arg = getFirstMatcherArg(jestFnCall);

        if (arg.type !== AST_NODE_TYPES.Literal || arg.value !== 0) {
          return;
        }

        const notModifier = jestFnCall.modifiers.find(
          nod => getAccessorValue(nod) === 'not',
        );

        context.report({
          messageId: 'preferMatcher',
          node: matcher,
          fix(fixer) {
            // the parsed node could be a call chained off the matcher, e.g. `.then()`
            const matcherCall = matcher.parent
              .parent as TSESTree.CallExpression;
            let replacementMatcher = '.not.toHaveBeenCalled';

            if (notModifier) {
              replacementMatcher = '.toHaveBeenCalled';
            }

            return [
              // remove all the arguments to the matcher
              removeExtraArgumentsFixer(fixer, context, matcherCall, 0),
              // replace the current matcher with "(.not).toHaveBeenCalled"
              fixer.replaceTextRange(
                [
                  (notModifier || matcher).parent.object.range[1],
                  jestFnCall.matcher.parent.range[1],
                ],
                replacementMatcher,
              ),
            ];
          },
        });
      },
    };
  },
});
