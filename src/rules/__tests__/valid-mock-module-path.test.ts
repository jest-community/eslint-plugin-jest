import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import os from 'os';
import path from 'path';
import { TSESLint } from '@typescript-eslint/utils';
import dedent from 'dedent';
import rule from '../valid-mock-module-path';
import {
  FlatCompatRuleTester as RuleTester,
  espreeParser,
  usingFlatConfig,
} from './test-utils';

const ruleTester = new RuleTester({
  parser: espreeParser,
  parserOptions: {
    ecmaVersion: 2018,
  },
});

ruleTester.run('valid-mock-module-path', rule, {
  valid: [
    { filename: __filename, code: 'jest.mock("./fixtures/module")' },
    { filename: __filename, code: 'jest.mock("./fixtures/module", () => {})' },
    { filename: __filename, code: 'jest.mock()' },
    {
      filename: __filename,
      code: 'jest.doMock("./fixtures/module", () => {})',
    },
    {
      filename: __filename,
      code: dedent`
        describe("foo", () => {});
      `,
    },
    { filename: __filename, code: 'jest.doMock("./fixtures/module")' },
    { filename: __filename, code: 'jest.mock("./fixtures/module/foo.ts")' },
    { filename: __filename, code: 'jest.doMock("./fixtures/module/foo.ts")' },
    { filename: __filename, code: 'jest.mock("./fixtures/module/foo.js")' },
    { filename: __filename, code: 'jest.doMock("./fixtures/module/foo.js")' },
    {
      filename: __filename,
      code: 'jest.mock("eslint")',
      options: [{ moduleNameMapper: undefined }],
    },
    'jest.mock("eslint")',
    'jest.doMock("eslint")',
    'jest.mock("child_process")',
    {
      filename: __filename,
      code: 'jest.mock("@lib/foo")',
      options: [
        {
          moduleNameMapper: {
            '^@lib/(.*)$': '<rootDir>/src/rules/__tests__/fixtures/module/$1',
          },
        },
      ],
    },
    {
      filename: __filename,
      code: 'jest.doMock("@lib/tsx/foo")',
      options: [
        {
          moduleNameMapper: {
            '^@lib/(.*)/(.*)$': path.join(__dirname, 'fixtures/module/$1/$2'),
          },
        },
      ],
    },
    {
      filename: __filename,
      code: 'jest.mock("@module")',
      options: [
        {
          moduleNameMapper: {
            '^@module$': './fixtures/module/foo.ts',
          },
        },
      ],
    },
    {
      filename: __filename,
      code: 'jest.mock("@lib/foo")',
      options: [
        {
          rootDir: path.relative(process.cwd(), __dirname),
          moduleNameMapper: {
            '^@lib/(.*)$': [
              'not-an-installed-package',
              '<rootDir>/does-not-exist/$1',
              '<rootDir>/fixtures/module/$1',
            ],
            '^@lib/foo$': '<rootDir>/does-not-exist',
          },
        },
      ],
    },
    {
      filename: __filename,
      code: 'jest.mock("foo")',
      options: [
        {
          moduleNameMapper: {
            '^(@lib/)?(foo)$': path.join(__dirname, 'fixtures/module/$1$2'),
          },
        },
      ],
    },
    {
      filename: __filename,
      code: 'jest.mock("@legacy/😀")',
      options: [
        {
          moduleNameMapper: { '^@legacy/..$': './fixtures/module/foo.ts' },
        },
      ],
    },
    {
      filename: __filename,
      code: 'jest.mock("@node/path")',
      options: [{ moduleNameMapper: { '^@node/(.*)$': 'node:$1' } }],
    },
    {
      filename: __filename,
      code: 'jest.mock("eslint")',
      options: [
        { moduleNameMapper: { '^@eslint$': 'this-module-does-not-exist' } },
      ],
    },
    'jest.mock(() => {})',
    {
      filename: __filename,
      code: dedent`
        const a = "../module/does/not/exist";
        jest.mock(a);
    `,
    },
    { filename: __filename, code: 'jest.mock("./fixtures/module/jsx/foo")' },
    { filename: __filename, code: 'jest.mock("./fixtures/module/tsx/foo")' },
    {
      filename: __filename,
      code: 'jest.mock("./fixtures/module/tsx/foo")',
      options: [{ moduleFileExtensions: ['.jsx'] }],
    },
    {
      filename: __filename,
      code: 'jest.mock("./fixtures/module/bar")',
      options: [{ moduleFileExtensions: ['.json'] }],
    },
    {
      filename: __filename,
      code: 'jest.mock("./fixtures/module/bar")',
      options: [{ moduleFileExtensions: ['.css'] }],
    },
    {
      filename: __filename,
      code: 'jest.mock("./fixtures/module/tsx/foo", undefined, { virtual: false })',
    },
    {
      filename: __filename,
      code: 'jest.doMock("./fixtures/module/tsx/foo", undefined, { virtual: false })',
    },
    {
      filename: __filename,
      code: 'jest.doMock("./fixtures/module/tsx/foo", undefined, { ...{} })',
    },
    {
      filename: __filename,
      code: 'jest.doMock("./fixtures/module/tsx/foo", undefined, { virtual: [] })',
    },
    {
      filename: __filename,
      code: 'jest.mock("../module/does/not/exist", undefined, { virtual: true })',
    },
    {
      filename: __filename,
      code: 'jest.doMock("../module/does/not/exist", undefined, { virtual: true })',
    },
    {
      filename: __filename,
      code: 'jest.doMock("../module/does/not/exist", undefined, { "virtual": true })',
    },
    {
      filename: __filename,
      code: 'jest.doMock("../module/does/not/exist", undefined, { ["virtual"]: true })',
    },
    {
      filename: __filename,
      code: 'jest.doMock("../module/does/not/exist", undefined, { [`virtual`]: true })',
    },
    {
      // jest only cares if the value is truthy...
      filename: __filename,
      code: 'jest.doMock("../module/does/not/exist", undefined, { virtual: 1 })',
    },
    {
      // jest only cares if the value is truthy...
      filename: __filename,
      code: 'jest.doMock("../module/does/not/exist", undefined, { virtual: "yes" })',
    },
  ],
  invalid: [
    {
      filename: __filename,
      code: "jest.mock('../module/does/not/exist')",
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: "'../module/does/not/exist'" },
          column: 1,
          line: 1,
        },
      ],
    },
    {
      filename: __filename,
      code: 'jest.mock("../file/does/not/exist.ts")',
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: '"../file/does/not/exist.ts"' },
          column: 1,
          line: 1,
        },
      ],
    },
    {
      filename: __filename,
      code: 'jest.mock("./fixtures/module/foo.jsx")',
      options: [{ moduleFileExtensions: ['.tsx'] }],
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: '"./fixtures/module/foo.jsx"' },
          column: 1,
          line: 1,
        },
      ],
    },
    {
      filename: __filename,
      code: 'jest.mock("./fixtures/module/foo.jsx")',
      options: [{ moduleFileExtensions: undefined }],
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: '"./fixtures/module/foo.jsx"' },
          column: 1,
          line: 1,
        },
      ],
    },
    {
      filename: __filename,
      code: 'jest.mock("@lib/missing")',
      options: [
        {
          moduleNameMapper: {
            '^@lib/(.*)$': [
              path.join(__dirname, 'fixtures/module/$1'),
              'not-an-installed-package',
            ],
          },
        },
      ],
      errors: [{ messageId: 'invalidMockModulePath' }],
    },
    {
      filename: __filename,
      code: 'jest.mock("@lib/foo")',
      options: [
        {
          moduleNameMapper: {
            '^@lib/(.*)$': path.join(__dirname, 'does-not-exist/$1'),
            '^@lib/foo$': path.join(__dirname, 'fixtures/module/foo.ts'),
          },
        },
      ],
      errors: [{ messageId: 'invalidMockModulePath' }],
    },
    {
      filename: __filename,
      code: 'jest.mock("@not-aliased/foo")',
      options: [
        {
          moduleNameMapper: {
            '^@lib/(.*)$': path.join(__dirname, 'fixtures/module/$1'),
          },
        },
      ],
      errors: [{ messageId: 'invalidMockModulePath' }],
    },
    {
      filename: __filename,
      code: 'jest.mock("eslint")',
      options: [
        {
          moduleNameMapper: {
            '^eslint$': path.join(__dirname, 'does-not-exist'),
          },
        },
      ],
      errors: [{ messageId: 'invalidMockModulePath' }],
    },
    {
      filename: __filename,
      code: 'jest.mock("@doesnotexist/module")',
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: '"@doesnotexist/module"' },
          column: 1,
          line: 1,
        },
      ],
    },
    // the imported file does not exist, but since it's not in `exports`
    // a ERR_PACKAGE_PATH_NOT_EXPORTED error will be thrown instead
    {
      filename: __filename,
      code: 'jest.mock("jest-util/build/isInteractive")',
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: '"jest-util/build/isInteractive"' },
          column: 1,
          line: 1,
        },
      ],
    },
    // the imported file does exist, but since it's not in `exports`
    // a ERR_PACKAGE_PATH_NOT_EXPORTED error will be thrown instead
    {
      filename: __filename,
      code: 'jest.mock("jackspeak/dist/commonjs/parse-args.js")',
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: '"jackspeak/dist/commonjs/parse-args.js"' },
          column: 1,
          line: 1,
        },
      ],
    },
    {
      filename: __filename,
      code: "jest.mock('../module/does/not/exist', undefined, {})",
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: "'../module/does/not/exist'" },
          column: 1,
          line: 1,
        },
      ],
    },
    {
      filename: __filename,
      code: "jest.mock('../module/does/not/exist', undefined, { assumeExists: true })",
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: "'../module/does/not/exist'" },
          column: 1,
          line: 1,
        },
      ],
    },
    {
      filename: __filename,
      code: "jest.mock('../module/does/not/exist', undefined, { virtual: false })",
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: "'../module/does/not/exist'" },
          column: 1,
          line: 1,
        },
      ],
    },
    {
      filename: __filename,
      code: "jest.doMock('../module/does/not/exist', undefined, { virtual: false })",
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: "'../module/does/not/exist'" },
          column: 1,
          line: 1,
        },
      ],
    },
    {
      filename: __filename,
      code: "jest.doMock('../module/does/not/exist', undefined, { virtual: 0 })",
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: "'../module/does/not/exist'" },
          column: 1,
          line: 1,
        },
      ],
    },
    {
      filename: __filename,
      code: dedent`
        const virtual = false;

        jest.doMock('../module/does/not/exist', undefined, { virtual })
      `,
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: "'../module/does/not/exist'" },
          column: 1,
          line: 3,
        },
      ],
    },
    {
      filename: __filename,
      code: dedent`
        const virtual = true;

        jest.doMock('../module/does/not/exist', undefined, { virtual })
      `,
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: "'../module/does/not/exist'" },
          column: 1,
          line: 3,
        },
      ],
    },
    {
      filename: __filename,
      code: dedent`
        const prop = 'virtual';

        jest.doMock('../module/does/not/exist', undefined, { [prop]: true })
      `,
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: "'../module/does/not/exist'" },
          column: 1,
          line: 3,
        },
      ],
    },
    {
      // we don't attempt to resolve the result of object spreads
      filename: __filename,
      code: "jest.doMock('../module/does/not/exist', undefined, { ...{ virtual: true } })",
      errors: [
        {
          messageId: 'invalidMockModulePath',
          data: { moduleName: "'../module/does/not/exist'" },
          column: 1,
          line: 1,
        },
      ],
    },
  ],
});

