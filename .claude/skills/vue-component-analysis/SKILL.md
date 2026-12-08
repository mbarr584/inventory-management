---
name: vue-component-analysis
description: Analyze Vue 3 component structure and suggest performance and code-reuse optimizations. Use when asked to review, audit, or optimize .vue files in client/src.
---

# Vue Component Analysis

Analyze the target `.vue` file(s) (default: all of `client/src/views` and `client/src/components`).

## Checklist

1. **Structure**: script/template/style size, number of responsibilities, props/emits surface.
2. **Reactivity**: raw data in `ref`, derived data in `computed`; flag watchers or methods that should be computed; flag deep watchers and unneeded `reactive` wrapping.
3. **Template performance**: `v-for` keys must be stable ids (`sku`, `month`), never the index; no heavy expressions or function calls in templates; `v-if` vs `v-show` choice; `v-for` + `v-if` on the same element.
4. **Data fetching**: duplicate API calls, missing filter-driven refetch, unhandled errors, no loading state.
5. **Reuse**: duplicated markup, formatters (currency, dates), or chart code across views that should become a component or composable.
6. **Project conventions**: Composition API, `t()` for all strings, global filter bar respected, no `console.log`, no emojis in UI.

## Output

Per file: a short summary, then findings grouped by High / Medium / Low impact with `file:line`, the problem, and a concrete fix. End with a ranked list of the top 3 refactors (e.g. shared composables). Do not edit files unless asked.
