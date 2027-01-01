import dedent from 'dedent';
import rule from '../prefer-expect-resolves';
import { FlatCompatRuleTester as RuleTester, espreeParser } from './test-utils';

const ruleTester = new RuleTester({
  parser: espreeParser,
  parserOptions: {
    ecmaVersion: 2017,
  },
});

ruleTester.run('prefer-expect-resolves', rule, {
  valid: [
    'expect.hasAssertions()',
    dedent`
      it('passes', async () => {
        await expect().resolves.toBe(true);
      });
    `,
    dedent`
      it('passes', async () => {
        await expect(someValue()).resolves.toBe(true);
      });
    `,
    dedent`
      it('is true', async () => {
        const myPromise = Promise.resolve(true);

        await expect(myPromise).resolves.toBe(true);
      });
    `,
    dedent`
      it('errors', async () => {
        await expect(Promise.reject(new Error('oh noes!'))).rejects.toThrowError(
          'oh noes!',
        );
      });
    `,
    dedent`
      it('passes', async () => {
        await expect(await getFn()).rejects.toThrow();
      });
    `,
    dedent`
      it('passes', async () => {
        await expect(await getFn()).rejects.not.toThrow();
      });
    `,
    dedent`
      it('passes', async () => {
        await expect(await getFn()).resolves.toBe(1);
      });
    `,
  ],
  invalid: [
    {
      code: dedent`
        it('passes', async () => {
          expect(await someValue(),).toBe(true);
        });
      `,
      output: dedent`
        it('passes', async () => {
          await expect(someValue(),).resolves.toBe(true);
        });
      `,
      errors: [{ endColumn: 27, column: 10, messageId: 'expectResolves' }],
    },
    {
      code: dedent`
        it('is true', async () => {
          const myPromise = Promise.resolve(true);

          expect(await myPromise).toBe(true);
        });
      `,
      output: dedent`
        it('is true', async () => {
          const myPromise = Promise.resolve(true);

          await expect(myPromise).resolves.toBe(true);
        });
      `,
      errors: [{ endColumn: 25, column: 10, messageId: 'expectResolves' }],
    },
    {
      code: dedent`
        import { expect as pleaseExpect } from '@jest/globals';

        it('is true', async () => {
          const myPromise = Promise.resolve(true);

          pleaseExpect(await myPromise).toBe(true);
        });
      `,
      output: dedent`
        import { expect as pleaseExpect } from '@jest/globals';

        it('is true', async () => {
          const myPromise = Promise.resolve(true);

          await pleaseExpect(myPromise).resolves.toBe(true);
        });
      `,
      parserOptions: { sourceType: 'module' },
      errors: [{ endColumn: 31, column: 16, messageId: 'expectResolves' }],
    },
    {
      code: dedent`
        it('passes', async () => {
          (expect(await a)).toBe(1);
        });
      `,
      output: dedent`
        it('passes', async () => {
          await (expect(a).resolves).toBe(1);
        });
      `,
      errors: [{ endColumn: 18, column: 11, messageId: 'expectResolves' }],
    },
    {
      code: dedent`
        it('passes', async () => {
          (expect(await a).not.toBe)(1);
        });
      `,
      output: dedent`
        it('passes', async () => {
          await (expect(a).resolves.not.toBe)(1);
        });
      `,
      errors: [{ endColumn: 18, column: 11, messageId: 'expectResolves' }],
    },
    {
      code: dedent`
        it('passes', async () => {
          expect(await (cond ? p1 : p2)).toBe(1);
        });
      `,
      output: dedent`
        it('passes', async () => {
          await expect(cond ? p1 : p2).resolves.toBe(1);
        });
      `,
      errors: [{ endColumn: 32, column: 10, messageId: 'expectResolves' }],
    },
    {
      code: dedent`
        it('passes', async () => {
          expect(await (p1 ?? p2)).toBe(1);
        });
      `,
      output: dedent`
        it('passes', async () => {
          await expect(p1 ?? p2).resolves.toBe(1);
        });
      `,
      parserOptions: { ecmaVersion: 2020 },
      errors: [{ endColumn: 26, column: 10, messageId: 'expectResolves' }],
    },
    {
      code: dedent`
        it('passes', async () => {
          expect(await (a, b)).toBe(1);
        });
      `,
      output: dedent`
        it('passes', async () => {
          await expect((a, b)).resolves.toBe(1);
        });
      `,
      errors: [{ endColumn: 22, column: 10, messageId: 'expectResolves' }],
    },
    {
      code: dedent`
        it('passes', async () => {
          expect((await p)).toBe(1);
        });
      `,
      output: dedent`
        it('passes', async () => {
          await expect((p)).resolves.toBe(1);
        });
      `,
      errors: [{ endColumn: 18, column: 11, messageId: 'expectResolves' }],
    },
    {
      code: dedent`
        it('passes', async () => {
          expect(await (p as Promise<number>)).toBe(1);
        });
      `,
      output: dedent`
        it('passes', async () => {
          await expect(p as Promise<number>).resolves.toBe(1);
        });
      `,
      parser: require.resolve('@typescript-eslint/parser'),
      errors: [{ endColumn: 38, column: 10, messageId: 'expectResolves' }],
    },
    {
      code: dedent`
        it('passes', async () => {
          await expect(await a).toBe(1);
        });
      `,
      output: dedent`
        it('passes', async () => {
          await expect(a).resolves.toBe(1);
        });
      `,
      errors: [{ endColumn: 23, column: 16, messageId: 'expectResolves' }],
    },
    {
      code: dedent`
        it('passes', async () => {
          expect(await a).not.toBe(1);
        });
      `,
      output: dedent`
        it('passes', async () => {
          await expect(a).resolves.not.toBe(1);
        });
      `,
      errors: [{ endColumn: 17, column: 10, messageId: 'expectResolves' }],
    },
  ],
});
