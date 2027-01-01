import {
  AST_NODE_TYPES,
  type TSESLint,
  type TSESTree,
} from '@typescript-eslint/utils';
import { type AccessorNode, getAccessorValue } from './accessors';
import type {
  KnownMemberExpressionProperty,
  ParsedExpectFnCall,
} from './parseJestFnCall';

/**
 * Replaces an accessor node with the given `text`, surrounding it in quotes if required.
 *
 * Only the name is replaced, leaving the `.`, `?.`, or brackets as they are.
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
    // brackets always need a string, even if they currently hold an identifier
    node.parent.type === AST_NODE_TYPES.MemberExpression && node.parent.computed
      ? `'${text}'`
      : text,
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
 * Replaces the given `argument` with the source of the `replacement` node,
 * wrapping it in parentheses if it would otherwise be parsed as multiple arguments.
 */
export const replaceArgumentFixer = (
  fixer: TSESLint.RuleFixer,
  context: TSESLint.RuleContext<string, unknown[]>,
  argument: TSESTree.Node,
  replacement: TSESTree.Node,
): TSESLint.RuleFix =>
  fixer.replaceText(argument, getArgumentText(context, replacement));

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
