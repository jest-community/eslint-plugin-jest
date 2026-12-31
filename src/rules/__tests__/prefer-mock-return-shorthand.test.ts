import dedent from 'dedent';
import rule from '../prefer-mock-return-shorthand';
import { FlatCompatRuleTester as RuleTester, espreeParser } from './test-utils';

const ruleTester = new RuleTester({
  parser: espreeParser,
  parserOptions: {
    ecmaVersion: 2020,
  },
});

ruleTester.run('prefer-mock-return-shorthand', rule, {
  valid: [
    'describe()',
    'it()',
    'describe.skip()',
    'jest.fn().mockImplementation(function () { return this; })',
    'jest.fn().mockImplementationOnce(function () { return this.value; })',
    'jest.fn().mockImplementation(function () { return arguments; })',
    'jest.fn().mockImplementation(function () { return { value: this.value }; })',
    'jest.fn().mockImplementation(function () { return () => this.value; })',
    'jest.fn().mockImplementation(function () { return () => arguments[0]; })',
    'jest.fn().mockImplementation(function named() { return arguments[0]; })',
    {
      code: 'jest.fn().mockImplementation(function () { return class { [this.key] = 1; }; })',
      parserOptions: { ecmaVersion: 2022 },
    },
    'jest.fn().mockImplementation(function* () { return 1; })',
    'jest.fn().mockImplementation(function* () { return this.value; })',
    'it.skip()',
    'test()',
    'test.skip()',
    'var appliedOnly = describe.only; appliedOnly.apply(describe)',
    'var calledOnly = it.only; calledOnly.call(it)',
    'it.each()()',
    'it.each`table`()',
    'test.each()()',
    'test.each`table`()',
    'test.concurrent()',
    'jest.fn().mockReturnValue(42)',
    'jest.fn(() => Promise.resolve(42))',
    'jest.fn(() => 42)',
    'jest.fn(() => ({}))',
    'aVariable.mockImplementation',
    'aVariable.mockImplementation()',
    'jest.fn().mockImplementation(async () => 1);',
    'jest.fn().mockImplementation(async function () {});',
    dedent`
      jest.fn().mockImplementation(async function () {
        return 42;
      });
    `,
    dedent`
      aVariable.mockImplementation(() => {
        if (true) {
          return 1;
        }

        return 2;
      });
    `,
    'aVariable.mockImplementation(() => value++)',
    'aVariable.mockImplementationOnce(() => --value)',
    dedent`
      const aValue = 0;
      aVariable.mockImplementation(() => {
        return aValue++;
      });
    `,
    dedent`
      aVariable.mockImplementation(() => {
        aValue += 1;

        return aValue;
      });
    `,
    dedent`
      aVariable.mockImplementation(() => {
        aValue++;

        return aValue;
      });
    `,
    'aVariable.mockReturnValue()',
    'aVariable.mockReturnValue(1)',
    'aVariable.mockReturnValue("hello world")',
    "jest.spyOn(Thingy, 'method').mockImplementation(param => param * 2);",
    "jest.spyOn(Thingy, 'method').mockImplementation(param => true ? param : 0);",
    dedent`
      aVariable.mockImplementation(() => {
        const value = new Date();

        return Promise.resolve(value);
      });
    `,
    dedent`
      aVariable.mockImplementation(() => {
        throw new Error('oh noes!');
      });
    `,
    'aVariable.mockImplementation(() => { /* do something */ });',
    dedent`
      aVariable.mockImplementation(() => {
        const x = 1;

        console.log(x + 2);
      });
    `,
    'aVariable.mockReturnValue(Promise.all([1, 2, 3]));',
    dedent`
      let currentX = 0;
      jest.spyOn(X, getCount).mockImplementation(() => currentX);

      // stuff happens

      currentX++;

      // more stuff happens
    `,
    dedent`
      let currentX = 0;
      jest.spyOn(X, getCount).mockImplementation(() => currentX);
    `,
    dedent`
      let currentX = 0;
      currentX = 0;
      jest.spyOn(X, getCount).mockImplementation(() => currentX);
    `,
    dedent`
      var currentX = 0;
      currentX = 0;
      jest.spyOn(X, getCount).mockImplementation(() => currentX);
    `,
    dedent`
      var currentX = 0;
      var currentX = 0;
      jest.spyOn(X, getCount).mockImplementation(() => currentX);
    `,
    dedent`
      let doSomething = () => {};

      jest.spyOn(X, getCount).mockImplementation(() => doSomething);
    `,
    dedent`
      let currentX = 0;
      jest.spyOn(X, getCount).mockImplementation(() => {
        currentX += 1;

        return currentX;
      });
    `,
    dedent`
      const currentX = 0;
      jest.spyOn(X, getCount).mockImplementation(() => {
        console.log('returning', currentX);

        return currentX;
      });
    `,
    dedent`
      let value = 1;

      jest.fn().mockImplementation(() => ({ value }));
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(() => [value]);
    `,
    dedent`
      var value = 1;

      aVariable.mockImplementation(() => [0, value, 2]);
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(() => value + 1);
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(() => 1 - value);
    `,
    dedent`
      var value = 1;

      aVariable.mockImplementation(() => {
        return { value: value + 1 };
      });
    `,
    dedent`
      var value = 1;

      aVariable.mockImplementation(() => value * value + 1);
      aVariable.mockImplementation(() => 1 + value / 2);
      aVariable.mockImplementation(() => (1 + value) / 2);
      aVariable.mockImplementation(() => {
        return { value: value + 1 };
      });
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(function () {
        return { items: [value] };
      });
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(() => {
        return {
          type: 'object',
          with: { value },
        }
      });
    `,
    dedent`
      let value = 1;

      jest.fn().mockImplementationOnce(() => {
        return [{
          type: 'object',
          with: [1, 2, value],
        }]
      });
    `,
    dedent`
      let value = 1;

      jest.fn().mockImplementationOnce(() => {
        return [
          1,
          {type: 'object', with: [1, 2, 3]},
          {type: 'object', with: [1, 2, value]}
        ];
      });
    `,
    dedent`
      let value = 1;

      jest.fn().mockImplementationOnce(() => {
        return [
          1,
          {type: 'object', with: [1, 3]},
          {type: 'object', with: [1, value]}
        ];
      });
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(() => {
        return {
          type: 'object',
          with: {
            inner: {
              value,
            },
          },
        }
      });
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(() => {
        return {
          type: 'object',
          with: {
            inner: {
              items: [1, 2, value],
            },
          },
        }
      });
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(() => {
        return [{
          type: 'object',
          with: {
            inner: {
              items: [1, 2, value],
            },
          },
        }]
      });
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(() => value & 1);
      aVariable.mockImplementation(() => value | 1);
      aVariable.mockImplementation(() => 1 & value);
      aVariable.mockImplementation(() => 1 | value);
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(() => !value);
      aVariable.mockImplementation(() => ~value);
      aVariable.mockImplementation(() => typeof value);
    `,
    dedent`
      const mx = 1
      let my = 2;

      aVariable.mockImplementation(() => mx & my);
      aVariable.mockImplementation(() => my | mx);
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(() => value || 0);
      aVariable.mockImplementation(() => 1 && value);
      aVariable.mockImplementation(() => 1 ?? value);
      aVariable.mockImplementation(() => 1 ?? (value && 0));
    `,
    dedent`
      const mx = 1
      let my = 2;

      aVariable.mockImplementation(() => mx || my);
      aVariable.mockImplementation(() => my && mx);
      aVariable.mockImplementation(() => my ?? mx);
      aVariable.mockImplementation(() => mx ?? (7 && my));
    `,
    dedent`
      let value = [1];

      aVariable.mockImplementation(() => {
        return [{
          type: 'object',
          with: {
            inner: {
              items: [1, 2, ...value],
            },
          },
        }]
      });
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(() => {
        return [{
          type: 'object',
          with: {
            inner: {
              items: [1, 2, ...[value]],
            },
          },
        }]
      });
    `,
    dedent`
      let obj = {};

      aVariable.mockImplementation(() => {
        return {
          type: 'object',
          ...obj,
        }
      });
    `,
    dedent`
      let value = 1;

      aVariable.mockImplementation(function () {
        function mx() {
          return value;
        }
        return mx();
      });
    `,
    dedent`
      let value = 1;

      jest.fn().mockImplementation(() => new Mx(value));
      jest.fn().mockImplementation(() => new Mx(() => value));
      jest.fn().mockImplementation(() => new Mx(() => { return value }));
    `,
    dedent`
      let value = 1;

      jest.fn().mockImplementation(() => mx(value));
      jest.fn().mockImplementation(() => mx(value));
      jest.fn().mockImplementation(() => mx?.(value));
      jest.fn().mockImplementation(() => mx(value).my());
      jest.fn().mockImplementation(() => mx(value).my);
      jest.fn().mockImplementation(() => mx.my(value));
      jest.fn().mockImplementation(() => mx?.my(value));
      jest.fn().mockImplementation(() => mx?.my?.(value));
      jest.fn().mockImplementation(() => mx.my?.(value));
      jest.fn().mockImplementation(() => mx().my(value));
      jest.fn().mockImplementation(() => mx()?.my(value));
      jest.fn().mockImplementation(() => mx.my(value));
      jest.fn().mockImplementation(() => mx(value).my(value));
      jest.fn().mockImplementation(() => mx?.(value)?.my?.(value));
      jest.fn().mockImplementation(() => new Mx().add(value));
      jest.fn().mockImplementation(() => {
        return mx([{
          type: 'object',
          with: {
            inner: {
              items: [1, 2, value],
            },
          },
        }])
      });
    `,
    dedent`
      let propName = 'world';

      aVariable.mockImplementation(() => mx[propName]());
      aVariable.mockImplementation(() => mx[propName]);
      aVariable.mockImplementation(() => ({ [propName]: 1 }));
    `,
    dedent`
      const x = true;
      let value = 1;

      aVariable.mockImplementation(() => value ? true : false);
      aVariable.mockImplementation(() => x ? value : false);
      aVariable.mockImplementation(() => x ? true : value);
      aVariable.mockImplementation(() => true ? true : value);
      aVariable.mockImplementation(() => true ? true : value ? true : false);
      aVariable.mockImplementation(() => true ? true : true ? value : false);
      aVariable.mockImplementation(() => true ? true : true ? false : value);

      aVariable.mockImplementation(function() {
        if (x) {
          return value;
        } else {
          return 0;
        }
      });
    `,
  ],

  invalid: [
    {
      code: 'jest.fn().mockImplementation(() => (1, 2))',
      output: 'jest.fn().mockReturnValue((1, 2))',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: "jest.fn()['mockImplementation'](() => 1)",
      output: "jest.fn()['mockReturnValue'](1)",
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(function () { return 1; })',
      output: 'jest.fn().mockReturnValue(1)',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(function () { return function () { return this.value; }; })',
      output: 'jest.fn().mockReturnValue(function () { return this.value; })',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(function () { return () => { function get() { return this.value; } return get; }; })',
      output:
        'jest.fn().mockReturnValue(() => { function get() { return this.value; } return get; })',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(function () { return function () { return arguments[0]; }; })',
      output: 'jest.fn().mockReturnValue(function () { return arguments[0]; })',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(function () { return function* () { yield this.value; }; })',
      output: 'jest.fn().mockReturnValue(function* () { yield this.value; })',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(function () { return { get() { return this.value; } }; })',
      output: 'jest.fn().mockReturnValue({ get() { return this.value; } })',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(function () { return class { value = this.other; }; })',
      output: 'jest.fn().mockReturnValue(class { value = this.other; })',
      parserOptions: { ecmaVersion: 2022 },
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(function () { return class { static { this.value = 1; } }; })',
      output: 'jest.fn().mockReturnValue(class { static { this.value = 1; } })',
      parserOptions: { ecmaVersion: 2022 },
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(function () { return result.arguments; })',
      output: 'jest.fn().mockReturnValue(result.arguments)',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(function () { return { arguments: 1 }; })',
      output: 'jest.fn().mockReturnValue({ arguments: 1 })',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(() => this.value)',
      output: 'jest.fn().mockReturnValue(this.value)',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(() => "hello sunshine")',
      output: 'jest.fn().mockReturnValue("hello sunshine")',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    ...['null', '0', 'Promise.resolve(42)', 'Promise.reject(13)', '[]'].flatMap(
      value => [
        {
          code: `jest.fn().mockImplementation(() => ${value})`,
          output: `jest.fn().mockReturnValue(${value})`,
          errors: [
            {
              messageId: 'useMockShorthand' as const,
              data: { replacement: 'mockReturnValue' },
              column: 11,
              line: 1,
            },
          ],
        },
        {
          code: dedent`
            jest.fn().mockImplementation(() => {
              return ${value};
            })
          `,
          output: `jest.fn().mockReturnValue(${value})`,
          errors: [
            {
              messageId: 'useMockShorthand' as const,
              data: { replacement: 'mockReturnValue' },
              column: 11,
              line: 1,
            },
          ],
        },
        {
          code: `aVariable.mockImplementation(() => ${value})`,
          output: `aVariable.mockReturnValue(${value})`,
          errors: [
            {
              messageId: 'useMockShorthand' as const,
              data: { replacement: 'mockReturnValue' },
              column: 11,
              line: 1,
            },
          ],
        },
        {
          code: dedent`
            aVariable.mockImplementation(() => {
              return ${value};
            })
          `,
          output: `aVariable.mockReturnValue(${value})`,
          errors: [
            {
              messageId: 'useMockShorthand' as const,
              data: { replacement: 'mockReturnValue' },
              column: 11,
              line: 1,
            },
          ],
        },
      ],
    ),

    {
      code: 'jest.fn().mockImplementation(() => ({}))',
      output: `jest.fn().mockReturnValue({})`,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(() => x)',
      output: `jest.fn().mockReturnValue(x)`,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(() => true ? x : y)',
      output: `jest.fn().mockReturnValue(true ? x : y)`,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: dedent`
        jest.fn().mockImplementation(function () {
          return "hello world";
        })
      `,
      output: `jest.fn().mockReturnValue("hello world")`,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(() => "hello world")',
      output: `jest.fn().mockReturnValue("hello world")`,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: dedent`
        jest.fn().mockImplementation(() => {
          return "hello world";
        })
      `,
      output: `jest.fn().mockReturnValue("hello world")`,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'aVariable.mockImplementation(() => "hello world")',
      output: 'aVariable.mockReturnValue("hello world")',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: dedent`
        aVariable.mockImplementation(() => {
          return "hello world";
        })
      `,
      output: 'aVariable.mockReturnValue("hello world")',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },

    {
      code: 'jest.fn().mockImplementationOnce(() => "hello world")',
      output: `jest.fn().mockReturnValueOnce("hello world")`,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValueOnce' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'aVariable.mockImplementationOnce(() => "hello world")',
      output: `aVariable.mockReturnValueOnce("hello world")`,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValueOnce' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: dedent`
        aVariable.mockImplementation(() => ({
          target: 'world',
          message: 'hello'
        }))
      `,
      output: dedent`
        aVariable.mockReturnValue({
          target: 'world',
          message: 'hello'
        })
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: dedent`
        aVariable
          .mockImplementation(() => 42)
          .mockImplementation(async () => 42)
          .mockImplementation(() => Promise.resolve(42))
          .mockReturnValue("hello world")
      `,
      output: dedent`
        aVariable
          .mockReturnValue(42)
          .mockImplementation(async () => 42)
          .mockReturnValue(Promise.resolve(42))
          .mockReturnValue("hello world")
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 4,
          line: 2,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 4,
          line: 4,
        },
      ],
    },
    {
      code: dedent`
        aVariable
          .mockImplementationOnce(() => Promise.reject(42))
          .mockImplementation(() => "hello sunshine")
          .mockReturnValueOnce(Promise.reject(42))
      `,
      output: dedent`
        aVariable
          .mockReturnValueOnce(Promise.reject(42))
          .mockReturnValue("hello sunshine")
          .mockReturnValueOnce(Promise.reject(42))
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValueOnce' },
          column: 4,
          line: 2,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 4,
          line: 3,
        },
      ],
    },
    {
      code: 'jest.fn().mockImplementation(() => [], xyz)',
      output: 'jest.fn().mockReturnValue([], xyz)',
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: 'jest.spyOn(fs, "readFile").mockImplementation(() => new Error("oh noes!"))',
      output: `jest.spyOn(fs, "readFile").mockReturnValue(new Error("oh noes!"))`,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 28,
          line: 1,
        },
      ],
    },
    {
      code: dedent`
        aVariable.mockImplementation(() => {
          return Promise.resolve(value)
            .then(value => value + 1);
        });
      `,
      output: dedent`
        aVariable.mockReturnValue(Promise.resolve(value)
            .then(value => value + 1));
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: dedent`
        aVariable.mockImplementation(() => {
          return Promise.all([1, 2, 3]);
        });
      `,
      output: dedent`
        aVariable.mockReturnValue(Promise.all([1, 2, 3]));
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 1,
        },
      ],
    },
    {
      code: dedent`
        const currentX = 0;
        jest.spyOn(X, getCount).mockImplementation(() => currentX);
      `,
      output: dedent`
        const currentX = 0;
        jest.spyOn(X, getCount).mockReturnValue(currentX);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 25,
          line: 2,
        },
      ],
    },
    // currently we assume that exported stuff is immutable, since that
    // is generally considered a bad idea especially when testing
    {
      code: dedent`
        import { currentX } from './elsewhere';
        jest.spyOn(X, getCount).mockImplementation(() => currentX);
      `,
      output: dedent`
        import { currentX } from './elsewhere';
        jest.spyOn(X, getCount).mockReturnValue(currentX);
      `,
      parserOptions: { sourceType: 'module' },
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 25,
          line: 2,
        },
      ],
    },
    {
      code: dedent`
        const currentX = 0;

        describe('some tests', () => {
          it('works', () => {
            jest.spyOn(X, getCount).mockImplementation(() => currentX);
          });
        });
      `,
      output: dedent`
        const currentX = 0;

        describe('some tests', () => {
          it('works', () => {
            jest.spyOn(X, getCount).mockReturnValue(currentX);
          });
        });
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 29,
          line: 5,
        },
      ],
    },
    {
      code: dedent`
        function doSomething() {};

        jest.spyOn(X, getCount).mockImplementation(() => doSomething);
      `,
      output: dedent`
        function doSomething() {};

        jest.spyOn(X, getCount).mockReturnValue(doSomething);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 25,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const doSomething = () => {};

        jest.spyOn(X, getCount).mockImplementation(() => doSomething);
      `,
      output: dedent`
        const doSomething = () => {};

        jest.spyOn(X, getCount).mockReturnValue(doSomething);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 25,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        aVariable.mockImplementation(() => [value]);
      `,
      output: dedent`
        const value = 1;

        aVariable.mockReturnValue([value]);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        aVariable.mockImplementation(() => [0, value, 2]);
      `,
      output: dedent`
        const value = 1;

        aVariable.mockReturnValue([0, value, 2]);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        aVariable.mockImplementation(() => [0,, value, 2]);
      `,
      output: dedent`
        const value = 1;

        aVariable.mockReturnValue([0,, value, 2]);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        jest.fn().mockImplementation(() => ({ value }));
      `,
      output: dedent`
        const value = 1;

        jest.fn().mockReturnValue({ value });
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        aVariable.mockImplementation(() => ({ items: [value] }));
      `,
      output: dedent`
        const value = 1;

        aVariable.mockReturnValue({ items: [value] });
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        aVariable.mockImplementation(() => {
          return {
            type: 'object',
            with: { value },
          }
        });
      `,
      output: dedent`
        const value = 1;

        aVariable.mockReturnValue({
            type: 'object',
            with: { value },
          });
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const vX = 1;
        let vY = 1;

        getPoint.mockImplementation(() => vX + vY);
        getPoint.mockImplementation(() => {
          return { x: vX, y: 1 }
        });
      `,
      output: dedent`
        const vX = 1;
        let vY = 1;

        getPoint.mockImplementation(() => vX + vY);
        getPoint.mockReturnValue({ x: vX, y: 1 });
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 10,
          line: 5,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        aVariable.mockImplementation(() => value & 0);
        aVariable.mockImplementation(() => 0 & value);
        aVariable.mockImplementation(() => value | 1);
        aVariable.mockImplementation(() => 1 | value);
      `,
      output: dedent`
        const value = 1;

        aVariable.mockReturnValue(value & 0);
        aVariable.mockReturnValue(0 & value);
        aVariable.mockReturnValue(value | 1);
        aVariable.mockReturnValue(1 | value);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 4,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 5,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 6,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        aVariable.mockImplementation(() => ~value);
        aVariable.mockImplementation(() => !value);
      `,
      output: dedent`
        const value = 1;

        aVariable.mockReturnValue(~value);
        aVariable.mockReturnValue(!value);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 4,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        aVariable.mockImplementation(() => value + 1);
        aVariable.mockImplementation(() => 1 + value);
        aVariable.mockImplementation(() => value * value + 1);
        aVariable.mockImplementation(() => 1 + value / 2);
        aVariable.mockImplementation(() => (1 + value) / 2);
      `,
      output: dedent`
        const value = 1;

        aVariable.mockReturnValue(value + 1);
        aVariable.mockReturnValue(1 + value);
        aVariable.mockReturnValue(value * value + 1);
        aVariable.mockReturnValue(1 + value / 2);
        aVariable.mockReturnValue((1 + value) / 2);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 4,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 5,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 6,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 7,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        aVariable.mockImplementation(() => {
          return {
            type: 'object',
            with: [1, 2, value],
          }
        });
      `,
      output: dedent`
        const value = 1;

        aVariable.mockReturnValue({
            type: 'object',
            with: [1, 2, value],
          });
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const obj = {};

        aVariable.mockImplementation(() => {
          return {
            type: 'object',
            ...obj,
          }
        });
      `,
      output: dedent`
        const obj = {};

        aVariable.mockReturnValue({
            type: 'object',
            ...obj,
          });
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        jest.fn().mockImplementationOnce(() => {
          return [
            1,
            {type: 'object', with: [1, 2, 3]},
            {type: 'object', with: [1, 2, value]}
          ];
        });
      `,
      output: dedent`
        const value = 1;

        jest.fn().mockReturnValueOnce([
            1,
            {type: 'object', with: [1, 2, 3]},
            {type: 'object', with: [1, 2, value]}
          ]);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValueOnce' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        jest.fn().mockImplementationOnce(() => {
          return [
            1,
            {type: 'object', with: [1, 2, 3]},
            {type: 'object', with: [1, 2, 0 + value]}
          ];
        });
      `,
      output: dedent`
        const value = 1;

        jest.fn().mockReturnValueOnce([
            1,
            {type: 'object', with: [1, 2, 3]},
            {type: 'object', with: [1, 2, 0 + value]}
          ]);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValueOnce' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        aVariable.mockImplementationOnce(() => {
          return {
            type: 'object',
            with: {
              inner: {
                value,
              },
            },
          }
        });
      `,
      output: dedent`
        const value = 1;

        aVariable.mockReturnValueOnce({
            type: 'object',
            with: {
              inner: {
                value,
              },
            },
          });
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValueOnce' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        aVariable.mockImplementationOnce(() => {
          return {
            type: 'object',
            with: {
              inner: {
                ...{ value },
              },
            },
          }
        });
      `,
      output: dedent`
        const value = 1;

        aVariable.mockReturnValueOnce({
            type: 'object',
            with: {
              inner: {
                ...{ value },
              },
            },
          });
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValueOnce' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        jest.fn().mockImplementation(() => {
          return {
            type: 'object',
            with: {
              inner: {
                items: [1, 2, value],
              },
            },
          }
        });
      `,
      output: dedent`
        const value = 1;

        jest.fn().mockReturnValue({
            type: 'object',
            with: {
              inner: {
                items: [1, 2, value],
              },
            },
          });
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        jest.fn().mockImplementation(() => {
          return [{
            type: 'object',
            with: {
              inner: {
                items: [1, 2, value],
              },
            },
          }]
        });
      `,
      output: dedent`
        const value = 1;

        jest.fn().mockReturnValue([{
            type: 'object',
            with: {
              inner: {
                items: [1, 2, value],
              },
            },
          }]);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
      ],
    },
    {
      code: dedent`
        const mx = 1
        let my = 2;
  
        aVariable.mockImplementation(() => mx || my);
        aVariable.mockImplementation(() => mx || 0);
        aVariable.mockImplementation(() => my && mx);
        aVariable.mockImplementation(() => mx ?? (7 && my));
        aVariable.mockImplementation(() => mx ?? (7 && 0));
      `,
      output: dedent`
        const mx = 1
        let my = 2;
  
        aVariable.mockImplementation(() => mx || my);
        aVariable.mockReturnValue(mx || 0);
        aVariable.mockImplementation(() => my && mx);
        aVariable.mockImplementation(() => mx ?? (7 && my));
        aVariable.mockReturnValue(mx ?? (7 && 0));
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 5,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 8,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        jest.fn().mockImplementation(() => new Mx(value));
        jest.fn().mockImplementation(() => new Mx(() => value));
        jest.fn().mockImplementation(() => new Mx(() => { return value }));
      `,
      output: dedent`
        const value = 1;

        jest.fn().mockReturnValue(new Mx(value));
        jest.fn().mockReturnValue(new Mx(() => value));
        jest.fn().mockReturnValue(new Mx(() => { return value }));
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 4,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 5,
        },
      ],
    },
    {
      code: dedent`
        const value = 1;

        jest.fn().mockImplementation(() => mx(value));
        jest.fn().mockImplementation(() => mx?.(value));
        jest.fn().mockImplementation(() => mx().my());
        jest.fn().mockImplementation(() => mx().my);
        jest.fn().mockImplementation(() => mx.my());
        jest.fn().mockImplementation(() => mx?.my());
        jest.fn().mockImplementation(() => mx.my);
        jest.fn().mockImplementation(() => mx(value).my());
        jest.fn().mockImplementation(() => mx(value)?.my());
        jest.fn().mockImplementation(() => mx(value).my);
        jest.fn().mockImplementation(() => mx.my(value));
        jest.fn().mockImplementation(() => mx().my(value));
        jest.fn().mockImplementation(() => mx.my(value));
        jest.fn().mockImplementation(() => mx.my?.(value));
        jest.fn().mockImplementation(() => mx(value).my(value));
        jest.fn().mockImplementation(() => mx?.(value)?.my?.(value));
        jest.fn().mockImplementation(() => new Mx().add(value));
        jest.fn().mockImplementation(() => {
          return mx([{
            type: 'object',
            with: {
              inner: {
                items: [1, 2, value],
              },
            },
          }])
        });
      `,
      output: dedent`
        const value = 1;

        jest.fn().mockReturnValue(mx(value));
        jest.fn().mockReturnValue(mx?.(value));
        jest.fn().mockReturnValue(mx().my());
        jest.fn().mockReturnValue(mx().my);
        jest.fn().mockReturnValue(mx.my());
        jest.fn().mockReturnValue(mx?.my());
        jest.fn().mockReturnValue(mx.my);
        jest.fn().mockReturnValue(mx(value).my());
        jest.fn().mockReturnValue(mx(value)?.my());
        jest.fn().mockReturnValue(mx(value).my);
        jest.fn().mockReturnValue(mx.my(value));
        jest.fn().mockReturnValue(mx().my(value));
        jest.fn().mockReturnValue(mx.my(value));
        jest.fn().mockReturnValue(mx.my?.(value));
        jest.fn().mockReturnValue(mx(value).my(value));
        jest.fn().mockReturnValue(mx?.(value)?.my?.(value));
        jest.fn().mockReturnValue(new Mx().add(value));
        jest.fn().mockReturnValue(mx([{
            type: 'object',
            with: {
              inner: {
                items: [1, 2, value],
              },
            },
          }]));
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 4,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 5,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 6,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 7,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 8,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 9,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 10,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 11,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 12,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 13,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 14,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 15,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 16,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 17,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 18,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 19,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 20,
        },
      ],
    },
    {
      code: dedent`
        const propName = 'world';
  
        aVariable.mockImplementation(() => mx[propName]());
        aVariable.mockImplementation(() => mx[propName]);
        aVariable.mockImplementation(() => ({ [propName]: 1 }));
      `,
      output: dedent`
        const propName = 'world';
  
        aVariable.mockReturnValue(mx[propName]());
        aVariable.mockReturnValue(mx[propName]);
        aVariable.mockReturnValue({ [propName]: 1 });
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 3,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 4,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 5,
        },
      ],
    },
    {
      code: dedent`
        const x = true;
        let value = 1;

        aVariable.mockImplementation(() => value ? true : false);
        aVariable.mockImplementation(() => x ? true : false);
        aVariable.mockImplementation(() => x ? true : value);
        aVariable.mockImplementation(() => true ? true : value);
        aVariable.mockImplementation(() => true ? true : true ? value : false);
        aVariable.mockImplementation(() => true ? true : true ? x : false);
        aVariable.mockImplementation(() => true ? true : true ? true : false);
      `,
      output: dedent`
        const x = true;
        let value = 1;

        aVariable.mockImplementation(() => value ? true : false);
        aVariable.mockReturnValue(x ? true : false);
        aVariable.mockImplementation(() => x ? true : value);
        aVariable.mockImplementation(() => true ? true : value);
        aVariable.mockImplementation(() => true ? true : true ? value : false);
        aVariable.mockReturnValue(true ? true : true ? x : false);
        aVariable.mockReturnValue(true ? true : true ? true : false);
      `,
      errors: [
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 5,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 9,
        },
        {
          messageId: 'useMockShorthand',
          data: { replacement: 'mockReturnValue' },
          column: 11,
          line: 10,
        },
      ],
    },
  ],
});
