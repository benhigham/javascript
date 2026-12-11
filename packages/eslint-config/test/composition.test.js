import eslintConfigPrettier from 'eslint-config-prettier/flat';
import { describe, expect, it } from 'vitest';

import { BLOCK_NS } from '../src/lib/block-name.js';
import {
  configBlocksOf,
  defaultConfigOf,
  FIXTURES,
  optionsOf,
  resolveConfig,
  severityOf,
  STANDALONE_EXPORTS,
  TESTED_EXPORTS,
} from './helpers.js';

describe('scopeToTs keeps the type-checked global disables off JS files', () => {
  it('disables core no-unused-vars on TS but keeps it on JS, under ./typescript', async () => {
    const ts = await resolveConfig('./typescript', FIXTURES.ts);
    const js = await resolveConfig('./typescript', FIXTURES.js);

    expect(severityOf(ts, 'no-unused-vars')).toBe('off');
    expect(severityOf(js, 'no-unused-vars')).toBe('error');
  });

  it('moves the unused-vars duty to @typescript-eslint on TS, honoring the _ convention', async () => {
    const ts = await resolveConfig('./typescript', FIXTURES.ts);

    expect(severityOf(ts, '@typescript-eslint/no-unused-vars')).toBe('error');
    expect(optionsOf(ts, '@typescript-eslint/no-unused-vars')).toMatchObject({
      argsIgnorePattern: '^_',
      reportUsedIgnorePattern: true,
    });
  });

  it('honors the _ convention for core no-unused-vars on JS files', async () => {
    const js = await resolveConfig('./typescript', FIXTURES.js);

    expect(optionsOf(js, 'no-unused-vars')).toMatchObject({
      argsIgnorePattern: '^_',
      reportUsedIgnorePattern: true,
    });
  });
});

describe('type-aware rules layer in only at ./typescript and only on TS files', () => {
  it('omits a type-aware rule from the base (.) config', async () => {
    const base = await resolveConfig('.', FIXTURES.ts);

    expect(severityOf(base, '@typescript-eslint/no-floating-promises')).toBe('absent');
  });

  it('adds it on TS but not JS under ./typescript', async () => {
    const ts = await resolveConfig('./typescript', FIXTURES.ts);
    const js = await resolveConfig('./typescript', FIXTURES.js);

    expect(severityOf(ts, '@typescript-eslint/no-floating-promises')).toBe('error');
    expect(severityOf(js, '@typescript-eslint/no-floating-promises')).toBe('absent');
  });
});

describe('the shipped vitest layer composes in, scoped to test files', () => {
  it('applies vitest rules on a test file but leaves source untouched', async () => {
    const test = await resolveConfig('.', FIXTURES.test);
    const source = await resolveConfig('.', FIXTURES.ts);

    expect(severityOf(test, 'vitest/prefer-to-be')).toBe('error');
    expect(severityOf(source, 'vitest/prefer-to-be')).toBe('absent');
  });

  it('keeps the non-type-aware vitest rules on JS test files', async () => {
    const testJs = await resolveConfig('.', FIXTURES.testJs);

    expect(severityOf(testJs, 'vitest/prefer-to-be')).toBe('error');
  });
});

describe('the vitest layer relaxes sonarjs/no-floating-point-equality on test files', () => {
  // Not a vitest rule, but the vitest layer turns it off on test files: it flags
  // correct exact-literal assertions like `expect(x).toBe(0.6)`, has no option to
  // allow them, and a wrong float assertion fails loudly at runtime anyway. The
  // rule is AST-only (registered in base for all files), so it fires on JS test
  // files too — the relaxation must reach both. Source files keep it, where its
  // silent-drift catch earns its keep.
  it('turns it off on TS and JS test files but keeps it on source, under base (.)', async () => {
    const test = await resolveConfig('.', FIXTURES.test);
    const testJs = await resolveConfig('.', FIXTURES.testJs);
    const source = await resolveConfig('.', FIXTURES.ts);

    expect(severityOf(test, 'sonarjs/no-floating-point-equality')).toBe('off');
    expect(severityOf(testJs, 'sonarjs/no-floating-point-equality')).toBe('off');
    expect(severityOf(source, 'sonarjs/no-floating-point-equality')).toBe('error');
  });
});