describe('workspace package resolution', () => {
  const workspace = mkdtempSync(path.join(os.tmpdir(), 'eslint-plugin-jest-'));
  const packageName = 'valid-mock-module-path-workspace-fixture';
  const packageDir = path.join(workspace, 'node_modules', packageName);
  const code = `jest.mock('${packageName}')`;

  beforeAll(() => {
    mkdirSync(packageDir, { recursive: true });
    writeFileSync(path.join(packageDir, 'index.js'), '');
    writeFileSync(
      path.join(workspace, 'package.json'),
      JSON.stringify({ imports: { '#fixture': packageName } }),
    );
  });

  afterAll(() => {
    rmSync(workspace, { recursive: true, force: true });
  });

  it('resolves from the linter cwd without a filename', () => {
    const linter = new TSESLint.Linter({ cwd: workspace });

    /* istanbul ignore if */
    if (usingFlatConfig) {
      expect(
        linter.verify(code, {
          plugins: { jest: { rules: { 'valid-mock-module-path': rule } } },
          rules: { 'jest/valid-mock-module-path': 'error' },
        }),
      ).toEqual([]);

      return;
    }

    linter.defineRule('valid-mock-module-path', rule);
    expect(
      linter.verify(code, { rules: { 'valid-mock-module-path': 'error' } }),
    ).toEqual([]);
  });

  ruleTester.run('valid-mock-module-path', rule, {
    valid: [
      { filename: path.join(workspace, 'example.test.js'), code },
      {
        filename: path.join(workspace, 'example.test.js'),
        code: 'jest.mock("#fixture")',
      },
    ],
    invalid: [
      {
        filename: __filename,
        code,
        errors: [{ messageId: 'invalidMockModulePath' }],
      },
    ],
  });
});

