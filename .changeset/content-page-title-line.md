---
"@xyd-js/components": patch
"@xyd-js/themes": patch
---

A content page's header controls sit on its title's line.

- The `header` slot of the page context controls (`components.contextControls`) sat above a content page's title, on a row of its own; an API reference page already drew them on its title's line. When a content page opens with its h1, the controls now sit on that h1's line, at the end of the content's column, centered on the title's line. A long title wraps beside them, and on a narrow screen the title moves below them.
- A page that doesn't open with an h1 keeps the controls above its content.
