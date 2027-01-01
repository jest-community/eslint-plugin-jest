import dedent from 'dedent';
import rule from '../no-done-callback';
import { FlatCompatRuleTester as RuleTester, espreeParser } from './test-utils';

const ruleTester = new RuleTester({
  parser: espreeParser,
  parserOptions: {
    ecmaVersion: 2017,
  },
});

ruleTester.run('no-done-callback', rule, {
  valid: [
    'test("something", () => {})',
    'test("something", async () => {})',
    'test("something", function() {})',
    'test.each``("something", ({ a, b }) => {})',
    'test.each()("something", ({ a, b }) => {})',
    'it.each()("something", ({ a, b }) => {})',
    'it.each([])("something", (a, b) => {})',
    'it.each``("something", ({ a, b }) => {})',
    'it.each([])("something", (a, b) => { a(); b(); })',
    'it.each``("something", ({ a, b }) => { a(); b(); })',
    'test("something", async function () {})',
    'test("something", someArg)',
    'beforeEach(() => {})',
    'beforeAll(async () => {})',
    'afterAll(() => {})',
    'afterAll(async function () {})',
    'afterAll(async function () {}, 5)',
    {
      code: 'beforeEach(function (this: { value: number }) { this.value = 1; })',
      parser: require.resolve('@typescript-eslint/parser'),
    },
    {
      code: 'test("something", function (this: { value: number }) { expect(this.value).toBe(1); })',
      parser: require.resolve('@typescript-eslint/parser'),
    },
    {
      code: 'test.each``("something", function (this: { value: number }, { a, b }) {})',
      parser: require.resolve('@typescript-eslint/parser'),
    },
  ],
  invalid: [
    {
      code: 'test("something", (...args) => {args[0]();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 20,
        },
      ],
    },
    {
      code: 'test("something", done => {done();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 19,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test("something", () => {return new Promise(done => {done();})})',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", (done,) => {done();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 20,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test("something", () => {return new Promise(done => {done();})})',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", finished => {finished();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 19,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'finished' },
              output:
                'test("something", () => {return new Promise(finished => {finished();})})',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", (done) => {done();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 20,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test("something", () => {return new Promise(done => {done();})})',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", done => done())',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 19,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output: 'test("something", () => new Promise(done => done()))',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", done => ({ a: 1, b: done() }))',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 19,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test("something", () => new Promise(done => ({ a: 1, b: done() })))',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", done => (a(), done()))',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 19,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test("something", () => new Promise(done => (a(), done())))',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", done => ( /* comment */ done()))',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 19,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test("something", () => new Promise(done => ( /* comment */ done())))',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", (done) => done())',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 20,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output: 'test("something", () => new Promise(done => done()))',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", function(done) {done();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 28,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test("something", function() {return new Promise(done => {done();})})',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", function (done) {done();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 29,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test("something", function () {return new Promise(done => {done();})})',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", async done => {done();})',
      errors: [{ messageId: 'useAwaitInsteadOfCallback', line: 1, column: 25 }],
    },
    {
      code: 'test("something", async done => done())',
      errors: [{ messageId: 'useAwaitInsteadOfCallback', line: 1, column: 25 }],
    },
    {
      code: 'test("something", async function (done) {done();})',
      errors: [{ messageId: 'useAwaitInsteadOfCallback', line: 1, column: 35 }],
    },
    {
      code: dedent`
        test('my test', async (done) => {
          await myAsyncTask();
          expect(true).toBe(false);
          done();
        });
      `,
      errors: [{ messageId: 'useAwaitInsteadOfCallback', line: 1, column: 24 }],
    },
    {
      code: dedent`
        test('something', (done) => {
          done();
        });
      `,
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 20,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output: dedent`
                test('something', () => {return new Promise(done => {
                  done();
                })});
              `,
            },
          ],
        },
      ],
    },
    {
      code: 'afterEach((...args) => {args[0]();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 12,
        },
      ],
    },
    {
      code: 'beforeAll(done => {done();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 11,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'beforeAll(() => {return new Promise(done => {done();})})',
            },
          ],
        },
      ],
    },
    {
      code: 'beforeAll(finished => {finished();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 11,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'finished' },
              output:
                'beforeAll(() => {return new Promise(finished => {finished();})})',
            },
          ],
        },
      ],
    },
    {
      code: 'beforeEach((done) => {done();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 13,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'beforeEach(() => {return new Promise(done => {done();})})',
            },
          ],
        },
      ],
    },
    {
      code: 'afterAll(done => done())',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 10,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output: 'afterAll(() => new Promise(done => done()))',
            },
          ],
        },
      ],
    },
    {
      code: 'afterEach((done) => done())',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 12,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output: 'afterEach(() => new Promise(done => done()))',
            },
          ],
        },
      ],
    },
    {
      code: 'beforeAll(function(done) {done();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 20,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'beforeAll(function() {return new Promise(done => {done();})})',
            },
          ],
        },
      ],
    },
    {
      code: 'afterEach(function (done) {done();})',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 21,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'afterEach(function () {return new Promise(done => {done();})})',
            },
          ],
        },
      ],
    },
    {
      code: 'beforeAll(async done => {done();})',
      errors: [{ messageId: 'useAwaitInsteadOfCallback', line: 1, column: 17 }],
    },
    {
      code: 'beforeAll(async done => done())',
      errors: [{ messageId: 'useAwaitInsteadOfCallback', line: 1, column: 17 }],
    },
    {
      code: 'beforeAll(async function (done) {done();})',
      errors: [{ messageId: 'useAwaitInsteadOfCallback', line: 1, column: 27 }],
    },
    {
      code: dedent`
        afterAll(async (done) => {
          await myAsyncTask();
          done();
        });
      `,
      errors: [{ messageId: 'useAwaitInsteadOfCallback', line: 1, column: 17 }],
    },
    {
      code: dedent`
        beforeEach((done) => {
          done();
        });
      `,
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 13,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output: dedent`
                beforeEach(() => {return new Promise(done => {
                  done();
                })});
              `,
            },
          ],
        },
      ],
    },
    {
      code: dedent`
        import { beforeEach } from '@jest/globals';

        beforeEach((done) => {
          done();
        });
      `,
      parserOptions: { sourceType: 'module' },
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 3,
          column: 13,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output: dedent`
                import { beforeEach } from '@jest/globals';

                beforeEach(() => {return new Promise(done => {
                  done();
                })});
              `,
            },
          ],
        },
      ],
    },
    {
      code: dedent`
        import { beforeEach as atTheStartOfEachTest } from '@jest/globals';

        atTheStartOfEachTest((done) => {
          done();
        });
      `,
      parserOptions: { sourceType: 'module' },
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 3,
          column: 23,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output: dedent`
                import { beforeEach as atTheStartOfEachTest } from '@jest/globals';

                atTheStartOfEachTest(() => {return new Promise(done => {
                  done();
                })});
              `,
            },
          ],
        },
      ],
    },
    {
      code: 'test.each``("something", ({ a, b }, done) => { done(); })',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 37,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test.each``("something", ({ a, b }) => {return new Promise(done => { done(); })})',
            },
          ],
        },
      ],
    },
    {
      code: 'it.each``("something", ({ a, b }, done) => { done(); })',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 35,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'it.each``("something", ({ a, b }) => {return new Promise(done => { done(); })})',
            },
          ],
        },
      ],
    },
    {
      code: 'test.each``("something", ({ a, b }, done) => { expect(a).toBe(b); done(); })',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 37,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test.each``("something", ({ a, b }) => {return new Promise(done => { expect(a).toBe(b); done(); })})',
            },
          ],
        },
      ],
    },
    {
      code: 'it.each``("something", (row /* the test data */, done,) => check(row, done))',
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 50,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'it.each``("something", (row /* the test data */) => new Promise(done => check(row, done)))',
            },
          ],
        },
      ],
    },
    {
      code: 'test("something", function (this: { value: number }, done) { done(); })',
      parser: require.resolve('@typescript-eslint/parser'),
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 54,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test("something", function (this: { value: number }) {return new Promise(done => { done(); })})',
            },
          ],
        },
      ],
    },
    {
      code: 'afterEach(async function (this: { value: number }, done) { done(); })',
      parser: require.resolve('@typescript-eslint/parser'),
      errors: [{ messageId: 'useAwaitInsteadOfCallback', line: 1, column: 52 }],
    },
    {
      code: 'test.each``("something", function (this: { value: number }, { a, b }, done) { done(); })',
      parser: require.resolve('@typescript-eslint/parser'),
      errors: [
        {
          messageId: 'noDoneCallback',
          line: 1,
          column: 71,
          suggestions: [
            {
              messageId: 'suggestWrappingInPromise',
              data: { callback: 'done' },
              output:
                'test.each``("something", function (this: { value: number }, { a, b }) {return new Promise(done => { done(); })})',
            },
          ],
        },
      ],
    },
  ],
});
