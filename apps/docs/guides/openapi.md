---
title: OpenAPI
icon: docs:openapiinitiative
tocCard: 
    - link: http://apidocs-demo.xyd.dev/
      title: API Docs Demo
      description: Interactive demo of OpenAPI features
      icon: globe

    - link: https://github.com/xyd-js/examples/tree/master/openapi
      title: OpenAPI Samples
      description: Learn how to setup OpenAPI pages
      icon: docs:github

    - link: https://github.com/xyd-js/examples/tree/master/atlas-only
      title: API Reference Only
      description: Build the reference alone, under a prefix
      icon: docs:github
---

# OpenAPI
:::subtitle
Reference OpenAPI endpoints in your docs pages
:::

To describe your endpoints with OpenAPI, make sure you have a valid OpenAPI document in either JSON or YAML format that follows the OpenAPI specification. 

:::callout
Your document must follow OpenAPI specification 3.0+.
:::

## Configuration Quickstart
The fastest way to get started with OpenAPI is to add an `openapi` field to `api` in the [`settings`](/guides/settings) file. 
This field can contain either the relative path to an OpenAPI document in your docs or the URL of a hosted OpenAPI document.

:::tabs{kind="secondary"}
1. [docs.json](routing=docs.json)
    ```json
    {
        // ... rest of settings
        "api": {
            "openapi": {
                "source": "./api/rest/openapi.yaml",
                "route": "docs/api/rest"
            }
        },
    }
    ```

