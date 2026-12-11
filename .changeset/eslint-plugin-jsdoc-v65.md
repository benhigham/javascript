---
'@benhigham/eslint-config': minor
---

Update `eslint-plugin-jsdoc` to v65. No rules are added or removed, but
`jsdoc/informative-docs` now also checks interface members, type literals, and
`#private` members, which may surface new errors in a consumer's CI. Several
false positives and autofix bugs are also fixed.
