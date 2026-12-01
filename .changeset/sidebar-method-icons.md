---
"@xyd-js/core": patch
"@xyd-js/atlas": patch
"@xyd-js/plugin-docs": patch
"@xyd-js/documan": patch
---

Atlas settings, and sidebar method icons for API reference pages.

- **A new `atlas` settings section** holds how the API reference pages render. Its first setting is `atlas.sidebar.methods`.
- **`atlas.sidebar.methods: "icon"`** shows an operation's HTTP method as an icon before its title, instead of the badge after it: an arrow in a tinted square, ↙ for a read (`GET`, `HEAD`, `OPTIONS`), ↗ for a write (`POST`, `PUT`, `PATCH`), × for `DELETE`, `</>` for any other method. The current page's row has a filled square. `"badge"` stays the default.
- The icons take each method's badge colors (`--oas-method-<method>-color`, `-bg`, `-color--active`, `-bg--active`, and `other` for any other method). The square's size, radius and gap are `--xyd-method-icon-size`, `--xyd-method-icon-radius` and `--xyd-method-icon-gap`.
- The method's name stays in the row's text for screen readers and shows on hover.
- **Fix:** a page whose `openapi` frontmatter names a source with no operation no longer shows the source's path as a method badge.
- **Fix:** the bun engine emitted every `theme.head` entry of the site's twice (a stylesheet linked twice, an analytics script run twice). Each entry is now emitted once.
