import { AST_NODE_TYPES, type TSESTree } from '@typescript-eslint/utils';
import {
  type JestFnType,
  createRule,
  hasOnlyOneArgument,
  isIdentifier,
  isStringNode,
  parseJestFnCall,
} from './utils';

const isJestGlobalsRequire = (node: TSESTree.Expression | null): boolean =>
  node?.type === AST_NODE_TYPES.CallExpression &&
  isIdentifier(node.callee, 'require') &&
  hasOnlyOneArgument(node) &&
  isStringNode(node.arguments[0], '@jest/globals');

/**
 * Finds the last name in the first existing import (or destructured `require`)
 * of `@jest/globals` that further names can be added to.
 *
 * Unlike imports, a `require` is not hoisted so it can only be added to if it
 * comes before the `firstUsage` of the names being added.
 */
const findLastImportedName = (
  program: TSESTree.Program,
  firstUsage: TSESTree.Node,
): TSESTree.ImportSpecifier | TSESTree.Property | null => {
  for (const node of program.body) {
    if (
      node.type === AST_NODE_TYPES.ImportDeclaration &&
      node.source.value === '@jest/globals' &&
      node.importKind !== 'type'
    ) {
      const lastSpecifier = node.specifiers[node.specifiers.length - 1];

      if (lastSpecifier?.type === AST_NODE_TYPES.ImportSpecifier) {
        return lastSpecifier;
      }
    }

    if (
      node.type === AST_NODE_TYPES.VariableDeclaration &&
      node.range[1] <= firstUsage.range[0]
    ) {
      for (const { id, init } of node.declarations) {
        if (
          id.type !== AST_NODE_TYPES.ObjectPattern ||
          !isJestGlobalsRequire(init)
        ) {
          continue;
        }

        const lastProperty = id.properties[id.properties.length - 1];

        // nothing can come after a rest element
        if (lastProperty?.type === AST_NODE_TYPES.Property) {
          return lastProperty;
        }
      }
    }
  }

  return null;
};

const allJestFnTypes: JestFnType[] = [
  'hook',
  'describe',
  'test',
  'expect',
  'jest',
  'unknown',
];

export default createRule({
  name: __filename,
  meta: {
    docs: {
      description: 'Prefer importing Jest globals',
    },
    messages: {
      preferImportingJestGlobal: `Import the following Jest functions from '@jest/globals': {{ jestFunctions }}`,
    },
    fixable: 'code',
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: {
          types: {
            type: 'array',
            items: {
              type: 'string',
              enum: allJestFnTypes,
            },
          },
        },
        additionalProperties: false,
      },
    ],
  },
  defaultOptions: [{ types: allJestFnTypes }],
  create(context) {
    const { types = allJestFnTypes } = context.options[0] || {};
    const functionsToImport = new Set<string>();
    let reportingNode: TSESTree.Node;

    return {
      CallExpression(node: TSESTree.CallExpression) {
        const jestFnCall = parseJestFnCall(node, context);

        if (!jestFnCall) {
          return;
        }

        if (
          jestFnCall.head.type !== 'import' &&
          types.includes(jestFnCall.type)
        ) {
          functionsToImport.add(jestFnCall.name);
          reportingNode ||= jestFnCall.head.node;
        }
      },
      'Program:exit'() {
        // this means we found at least one function to import
        if (!reportingNode) {
          return;
        }

        const isModule =
          context.parserOptions?.sourceType === 'module' ||
          context.languageOptions.sourceType === 'module';

        context.report({
          node: reportingNode,
          messageId: 'preferImportingJestGlobal',
          data: { jestFunctions: Array.from(functionsToImport).join(', ') },
          fix(fixer) {
            const { ast } = context.sourceCode;
            const names = Array.from(functionsToImport).join(', ');
            const lastImportedName = findLastImportedName(ast, reportingNode);

            if (lastImportedName) {
              return fixer.insertTextAfter(lastImportedName, `, ${names}`);
            }

            const importStatement = isModule
              ? `import { ${names} } from '@jest/globals';`
              : `const { ${names} } = require('@jest/globals');`;
            const [firstNode] = ast.body;

            // directives must come before any other statements
            if (
              firstNode.type === AST_NODE_TYPES.ExpressionStatement &&
              isStringNode(firstNode.expression, 'use strict')
            ) {
              return fixer.insertTextAfter(firstNode, `\n${importStatement}`);
            }

            return fixer.insertTextBefore(firstNode, `${importStatement}\n`);
          },
        });
      },
    };
  },
});
