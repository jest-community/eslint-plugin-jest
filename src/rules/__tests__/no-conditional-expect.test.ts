import dedent from 'dedent';
import rule from '../no-conditional-expect';
import { FlatCompatRuleTester as RuleTester, espreeParser } from './test-utils';

const ruleTester = new RuleTester({
  parser: espreeParser,
  parserOptions: {
    ecmaVersion: 2019,
  },
});

ruleTester.run('common tests', rule, {
  valid: [
    `
      it('foo', () => {
        expect(1).toBe(2);
      });
    `,
    `
      it('foo', () => {
        expect(!true).toBe(false);
      });
    `,
    dedent`
      function myTest() {
        expect(1).toBe(1);
      }

      function helper(value) {
        if (value) {
          expect(value).toBe(1);
        }
      }

      it('foo', myTest);
    `,
    dedent`
      it('foo', myTest);

      function myTest() {
        expect(1).toBe(1);
      }

      const helper = value => value && expect(value).toBe(1);
    `,
  ],
  invalid: [
    {
      code: dedent`
        it('foo', () => {
          function getValue() {
            return 1;
          }

          if (getValue()) {
            expect(getValue()).toBe(1);
          }
        });
      `,
      errors: [{ messageId: 'conditionalExpect', line: 7 }],
    },
    {
      code: dedent`
        function myTest() {
          function getValue() {
            return 1;
          }

          if (getValue()) {
            expect(getValue()).toBe(1);
          }
        }

        it('foo', myTest);
      `,
      errors: [{ messageId: 'conditionalExpect', line: 7 }],
    },
  ],
});