describe('the vitest layer relaxes two unicorn v71 test-setup rules on test files', () => {
  // Not vitest rules, but the vitest layer turns them off on test files. Both are
  // recommended `error` in unicorn v71 and expose no options, so `off` scoped to
  // test files is the only lever. `no-top-level-assignment-in-function` flags the
  // idiomatic module-scope capture assigned in `beforeEach` / a stubbed-class
  // constructor / a `vi.mock` factory; `no-global-object-property-assignment`
  // flags stubbing a browser global (`window.scrollBy = spy`). Both are AST-only
  // and registered in the base layer for all files, so they fire on JS test files
  // too — the relaxation must reach both. Source files keep them at `error`.
  it.each([
    'unicorn/no-top-level-assignment-in-function',
    'unicorn/no-global-object-property-assignment',
  ])(
    'turns %s off on TS and JS test files but keeps it on source, under base (.)',
    async (rule) => {
      const test = await resolveConfig('.', FIXTURES.test);
      const testJs = await resolveConfig('.', FIXTURES.testJs);
      const source = await resolveConfig('.', FIXTURES.ts);

      expect(severityOf(test, rule)).toBe('off');
      expect(severityOf(testJs, rule)).toBe('off');
      expect(severityOf(source, rule)).toBe('error');
    },
  );
});

describe('vitest typecheck rides with projectService — TS test files only', () => {
  // The setting makes type-aware vitest rules (e.g. vitest/valid-title) consult
  // parser type services, which only exist where projectService is set. It must
  // never land on a file without type info, or those rules throw a hard crash.
  it('omits typecheck under the non-type-aware base (.) export, on TS and JS tests', async () => {
    const ts = await resolveConfig('.', FIXTURES.test);
    const js = await resolveConfig('.', FIXTURES.testJs);

    expect(ts.settings?.vitest?.typecheck).toBeUndefined();
    expect(js.settings?.vitest?.typecheck).toBeUndefined();
  });

  it('enables typecheck on TS test files but not JS ones under ./typescript', async () => {
    const ts = await resolveConfig('./typescript', FIXTURES.test);
    const js = await resolveConfig('./typescript', FIXTURES.testJs);

    expect(ts.settings?.vitest?.typecheck).toBe(true);
    expect(js.settings?.vitest?.typecheck).toBeUndefined();
  });

  it('propagates to exports that layer on ./typescript (e.g. ./browser)', async () => {
    const ts = await resolveConfig('./browser', FIXTURES.test);

    expect(ts.settings?.vitest?.typecheck).toBe(true);
  });
});

