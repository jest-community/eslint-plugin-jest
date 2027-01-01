import rule from '../prefer-to-have-length';
import { FlatCompatRuleTester as RuleTester, espreeParser } from './test-utils';

const ruleTester = new RuleTester({
  parser: espreeParser,
  parserOptions: {
    ecmaVersion: 2020,
  },
});

ruleTester.run('prefer-to-have-length', rule, {
  valid: [
    'expect(files[length]).toBe(1);',
    'expect.hasAssertions',
    'expect.hasAssertions()',
    'expect().toBe(true)',
    'expect(files).toHaveLength(1);',
    "expect(files.name).toBe('file');",
    "expect(files[`name`]).toBe('file');",
    'expect(users[0]?.permissions?.length).toBe(1);',
    'expect(result).toBe(true);',
    `expect(user.getUserName(5)).resolves.toEqual('Paul')`,
    `expect(user.getUserName(5)).rejects.toEqual('Paul')`,
    'expect(a);',
    'class A extends B { check() { expect(super.length).toBe(1); } }',
    'expect(files.length).toBe();',
    'expect(files.length).toBe(undefined);',
    'expect(files.length).toBe(null);',
    "expect(track.length).toBe('3:45');",
    'expect(track.length).toBe(`3:45`);',
    "const expected = '3:45'; expect(track.length).toBe(expected);",
  ],

  invalid: [
    {
      code: 'expect(files.length).toEqual(expect.any(Number));',
      output: 'expect(files).toHaveLength(expect.any(Number));',
      errors: [{ messageId: 'useToHaveLength', column: 22, line: 1 }],
    },
    {
      code: 'expect(files.length).not.toBe(-1);',
      output: 'expect(files).not.toHaveLength(-1);',
      errors: [{ messageId: 'useToHaveLength', column: 26, line: 1 }],
    },
    {
      code: 'expect(files.length).toBe(0);',
      output: 'expect(files).toHaveLength(0);',
      errors: [{ messageId: 'useToHaveLength', column: 22, line: 1 }],
    },
    {
      code: 'expect(files.length).toBe(expected);',
      output: 'expect(files).toHaveLength(expected);',
      errors: [{ messageId: 'useToHaveLength', column: 22, line: 1 }],
    },
    {
      code: 'expect(files.length).toBe(getExpected());',
      output: 'expect(files).toHaveLength(getExpected());',
      errors: [{ messageId: 'useToHaveLength', column: 22, line: 1 }],
    },
    {
      code: 'expect(files.length).toBe(...expected);',
      output: 'expect(files).toHaveLength(...expected);',
      errors: [{ messageId: 'useToHaveLength', column: 22, line: 1 }],
    },
    {
      code: 'expect(files[/* comment */ "length"]).toBe(1);',
      output: 'expect(files).toHaveLength(1);',
      errors: [{ messageId: 'useToHaveLength' }],
    },
    {
      code: '(expect(files.length)).toBe(1);',
      output: '(expect(files)).toHaveLength(1);',
      errors: [{ messageId: 'useToHaveLength', column: 24, line: 1 }],
    },
    {
      code: '(expect(files.length).not).toBe(1);',
      output: '(expect(files).not).toHaveLength(1);',
      errors: [{ messageId: 'useToHaveLength', column: 28, line: 1 }],
    },
    {
      code: 'expect(files[ "length" ]).toBe(1);',
      output: 'expect(files).toHaveLength(1);',
      errors: [{ messageId: 'useToHaveLength' }],
    },
    {
      code: 'expect((a || b). length).toEqual(2);',
      output: 'expect(a || b).toHaveLength(2);',
      errors: [{ messageId: 'useToHaveLength' }],
    },
    {
      code: "expect(files[('length')]).toBe(1);",
      output: 'expect(files).toHaveLength(1);',
      errors: [{ messageId: 'useToHaveLength' }],
    },
    {
      code: 'expect(files["length"]).toBe(1);',
      output: 'expect(files).toHaveLength(1);',
      errors: [{ messageId: 'useToHaveLength', column: 25, line: 1 }],
    },
    {
      code: 'expect(files["length"]).toBe(1,);',
      output: 'expect(files).toHaveLength(1,);',
      parserOptions: { ecmaVersion: 2017 },
      errors: [{ messageId: 'useToHaveLength', column: 25, line: 1 }],
    },
    {
      code: 'expect(files["length"])["not"].toBe(1);',
      output: 'expect(files)["not"].toHaveLength(1);',
      errors: [{ messageId: 'useToHaveLength', column: 32, line: 1 }],
    },
    {
      code: 'expect(files["length"])["toBe"](1);',
      output: `expect(files)['toHaveLength'](1);`,
      errors: [{ messageId: 'useToHaveLength', column: 25, line: 1 }],
    },
    {
      code: 'expect(files["length"]).not["toBe"](1);',
      output: `expect(files).not['toHaveLength'](1);`,
      errors: [{ messageId: 'useToHaveLength', column: 29, line: 1 }],
    },
    {
      code: 'expect(files["length"])["not"]["toBe"](1);',
      output: `expect(files)["not"]['toHaveLength'](1);`,
      errors: [{ messageId: 'useToHaveLength', column: 32, line: 1 }],
    },
    {
      code: 'expect(files.length).toBe(1);',
      output: 'expect(files).toHaveLength(1);',
      errors: [{ messageId: 'useToHaveLength', column: 22, line: 1 }],
    },
    {
      code: 'expect(files.length).toEqual(1);',
      output: 'expect(files).toHaveLength(1);',
      errors: [{ messageId: 'useToHaveLength', column: 22, line: 1 }],
    },
    {
      code: 'expect(files.length).toStrictEqual(1);',
      output: 'expect(files).toHaveLength(1);',
      errors: [{ messageId: 'useToHaveLength', column: 22, line: 1 }],
    },
    {
      code: 'expect(files.length).not.toStrictEqual(1);',
      output: 'expect(files).not.toHaveLength(1);',
      errors: [{ messageId: 'useToHaveLength', column: 26, line: 1 }],
    },
  ],
});

new RuleTester({
  parser: require.resolve('@typescript-eslint/parser'),
}).run('prefer-to-have-length: typescript edition', rule, {
  valid: [
    "expect(track.length).toBe('3:45' as string);",
    'expect(files.length).toBe(undefined!);',
  ],
  invalid: [
    {
      code: 'expect(files.length).toBe(1 as number);',
      output: 'expect(files).toHaveLength(1 as number);',
      errors: [{ messageId: 'useToHaveLength', column: 22, line: 1 }],
    },
  ],
});
