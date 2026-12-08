# Getting Started with Storybook: A Practical Guide

This guide is designed for anyone who has never used Storybook. By the end, you will know how to launch it, understand the repository structure, write a story, and resolve the most common errors.

## 1. What Storybook Is and What It Does Here

Storybook is an application that renders each component **in isolation**, without needing to build a full page. Each state of a component is written as a **story** (an example with specific values).

In this repository, it serves three purposes:

1. **View and manually test** elements (`blk-input`, `blk-control`, etc.) using a controls panel to change their attributes without touching code.
2. **Document** their API: attributes, events, CSS variables, etc.
3. **Visually inspect** what unit tests cannot see: appearance, focus states, and screen sizes.

Storybook is used here **strictly as a demo and documentation tool**. Tests live inside each package (`packages/<pkg>/test`) and do not depend on Storybook.

We use **Storybook 11**. Its main new feature for web components is that it reads `custom-elements.json` (each package's "manifest") and automatically builds the controls panel from it. Previously, only properties appeared; now slots, events, CSS variables, parts, states, and methods appear too.

## 2. First Launch

```sh
npm install                          # run once at the root of the repo
npm run storybook                    # starts the server at http://localhost:6006
```

Storybook 11 no longer opens the browser automatically: open that URL manually (or append `-- --open` to the command).

You will see a sidebar listing the elements. Pick a story and try:

- **Docs** (first entry under each element): the table containing its full API and all its stories together.
- **Controls** (bottom panel): change `label`, `required`, `disabled`, etc., and the element updates live.
- **Actions**: displays the events fired by the element (if the story requests them with `fn()`, see section 6).

## 3. Repository Map

```
.storybook/
  main.ts            ← main configuration (where stories and manifests live)
  preview.ts         ← global settings for all stories
packages/<package>/
  stories/
    <element>.stories.ts    ← stories for that element
    tsconfig.json           ← lets TypeScript and ESLint understand story files
packages/blk-input/stories/
  inspector.ts              ← helpers shared by the Inspector stories (section 9)
  custom-elements.json      ← manifest (GENERATED, never edit manually)
```

There is **a single Storybook at the root** that displays the five packages that define elements. `blk-mixin-element-internals` defines none, so it has no stories.

## 4. Anatomy of a Story

Here is a simplified real-world example from `packages/blk-input/stories/blk-input.stories.ts`:

```ts
import type {Meta, StoryObj} from '@storybook/web-components-vite';
import '@blockquote-playground/blk-input/blk-input.js'; // registers <blk-input>

const meta: Meta = {
  title: 'blk-input/blk-input', // path in the sidebar
  component: 'blk-input', // element tag: controls are derived from here
  args: {label: 'Name'}, // default values for ALL stories in this file
};

export default meta;
type Story = StoryObj;

export const Default: Story = {}; // uses only the args from meta

export const Required: Story = {
  args: {label: 'Email', type: 'email', required: true}, // overrides or adds args
};
```

Key takeaways:

- **`meta`** describes the component. It is the `export default`.
- **Each `export const` is a story.** The export name becomes the title (`Required` → "Required").
- **`args`** are the values passed to the element. They match what you see in the Controls panel.
- You don't need to write a `render` function: Storybook creates the element and applies each arg based on its key (section 5).

## 5. How Controls Are Populated: The Manifest

Storybook does not inspect your TypeScript code at random. It reads **`custom-elements.json`**, which the `cem analyze` tool generates from the class's **JSDoc comments**. Therefore:

> **If something doesn't appear in Controls, it almost always means its JSDoc is missing or you haven't regenerated the manifest.**

Which comment generates which row in Controls:

| In the class (JSDoc)       | Row in Controls      | Arg key                      |
| -------------------------- | -------------------- | ---------------------------- |
| `@property` / `@attribute` | Attribute / property | plain name: `label`          |
| `@cssprop [--x=value]`     | CSS variable         | `--x`                        |
| `@slot name`               | Slot                 | `name-slot` (`default-slot`) |
| `@fires name`              | Event                | `name-event`                 |
| `@csspart name`            | Shadow part          | `name-part`                  |
| `@cssState name`           | CSS state            | `name-state`                 |
| public methods             | Method               | `name-method`                |

Example in `BlkInput.ts`:

```ts
/**
 * @fires validation - Event carrying the current ValidityState.
 * @cssprop [--input-element-outline-color=#79747e] - Outline color.
 */
export class BlkInput extends ... {}
```

After changing a JSDoc comment, regenerate:

```sh
npm run analyze     # updates custom-elements.json and the package README
```

**Never edit `custom-elements.json` manually**: it gets overwritten.

### How Each Arg Is Applied

The default renderer decides what to do based on the key:

| Key                          | What it does                                                  |
| ---------------------------- | ------------------------------------------------------------- |
| `--name`                     | inline CSS variable on the element                            |
| element property             | assigns the property                                          |
| attribute (not a property)   | `setAttribute` (`true` sets empty string, `false` removes it) |
| `name-event` with a function | event listener for `name`                                     |
| `name-slot`, `default-slot`  | injects that HTML into the slot                               |
| `name-part`, `name-state`    | `::part()` / `:state()` rule scoped only to that story        |

Example combining several types at once:

```ts
export const Themed: Story = {
  args: {
    label: 'Name',
    '--input-element-outline-color': 'tomato',
    'default-slot': '<span>content</span>',
  },
};
```

## 6. Events and `fn()`

To log an event in the **Actions** panel, pass `fn()` as an arg with the `-event` suffix:

```ts
import {fn} from 'storybook/test';

export const Checkbox: Story = {
  args: {type: 'checkbox', 'change-event': fn(), 'validation-event': fn()},
};
```

Without `fn()`, the default renderer **does not** attach a listener for the event.

## 7. Writing a New Story, Step by Step

Example: you want a "disabled" story for `blk-input`.

1. Open `packages/blk-input/stories/blk-input.stories.ts`.
2. Add at the bottom:
   ```ts
   export const Disabled: Story = {
     args: {label: 'Name', disabled: true},
   };
   ```
3. Save. Storybook auto-reloads; you will see **Disabled** in the sidebar.
4. Check that it looks right and that the controls work.
5. Run formatting and linting: `npm run lint`.

For a **brand-new element**, also do the following:

1. Create `packages/<package>/stories/<element>.stories.ts`.
2. Copy `stories/tsconfig.json` from another package (if the package doesn't have `customConditions: ["workspaces"]` in its `tsconfig.json`, add it to the stories one). If the stories import the shared Inspector helpers from `packages/blk-input/stories/inspector.ts`, set `"rootDir": "../.."` in that tsconfig, as `blk-control` does: the helper lives outside the package.
3. Add `storybook` as a devDependency of the package, with the **same version range** as the root `package.json` (`npm i -D storybook@^<version> -w @blockquote-playground/<package>`), because ESLint requires imported packages to be declared.
4. In the package's `eslint.config.js`, add `` `**/stories/**/*.${fileTypes}` `` to the `devDependencies` list of the `import-x/no-extraneous-dependencies` rule.
5. Ensure the package's manifest is listed in `customElementsManifest` inside `.storybook/main.ts`.

## 8. Addons: Viewport, Backgrounds, Accessibility, and Pseudo-States

Storybook's toolbar and panels are extended with addons. These are the ones we use:

| Addon         | Where it comes from             | Purpose                                                   |
| ------------- | ------------------------------- | --------------------------------------------------------- |
| Docs          | `@storybook/addon-docs`         | **Docs** page per element: manifest API and stories       |
| Direction     | `preview.ts` (not an addon)     | Toggle between LTR and RTL from the toolbar               |
| Viewport      | Storybook core (built-in)       | Preview the element at mobile, tablet, and desktop sizes  |
| Backgrounds   | Storybook core                  | Preview the element over light or dark backgrounds        |
| Accessibility | `@storybook/addon-a11y`         | Audit WCAG 2.0, 2.1, and 2.2 AA compliance with axe-core  |
| Pseudo-states | `storybook-addon-pseudo-states` | Force `:hover`, `:focus`, `:active`, etc. without a mouse |

They are registered in `.storybook/main.ts` (`addons`) and configured in `.storybook/preview.ts`.

### Docs

`tags: ['autodocs']` in `preview.ts` generates a **Docs** page for each component (each `meta`). A story file opts out with `tags: ['!autodocs']` in its `meta`, as the Inspector stories do (section 9). Tables come from the manifest, so the same rules as Controls apply (section 5). Any JSDoc comment placed above a story becomes its description. Code snippets are static: they do not update when you adjust controls.

### Direction (LTR / RTL)

The **Direction** toolbar button sets `dir="rtl"` on the document. Elements use CSS logical properties (`inset-inline`, `padding-inline`, etc.), and this is how you verify that the indicator, label, and messages flip sides properly.

### Accessibility

Open a story and check the **Accessibility** panel. It has three tabs: **Violations** (failures), **Passes** (passing rules), and **Incomplete** (items requiring manual review). By default, it audits WCAG 2.0 and 2.1 levels A and AA; in `preview.ts` we also enable `wcag22aa` and best practices.

Key things to know based on our testing in Chromium:

- **It pierces the Shadow DOM.** For example, it flags an unlabeled `<blk-input>` as a critical `label` failure on the internal `<input>`.
- **It does not understand `referenceTarget`.** If `<blk-input-reference-target>` has an external `<label for>`, axe reports a missing label even though Chromium's actual accessibility tree resolves the accessible name properly. This is a false positive. The `ReferenceTargetExternalLabel` story disables only the `label` rule and explains why in a comment. To inspect the real accessible name, use Chromium DevTools: the **Accessibility** tab, or **Elements** → **Accessibility**.
- **A `placeholder` with text masks a missing label.** axe accepts it as an accessible name, which is why label-testing stories omit placeholders.
- **It only audits what is rendered.** That is why separate stories exist for every state (`Invalid`, `Disabled`, `ReadOnly`, `FieldsetDisabled`, `RadioGroup`, etc.). Error stories force `invalid` via an arg because in real usage errors only appear after user interaction; `play` functions are not used to simulate it.
- **An unlabeled story is expected to fail.** `MissingLabel` exists intentionally to verify that the panel works.
- To disable a rule for a single story: `parameters: {a11y: {config: {rules: [{id: 'label', enabled: false}]}}}`. Do not disable it globally in `preview.ts`.

### Pseudo-States

Enabled per story via the `pseudo` parameter:

```ts
export const Hover: Story = {
  parameters: {pseudo: {hover: true}},
};
```

Verified: it works with our elements even though styles live inside the shadow root. In `blk-input`, the `Hover` story changes the field border without hovering with a mouse. Supported states are `hover`, `active`, `focus`, `focus-visible`, `focus-within`, `visited`, `link`, and `target`. If it ever causes issues, remove the addon from `main.ts`.

## 9. Inspector Stories: Host vs Native Control

`blk-input` → **Inspector** and `blk-control` → **Inspector** are not API examples. Each element keeps two sources of truth, the host (`ElementInternals`) and a native `<input>`, and these stories make visible whether they agree. They are demos for checking things by hand, not tests (section 11).

| Story                               | What it shows                                                                                                                                                                                                                                                              |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HostVsNative` (both elements)      | A live table: the host, its native `<input>` and what the form would submit (`FormData`). A **red row is a bug**: the host and the native control disagree.                                                                                                                |
| `EventTimeline` (`blk-control`)     | Every listener on the path of one `change`, each run of Lit's `updated()` and the `validation` event, in order. Click the checkbox, then press the `nativeControl.click()` button: in a real click Lit updates between listeners; from script, only after the whole event. |
| `ErrorPolicyVsNative` (`blk-input`) | `blk-input` next to a native `<input>`: when each one shows its error. Here a **red row is not a bug**: it marks where the component's policy differs from `:user-invalid` on purpose (see `AGENTS.md`).                                                                   |

- Each story lists on screen the scenarios worth trying (typing `-` in a number field, a partly typed date, a `form` attribute pointing to another form, an ancestor that stops `change`…). They have no Docs page, so instructions go in the story itself, not in a JSDoc comment.
- The table, the styles and the live refresh are shared from `packages/blk-input/stories/inspector.ts`.

## 10. Common Errors

| Symptom                                                      | Likely Cause                                                             | Solution                                                  |
| ------------------------------------------------------------ | ------------------------------------------------------------------------ | --------------------------------------------------------- |
| Controls panel is empty or incomplete                        | Missing JSDoc or outdated manifest                                       | Add JSDoc comments and run `npm run analyze`              |
| A legacy `argTypes` or `render` "does nothing"               | Using the key without its suffix (`'my-change'`)                         | Use `'my-change-event'`, `'actions-slot'`, `'label-part'` |
| A decorator fails when calling element methods               | The renderer returns a `DocumentFragment` with the element as last child | Read `result.lastElementChild`                            |
| A lazily registered element ignores controls                 | Cannot be inspected prior to rendering                                   | Import the element at the top of the story file           |
| `git commit` rejected by commitlint                          | Commit body lines exceed 100 characters                                  | Shorten the commit message lines                          |
| `'storybook' should be listed in the project's dependencies` | The package does not declare `storybook`                                 | See step 3 under "brand-new element"                      |

## 11. Things to Keep in Mind

- **Keep one version everywhere.** `storybook` and the `@storybook/*` packages use the same range (`^11.0.3`) in the root `package.json` and in every package; upgrade them all together. If something strange isn't explained by our code, check the Storybook repository issues before spending hours debugging.
- `setCustomElementsManifest()` is **deprecated** and is not used in this repo.
- **There are no tests in Storybook**—neither functional (`play`, Vitest addon) nor visual. `fn()` is imported from `storybook/test`, but only as a spy feeding the Actions panel.
- Element behavior rules (showing errors only on "user validity", accessible naming, `referenceTarget`, etc.) are documented in `AGENTS.md`. Stories must not bypass them.

## 12. Command Cheat Sheet

| Command                   | Purpose                                             |
| ------------------------- | --------------------------------------------------- |
| `npm run storybook`       | Starts Storybook at `localhost:6006`                |
| `npm run build-storybook` | Builds the static output into `storybook-static/`   |
| `npm run analyze`         | Regenerates `custom-elements.json` and README files |
| `npm run lint`            | Runs ESLint, Prettier, and Stylelint (auto-fixes)   |

## 13. Minimal Glossary

- **Story**: an example of a component with specific values.
- **Args**: the values passed to the component; shown in the Controls panel.
- **Meta**: the component description (the `export default` of a story file).
- **Controls / Actions**: Storybook panels for tweaking values and inspecting events fired by the element.
- **CEM / manifest** (`custom-elements.json`): standard-format description of the element's API.
- **JSDoc**: `/** … */` comments with tags (`@fires`, `@cssprop`, etc.) used to generate the manifest.