describe('type-test files (*.test-d.ts) are linted only in the type-aware layer', () => {
  // Type tests need `typecheck` + `projectService` to be meaningful, both of
  // which live only in ./typescript+. The base (.) export must leave them with
  // no vitest layer at all; ./typescript lints them with typecheck on, minus the
  // structural rule that misfires on type tests (require-hook). See ADR-0005.
  it('gives a -d file no vitest rules and no typecheck under the base (.) export', async () => {
    const typeTest = await resolveConfig('.', FIXTURES.typeTest);

    expect(severityOf(typeTest, 'vitest/prefer-to-be')).toBe('absent');
    expect(typeTest.settings?.vitest?.typecheck).toBeUndefined();
  });

  it('keeps a __tests__/-located -d file out of the runtime layer under base (.)', async () => {
    // A `-d` file under `__tests__/` matches the runtime `TEST_FILES` dir glob,
    // so only the runtime layer's `ignores: [...TYPE_TEST_FILES]` keeps it out of
    // the base layer (where it would misfire — vitest rules with no typecheck).
    // The `src/a.test-d.ts` fixture above can't catch a dropped `ignores`: it
    // never matches `TEST_FILES`, so it resolves to no vitest rules regardless.
    const typeTest = await resolveConfig('.', FIXTURES.typeTestInDir);

    expect(severityOf(typeTest, 'vitest/prefer-to-be')).toBe('absent');
    expect(typeTest.settings?.vitest?.typecheck).toBeUndefined();
  });

  it('governs a __tests__/-located -d file by the type-aware block under ./typescript', async () => {
    // Wherever it sits, a `-d` file is linted by exactly one block: the type-aware
    // one. Under `__tests__/` it also matches the runtime globs, so this pins that
    // the type-test treatment (rules + typecheck) still wins via the `ignores`.
    const typeTest = await resolveConfig('./typescript', FIXTURES.typeTestInDir);

    expect(severityOf(typeTest, 'vitest/prefer-to-be')).toBe('error');
    expect(typeTest.settings?.vitest?.typecheck).toBe(true);
    expect(severityOf(typeTest, 'vitest/require-hook')).toBe('off');
  });

  it('lints a -d file with the curated vitest rules and typecheck under ./typescript', async () => {
    const typeTest = await resolveConfig('./typescript', FIXTURES.typeTest);

    expect(severityOf(typeTest, 'vitest/prefer-to-be')).toBe('error');
    expect(typeTest.settings?.vitest?.typecheck).toBe(true);
  });

  it('turns off the rule that misfires on type tests, on -d files only', async () => {
    const typeTest = await resolveConfig('./typescript', FIXTURES.typeTest);
    const test = await resolveConfig('./typescript', FIXTURES.test);

    expect(severityOf(typeTest, 'vitest/require-hook')).toBe('off');

    // The deny-list is scoped to type-test files: runtime test files keep it.
    expect(severityOf(test, 'vitest/require-hook')).toBe('error');
  });

  it('keeps rules triage suspected but that do not misfire (e.g. require-top-level-describe)', async () => {
    const typeTest = await resolveConfig('./typescript', FIXTURES.typeTest);

    expect(severityOf(typeTest, 'vitest/require-top-level-describe')).toBe('error');
    expect(severityOf(typeTest, 'vitest/consistent-test-filename')).toBe('error');
  });

  it('propagates to exports that layer on ./typescript (e.g. ./react)', async () => {
    const typeTest = await resolveConfig('./react', FIXTURES.typeTest);

    expect(severityOf(typeTest, 'vitest/prefer-to-be')).toBe('error');
    expect(typeTest.settings?.vitest?.typecheck).toBe(true);
  });

  it('allows devDependency imports (e.g. vitest) in type-test files', async () => {
    // The import layer (`import-x/no-extraneous-dependencies`) applies on every
    // export, independent of the type-aware-only vitest scoping. Its
    // devDependencies allowlist must include the type-test glob, or a colocated
    // `src/a.test-d.ts` importing vitest's `expectTypeOf` (a devDependency) is
    // wrongly flagged as extraneous in a consumer project.
    const typeTest = await resolveConfig('./typescript', FIXTURES.typeTest);
    const allowed = optionsOf(typeTest, 'import-x/no-extraneous-dependencies')?.devDependencies;

    expect(allowed).toContain('**/*.{test,spec}-d.{ts,tsx,mts,cts}');
  });
});

describe('curated tunings win over the presets they layer on top of', () => {
  it('keeps @typescript-eslint/array-type at array-simple over the stylistic preset', async () => {
    const ts = await resolveConfig('./typescript', FIXTURES.ts);

    expect(optionsOf(ts, '@typescript-eslint/array-type')).toStrictEqual({
      default: 'array-simple',
    });
  });

  it('keeps unicorn rules whose remedy lands above the runtime floor off', async () => {
    for (const entry of ['.', './browser']) {
      const config = await resolveConfig(entry, FIXTURES.ts);

      expect(severityOf(config, 'unicorn/prefer-dom-node-html-methods')).toBe('off');
      expect(severityOf(config, 'unicorn/prefer-iterator-zip')).toBe('off');
    }
  });

  it('leaves one-line JSDoc/TSDoc blocks alone on JS and TS files', async () => {
    for (const entry of ['.', './browser']) {
      for (const file of [FIXTURES.js, FIXTURES.ts]) {
        const config = await resolveConfig(entry, file);

        expect(severityOf(config, 'unicorn/single-line-block-comment-style')).toBe('off');
      }
    }
  });

  it('leaves small helpers with a constant argument alone on JS and TS files', async () => {
    for (const entry of ['.', './browser']) {
      for (const file of [FIXTURES.js, FIXTURES.ts]) {
        const config = await resolveConfig(entry, file);

        expect(severityOf(config, 'unicorn/no-unnecessary-parameters')).toBe('off');
      }
    }
  });

  it('lets jsdoc alone decide on asterisk prefixes, so --fix converges on JS and TS files', async () => {
    for (const entry of ['.', './browser']) {
      for (const file of [FIXTURES.js, FIXTURES.ts]) {
        const config = await resolveConfig(entry, file);

        expect(severityOf(config, 'jsdoc/require-asterisk-prefix')).toBe('error');
        expect(severityOf(config, 'unicorn/no-asterisk-prefix-in-documentation-comments')).toBe(
          'off',
        );
      }
    }
  });
});

