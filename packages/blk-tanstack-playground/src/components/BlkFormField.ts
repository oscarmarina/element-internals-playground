import {html, nothing} from 'lit';
import {live} from 'lit/directives/live.js';
import type {AnyFieldApi} from '@tanstack/lit-form';
import '@blockquote-playground/blk-input/blk-input.js';
import '@blockquote-playground/blk-control/blk-control.js';

export interface BlkFieldOptions {
  type?: 'text' | 'email' | 'password' | 'number' | 'date';
  minLength?: number;
  min?: string;
  max?: string;
  required?: boolean;
  infoMessageText?: string;
}

/**
 * Renders a TanStack Form field as a `<blk-input>` element.
 */
export const BlkFormField = (
  field: AnyFieldApi,
  label: string,
  typeOrOptions: BlkFieldOptions['type'] | BlkFieldOptions = 'text',
  minLength?: number
) => {
  const opts: BlkFieldOptions =
    typeof typeOrOptions === 'string' ? {type: typeOrOptions, minLength} : typeOrOptions;

  const hasError = field.state.meta.isTouched && field.state.meta.errors.length > 0;
  // Property bindings on purpose:
  // - `errorMessageText=` targets the property (the attribute is `error-message-text`).
  // - `live()` on `invalid` re-asserts TanStack's verdict even when it did not change.
  const errorMessage = field.state.meta.isTouched ? field.state.meta.errors.join(', ') : '';

  return html`
    <blk-input
      label=${label}
      name=${field.name}
      type=${opts.type ?? 'text'}
      minlength=${opts.minLength ?? nothing}
      min=${opts.min ?? nothing}
      max=${opts.max ?? nothing}
      ?required=${opts.required ?? false}
      .infoMessageText=${opts.infoMessageText ?? ''}
      .value=${live(String(field.state.value ?? ''))}
      .invalid=${live(hasError)}
      .errorMessageText=${errorMessage}
      @input=${(e: Event) => field.handleChange((e.target as HTMLInputElement).value)}
      @blur=${field.handleBlur}></blk-input>
  `;
};

/**
 * Renders a boolean TanStack Form field as a `<blk-control type="checkbox">`.
 */
export const BlkCheckboxField = (
  field: AnyFieldApi,
  label: string,
  {required = false, errorId = `${field.name}-error`}: {required?: boolean; errorId?: string} = {}
) => {
  const hasError = field.state.meta.isTouched && field.state.meta.errors.length > 0;
  const errorMessage = hasError ? field.state.meta.errors.join(', ') : '';

  return html`
    <div class="control-field">
      <blk-control
        type="checkbox"
        name=${field.name}
        value="yes"
        label=${label}
        ?required=${required}
        error-message-id=${errorId}
        .checked=${live(Boolean(field.state.value))}
        .invalid=${live(hasError)}
        @change=${(e: Event) => {
          field.handleChange((e.target as HTMLInputElement).checked);
          field.handleBlur();
        }}></blk-control>
      ${
        hasError
          ? html`
              <div class="field-error" role="alert" id=${errorId}>${errorMessage}</div>
            `
          : nothing
      }
    </div>
  `;
};

export interface RadioOption {
  value: string;
  label: string;
  badge?: string;
}

/**
 * Renders a string-union TanStack Form field as a native-grouped `<blk-control type="radio">` list.
 */
export const BlkRadioGroupField = (
  field: AnyFieldApi,
  legend: string,
  options: readonly RadioOption[]
) => html`
  <fieldset class="radio-fieldset">
    <legend>${legend}</legend>
    <div class="radio-grid">
      ${options.map(
        (opt) => html`
          <div class="radio-card ${field.state.value === opt.value ? 'is-selected' : ''}">
            <blk-control
              type="radio"
              name=${field.name}
              value=${opt.value}
              label=${opt.label}
              .checked=${live(field.state.value === opt.value)}
              @change=${(e: Event) => {
                if ((e.target as HTMLInputElement).checked) {
                  field.handleChange(opt.value);
                  field.handleBlur();
                }
              }}></blk-control>
            ${
              opt.badge
                ? html`
                    <span class="radio-badge">${opt.badge}</span>
                  `
                : nothing
            }
          </div>
        `
      )}
    </div>
  </fieldset>
`;
