---
'@benhigham/stylelint-config': major
---

Require Stylelint 18, and raise the Node.js floor to `^22.22.2 || ^24.15.0 || >=26.0.0` (from `>=22.13.0`), which Stylelint 18 requires. Upgrade `stylelint` alongside this package, and see its [migration guide](https://github.com/stylelint/stylelint/blob/main/docs/migration-guide/to-18.md) for changes to custom rules, plugins, and the CLI.

Updates `stylelint-config-standard-scss` to v18 and `stylelint-order` to v9. Two rules change:

- `selector-no-deprecated` is now enabled, and may surface new errors for deprecated selectors such as `tt`, `::shadow`, and `:matches()`.
- `declaration-block-single-line-max-declarations` is gone, because Stylelint 18 removed it. Delete any override or disable comment that names it.

`stylelint --fix` now re-lints after fixing, so a redundant `&` that `csstools/use-nesting` writes is reported in the same run rather than the next one.
