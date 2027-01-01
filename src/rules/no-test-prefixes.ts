import { createRule, getAccessorValue, parseJestFnCall } from './utils';

export default createRule({
  name: __filename,
  meta: {
    docs: {
      description: 'Require using `.only` and `.skip` over `f` and `x`',
    },
    messages: {
      usePreferredName: 'Use "{{ preferredNodeName }}" instead',
    },
    fixable: 'code',
    schema: [],
    type: 'suggestion',
  },
  defaultOptions: [],
  create(context) {
    return {
      CallExpression(node) {
        const jestFnCall = parseJestFnCall(node, context);

        if (jestFnCall?.type !== 'describe' && jestFnCall?.type !== 'test') {
          return;
        }

        if (jestFnCall.name[0] !== 'f' && jestFnCall.name[0] !== 'x') {
          return;
        }

        const modifier = jestFnCall.name[0] === 'f' ? 'only' : 'skip';
        const replacement = `${jestFnCall.name.slice(1)}.${modifier}`;

        const preferredNodeName = [
          replacement,
          ...jestFnCall.members.map(s => getAccessorValue(s)),
        ].join('.');

        context.report({
          messageId: 'usePreferredName',
          node: node.callee,
          data: { preferredNodeName },
          fix(fixer) {
            return [fixer.replaceText(jestFnCall.head.node, replacement)];
          },
        });
      },
    };
  },
});
