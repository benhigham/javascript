# @benhigham/stylelint-config

## 3.0.0

### Major Changes

- [#188](https://github.com/benhigham/javascript/pull/188) [`da362aa`](https://github.com/benhigham/javascript/commit/da362aa317ff845337a5366a28ab8bb89f55e00f) - Require Stylelint 18, and raise the Node.js floor to `^22.22.2 || ^24.15.0 || >=26.0.0` (from `>=22.13.0`), which Stylelint 18 requires. Upgrade `stylelint` alongside this package, and see its [migration guide](https://github.com/stylelint/stylelint/blob/main/docs/migration-guide/to-18.md) for changes to custom rules, plugins, and the CLI.

  Updates `stylelint-config-standard-scss` to v18 and `stylelint-order` to v9. Two rules change:

  - `selector-no-deprecated` is now enabled, and may surface new errors for deprecated selectors such as `tt`, `::shadow`, and `:matches()`.
  - `declaration-block-single-line-max-declarations` is gone, because Stylelint 18 removed it. Delete any override or disable comment that names it.

  `stylelint --fix` now re-lints after fixing, so a redundant `&` that `csstools/use-nesting` writes is reported in the same run rather than the next one.

## 2.2.1

### Patch Changes

- [#138](https://github.com/benhigham/javascript/pull/138) [`e76b3c2`](https://github.com/benhigham/javascript/commit/e76b3c27d0c19e52aa27983baf960e87b96e0abc) - Fix `stylelint --fix` not converging for stylesheets that use `currentColor`. The inherited `value-keyword-case: lower` fixer rewrites `currentColor` to `currentcolor`, which the case-sensitive `ignoreValues` of `scale-unlimited/declaration-strict-value` no longer matched, leaving a standing error. Both casings are now listed in `ignoreValues`, so a single `--fix` pass reaches a clean, stable state.

## 2.2.0

### Minor Changes

- [#116](https://github.com/benhigham/javascript/pull/116) [`9421b13`](https://github.com/benhigham/javascript/commit/9421b1310b63ef45f62de19aefe6399932ae2cdb) - Modernize the browser-support and CSS Modules handling (ADR-0004); every change relaxes, so no previously-passing stylesheet newly fails:

  - Remove `stylelint-media-use-custom-media` (plugin, the `csstools/media-use-custom-media` rule, and the dependency): `@custom-media` is not Baseline at any floor and the Tailwind/PostCSS pipeline doesn't transpile it, so requiring it shipped dead `@media (--x)` rules.
  - Set `plugin/no-unsupported-browser-features` to `[true, { ignorePartialSupport: true }]` so it agrees with `plugin/use-baseline: newly` at the modern floor instead of contradicting it.
  - Complete the `*.module.{css,scss}` override so CSS Modules' `:global`/`:local` pseudos and `composes` property no longer fail lint (`selector-pseudo-class-no-unknown`, `property-no-unknown`).
  - Set `plugin/no-low-performance-animation-properties` to `[true, { ignore: 'paint-properties' }]`, so animating paint properties (color, box-shadow, ...) is no longer flagged; only layout-triggering properties are.

## 2.1.0

### Minor Changes

- [#89](https://github.com/benhigham/javascript/pull/89) [`adf9961`](https://github.com/benhigham/javascript/commit/adf9961eee2eef61045958b9b0c0dd15f0ed9a10) - Fix two rules that no longer exist in `stylelint-scss@7`, which were reported as `Unknown rule` on every linted file and never actually ran.
  - `scss/at-import-partial-extension` → `scss/load-partial-extension` (the rule was generalised from `@import`-only to all load directives; still configured as `'never'`).
  - `scss/max-nesting-depth` → core `max-nesting-depth` (the SCSS-plugin rule was removed in favour of stylelint core; still configured as `3`).

  **Heads up — two previously-inert checks now enforce:** because these rules were unknown, they did nothing on the published config. With the corrected names they are active, so a project may see new failures where its SCSS nests deeper than 3 levels, or carries file extensions in `@use`/`@forward`/`@import` partial paths. Resolve the reports, or override the rules locally if the stricter enforcement isn't wanted.

## 2.0.0

### Major Changes

- [#71](https://github.com/benhigham/javascript/pull/71) [`f571448`](https://github.com/benhigham/javascript/commit/f571448b96a0129c2358784e863c100b798cdb37) Thanks [@benhigham](https://github.com/benhigham)! - Drop `stylelint-no-indistinguishable-colors` and `stylelint-no-unresolved-module`.

  **Breaking changes for consumers:**
  - The rule `plugin/stylelint-no-indistinguishable-colors` (flags colors that
    are visually too close to distinguish) is no longer enforced. Consumers
    needing the check should install `stylelint-no-indistinguishable-colors`
    directly and re-add the plugin + rule in their own config.
  - The rule `plugin/no-unresolved-module` (validates `@import` / `@use` paths
    against `node_modules`) is no longer enforced. Consumers needing the check
    should install `stylelint-no-unresolved-module` directly and re-add the
    plugin + rule in their own config.

  **Why:** both plugins cap their stylelint peer-dependency at `^16`, while this
  config targets stylelint `^17`. Installs produced peer-dep warnings and the
  rules could not be reliably supported. No stylelint-17-compatible alternatives
  were available at the time of removal.

  **Side effect:** removing `stylelint-no-unresolved-module` eliminates its
  transitive `scss-parser` → `lodash` chain, the only consumer of full `lodash`
  in the install graph. The accompanying `lodash@<4.17.23` override in
  `pnpm-workspace.yaml` has been removed as it is no longer needed.

### Minor Changes

- [#77](https://github.com/benhigham/javascript/pull/77) [`3a6ddd1`](https://github.com/benhigham/javascript/commit/3a6ddd132a84cd4808830a3e2e77f44502667fbe) Thanks [@benhigham](https://github.com/benhigham)! - Refine unit allow-lists and nesting config:
  - `declaration-property-unit-allowed-list`: drop the `margin|padding` entry, narrow the `border|outline` pattern so only width-related properties are constrained to `px` — it still covers hyphenated longhands like `border-top-width` and `border-block-start-width` but excludes `border-radius` (and its `*-radius` longhands) and `outline-offset`, which can use other units. Also broaden `font-size` and `line-height` allowed units (line-height no longer accepts `none`).
  - `unit-allowed-list`: expand the global allow-list to cover modern length, viewport, container-query, grid, and angle units (`px`, `em`, `lh`/`rlh`, `ch`, `vmin`/`vmax`, `svw`/`svh`, `lvw`/`lvh`, `dvw`/`dvh`, `vi`/`vb`, `cqw`/`cqh`/`cqi`/`cqb`/`cqmin`/`cqmax`, `fr`, `turn`, `rad`, `dppx`) and drop the per-property `ignoreProperties` override.
  - `csstools/use-nesting`: use plain `'always'` by default and scope the SCSS syntax option to a new `**/*.scss` override.

### Patch Changes

- [#65](https://github.com/benhigham/javascript/pull/65) [`4a77d3d`](https://github.com/benhigham/javascript/commit/4a77d3d81e694b6b1e65ff422be44817d1f95a96) Thanks [@renovate](https://github.com/apps/renovate)! - Tighten `engines.node` to `>=22.13.0` to align with the floor required by `eslint-plugin-jsdoc@63` (a transitive dependency via `@benhigham/eslint-config`) and to match the baseline the broader ecosystem has converged on.

- [#69](https://github.com/benhigham/javascript/pull/69) [`1872192`](https://github.com/benhigham/javascript/commit/18721921b9f95f6d7c62aca2bed15cc86cc0c655) Thanks [@renovate](https://github.com/apps/renovate)! - Update `stylelint-order` to v8. No new default rules are enabled, but `stylelint --fix`
  now applies limited property sorting inside CSS-in-JS rule blocks containing
  interpolation; consumers may see new autofix output on styled-components / emotion code.

## 1.0.0

### Major Changes

- [#7](https://github.com/benhigham/javascript/pull/7) [`f640bcc`](https://github.com/benhigham/javascript/commit/f640bcce2466e683ce0f8ced1060dbb785f19dbe) Thanks [@benhigham](https://github.com/benhigham)! - Upgrade to Stylelint 17

  ### Breaking Changes
  - **Minimum Stylelint version is now 17.0.0** (previously 16.19.1)
  - **Removed `stylelint-selector-bem-pattern` plugin** — BEM enforcement is no longer included. If your project needs BEM validation, add `stylelint-selector-bem-pattern` directly.

  ### Changes
  - Upgraded `stylelint-config-standard-scss` to ^17.0.0
  - Upgraded `stylelint-high-performance-animation` to ^2.0.0
  - Upgraded `stylelint-declaration-block-no-ignored-properties` to ^3.0.0
  - Upgraded `stylelint-find-new-rules` to ^6.0.0 (dev dependency)
