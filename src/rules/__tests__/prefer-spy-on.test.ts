import rule from '../prefer-spy-on';
import { FlatCompatRuleTester as RuleTester, espreeParser } from './test-utils';

const ruleTester = new RuleTester({
  parser: espreeParser,
  parserOptions: {
    ecmaVersion: 2015,
  },
});

ruleTester.run('prefer-spy-on', rule, {
  valid: [
    'Date.now = () => 10',
    'window.fetch = jest.fn',
    'Date.now = fn()',
    'obj.mock = jest.something()',
    'const mock = jest.fn()',
    'mock = jest.fn()',
    'const mockObj = { mock: jest.fn() }',
    'mockObj = { mock: jest.fn() }',
    'window[`${name}`] = jest[`fn${expression}`]()',
    {
      code: 'class A extends B { mock() { super.fetch = jest.fn(); } }',
      parserOptions: { ecmaVersion: 2015 },
    },
    {
      code: 'class A { #b; c() { this.#b = jest.fn(); } }',
      parserOptions: { ecmaVersion: 2022 },
    },
  ],
  invalid: [
    {
      code: '(obj.a) = jest.fn();',
      output: "jest.spyOn(obj, 'a').mockImplementation();",
      errors: [{ messageId: 'useJestSpyOn', column: 1, line: 1 }],
    },
    {
      code: '(a, b)[c, d] = jest.fn((e, f));',
      output: 'jest.spyOn((a, b), (c, d)).mockImplementation((e, f));',
      errors: [{ messageId: 'useJestSpyOn', column: 1, line: 1 }],
    },
    {
      code: 'obj.a = (jest.fn());',
      output: null,
      errors: [{ messageId: 'useJestSpyOn', column: 1, line: 1 }],
    },
    {
      code: 'obj.a = (jest.fn()).mockReturnValue(1);',
      output: null,
      errors: [{ messageId: 'useJestSpyOn', column: 1, line: 1 }],
    },
    {
      code: 'obj.a = (jest.fn().mockReturnValue(1));',
      output: null,
      errors: [{ messageId: 'useJestSpyOn', column: 1, line: 1 }],
    },
    {
      code: 'obj.a = (jest.fn)();',
      output: "jest.spyOn(obj, 'a').mockImplementation();",
      errors: [{ messageId: 'useJestSpyOn', column: 1, line: 1 }],
    },
    {
      code: '(obj.a = jest.fn());',
      output: "(jest.spyOn(obj, 'a').mockImplementation());",
      errors: [{ messageId: 'useJestSpyOn', column: 2, line: 1 }],
    },
    {
      code: 'obj.a = jest.fn(); const test = 10;',
      output: "jest.spyOn(obj, 'a').mockImplementation(); const test = 10;",
      errors: [
        {
          messageId: 'useJestSpyOn',
          line: 1,
          column: 1,
          endLine: 1,
          endColumn: 18,
        },
      ],
    },
    {
      code: "Date['now'] = jest['fn']()",
      output: "jest.spyOn(Date, 'now').mockImplementation()",
      errors: [
        {
          messageId: 'useJestSpyOn',
          line: 1,
          column: 1,
          endLine: 1,
          endColumn: 27,
        },
      ],
    },
    {
      code: 'window[`${name}`] = jest[`fn`]()',
      output: 'jest.spyOn(window, `${name}`).mockImplementation()',
      errors: [
        {
          messageId: 'useJestSpyOn',
          line: 1,
          column: 1,
          endLine: 1,
          endColumn: 33,
        },
      ],
    },
    {
      code: "obj['prop' + 1] = jest['fn']()",
      output: "jest.spyOn(obj, 'prop' + 1).mockImplementation()",
      errors: [
        {
          messageId: 'useJestSpyOn',
          line: 1,
          column: 1,
          endLine: 1,
          endColumn: 31,
        },
      ],
    },
    {
      code: 'obj.one.two = jest.fn(); const test = 10;',
      output:
        "jest.spyOn(obj.one, 'two').mockImplementation(); const test = 10;",
      errors: [
        {
          messageId: 'useJestSpyOn',
          line: 1,
          column: 1,
          endLine: 1,
          endColumn: 24,
        },
      ],
    },
    {
      code: 'obj.a = jest.fn(() => 10,)',
      output: "jest.spyOn(obj, 'a').mockImplementation(() => 10)",
      parserOptions: { ecmaVersion: 2017 },
      errors: [
        {
          messageId: 'useJestSpyOn',
          line: 1,
          column: 1,
          endLine: 1,
          endColumn: 27,
        },
      ],
    },
    {
      code: "obj.a.b = jest.fn(() => ({})).mockReturnValue('default').mockReturnValueOnce('first call'); test();",
      output:
        "jest.spyOn(obj.a, 'b').mockImplementation(() => ({})).mockReturnValue('default').mockReturnValueOnce('first call'); test();",
      errors: [
        {
          messageId: 'useJestSpyOn',
          line: 1,
          column: 1,
          endLine: 1,
          endColumn: 91,
        },
      ],
    },
    {
      code: 'window.fetch = jest.fn(() => ({})).one.two().three().four',
      output:
        "jest.spyOn(window, 'fetch').mockImplementation(() => ({})).one.two().three().four",
      errors: [
        {
          messageId: 'useJestSpyOn',
          line: 1,
          column: 1,
          endLine: 1,
          endColumn: 58,
        },
      ],
    },
    {
      // https://github.com/jest-community/eslint-plugin-jest/issues/1304
      code: 'foo[bar] = jest.fn().mockReturnValue(undefined)',
      output:
        'jest.spyOn(foo, bar).mockImplementation().mockReturnValue(undefined)',
      errors: [
        {
          messageId: 'useJestSpyOn',
          line: 1,
          column: 1,
          endLine: 1,
          endColumn: 48,
        },
      ],
    },
    {
      // https://github.com/jest-community/eslint-plugin-jest/issues/1307
      code: `
        foo.bar = jest.fn().mockImplementation(baz => baz)
        foo.bar = jest.fn(a => b).mockImplementation(baz => baz)
      `,
      output: `
        jest.spyOn(foo, 'bar').mockImplementation(baz => baz)
        jest.spyOn(foo, 'bar').mockImplementation(baz => baz)
      `,
      errors: [
        {
          messageId: 'useJestSpyOn',
          line: 2,
          column: 9,
          endLine: 2,
          endColumn: 59,
        },
        {
          messageId: 'useJestSpyOn',
          line: 3,
          column: 9,
          endLine: 3,
          endColumn: 65,
        },
      ],
    },
    {
      code: 'window.matchMedia ??= jest.fn()',
      output: null,
      parserOptions: { ecmaVersion: 2021 },
      errors: [{ messageId: 'noConditionalMock', column: 1, line: 1 }],
    },
    {
      code: 'window.matchMedia ||= jest.fn().mockReturnValue({})',
      output: null,
      parserOptions: { ecmaVersion: 2021 },
      errors: [{ messageId: 'noConditionalMock', column: 1, line: 1 }],
    },
    {
      code: 'window.matchMedia &&= jest.fn()',
      output: null,
      parserOptions: { ecmaVersion: 2021 },
      errors: [{ messageId: 'noConditionalMock', column: 1, line: 1 }],
    },
    {
      code: '(window as any).fetch = jest.fn()',
      output: "jest.spyOn(window as any, 'fetch').mockImplementation()",
      parser: require.resolve('@typescript-eslint/parser'),
      errors: [
        {
          messageId: 'useJestSpyOn',
          line: 1,
          column: 1,
          endLine: 1,
          endColumn: 34,
        },
      ],
    },
  ],
});
