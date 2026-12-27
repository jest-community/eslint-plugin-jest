import { AST_NODE_TYPES, ESLintUtils } from '@typescript-eslint/utils';
import {
  ModifierName,
  createRule,
  getAccessorValue,
  isBuiltinSymbolLike,
  parseJestFnCall,
} from './utils';

export type MessageIds = 'equalError';

export type Options = [];

export default createRule<Options, MessageIds>({
  name: __filename,
  meta: {
    docs: {
      description: 'Disallow using equality matchers on error types',
      requiresTypeChecking: true,
    },
    messages: {
      equalError: 'Avoid using equality matchers to check errors',
    },
    type: 'suggestion',
    schema: [],
  },
  defaultOptions: [],
  create(context) {
    const services = ESLintUtils.getParserServices(context);

    return {
      CallExpression(node) {
        const jestFnCall = parseJestFnCall(node, context);

        if (
          jestFnCall?.type !== 'expect' ||
          jestFnCall.head.node.parent.type !== AST_NODE_TYPES.CallExpression ||
          !['toEqual', 'toStrictEqual'].includes(
            getAccessorValue(jestFnCall.matcher),
          )
        ) {
          return;
        }

        const [argument] = jestFnCall.head.node.parent.arguments;

        let type = services.getTypeAtLocation(argument);

        if (
          jestFnCall.modifiers.some(
            nod => getAccessorValue(nod) === ModifierName.resolves,
          )
        ) {
          type = services.program.getTypeChecker().getAwaitedType(type) ?? type;
        }

        if (isBuiltinSymbolLike(services.program, type, 'Error')) {
          context.report({
            messageId: 'equalError',
            node,
          });
        }
      },
    };
  },
});
