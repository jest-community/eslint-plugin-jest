import { parse as parsePath } from 'path';
import {
  AST_NODE_TYPES,
  ESLintUtils,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';
import { version } from '../../../package.json';
import {
  type AccessorNode,
  getAccessorValue,
  isSupportedAccessor,
} from './accessors';
import { followTypeAssertionChain } from './followTypeAssertionChain';
import {
  type KnownMemberExpressionProperty,
  type ParsedExpectFnCall,
  isTypeOfJestFnCall,
} from './parseJestFnCall';

const REPO_URL = 'https://github.com/jest-community/eslint-plugin-jest';

export const createRule = ESLintUtils.RuleCreator<{
  requiresTypeChecking?: boolean;
}>(name => {
  const ruleName = parsePath(name).name;

  return `${REPO_URL}/blob/v${version}/docs/rules/${ruleName}.md`;
});

/**
 * Represents a `MemberExpression` with a "known" `property`.
 */
export interface KnownMemberExpression<Name extends string = string>
  extends TSESTree.MemberExpressionComputedName {
  property: AccessorNode<Name>;
}

/**
 * Represents a `CallExpression` with a "known" `property` accessor.
 *
 * i.e `KnownCallExpression<'includes'>` represents `.includes()`.
 */
export interface KnownCallExpression<Name extends string = string>
  extends TSESTree.CallExpression {
  callee: CalledKnownMemberExpression<Name>;
}

/**
 * Represents a `MemberExpression` with a "known" `property`, that is called.
 *
 * This is `KnownCallExpression` from the perspective of the `MemberExpression` node.
 */
interface CalledKnownMemberExpression<
  Name extends string = string,
> extends KnownMemberExpression<Name> {
  parent: KnownCallExpression<Name>;
}

/**
 * Represents a `CallExpression` with a single argument.
 */
export interface CallExpressionWithSingleArgument<
  Argument extends TSESTree.CallExpression['arguments'][number] =
    TSESTree.CallExpression['arguments'][number],
>
  extends TSESTree.CallExpression {
  arguments: [Argument];
}

/**
 * Guards that the given `call` has only one `argument`.
 *
 * @param {CallExpression} call
 *
 * @return {call is CallExpressionWithSingleArgument}
 */
export const hasOnlyOneArgument = (
  call: TSESTree.CallExpression,
): call is CallExpressionWithSingleArgument => call.arguments.length === 1;

export enum DescribeAlias {
  describe = 'describe',
  fdescribe = 'fdescribe',
  xdescribe = 'xdescribe',
}

export enum TestCaseName {
  fit = 'fit',
  it = 'it',
  test = 'test',
  xit = 'xit',
  xtest = 'xtest',
}

export enum HookName {
  beforeAll = 'beforeAll',
  beforeEach = 'beforeEach',
  afterAll = 'afterAll',
  afterEach = 'afterEach',
}

export enum ModifierName {
  not = 'not',
  rejects = 'rejects',
  resolves = 'resolves',
}

export enum EqualityMatcher {
  toBe = 'toBe',
  toEqual = 'toEqual',
  toStrictEqual = 'toStrictEqual',
}

const joinNames = (a: string | null, b: string | null): string | null =>
  a && b ? `${a}.${b}` : null;

export function getNodeName(node: TSESTree.Node): string | null {
  if (isSupportedAccessor(node)) {
    return getAccessorValue(node);
  }

  switch (node.type) {
    case AST_NODE_TYPES.TaggedTemplateExpression:
      return getNodeName(node.tag);
    case AST_NODE_TYPES.MemberExpression:
      return joinNames(getNodeName(node.object), getNodeName(node.property));
    case AST_NODE_TYPES.NewExpression:
    case AST_NODE_TYPES.CallExpression:
      return getNodeName(node.callee);
  }

  return null;
}

export type FunctionExpression =
  TSESTree.ArrowFunctionExpression | TSESTree.FunctionExpression;

export const isFunction = (node: TSESTree.Node): node is FunctionExpression =>
  node.type === AST_NODE_TYPES.FunctionExpression ||
  node.type === AST_NODE_TYPES.ArrowFunctionExpression;

export const getTestCallExpressionsFromDeclaredVariables = (
  declaredVariables: readonly TSESLint.Scope.Variable[],
  context: TSESLint.RuleContext<string, unknown[]>,
): TSESTree.CallExpression[] => {
  return declaredVariables.flatMap(({ references }) =>
    references
      .map(({ identifier }) => identifier.parent)
      .filter(
        (node): node is TSESTree.CallExpression =>
          node.type === AST_NODE_TYPES.CallExpression &&
          isTypeOfJestFnCall(node, context, ['test']),
      ),
  );
};

/**
 * Replaces an accessor node with the given `text`, surrounding it in quotes if required.
 *
 * This ensures that fixes produce valid code when replacing both dot-based and
 * bracket-based property accessors.
 */
export const replaceAccessorFixer = (
  fixer: TSESLint.RuleFixer,
  node: AccessorNode,
  text: string,
) => {
  return fixer.replaceText(
    node,
    node.type === AST_NODE_TYPES.Identifier ? text : `'${text}'`,
  );
};

/**
 * Gets the source of the given `node` for use as an argument, wrapping it in
 * parentheses if it would otherwise be parsed as multiple arguments.
 */
export const getArgumentText = (
  context: TSESLint.RuleContext<string, unknown[]>,
  node: TSESTree.Node,
): string => {
  const text = context.sourceCode.getText(node);

  return node.type === AST_NODE_TYPES.SequenceExpression ? `(${text})` : text;
};

/**
 * Replaces the given `node` with the source of the `replacement` node, wrapping
 * it in parentheses if it would otherwise be parsed as multiple arguments.
 */
export const replaceWithNodeFixer = (
  fixer: TSESLint.RuleFixer,
  context: TSESLint.RuleContext<string, unknown[]>,
  node: TSESTree.Node,
  replacement: TSESTree.Node,
): TSESLint.RuleFix =>
  fixer.replaceText(node, getArgumentText(context, replacement));

/**
 * Gets the token that starts the access of the given `property`, being either
 * a `.`, `?.`, or `[`.
 */
const getAccessToken = (
  context: TSESLint.RuleContext<string, unknown[]>,
  property: KnownMemberExpressionProperty,
): TSESTree.Token =>
  // the object could be wrapped in parentheses, which are not part of its range
  context.sourceCode.getTokenAfter(
    property.parent.object,
    token => token.value !== ')',
  )!;

/**
 * Removes the access of the given `property` from its object, regardless of if
 * it is dot-based, bracket-based, or optional.
 */
export const removeAccessorFixer = (
  fixer: TSESLint.RuleFixer,
  context: TSESLint.RuleContext<string, unknown[]>,
  property: KnownMemberExpressionProperty,
): TSESLint.RuleFix =>
  fixer.removeRange([
    getAccessToken(context, property).range[0],
    property.parent.range[1],
  ]);

/**
 * Adds or removes the `not` modifier so that the given `expect` call is negated
 * only if `negated` is `true`, without changing the rest of the chain.
 */
export const updateNotModifierFixer = (
  fixer: TSESLint.RuleFixer,
  context: TSESLint.RuleContext<string, unknown[]>,
  expectFnCall: ParsedExpectFnCall,
  negated: boolean,
): TSESLint.RuleFix[] => {
  const notModifier = expectFnCall.modifiers.find(
    nod => getAccessorValue(nod) === 'not',
  );

  if (negated === Boolean(notModifier)) {
    return [];
  }

  if (notModifier) {
    return [removeAccessorFixer(fixer, context, notModifier)];
  }

  return [
    fixer.insertTextBefore(
      getAccessToken(context, expectFnCall.matcher),
      '.not',
    ),
  ];
};

/**
 * Removes "extra" arguments from the given function call, starting with the
 * argument at the `from` index.
 *
 * This ensures that fixes produce valid code when arguments are wrapped in
 * parentheses, and that a trailing comma is not left behind since those are
 * a syntax error in calls before ES2017.
 */
export const removeExtraArgumentsFixer = (
  fixer: TSESLint.RuleFixer,
  context: TSESLint.RuleContext<string, unknown[]>,
  func: TSESTree.CallExpression,
  from: number,
): TSESLint.RuleFix => {
  const separator = context.sourceCode.getTokenAfter(
    from === 0 ? (func.typeArguments ?? func.callee) : func.arguments[from - 1],
    token => token.value === '(' || token.value === ',',
  )!;

  return fixer.replaceTextRange(
    [separator.range[0], func.range[1]],
    from === 0 ? '()' : ')',
  );
};

export const findTopMostCallExpression = (
  node: TSESTree.CallExpression,
): TSESTree.CallExpression => {
  let topMostCallExpression = node;
  let { parent } = node;

  while (parent) {
    if (parent.type === AST_NODE_TYPES.CallExpression) {
      topMostCallExpression = parent;

      parent = parent.parent;

      continue;
    }

    if (parent.type !== AST_NODE_TYPES.MemberExpression) {
      break;
    }

    parent = parent.parent;
  }

  return topMostCallExpression;
};

export const isBooleanLiteral = (
  node: TSESTree.Node,
): node is TSESTree.BooleanLiteral =>
  node.type === AST_NODE_TYPES.Literal && typeof node.value === 'boolean';

export const getFirstMatcherArg = (
  expectFnCall: ParsedExpectFnCall,
): TSESTree.SpreadElement | TSESTree.Expression => {
  const [firstArg] = expectFnCall.args;

  if (firstArg.type === AST_NODE_TYPES.SpreadElement) {
    return firstArg;
  }

  return followTypeAssertionChain(firstArg);
};

export const findModuleName = (
  node: TSESTree.Literal | TSESTree.Node,
): TSESTree.StringLiteral | null => {
  if (node.type === AST_NODE_TYPES.Literal && typeof node.value === 'string') {
    return node;
  }

  return null;
};

const isMutable = (
  context: TSESLint.RuleContext<string, unknown[]>,
  identifier: TSESTree.Identifier,
): boolean => {
  const scope = context.sourceCode.getScope(identifier);

  return scope.through.some(v =>
    v.resolved?.defs.some(
      n => n.type === 'Variable' && n.parent.kind !== 'const',
    ),
  );
};

const isASTNode = (value: unknown): value is TSESTree.Node =>
  typeof value === 'object' && value !== null && 'type' in value;

/**
 * Checks if the given `node` uses the `this` of the function that it is in,
 * ignoring any nested functions and classes that have their own `this`.
 */
const usesOuterThis = (
  context: TSESLint.RuleContext<string, unknown[]>,
  node: TSESTree.Node,
): boolean => {
  switch (node.type) {
    case AST_NODE_TYPES.ThisExpression:
      return true;
    case AST_NODE_TYPES.FunctionDeclaration:
    case AST_NODE_TYPES.FunctionExpression:
    case AST_NODE_TYPES.StaticBlock:
      return false;
    case AST_NODE_TYPES.PropertyDefinition:
      // only the key is evaluated with the outer `this`
      return usesOuterThis(context, node.key);
  }

  const keys = context.sourceCode.visitorKeys[node.type]!;

  return keys
    .flatMap(key => node[key as keyof TSESTree.Node] as unknown)
    .some(child => isASTNode(child) && usesOuterThis(context, child));
};

/**
 * Checks if the given `node`, returned by the given function, uses `this` or
 * `arguments` of that function, which are only known when it is called.
 *
 * Arrow functions don't have their own `this` or `arguments`, so they are
 * never considered to be using them.
 */
export const usesOwnThisOrArguments = (
  context: TSESLint.RuleContext<string, unknown[]>,
  fn: FunctionExpression,
  node: TSESTree.Node,
): boolean => {
  if (fn.type !== AST_NODE_TYPES.FunctionExpression) {
    return false;
  }

  const argumentsVariable = context.sourceCode.scopeManager
    ?.acquire(fn, true)
    ?.set.get('arguments');

  return !!argumentsVariable?.references.length || usesOuterThis(context, node);
};

export const usesMutableIdentifier = (
  context: TSESLint.RuleContext<string, unknown[]>,
  node: TSESTree.Node,
): boolean => {
  switch (node.type) {
    case AST_NODE_TYPES.Identifier:
      return isMutable(context, node);
    case AST_NODE_TYPES.ObjectExpression:
      return node.properties.some(prop => usesMutableIdentifier(context, prop));
    case AST_NODE_TYPES.Property:
      if (node.computed && usesMutableIdentifier(context, node.key)) {
        return true;
      }

      return usesMutableIdentifier(context, node.value);
    case AST_NODE_TYPES.ArrayExpression:
      return node.elements.some(el => el && usesMutableIdentifier(context, el));
    case AST_NODE_TYPES.ChainExpression:
      return usesMutableIdentifier(context, node.expression);
    case AST_NODE_TYPES.SpreadElement:
    case AST_NODE_TYPES.UnaryExpression:
      return usesMutableIdentifier(context, node.argument);
    case AST_NODE_TYPES.LogicalExpression:
    case AST_NODE_TYPES.BinaryExpression:
      return (
        usesMutableIdentifier(context, node.left) ||
        usesMutableIdentifier(context, node.right)
      );
    case AST_NODE_TYPES.MemberExpression:
      if (node.computed && usesMutableIdentifier(context, node.property)) {
        return true;
      }

      return (
        node.object.type === AST_NODE_TYPES.CallExpression &&
        usesMutableIdentifier(context, node.object)
      );
    case AST_NODE_TYPES.ConditionalExpression:
      return (
        usesMutableIdentifier(context, node.test) ||
        usesMutableIdentifier(context, node.alternate) ||
        usesMutableIdentifier(context, node.consequent)
      );
    case AST_NODE_TYPES.NewExpression:
    case AST_NODE_TYPES.CallExpression:
      return (
        usesMutableIdentifier(context, node.callee) ||
        node.arguments.some(arg => usesMutableIdentifier(context, arg))
      );
  }

  // currently we assume a mutable identifier is not being used
  // unless we can find one specifically, which is technically
  // not safe but so far it has not seemed to cause issues.
  //
  // if it proves to be too troublesome, we should consider
  // inverting this so we only report when we're completely
  // sure it is safe
  return false;
};
