---
'@benhigham/eslint-config': patch
---

Drop the seven `vitest/padding-around-*` rules. `eslint-config-prettier` 10.2.0
turns them off as formatting rules, so they already had no effect for consumers
who resolve to that version.