describe('the JSDoc flavor split permits inline types on JS but not TS', () => {
  // JS has no other type source, and the rule's autofix strips JSDoc types; on TS
  // the rule comes from the upstream preset alone (ADR-0002).
  it.each(STANDALONE_EXPORTS)(
    'keeps jsdoc/no-types off on JS and error on TS under %s',
    async (entry) => {
      const js = await resolveConfig(entry, FIXTURES.js);
      const ts = await resolveConfig(entry, FIXTURES.ts);

      expect(severityOf(js, 'jsdoc/no-types')).toBe('off');
      expect(severityOf(ts, 'jsdoc/no-types')).toBe('error');
    },
  );
});

describe('eslint-config-prettier is applied last to turn formatting rules off', () => {
  // unicorn enables unicorn/no-nested-ternary; prettier turns it off. If the
  // prettier tail were dropped or reordered, this would resolve back to 'error'.
  it.each(['.', './typescript', './browser', './react', './next'])(
    'disables a unicorn formatting rule in the %s export',
    async (subpath) => {
      const config = await resolveConfig(subpath, FIXTURES.ts);

      expect(severityOf(config, 'unicorn/no-nested-ternary')).toBe('off');
    },
  );

  // The resolved-config check above can't see "prettier exactly once, last"
  // (ADR-0007): a duplicated or mid-chain prettier still resolves formatting
  // rules to off, so the same single-rule fact holds either way. This is the one
  // composition invariant resolved config provably can't distinguish, so assert
  // it structurally on the composed array — and catch the spread-a-terminated-
  // sibling mistake (which would land a second prettier reference) the composer
  // exists to prevent.
  it.each(STANDALONE_EXPORTS)('makes prettier the single, last layer of %s', (subpath) => {
    const config = defaultConfigOf(subpath);

    expect(config.at(-1)).toBe(eslintConfigPrettier);
    expect(config.filter((layer) => layer === eslintConfigPrettier)).toHaveLength(1);
  });
});

const OUR_PREFIX = `${BLOCK_NS}/`;

// Dedupe by identity: a block reused across arrays (graphql's shared
// `graphql/setup`; a `*Layers` export also spread into its default) is one
// block, not a collision.
const distinctBlocksOf = (subpath) => [...new Set(configBlocksOf(subpath))];

describe('every composed block carries a name (#122)', () => {
  // A block's `name` is tooling-visible (`eslint --inspect-config`, error
  // messages) but never enters the resolved config — so, like "prettier last"
  // above, this is asserted structurally on the composed array, not via
  // calculateConfigForFile.
  it.each(TESTED_EXPORTS)('leaves no unnamed block in %s', (subpath) => {
    for (const block of distinctBlocksOf(subpath)) {
      const label = `block keys: ${Object.keys(block).join(', ')}`;

      expect(typeof block.name, `unnamed ${label}`).toBe('string');
      expect(block.name.length, `empty name on ${label}`).toBeGreaterThan(0);
    }
  });

  it.each(TESTED_EXPORTS)('keeps our block names unique within %s', (subpath) => {
    // Scoped to our prefix: upstream spreads legitimately repeat a name
    // (typescript-eslint/base ships in both recommended and stylistic). Two
    // distinct blocks sharing one of our slugs is the copy-paste bug to catch.
    const ours = distinctBlocksOf(subpath)
      .map((block) => block.name)
      .filter((name) => name?.startsWith(OUR_PREFIX));

    expect(new Set(ours).size).toBe(ours.length);
  });
});
