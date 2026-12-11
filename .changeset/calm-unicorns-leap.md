---
'@benhigham/eslint-config': major
---

Update `eslint-plugin-unicorn` from v75 to v80. The `recommended` preset gains 24 new error-level rules, which may surface new errors in a consumer's CI. The ESLint (`>=10.4`) and Node.js floors are unchanged.

Autofixable:

- `unicorn/no-invalid-url-protocol-comparison`
- `unicorn/no-leading-empty-lines`
- `unicorn/prefer-escaped-irregular-whitespace`
- `unicorn/prefer-literal-ascii`
- `unicorn/prefer-promise-static-methods`
- `unicorn/prefer-regexp-exec`
- `unicorn/prefer-short-escape-sequences`
- `unicorn/require-spread-parentheses`

Not autofixable:

- `unicorn/no-conflicting-constraints`
- `unicorn/no-incomplete-accessor-override`
- `unicorn/no-ineffective-csp-directives`
- `unicorn/no-invalid-boolean-attribute-value`
- `unicorn/no-invalid-dom-token`
- `unicorn/no-invalid-integrity`
- `unicorn/no-invalid-intl-options`
- `unicorn/no-invalid-property-descriptor`
- `unicorn/no-invalid-response-options`
- `unicorn/no-invalid-style-set-property`
- `unicorn/no-invalid-temporal-arithmetic`
- `unicorn/no-prevent-default-in-passive-listener`
- `unicorn/no-unsafe-json-serialization`
- `unicorn/no-url-in-search-params`
- `unicorn/prefer-options-parameter` — where a signature is dictated by someone else, or the function is public API, prefer a disable comment to changing it.
- `unicorn/require-text-decoder-streaming`

Existing rules may also report more: many used to skip code containing comments, and type inference has improved.

Two more rules were added to the preset upstream but are disabled here. Re-enable the second locally if you want it:

- `unicorn/no-asterisk-prefix-in-documentation-comments` strips the leading `*` that `jsdoc/require-asterisk-prefix` adds back, so `--fix` never settles.
- `unicorn/no-unnecessary-parameters` flags any parameter whose callers all pass the same value, which penalizes small general-purpose helpers.

`unicorn/no-async-promise-finally` is no longer enabled. Eleven CSS rules, such as `unicorn/no-duplicate-css-selectors`, moved to `eslint-cssicorn`; this config never enabled them, but remove any override that names one.
