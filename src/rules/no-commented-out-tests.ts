import type { TSESTree } from '@typescript-eslint/utils';
import { createRule } from './utils';

function hasTests(node: TSESTree.Comment) {
  // with a space before the parenthesis it could also be a sentence,
  // like "it (see below) is ...", so there has to be a title
  return /^\s*[xf]?(test|it|describe)(\.\w+|\[['"]\w+['"]\])?(\(|\s+\(\s*(['"`]).*\4\s*,)/mu.test(
    node.value,
  );
}

export default createRule({
  name: __filename,
  meta: {
    docs: {
      description: 'Disallow commented out tests',
    },
    messages: {
      commentedTests: 'Do not comment out tests',
    },
    schema: [],
    type: 'suggestion',
  },
  defaultOptions: [],
  create(context) {
    const { sourceCode } = context;

    function checkNode(node: TSESTree.Comment) {
      if (!hasTests(node)) {
        return;
      }

      context.report({ messageId: 'commentedTests', node });
    }

    return {
      Program() {
        const comments = sourceCode.getAllComments();

        comments.forEach(checkNode);
      },
    };
  },
});
