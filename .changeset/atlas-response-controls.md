---
"@xyd-js/core": patch
"@xyd-js/components": patch
"@xyd-js/atlas": patch
"@xyd-js/documan": patch
"@xyd-js/plugin-docs": patch
---

Response statuses in a dropdown, and content-type switches shown from a minimum.

- **`atlas.responses.statuses: "dropdown"`** picks a response's status in a dropdown in the response code's header, before its content types, instead of the row of tabs above the code. `"tabs"` stays the default.
- **`atlas.contentTypes`** governs every content-type switch of an operation: a request body's and a response's, in the definitions and in the examples.
  - `{ "min": 2 }` shows a switch only when there are at least two content types to pick from, so a lone `application/json` is not shown.
  - `false` hides them all.
  - Shown always by default.
- `@xyd-js/components`:
  - `CodeSample` takes `codeControls`, control(s) in the code's header before the language tabs;
  - `CodeSample` takes `languagesMin`, the fewest languages the switcher shows with;
  - a `CodeSelect` dropdown for such controls, drawn like the language dropdown.