2. [OpenAPI](routing=openapi)

    You can also manage routing directly from OpenAPI spec:

    :::steps
    1. define `openapi` in `docs.json`:

      ```json
        {
            // ... rest of settings
            "api": {
                "openapi": "./api/rest/openapi.yaml"
            },
        }
      ```

    2. then define `route` in [`x-docs`](/guides/openapi#x-docs-extension) extension: 

    ```yaml
    x-docs:
      route: "docs/api/rest"
      sidebar:
      # ...
    ```
    :::
:::

This will create a new route based on your OpenAPI specification at `docs/api/rest/*`.

:::callout
You can also use URL-based paths to OpenAPI spec instead of local files.
:::

## Multi Spec Configuration
Creating multi API specs for more advanced use cases is also possible:

:::tabs{kind="secondary"}
1. [docs.json](multi=docs.json)

    ```json
    {
        // ... rest of settings
        "api": {
            "openapi": [
              {
                "source": "./api/rest/openapi.yaml",
                "route": "docs/api/rest"
              },
              {
                "source": "./api/webhooks/openapi.yaml",
                "route": "docs/api/webhooks"
              }
            ]
        }
    }
    ```

2. [OpenAPI](multi=openapi)

    ::::steps
    1. define multiple `openapi` in `docs.json`
      ```json
      {
          // ... rest of settings
          "api": {
              "openapi": [
                "./api/rest/openapi.yaml",
                "./api/webhooks/openapi.yaml"
              ]
          },
      }
      ```

    2. then define `route` in [`x-docs`](/guides/openapi#x-docs-extension) extension for each OpenAPI file: 
      :::code-group
        ```yaml api/rest/openapi.yaml
        x-docs:
          route: "docs/api/rest"
          sidebar:
          # ...
        ```

        ```yaml api/webhooks/openapi.yaml
        x-docs:
          route: "docs/api/webhooks"
          sidebar:
          # ...
        ```
      :::

    ::::

3. [docs.json + name keys](multi=docs.json-named)

    :::callout
    This method is still in experimental stage.
    :::

    ```json
    {
        // ... rest of settings
        "api": {
            "openapi": {
                "rest": {
                  "source": "./api/rest/openapi.yaml",
                  "route": "docs/api/rest"
                },
                "webhooks": {
                  "source": "./api/webhooks/openapi.yaml",
                  "route": "docs/api/webhooks"
                }
            }
        },
    }
    ```
:::

Thanks to this configuration, you'll have two routes: `docs/api/rest/*` and `docs/api/webhooks/*`.

## API Reference Only

You don't need a docs site to publish an API reference. Point `xyd` at the document itself and it renders the reference alone — one page per operation and one per schema, no docs content:

```bash
xyd build ./openapi.yaml
```

The document can be `.yaml`, `.yml` or `.json` (and `.graphql` for a GraphQL schema). `xyd dev ./openapi.yaml` serves the same site locally, and the build is a static site at `.xyd/build/client`, exactly like a regular `xyd build`.

A `docs.json` next to the document is optional. When present it is merged over the defaults (the `gusto` theme, search off), so it is the place for a `theme`, or for `advanced.basename` to [mount the reference under a prefix](#hosting-under-a-prefix).

### The Landing Page

`index.md` (or `index.mdx`) in the project is the landing page. Without one, xyd synthesizes a page from the document's `info.title` and `info.description` — the project directory stays untouched.

### Hosting Under A Prefix

To serve the reference at a path such as `/docs` instead of the site root, set `advanced.basename`:

```json
{
    "advanced": {
        "basename": "/docs"
    }
}
```

Every link, raw file (`llms.txt`, the `.md` twins) and asset URL then carries the prefix, and the build writes the whole site under `.xyd/build/client/docs/`:

```text
.xyd/build/client/docs/
├── index.html              the landing page
├── getBookByTitle.html     one per operation (its operationId), with a .data and a .md twin
├── objects/Book.html       one per schema
├── llms.txt
├── assets/                 hashed js/css/fonts, referenced as /docs/assets/*
└── __spa-fallback.html     the SPA shell for paths that were not prerendered
```

That directory is self-contained: mount it at the prefix with any static file server that resolves clean URLs (`/docs/getBookByTitle` → `getBookByTitle.html`, `/docs/` → `index.html`), or copy it into a larger site at that path. The Vite `base` follows the basename automatically; set `advanced.vite.base` yourself to serve the assets from somewhere else — then they stay at the client root for your own pipeline.

:::callout
A complete project is in the [atlas-only example](https://github.com/xyd-js/examples/tree/master/atlas-only).
:::

## API Docs Generation Guides

- The generator automatically creates documentation based on your OpenAPI specification
- Uses [OpenAPI tags](https://swagger.io/docs/specification/v3_0/grouping-operations-with-tags/) to create logical groups of endpoints
- Generates clean URLs from [`operationId`](https://swagger.io/docs/specification/v3_0/paths-and-operations/#operationid) when available
- Organizes endpoints by path when no tags are specified
- Groups related schemas with their endpoints
- Links response schemas to their corresponding endpoints

:::callout
All defaults can be overridden using the [`x-docs`](/guides/openapi#x-docs-extension) extension
:::

### Tag Groups And Display Names

Two extensions other OpenAPI renderers already read shape the generated sidebar, with no option to turn on: the document's `x-tagGroups` groups the tags' groups into sections, and a tag's `x-displayName` is the label of its groups:

```yaml
tags:
  - name: pets
    x-displayName: Pets
  - name: store
    x-displayName: Store
  - name: audit
    x-displayName: Audit log
  - name: users
x-tagGroups:
  - name: Core
    tags: [store, pets]
  - name: Admin
    tags: [users]
```

```
Core               ← a section: a static header
  Store ▸          ← its groups, in the tag group's order, each one folded
  Pets ▸             until opened, or until one of its pages is the current one
Audit log          ← a tag in no tag group keeps its place
  List audit events
Admin
  users ▸          ← a tag without a display name keeps its name
Objects ▸
  Money
  Pets ▸           ← the object pages' sub-groups take the display names too
  Store ▸
```

- **Sections.** A section takes the place of the first of its groups and lists them in the order of its `tags`. A group can sit in one section only: the first tag group that lists it wins. A tag in no tag group keeps its place, so no page is ever hidden, and the `Objects` group is not a tag: it stays last. A tag group that lists no existing group adds no section. A tag group named like a group that keeps its place (its name or its display name) is skipped, so no two top-level groups share a name, and a tag group that repeats an earlier one's name is skipped too.
- **The groups inside a section are nested groups.** Each one is a toggle: it starts folded, opens on a click, or when one of its pages is the current one, and several can be open at once. The section header itself is static, like any top-level group.
- **Display names.** Every generated group named after a tag takes the tag's `x-displayName`, at any depth: the groups inside a section, a group left in place and the sub-groups of `Objects`. A section's own name is used as written.
- **What stays the same.** Page paths, links and the tags themselves do not change; only the sidebar does. A document with an [`x-docs.sidebar`](/guides/openapi#navigation-customization) keeps its own navigation, and a document without either extension gets the sidebar it always had.

:::callout
Section headers follow the theme's group-header case: uppercase by default. `theme.appearance.sidebar.groupCase: "none"` shows them as written.
:::

### Methods In The Sidebar

An operation's row shows its HTTP method after the title, as a badge (`GET`, `POST`, `DEL`). `atlas.sidebar.methods: "icon"` shows it as an icon before the title instead: an arrow in a tinted square, filled on the current page's row. `atlas` holds the settings of how the API reference pages render.

```json
{
  "atlas": {
    "sidebar": {
      "methods": "icon"
    }
  }
}
```

| Method | Icon |
|---|---|
| `GET`, `HEAD`, `OPTIONS` | ↙ a read: data comes to you |
| `POST`, `PUT`, `PATCH` | ↗ a write: data goes out |
| `DELETE` | × |
| any other | `</>` |

Each method keeps the colors of its badge (the `--oas-method-<method>-color`, `-bg` and, on the current row, `-color--active` and `-bg--active` tokens; `other` for any other method). The square's size, corner radius and gap to the title are `--xyd-method-icon-size`, `--xyd-method-icon-radius` and `--xyd-method-icon-gap`. The method's name stays in the row's text for screen readers, and shows on hover.

### Response Statuses And Content Types

An operation's examples show its responses one status at a time, picked in a row of tabs above the response's code, and each status's content types (`application/json`, …) as tabs in the code's header. Two `atlas` settings change that:

```json
{
  "atlas": {
    "responses": {
      "statuses": "dropdown"
    },
    "contentTypes": {
      "min": 2
    }
  }
}
```

- **`atlas.responses.statuses`**: `"tabs"` (the default) or `"dropdown"`. With the dropdown the statuses are picked in the response code's header, before its content types.
- **`atlas.contentTypes`**: every content-type switch of an operation: a request body's and a response's, in the definitions and in the examples.
  - `{ "min": 2 }` shows a switch only when there are at least two content types to pick from, so a lone `application/json` is not shown.
  - `false` hides them all; the first content type shows.
  - By default every switch shows.

## X-Docs Extension[maxTocDepth=3]

The `x-docs` extension provides additional configuration options to customize your API documentation beyond the standard OpenAPI specification. Use it to control sidebar structure, code snippets, and endpoint visibility.

### Navigation Customization

To make your OpenAPI documentation more organized and user-friendly, you can customize the navigation structure using the `x-docs` extension. This allows you to group endpoints and schemas into logical sections and control their URLs.

:::callout
Since xyd creates a sidebar by default based on tags and other OpenAPI Spec, `x-docs` gives you more control.
:::

You can define a complete navigation structure using the `sidebar` property in the `x-docs` extension:

```yaml [!scroll]
# ...
x-docs:
  route: docs/api-reference # or from docs.json
  sidebar:
    - group: API & Reference
      pages:
        - group: Endpoints
          pages:
            - group: Users
              path: users
              pages:
                - type: endpoint
                  key: GET /users
                  path: get

                - type: endpoint
                  key: GET /users/{userId}
                  path: userId

                - type: endpoint
                  key: createUserPostId # you can use operationId as well
                  path: posts/create

                - type: object
                  key: User
                  path: object
```

above example will create sidebar:

```md [descHead="Info" desc="<code>title</code> comes from generated OpenAPI spec and <code>route</code> from <code>docs.json</code>/<code>x-docs.route</code>."]
"API & Reference > Endpoints > Users":
    * [{title}]({route}/users/get)
    * [{title}]({route}/users/userId)
    * [{title}]({route}/users/posts/create)
    * [{title}]({route}/users/object)
```

::::details{kind="tertiary" label="Navigation Customization Details" title="Learn More"}
  #### Route
  The `route` property defines the base URL path for your API documentation. This is where all your API documentation pages will be served from.

  ```yaml
  route: "docs/api/rest"
  ```

  :::callout
  If you define `route` in `docs.json` it will overwrite the route in OpenAPI spec. 
  :::


  #### Type

  The `type` property in the sidebar configuration specifies what kind of content will be displayed. There are two main types:

  - `endpoint`: Used for API endpoints. The `key` can be either:
    - A path and method combination (e.g., `GET /users`)
    - An `operationId` from your OpenAPI spec

  - `object`: Used for schema definitions. The `key` should match the schema name in your OpenAPI spec

  Example:
  ```yaml
  x-docs:
    # ...
    pages:
      - type: endpoint
        key: GET /users

      - type: endpoint
        key: createUser

      - type: object
        key: User
  ```
  
  #### Path
  Adding a `path` for each of pages helps to create a clean and organized URLs in your API documentation. The path property determines the URL segment for each page in your documentation.

  For example:
  ```yaml
  x-docs:
    route: docs/api/rest # or from docs.json
    sidebar:
      - group: API & Reference
        pages:
          - group: Users
            path: users # it's route + `/users` for all child pages
            pages:
              - type: endpoint
                key: GET /users
                path: get # route + `/users/get`
              - type: endpoint
                key: GET /users/{userId}
                path: get-by-id # route + `/users/get-by-id`
  ```

  this configuration will generate URLs like:
  - `/docs/api/rest/users/get`
  - `/docs/api/rest/users/get-by-id`

  :::callout
  The final URL is constructed by combining the base route with the path segments from each level of the sidebar configuration.
  :::

::::


### Titles, Groups And Hidden Pages

Outside a full `sidebar`, the generated navigation is still adjustable page by page. On an operation, `x-docs.name` replaces the summary as the page title and sidebar label, `x-docs.group` places the page under another group than its first tag, and `x-docs.hidden: true` leaves it out of the navigation:

```yaml
paths:
  /widgets:
    post:
      operationId: createWidget
      summary: Create widget
      tags: [widgets]
      x-docs:
        name: Create a widget
  /internal/health:
    get:
      operationId: health
      x-docs:
        hidden: true
```

The same keys work on a component schema. That is how an object page gets a title and a resource group — the group whose endpoints return it — instead of the schema name alone:

```yaml
components:
  schemas:
    Widget:
      x-docs:
        name: The widget object
        group: widgets          # the `widgets` resource
      type: object
      properties: ...
    WidgetList:
      x-docs:
        hidden: true            # an envelope: no page
      type: object
      properties: ...
    Part:
      allOf:
        - $ref: '#/components/schemas/PartBase'
        - x-docs:               # a composition documents itself on a member
            name: The part object
            group: parts
          type: object
          properties: ...
```

| key | on an operation | on a component schema |
|---|---|---|
| `name` | the page title and sidebar label instead of the summary | instead of the schema name |
| `group` | the sidebar group instead of the first tag | the resource group the page belongs to (see the layouts below) |
| `hidden` | no page in the generated navigation | no page (envelopes, errors) |

The keys are read on the schema itself, else on the first `allOf` member that carries them. `hidden` applies to the generated navigation only: a `sidebar` is a complete enumeration and still shows a page it lists.

#### Where The Object Pages Go

The object pages sit in one of two layouts, picked with the `objectsLayout` option of the source. The default, `grouped`, keeps every object page under one `Objects` group, the last group of the sidebar, after every resource's endpoints: the schemas with no `group` come first, then one sub-group per resource group, in the order the resource groups appear above it (a group with no endpoints of its own, `parts` here, after the ones that have). The `Objects` group itself starts collapsed, with a toggle on its header, and so do the sub-groups inside it: each opens on a click, or when one of its pages is the current one, so the endpoints stay in view and the list of objects stays short:

```
widgets
  List widgets
  Create a widget
  Retrieve widget
Objects ▸            ← collapsed until opened, or until one of its pages is the current one
  PartBase
  widgets ▸          ← the sub-groups fold the same way
    The widget object
  parts ▸
    The part object
```

`objectsCollapsed: false` keeps the `Objects` group open like the resource groups above it (its sub-groups still fold):

```json [descHead="Tip" desc="The options take the advanced form of <code>api.openapi</code>; a plain path keeps the defaults."]
{
  "api": {
    "openapi": {
      "source": "./openapi.yaml",
      "options": { "objectsCollapsed": false }
    }
  }
}
```

The same fold is available to any top-level group of a hand-written sidebar: `{ "group": "Reference", "collapsed": true, "pages": [...] }` draws the toggle and starts the group collapsed.

The `per-area` layout nests an object page under an `Objects` sub-group of its own resource's group, after the endpoints, so each resource reads endpoints-then-objects; the schemas with no `group` keep the top-level `Objects` group, which stays open (there is nothing left to fold at the top level):

```json
{
  "api": {
    "openapi": {
      "source": "./openapi.yaml",
      "options": { "objectsLayout": "per-area" }
    }
  }
}
```

```
widgets
  List widgets
  Create a widget
  Retrieve widget
  Objects            ← collapsed until opened, or until one of its pages is the current one
    The widget object
parts
  Objects
    The part object
Objects
  PartBase
```

In both layouts the nested groups behave like any other nested sidebar group, and the `objectsGroup` option renames the `Objects` groups — the top-level one and the `per-area` sub-groups alike:

```json
{
  "api": {
    "openapi": {
      "source": "./openapi.yaml",
      "options": { "objectsGroup": "Types" }
    }
  }
}
```

#### Page Paths

Outside a `sidebar`, a page's path under the route is the `operationId` of the operation (a slug of the summary without one) and `objects/<Name>` for a component schema. An `x-docs.path` on the operation or the schema names the path outright — relative to the route, no leading slash:

```yaml
paths:
  /widgets/{widgetId}:
    delete:
      summary: Delete widget
      x-docs:
        path: widgets/remove        # the page is …/widgets/remove
components:
  schemas:
    Assembly:
      x-docs:
        group: assemblies
        path: assemblies/object     # the page is …/assemblies/object
```

The `operationPaths` option of the source decides how the pages without an `x-docs.path` are named. The default, `operation-id`, is the behaviour above. `title` derives the paths from the group and the title instead, so the URLs read like the sidebar — `widgets/create`, `widgets/parts/list`, `widgets/widget`:

```json [descHead="Tip" desc="The option takes the advanced form of <code>api.openapi</code>; a plain path keeps the default."]
{
  "api": {
    "openapi": {
      "source": "./openapi.yaml",
      "options": { "operationPaths": "title" }
    }
  }
}
```

- An operation becomes `<group>/[<sub-resource>/]<verb>`. The group is its `x-docs.group`, else its first tag, slugged. The verb is the first word of a *verb-first* summary, lowercased, a third-person "s" dropped ("Lists" → `list`). What remains of the summary — minus the function words (a, an, the, all, of, for, by, to, in, on, from, with) and the group's own noun, singular or plural — is the sub-resource, hyphenated. In the group `widgets`: "Create widget" → `widgets/create`, "List widget parts" → `widgets/parts/list`, "Retrieve part snapshot" → `widgets/part-snapshot/retrieve`, "Lists all widgets" → `widgets/list`. A summary that does not start with one of the known verbs ("Widget archival") and an operation without a group keep the `operationId`.
- A component schema becomes `<group>/<label>` with an `x-docs.group`, `objects/<label>` without one. The label is the schema's constant `object` value, verbatim (`widgets/widget`, `widgets/widget_part`), else the schema name in kebab-case (`PartSnapshot` → `widgets/part-snapshot`, `Color` → `objects/color`).

The known verbs: accept, activate, add, approve, archive, assign, attach, cancel, check, clear, clone, close, complete, confirm, copy, count, create, deactivate, decline, delete, detach, disable, download, duplicate, enable, execute, export, fetch, finalize, find, generate, get, import, invite, link, list, lock, mark, merge, move, open, patch, pause, preview, publish, query, read, refresh, regenerate, register, reject, release, remove, rename, reopen, replace, reset, resend, resolve, restore, resume, retrieve, retry, revoke, rotate, run, search, send, set, share, start, stop, submit, subscribe, suspend, sync, test, toggle, trigger, unarchive, unassign, unlink, unlock, unpublish, unsubscribe, update, upload, upsert, validate, verify, void.

Whatever decides the path, the sidebar labels and groups are unchanged, and every link to the page — its sidebar entry, a property's type link, a request or response root — follows it. Two pages at one path (two equal `x-docs.path`s, or two summaries that derive the same path) stop the build with an error that names both pages; give one of them an `x-docs.path`. A `sidebar` places the pages itself: an entry's own `path` wins over the page's `x-docs.path`, and an entry without one leaves the page where the keys above put it.

Schema links follow the page. A property typed by a component schema (a `$ref`, or an `allOf` with one member) links to that schema's page wherever the navigation put it — a `sidebar` that moves an object page under another path included — and keeps its own attributes behind *Show properties*. A property that references a schema without a page (hidden, or not listed by a `sidebar`) renders as plain type text, so a link never lands on a page that does not exist.

The type column names the schema it links to instead of saying `object`. The name is the schema's constant `object` value when it has one (`widget` for `object: { type: string, enum: [widget] }` — the "object type" convention), else the schema name (`Material`):

```yaml
components:
  schemas:
    WidgetList:
      properties:
        object: { type: string, enum: [list] }
        data:
          type: array
          items:
            $ref: '#/components/schemas/Widget'   # data: array of widget
    Slot:
      properties:
        widget:
          allOf: [{ $ref: '#/components/schemas/Widget' }]
          nullable: true                            # widget: widget | null
        material:
          $ref: '#/components/schemas/Material'     # material: Material
```

An array of a schema reads `array of widget`, a nullable one `widget | null`, and a schema without a page keeps its name as plain text. Only `object` gives way: a property typed by a scalar schema (a string alias) keeps its primitive type, and an enum its values. The name is independent of `x-docs.name`, which titles the page.

### Constants And Enums

A property that holds exactly one value — a single-value `enum`, or an OpenAPI 3.1 `const` — shows that value in the type column, the way the document writes it:

```yaml
object:
  type: string
  enum: [widget]
  description: The object type, always `widget`.
```

renders as `object` `"widget"`, with no list of possible values to expand. An enum with several values prints them inline (`"active" | "archived"`, `1 | 2 | 3` for a numeric one); past six values the column shows the first six and `…`, and the full list stays behind the row's *Show possible types* toggle.

### Request Code Snippets
You can also specify supported programming languages for request code snippets using `x-docs.codeLanguages`:
```yml
# ...
x-docs:
  codeLanguages:
    - javascript
    - python
    - java
```
this method generates code snippets based on specific request for defined languges.

### Code Samples
If you have a code snippet already and dont wan't a generic, autogenerated one you can use `x-codeSamples`:
```yaml [!scroll]
paths:
  /users:
    get:
      # ...
      x-codeSamples:
        - lang: bash
          label: List all users
          source: |
            curl -X GET https://api.example.com/users

        - lang: javascript
          label: List all users
          source: |
            const api = require('api-client');
            api.users.list();

        - lang: bash
          label: Get user by ID
          source: |
            curl -X GET https://api.example.com/users/123

        - lang: javascript
          label: Get user by ID
          source: |
            const api = require('api-client');
            api.users.get('123');
```

## SDK Code Samples

An operation page can show, beside the raw HTTP request (`Shell`), how the call reads in each SDK generated from the document — the usage sample, the method signature and the typed parameters — all driven by one language switcher. Two ways to get there:

- **`x-sdk` in the document** — a pipeline embeds the per-language samples once (`opensdk xsdk`) and xyd reads them from the document; the root `x-sdk.languages` lists the languages. Detected from the document, like `x-docs`, with no `docs.json` opt-in.
- **Generate at build** — `sdk: true` on an `api.openapi` entry runs the generators while the docs build.

```json
{
    "api": {
        "openapi": [
            {
                "source": "./openapi.yaml",
                "route": "docs/api",
                "sdk": { "languages": ["typescript", "python", "go"] }
            }
        ]
    }
}
```

`sdk.languages` picks the languages and their order in the switcher (`go`, `python`, `typescript`, `ruby`, `java`, `csharp`); `Shell` always comes first and is the default view. `sdk: true` shows all six in that default order. For a document that carries `x-sdk`, the list narrows the document's own `x-sdk.languages` and sets their order; without a list the document's order is kept.

The `Parameters` and `Returns` rows follow the SDK's own types, in the language's spelling (`[]Widget`, `Widget[]`, `List[Widget]`). A field typed by another type expands into that type's rows behind the same `Show properties` toggle the REST rows use — an array through its item type — with a self-referencing type rendered once per chain; a field typed by an enum or a union shows its values or its variants as `possible types`, the way the REST rows show them. A type that comes from a component schema links to that schema's page, the same page the REST rows link to (an `x-docs.path` is followed, a hidden schema has none); a type without a page — an inline object the generator named, a hidden schema — is plain text. The document carries the rows as `x-sdk.<lang>.types.nested` (`opensdk xsdk` 0.2.2 and later); an older `x-sdk` renders one level deep.

The reader's choice is one per site: it is stored in the browser under `xyd:sdk-language`, so every operation page opens on the same language. `?lang=<id>` in a page URL seeds it — `/docs/api/create-widget?lang=python` opens the Python view and remembers it — and the switcher writes the chosen language back to the URL, so a copied link carries it. Markdown code groups whose tabs are different languages follow the same choice: a `:::code-group` with a Python and a Go block on a guide page switches together with the reference, and picking a tab there switches the reference too. A group of one language, such as `npm | pnpm | yarn` install commands, keeps its own tab.

## Webhooks {label="Coming Soon"}
Support for OpenAPI webhook documentation is currently in development and will be available in the future.

## API Docs Demo
You can also check out our [interactive API Docs Demo](http://apidocs-demo.xyd.dev/) to see these features in action and experiment with different OpenAPI configurations in real-time.

## OpenAPI Samples
Learn [how to setup OpenAPI pages](https://github.com/xyd-js/examples/tree/master/openapi).