ruleTester.run('logical conditions', rule, {
  valid: [
    `
      it('foo', () => {
        process.env.FAIL && setNum(1);

        expect(num).toBe(2);
      });
    `,
    `
      function getValue() {
        let num = 2;

        process.env.FAIL && setNum(1);

        return num;
      }

      it('foo', () => {
        expect(getValue()).toBe(2);
      });
    `,
    `
      it('foo', () => {
        process.env.FAIL || setNum(1);

        expect(num).toBe(2);
      });
    `,
    `
      function getValue() {
        let num = 2;

        process.env.FAIL || setNum(1);

        return num;
      }

      it('foo', () => {
        expect(getValue()).toBe(2);
      });
    `,
  ],
  invalid: [
    {
      code: `
        it('foo', () => {
          something && expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it('foo', () => {
          a || b && expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it('foo', () => {
          (a || b) && expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it('foo', () => {
          a || (b && expect(something).toHaveBeenCalled());
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it('foo', () => {
          a && b && expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it('foo', () => {
          a && b || expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it('foo', () => {
          (a && b) || expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        function getValue() {
          something && expect(something).toHaveBeenCalled();
        }

        it('foo', getValue);
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it('foo', () => {
          something || expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.each\`\`('foo', () => {
          something || expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.each()('foo', () => {
          something || expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        function getValue() {
          something || expect(something).toHaveBeenCalled();
        }

        it('foo', getValue);
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
  ],
});

ruleTester.run('conditional conditions', rule, {
  valid: [
    `
      it('foo', () => {
        const num = process.env.FAIL ? 1 : 2;

        expect(num).toBe(2);
      });
    `,
    `
      function getValue() {
        return process.env.FAIL ? 1 : 2
      }

      it('foo', () => {
        expect(getValue()).toBe(2);
      });
    `,
  ],
  invalid: [
    {
      code: `
        it('foo', () => {
          something ? expect(something).toHaveBeenCalled() : noop();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        function getValue() {
          something ? expect(something).toHaveBeenCalled() : noop();
        }

        it('foo', getValue);
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it('foo', () => {
          something ? noop() : expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.each\`\`('foo', () => {
          something ? noop() : expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.each()('foo', () => {
          something ? noop() : expect(something).toHaveBeenCalled();
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        function getValue() {
          something ? noop() : expect(something).toHaveBeenCalled();
        }

        it('foo', getValue);
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
  ],
});

ruleTester.run('switch conditions', rule, {
  valid: [
    `
      it('foo', () => {
        let num;

        switch(process.env.FAIL) {
          case true:
            num = 1;
            break;
          case false:
            num = 2;
            break;
        }

        expect(num).toBe(2);
      });
    `,
    `
      function getValue() {
        switch(process.env.FAIL) {
          case true:
            return 1;
          case false:
            return 2;
        }
      }

      it('foo', () => {
        expect(getValue()).toBe(2);
      });
    `,
  ],
  invalid: [
    {
      code: `
        it('foo', () => {
          switch(something) {
            case 'value':
              break;
            default:
              expect(something).toHaveBeenCalled();
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it('foo', () => {
          switch(something) {
            case 'value':
              expect(something).toHaveBeenCalled();
            default:
              break;
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.each\`\`('foo', () => {
          switch(something) {
            case 'value':
              expect(something).toHaveBeenCalled();
            default:
              break;
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.each()('foo', () => {
          switch(something) {
            case 'value':
              expect(something).toHaveBeenCalled();
            default:
              break;
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        function getValue() {
          switch(something) {
            case 'value':
              break;
            default:
              expect(something).toHaveBeenCalled();
          }
        }

        it('foo', getValue);
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
  ],
});

ruleTester.run('if conditions', rule, {
  valid: [
    `
      it('foo', () => {
        let num = 2;

        if(process.env.FAIL) {
          num = 1;
        }

        expect(num).toBe(2);
      });
    `,
    `
      function getValue() {
        if(process.env.FAIL) {
          return 1;
        }

        return 2;
      }

      it('foo', () => {
        expect(getValue()).toBe(2);
      });
    `,
  ],
  invalid: [
    {
      code: `
        it('foo', () => {
          if(doSomething) {
            expect(something).toHaveBeenCalled();
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it('foo', () => {
          if(!doSomething) {
            // do nothing
          } else {
            expect(something).toHaveBeenCalled();
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.each\`\`('foo', () => {
          if(!doSomething) {
            // do nothing
          } else {
            expect(something).toHaveBeenCalled();
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.each()('foo', () => {
          if(!doSomething) {
            // do nothing
          } else {
            expect(something).toHaveBeenCalled();
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        function getValue() {
          if(doSomething) {
            expect(something).toHaveBeenCalled();
          }
        }

        it('foo', getValue);
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        function getValue() {
          if(!doSomething) {
            // do nothing
          } else {
            expect(something).toHaveBeenCalled();
          }
        }

        it('foo', getValue);
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
  ],
});

ruleTester.run('catch conditions', rule, {
  valid: [
    `
      it('foo', () => {
        try {
          // do something
        } catch {
          // ignore errors
        } finally {
          expect(something).toHaveBeenCalled();
        }
      });
    `,
    `
      it('foo', () => {
        try {
          // do something
        } catch {
          // ignore errors
        }

        expect(something).toHaveBeenCalled();
      });
    `,
    `
      function getValue() {
        try {
          // do something
        } catch {
          // ignore errors
        } finally {
          expect(something).toHaveBeenCalled();
        }
      }

      it('foo', getValue);
    `,
    `
      function getValue() {
        try {
          process.env.FAIL.toString();

          return 1;
        } catch {
          return 2;
        }
      }

      it('foo', () => {
        expect(getValue()).toBe(2);
      });
    `,
  ],
  invalid: [
    {
      code: `
        it('foo', () => {
          try {

          } catch (err) {
            expect(err).toMatch('Error');
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.each\`\`('foo', () => {
          try {

          } catch (err) {
            expect(err).toMatch('Error');
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.each()('foo', () => {
          try {

          } catch (err) {
            expect(err).toMatch('Error');
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.skip.each\`\`('foo', () => {
          try {

          } catch (err) {
            expect(err).toMatch('Error');
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        it.skip.each()('foo', () => {
          try {

          } catch (err) {
            expect(err).toMatch('Error');
          }
        })
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: `
        function getValue() {
          try {
            // do something
          } catch {
            expect(something).toHaveBeenCalled();
          }
        }

        it('foo', getValue);
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
  ],
});

ruleTester.run('asymmetric matchers', rule, {
  valid: [
    dedent`
      it('foo', () => {
        expect(body).toEqual({ id: isNew ? expect.any(String) : id });
      });
    `,
    {
      code: dedent`
        it('foo', () => {
          expect(body).toEqual({ id: id ?? expect.any(String) });
        });
      `,
      parserOptions: { ecmaVersion: 2020 },
    },
    dedent`
      it('foo', () => {
        expect(fn).toHaveBeenCalledWith(
          hasFoo
            ? expect.arrayContaining(['foo'])
            : expect.not.arrayContaining(['foo'])
        );
      });
    `,
    dedent`
      it('foo', () => {
        let id = expect.any(String);

        if (isNumber) {
          id = expect.any(Number);
        }

        expect(body).toEqual({ id });
      });
    `,
    dedent`
      it('foo', async () => {
        await save(expect.anything()).catch(() => expect.anything());
      });
    `,
  ],
  invalid: [
    {
      code: dedent`
        it('foo', () => {
          if (isNew) {
            expect(body).toEqual({ id: expect.any(String) });
          }
        });
      `,
      errors: [{ messageId: 'conditionalExpect', line: 3, column: 5 }],
    },
    {
      code: dedent`
        it('foo', () => {
          if (isNew) {
            expect.assertions(1);
          } else {
            expect.hasAssertions();
          }
        });
      `,
      errors: [
        { messageId: 'conditionalExpect', line: 3, column: 5 },
        { messageId: 'conditionalExpect', line: 5, column: 5 },
      ],
    },
  ],
});

ruleTester.run('promises', rule, {
  valid: [
    `
      it('works', async () => {
        try {
          await Promise.resolve().then(() => {
            throw new Error('oh noes!');
          });
        } catch {
          // ignore errors
        } finally {
          expect(something).toHaveBeenCalled();
        }
      });
    `,
    `
      it('works', async () => {
        await doSomething().catch(error => error);

        expect(error).toBeInstanceOf(Error);
      });
    `,
    `
      it('works', async () => {
        try {
          await Promise.resolve().then(() => {
            throw new Error('oh noes!');
          });
        } catch {
          // ignore errors
        }

        expect(something).toHaveBeenCalled();
      });
    `,
    dedent`
      it('works', done => {
        doSomething()
          .then(result => {
            expect(result).toBe(1);
            done();
          })
          .catch(done);
      });
    `,
    dedent`
      it('works', function (callback) {
        doSomething()
          .then(result => expect(result).toBe(1))
          .then(() => callback())
          .catch(error => callback(error));
      });
    `,
    dedent`
      it.each([1, 2])('works', (value, done) => {
        doSomething(value)
          .then(result => {
            expect(result).toBe(1);
            done();
          })
          .catch(error => {
            done(error);
          });
      });
    `,
    dedent`
      beforeEach(done => {
        doSomething()
          .then(result => expect(result).toBe(1))
          .then(() => done(), done)
          .catch(done);
      });
    `,
    dedent`
      it('works', done => {
        doSomething()
          .then(result => expect(result).toBe(1))
          .catch(done)
          .catch(error => console.log(error));
      });
    `,
    dedent`
      it('works', done => {
        doSomething()
          .then(() => {
            return doSomethingElse()
              .then(result => expect(result).toBe(1))
              .catch(done);
          })
          .catch(error => console.log(error));
      });
    `,
  ],
  invalid: [
    {
      code: dedent`
        it('works', async () => {
          await Promise.resolve()
            .then(() => { throw new Error('oh noes!'); })
            .catch(error => expect(error).toBeInstanceOf(Error));
        });
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: dedent`
        it('works', async () => {
          await Promise.resolve()
            .then(() => { throw new Error('oh noes!'); })
            .catch(error => expect(error).toBeInstanceOf(Error))
            .then(() => { throw new Error('oh noes!'); })
            .catch(error => expect(error).toBeInstanceOf(Error))
            .then(() => { throw new Error('oh noes!'); })
            .catch(error => expect(error).toBeInstanceOf(Error));
        });
      `,
      errors: [
        { messageId: 'conditionalExpect', line: 4 },
        { messageId: 'conditionalExpect', line: 6 },
        { messageId: 'conditionalExpect', line: 8 },
      ],
    },
    {
      code: dedent`
        it('works', async () => {
          await Promise.resolve()
            .catch(error => expect(error).toBeInstanceOf(Error))
            .catch(error => expect(error).toBeInstanceOf(Error))
            .catch(error => expect(error).toBeInstanceOf(Error));
        });
      `,
      errors: [
        { messageId: 'conditionalExpect', line: 3 },
        { messageId: 'conditionalExpect', line: 4 },
        { messageId: 'conditionalExpect', line: 5 },
      ],
    },
    {
      code: dedent`
        it('works', async () => {
          await doSomething().catch(async error => {
            await cleanUp().catch(() => {});

            expect(error).toBeInstanceOf(Error);
          });
        });
      `,
      errors: [{ messageId: 'conditionalExpect', line: 5 }],
    },
    {
      code: dedent`
        it('works', async () => {
          await Promise.resolve()
            .catch(error => expect(error).toBeInstanceOf(Error))
            .then(() => { throw new Error('oh noes!'); })
            .then(() => { throw new Error('oh noes!'); })
            .then(() => { throw new Error('oh noes!'); });
        });
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: dedent`
        it('works', async () => {
          await somePromise
            .then(() => { throw new Error('oh noes!'); })
            .catch(error => expect(error).toBeInstanceOf(Error));
        });
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: dedent`
        it('works', async () => {
          await somePromise.catch(error => expect(error).toBeInstanceOf(Error));
        });
      `,
      errors: [{ messageId: 'conditionalExpect' }],
    },
    {
      code: dedent`
        it('works', done => {
          doSomething()
            .then(result => expect(result).toBe(1))
            .catch(() => done());
        });
      `,
      errors: [{ messageId: 'conditionalExpect', line: 3 }],
    },
    {
      code: dedent`
        it('works', done => {
          doSomething()
            .then(result => expect(result).toBe(1))
            .catch(error => {
              if (error instanceof TypeError) {
                done(error);
              }
            });
        });
      `,
      errors: [{ messageId: 'conditionalExpect', line: 3 }],
    },
    {
      code: dedent`
        it('works', done => {
          doSomething()
            .catch(error => done(expect(error).toBeInstanceOf(Error)))
            .catch(done);
        });
      `,
      errors: [{ messageId: 'conditionalExpect', line: 3 }],
    },
    {
      code: dedent`
        it('works', done => {
          doSomething()
            .then(result => expect(result).toBe(1))
            .catch(error => console.log(error))
            .catch(done);
        });
      `,
      errors: [{ messageId: 'conditionalExpect', line: 3 }],
    },
    {
      code: dedent`
        it('works', done => {
          doSomething()
            .catch(() => {
              return doSomethingElse()
                .then(result => expect(result).toBe(1))
                .catch(done);
            })
            .catch(done);
        });
      `,
      errors: [{ messageId: 'conditionalExpect', line: 5 }],
    },
    {
      code: dedent`
        const done = () => {};

        it('works', async () => {
          await doSomething()
            .then(result => expect(result).toBe(1))
            .catch(done);
        });
      `,
      errors: [{ messageId: 'conditionalExpect', line: 5 }],
    },
    {
      code: dedent`
        it('works', async () => {
          await doSomething()
            .then(result => expect(result).toBe(1))
            .catch(logError, done);
        });
      `,
      errors: [{ messageId: 'conditionalExpect', line: 3 }],
    },
  ],
});
