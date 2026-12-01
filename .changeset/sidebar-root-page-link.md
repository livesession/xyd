---
"@xyd-js/framework": patch
"@xyd-js/ui": patch
---

A sidebar entry for the root page links to the site's root.

- An entry for the root page (`index`, e.g. an "Introduction" row above generated API sections) linked to `/index`, which is never the current path, so its row never showed as the current one on the landing page. It now links to `/` (the sidebar row, the previous / next links and an asToc host), as a tab's link already did, and the sidebar marks it current at the site's root.
- The sidebar keeps `/` as a link. It trimmed every trailing slash, so `/` was left with no link at all.
