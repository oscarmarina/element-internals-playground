### `src/BlkTanstackPlayground.ts`:

#### class: `BlkTanstackPlayground`, `blk-tanstack-playground`

<details><summary>Private API</summary>

##### Fields

| Name               | Privacy | Type                                 | Default                                                                                                                                                                                                                                                                                  | Description | Inherited From |
| ------------------ | ------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | -------------- |
| `__formEl`         | private | `HTMLFormElement \| undefined`       |                                                                                                                                                                                                                                                                                          |             |                |
| `__submittedValue` | private | `BookingValues \| undefined`         |                                                                                                                                                                                                                                                                                          |             |                |
| `#form`            | private |                                      | `new TanStackFormController(this, { defaultValues: { username: '', email: '', passType: 'individual', seats: '1', eventDate: '2026-12-20', needsInvoice: false, company: '', terms: false, } as BookingValues, onSubmit: async ({value}) => { this.__submittedValue = {...value}; }, })` |             |                |
| `_nativeFormData`  | private | `Record<string, FormDataEntryValue>` |                                                                                                                                                                                                                                                                                          |             |                |
| `_handleReset`     | private |                                      |                                                                                                                                                                                                                                                                                          |             |                |

</details>

<hr/>

#### Exports

| Kind | Name                    | Declaration           | Module                       | Package |
| ---- | ----------------------- | --------------------- | ---------------------------- | ------- |
| `js` | `BlkTanstackPlayground` | BlkTanstackPlayground | src/BlkTanstackPlayground.ts |         |

### `src/index.ts`:

#### Exports

| Kind | Name                    | Declaration           | Module                       | Package |
| ---- | ----------------------- | --------------------- | ---------------------------- | ------- |
| `js` | `BlkTanstackPlayground` | BlkTanstackPlayground | ./BlkTanstackPlayground.js   |         |
| `js` | `BlkFormField`          | BlkFormField          | ./components/BlkFormField.js |         |

### `src/components/BlkFormField.ts`:

#### Functions

| Name                 | Description                                                                                          | Parameters                                                                                                                         | Return |
| -------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------ |
| `BlkFormField`       | Renders a TanStack Form field as a \`\<blk-input>\` element.                                         | `field: AnyFieldApi, label: string, typeOrOptions: BlkFieldOptions['type'] \| BlkFieldOptions, minLength: number`                  |        |
| `BlkCheckboxField`   | Renders a boolean TanStack Form field as a \`\<blk-control type="checkbox">\`.                       | ``field: AnyFieldApi, label: string, {required = false, errorId = `${field.name}-error`}: {required?: boolean; errorId?: string}`` |        |
| `BlkRadioGroupField` | Renders a string-union TanStack Form field as a native-grouped \`\<blk-control type="radio">\` list. | `field: AnyFieldApi, legend: string, options: readonly RadioOption[]`                                                              |        |

<hr/>

#### Exports

| Kind | Name                 | Declaration        | Module                         | Package |
| ---- | -------------------- | ------------------ | ------------------------------ | ------- |
| `js` | `BlkFormField`       | BlkFormField       | src/components/BlkFormField.ts |         |
| `js` | `BlkCheckboxField`   | BlkCheckboxField   | src/components/BlkFormField.ts |         |
| `js` | `BlkRadioGroupField` | BlkRadioGroupField | src/components/BlkFormField.ts |         |

### `src/define/blk-tanstack-playground.ts`:

#### Exports

| Kind                        | Name                      | Declaration           | Module                        | Package |
| --------------------------- | ------------------------- | --------------------- | ----------------------------- | ------- |
| `custom-element-definition` | `blk-tanstack-playground` | BlkTanstackPlayground | /src/BlkTanstackPlayground.js |         |

### `src/styles/blk-tanstack-playground-styles.css.ts`:

#### Variables

| Name     | Description | Type |
| -------- | ----------- | ---- |
| `styles` |             |      |

<hr/>

#### Exports

| Kind | Name     | Declaration | Module                                           | Package |
| ---- | -------- | ----------- | ------------------------------------------------ | ------- |
| `js` | `styles` | styles      | src/styles/blk-tanstack-playground-styles.css.ts |         |