const mockUnexpectedError = () => {
  jest.resetModules();

  jest.doMock('path', () => {
    const actualPath = jest.requireActual<typeof path>('path');

    return {
      ...actualPath,
      resolve(...segments: string[]) {
        if (segments.at(-1) !== './fixtures/module') {
          return actualPath.resolve(...segments);
        }

        throw new (class extends Error {
          public code;

          constructor(message?: string) {
            super(message);
            this.code = 'VERY_UNEXPECTED_OS_ERROR';
          }
        })();
      },
    };
  });

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require('../valid-mock-module-path').default;
};

describe('valid-mock-module-path', () => {
  it('throws if encountered unexpected OS errors', () => {
    expect(() => {
      const linter = new TSESLint.Linter();

      /* istanbul ignore if */
      if (usingFlatConfig) {
        linter.verify('jest.mock("./fixtures/module")', [
          {
            plugins: {
              jest: {
                rules: { 'valid-mock-module-path': mockUnexpectedError() },
              },
            },
            rules: {
              'jest/valid-mock-module-path': 'error',
            },
          },
        ]);

        return;
      }

      linter.defineRule('valid-mock-module-path', mockUnexpectedError());

      linter.verify(
        'jest.mock("./fixtures/module")',
        {
          rules: { 'valid-mock-module-path': 'error' },
        },
        __filename,
      );
    }).toThrow(
      'Error when trying to validate mock module path from `jest.mock`',
    );
  });
});
